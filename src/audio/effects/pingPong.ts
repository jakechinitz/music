import { createSend, glide } from './nodes'
import { choice, number, type EffectDefinition } from './types'

const NOTE_BEATS: Record<string, number> = { '1/8': 0.5, '1/8.': 0.75, '1/4': 1 }

export const pingPong: EffectDefinition = {
  id: 'pingPong',
  label: 'Ping-pong delay',
  description: 'Echoes that bounce between left and right in time with the song. Wide and spacious; lovely on sparse guitar parts and the ends of vocal lines.',
  targets: ['voice', 'instrument'],
  params: {
    time: choice(
      'Time',
      [
        { value: '1/8', label: 'Eighth' },
        { value: '1/8.', label: 'Dotted eighth' },
        { value: '1/4', label: 'Quarter' },
      ],
      '1/8.',
    ),
    feedback: number('Repeats', 0, 0.8, 0.4),
    mix: number('Mix', 0, 1, 0.25),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const mono = new GainNode(context, { channelCount: 1, channelCountMode: 'explicit' })
    const left = new DelayNode(context, { maxDelayTime: 2 })
    const right = new DelayNode(context, { maxDelayTime: 2 })
    const feedback = new GainNode(context, { gain: 0 })
    const stereo = new ChannelMergerNode(context, { numberOfInputs: 2 })

    // input → left → right → (back to left): each echo lands on the opposite side from the last.
    input.connect(mono).connect(left).connect(right).connect(feedback).connect(left)
    left.connect(stereo, 0, 0)
    right.connect(stereo, 0, 1)
    stereo.connect(wet)
    return {
      input,
      output,
      update(params, music, timing) {
        const seconds = Math.min(2, (NOTE_BEATS[params.time as string] ?? 0.75) * (60 / music.bpm))
        glide(left.delayTime, seconds, timing)
        glide(right.delayTime, seconds, timing)
        glide(feedback.gain, params.feedback as number, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}
