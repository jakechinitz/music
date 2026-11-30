/** Root-mean-square level of a block of samples (0..1 for full-scale audio). */
export function rms(samples: ArrayLike<number>, offset = 0, length = samples.length - offset): number {
  let sum = 0
  for (let i = offset; i < offset + length; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / Math.max(1, length))
}

export function toDb(amplitude: number): number {
  return 20 * Math.log10(Math.max(amplitude, 1e-6))
}

export function fromDb(db: number): number {
  return 10 ** (db / 20)
}

/** Below this the microphone is only hearing the room. */
export const SILENCE_RMS = 0.008
