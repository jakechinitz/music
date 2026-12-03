import { createSend, createWorklet, glide } from './nodes'
import { impulseResponse } from './reverb'
import { number, type EffectDefinition } from './types'

export const shimmer: EffectDefinition = {
  id: 'shimmer',
  label: 'Shimmer',
  description: 'A long reverb that glows an octave above what you play, like a choir or string pad behind the part. For ambient intros, held chords and big endings.',
  targets: ['voice', 'instrument'],
  params: {
    size: number('Size', 2, 10, 5, { step: 0.5, unit: 's' }),
    mix: number('Mix', 0, 1, 0.25),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const octaveUp = createWorklet(context, 'shift')
    const space = new ConvolverNode(context)
    const soften = new BiquadFilterNode(context, { type: 'lowpass', frequency: 7000 })
    input.connect(octaveUp.node).connect(space).connect(soften).connect(wet)

    let currentSize = 0
    return {
      input,
      output,
      setActive: octaveUp.setActive,
      update(params, _music, timing) {
        const size = params.size as number
        if (size !== currentSize) {
          space.buffer = impulseResponse(context, size)
          currentSize = size
        }
        octaveUp.set('ratio', 2, timing.time)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
