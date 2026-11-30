import { createLfo, glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const tremolo: EffectDefinition = {
  id: 'tremolo',
  label: 'Tremolo',
  description: 'A rhythmic pulsing of the volume. Vintage, moody; good on held chords.',
  targets: ['instrument'],
  params: {
    rate: number('Rate', 1, 12, 5, { step: 0.1, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.6),
  },
  create(context) {
    const node = new GainNode(context)
    const lfo = createLfo(context, 5)
    lfo.output.connect(node.gain)
    return {
      input: node,
      output: node,
      update(params, _music, timing) {
        const depth = (params.depth as number) / 2
        // The gain swings between (1 - depth×2) and 1.
        glide(node.gain, 1 - depth, timing)
        glide(lfo.depth, depth, timing)
        glide(lfo.rate, params.rate as number, timing)
      },
    }
  },
}
