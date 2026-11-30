import { describe, expect, it } from 'vitest'
import { comfortZone } from '../range'
import { sing, steady, wobbling } from '../testVoice'
import type { PitchSample, VoiceRange } from '../types'
import { exercises, findExercise } from './index'
import type { Exercise, Step, Take } from './types'

const RANGE: VoiceRange = { low: 45, high: 69 }
const OPTIONS = { short: false, seed: 7 }

/** Sings every target of a step, each note off by a fixed number of cents. */
function singTargets(step: Step, centsOff: (noteIndex: number) => number = () => 0): PitchSample[] {
  return sing(
    ...step.targets.map((target, index) => ({
      midi: steady(target.midi + centsOff(index) / 100),
      seconds: Math.min(target.seconds, 4),
      // Trail the display slightly, as a real singer does.
      startAt: target.start + 0.1,
    })),
  )
}

function run(exercise: Exercise, performance: (step: Step) => PitchSample[]) {
  const takes: Take[] = exercise.plan(RANGE, OPTIONS).map((step) => ({ step, samples: performance(step) }))
  return exercise.evaluate(takes, RANGE)
}

describe('every exercise', () => {
  it('plans steps that stay inside the singer\'s range', () => {
    for (const exercise of exercises) {
      for (const step of exercise.plan(RANGE, OPTIONS)) {
        for (const midi of [...step.reference, ...step.targets.map((target) => target.midi)]) {
          expect(midi, `${exercise.id}: ${step.title}`).toBeGreaterThanOrEqual(RANGE.low)
          expect(midi, `${exercise.id}: ${step.title}`).toBeLessThanOrEqual(RANGE.high)
        }
      }
    }
  })

  it('plans fewer steps for the short routine', () => {
    for (const exercise of exercises) {
      const short = exercise.plan(RANGE, { ...OPTIONS, short: true }).length
      expect(short, exercise.id).toBeLessThanOrEqual(exercise.plan(RANGE, OPTIONS).length)
    }
  })

  it('copes with silence', () => {
    for (const exercise of exercises) {
      const outcome = run(exercise, () => [])
      expect(outcome.score ?? 0, exercise.id).toBe(0)
      expect(outcome.aspects, exercise.id).toEqual({})
      expect(outcome.tip.length).toBeGreaterThan(20)
      for (const step of exercise.plan(RANGE, OPTIONS)) {
        expect(exercise.review({ step, samples: [] }).tone, exercise.id).toBe('bad')
      }
    }
  })
})

describe('range finder', () => {
  it('reports the range that was sung', () => {
    const outcome = run(findExercise('range-finder')!, (step) =>
      step.title.includes('lowest')
        ? sing({ midi: (t) => Math.max(43, 55 - 3 * t), seconds: 7 })
        : sing({ midi: (t) => Math.min(72, 55 + 4 * t), seconds: 7 }),
    )
    expect(outcome.range).toEqual({ low: 43, high: 72 })
    expect(outcome.aspects.range).toBeGreaterThan(80)
  })
})

describe('pitch matching', () => {
  const exercise = findExercise('pitch-matching')!

  it('scores in-tune singing highly', () => {
    const outcome = run(exercise, (step) => singTargets(step))
    expect(outcome.score).toBeGreaterThan(95)
    expect(outcome.aspects.accuracy).toBe(outcome.score)
  })

  it('tells a flat singer they are flat', () => {
    const outcome = run(exercise, (step) => singTargets(step, () => -35))
    expect(outcome.score).toBeLessThan(40)
    expect(outcome.tip).toMatch(/35 cents flat/)
  })

  it('notices the right note in the wrong octave', () => {
    const outcome = run(exercise, (step) => singTargets(step, () => -1200))
    expect(outcome.tip).toMatch(/different octave/)
  })
})

describe('long tones', () => {
  const exercise = findExercise('long-tones')!

  it('rewards a long steady note', () => {
    const outcome = run(exercise, (step) => sing({ midi: steady(step.targets[0].midi), seconds: 20 }))
    expect(outcome.aspects.sustain).toBeGreaterThan(95)
    expect(outcome.aspects.stability).toBeGreaterThan(95)
  })

  it('spots support fading at the end of the breath', () => {
    const outcome = run(exercise, (step) => sing({ midi: (t) => step.targets[0].midi - 0.06 * t, seconds: 10 }))
    expect(outcome.tip).toMatch(/sag/)
  })

  it('suggests breath work for short holds', () => {
    const outcome = run(exercise, (step) => sing({ midi: steady(step.targets[0].midi), seconds: 4 }))
    expect(outcome.aspects.sustain).toBeLessThan(20)
    expect(outcome.tip).toMatch(/hiss/)
  })
})

describe('sirens', () => {
  it('scores a full smooth slide well and stays out of the profile', () => {
    const zone = comfortZone(RANGE)
    const span = zone.high - zone.low
    const outcome = run(findExercise('sirens')!, () =>
      sing({ midi: (t) => zone.low + span * Math.sin((Math.PI * t) / 8), seconds: 8 }),
    )
    expect(outcome.score).toBeGreaterThan(90)
    expect(outcome.aspects).toEqual({})
  })
})

describe('scales', () => {
  const exercise = findExercise('scales')!

  it('scores an accurate scale highly', () => {
    expect(run(exercise, (step) => singTargets(step)).aspects.agility).toBeGreaterThan(90)
  })

  it('points at a flat top note', () => {
    const outcome = run(exercise, (step) => singTargets(step, (note) => (note === 4 ? -45 : 0)))
    expect(outcome.tip).toMatch(/top note lands about 45 cents flat/)
  })

  it('points at going flat on the way down', () => {
    const outcome = run(exercise, (step) => singTargets(step, (note) => (note > 4 ? -40 : 0)))
    expect(outcome.tip).toMatch(/way down/)
  })
})

describe('intervals', () => {
  it('names the leap that falls short', () => {
    const outcome = run(findExercise('intervals')!, (step) =>
      singTargets(step, (note) => (note === 1 && step.title.includes('fifth') ? -50 : 0)),
    )
    expect(outcome.tip).toMatch(/fifth falls about 50 cents short/)
  })
})

describe('vibrato check', () => {
  const exercise = findExercise('vibrato')!

  it('describes a healthy vibrato', () => {
    const outcome = run(exercise, (step) => sing({ midi: wobbling(step.targets[0].midi, 5.8, 35), seconds: 6 }))
    expect(outcome.aspects.vibrato).toBeGreaterThan(85)
    expect(outcome.metrics[0].value).toMatch(/5\.[5-9] per second/)
  })

  it('is kind about a straight tone', () => {
    const outcome = run(exercise, (step) => sing({ midi: steady(step.targets[0].midi), seconds: 6 }))
    expect(outcome.aspects.vibrato).toBe(25)
    expect(outcome.tip).toMatch(/completely normal/)
  })

  it('flags a slow wobble', () => {
    const outcome = run(exercise, (step) => sing({ midi: wobbling(step.targets[0].midi, 4, 60), seconds: 6 }))
    expect(outcome.tip).toMatch(/slow/)
  })
})
