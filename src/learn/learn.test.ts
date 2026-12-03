import { describe, expect, it } from 'vitest'
import { parseChord } from '@/shared/music/chords'
import type { AssignedDrill } from '@/shared/practice/assignments'
import { briefFor } from './checks'
import { parseNotes } from './checks/hearing'
import { curricula, findSkill, type Curriculum } from './curriculum'
import { afterTest, rungs, startPlacement, type Experience } from './placement'
import { buildDailyPractice, buildReviewPractice } from './practice'
import {
  checkKey,
  dayNumber,
  isPractised,
  isProven,
  practiceCalendar,
  shiftDay,
  skillState,
  streak,
  upNext,
  withCheckResult,
  withMissingReviews,
  withPlacement,
  withPractice,
  withReview,
  withSkill,
  withStatus,
  type LearnProgress,
  type PracticeDays,
  type SkillStatuses,
} from './progress'
import { addDays, afterReview, dueSkills, firstReview, INTERVALS, KNOWN_STEP } from './review'
import { buildSession, isRest, workMinutes, type SessionPlan } from './session'
import { newTimer, pauseTimer, startTimer, timeLeft } from './timer'
import { tempoFromTaps } from './tools/metronome'
import { readTuning, tuningAdvice } from './tools/tuning'
import { beginRun, currentBlock, goToBlock, isFinished, minutesDone } from './sessionRun'

const { guitar, piano } = curricula
const skill = (id: string) => findSkill(guitar, id)!

describe('skill unlocking', () => {
  it('unlocks a skill only when every prerequisite is mastered', () => {
    expect(skillState(skill('g-setup'), {})).toBe('available')
    expect(skillState(skill('g-chord-changes'), {})).toBe('later')
    expect(skillState(skill('g-chord-changes'), { 'g-first-chords': 'mastered' })).toBe('later')
    expect(
      skillState(skill('g-chord-changes'), { 'g-first-chords': 'mastered', 'g-strumming-basics': 'mastered' }),
    ).toBe('available')
    expect(skillState(skill('g-chord-changes'), { 'g-chord-changes': 'learning' })).toBe('learning')
  })

  it('lists skills in progress before skills that are ready to start', () => {
    const statuses: SkillStatuses = { 'g-setup': 'mastered', 'g-strumming-basics': 'learning' }
    expect(upNext(guitar, statuses).map((s) => s.id)).toEqual(['g-strumming-basics', 'g-fretting'])
  })

  it('sets and clears a status without touching the others', () => {
    const statuses = withStatus({ a: 'mastered' }, 'b', 'learning')
    expect(statuses).toEqual({ a: 'mastered', b: 'learning' })
    expect(withStatus(statuses, 'a', null)).toEqual({ b: 'learning' })
  })
})

describe('practice days', () => {
  const today = '2026-03-12' // a Thursday

  it('counts a streak of consecutive practised days', () => {
    let days: PracticeDays = {}
    for (const offset of [0, -1, -2, -4]) days = withPractice(days, shiftDay(today, offset), 5, true)
    expect(streak(days, today)).toBe(3)
  })

  it('keeps yesterday\'s streak alive until today ends', () => {
    const days = withPractice(withPractice({}, shiftDay(today, -1), 5), shiftDay(today, -2), 12)
    expect(streak(days, today)).toBe(2)
    expect(streak(days, shiftDay(today, 1))).toBe(0)
  })

  it('needs five minutes or a finished daily practice for a day to count', () => {
    expect(isPractised({ minutes: 3, dailyDone: false })).toBe(false)
    expect(isPractised({ minutes: 5, dailyDone: false })).toBe(true)
    expect(isPractised({ minutes: 0, dailyDone: true })).toBe(true)
  })

  it('lays out the last five weeks from Monday to Sunday', () => {
    const calendar = practiceCalendar(withPractice({}, today, 5, true), today)
    expect(calendar).toHaveLength(5)
    expect(calendar[4][0].day).toBe('2026-03-09')
    expect(calendar[4][3]).toMatchObject({ day: today, isToday: true, practised: true })
    expect(calendar[4][4].isFuture).toBe(true)
    expect(calendar[0][0].day).toBe('2026-02-09')
  })

  it('crosses month and year boundaries', () => {
    expect(shiftDay('2026-01-01', -1)).toBe('2025-12-31')
    expect(dayNumber('2026-03-02') - dayNumber('2026-02-27')).toBe(3)
  })
})

describe('daily practice', () => {
  const day = '2026-03-12'
  const total = (items: { minutes: number }[]) => items.reduce((sum, item) => sum + item.minutes, 0)
  const assigned: AssignedDrill = {
    id: 'guitar:hesitations',
    area: 'guitar',
    title: 'Changes without stopping',
    minutes: 3,
    steps: ['Strum G for a bar.', 'Change to C without the hand stopping.'],
    goal: 'Eight changes with no gap.',
    problem: 'Your beat stalls at chord changes',
    since: '2026-03-10',
    recurring: false,
    practisedOn: [],
  }

  it('starts a complete beginner on the first skill for exactly five minutes', () => {
    const items = buildDailyPractice(guitar, {}, day)
    expect(total(items)).toBe(5)
    expect(new Set(items.map((item) => item.skillId))).toEqual(new Set(['g-setup']))
  })

  it('opens with the review that is most overdue, then drills the skills being learned', () => {
    const statuses: SkillStatuses = {
      'g-setup': 'mastered',
      'g-fretting': 'mastered',
      'g-first-chords': 'learning',
      'g-strumming-basics': 'learning',
    }
    const items = buildDailyPractice(guitar, statuses, day, { due: [skill('g-fretting'), skill('g-setup')] })
    const [review, ...drills] = items
    expect(total(items)).toBe(5)
    expect(review).toMatchObject({ kind: 'review', skillId: 'g-fretting', minutes: 1 })
    expect(new Set(drills.map((item) => item.skillId))).toEqual(new Set(['g-first-chords', 'g-strumming-basics']))
    expect(new Set(items.map((item) => item.key)).size).toBe(items.length)
  })

  it('spends no time on review when nothing is due', () => {
    const statuses: SkillStatuses = { 'g-setup': 'mastered', 'g-fretting': 'learning' }
    const items = buildDailyPractice(guitar, statuses, day)
    expect(items.every((item) => item.kind === 'drill')).toBe(true)
  })

  it('gives two minutes to the drill the coach set, after the review and before new material', () => {
    const statuses: SkillStatuses = { 'g-setup': 'mastered', 'g-fretting': 'learning' }
    const items = buildDailyPractice(guitar, statuses, day, { due: [skill('g-setup')], assigned })
    expect(items.map((item) => item.kind).slice(0, 3)).toEqual(['review', 'coach', 'drill'])
    expect(items[1]).toMatchObject({ minutes: 2, from: assigned.problem, assignedId: assigned.id })
    expect(items[1].how).toContain('1. Strum G for a bar.')
    expect(items[1].how).toContain('Eight changes with no gap.')
    expect(total(items)).toBe(5)
  })

  it('is the same all day and different the next day', () => {
    const statuses: SkillStatuses = { 'g-setup': 'mastered', 'g-fretting': 'learning' }
    const ids = (d: string) => buildDailyPractice(guitar, statuses, d).map((item) => item.key)
    expect(ids(day)).toEqual(ids(day))
    expect(ids(day)).not.toEqual(ids(shiftDay(day, 1)))
  })

  it('still fills five minutes when everything is mastered, with what is due first', () => {
    const everything = Object.fromEntries(piano.skills.map((s) => [s.id, 'mastered' as const]))
    const due = [findSkill(piano, 'p-pedal')!]
    const items = buildDailyPractice(piano, everything, day, { due })
    expect(total(items)).toBe(5)
    expect(items.every((item) => item.kind === 'review')).toBe(true)
    expect(items[0].skillId).toBe('p-pedal')
  })

  it('can clear a backlog of reviews, a minute each', () => {
    const due = guitar.skills.slice(0, 12)
    const items = buildReviewPractice(due, day)
    expect(items).toHaveLength(10)
    expect(items.every((item) => item.kind === 'review' && item.minutes === 1)).toBe(true)
  })
})

describe('spaced review', () => {
  const today = '2026-03-12'
  const fresh: LearnProgress = { instrument: 'guitar', skills: {}, days: {}, reviews: {}, checks: {} }

  it('brings a newly mastered skill back the next day, then after longer and longer gaps', () => {
    let state = firstReview(today)
    expect(state.due).toBe('2026-03-13')
    const gaps = [3, 7, 14, 30, 60, 120, 120].map((expected) => {
      state = afterReview(state, 'solid', today)
      return [state.due, addDays(today, expected)]
    })
    for (const [due, expected] of gaps) expect(due).toBe(expected)
  })

  it('brings a shaky skill back sooner', () => {
    const settled = { step: 4, due: today, credit: 0 }
    expect(afterReview(settled, 'shaky', today)).toMatchObject({ step: 2, due: addDays(today, INTERVALS[2]) })
    expect(afterReview({ ...settled, step: 1 }, 'shaky', today).step).toBe(0)
  })

  it('lists what is due, the longest overdue first', () => {
    const reviews = {
      'g-setup': { step: 0, due: '2026-03-10', credit: 0 },
      'g-fretting': { step: 0, due: '2026-03-05', credit: 0 },
      'g-first-chords': { step: 0, due: '2026-03-20', credit: 0 },
    }
    expect(dueSkills(guitar, reviews, today).map((s) => s.id)).toEqual(['g-fretting', 'g-setup'])
  })

  it('schedules a review when a skill is mastered and drops it when the skill is not', () => {
    const mastered = withSkill(fresh, 'g-setup', 'mastered', today)
    expect(mastered.reviews['g-setup']).toMatchObject({ step: 0, due: '2026-03-13' })
    expect(withSkill(mastered, 'g-setup', 'learning', today).reviews['g-setup']).toBeUndefined()
    // A skill the player arrived with is not checked again so soon.
    expect(withSkill(fresh, 'g-setup', 'mastered', today, true).reviews['g-setup'].step).toBe(KNOWN_STEP)
  })

  it('counts a solid review as part of a review of what the skill is built on', () => {
    let progress = fresh
    for (const id of ['g-setup', 'g-fretting', 'g-first-chords']) progress = withSkill(progress, id, 'mastered', today, true)
    const before = progress.reviews

    const once = withReview(progress, 'g-first-chords', 'solid', today)
    expect(once.reviews['g-fretting']).toMatchObject({ credit: 0.5, step: before['g-fretting'].step })
    expect(once.reviews['g-setup'].credit).toBe(0.25)

    // A second good review makes a whole one for the direct prerequisite.
    const twice = withReview(once, 'g-first-chords', 'solid', today)
    expect(twice.reviews['g-fretting']).toMatchObject({ credit: 0, step: before['g-fretting'].step + 1 })
  })

  it('sends a lost skill back to being learned', () => {
    const mastered = withSkill(fresh, 'g-setup', 'mastered', today)
    const lost = withReview(mastered, 'g-setup', 'lost', today)
    expect(lost.skills['g-setup']).toBe('learning')
    expect(lost.reviews['g-setup']).toBeUndefined()
  })

  it('gives a review date to skills mastered before reviews existed', () => {
    const old = { ...fresh, skills: { 'g-setup': 'mastered', 'g-fretting': 'learning' } as SkillStatuses }
    const migrated = withMissingReviews(old, today)
    expect(Object.keys(migrated.reviews)).toEqual(['g-setup'])
    expect(migrated.reviews['g-setup'].due > today).toBe(true)
  })
})

describe('measured tests and mastery', () => {
  const today = '2026-03-12'
  const fresh: LearnProgress = { instrument: 'guitar', skills: {}, days: {}, reviews: {}, checks: {} }
  const changes = skill('g-chord-changes')

  it('masters a skill only when every one of its tests has been passed', () => {
    let progress = fresh
    changes.checks!.slice(0, -1).forEach((_, part) => {
      progress = withCheckResult(progress, changes, part, true, '31 changes', today)
    })
    expect(progress.skills[changes.id]).toBe('learning')
    expect(isProven(changes, progress.checks)).toBe(false)

    progress = withCheckResult(progress, changes, changes.checks!.length - 1, true, '8 of 8', today)
    expect(progress.skills[changes.id]).toBe('mastered')
    expect(isProven(changes, progress.checks)).toBe(true)
    expect(progress.reviews[changes.id]).toBeDefined()
  })

  it('keeps an earlier pass when a later try misses', () => {
    const passed = withCheckResult(fresh, changes, 0, true, '31 changes', '2026-03-01')
    const missed = withCheckResult(passed, changes, 0, false, '24 changes', today)
    expect(missed.checks[checkKey(changes.id, 0)]).toEqual({ passedOn: '2026-03-01', triedOn: today, result: '24 changes' })
  })

  it('counts passing a test as the review when the skill is due', () => {
    const setup = skill('g-setup')
    const due = { ...withSkill(fresh, setup.id, 'mastered', '2026-03-01'), checks: {} }
    const after = withCheckResult(due, setup, 0, true, 'dead on', today)
    expect(after.reviews[setup.id]).toMatchObject({ step: 1, due: addDays(today, INTERVALS[1]) })
  })

  it('every test in both curricula can be explained to the player', () => {
    for (const curriculum of [guitar, piano]) {
      for (const check of curriculum.skills.flatMap((s) => s.checks ?? [])) {
        const brief = briefFor(check)
        expect(brief.title.length).toBeGreaterThan(3)
        expect(brief.seconds).toBeGreaterThan(5)
        expect(brief.seconds).toBeLessThanOrEqual(75)
        if (check.kind === 'changes' || check.kind === 'progression') {
          for (const chord of check.chords) expect(parseChord(chord), chord).not.toBeNull()
        }
        if (check.kind === 'notes') expect(parseNotes(check.notes)).toHaveLength(check.notes.split(' ').length)
      }
    }
  })
})

describe('placement', () => {
  const ladder = rungs(guitar).map((s) => s.id)

  /** Runs a placement for someone who can pass every rung below `level`. */
  function place(level: number, experience: Experience) {
    let placement = startPlacement(guitar, experience)
    let tests = 0
    while (placement.next) {
      placement = afterTest(placement, guitar, ladder.indexOf(placement.next) < level)
      tests++
    }
    return { placement, tests }
  }

  it('finds the level from any starting point in a handful of tests', () => {
    for (const experience of ['new', 'some', 'comfortable'] as const) {
      for (let level = 0; level <= ladder.length; level++) {
        const { placement, tests } = place(level, experience)
        const highest = Math.max(-1, ...placement.passed.map((id) => ladder.indexOf(id)))
        // The top rung reached is the level itself, or one below when the search skipped over it.
        expect(level - 1 - highest, `${experience} at ${level}`).toBeLessThanOrEqual(1)
        expect(highest).toBeLessThan(level)
        expect(tests).toBeLessThanOrEqual(9)
      }
    }
  })

  it('starts higher for someone who already plays', () => {
    expect(ladder.indexOf(startPlacement(guitar, 'new').next!)).toBe(0)
    expect(ladder.indexOf(startPlacement(guitar, 'comfortable').next!)).toBeGreaterThan(ladder.length / 2)
  })

  it('marks a passed skill and everything under it as known, with reviews spread out', () => {
    const fresh: LearnProgress = { instrument: 'guitar', skills: {}, days: {}, reviews: {}, checks: {} }
    const placed = withPlacement(fresh, guitar, ['g-chord-changes'], '2026-03-12')
    const known = ['g-setup', 'g-fretting', 'g-first-chords', 'g-strumming-basics', 'g-chord-changes']
    expect(Object.keys(placed.skills).sort()).toEqual([...known].sort())
    expect(known.every((id) => placed.skills[id] === 'mastered')).toBe(true)
    expect(new Set(known.map((id) => placed.reviews[id].due)).size).toBeGreaterThan(1)
    expect(skillState(skill('g-more-open-chords'), placed.skills)).toBe('available')
  })
})

describe('session builder', () => {
  const sum = (plan: SessionPlan) => plan.blocks.reduce((total, block) => total + block.minutes, 0)

  /** Longest run of minutes matching `counts`, broken by any block matching `resets`. */
  function longestRun(plan: SessionPlan, counts: (b: SessionPlan['blocks'][number]) => boolean) {
    let longest = 0
    let run = 0
    for (const block of plan.blocks) {
      run = counts(block) ? run + block.minutes : 0
      longest = Math.max(longest, run)
    }
    return longest
  }

  const cases: [Curriculum, number][] = [
    [guitar, 180],
    [guitar, 600],
    [piano, 180],
    [piano, 600],
    [guitar, 45],
    [piano, 97],
  ]

  it.each(cases)('%o fills exactly the requested %i minutes', (curriculum, minutes) => {
    const plan = buildSession(curriculum, {}, minutes)
    expect(sum(plan)).toBe(minutes)
    expect(plan.blocks[0].kind).toBe('warmup')
    expect(plan.blocks.at(-1)!.kind).toBe('wrap-up')
    expect(plan.blocks.every((block) => block.minutes >= 4)).toBe(true)
  })

  it.each(cases)('%o never asks for more than 30 minutes of work without a break (%i min)', (curriculum, minutes) => {
    const plan = buildSession(curriculum, {}, minutes)
    const beforeWrapUp = { ...plan, blocks: plan.blocks.slice(0, -1) }
    expect(longestRun(beforeWrapUp, (block) => !isRest(block))).toBeLessThanOrEqual(30)
  })

  it('gives a ten-hour day meals and long breaks, and a three-hour day no meal', () => {
    const long = buildSession(guitar, {}, 600)
    const short = buildSession(guitar, {}, 180)
    expect(long.blocks.filter((block) => block.kind === 'meal')).toHaveLength(2)
    expect(long.blocks.filter((block) => block.title === 'Long break').length).toBeGreaterThanOrEqual(2)
    expect(short.blocks.some((block) => block.kind === 'meal')).toBe(false)
    expect(workMinutes(long)).toBeGreaterThan(400)
  })

  it('protects guitar fingertips with regular blocks away from the strings', () => {
    const plan = buildSession(guitar, {}, 600)
    const handsOff = plan.blocks.filter((block) => block.kind === 'hands-off')
    expect(handsOff.length).toBeGreaterThanOrEqual(6)
    expect(handsOff[0].detail).toMatch(/fingertips/)
    expect(longestRun(plan, (block) => block.handsOn || block.minutes <= 5)).toBeLessThanOrEqual(50)
    expect(new Set(handsOff.map((block) => block.title)).size).toBeGreaterThan(3)
  })

  it('schedules fewer hands-off blocks for piano than for guitar', () => {
    const count = (curriculum: Curriculum) =>
      buildSession(curriculum, {}, 600).blocks.filter((block) => block.kind === 'hands-off').length
    expect(count(piano)).toBeGreaterThan(0)
    expect(count(piano)).toBeLessThan(count(guitar))
  })

  it.each([guitar, piano])('introduces $instrument skills in prerequisite order', (curriculum) => {
    const statuses: SkillStatuses = {}
    const plan = buildSession(curriculum, statuses, 600)
    const seen = new Set<string>()
    for (const skillId of plan.skillIds) {
      for (const required of findSkill(curriculum, skillId)!.requires) expect(seen.has(required)).toBe(true)
      seen.add(skillId)
    }
    expect(plan.skillIds.length).toBeGreaterThanOrEqual(6)
  })

  it('covers more skills in ten hours than in three', () => {
    const three = buildSession(guitar, {}, 180).skillIds.length
    const ten = buildSession(guitar, {}, 600).skillIds.length
    expect(three).toBeGreaterThanOrEqual(2)
    expect(ten).toBeGreaterThan(three * 2)
  })

  it('continues from current progress instead of starting over', () => {
    const statuses: SkillStatuses = {
      'g-setup': 'mastered',
      'g-fretting': 'mastered',
      'g-strumming-basics': 'mastered',
      'g-first-chords': 'learning',
    }
    const plan = buildSession(guitar, statuses, 180)
    expect(plan.skillIds[0]).toBe('g-first-chords')
    expect(plan.skillIds).not.toContain('g-setup')
    expect(plan.blocks[0].detail).toMatch(/already know/)
  })

  it('falls back to review and playing once every skill is mastered', () => {
    const everything = Object.fromEntries(piano.skills.map((s) => [s.id, 'mastered' as const]))
    const plan = buildSession(piano, everything, 120)
    expect(sum(plan)).toBe(120)
    expect(plan.skillIds).toEqual([])
    expect(plan.blocks.some((block) => block.kind === 'review')).toBe(true)
  })

  it('clamps unreasonable lengths', () => {
    expect(buildSession(guitar, {}, 5).totalMinutes).toBe(30)
    expect(buildSession(guitar, {}, 5000).totalMinutes).toBe(720)
  })
})

describe('timer', () => {
  it('counts down while running and holds while paused', () => {
    const started = startTimer(newTimer(2), 1_000)
    expect(timeLeft(started, 31_000)).toBe(90_000)
    const paused = pauseTimer(started, 31_000)
    expect(timeLeft(paused, 500_000)).toBe(90_000)
    expect(timeLeft(startTimer(paused, 500_000), 600_000)).toBe(0)
  })
})

describe('tap tempo', () => {
  it('averages the gaps between recent taps', () => {
    expect(tempoFromTaps([0, 500, 1000, 1500])).toBe(120)
    expect(tempoFromTaps([0, 610, 1195, 1800])).toBe(100)
  })

  it('needs two taps and ignores a tap after a long pause', () => {
    expect(tempoFromTaps([0])).toBeNull()
    expect(tempoFromTaps([0, 500, 6000, 6750, 7500])).toBe(80)
  })
})

describe('tuner', () => {
  it('matches a pitch to the nearest string and says which way to turn', () => {
    const low = readTuning(108) // a flat A2 (110 Hz)
    expect(low.string.note).toBe('A2')
    expect(low.cents).toBeCloseTo(-31.8, 0)
    expect(tuningAdvice(low.cents)).toBe('tighten')

    expect(readTuning(329.63).string.number).toBe(1)
    expect(tuningAdvice(readTuning(329.63).cents)).toBe('in-tune')
    expect(tuningAdvice(readTuning(200).cents)).toBe('loosen') // sharp of G3 (196 Hz)
  })
})

describe('running a session', () => {
  const plan = buildSession(guitar, {}, 60)

  it('steps through blocks and keeps a running clock running', () => {
    const paused = beginRun(plan)
    expect(currentBlock(paused)).toBe(plan.blocks[0])
    expect(goToBlock(paused, 1, 1000).timer.endsAt).toBeNull()

    const running = { ...paused, timer: startTimer(paused.timer, 1000) }
    const next = goToBlock(running, 1, 5000)
    expect(next.timer.endsAt).toBe(5000 + plan.blocks[1].minutes * 60_000)
    expect(minutesDone(next)).toBe(plan.blocks[0].minutes)
  })

  it('finishes after the last block', () => {
    const end = goToBlock(beginRun(plan), plan.blocks.length, 0)
    expect(isFinished(end)).toBe(true)
    expect(currentBlock(end)).toBeUndefined()
    expect(minutesDone(end)).toBe(60)
  })
})
