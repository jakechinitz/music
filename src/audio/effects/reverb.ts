import { createSend, glide } from './nodes'
import { number, type EffectDefinition } from './types'

export const reverb: EffectDefinition = {
  id: 'reverb',
  label: 'Reverb',
  description: 'The sound of a space around the part: small and short for intimacy, long and loud for big, washed-out moments.',
  targets: ['voice', 'instrument', 'master'],
  params: {
    size: number('Size', 0.3, 8, 1.8, { step: 0.1, unit: 's', description: 'How long the tail rings' }),
    tone: number('Tone', 0, 1, 0.5, { description: '0 = dark and warm, 1 = bright' }),
    mix: number('Mix', 0, 1, 0.2),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const convolver = new ConvolverNode(context)
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 6000 })
    input.connect(convolver).connect(tone).connect(wet)

    let currentSize = 0
    return {
      input,
      output,
      update(params, _music, timing) {
        // Building an impulse response is costly, so only do it when the size really changed.
        const size = Math.round((params.size as number) * 10) / 10
        if (size !== currentSize) {
          convolver.buffer = impulseResponse(context, size)
          currentSize = size
        }
        glide(tone.frequency, 1500 + (params.tone as number) * 10500, timing)
        glide(wet.gain, params.mix as number, timing)
      },
    }
  },
}

const impulseCache = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()

/**
 * A synthetic room: stereo noise that fades out exponentially over `seconds`.
 * Deterministic noise keeps exports identical from one render to the next.
 */
export function impulseResponse(context: BaseAudioContext, seconds: number): AudioBuffer {
  const cache = impulseCache.get(context) ?? new Map<number, AudioBuffer>()
  impulseCache.set(context, cache)
  const cached = cache.get(seconds)
  if (cached) return cached

  const length = Math.floor(seconds * context.sampleRate)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  const preDelay = Math.floor(0.012 * context.sampleRate)
  let seed = 22222

  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let energy = 0
    for (let i = preDelay; i < length; i++) {
      seed = (seed * 16807) % 2147483647
      const noise = (seed / 2147483647) * 2 - 1
      // -60 dB by the end of the buffer.
      data[i] = noise * Math.exp((-6.9 * (i - preDelay)) / length)
      energy += data[i] * data[i]
    }
    // Normalise so every size is equally loud at the same Mix.
    const scale = 1 / Math.sqrt(energy)
    for (let i = 0; i < length; i++) data[i] *= scale
  }

  cache.set(seconds, buffer)
  return buffer
}
