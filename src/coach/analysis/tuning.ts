import { Spectrum } from '@/shared/dsp/fft'
import { rms, SILENCE_RMS } from '@/shared/dsp/level'
import { hzToMidi } from '@/shared/music/notes'
import { round, type Signal } from './signal'

/**
 * Whether the instrument itself is in tune, judged from where its strongest
 * partials sit relative to standard pitch (A = 440 Hz).
 */
export interface TuningMeasures {
  /** How far the whole instrument sits from standard pitch: negative = flat. */
  offsetCents: number
  /**
   * 0..1 — how well the notes agree with each other. High means the instrument
   * is in tune with itself (even if all of it is flat); low means some strings
   * or notes are out against the others.
   */
  agreement: number
}

const FRAME = 4096
const LOWEST_HZ = 75
const HIGHEST_HZ = 700
const PEAKS_PER_FRAME = 4

export function measureTuning(signal: Signal): TuningMeasures | null {
  const { samples, sampleRate } = signal
  const spectrum = new Spectrum(FRAME)
  const binHz = sampleRate / FRAME

  // Each partial votes for a tuning offset; offsets wrap around every 100 cents, so average them on a circle.
  let voteX = 0
  let voteY = 0
  let weightTotal = 0

  for (let start = 0; start + FRAME <= samples.length; start += FRAME) {
    if (rms(samples, start, FRAME) < SILENCE_RMS) continue
    const magnitudes = spectrum.analyze(samples, start)
    for (const peak of strongestPeaks(magnitudes, Math.ceil(LOWEST_HZ / binHz), Math.floor(HIGHEST_HZ / binHz))) {
      const midi = hzToMidi(peak.bin * binHz)
      const angle = 2 * Math.PI * (midi - Math.round(midi))
      voteX += peak.magnitude * Math.cos(angle)
      voteY += peak.magnitude * Math.sin(angle)
      weightTotal += peak.magnitude
    }
  }
  if (weightTotal === 0) return null

  return {
    offsetCents: round((Math.atan2(voteY, voteX) / (2 * Math.PI)) * 100),
    agreement: round(Math.hypot(voteX, voteY) / weightTotal, 2),
  }
}

/** The loudest local maxima in a range of bins, with their position refined between bins. */
function strongestPeaks(magnitudes: Float32Array, fromBin: number, toBin: number) {
  const peaks: { bin: number; magnitude: number }[] = []
  for (let bin = Math.max(1, fromBin); bin < Math.min(toBin, magnitudes.length - 1); bin++) {
    const [before, at, after] = [magnitudes[bin - 1], magnitudes[bin], magnitudes[bin + 1]]
    if (at <= before || at < after) continue
    // Fit a parabola through the log magnitudes to find the true peak between bins.
    const [a, b, c] = [Math.log(before + 1e-12), Math.log(at + 1e-12), Math.log(after + 1e-12)]
    peaks.push({ bin: bin + (0.5 * (a - c)) / (a - 2 * b + c), magnitude: at })
  }
  return peaks.sort((x, y) => y.magnitude - x.magnitude).slice(0, PEAKS_PER_FRAME)
}
