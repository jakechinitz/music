import type { Accuracy, Glide, Stability, Vibrato } from './measure'
import type { VoiceRange } from './types'

/**
 * Turns measurements into 0–100 scores. The anchor points are deliberately
 * visible here: change a number to make an aspect stricter or more forgiving.
 */

/** Linear score: `worst` (or beyond) → 0, `best` (or beyond) → 100. */
export function scale(value: number, worst: number, best: number): number {
  const fraction = (value - worst) / (best - worst)
  return Math.round(100 * Math.min(1, Math.max(0, fraction)))
}

export function average(scores: number[]): number {
  return scores.length === 0 ? 0 : Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
}

/** Half "how much of the time were you in tune", half "how far off on average". */
export function scoreAccuracy(accuracy: Accuracy | null): number {
  if (!accuracy) return 0
  return Math.round(0.5 * accuracy.inTunePercent + 0.5 * scale(accuracy.meanAbsCents, 60, 5))
}

/** A rock-steady note wanders about 5 cents; 40 cents is a clearly audible waver. */
export function scoreStability(stability: Stability | null): number {
  if (!stability) return 0
  const steadiness = scale(stability.deviationCents, 40, 5)
  const holding = scale(Math.abs(stability.driftCents), 60, 10)
  return Math.round(0.7 * steadiness + 0.3 * holding)
}

/** Twenty seconds on one comfortable breath is a solid, trained level of breath management. */
export function scoreSustain(seconds: number): number {
  return scale(seconds, 2, 20)
}

/** About an octave is a starting point; two and a half octaves is a full trained range. */
export function scoreRange(range: VoiceRange): number {
  return scale(range.high - range.low, 7, 31)
}

/**
 * An even vibrato of roughly 5–6.5 Hz and 20–60 cents scores highest. No
 * vibrato scores low but not zero: a straight tone is a style, not a fault.
 */
export function scoreVibrato(vibrato: Vibrato | null): number {
  if (!vibrato?.present) return 25
  const rate = vibrato.rateHz < 5 ? scale(vibrato.rateHz, 3.5, 5) : scale(vibrato.rateHz, 8.5, 6.5)
  const extent = vibrato.extentCents < 20 ? scale(vibrato.extentCents, 5, 20) : scale(vibrato.extentCents, 120, 60)
  const evenness = scale(vibrato.regularity, 0.4, 0.85)
  return Math.round(40 + 0.6 * average([rate, extent, evenness]))
}

/** Full marks for sliding across the whole comfortable span without a crack. */
export function scoreGlide(glide: Glide | null, span: VoiceRange): number {
  if (!glide) return 0
  const coverage = scale(glide.high - glide.low, 0, (span.high - span.low) * 0.9)
  return Math.round(coverage * Math.max(0, 1 - glide.breaks * 0.15))
}
