import { glide } from './nodes'
import { choice, number, type EffectDefinition } from './types'

export const filter: EffectDefinition = {
  id: 'filter',
  label: 'Filter',
  description: 'Removes part of the sound for an effect: muffled as if from another room, thin and distant, or a telephone/old-radio voice. Good for intros and breakdowns before the full sound returns.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    shape: choice(
      'Shape',
      [
        { value: 'lowpass', label: 'Muffled (cut highs)' },
        { value: 'highpass', label: 'Thin (cut lows)' },
        { value: 'bandpass', label: 'Telephone' },
      ],
      'lowpass',
    ),
    cutoff: number('Cutoff', 80, 12000, 1200, { step: 10, unit: 'Hz', description: 'Where the cut happens' }),
    resonance: number('Resonance', 0, 1, 0.15, { description: 'Emphasis right at the cutoff' }),
  },
  create(context) {
    const node = new BiquadFilterNode(context)
    return {
      input: node,
      output: node,
      update(params, _music, timing) {
        node.type = params.shape as BiquadFilterType
        glide(node.frequency, params.cutoff as number, timing)
        glide(node.Q, 0.5 + (params.resonance as number) * 11, timing)
      },
    }
  },
}
