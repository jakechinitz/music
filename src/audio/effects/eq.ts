import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const eq: EffectDefinition = {
  id: 'eq',
  label: 'EQ',
  description: 'Three-band tone control: low for warmth and weight, mid for body or honk, high for air and sparkle.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    low: number('Low', -12, 12, 0, { step: 0.5, unit: 'dB', description: 'Below ~200 Hz' }),
    mid: number('Mid', -12, 12, 0, { step: 0.5, unit: 'dB', description: 'Around 1 kHz' }),
    high: number('High', -12, 12, 0, { step: 0.5, unit: 'dB', description: 'Above ~4 kHz' }),
  },
  create(context) {
    const low = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 200 })
    const mid = new BiquadFilterNode(context, { type: 'peaking', frequency: 1000, Q: 0.8 })
    const high = new BiquadFilterNode(context, { type: 'highshelf', frequency: 4000 })
    low.connect(mid).connect(high)
    return {
      input: low,
      output: high,
      update(params, _music, timing) {
        glide(low.gain, params.low as number, timing)
        glide(mid.gain, params.mid as number, timing)
        glide(high.gain, params.high as number, timing)
      },
    }
  },
}
