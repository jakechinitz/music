import { VOICE_DOUBLE, VOICE_OFF } from '../worklets/harmonyVoices'
import { createSend, glide } from './nodes'
import { choice, number, type EffectDefinition } from './types'

/** Each option is a number of scale steps from the sung note. */
const INTERVALS = [
  { value: 'off', label: 'Off', steps: VOICE_OFF },
  { value: 'double', label: 'Double (same note)', steps: VOICE_DOUBLE },
  { value: 'third-above', label: 'Third above', steps: 2 },
  { value: 'third-below', label: 'Third below', steps: -2 },
  { value: 'fifth-above', label: 'Fifth above', steps: 4 },
  { value: 'fourth-below', label: 'Fourth below', steps: -3 },
  { value: 'sixth-below', label: 'Sixth below', steps: -5 },
  { value: 'octave-above', label: 'Octave above', steps: 7 },
  { value: 'octave-below', label: 'Octave below', steps: -7 },
] as const

const stepsOf = (value: unknown) => INTERVALS.find((interval) => interval.value === value)?.steps ?? VOICE_OFF

export const harmony: EffectDefinition = {
  id: 'harmony',
  label: 'Backing vocals',
  description:
    'Adds up to two harmony singers that follow the lead voice and stay in the key of the song. Thirds are the classic pop harmony; "double" thickens the lead like a double-tracked vocal.',
  targets: ['voice'],
  params: {
    voice1: choice('Voice 1', INTERVALS, 'third-above'),
    voice2: choice('Voice 2', INTERVALS, 'off'),
    level: number('Level', 0, 1, 0.5, { description: 'How loud the harmonies are next to the lead' }),
  },
  create(context) {
    const { input, output, wet } = createSend(context)
    const voices = new AudioWorkletNode(context, 'harmony', { numberOfInputs: 1, numberOfOutputs: 1 })
    // Backing singers stand behind the lead: slightly darker than the original.
    const soften = new BiquadFilterNode(context, { type: 'lowpass', frequency: 5000 })
    input.connect(voices).connect(soften).connect(wet)

    const param = (name: string) => voices.parameters.get(name)!
    return {
      input,
      output,
      update(params, music, timing) {
        param('voice1').setValueAtTime(stepsOf(params.voice1), timing.time)
        param('voice2').setValueAtTime(stepsOf(params.voice2), timing.time)
        param('tonic').setValueAtTime(music.key.tonic, timing.time)
        param('minor').setValueAtTime(music.key.minor ? 1 : 0, timing.time)
        glide(wet.gain, params.level as number, timing)
      },
    }
  },
}
