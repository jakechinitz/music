import { describe, expect, it } from 'vitest'
import { PitchDetector } from '@/shared/dsp/pitch'
import { nearestScaleNote, parseKey } from '@/shared/music/keys'
import { centsOff, midiToHz } from '@/shared/music/notes'
import { defaultParams, effects, findEffect, sanitizeParams } from './effects'
import { HarmonyVoices } from './worklets/harmonyVoices'
import { PitchCorrector } from './worklets/pitchCorrector'
import { PitchShifter } from './worklets/pitchShifter'

const SAMPLE_RATE = 48000

function sine(hz: number, seconds: number): Float32Array {
  return Float32Array.from({ length: SAMPLE_RATE * seconds }, (_, i) => Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE))
}

function pitchOf(samples: Float32Array): number {
  const detector = new PitchDetector(SAMPLE_RATE, { frameSize: 4096 })
  return detector.detect(samples, samples.length - detector.frameSize)!.hz
}

describe('effect registry', () => {
  it('gives every effect a unique id and valid defaults', () => {
    expect(new Set(effects.map((effect) => effect.id)).size).toBe(effects.length)
    for (const effect of effects) {
      expect(sanitizeParams(effect, defaultParams(effect)), effect.id).toEqual(defaultParams(effect))
    }
  })

  it('clamps numbers, rejects unknown names and repairs bad choices', () => {
    const reverb = findEffect('reverb')!
    expect(sanitizeParams(reverb, { mix: 7, size: 'big', bogus: 1 })).toEqual({ mix: 1, size: 1.8 })
    expect(sanitizeParams(findEffect('delay')!, { time: 'forever' })).toEqual({ time: '1/4' })
  })
})

describe('PitchShifter', () => {
  it.each([
    ['a major third up', 4],
    ['a fifth up', 7],
    ['an octave down', -12],
  ])('shifts %s', (_name, semitones) => {
    const shifter = new PitchShifter(SAMPLE_RATE)
    shifter.tune(SAMPLE_RATE / 220)
    const ratio = 2 ** (semitones / 12)
    const shifted = sine(220, 0.5).map((sample) => shifter.process(sample, ratio))
    const { midi, cents } = centsOff(pitchOf(shifted))
    expect(midi).toBe(57 + semitones)
    expect(Math.abs(cents)).toBeLessThan(10)
  })
})

describe('HarmonyVoices', () => {
  const harmonise = (leadMidi: number, steps: number, key: string) => {
    const voices = new HarmonyVoices(SAMPLE_RATE, 2)
    const lead = sine(midiToHz(leadMidi), 1)
    const output = new Float32Array(lead.length)
    for (let start = 0; start < lead.length; start += 128) {
      voices.process(lead.subarray(start, start + 128), output.subarray(start, start + 128), [{ steps }], parseKey(key))
    }
    return centsOff(pitchOf(output)).midi
  }

  it('sings a major third above C and a minor third above D in C major', () => {
    expect(harmonise(60, 2, 'C')).toBe(64)
    expect(harmonise(62, 2, 'C')).toBe(65)
  })

  it('follows the key: a third above C is E flat in C minor', () => {
    expect(harmonise(60, 2, 'Cm')).toBe(63)
  })

  it('sings below the lead', () => {
    expect(harmonise(64, -2, 'C')).toBe(60)
  })
})

describe('PitchCorrector', () => {
  /** Sings one off-pitch note through the corrector and reports where it came out, in cents from `midi`. */
  const correct = (midi: number, offCents: number, key: string, strength: number) => {
    const corrector = new PitchCorrector(SAMPLE_RATE)
    const sung = sine(midiToHz(midi + offCents / 100), 1)
    const output = new Float32Array(sung.length)
    for (let start = 0; start < sung.length; start += 128) {
      corrector.process(sung.subarray(start, start + 128), output.subarray(start, start + 128), { key: parseKey(key), strength, speed: 0.6 })
    }
    return (Math.log2(pitchOf(output) / midiToHz(midi)) * 1200)
  }

  it('pulls a flat note up onto the note', () => {
    expect(Math.abs(correct(57, -35, 'C', 1))).toBeLessThan(8)
  })

  it('pulls a sharp note down onto the note', () => {
    expect(Math.abs(correct(60, 30, 'C', 1))).toBeLessThan(8)
  })

  it('corrects only part of the way at half strength', () => {
    const result = correct(57, -40, 'C', 0.5)
    expect(result).toBeLessThan(-12)
    expect(result).toBeGreaterThan(-28)
  })

  it('aims for notes of the key, not just any semitone', () => {
    // A slightly flat C sharp is not in C major: the nearest notes of the key are C and D.
    expect(nearestScaleNote(60.9, parseKey('C'))).toBe(60)
    expect(nearestScaleNote(61.2, parseKey('C'))).toBe(62)
    expect(nearestScaleNote(61.2, parseKey('D'))).toBe(61)
  })
})
