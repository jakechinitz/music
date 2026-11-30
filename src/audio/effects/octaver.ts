import { createSend, createWorklet, glide } from './nodes'
import { choice, number, type EffectDefinition } from './types'

const RATIOS: Record<string, number> = { down: 0.5, up: 2 }

export const octaver: EffectDefinition = {
  id: 'octaver',
  label: 'Octaver',
  description: 'Adds a copy of the instrument an octave lower (a bass under a guitar) or higher (a twelve-string shimmer). Fills out a solo performance.',
  targets: ['instrument'],
  params: {
    octave: choice(
      'Octave',
      [
        { value: 'down', label: 'One octave down' },
        { value: 'up', label: 'One octave up' },
      ],
      'down',
    ),
    mix: number('Mix', 0, 1, 0.4),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const shift = createWorklet(context, 'shift')
    input.connect(shift.node).connect(wet)
    return {
      input,
      output,
      setActive: shift.setActive,
      update(params, _music, timing) {
        shift.set('ratio', RATIOS[params.octave as string] ?? 0.5, timing.time)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
