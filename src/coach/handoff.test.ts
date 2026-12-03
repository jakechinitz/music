import { describe, expect, it } from 'vitest'
import type { RhythmMeasures } from '@/shared/analysis/rhythm'
import { isStale, withAssigned, type AssignedDrill } from '@/shared/practice/assignments'
import { checkupContext } from './context'
import { checkupMessage, packManifest } from './exportPack'
import { diagnose } from './findings'
import { drillsFor, fixedSince, patterns } from './focus'
import { importReview, REVIEW_FILE_FORMAT } from './reviewFile'
import type { CoachRead, Focus, Measures, Priority, Report } from './types'

const STEADY: RhythmMeasures = {
  onsetCount: 80,
  pulsesPerMinute: 120,
  unevennessPercent: 2.5,
  tempoChangePercent: 1,
  hesitations: [],
  loudnessSpreadDb: 2,
}
const STALLING: RhythmMeasures = { ...STEADY, hesitations: [8, 15.6, 22, 30.1] }

let counter = 0
/** A guitar check-up on a given day, diagnosed from its rhythm the way the app would. */
function checkup(day: string, rhythm: RhythmMeasures, extra: Partial<Report> = {}): Report {
  const measures: Measures = { voice: null, rhythm, tuning: null }
  const focus: Focus = extra.focus ?? 'playing'
  return {
    id: `checkup-${++counter}`,
    createdAt: `${day}T10:00:00.000Z`,
    name: `Check-up ${day}`,
    focus,
    instrument: 'guitar',
    fileId: 'file',
    hasVideo: false,
    durationSeconds: 60,
    note: '',
    measures,
    ...diagnose(measures, focus, 'guitar'),
    practised: [],
    ...extra,
  }
}

const priority = (title: string, findingId: string | null): Priority => ({
  findingId,
  title,
  evidence: 'Four stalls.',
  cause: 'The strumming hand stops.',
  fixes: ['Keep the hand moving.'],
  analogy: '',
  drill: { title: `Drill for ${title}`, minutes: 3, steps: ['Do it slowly.'], goal: 'No gaps.' },
})

describe('what the check-ups add up to', () => {
  it('calls a problem a pattern once it shows in three of the last five check-ups', () => {
    const twice = [checkup('2026-03-01', STALLING), checkup('2026-03-03', STEADY), checkup('2026-03-05', STALLING)]
    expect(patterns(twice, 'guitar')).toEqual([])

    const thrice = [...twice, checkup('2026-03-07', STALLING)]
    expect(patterns(thrice, 'guitar')).toMatchObject([{ findingId: 'hesitations', seenIn: 3, outOf: 4 }])
    expect(patterns(thrice, 'piano')).toEqual([])
  })

  it('notices what an earlier check-up had and a later one does not', () => {
    const before = checkup('2026-03-01', STALLING)
    const after = checkup('2026-03-08', STEADY)
    expect(fixedSince(before, after).map((finding) => finding.id)).toEqual(['hesitations'])
    expect(fixedSince(after, before)).toEqual([])
  })

  it('sets the drills of the latest check-up, and none once the problem is gone', () => {
    const stalling = checkup('2026-03-01', STALLING)
    const [drill] = drillsFor([stalling], 'guitar')
    expect(drill).toMatchObject({ id: 'guitar:hesitations', since: '2026-03-01', link: `coach/${stalling.id}`, recurring: false })
    expect(drillsFor([stalling], 'voice')).toEqual([])
    expect(drillsFor([stalling, checkup('2026-03-08', STEADY)], 'guitar')).toEqual([])
  })

  it("prefers a teacher's read over the built-in findings, and sorts its priorities by what they are about", () => {
    const coachRead: CoachRead = {
      summary: '',
      priorities: [priority('Stalls', 'hesitations'), priority('High notes flat', 'high-notes-flat'), priority('Thumb over the neck', null)],
    }
    const both = checkup('2026-03-01', STALLING, { focus: 'both', coachRead })
    expect(drillsFor([both], 'guitar').map((drill) => drill.problem)).toEqual(['Stalls', 'Thumb over the neck'])
    expect(drillsFor([both], 'voice').map((drill) => drill.problem)).toEqual(['High notes flat'])
  })

  it('keeps the days a drill was practised when it is set again, and lets old drills go stale', () => {
    const practised: AssignedDrill[] = withAssigned([], 'guitar', drillsFor([checkup('2026-03-01', STALLING)], 'guitar')).map(
      (drill) => ({ ...drill, practisedOn: ['2026-03-02', '2026-03-03'] }),
    )
    const again = withAssigned(practised, 'guitar', drillsFor([checkup('2026-03-10', STALLING)], 'guitar'))
    expect(again[0]).toMatchObject({ since: '2026-03-10', practisedOn: ['2026-03-02', '2026-03-03'] })
    expect(isStale(again[0], '2026-03-20')).toBe(false)
    expect(isStale(again[0], '2026-04-15')).toBe(true)
  })
})

describe('handing a check-up to a Claude chat', () => {
  const learn = { instrument: 'guitar' as const, skills: { 'g-setup': 'mastered' as const, 'g-fretting': 'learning' as const }, days: {}, reviews: {}, checks: {} }

  it('tells Claude what the app already knows about the player', () => {
    const earlier = [checkup('2026-03-01', STALLING), checkup('2026-03-03', STALLING), checkup('2026-03-05', { ...STALLING, unevennessPercent: 7 })]
    const latest = checkup('2026-03-08', { ...STALLING, hesitations: [8, 15.6, 22] })
    const reports = [latest, ...[...earlier].reverse()]
    const drills = withAssigned([], 'guitar', drillsFor(earlier, 'guitar')).map((drill) => ({ ...drill, practisedOn: ['2026-03-06'] }))
    const context = checkupContext(latest, reports, learn, drills)

    expect(context.level).toMatchObject({ mastered: ['Hold it and tune it'], learning: ['Fret clean notes'] })
    expect(context.patterns).toMatchObject([{ findingId: 'hesitations', seenIn: 4, outOf: 4 }])
    expect(context.sinceLast?.changes.join(' ')).toMatch(/Stalls: 4 → 3 \(better\)/)
    expect(context.practising).toMatchObject([{ daysPractised: 1 }])

    const manifest = packManifest(latest, [], context)
    expect(manifest).toMatchObject({ id: latest.id, context })
  })

  it('writes a message that carries the check-up, its id and how to reply', () => {
    const report = checkup('2026-03-08', STALLING)
    const message = checkupMessage(report)
    expect(message).toContain(`"id": "${report.id}"`)
    expect(message).toContain('"hesitations"')
    expect(message).toContain(`"format": "${REVIEW_FILE_FORMAT}"`)
  })
})

describe('reading a review back', () => {
  const read = {
    summary: 'Good pulse; the changes are the thing.',
    seen: null,
    priorities: [
      {
        finding: 'hesitations',
        title: 'Your beat stalls at chord changes',
        evidence: 'Four stalls.',
        cause: 'The strumming hand waits for the fretting hand.',
        fixes: ['Keep the hand swinging.'],
        analogy: 'A pendulum does not wait.',
        drill: { title: 'Changes without stopping', minutes: 3, steps: ['Strum G for a bar.', 'Change without stopping.'], goal: 'Eight clean changes.' },
        watch: { title: 'One-minute changes', url: 'https://www.youtube.com/watch?v=abc' },
      },
    ],
  }
  const reply = (file: object) => `Here is what I found…\n\n\`\`\`json\n${JSON.stringify(file, null, 1)}\n\`\`\`\n`

  it('puts the review on the check-up it names', () => {
    const report = checkup('2026-03-08', STALLING)
    const result = importReview(reply({ format: REVIEW_FILE_FORMAT, version: 1, checkup: report.id, read }), [report])
    expect(result).toMatchObject({ isNew: false, problems: [] })
    expect(result.report.id).toBe(report.id)
    expect(result.report.coachRead).toMatchObject({ fromChat: true, summary: read.summary })
    expect(result.report.coachRead?.priorities[0]).toMatchObject({ findingId: 'hesitations', watch: read.priorities[0].watch })
    // …and its drill is what daily practice now gets.
    expect(drillsFor([result.report], 'guitar')[0]).toMatchObject({ title: 'Changes without stopping', problem: read.priorities[0].title })
  })

  it('logs a check-up the app never heard, from the measurements the skill took', () => {
    const file = {
      format: REVIEW_FILE_FORMAT,
      version: 1,
      checkup: '0b6c2a52-6f3e-4d0e-9d55-1c1f0e9a7b21',
      recordedAt: '2026-03-08',
      name: 'Wonderwall verse',
      focus: 'playing',
      instrument: 'guitar',
      durationSeconds: 62.4,
      note: 'three months in',
      measures: { voice: null, rhythm: { ...STALLING, stalls: [{ at: 8, gapSeconds: 0.4 }] }, tuning: { offsetCents: -19, agreement: 0.9 } },
      read,
    }
    const result = importReview(reply(file), [], new Date('2026-03-09T12:00:00Z'))
    expect(result).toMatchObject({ isNew: true, problems: [] })
    expect(result.report).toMatchObject({ id: file.checkup, name: 'Wonderwall verse', durationSeconds: 62.4, hasVideo: false })
    expect(result.report.fileId).toBeUndefined()
    expect(result.report.createdAt.slice(0, 10)).toBe('2026-03-08')
    // The app's own rules run on the numbers, so trends and patterns work as for any check-up.
    expect(result.report.findings.map((finding) => finding.id)).toEqual(expect.arrayContaining(['hesitations', 'instrument-tuning']))

    // Pasting the same reply again updates that check-up instead of adding a copy.
    expect(importReview(reply(file), [result.report]).isNew).toBe(false)
  })

  it('accepts advice with nothing measured, for a question or photos', () => {
    const file = { format: REVIEW_FILE_FORMAT, version: 1, focus: 'playing', measures: { voice: null, rhythm: null, tuning: null }, read }
    const result = importReview(JSON.stringify(file), [])
    expect(result.isNew).toBe(true)
    expect(result.report.findings).toEqual([])
    expect(result.report.name).toMatch(/^Advice from the Claude app/)
    expect(drillsFor([result.report], 'guitar')).toHaveLength(1)
  })

  it('says in plain words what it could not use, and uses the rest', () => {
    const file = {
      format: REVIEW_FILE_FORMAT,
      measures: { rhythm: { onsetCount: 40 } },
      read: { summary: 'ok', priorities: [read.priorities[0], { title: 'No drill here', drill: { title: 'x', steps: [] } }, { evidence: 'no title' }] },
    }
    const result = importReview(reply(file), [])
    expect(result.report.coachRead?.priorities).toHaveLength(1)
    expect(result.problems).toEqual([
      'Priority 2 has no drill steps, so it was left out.',
      'Priority 3 has no title or drill, so it was left out.',
      'The rhythm measurements are incomplete, so they were left out.',
    ])
  })

  it('refuses text with no review in it', () => {
    expect(() => importReview('Great playing! Keep it up.', [])).toThrow(/No review found/)
    expect(() => importReview(reply({ format: REVIEW_FILE_FORMAT, read: { priorities: [] } }), [])).toThrow(/nothing to add/)
  })
})
