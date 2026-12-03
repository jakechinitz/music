import { createLfo, glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const vibrato: EffectDefinition = {
  id: 'vibrato',
  label: 'Vibrato',
  description: 'Wobbles the pitch itself, like a warped record or a whammy bar. Dreamy at low depth, seasick at high.',
  targets: ['voice', 'instrument'],
  params: {
    rate: number('Rate', 0.5, 8, 4.5, { step: 0.1, unit: 'Hz' }),
    depth: number('Depth', 0, 1, 0.3),
  },
  create(context) {
    // A delay that keeps changing length raises and lowers the pitch of what passes through it.
    const delay = new DelayNode(context, { delayTime: 0.006, maxDelayTime: 0.03 })
    const lfo = createLfo(context, 4.5)
    lfo.output.connect(delay.delayTime)
    return {
      input: delay,
      output: delay,
      update(params, _music, timing) {
        glide(lfo.rate, params.rate as number, timing)
        glide(lfo.depth, (params.depth as number) * 0.004, timing)
      },
    }
  },
}
