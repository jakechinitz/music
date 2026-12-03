import { describe, expect, it } from 'vitest'
import { midiToHz, nameToMidi } from '@/shared/music/notes'
import type { Signal } from '@/shared/analysis/signal'
import { performChords } from '@/testing/synth'
import { collapse, followed, heardChords, heardNotes, parseNotes } from './hearing'
import { briefFor, judgeCheck, type SkillCheck } from './index'

const RATE = 16000

/** One strum per beat of each chord given. */
function strum(chords: string[], bpm: number, options: { pauseBeforeBeat?: { beat: number; seconds: number } } = {}): Signal {
  return { samples: performChords(chords, { sampleRate: RATE, bpm, ...options }).samples, sampleRate: RATE }
}

const repeat = <T>(items: T[], times: number) => Array.from({ length: times }, () => items).flat()
const bars = (chords: string[], beatsEach = 4) => chords.flatMap((chord) => repeat([chord], beatsEach))

/** Plucked single notes, one per beat, written as "C4 D4 E4". */
function pluck(notes: string, bpm: number): Signal {
  const beat = Math.round((60 / bpm) * RATE)
  const midis = notes.split(' ').map((name) => nameToMidi(name)!)
  const samples = new Float32Array(midis.length * beat)
  midis.forEach((midi, index) => {
    for (let i = 0; i < beat; i++) {
      const fade = Math.min(1, i / 80) * Math.exp((-3 * i) / beat)
      const phase = (2 * Math.PI * midiToHz(midi) * i) / RATE
      samples[index * beat + i] = 0.4 * fade * (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.15 * Math.sin(3 * phase))
    }
  })
  return { samples, sampleRate: RATE }
}

describe('hearing', () => {
  it('hears which of the expected chords were played, in order', () => {
    const heard = heardChords(strum(bars(['G', 'Em', 'C', 'D'], 2), 80), ['G', 'Em', 'C', 'D'])
    expect(heard.map((chord) => chord.what)).toEqual(['G', 'Em', 'C', 'D'])
  })

  it('hears single notes as pitch classes, whatever the octave', () => {
    const heard = heardNotes(pluck('C4 D4 E4 F3 G3', 90)).map((note) => note.what)
    expect(collapse(heard)).toEqual(parseNotes('C D E F G'))
  })

  it('counts what followed the expected order and what did not', () => {
    expect(followed(['A', 'D', 'E', 'A'], ['A', 'D', 'E', 'A'])).toEqual({ matched: 4, extra: 0 })
    expect(followed(['A', 'D', 'E', 'A'], ['A', 'E', 'A'])).toEqual({ matched: 3, extra: 0 })
    expect(followed(['A', 'D', 'E'], ['A', 'G', 'D', 'E'])).toEqual({ matched: 3, extra: 1 })
  })
})

describe('steady', () => {
  const check: SkillCheck = { kind: 'steady', bpm: 80, seconds: 30, play: 'Strum G.' }

  it('passes even strumming at the tempo', () => {
    const result = judgeCheck(strum(repeat(['G'], 40), 80), check)
    expect(result.passed).toBe(true)
  })

  it('fails when played at a clearly different tempo', () => {
    const result = judgeCheck(strum(repeat(['G'], 50), 100), check)
    expect(result.passed).toBe(false)
    expect(result.results.find((line) => line.label === 'Tempo')?.ok).toBe(false)
  })

  it('fails when the beat stalls, and says so', () => {
    const result = judgeCheck(strum(repeat(['G'], 40), 80, { pauseBeforeBeat: { beat: 20, seconds: 0.25 } }), check)
    expect(result.passed).toBe(false)
    expect(result.advice).toMatch(/stopped/)
  })

  it('accepts eighth notes as the same tempo', () => {
    const result = judgeCheck(strum(repeat(['G'], 80), 160), check)
    expect(result.results.find((line) => line.label === 'Tempo')).toMatchObject({ value: '80 bpm', ok: true })
  })
})

describe('changes', () => {
  const check: SkillCheck = { kind: 'changes', chords: ['A', 'D'], perMinute: 30 }

  it('counts the changes in a minute', () => {
    const fast = judgeCheck(strum(repeat(['A', 'D'], 20), 40), check)
    expect(fast.results[0].value).toBe('39')
    expect(fast.passed).toBe(true)
  })

  it('fails a slow minute and says how far off it was', () => {
    const slow = judgeCheck(strum(repeat(['A', 'A', 'A', 'D', 'D', 'D'], 10), 60), check)
    expect(slow.results[0].value).toBe('19')
    expect(slow.passed).toBe(false)
    expect(slow.advice).toMatch(/11 short/)
  })
})

describe('progression', () => {
  const inTime: SkillCheck = { kind: 'progression', chords: ['G', 'Em', 'C', 'D'], bpm: 60, rounds: 2 }

  it('passes the chords in order and in time', () => {
    expect(judgeCheck(strum(repeat(bars(['G', 'Em', 'C', 'D']), 2), 60), inTime).passed).toBe(true)
  })

  it('fails when a chord is skipped', () => {
    const result = judgeCheck(strum(repeat(bars(['G', 'G', 'C', 'G']), 2), 60), inTime)
    expect(result.passed).toBe(false)
    expect(result.results[0].ok).toBe(false)
  })

  it('fails right chords with a stall at a change', () => {
    const played = strum(repeat(bars(['G', 'Em', 'C', 'D']), 2), 80, { pauseBeforeBeat: { beat: 8, seconds: 0.3 } })
    const result = judgeCheck(played, { ...inTime, bpm: 80 })
    expect(result.results[0].ok).toBe(true)
    expect(result.passed).toBe(false)
    expect(result.advice).toMatch(/stopped/)
  })

  it('out of time, only the order matters', () => {
    const free: SkillCheck = { kind: 'progression', chords: ['A', 'D', 'E'], rounds: 2 }
    expect(judgeCheck(strum(repeat(['A', 'D', 'E'], 2), 30), free).passed).toBe(true)
    expect(briefFor(free).countInBpm).toBeUndefined()
  })
})

describe('notes', () => {
  const scale: SkillCheck = { kind: 'notes', name: 'C major, up and down', notes: 'C D E F G A B C B A G F E D C', bpm: 70 }

  it('passes the right notes in time', () => {
    expect(judgeCheck(pluck('C4 D4 E4 F4 G4 A4 B4 C5 B4 A4 G4 F4 E4 D4 C4', 70), scale).passed).toBe(true)
  })

  it('fails wrong notes', () => {
    const result = judgeCheck(pluck('C4 D4 E4 F#4 G4 A4 A#4 C5 A#4 A4 G4 F#4 E4 D4 C4', 70), scale)
    expect(result.passed).toBe(false)
    expect(result.results[0].ok).toBe(false)
  })
})

describe('tuning', () => {
  it('passes an instrument at pitch and fails one that is flat', () => {
    const check: SkillCheck = { kind: 'tuning' }
    expect(judgeCheck(pluck('E2 A2 D3 G3 B3 E4 B3 G3 D3 A2 E2', 60), check).passed).toBe(true)

    const flat = pluck('E2 A2 D3 G3 B3 E4', 60)
    // Played back 1.5% slower, everything sounds about a quarter of a semitone flat.
    const stretched = Float32Array.from({ length: Math.floor(flat.samples.length / 1.015) }, (_, i) => flat.samples[Math.round(i * 0.985)])
    expect(judgeCheck({ samples: stretched, sampleRate: RATE }, check).passed).toBe(false)
  })
})
