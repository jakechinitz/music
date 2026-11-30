import { createSend, glide } from './nodes'
import { choice, number, type EffectDefinition } from './types'

/** Echo spacing as a fraction of a beat, so repeats stay in time with the song. */
const NOTE_BEATS: Record<string, number> = {
  '1/16': 0.25,
  '1/8': 0.5,
  '1/8.': 0.75,
  '1/4': 1,
  '1/2': 2,
}

export const delay: EffectDefinition = {
  id: 'delay',
  label: 'Delay',
  description: 'Echoes that repeat in time with the song. Short for slapback, dotted eighths for rhythmic guitar, long for trailing vocal lines.',
  targets: ['voice', 'instrument'],
  params: {
    time: choice(
      'Time',
      [
        { value: '1/16', label: 'Sixteenth' },
        { value: '1/8', label: 'Eighth' },
        { value: '1/8.', label: 'Dotted eighth' },
        { value: '1/4', label: 'Quarter' },
        { value: '1/2', label: 'Half' },
      ],
      '1/4',
      'Gap between echoes, in note lengths at the song tempo',
    ),
    feedback: number('Repeats', 0, 0.85, 0.35, { description: 'How many echoes: 0 = one, 0.85 = many' }),
    mix: number('Mix', 0, 1, 0.25),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const line = new DelayNode(context, { maxDelayTime: 4 })
    const feedback = new GainNode(context, { gain: 0 })
    // Each repeat loses some treble, like tape, so echoes sit behind the dry sound.
    const damping = new BiquadFilterNode(context, { type: 'lowpass', frequency: 3500 })
    input.connect(line).connect(damping).connect(wet)
    damping.connect(feedback).connect(line)
    return {
      input,
      output,
      update(params, music, timing) {
        const seconds = (NOTE_BEATS[params.time as string] ?? 1) * (60 / music.bpm)
        glide(line.delayTime, Math.min(seconds, 4), timing)
        glide(feedback.gain, params.feedback as number, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
