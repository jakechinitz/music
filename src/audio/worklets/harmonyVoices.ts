import { diatonicShift, type Key } from '@/shared/music/keys'
import { semitonesToRatio } from '@/shared/music/notes'
import { LeadTracker } from './leadTracker'
import { PitchShifter } from './pitchShifter'

/** Meaning of a voice's `steps` value that is not a scale interval. */
export const VOICE_OFF = 0
export const VOICE_DOUBLE = 100

const DOUBLE_DETUNE_CENTS = 9

export interface VoiceSetting {
  /** Scale steps from the sung note (2 = a third above), or VOICE_OFF / VOICE_DOUBLE. */
  steps: number
}

/**
 * The backing singers. Listens to the lead, works out which note of the key is
 * being sung, and produces pitch-shifted copies on the scale notes a harmony
 * singer would choose. Plain DSP with no Web Audio dependency, so it runs the
 * same in the audio thread, in an offline export and in tests.
 */
export class HarmonyVoices {
  private readonly lead: LeadTracker
  private readonly shifters: PitchShifter[]
  private readonly ratios: number[]

  constructor(sampleRate: number, voiceCount: number) {
    this.lead = new LeadTracker(sampleRate)
    this.shifters = Array.from({ length: voiceCount }, () => new PitchShifter(sampleRate))
    this.ratios = new Array(voiceCount).fill(1)
  }

  /** Writes the sum of all harmony voices (without the lead) into `output`. */
  process(input: Float32Array, output: Float32Array, voices: VoiceSetting[], key: Key) {
    for (let i = 0; i < input.length; i++) {
      if (this.lead.listen(input[i]) && this.lead.voiced) {
        for (const shifter of this.shifters) shifter.tune(this.lead.periodSamples)
      }
      let sum = 0
      for (let v = 0; v < this.shifters.length; v++) {
        const steps = voices[v]?.steps ?? VOICE_OFF
        if (steps === VOICE_OFF) continue
        // Glide between harmony notes instead of jumping, like a voice does.
        this.ratios[v] += (this.targetRatio(steps, key) - this.ratios[v]) * 0.002
        sum += this.shifters[v].process(input[i], this.ratios[v])
      }
      output[i] = sum
    }
  }

  private targetRatio(steps: number, key: Key): number {
    if (steps === VOICE_DOUBLE) return semitonesToRatio(DOUBLE_DETUNE_CENTS / 100)
    if (this.lead.midi === null) return semitonesToRatio(fallbackSemitones(steps))
    return semitonesToRatio(diatonicShift(this.lead.midi, key, steps))
  }
}

/** Before any note has been heard, assume the most common size of each interval. */
function fallbackSemitones(steps: number): number {
  const octaves = Math.trunc(steps / 7)
  const within = [0, 2, 4, 5, 7, 9, 11][Math.abs(steps) % 7] * Math.sign(steps)
  return octaves * 12 + within
}
