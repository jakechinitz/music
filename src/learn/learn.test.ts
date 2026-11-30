import { describe, expect, it } from 'vitest'
import { curricula, findSkill, type Curriculum } from './curriculum'
import { buildDailyPractice } from './practice'
import {
  dayNumber,
  isPractised,
  practiceCalendar,
  shiftDay,
  skillState,
  streak,
  upNext,
  withPractice,
  withStatus,
  type PracticeDays,
  type SkillStatuses,
} from './progress'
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
    expect(skillState(skill('g-chord-changes'), {})).toBe('locked')
    expect(skillState(skill('g-chord-changes'), { 'g-first-chords': 'mastered' })).toBe('locked')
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

  it('starts a complete beginner on the first skill for exactly five minutes', () => {
    const items = buildDailyPractice(guitar, {}, day)
    expect(total(items)).toBe(5)
    expect(new Set(items.map((item) => item.skill.id))).toEqual(new Set(['g-setup']))
  })

  it('reviews one mastered skill and drills the skills being learned', () => {
    const statuses: SkillStatuses = {
      'g-setup': 'mastered',
      'g-fretting': 'mastered',
      'g-first-chords': 'learning',
      'g-strumming-basics': 'learning',
    }
    const items = buildDailyPractice(guitar, statuses, day)
    const [review, ...drills] = items
    expect(total(items)).toBe(5)
    expect(review).toMatchObject({ review: true, minutes: 1 })
    expect(statuses[review.skill.id]).toBe('mastered')
    expect(new Set(drills.map((item) => item.skill.id))).toEqual(new Set(['g-first-chords', 'g-strumming-basics']))
    expect(new Set(items.map((item) => item.drill.id)).size).toBe(items.length)
  })

  it('is the same all day and different the next day', () => {
    const statuses: SkillStatuses = { 'g-setup': 'mastered', 'g-fretting': 'learning' }
    const ids = (d: string) => buildDailyPractice(guitar, statuses, d).map((item) => item.drill.id)
    expect(ids(day)).toEqual(ids(day))
    expect(ids(day)).not.toEqual(ids(shiftDay(day, 1)))
  })

  it('still fills five minutes when everything is mastered', () => {
    const everything = Object.fromEntries(piano.skills.map((s) => [s.id, 'mastered' as const]))
    const items = buildDailyPractice(piano, everything, day)
    expect(total(items)).toBe(5)
    expect(items.every((item) => item.review)).toBe(true)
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
