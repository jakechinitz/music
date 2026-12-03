import { createLfo, glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const autopan: EffectDefinition = {
  id: 'autopan',
  label: 'Auto-pan',
  description: 'Moves the sound slowly from side to side. Adds motion to a held part; only heard in stereo.',
  targets: ['voice', 'instrument'],
  params: {
    rate: number('Rate', 0.05, 4, 0.4, { step: 0.05, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.6),
  },
  create(context) {
    const panner = new StereoPannerNode(context)
    const lfo = createLfo(context, 0.4)
    lfo.output.connect(panner.pan)
    return {
      input: panner,
      output: panner,
      update(params, _music, timing) {
        glide(lfo.rate, params.rate as number, timing)
        glide(lfo.depth, params.depth as number, timing)
      },
    }
  },
}
