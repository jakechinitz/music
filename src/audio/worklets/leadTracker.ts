import { rms, SILENCE_RMS } from '@/shared/dsp/level'
import { PitchDetector } from '@/shared/dsp/pitch'
import { hzToMidi } from '@/shared/music/notes'

const FRAME = 2048
const HOP = 512

/**
 * Keeps track of the note a voice is singing, one sample at a time. Between
 * notes it holds on to the last clear pitch rather than guessing.
 */
export class LeadTracker {
  /** The last clearly heard pitch as a fractional MIDI number, or null before any. */
  midi: number | null = null
  /** Length of one cycle of that pitch, in samples. */
  periodSamples = 0
  /** True while a clear pitch is sounding right now. */
  voiced = false

  private readonly detector: PitchDetector
  private readonly history = new Float32Array(FRAME)
  private sinceAnalysis = 0

  constructor(private readonly sampleRate: number) {
    this.detector = new PitchDetector(sampleRate, { frameSize: FRAME, minHz: 70, maxHz: 1000 })
  }

  /** Feeds one sample. Returns true when the pitch estimate was just refreshed. */
  listen(sample: number): boolean {
    this.history.copyWithin(0, 1)
    this.history[FRAME - 1] = sample
    if (++this.sinceAnalysis < HOP) return false
    this.sinceAnalysis = 0

    const pitch = rms(this.history) < SILENCE_RMS ? null : this.detector.detect(this.history)
    this.voiced = pitch !== null && pitch.clarity > 0.75
    if (pitch && this.voiced) {
      this.midi = hzToMidi(pitch.hz)
      this.periodSamples = this.sampleRate / pitch.hz
    }
    return true
  }
}
