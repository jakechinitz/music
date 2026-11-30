import { describe, expect, it } from 'vitest'
import { chordChroma, parseChord } from '../music/chords'
import { diatonicShift, parseKey } from '../music/keys'
import { centsOff, midiToHz, midiToName, nameToMidi } from '../music/notes'
import { ChromaExtractor, chromaSimilarity } from './chroma'
import { PitchDetector } from './pitch'

const SAMPLE_RATE = 48000

/** A note with a few overtones, roughly like a plucked string or a voice. */
function tone(midiNotes: number[], samples: number): Float32Array {
  const out = new Float32Array(samples)
  for (const midi of midiNotes) {
    for (let harmonic = 1; harmonic <= 4; harmonic++) {
      const omega = (2 * Math.PI * midiToHz(midi) * harmonic) / SAMPLE_RATE
      for (let i = 0; i < samples; i++) out[i] += Math.sin(omega * i) / (harmonic * midiNotes.length)
    }
  }
  return out
}

describe('notes', () => {
  it('converts between names, MIDI numbers and frequencies', () => {
    expect(nameToMidi('A4')).toBe(69)
    expect(midiToName(60)).toBe('C4')
    expect(midiToHz(69)).toBe(440)
    expect(centsOff(446).cents).toBeCloseTo(23.4, 0)
  })
})

describe('chords', () => {
  it('reads common chord symbols', () => {
    expect(parseChord('C')?.tones).toEqual([0, 4, 7])
    expect(parseChord('Am7')?.tones).toEqual([9, 0, 4, 7])
    expect(parseChord('F#m')?.tones).toEqual([6, 9, 1])
    expect(parseChord('Dsus4')?.tones).toEqual([2, 7, 9])
    expect(parseChord('Cmaj7')?.tones).toEqual([0, 4, 7, 11])
    expect(parseChord('G/B')?.bass).toBe(11)
    expect(parseChord('N.C.')).toBeNull()
  })
})

describe('keys', () => {
  it('harmonises a third above within the key', () => {
    const cMajor = parseKey('C')
    expect(diatonicShift(60, cMajor, 2)).toBe(4) // C → E, a major third
    expect(diatonicShift(62, cMajor, 2)).toBe(3) // D → F, a minor third
    expect(diatonicShift(64, cMajor, -2)).toBe(-4) // E → C below
    expect(diatonicShift(60, cMajor, 7)).toBe(12)
  })
})

describe('pitch detection', () => {
  it('finds the pitch of a sung-like tone', () => {
    const detector = new PitchDetector(SAMPLE_RATE)
    for (const midi of [45, 57, 64, 72, 79]) {
      const estimate = detector.detect(tone([midi], 2048))
      expect(estimate, `midi ${midi}`).not.toBeNull()
      expect(Math.abs(centsOff(estimate!.hz).cents)).toBeLessThan(5)
      expect(centsOff(estimate!.hz).midi).toBe(midi)
    }
  })

  it('reports nothing for noise', () => {
    const noise = Float32Array.from({ length: 2048 }, () => Math.random() * 2 - 1)
    expect(new PitchDetector(SAMPLE_RATE).detect(noise)).toBeNull()
  })
})

describe('chroma', () => {
  it('matches played chords to their own symbol better than to others', () => {
    const extractor = new ChromaExtractor(SAMPLE_RATE)
    const played = {
      G: [43, 47, 50, 55, 59, 67],
      C: [48, 52, 55, 60, 64],
      Em: [40, 47, 52, 55, 59, 64],
      D: [50, 57, 62, 66],
    }
    for (const [symbol, notes] of Object.entries(played)) {
      const chroma = extractor.extract(tone(notes, extractor.frameSize))!
      const scores = Object.keys(played).map((candidate) => ({
        candidate,
        score: chromaSimilarity(chroma, chordChroma(parseChord(candidate))),
      }))
      const best = scores.sort((a, b) => b.score - a.score)[0]
      expect(best.candidate, JSON.stringify(scores)).toBe(symbol)
    }
  })
})
