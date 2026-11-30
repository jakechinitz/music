
/**
 * Passes raw samples from the audio thread to the main thread so a take can be
 * saved exactly as it was played, sample for sample, before any effects.
 */
class RecorderProcessor extends AudioWorkletProcessor {
  process(inputs: Float32Array[][]): boolean {
    const channels = inputs[0]
    if (channels?.length) this.port.postMessage(channels.map((channel) => channel.slice()))
    return true
  }
}

registerProcessor('recorder', RecorderProcessor)
