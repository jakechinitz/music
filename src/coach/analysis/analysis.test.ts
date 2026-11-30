import { describe, expect, it } from 'vitest'
import { midiToHz } from '@/shared/music/notes'
import { measureRhythm } from './rhythm'
import { downsample, type Signal } from './signal'
import { measureTuning } from './tuning'
import { measureVoice } from './voice'

const RATE = 16000

interface SungNote {
  midi: number
  seconds: number
  /** Cents away from the note it should be. */
  off?: number
  /** Start this many cents low and slide up over the first 150 ms. */
  scoop?: number
  /** Sink this many cents over the last third. */
  sag?: number
  level?: number
}

/** A voice-like tone following a list of notes, with short gaps between them. */
function sing(notes: SungNote[]): Signal {
  const samples: number[] = []
  let phase = 0
  for (const note of notes) {
    const count = Math.round(note.seconds * RATE)
    for (let i = 0; i < count; i++) {
      const t = i / RATE
      const scoop = note.scoop ? -note.scoop * Math.max(0, 1 - t / 0.15) : 0
      const sagFrom = note.seconds * 0.66
      const sag = note.sag && t > sagFrom ? (-note.sag * (t - sagFrom)) / (note.seconds - sagFrom) : 0
      const cents = (note.off ?? 0) + scoop + sag
      phase += (2 * Math.PI * midiToHz(note.midi + cents / 100)) / RATE
      const envelope = Math.min(1, t / 0.02, (note.seconds - t) / 0.02)
      samples.push(envelope * (note.level ?? 0.3) * (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)))
    }
    for (let i = 0; i < 0.08 * RATE; i++) samples.push(0)
  }
  return { samples: Float32Array.from(samples), sampleRate: RATE }
}

/** Plucked chords at the given moments. `detuneCents` shifts every string. */
function strum(times: number[], options: { detuneCents?: number; levels?: number[] } = {}): Signal {
  const chord = [43, 47, 50, 55, 59, 67]
  const samples = new Float32Array(Math.ceil((times.at(-1)! + 1) * RATE))
  times.forEach((time, index) => {
    const level = options.levels?.[index % options.levels.length] ?? 1
    for (const midi of chord) {
      for (let harmonic = 1; harmonic <= 3; harmonic++) {
        const omega = (2 * Math.PI * midiToHz(midi + (options.detuneCents ?? 0) / 100) * harmonic) / RATE
        const start = Math.round(time * RATE)
        const ring = 0.6 * RATE
        for (let i = 0; i < ring && start + i < samples.length; i++) {
          // Fades to nothing, so the end of a note is not mistaken for an attack.
          const fade = Math.exp((-6 * i) / RATE) * (1 - i / ring)
          samples[start + i] += (level * 0.1 * Math.sin(omega * i) * fade) / harmonic
        }
      }
    }
  })
  return { samples, sampleRate: RATE }
}

const steady = (count: number, gap: number) => Array.from({ length: count }, (_, i) => 0.3 + i * gap)

describe('measureVoice', () => {
  const melody = [60, 62, 64, 65, 67, 65, 64, 62, 60, 64, 67, 72, 67, 64, 60]

  it('hears a singer who is in tune', async () => {
    const voice = await measureVoice(sing(melody.map((midi) => ({ midi, seconds: 0.7 }))))
    expect(voice).toMatchObject({ noteCount: melody.length, lowestMidi: 60, highestMidi: 72 })
    expect(Math.abs(voice!.biasCents)).toBeLessThan(6)
    expect(voice!.inTunePercent).toBeGreaterThan(90)
    expect(voice!.scoopPercent).toBe(0)
    expect(voice!.saggingEndsPercent).toBe(0)
  })

  it('hears high notes going flat', async () => {
    const voice = await measureVoice(sing(melody.map((midi) => ({ midi, seconds: 0.7, off: midi >= 67 ? -32 : -4 }))))
    expect(voice!.highNotesBiasCents).toBeLessThan(-24)
    expect(voice!.lowNotesBiasCents).toBeGreaterThan(-12)
    expect(voice!.moments.flattestNotes.length).toBeGreaterThan(0)
  })

  it('hears scooping into notes and sagging at the ends', async () => {
    const voice = await measureVoice(
      sing(melody.map((midi, index) => ({ midi, seconds: 0.9, scoop: index % 2 ? 90 : 0, sag: index % 3 === 0 ? 60 : 0 }))),
    )
    expect(voice!.scoopPercent).toBeGreaterThan(35)
    expect(voice!.scoopPercent).toBeLessThan(60)
    expect(voice!.saggingEndsPercent).toBeGreaterThan(25)
    expect(voice!.saggingEndsPercent).toBeLessThan(45)
    expect(voice!.moments.scoops.length).toBeGreaterThan(4)
  })

  it('hears how much the volume varies', async () => {
    const flat = await measureVoice(sing(melody.map((midi) => ({ midi, seconds: 0.5 }))))
    const shaped = await measureVoice(sing(melody.map((midi, index) => ({ midi, seconds: 0.5, level: index % 2 ? 0.1 : 0.4 }))))
    expect(flat!.dynamicRangeDb).toBeLessThan(2)
    expect(shaped!.dynamicRangeDb).toBeGreaterThan(9)
  })

  it('says nothing about a recording with no singing', async () => {
    expect(await measureVoice({ samples: new Float32Array(RATE * 2), sampleRate: RATE })).toBeNull()
  })
})

describe('measureRhythm', () => {
  it('hears steady strumming', () => {
    const rhythm = measureRhythm(strum(steady(32, 0.5)))!
    expect(rhythm.pulsesPerMinute).toBeGreaterThan(116)
    expect(rhythm.pulsesPerMinute).toBeLessThan(124)
    expect(rhythm.unevennessPercent).toBeLessThan(3)
    expect(Math.abs(rhythm.tempoChangePercent)).toBeLessThan(3)
    expect(rhythm.hesitations).toEqual([])
  })

  it('hears rushing', () => {
    // Each gap 1% shorter than the last: about 27% faster by the end.
    const times = [0.3]
    for (let i = 0, gap = 0.5; i < 32; i++, gap *= 0.99) times.push(times.at(-1)! + gap)
    const rhythm = measureRhythm(strum(times))!
    expect(rhythm.tempoChangePercent).toBeGreaterThan(12)
    expect(rhythm.hesitations).toEqual([])
  })

  it('hears hesitations before chord changes', () => {
    const times = [0.3]
    for (let i = 1; i < 32; i++) times.push(times.at(-1)! + (i % 8 === 0 ? 0.68 : 0.5))
    const rhythm = measureRhythm(strum(times))!
    expect(rhythm.hesitations).toHaveLength(3)
    expect(rhythm.hesitations[0]).toBeCloseTo(times[7], 0)
  })

  it('hears uneven timing', () => {
    // Every strum up to 50 ms early or late, with no pattern to it.
    let seed = 11
    const jitter = () => (((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1) * 0.05
    const rhythm = measureRhythm(strum(steady(40, 0.5).map((time) => time + jitter())))!
    expect(rhythm.unevennessPercent).toBeGreaterThan(6)
    expect(rhythm.pulsesPerMinute).toBeGreaterThan(110)
    expect(rhythm.pulsesPerMinute).toBeLessThan(130)
  })

  it('hears uneven strum volume', () => {
    expect(measureRhythm(strum(steady(32, 0.5), { levels: [1, 0.4, 0.8, 0.35] }))!.loudnessSpreadDb).toBeGreaterThan(3.5)
    expect(measureRhythm(strum(steady(32, 0.5)))!.loudnessSpreadDb).toBeLessThan(1.5)
  })

  it('gives the same answer at the sample rates browsers decode to', () => {
    const times = [0.3]
    for (let i = 1; i < 40; i++) times.push(times.at(-1)! + (i % 8 === 0 ? 0.7 : 0.5))
    const recorded = strum(times)
    // The same performance as a browser would hand it over: 44.1 kHz, then reduced by three.
    const resampled = Float32Array.from({ length: Math.floor((recorded.samples.length * 14700) / RATE) }, (_, i) => {
      const position = (i * RATE) / 14700
      const whole = Math.floor(position)
      return recorded.samples[whole] + (recorded.samples[whole + 1] - recorded.samples[whole] || 0) * (position - whole)
    })
    const a = measureRhythm(recorded)!
    const b = measureRhythm({ samples: resampled, sampleRate: 14700 })!
    expect(b.onsetCount).toBe(a.onsetCount)
    expect(b.hesitations).toHaveLength(4)
    expect(a.hesitations).toHaveLength(4)
  })
})

describe('measureTuning', () => {
  it('hears an instrument at standard pitch', () => {
    const tuning = measureTuning(strum(steady(12, 0.5)))!
    expect(Math.abs(tuning.offsetCents)).toBeLessThan(6)
    expect(tuning.agreement).toBeGreaterThan(0.7)
  })

  it('hears an instrument that is flat all over', () => {
    const tuning = measureTuning(strum(steady(12, 0.5), { detuneCents: -25 }))!
    expect(tuning.offsetCents).toBeLessThan(-18)
    expect(tuning.offsetCents).toBeGreaterThan(-32)
  })
})

describe('downsample', () => {
  it('brings 48 kHz audio down to the analysis rate', () => {
    const reduced = downsample({ samples: new Float32Array(48000), sampleRate: 48000 })
    expect(reduced.sampleRate).toBe(16000)
    expect(reduced.samples).toHaveLength(16000)
  })
})
