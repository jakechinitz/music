import { createWorklet } from './nodes'
import { number, type EffectDefinition } from './types'

export const pitchCorrection: EffectDefinition = {
  id: 'pitchCorrection',
  label: 'Pitch correction',
  description:
    'Pulls the voice onto the nearest note of the song key, as on almost every modern record. Low speed is invisible polish; full speed and strength is the robotic "auto-tune" effect. Adds a slight delay to the voice.',
  targets: ['voice'],
  params: {
    strength: number('Strength', 0, 1, 0.7, { description: 'How much of the way to the right note the voice is moved' }),
    speed: number('Speed', 0, 1, 0.35, { description: '0 = gentle and natural, 1 = instant and robotic' }),
  },
  create(context) {
    const corrector = createWorklet(context, 'correction')
    return {
      input: corrector.node,
      output: corrector.node,
      setActive: corrector.setActive,
      update(params, music, timing) {
        corrector.set('strength', params.strength as number, timing.time)
        corrector.set('speed', params.speed as number, timing.time)
        corrector.set('tonic', music.key.tonic, timing.time)
        corrector.set('minor', music.key.minor ? 1 : 0, timing.time)
      },
    }
  },
}
