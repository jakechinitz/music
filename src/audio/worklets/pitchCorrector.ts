import { nearestScaleNote, type Key } from '@/shared/music/keys'
import { semitonesToRatio } from '@/shared/music/notes'
import { LeadTracker } from './leadTracker'
import { PitchShifter } from './pitchShifter'

export interface CorrectionSettings {
  key: Key
  /** 0..1 — how much of the distance to the right note is corrected. */
  strength: number
  /** 0..1 — 0 eases onto the note like a careful singer, 1 snaps there instantly (the robotic effect). */
  speed: number
}

/**
 * Pitch correction: hears which note a voice is closest to in the song's key
 * and shifts the voice the rest of the way there. Plain DSP, so it runs the
 * same in the audio thread, in an offline export and in tests.
 */
export class PitchCorrector {
  private readonly lead: LeadTracker
  private readonly shifter: PitchShifter
  private ratio = 1

  constructor(sampleRate: number) {
    this.lead = new LeadTracker(sampleRate)
    this.shifter = new PitchShifter(sampleRate)
  }

  process(input: Float32Array, output: Float32Array, settings: CorrectionSettings) {
    // Per-sample smoothing: from about 150 ms at speed 0 down to about 2 ms at speed 1.
    const glide = 0.0002 + 0.01 * settings.speed ** 2
    for (let i = 0; i < input.length; i++) {
      if (this.lead.listen(input[i]) && this.lead.voiced) this.shifter.tune(this.lead.periodSamples)
      this.ratio += (this.targetRatio(settings) - this.ratio) * glide
      output[i] = this.shifter.process(input[i], this.ratio)
    }
  }

  private targetRatio({ key, strength }: CorrectionSettings): number {
    const sung = this.lead.midi
    // Breaths and consonants have no pitch to correct.
    if (sung === null || !this.lead.voiced) return 1
    return semitonesToRatio((nearestScaleNote(sung, key) - sung) * strength)
  }
}
