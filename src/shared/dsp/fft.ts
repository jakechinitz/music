/**
 * Magnitude spectrum of a real signal (radix-2 FFT with a Hann window).
 * Create one per frame size and reuse it; it allocates nothing per call.
 */
export class Spectrum {
  readonly size: number
  readonly magnitudes: Float32Array
  private readonly window: Float32Array
  private readonly real: Float32Array
  private readonly imag: Float32Array
  private readonly cos: Float32Array
  private readonly sin: Float32Array
  private readonly reversed: Uint32Array

  constructor(size: number) {
    if (size & (size - 1)) throw new Error(`FFT size must be a power of two, got ${size}`)
    this.size = size
    this.magnitudes = new Float32Array(size / 2)
    this.real = new Float32Array(size)
    this.imag = new Float32Array(size)
    this.window = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
    this.cos = Float32Array.from({ length: size / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / size))
    this.sin = Float32Array.from({ length: size / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / size))
    this.reversed = bitReversal(size)
  }

  /** Returns the magnitudes of bins 0..size/2. The array is reused between calls. */
  analyze(samples: ArrayLike<number>, offset = 0): Float32Array {
    const { size, real, imag, window, reversed, cos, sin, magnitudes } = this

    for (let i = 0; i < size; i++) {
      real[reversed[i]] = (samples[offset + i] ?? 0) * window[i]
    }
    imag.fill(0)

    for (let span = 2; span <= size; span *= 2) {
      const half = span / 2
      const stride = size / span
      for (let start = 0; start < size; start += span) {
        for (let k = 0; k < half; k++) {
          const wr = cos[k * stride]
          const wi = -sin[k * stride]
          const a = start + k
          const b = a + half
          const tr = real[b] * wr - imag[b] * wi
          const ti = real[b] * wi + imag[b] * wr
          real[b] = real[a] - tr
          imag[b] = imag[a] - ti
          real[a] += tr
          imag[a] += ti
        }
      }
    }

    for (let i = 0; i < size / 2; i++) magnitudes[i] = Math.hypot(real[i], imag[i])
    return magnitudes
  }
}

function bitReversal(size: number): Uint32Array {
  const bits = Math.log2(size)
  const table = new Uint32Array(size)
  for (let i = 0; i < size; i++) {
    let reversed = 0
    for (let bit = 0; bit < bits; bit++) reversed |= ((i >> bit) & 1) << (bits - 1 - bit)
    table[i] = reversed
  }
  return table
}
