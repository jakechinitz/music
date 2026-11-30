import { fromDb } from '@/shared/dsp/level'
import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const level: EffectDefinition = {
  id: 'level',
  label: 'Level',
  description: 'Makes this part louder or quieter. Use it to lift a chorus or pull a verse back.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    gain: number('Gain', -24, 12, 0, { step: 0.5, unit: 'dB' }),
  },
  create(context) {
    const node = new GainNode(context)
    return {
      input: node,
      output: node,
      update(params, _music, timing) {
        glide(node.gain, fromDb(params.gain as number), timing)
      },
    }
  },
}
