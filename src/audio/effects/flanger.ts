import { createLfo, createSend, glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const flanger: EffectDefinition = {
  id: 'flanger',
  label: 'Flanger',
  description: 'A dramatic jet-plane sweep. Stronger and more metallic than chorus or phaser; best in short doses.',
  targets: ['instrument'],
  params: {
    rate: number('Rate', 0.05, 3, 0.25, { step: 0.05, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.6),
    feedback: number('Intensity', 0, 0.85, 0.5),
    mix: number('Mix', 0, 1, 0.5),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const delay = new DelayNode(context, { delayTime: 0.003, maxDelayTime: 0.02 })
    const feedback = new GainNode(context, { gain: 0 })
    const lfo = createLfo(context, 0.25)
    lfo.output.connect(delay.delayTime)
    input.connect(delay).connect(wet)
    delay.connect(feedback).connect(delay)
    return {
      input,
      output,
      update(params, _music, timing) {
        glide(lfo.rate, params.rate as number, timing)
        glide(lfo.depth, (params.depth as number) * 0.0025, timing)
        glide(feedback.gain, params.feedback as number, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
