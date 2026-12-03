import { fromDb } from '@/shared/dsp/level'
import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const fuzz: EffectDefinition = {
  id: 'fuzz',
  label: 'Fuzz',
  description: 'Heavy, buzzing distortion that squares the sound off completely. Much more aggressive than overdrive; for big riffs and wild solos.',
  targets: ['instrument'],
  params: {
    fuzz: number('Fuzz', 0, 1, 0.6),
    tone: number('Tone', 0, 1, 0.45, { description: '0 = woolly, 1 = cutting' }),
    level: number('Level', -18, 6, -3, { step: 0.5, unit: 'dB' }),
  },
  create(context) {
    const tighten = new BiquadFilterNode(context, { type: 'highpass', frequency: 90 })
    const pre = new GainNode(context)
    const shaper = new WaveShaperNode(context, { curve: hardClipCurve(), oversample: '4x' })
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 3000 })
    const post = new GainNode(context)
    tighten.connect(pre).connect(shaper).connect(tone).connect(post)
    return {
      input: tighten,
      output: post,
      update(params, _music, timing) {
        glide(pre.gain, 20 + (params.fuzz as number) * 280, timing)
        glide(tone.frequency, 800 + (params.tone as number) * 5200, timing)
        // The clipped signal is at full scale whatever goes in, so bring it down to a playable level.
        glide(post.gain, fromDb(params.level as number) * 0.25, timing)
      },
    }
  },
}

/** Nearly square clipping, slightly lopsided: the unevenness is what makes fuzz sound like fuzz. */
function hardClipCurve(): Float32Array<ArrayBuffer> {
  const points = 2048
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1
    curve[i] = x >= 0 ? Math.tanh(x * 6) : Math.tanh(x * 4) * 0.85
  }
  return curve
}
