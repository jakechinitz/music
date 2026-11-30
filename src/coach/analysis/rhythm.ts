import { Spectrum } from '@/shared/dsp/fft'
import { rms, toDb } from '@/shared/dsp/level'
import { mean, median, percentile, round, standardDeviation, type Signal } from './signal'

/**
 * What can be heard about timing from a recording of strumming, picking or
 * piano playing: how steady the pulse is, whether it speeds up or slows down,
 * where the player hesitated, and how even the attacks are.
 */
export interface RhythmMeasures {
  onsetCount: number
  /** Estimated speed of the underlying pulse (the shortest regular gap between attacks). */
  pulsesPerMinute: number
  /** How far attacks typically land from an even pulse, as a percentage of the pulse. */
  unevennessPercent: number
  /** Change in speed from the first third to the last third: positive = sped up. */
  tempoChangePercent: number
  /** Moments (seconds) where the next attack came clearly late — usually a chord change. */
  hesitations: number[]
  /** Spread of attack loudness in dB. Low = even, high = some strums much louder than others. */
  loudnessSpreadDb: number
}

const FRAME = 512
const HOP = 160
/** Attacks closer together than this are one attack (the strings of a single strum). */
const MIN_GAP_SECONDS = 0.09
const LATE_FRACTION = 0.22
/** Peaks weaker than this fraction of a typical strong attack are not attacks. */
const WEAKEST_ATTACK = 0.3

export function measureRhythm(signal: Signal): RhythmMeasures | null {
  const onsets = findOnsets(signal)
  if (onsets.length < 10) return null

  const gaps = onsets.slice(1).map((onset, index) => onset.time - onsets[index].time)
  const pulse = findPulse(gaps)
  if (pulse === null) return null

  // Each gap should be a whole number of pulses; what is left over is the timing error.
  const errors: { time: number; error: number; pulses: number }[] = []
  let localPulse = pulse
  gaps.forEach((gap, index) => {
    const pulses = Math.max(1, Math.round(gap / localPulse))
    if (pulses > 4) return
    errors.push({ time: onsets[index].time, error: gap / pulses / localPulse - 1, pulses })
    // Follow gradual tempo changes so they count as drift, not as unevenness.
    if (Math.abs(gap / pulses / localPulse - 1) < LATE_FRACTION) localPulse += (gap / pulses - localPulse) * 0.15
  })

  const pulseOf = (slice: number[]) => median(slice.map((gap) => gap / Math.max(1, Math.round(gap / pulse))))
  const third = Math.max(3, Math.floor(gaps.length / 3))
  const early = pulseOf(gaps.slice(0, third))
  const late = pulseOf(gaps.slice(-third))
  const levels = onsets.map((onset) => onset.levelDb)

  return {
    onsetCount: onsets.length,
    pulsesPerMinute: round(60 / pulse),
    unevennessPercent: round(100 * median(errors.map(({ error }) => Math.abs(error))), 1),
    tempoChangePercent: round(100 * (early / late - 1), 1),
    hesitations: errors.filter(({ error, pulses }) => error * pulses > LATE_FRACTION).map(({ time }) => round(time, 1)),
    loudnessSpreadDb: round(standardDeviation(levels), 1),
  }
}

interface Onset {
  time: number
  levelDb: number
}

/** Finds attacks as sudden rises in the spectrum (spectral flux peaks). */
function findOnsets(signal: Signal): Onset[] {
  const { samples, sampleRate } = signal
  const spectrum = new Spectrum(FRAME)
  let previous = new Float32Array(FRAME / 2)
  const flux: number[] = []

  for (let start = 0; start + FRAME <= samples.length; start += HOP) {
    const magnitudes = spectrum.analyze(samples, start)
    let rise = 0
    for (let bin = 0; bin < magnitudes.length; bin++) {
      // Compressing magnitudes keeps quiet attacks visible next to loud ones.
      const now = Math.log1p(100 * magnitudes[bin])
      rise += Math.max(0, now - previous[bin])
      previous[bin] = now
    }
    flux.push(rise)
  }

  // An attack is a peak that stands clear of its surroundings…
  const hopSeconds = HOP / sampleRate
  const window = Math.round(0.1 / hopSeconds)
  const floor = median(flux)
  const peaks: { index: number; strength: number }[] = []
  for (let i = 1; i < flux.length - 1; i++) {
    const isPeak = flux[i] > flux[i - 1] && flux[i] >= flux[i + 1]
    const localAverage = mean(flux.slice(Math.max(0, i - window), i + window))
    if (isPeak && flux[i] > localAverage * 1.5 + floor * 0.5) peaks.push({ index: i, strength: flux[i] })
  }

  // …and is not tiny next to the real attacks, which rules out ripples inside a ringing chord.
  const strong = percentile(peaks.map((peak) => peak.strength), 0.8)
  const onsets: Onset[] = []
  for (const { index, strength } of peaks) {
    if (strength < strong * WEAKEST_ATTACK) continue
    const time = (index * HOP + FRAME / 2) / sampleRate
    const levelDb = toDb(rms(samples, index * HOP, Math.min(FRAME * 4, samples.length - index * HOP)))
    const last = onsets.at(-1)
    if (last && time - last.time < MIN_GAP_SECONDS) {
      if (levelDb > last.levelDb) last.levelDb = levelDb
      continue
    }
    if (levelDb > -50) onsets.push({ time, levelDb })
  }
  return onsets
}

/**
 * The basic pulse: the most common gap between attacks. If a fair number of
 * gaps are half that long (eighth notes among quarter notes), the shorter one
 * is the pulse.
 */
function findPulse(gaps: number[]): number | null {
  const plausible = gaps.filter((gap) => gap >= 0.12 && gap <= 1.5)
  if (plausible.length < 6) return null

  const near = (centre: number) => plausible.filter((gap) => Math.abs(gap / centre - 1) < 0.2)
  const commonest = plausible.reduce((best, gap) => (near(gap).length > near(best).length ? gap : best))
  const cluster = near(commonest)
  if (cluster.length < 4) return null

  const pulse = median(cluster)
  const halves = near(pulse / 2)
  return halves.length >= plausible.length * 0.15 ? median(halves) : pulse
}
