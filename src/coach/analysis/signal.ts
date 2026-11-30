/** Small numeric helpers shared by the analysis modules. */

/** Sample rate the analyses work at: plenty for voice and for note onsets, and four times cheaper than 48 kHz. */
export const ANALYSIS_RATE = 16000

export interface Signal {
  samples: Float32Array
  sampleRate: number
}

/** Reduces a recording to roughly ANALYSIS_RATE by averaging neighbouring samples. */
export function downsample(signal: Signal): Signal {
  const factor = Math.max(1, Math.round(signal.sampleRate / ANALYSIS_RATE))
  if (factor === 1) return signal
  const samples = new Float32Array(Math.floor(signal.samples.length / factor))
  for (let i = 0; i < samples.length; i++) {
    let sum = 0
    for (let j = 0; j < factor; j++) sum += signal.samples[i * factor + j]
    samples[i] = sum / factor
  }
  return { samples, sampleRate: signal.sampleRate / factor }
}

export function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function standardDeviation(values: number[]): number {
  const average = mean(values)
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2)))
}

/** The value below which `fraction` of the values fall. */
export function percentile(values: number[], fraction: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))]
}

export function round(value: number, digits = 0): number {
  return Number(value.toFixed(digits))
}

/** Lets the page repaint during a long analysis. */
export function breathe(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve))
}
