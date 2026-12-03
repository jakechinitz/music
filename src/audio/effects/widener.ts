import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const widener: EffectDefinition = {
  id: 'widener',
  label: 'Stereo width',
  description: 'Spreads a single source across left and right so it sounds wide, like double-tracked guitars. Only heard in stereo (headphones or two speakers).',
  targets: ['voice', 'instrument', 'master'],
  params: {
    width: number('Width', 0, 1, 0.5),
  },
  create(context) {
    // The right side arrives a few milliseconds late; the ear hears that as width, not as an echo.
    // A mono source is first spread to both sides here, so the splitter always has two channels to work with.
    const input = new GainNode(context, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' })
    const split = new ChannelSplitterNode(context, { numberOfOutputs: 2 })
    const late = new DelayNode(context, { delayTime: 0, maxDelayTime: 0.05 })
    const output = new ChannelMergerNode(context, { numberOfInputs: 2 })
    input.connect(split)
    split.connect(output, 0, 0)
    split.connect(late, 1).connect(output, 0, 1)
    return {
      input,
      output,
      update(params, _music, timing) {
        glide(late.delayTime, (params.width as number) * 0.028, timing)
      },
    }
  },
}
