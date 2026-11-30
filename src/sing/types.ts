/** The aspects of a voice this section measures and trains. */
export type Aspect = 'accuracy' | 'stability' | 'range' | 'sustain' | 'agility' | 'vibrato'

/** Lowest and highest comfortable notes, as MIDI numbers. */
export interface VoiceRange {
  low: number
  high: number
}

/** One detected pitch at one moment. `midi` is fractional: 69.5 is a quarter-tone above A4. */
export interface PitchSample {
  /** Seconds since the singer was asked to start. */
  time: number
  midi: number
  /** Loudness, 0..1. */
  level: number
}

/** One finished exercise, as it is kept in history. */
export interface ExerciseResult {
  exerciseId: string
  /** Local calendar day, see `dayKey`. */
  day: string
  /** 0..100, or null for exercises that are not scored. */
  score: number | null
  aspects: Partial<Record<Aspect, number>>
}
