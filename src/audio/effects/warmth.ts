import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const warmth: EffectDefinition = {
  id: 'warmth',
  label: 'Warmth',
  description: 'Gentle tape-style saturation: thicker lows, softer highs and a little glue. Makes a dry, close recording sound more like a finished one.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    amount: number('Amount', 0, 1, 0.4),
  },
  create(context) {
    const pre = new GainNode(context)
    const shaper = new WaveShaperNode(context, { curve: saturationCurve(), oversample: '2x' })
    const body = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 160 })
    const soften = new BiquadFilterNode(context, { type: 'lowpass', frequency: 16000 })
    const post = new GainNode(context)
    pre.connect(shaper).connect(body).connect(soften).connect(post)
    return {
      input: pre,
      output: post,
      update(params, _music, timing) {
        const amount = params.amount as number
        const drive = 1 + amount * 3
        glide(pre.gain, drive, timing)
        glide(body.gain, amount * 3, timing)
        glide(soften.frequency, 16000 - amount * 8000, timing)
        // Saturation adds loudness; take most of it back so the effect is tone, not volume.
        glide(post.gain, 1 / Math.sqrt(drive), timing)
      },
    }
  },
}

function saturationCurve(): Float32Array<ArrayBuffer> {
  const points = 1024
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) curve[i] = Math.tanh(((i / (points - 1)) * 2 - 1) * 1.5) / Math.tanh(1.5)
  return curve
}
