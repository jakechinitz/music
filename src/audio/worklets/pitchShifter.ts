/**
 * Shifts pitch without changing speed, using two read heads that sweep through
 * a short delay line and cross-fade into each other — the digital version of a
 * rotating tape head. Cheap and low-latency, which is what a live harmony needs.
 */
export class PitchShifter {
  private readonly buffer: Float32Array
  private readonly nominalWindow: number
  private windowSamples: number
  private targetWindow: number
  private writeIndex = 0
  /** Position of the first read head within the window, 0..1. */
  private phase = 0

  constructor(sampleRate: number, windowSeconds = 0.045) {
    this.nominalWindow = Math.floor(sampleRate * windowSeconds)
    this.windowSamples = this.targetWindow = this.nominalWindow
    this.buffer = new Float32Array(nextPowerOfTwo(this.nominalWindow * 4))
  }

  /**
   * Tells the shifter the period of the note going in. The two heads are half
   * a window apart, so making that distance a whole number of periods keeps
   * them in phase with each other and removes most of the warble.
   */
  tune(periodSamples: number) {
    const halfWindows = Math.max(1, Math.round(this.nominalWindow / (2 * periodSamples)))
    this.targetWindow = Math.min(2 * halfWindows * periodSamples, this.nominalWindow * 1.5)
  }

  /** Processes one sample. `ratio` 2 is an octave up, 0.5 an octave down. */
  process(sample: number, ratio: number): number {
    const { buffer } = this
    const mask = buffer.length - 1
    buffer[this.writeIndex] = sample
    this.windowSamples += (this.targetWindow - this.windowSamples) * 0.001
    const windowSamples = this.windowSamples

    // A head reading faster than we write must have its delay shrink, and vice versa.
    this.phase = wrap(this.phase + (1 - ratio) / windowSamples)
    const otherPhase = wrap(this.phase + 0.5)

    // Each head is silent at the moment it jumps and loudest mid-sweep; the two always sum to 1.
    const out =
      this.read(this.phase * windowSamples, mask) * fadeGain(this.phase) +
      this.read(otherPhase * windowSamples, mask) * fadeGain(otherPhase)

    this.writeIndex = (this.writeIndex + 1) & mask
    return out
  }

  private read(delay: number, mask: number): number {
    const position = this.writeIndex - delay
    const whole = Math.floor(position)
    const fraction = position - whole
    const a = this.buffer[whole & mask]
    const b = this.buffer[(whole + 1) & mask]
    return a + (b - a) * fraction
  }
}

function fadeGain(phase: number): number {
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * phase)
}

function wrap(value: number): number {
  return value - Math.floor(value)
}

function nextPowerOfTwo(n: number): number {
  return 2 ** Math.ceil(Math.log2(n))
}
