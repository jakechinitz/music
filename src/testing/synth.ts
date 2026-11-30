import { parseChord } from '@/shared/music/chords'
import { midiToHz } from '@/shared/music/notes'

/**
 * Synthesises rough performances for tests: strummed chords with decaying
 * harmonics, at any tempo, with optional pauses and a sung melody on top.
 */
export interface PerformanceOptions {
  sampleRate: number
  bpm: number
  /** Seconds of silence inserted before the given beat. */
  pauseBeforeBeat?: { beat: number; seconds: number }
  /** Adds a voice-like tone wandering over the chords. */
  melody?: boolean
  /** Amount of white noise, 0..1. */
  noise?: number
  /** Loudness of each beat, e.g. to make choruses louder than verses. */
  gainAtBeat?: (beat: number) => number
}

export interface Performance {
  samples: Float32Array
  /** Which beat of the song is sounding at a time in seconds (fractional). Negative during lead-in silence. */
  beatAt(seconds: number): number
}

export function performChords(chords: string[], options: PerformanceOptions): Performance {
  const { sampleRate, bpm, pauseBeforeBeat, melody = false, noise = 0, gainAtBeat = () => 1 } = options
  const beatSamples = Math.round((60 / bpm) * sampleRate)
  const pauseSamples = Math.round((pauseBeforeBeat?.seconds ?? 0) * sampleRate)
  const samples = new Float32Array(chords.length * beatSamples + pauseSamples)
  const beatStarts: number[] = []

  let cursor = 0
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  chords.forEach((symbol, beat) => {
    if (pauseBeforeBeat?.beat === beat) cursor += pauseSamples
    beatStarts.push(cursor)
    const notes = voicing(symbol)
    if (melody && notes.length) notes.push(notes[Math.floor(random() * notes.length)] + 12)
    for (const midi of notes) {
      for (let harmonic = 1; harmonic <= 5; harmonic++) {
        const omega = (2 * Math.PI * midiToHz(midi) * harmonic) / sampleRate
        const level = (0.5 * gainAtBeat(beat)) / (harmonic * notes.length)
        for (let i = 0; i < beatSamples; i++) {
          // Each strum rings and fades, like a plucked string.
          samples[cursor + i] += Math.sin(omega * i) * level * Math.exp((-2.5 * i) / beatSamples)
        }
      }
    }
    cursor += beatSamples
  })

  if (noise > 0) for (let i = 0; i < samples.length; i++) samples[i] += (random() * 2 - 1) * noise

  return {
    samples,
    beatAt(seconds) {
      const sample = seconds * sampleRate
      let beat = 0
      while (beat + 1 < beatStarts.length && beatStarts[beat + 1] <= sample) beat++
      return beat + Math.min(1, (sample - beatStarts[beat]) / beatSamples)
    },
  }
}

/** A guitar-like spread of the chord: bass note low, the other tones above it. */
function voicing(symbol: string): number[] {
  const chord = parseChord(symbol)
  if (!chord) return []
  const bass = 40 + ((chord.bass ?? chord.root) - 4 + 12) % 12
  const upper = chord.tones.map((tone) => 52 + ((tone - 4 + 12) % 12))
  return [bass, ...upper, upper[0] + 12]
}
