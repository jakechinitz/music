import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const lofi: EffectDefinition = {
  id: 'lofi',
  label: 'Lo-fi',
  description: 'Makes the sound gritty and small, like an old sampler or a cheap recording. For lo-fi intros and breakdowns.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    crush: number('Crush', 0, 1, 0.4, { description: 'How coarse and gritty it gets' }),
    tone: number('Tone', 0, 1, 0.4, { description: '0 = dull, 1 = bright' }),
  },
  create(context) {
    const shaper = new WaveShaperNode(context)
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 4000 })
    shaper.connect(tone)

    let currentSteps = 0
    return {
      input: shaper,
      output: tone,
      update(params, _music, timing) {
        // From about 8-bit (subtle) down to about 3-bit (obvious).
        const steps = Math.round(2 ** (8 - (params.crush as number) * 5))
        if (steps !== currentSteps) {
          shaper.curve = staircaseCurve(steps)
          currentSteps = steps
        }
        glide(tone.frequency, 1500 + (params.tone as number) * 8500, timing)
      },
    }
  },
}

/** Rounds every sample to one of a few levels, which is what low bit depth does. */
function staircaseCurve(steps: number): Float32Array<ArrayBuffer> {
  const points = 4096
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1
    curve[i] = Math.round(x * steps) / steps
  }
  return curve
}
