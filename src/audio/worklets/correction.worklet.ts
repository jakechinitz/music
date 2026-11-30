import { PitchCorrector } from './pitchCorrector'

/** Audio-thread wrapper around PitchCorrector. */
class CorrectionProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['active', 'strength', 'speed', 'tonic', 'minor'].map((name) => ({ name, defaultValue: 0, automationRate: 'k-rate' as const }))
  }

  private readonly corrector = new PitchCorrector(sampleRate)

  process(inputs: Float32Array[][], outputs: Float32Array[][], parameters: Record<string, Float32Array>): boolean {
    const input = inputs[0]?.[0]
    const output = outputs[0]?.[0]
    if (!input || !output || parameters.active[0] < 0.5) return true

    this.corrector.process(input, output, {
      key: { tonic: Math.round(parameters.tonic[0]), minor: parameters.minor[0] >= 0.5 },
      strength: parameters.strength[0],
      speed: parameters.speed[0],
    })
    return true
  }
}

registerProcessor('correction', CorrectionProcessor)
