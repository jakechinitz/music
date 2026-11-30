export interface PitchEstimate {
  hz: number
  /** 0..1 — how periodic the sound is. Clear sung or plucked notes score above 0.8. */
  clarity: number
}

export interface PitchDetectorOptions {
  minHz?: number
  maxHz?: number
  /** Samples examined per call. Must cover at least two periods of `minHz`. */
  frameSize?: number
  /** Lower is stricter about what counts as a pitched sound. */
  threshold?: number
}

/**
 * Monophonic pitch detection with the YIN algorithm (de Cheveigné & Kawahara,
 * 2002): find the lag at which the signal best matches a delayed copy of itself.
 * Works for a single voice or a single string, not for chords.
 */
export class PitchDetector {
  readonly frameSize: number
  private readonly sampleRate: number
  private readonly minLag: number
  private readonly maxLag: number
  private readonly threshold: number
  private readonly difference: Float32Array

  constructor(sampleRate: number, options: PitchDetectorOptions = {}) {
    const { minHz = 60, maxHz = 1200, frameSize = 2048, threshold = 0.15 } = options
    this.sampleRate = sampleRate
    this.frameSize = frameSize
    this.threshold = threshold
    this.minLag = Math.max(2, Math.floor(sampleRate / maxHz))
    this.maxLag = Math.min(Math.ceil(sampleRate / minHz), Math.floor(frameSize / 2))
    this.difference = new Float32Array(this.maxLag + 1)
  }

  detect(samples: ArrayLike<number>, offset = 0): PitchEstimate | null {
    const { difference, maxLag } = this
    const span = this.frameSize - maxLag

    // Cumulative-mean-normalised difference: ~0 at the true period, ~1 elsewhere.
    let runningSum = 0
    difference[0] = 1
    for (let lag = 1; lag <= maxLag; lag++) {
      let sum = 0
      for (let i = 0; i < span; i++) {
        const delta = samples[offset + i] - samples[offset + i + lag]
        sum += delta * delta
      }
      runningSum += sum
      difference[lag] = runningSum === 0 ? 1 : (sum * lag) / runningSum
    }

    const lag = this.firstDip() ?? this.deepestDip()
    if (difference[lag] > 0.5) return null

    const refined = lag + parabolicOffset(difference[lag - 1], difference[lag], difference[lag + 1] ?? 1)
    return { hz: this.sampleRate / refined, clarity: 1 - difference[lag] }
  }

  /** The first lag that dips under the threshold, followed down to its local minimum. */
  private firstDip(): number | null {
    const { difference, minLag, maxLag, threshold } = this
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (difference[lag] >= threshold) continue
      while (lag < maxLag && difference[lag + 1] < difference[lag]) lag++
      return lag
    }
    return null
  }

  private deepestDip(): number {
    const { difference, minLag, maxLag } = this
    let best = minLag
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (difference[lag] < difference[best]) best = lag
    }
    return best
  }
}

/** Sub-sample position of the minimum of a parabola through three points. */
function parabolicOffset(before: number, at: number, after: number): number {
  const curvature = before - 2 * at + after
  return curvature === 0 ? 0 : (0.5 * (before - after)) / curvature
}
