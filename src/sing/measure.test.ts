import { describe, expect, it } from 'vitest'
import {
  measureAccuracy,
  measureGlide,
  measureLoudness,
  measureOnset,
  measureRange,
  measureStability,
  measureSustain,
  measureVibrato,
  segments,
} from './measure'
import { sing, steady, wobbling } from './testVoice'

describe('accuracy', () => {
  it('reports how far and in which direction a note is off', () => {
    const flat = measureAccuracy(sing({ midi: steady(59.7), seconds: 2 }), 60)!
    expect(flat.biasCents).toBeCloseTo(-30)
    expect(flat.meanAbsCents).toBeCloseTo(30)
    expect(flat.inTunePercent).toBe(0)

    const inTune = measureAccuracy(sing({ midi: steady(60.05), seconds: 2 }), 60)!
    expect(inTune.inTunePercent).toBe(100)
    expect(inTune.octaveOff).toBe(false)
  })

  it('recognises the right note in the wrong octave', () => {
    expect(measureAccuracy(sing({ midi: steady(48.1), seconds: 2 }), 60)!.octaveOff).toBe(true)
  })

  it('says nothing about silence', () => {
    expect(measureAccuracy([], 60)).toBeNull()
  })
})

describe('stability', () => {
  it('sees a steady note as steady, even with vibrato', () => {
    expect(measureStability(sing({ midi: steady(60), seconds: 4 }))!.deviationCents).toBeLessThan(1)
    expect(measureStability(sing({ midi: wobbling(60, 5.5, 40), seconds: 4 }))!.deviationCents).toBeLessThan(8)
  })

  it('measures a note that sags flat', () => {
    const sagging = measureStability(sing({ midi: (t) => 60 - 0.1 * t, seconds: 5 }))!
    expect(sagging.driftCents).toBeLessThan(-25)
    expect(sagging.deviationCents).toBeGreaterThan(10)
  })
})

describe('onset', () => {
  it('measures a scoop up into the note', () => {
    const scoop = (t: number) => (t < 0.5 ? 59 + 2 * t : 60)
    const onset = measureOnset(sing({ midi: scoop, seconds: 2 }), 60)!
    expect(onset.initialCents).toBeLessThan(-60)
    expect(onset.settleSeconds).toBeGreaterThan(0.3)
    expect(onset.settleSeconds).toBeLessThan(0.5)
  })

  it('reports an immediate settle for a clean start', () => {
    expect(measureOnset(sing({ midi: steady(60), seconds: 2 }), 60)!.settleSeconds).toBe(0)
  })
})

describe('sustain', () => {
  it('finds the longest steadily held note', () => {
    const samples = sing(
      { midi: steady(57), seconds: 2 },
      { midi: steady(60), seconds: 6, startAt: 3 },
      { midi: steady(64), seconds: 1, startAt: 10 },
    )
    const sustain = measureSustain(samples)!
    expect(sustain.seconds).toBeCloseTo(6, 0)
    expect(sustain.midi).toBeCloseTo(60)
  })

  it('does not count a slide as a held note', () => {
    expect(measureSustain(sing({ midi: (t) => 50 + 3 * t, seconds: 6 }))!.seconds).toBeLessThan(0.6)
  })
})

describe('range', () => {
  it('uses held notes and ignores squeaks', () => {
    const samples = sing(
      { midi: steady(45), seconds: 1 },
      { midi: steady(67), seconds: 1, startAt: 2 },
      { midi: steady(80), seconds: 0.05, startAt: 4 },
    )
    expect(measureRange(samples)).toEqual({ low: 45, high: 67 })
  })
})

describe('vibrato', () => {
  it('measures rate and extent', () => {
    const vibrato = measureVibrato(sing({ midi: wobbling(60, 5.5, 40), seconds: 4 }))!
    expect(vibrato.present).toBe(true)
    expect(vibrato.rateHz).toBeCloseTo(5.5, 0)
    expect(vibrato.extentCents).toBeGreaterThan(37)
    expect(vibrato.extentCents).toBeLessThan(43)
  })

  it('finds none in a straight tone or a slow drift', () => {
    expect(measureVibrato(sing({ midi: steady(60), seconds: 4 }))!.present).toBe(false)
    expect(measureVibrato(sing({ midi: (t) => 60 + 0.05 * t, seconds: 4 }))!.present).toBe(false)
  })
})

describe('glide', () => {
  it('measures the span of a smooth siren', () => {
    const glide = measureGlide(sing({ midi: (t) => 50 + 12 * Math.sin((Math.PI * t) / 6), seconds: 6 }))!
    expect(glide.high - glide.low).toBeGreaterThan(11)
    expect(glide.breaks).toBe(0)
  })

  it('counts a voice crack', () => {
    const cracked = (t: number) => (t < 2 ? 50 + 3 * t : 60 + 3 * (t - 2))
    expect(measureGlide(sing({ midi: cracked, seconds: 4 }))!.breaks).toBe(1)
  })
})

describe('loudness', () => {
  it('tells an even note from a swelling one', () => {
    const even = measureLoudness(sing({ midi: steady(60), seconds: 3 }))!
    const swelling = measureLoudness(sing({ midi: steady(60), seconds: 3, level: (t) => 0.05 + 0.1 * t }))!
    expect(even.deviationDb).toBeLessThan(0.1)
    expect(swelling.deviationDb).toBeGreaterThan(2)
  })
})

describe('segments', () => {
  it('splits at pauses', () => {
    const samples = sing({ midi: steady(60), seconds: 1 }, { midi: steady(60), seconds: 1, startAt: 2 })
    expect(segments(samples)).toHaveLength(2)
  })
})
