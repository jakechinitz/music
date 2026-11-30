import { fromDb } from '@/shared/dsp/level'
import { glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const overdrive: EffectDefinition = {
  id: 'overdrive',
  label: 'Overdrive',
  description: 'A drive pedal: from a little grit to thick distortion. For solos, riffs and big choruses.',
  targets: ['instrument'],
  params: {
    drive: number('Drive', 0, 1, 0.4, { description: '0 = warm edge, 1 = heavy distortion' }),
    tone: number('Tone', 0, 1, 0.5, { description: '0 = dark, 1 = bright' }),
    level: number('Level', -18, 6, 0, { step: 0.5, unit: 'dB' }),
  },
  create(context) {
    // Cutting bass before clipping keeps chords from turning to mud.
    const tighten = new BiquadFilterNode(context, { type: 'highpass', frequency: 120 })
    const pre = new GainNode(context)
    const shaper = new WaveShaperNode(context, { curve: softClipCurve(), oversample: '4x' })
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 4000 })
    const post = new GainNode(context)
    tighten.connect(pre).connect(shaper).connect(tone).connect(post)
    return {
      input: tighten,
      output: post,
      update(params, _music, timing) {
        const drive = params.drive as number
        const preGain = 1 + drive * 40
        glide(pre.gain, preGain, timing)
        glide(tone.frequency, 1200 + (params.tone as number) * 6800, timing)
        // More drive is louder; compensate so the Level knob means the same at any drive.
        glide(post.gain, fromDb(params.level as number) / Math.sqrt(preGain) * 1.6, timing)
      },
    }
  },
}

/** tanh soft clipping: quiet signals pass almost unchanged, loud ones are rounded off. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const points = 2048
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) curve[i] = Math.tanh((i / (points - 1)) * 2 - 1)
  return curve
}
