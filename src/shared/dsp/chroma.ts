import { hzToMidi, mod12 } from '../music/notes'
import { Spectrum } from './fft'

/** Only this range carries useful harmony; below is rumble, above is mostly overtones. */
const LOWEST_HZ = 65
const HIGHEST_HZ = 2100

/**
 * Turns audio frames into chroma vectors: how much energy sits on each of the
 * 12 pitch classes. Chroma ignores octave and timbre, which is what lets a solo
 * guitar be compared with a chord chart or a full studio recording.
 */
export class ChromaExtractor {
  readonly frameSize: number
  private readonly spectrum: Spectrum
  /** Pitch class of each FFT bin, or -1 for bins outside the useful range. */
  private readonly binPitchClass: Int8Array

  constructor(sampleRate: number, frameSize = 8192) {
    this.frameSize = frameSize
    this.spectrum = new Spectrum(frameSize)
    this.binPitchClass = Int8Array.from({ length: frameSize / 2 }, (_, bin) => {
      const hz = (bin * sampleRate) / frameSize
      return hz < LOWEST_HZ || hz > HIGHEST_HZ ? -1 : mod12(Math.round(hzToMidi(hz)))
    })
  }

  /** Unit-length chroma for one frame, or null when the frame is silent. */
  extract(samples: ArrayLike<number>, offset = 0): Float32Array | null {
    const magnitudes = this.spectrum.analyze(samples, offset)
    const chroma = new Float32Array(12)

    for (let bin = 0; bin < magnitudes.length; bin++) {
      const pc = this.binPitchClass[bin]
      if (pc >= 0) chroma[pc] += magnitudes[bin] ** 2
    }

    let energy = 0
    for (let pc = 0; pc < 12; pc++) {
      // Square root compresses the dynamics so one loud note cannot drown a chord.
      chroma[pc] = Math.sqrt(chroma[pc])
      energy += chroma[pc] ** 2
    }
    if (energy < 1e-9) return null

    const length = Math.sqrt(energy)
    for (let pc = 0; pc < 12; pc++) chroma[pc] /= length
    return chroma
  }
}

/** Cosine similarity of two unit-length chroma vectors: 1 = same harmony. */
export function chromaSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0
  for (let i = 0; i < 12; i++) dot += a[i] * b[i]
  return dot
}
