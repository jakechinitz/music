import { fromDb } from '@/shared/dsp/level'
import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const compressor: EffectDefinition = {
  id: 'compressor',
  label: 'Compressor',
  description: 'Evens out loud and quiet moments so the part sits steadily, the way a mixed record does.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    amount: number('Amount', 0, 1, 0.4, { description: '0 = barely touching, 1 = heavily squashed' }),
  },
  create(context) {
    const dynamics = new DynamicsCompressorNode(context, { attack: 0.008, release: 0.18, knee: 12 })
    const makeup = new GainNode(context)
    dynamics.connect(makeup)
    return {
      input: dynamics,
      output: makeup,
      update(params, _music, timing) {
        const amount = params.amount as number
        const threshold = -10 - 26 * amount
        const ratio = 2 + 6 * amount
        glide(dynamics.threshold, threshold, timing)
        glide(dynamics.ratio, ratio, timing)
        // Give back roughly half of what the compressor takes away at full level.
        glide(makeup.gain, fromDb((-threshold * (1 - 1 / ratio)) / 2), timing)
      },
    }
  },
}
