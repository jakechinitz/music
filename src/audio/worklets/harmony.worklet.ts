import { HarmonyVoices } from './harmonyVoices'

/**
 * Audio-thread wrapper around HarmonyVoices. All musical logic lives in that
 * class; this file only adapts it to the AudioWorklet interface.
 */
const VOICE_COUNT = 2

class HarmonyProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['active', 'voice1', 'voice2', 'tonic', 'minor'].map((name) => ({ name, defaultValue: 0, automationRate: 'k-rate' as const }))
  }

  private readonly voices = new HarmonyVoices(sampleRate, VOICE_COUNT)

  process(inputs: Float32Array[][], outputs: Float32Array[][], parameters: Record<string, Float32Array>): boolean {
    const input = inputs[0]?.[0]
    const output = outputs[0]?.[0]
    if (!input || !output || parameters.active[0] < 0.5) return true

    this.voices.process(
      input,
      output,
      [{ steps: Math.round(parameters.voice1[0]) }, { steps: Math.round(parameters.voice2[0]) }],
      { tonic: Math.round(parameters.tonic[0]), minor: parameters.minor[0] >= 0.5 },
    )
    return true
  }
}

registerProcessor('harmony', HarmonyProcessor)
