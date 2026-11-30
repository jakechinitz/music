import type { Timing } from './types'

/** Small helpers shared by effect implementations. */

/** Glides an AudioParam to a new value without clicks. */
export function glide(param: AudioParam, value: number, { time, ramp }: Timing) {
  param.cancelScheduledValues(time)
  // setTargetAtTime approaches exponentially; a third of the ramp gets ~95% of the way.
  param.setTargetAtTime(value, time, Math.max(ramp, 0.005) / 3)
}

/**
 * A dry path and a wet path that are summed at the output — the usual wiring
 * for effects that are mixed in beside the original sound (reverb, delay…).
 *
 *   input ──┬──────────────► output
 *           └─► [wetChain] ─► wet ─┘
 */
export function createSend(context: BaseAudioContext) {
  const input = new GainNode(context)
  const output = new GainNode(context)
  const wet = new GainNode(context, { gain: 0 })
  input.connect(output)
  wet.connect(output)
  return { input, output, wet }
}

/** A sine LFO that is already running. Connect `output` to the parameter to modulate. */
export function createLfo(context: BaseAudioContext, hz: number) {
  const oscillator = new OscillatorNode(context, { type: 'sine', frequency: hz })
  const depth = new GainNode(context, { gain: 0 })
  oscillator.connect(depth)
  oscillator.start()
  return { rate: oscillator.frequency, depth: depth.gain, output: depth }
}

/**
 * An audio-thread processor with named parameters. `set` changes a parameter
 * at a moment in time; `setActive` is ready to be used as an effect's own.
 */
export function createWorklet(context: BaseAudioContext, name: string) {
  const node = new AudioWorkletNode(context, name, { numberOfInputs: 1, numberOfOutputs: 1 })
  const set = (param: string, value: number, time: number) => node.parameters.get(param)!.setValueAtTime(value, time)
  return { node, set, setActive: (active: boolean, time: number) => set('active', active ? 1 : 0, time) }
}
