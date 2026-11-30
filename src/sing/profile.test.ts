import { describe, expect, it } from 'vitest'
import { buildProfile, nextFocus } from './profile'
import { buildRoutine, currentStreak } from './routine'
import type { Aspect, ExerciseResult } from './types'

function result(day: string, aspects: Partial<Record<Aspect, number>>): ExerciseResult {
  return { exerciseId: 'test', day, score: 50, aspects }
}

const ALL_MEASURED = { accuracy: 70, stability: 80, sustain: 65, range: 75, agility: 72 }

describe('profile', () => {
  it('weights recent results more heavily', () => {
    const results = [20, 20, 20, 90, 90].map((accuracy, i) => result(`2026-01-0${i + 1}`, { accuracy }))
    const accuracy = buildProfile(results).find((aspect) => aspect.id === 'accuracy')!
    expect(accuracy.score).toBeGreaterThan(60)
    expect(accuracy.trend).toBeGreaterThan(0)
    expect(accuracy.history).toHaveLength(5)
  })

  it('leaves unmeasured aspects without a score', () => {
    const sustain = buildProfile([result('2026-01-01', { accuracy: 50 })]).find((aspect) => aspect.id === 'sustain')!
    expect(sustain.score).toBeNull()
    expect(sustain.trend).toBeNull()
  })

  it('averages several results from one day into one history point', () => {
    const results = [result('2026-01-01', { accuracy: 40 }), result('2026-01-01', { accuracy: 60 })]
    expect(buildProfile(results)[0].history).toEqual([{ day: '2026-01-01', score: 50 }])
  })
})

describe('next focus', () => {
  it('starts with whatever has not been measured', () => {
    expect(nextFocus(buildProfile([])).id).toBe('accuracy')
    expect(nextFocus(buildProfile([result('2026-01-01', { accuracy: 90 })])).id).toBe('stability')
  })

  it('then picks the weakest aspect', () => {
    expect(nextFocus(buildProfile([result('2026-01-01', { ...ALL_MEASURED, sustain: 30 })])).id).toBe('sustain')
  })

  it('only turns to vibrato once the basics are solid', () => {
    const shaky = [result('2026-01-01', { ...ALL_MEASURED, sustain: 40, vibrato: 25 })]
    const solid = [result('2026-01-01', { ...ALL_MEASURED, vibrato: 25 })]
    expect(nextFocus(buildProfile(shaky)).id).toBe('sustain')
    expect(nextFocus(buildProfile(solid)).id).toBe('vibrato')
  })
})

describe('daily routine', () => {
  const today = new Date(2026, 0, 10)

  it('begins with the range finder when no range is known', () => {
    expect(buildRoutine({ range: null, results: [] }, today).exerciseIds).toEqual(['range-finder'])
  })

  it('warms up, trains the weakest aspect, then adds a different exercise', () => {
    const results = [result('2026-01-09', { ...ALL_MEASURED, sustain: 20 })]
    const { exerciseIds } = buildRoutine({ range: { low: 45, high: 69 }, results }, today)
    expect(exerciseIds[0]).toBe('sirens')
    expect(exerciseIds[1]).toBe('long-tones')
    expect(new Set(exerciseIds).size).toBe(3)
  })
})

describe('streak', () => {
  const today = new Date(2026, 0, 10)

  it('counts consecutive days up to today', () => {
    expect(currentStreak(['2026-01-08', '2026-01-09', '2026-01-10'], today)).toBe(3)
  })

  it('is still alive if today has not happened yet', () => {
    expect(currentStreak(['2026-01-08', '2026-01-09'], today)).toBe(2)
  })

  it('resets after a missed day', () => {
    expect(currentStreak(['2026-01-06', '2026-01-07'], today)).toBe(0)
  })
})
