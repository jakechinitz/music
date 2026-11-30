import type { PitchSample } from './types'

/** Test helper: fabricates the pitch samples a singer would produce. */
export interface SungPhrase {
  /** Pitch at each moment (seconds since the phrase began), as a fractional MIDI number. */
  midi: (time: number) => number
  seconds: number
  startAt?: number
  level?: (time: number) => number
}

const READINGS_PER_SECOND = 60

export function sing(...phrases: SungPhrase[]): PitchSample[] {
  return phrases.flatMap(({ midi, seconds, startAt = 0, level = () => 0.1 }) =>
    Array.from({ length: Math.floor(seconds * READINGS_PER_SECOND) }, (_, index) => {
      const time = index / READINGS_PER_SECOND
      return { time: startAt + time, midi: midi(time), level: level(time) }
    }),
  )
}

export const steady = (midi: number) => () => midi

/** A note with vibrato: `rateHz` swings per second, `extentCents` either side. */
export const wobbling = (midi: number, rateHz: number, extentCents: number) => (time: number) =>
  midi + (extentCents / 100) * Math.sin(2 * Math.PI * rateHz * time)
