import { PitchShifter } from './pitchShifter'

/** Shifts everything it hears by a fixed ratio: 0.5 is an octave down, 2 an octave up. */
class ShiftProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'active', defaultValue: 0, automationRate: 'k-rate' as const },
      { name: 'ratio', defaultValue: 1, automationRate: 'k-rate' as const },
    ]
  }

  private readonly shifter = new PitchShifter(sampleRate)

  process(inputs: Float32Array[][], outputs: Float32Array[][], parameters: Record<string, Float32Array>): boolean {
    const input = inputs[0]?.[0]
    const output = outputs[0]?.[0]
    if (!input || !output || parameters.active[0] < 0.5) return true

    const ratio = parameters.ratio[0]
    for (let i = 0; i < input.length; i++) output[i] = this.shifter.process(input[i], ratio)
    return true
  }
}

registerProcessor('shift', ShiftProcessor)
