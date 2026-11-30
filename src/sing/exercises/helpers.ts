import { between, measureAccuracy, type Accuracy } from '../measure'
import type { PitchSample } from '../types'
import type { StepReview, Take, TargetNote } from './types'

/** Shared building blocks for exercise files. */

export const NOT_HEARD: StepReview = { text: 'I could not hear a clear note — sing a little louder or closer.', tone: 'bad' }

export const NOT_HEARD_TIP =
  'The microphone did not pick up a clear sung note. Sing on an open "ah" at a normal speaking volume, ' +
  'about a hand-span from the microphone, in a quiet room.'

/** "12 cents flat", "8 cents sharp", "in tune". */
export function describeCents(cents: number): string {
  const rounded = Math.round(Math.abs(cents))
  if (rounded <= 5) return 'in tune'
  return `${rounded} cents ${cents < 0 ? 'flat' : 'sharp'}`
}

/** The first tip whose condition holds — list the most important problems first. */
export function firstTip(candidates: [applies: boolean, tip: string][], otherwise: string): string {
  return candidates.find(([applies]) => applies)?.[1] ?? otherwise
}

/** Samples from 0.25 s after the singer starts, so the attack does not count against accuracy. */
export function afterOnset(samples: PitchSample[]): PitchSample[] {
  if (samples.length === 0) return samples
  return samples.filter((sample) => sample.time >= samples[0].time + 0.25)
}

export function reviewAccuracy(accuracy: Accuracy | null): StepReview {
  if (!accuracy) return NOT_HEARD
  if (accuracy.octaveOff) return { text: 'Right note, but an octave away from the one played.', tone: 'ok' }
  const text = `${describeCents(accuracy.biasCents)} on average, in tune ${Math.round(accuracy.inTunePercent)}% of the time`
  return { text, tone: accuracy.meanAbsCents <= 20 ? 'good' : accuracy.meanAbsCents <= 45 ? 'ok' : 'bad' }
}

/** Evenly timed target notes, one after another. */
export function sequence(notes: number[], noteSeconds: number, startAt: number): TargetNote[] {
  return notes.map((midi, index) => ({ midi, start: startAt + index * noteSeconds, seconds: noteSeconds }))
}

export interface SungNote {
  target: TargetNote
  /** Null when nothing was heard during this note. */
  accuracy: Accuracy | null
}

/**
 * Scores each note of a timed sequence. Singers naturally trail the display a
 * little, so the take is first shifted by whichever delay (up to 0.35 s) fits
 * best. Only the later part of each note counts: the start is the slide into it.
 */
export function scoreSequence(take: Take): SungNote[] {
  const attempt = (delay: number): SungNote[] =>
    take.step.targets.map((target) => {
      const from = target.start + delay + target.seconds * 0.35
      const to = target.start + delay + target.seconds
      return { target, accuracy: measureAccuracy(between(take.samples, from, to), target.midi) }
    })

  const totalError = (notes: SungNote[]) =>
    notes.reduce((sum, note) => sum + (note.accuracy ? Math.min(note.accuracy.meanAbsCents, 200) : 200), 0)

  const delays = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35]
  return delays.map(attempt).reduce((best, notes) => (totalError(notes) < totalError(best) ? notes : best))
}

/** A repeatable pseudo-random number generator, so a seed always picks the same notes. */
export function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}
