import { describe, expect, it } from 'vitest'
import type { RhythmMeasures } from '@/shared/analysis/rhythm'
import type { VoiceMeasures } from '@/shared/analysis/voice'
import { compareMeasures } from './compare'
import { diagnose } from './findings'
import type { Measures } from './types'

const GOOD_VOICE: VoiceMeasures = {
  noteCount: 40,
  singingSeconds: 30,
  lowestMidi: 55,
  highestMidi: 69,
  biasCents: -2,
  spreadCents: 10,
  inTunePercent: 88,
  highNotesBiasCents: -4,
  lowNotesBiasCents: 0,
  scoopPercent: 8,
  saggingEndsPercent: 5,
  waverCents: 9,
  clarity: 0.93,
  dynamicRangeDb: 11,
  moments: { scoops: [], saggingEnds: [], flattestNotes: [] },
}

const GOOD_RHYTHM: RhythmMeasures = {
  onsetCount: 80,
  pulsesPerMinute: 120,
  unevennessPercent: 2.5,
  tempoChangePercent: 1,
  hesitations: [],
  loudnessSpreadDb: 2,
}

const only = (voice: Partial<VoiceMeasures> | null, rhythm: Partial<RhythmMeasures> | null = null): Measures => ({
  voice: voice && { ...GOOD_VOICE, ...voice },
  rhythm: rhythm && { ...GOOD_RHYTHM, ...rhythm },
  tuning: null,
})

const ids = (measures: Measures, focus: 'singing' | 'playing' | 'both' = 'singing', instrument: 'guitar' | 'piano' = 'guitar') =>
  diagnose(measures, focus, instrument).findings.map((finding) => finding.id)

describe('diagnose', () => {
  it('finds nothing wrong with a good take, and says what is going well', () => {
    const { findings, strengths } = diagnose(only({}, {}), 'both', 'guitar')
    expect(findings).toEqual([])
    expect(strengths.length).toBeGreaterThan(4)
  })

  it('tells high notes going flat apart from being flat everywhere', () => {
    expect(ids(only({ highNotesBiasCents: -30, lowNotesBiasCents: -3, biasCents: -16 }))).toEqual(['high-notes-flat'])
    expect(ids(only({ highNotesBiasCents: -24, lowNotesBiasCents: -20, biasCents: -22 }))).toEqual(['flat-overall'])
  })

  it('flags each singing habit from its own measurement', () => {
    expect(ids(only({ biasCents: 21 }))).toContain('sharp-overall')
    expect(ids(only({ saggingEndsPercent: 45 }))).toContain('sagging-ends')
    expect(ids(only({ scoopPercent: 50 }))).toContain('scooping')
    expect(ids(only({ waverCents: 30 }))).toContain('wavering')
    expect(ids(only({ spreadCents: 34, inTunePercent: 41 }))).toContain('inconsistent-pitch')
    expect(ids(only({ clarity: 0.78 }))).toContain('breathy-tone')
    expect(ids(only({ dynamicRangeDb: 3 }))).toContain('flat-dynamics')
  })

  it('flags each playing habit from its own measurement', () => {
    const playing = (rhythm: Partial<RhythmMeasures>) => ids(only(null, rhythm), 'playing')
    expect(playing({ hesitations: [4.1, 12.3, 20.2] })).toContain('hesitations')
    expect(playing({ tempoChangePercent: 9 })).toContain('rushing')
    expect(playing({ tempoChangePercent: -9 })).toContain('dragging')
    expect(playing({ unevennessPercent: 12 })).toContain('uneven-rhythm')
    expect(playing({ loudnessSpreadDb: 7 })).toContain('uneven-volume')
  })

  it('puts the most important thing first', () => {
    const { findings } = diagnose(only({ dynamicRangeDb: 2, saggingEndsPercent: 50, scoopPercent: 40 }), 'singing', 'guitar')
    expect(findings.map((finding) => finding.severity)).toEqual([3, 2, 1])
  })

  it('gives different advice for guitar and piano', () => {
    const stalls = only(null, { hesitations: [1, 2, 3] })
    const [guitar] = diagnose(stalls, 'playing', 'guitar').findings
    const [piano] = diagnose(stalls, 'playing', 'piano').findings
    expect(guitar.drill.title).toBe('One-minute changes')
    expect(piano.drill.title).toBe('Just the joins')
  })

  it('treats a guitar that is flat as the first thing to fix', () => {
    const { findings } = diagnose({ voice: null, rhythm: GOOD_RHYTHM, tuning: { offsetCents: -22, agreement: 0.8 } }, 'playing', 'guitar')
    expect(findings[0]).toMatchObject({ id: 'instrument-tuning', severity: 3 })
    expect(findings[0].title).toContain('22 cents flat')
  })

  it('is cautious about voice findings when an instrument is in the recording', () => {
    const [finding] = diagnose(only({ saggingEndsPercent: 50 }, {}), 'both', 'guitar').findings
    expect(finding.severity).toBe(2)
    expect(finding.evidence).toContain('approximate')
  })

  it('writes complete advice for every finding', () => {
    const everything = diagnose(
      only(
        { highNotesBiasCents: -30, biasCents: 20, saggingEndsPercent: 50, scoopPercent: 50, waverCents: 30, spreadCents: 40, inTunePercent: 30, clarity: 0.7, dynamicRangeDb: 2 },
        { hesitations: [1, 2, 3], tempoChangePercent: 10, unevennessPercent: 12, loudnessSpreadDb: 8 },
      ),
      'singing',
      'guitar',
    ).findings
    expect(everything.length).toBeGreaterThan(8)
    for (const finding of everything) {
      expect(finding.fixes.length, finding.id).toBeGreaterThan(1)
      expect(finding.analogy.length, finding.id).toBeGreaterThan(20)
      expect(finding.drill.steps.length, finding.id).toBeGreaterThan(1)
      expect(finding.drill.minutes, finding.id).toBeLessThanOrEqual(5)
    }
  })
})

describe('compareMeasures', () => {
  it('says which numbers got better, worse or stayed put', () => {
    const trends = compareMeasures(only({ inTunePercent: 60, biasCents: -20, scoopPercent: 40 }), only({ inTunePercent: 78, biasCents: -18, scoopPercent: 55 }))
    const direction = (label: string) => trends.find((trend) => trend.label === label)?.direction
    expect(direction('Notes in tune')).toBe('better')
    expect(direction('Typical pitch offset')).toBe('same')
    expect(direction('Notes scooped into')).toBe('worse')
    expect(direction('Stalls')).toBeUndefined()
  })
})
