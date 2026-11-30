import type { PitchSample, VoiceRange } from './types'

/**
 * Measurements of a sung phrase. Every function takes the pitch samples of one
 * take and returns plain numbers, or null when there was too little singing to
 * say anything. Nothing here knows about exercises, scores or the screen.
 */

/** A pause longer than this splits the singing into separate segments. */
const MAX_GAP_SECONDS = 0.12
/** Within this many cents a note sounds in tune to most listeners. */
export const IN_TUNE_CENTS = 25

export interface Accuracy {
  /** Average distance from the target, ignoring direction. */
  meanAbsCents: number
  /** Average signed distance: negative is flat, positive is sharp. */
  biasCents: number
  /** Share of the sung time spent within ±25 cents, 0..100. */
  inTunePercent: number
  /** The right note name, but an octave away from the target. */
  octaveOff: boolean
}

export function measureAccuracy(samples: PitchSample[], targetMidi: number): Accuracy | null {
  if (samples.length < 5) return null
  const errors = samples.map((sample) => (sample.midi - targetMidi) * 100)
  const biasCents = mean(errors)
  const foldedBias = mean(errors.map((error) => error - 1200 * Math.round(error / 1200)))
  return {
    meanAbsCents: mean(errors.map(Math.abs)),
    biasCents,
    inTunePercent: (100 * errors.filter((error) => Math.abs(error) <= IN_TUNE_CENTS).length) / errors.length,
    octaveOff: Math.abs(biasCents) > 900 && Math.abs(foldedBias) < 100,
  }
}

export interface Stability {
  /** How far the centre of the note wanders, in cents (standard deviation). */
  deviationCents: number
  /** Where the note ended relative to where it began: negative means it sagged flat. */
  driftCents: number
}

/**
 * Steadiness of the longest held note. The contour is smoothed over 0.2 s first
 * so that vibrato, which is meant to be there, does not count as unsteadiness.
 */
export function measureStability(samples: PitchSample[]): Stability | null {
  const held = trimEdges(longestSegment(samples), 0.15, 0.1)
  if (duration(held) < 0.5) return null
  const contour = smooth(held, 0.2).map((sample) => sample.midi * 100)
  const third = Math.max(1, Math.floor(contour.length / 3))
  return {
    deviationCents: standardDeviation(contour),
    driftCents: mean(contour.slice(-third)) - mean(contour.slice(0, third)),
  }
}

export interface Onset {
  /** Signed error over the first 200 ms: negative means the note was scooped up from below. */
  initialCents: number
  /** Seconds until the pitch stayed in tune, or null if it never settled. */
  settleSeconds: number | null
}

export function measureOnset(samples: PitchSample[], targetMidi: number): Onset | null {
  const [first] = segments(samples).filter((segment) => duration(segment) >= 0.3)
  if (!first) return null
  const start = first[0].time
  const opening = first.filter((sample) => sample.time - start <= 0.2)

  // Settled = the first moment after which the next 150 ms are all in tune.
  let settleSeconds: number | null = null
  for (let i = 0; i < first.length && settleSeconds === null; i++) {
    const window = first.filter((sample) => sample.time >= first[i].time && sample.time <= first[i].time + 0.15)
    const covered = window[window.length - 1].time - first[i].time >= 0.1
    if (covered && window.every((sample) => Math.abs(sample.midi - targetMidi) * 100 <= IN_TUNE_CENTS + 5)) {
      settleSeconds = first[i].time - start
    }
  }
  return { initialCents: mean(opening.map((sample) => (sample.midi - targetMidi) * 100)), settleSeconds }
}

export interface Sustain {
  /** Length of the longest steadily held note. */
  seconds: number
  /** The note that was held. */
  midi: number
}

/** The longest stretch sung without a break while staying within a semitone-wide band. */
export function measureSustain(samples: PitchSample[]): Sustain | null {
  let best: PitchSample[] = []
  for (const segment of segments(samples)) {
    const contour = smooth(segment, 0.2)
    let from = 0
    for (let to = 0; to < contour.length; to++) {
      while (spread(contour, from, to) > 1) from++
      if (contour[to].time - contour[from].time > duration(best)) best = contour.slice(from, to + 1)
    }
  }
  return best.length < 2 ? null : { seconds: duration(best), midi: median(best.map((sample) => sample.midi)) }
}

/**
 * Lowest and highest notes that were actually held (0.2 s or more in total),
 * so a squeak or a growl on the way does not count as range.
 */
export function measureRange(samples: PitchSample[], minHoldSeconds = 0.2): VoiceRange | null {
  const heldSeconds = new Map<number, number>()
  for (const segment of segments(samples)) {
    for (let i = 1; i < segment.length; i++) {
      const note = Math.round(segment[i].midi)
      heldSeconds.set(note, (heldSeconds.get(note) ?? 0) + segment[i].time - segment[i - 1].time)
    }
  }
  const held = [...heldSeconds].filter(([, seconds]) => seconds >= minHoldSeconds).map(([note]) => note)
  return held.length === 0 ? null : { low: Math.min(...held), high: Math.max(...held) }
}

export interface Vibrato {
  present: boolean
  /** Oscillations per second. Around 5–6.5 is typical of trained singers. */
  rateHz: number
  /** How far the pitch swings either side of the note, in cents. */
  extentCents: number
  /** 0..1 — how even the oscillation is. */
  regularity: number
}

/**
 * Looks for a regular pitch oscillation in the longest held note by finding the
 * lag at which the (detrended) pitch contour best repeats itself.
 */
export function measureVibrato(samples: PitchSample[]): Vibrato | null {
  const held = trimEdges(longestSegment(samples), 0.3, 0.2)
  if (duration(held) < 1.5) return null

  const rate = 100
  const trendSeconds = 0.4
  const contour = resample(held, rate)
  const trend = movingAverage(contour, Math.round(trendSeconds * rate))
  const wobble = contour.map((midi, i) => (midi - trend[i]) * 100)

  const energy = autocorrelation(wobble, 0)
  if (energy === 0) return { present: false, rateHz: 0, extentCents: 0, regularity: 0 }

  // Search lags for rates between 3.5 and 9 Hz.
  let bestLag = 0
  let bestScore = -Infinity
  for (let lag = Math.round(rate / 9); lag <= Math.round(rate / 3.5); lag++) {
    const score = autocorrelation(wobble, lag) / energy
    if (score > bestScore) [bestLag, bestScore] = [lag, score]
  }

  const rateHz = rate / bestLag
  // Removing the trend also removes a known fraction of the vibrato itself; put it back.
  const keptByDetrend = 1 - Math.sin(Math.PI * rateHz * trendSeconds) / (Math.PI * rateHz * trendSeconds)
  const extentCents = (Math.SQRT2 * Math.sqrt(energy)) / keptByDetrend
  const regularity = Math.max(0, bestScore)
  return { present: regularity >= 0.5 && extentCents >= 12, rateHz, extentCents, regularity }
}

export interface Glide {
  low: number
  high: number
  /** Number of sudden jumps or cut-outs inside the slide (voice cracks). */
  breaks: number
}

/** How far a siren travelled and how many times it cracked on the way. */
export function measureGlide(samples: PitchSample[]): Glide | null {
  if (duration(samples) < 1) return null
  const notes = samples.map((sample) => sample.midi).sort((a, b) => a - b)
  let breaks = 0
  for (let i = 1; i < samples.length; i++) {
    const gap = samples[i].time - samples[i - 1].time
    const jump = Math.abs(samples[i].midi - samples[i - 1].midi)
    // A leap of 1.5+ semitones between neighbouring readings is a crack; so is a
    // short cut-out (longer ones are just breaths between slides).
    if ((gap <= MAX_GAP_SECONDS && jump >= 1.5) || (gap > 0.25 && gap < 0.8)) breaks++
  }
  // Ignore the extreme 3% at each end so one stray reading cannot stretch the span.
  const edge = Math.floor(notes.length * 0.03)
  return { low: notes[edge], high: notes[notes.length - 1 - edge], breaks }
}

/** How even the volume is while holding a note: standard deviation in decibels. */
export function measureLoudness(samples: PitchSample[]): { deviationDb: number } | null {
  const held = trimEdges(longestSegment(samples), 0.15, 0.15)
  if (duration(held) < 0.5) return null
  return { deviationDb: standardDeviation(held.map((sample) => 20 * Math.log10(Math.max(sample.level, 1e-6)))) }
}

/** Splits samples wherever the singer paused. */
export function segments(samples: PitchSample[]): PitchSample[][] {
  const result: PitchSample[][] = []
  for (const sample of samples) {
    const current = result[result.length - 1]
    if (current && sample.time - current[current.length - 1].time <= MAX_GAP_SECONDS) current.push(sample)
    else result.push([sample])
  }
  return result
}

export function longestSegment(samples: PitchSample[]): PitchSample[] {
  return segments(samples).reduce((best, segment) => (duration(segment) > duration(best) ? segment : best), [])
}

/** Samples that fall inside a time window. */
export function between(samples: PitchSample[], from: number, to: number): PitchSample[] {
  return samples.filter((sample) => sample.time >= from && sample.time < to)
}

export function duration(samples: PitchSample[]): number {
  return samples.length < 2 ? 0 : samples[samples.length - 1].time - samples[0].time
}

export function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function standardDeviation(values: number[]): number {
  const centre = mean(values)
  return Math.sqrt(mean(values.map((value) => (value - centre) ** 2)))
}

/** Drops the attack and release of a note, where pitch is naturally unsettled. */
function trimEdges(samples: PitchSample[], startSeconds: number, endSeconds: number): PitchSample[] {
  if (samples.length === 0) return samples
  const from = samples[0].time + startSeconds
  const to = samples[samples.length - 1].time - endSeconds
  return samples.filter((sample) => sample.time >= from && sample.time <= to)
}

/** Replaces each pitch with the average of its neighbours within a time window. */
function smooth(samples: PitchSample[], windowSeconds: number): PitchSample[] {
  let from = 0
  let to = 0
  let sum = 0
  return samples.map((sample) => {
    while (to < samples.length && samples[to].time <= sample.time + windowSeconds / 2) sum += samples[to++].midi
    while (samples[from].time < sample.time - windowSeconds / 2) sum -= samples[from++].midi
    return { ...sample, midi: sum / (to - from) }
  })
}

/** Highest minus lowest pitch between two indices, in semitones. */
function spread(samples: PitchSample[], from: number, to: number): number {
  let low = Infinity
  let high = -Infinity
  for (let i = from; i <= to; i++) {
    low = Math.min(low, samples[i].midi)
    high = Math.max(high, samples[i].midi)
  }
  return high - low
}

/** Pitch contour at evenly spaced times, by linear interpolation. */
function resample(samples: PitchSample[], rate: number): number[] {
  const contour: number[] = []
  let index = 0
  for (let time = samples[0].time; time <= samples[samples.length - 1].time; time += 1 / rate) {
    while (index < samples.length - 2 && samples[index + 1].time < time) index++
    const [a, b] = [samples[index], samples[index + 1]]
    const mix = Math.min(1, Math.max(0, (time - a.time) / (b.time - a.time || 1)))
    contour.push(a.midi + (b.midi - a.midi) * mix)
  }
  return contour
}

function movingAverage(values: number[], width: number): number[] {
  const half = Math.floor(width / 2)
  return values.map((_, i) => mean(values.slice(Math.max(0, i - half), i + half + 1)))
}

function autocorrelation(values: number[], lag: number): number {
  let sum = 0
  for (let i = 0; i + lag < values.length; i++) sum += values[i] * values[i + lag]
  return sum / (values.length - lag)
}
