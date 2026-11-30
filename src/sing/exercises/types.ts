import type { Aspect, PitchSample, VoiceRange } from '../types'

/** A note the singer should hit, drawn as a bar on the pitch display. */
export interface TargetNote {
  midi: number
  /** Seconds after the singer is asked to start. */
  start: number
  seconds: number
}

/** One listen-then-sing round of an exercise. */
export interface Step {
  title: string
  /** What to do while the microphone is listening. */
  prompt: string
  /** Notes played before the singer starts (MIDI numbers). */
  reference: number[]
  /** Length of each reference note. */
  referenceSeconds: number
  targets: TargetNote[]
  /** How long the microphone listens at most. */
  seconds: number
  /** Finish early once the singer has sung and then gone quiet. */
  endsOnSilence?: boolean
  /** Lowest and highest notes the pitch display should show when there are no targets. */
  view?: VoiceRange
}

/** What the microphone heard during one step. */
export interface Take {
  step: Step
  samples: PitchSample[]
}

export interface PlanOptions {
  /** Fewer rounds, for the five-minute routine. */
  short: boolean
  /** Varies which notes are picked from one run to the next. */
  seed: number
}

/** Quick feedback shown right after a step. */
export interface StepReview {
  text: string
  tone: 'good' | 'ok' | 'bad'
}

export interface Metric {
  label: string
  value: string
}

/** The result of a whole exercise. */
export interface Outcome {
  /** 0..100, or null for exercises that are not scored. */
  score: number | null
  /** Scores that feed the voice profile. */
  aspects: Partial<Record<Aspect, number>>
  metrics: Metric[]
  /** The single most useful piece of advice, chosen from what was measured. */
  tip: string
  /** Set by the range finder. */
  range?: VoiceRange
}

/**
 * An exercise: how to explain it, which notes to ask for, and how to turn
 * what was sung into feedback. Add one by creating a file in this folder and
 * listing it in `index.ts`.
 */
export interface Exercise {
  id: string
  title: string
  /** One line: what this trains. */
  trains: string
  /** Why it is worth doing. */
  why: string
  howTo: string[]
  minutes: number
  /** False only for the range finder, which is what measures the range. */
  needsRange: boolean
  /** Plays notes for the singer to copy, so headphones help. */
  playsReference: boolean
  plan(range: VoiceRange, options: PlanOptions): Step[]
  review(take: Take): StepReview
  evaluate(takes: Take[], range: VoiceRange): Outcome
}
