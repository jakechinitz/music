import { createLfo, createSend, glide } from './nodes'
import { number, type EffectDefinition } from './types'

const BASE_DELAY = 0.018

export const chorus: EffectDefinition = {
  id: 'chorus',
  label: 'Chorus',
  description: 'A shimmering, widened sound, as if the part were doubled. Classic on clean guitar and keys.',
  targets: ['voice', 'instrument'],
  params: {
    rate: number('Rate', 0.1, 5, 0.9, { step: 0.05, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.5),
    mix: number('Mix', 0, 1, 0.4),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const delay = new DelayNode(context, { delayTime: BASE_DELAY, maxDelayTime: 0.05 })
    const lfo = createLfo(context, 0.9)
    lfo.output.connect(delay.delayTime)
    input.connect(delay).connect(wet)
    return {
      input,
      output,
      update(params, _music, timing) {
        glide(lfo.rate, params.rate as number, timing)
        glide(lfo.depth, (params.depth as number) * 0.006, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
