import { hzToMidi } from '@/shared/music/notes'

export interface GuitarString {
  /** 6 is the thickest string, 1 the thinnest. */
  number: number
  note: string
  midi: number
}

/** Standard tuning, thickest string first. */
export const GUITAR_STRINGS: GuitarString[] = [
  { number: 6, note: 'E2', midi: 40 },
  { number: 5, note: 'A2', midi: 45 },
  { number: 4, note: 'D3', midi: 50 },
  { number: 3, note: 'G3', midi: 55 },
  { number: 2, note: 'B3', midi: 59 },
  { number: 1, note: 'E4', midi: 64 },
]

/** Closer than this counts as in tune; finer than most ears can hear on a guitar. */
export const IN_TUNE_CENTS = 5

export interface TuningReading {
  string: GuitarString
  /** Distance from that string's target: negative is flat (too low), positive is sharp. */
  cents: number
}

/** Which string a pitch most likely belongs to, and how far it is from that string's note. */
export function readTuning(hz: number): TuningReading {
  const midi = hzToMidi(hz)
  const string = GUITAR_STRINGS.reduce((nearest, candidate) =>
    Math.abs(candidate.midi - midi) < Math.abs(nearest.midi - midi) ? candidate : nearest,
  )
  return { string, cents: (midi - string.midi) * 100 }
}

export function tuningAdvice(cents: number): 'in-tune' | 'tighten' | 'loosen' {
  if (Math.abs(cents) <= IN_TUNE_CENTS) return 'in-tune'
  return cents < 0 ? 'tighten' : 'loosen'
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
