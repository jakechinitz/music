import { createLfo, createSend, glide } from './nodes'
import { number, type EffectDefinition } from './types'

const STAGES = 4
const CENTRE_HZ = 900

export const phaser: EffectDefinition = {
  id: 'phaser',
  label: 'Phaser',
  description: 'A slow, swirling sweep through the tone. The sound of 70s electric pianos and funk guitar.',
  targets: ['voice', 'instrument'],
  params: {
    rate: number('Rate', 0.05, 4, 0.5, { step: 0.05, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.6),
    mix: number('Mix', 0, 1, 0.5),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const lfo = createLfo(context, 0.5)
    // A chain of all-pass filters shifts the phase; mixed with the dry sound, notches sweep through the tone.
    const stages = Array.from({ length: STAGES }, () => new BiquadFilterNode(context, { type: 'allpass', frequency: CENTRE_HZ, Q: 0.6 }))
    stages.reduce<AudioNode>((previous, stage) => previous.connect(stage), input).connect(wet)
    for (const stage of stages) lfo.output.connect(stage.frequency)
    return {
      input,
      output,
      update(params, _music, timing) {
        glide(lfo.rate, params.rate as number, timing)
        glide(lfo.depth, (params.depth as number) * CENTRE_HZ * 0.8, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
