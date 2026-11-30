import { getAudioContext } from '@/shared/audio/context'
import { closeStream, openMicrophone } from '@/shared/audio/microphone'
import { trackPitch, type PitchReading } from '@/shared/audio/pitchTracker'
import { playNote, wait } from '@/shared/audio/tone'
import { hzToMidi } from '@/shared/music/notes'
import type { Exercise, Step, StepReview, Take } from '../exercises/types'
import type { PitchSample } from '../types'

/** Where a running exercise is right now. */
export type Phase =
  | { kind: 'starting' }
  /** The reference notes are playing. */
  | { kind: 'listen'; stepIndex: number }
  /** The microphone is recording. `startedAt` is on the audio clock. */
  | { kind: 'sing'; stepIndex: number; startedAt: number }
  | { kind: 'review'; stepIndex: number; review: StepReview }
  | { kind: 'done'; takes: Take[] }

/** Readings less clear than this are breath, consonants or room noise. */
const MIN_CLARITY = 0.7
/** The singable range; anything outside is a detection glitch. */
const MIN_HZ = 60
const MAX_HZ = 1200
/** After singing, this much quiet ends a step that `endsOnSilence`. */
const SILENCE_ENDS_STEP = 0.8
/** How long the between-steps feedback stays up. */
const REVIEW_SECONDS = 1.6
/** How much pitch history the live display keeps. */
const TRAIL_SECONDS = 12

/**
 * Runs one exercise from start to finish: opens the microphone, and for each
 * step plays the reference, records what is sung and reports quick feedback.
 * It knows nothing about React; the screen just listens to `onPhase`.
 */
export class ExerciseSession {
  /** Recent pitch on the audio clock, newest last — what the live display draws. */
  readonly trail: PitchSample[] = []
  /** Current input loudness, 0..1. */
  level = 0

  private context: AudioContext | null = null
  private recording: PitchSample[] | null = null
  private recordingStartedAt = 0
  private stepFinished = false
  private stopped = false
  private timers: ReturnType<typeof setTimeout>[] = []

  constructor(
    private readonly exercise: Exercise,
    private readonly steps: Step[],
    private readonly options: { guideWhileSinging: boolean },
    private readonly onPhase: (phase: Phase) => void,
  ) {}

  /** Seconds on the audio clock, which is what all sample times are measured on. */
  now(): number {
    return this.context?.currentTime ?? 0
  }

  /** Resolves when the exercise is over. Rejects if the microphone cannot be opened. */
  async run(): Promise<void> {
    this.onPhase({ kind: 'starting' })
    const stream = await openMicrophone()
    let stopTracking = () => {}
    try {
      this.context = await getAudioContext()
      stopTracking = await trackPitch(stream, this.hear, { minHz: MIN_HZ, maxHz: MAX_HZ })

      const takes: Take[] = []
      for (const [stepIndex, step] of this.steps.entries()) {
        if (this.stopped) break
        takes.push(await this.runStep(step, stepIndex))
      }
      if (!this.stopped) this.onPhase({ kind: 'done', takes })
    } finally {
      stopTracking()
      closeStream(stream)
      this.clearTimers()
    }
  }

  /** Ends the current step early and moves on. */
  finishStep() {
    this.stepFinished = true
  }

  /** Abandons the exercise; nothing more is reported. */
  stop() {
    this.stopped = true
  }

  private async runStep(step: Step, stepIndex: number): Promise<Take> {
    if (step.reference.length > 0) {
      this.onPhase({ kind: 'listen', stepIndex })
      for (const midi of step.reference) {
        if (!this.stopped) await playNote(midi, step.referenceSeconds)
      }
      // Let the reference die away so the microphone does not record it.
      await wait(0.15)
    }

    const samples: PitchSample[] = []
    this.recording = samples
    this.recordingStartedAt = this.now()
    this.stepFinished = false
    this.onPhase({ kind: 'sing', stepIndex, startedAt: this.recordingStartedAt })
    if (this.options.guideWhileSinging) this.playGuide(step)

    while (!this.stopped && !this.stepFinished && this.now() - this.recordingStartedAt < step.seconds) {
      if (step.endsOnSilence && this.hasGoneQuiet(samples)) break
      await wait(0.04)
    }
    this.recording = null
    this.clearTimers()

    const take: Take = { step, samples }
    if (!this.stopped) {
      this.onPhase({ kind: 'review', stepIndex, review: this.exercise.review(take) })
      await wait(REVIEW_SECONDS)
    }
    return take
  }

  private hear = (reading: PitchReading | null, level: number) => {
    this.level = level
    if (!reading || reading.clarity < MIN_CLARITY || reading.hz < MIN_HZ || reading.hz > MAX_HZ) return

    const midi = hzToMidi(reading.hz)
    this.trail.push({ time: reading.time, midi, level })
    while (this.trail[0].time < reading.time - TRAIL_SECONDS) this.trail.shift()
    this.recording?.push({ time: reading.time - this.recordingStartedAt, midi, level })
  }

  private hasGoneQuiet(samples: PitchSample[]): boolean {
    if (samples.length < 20) return false
    const sinceLastNote = this.now() - this.recordingStartedAt - samples[samples.length - 1].time
    return sinceLastNote > SILENCE_ENDS_STEP
  }

  /** Quietly plays each target as it comes up, for singers wearing headphones. */
  private playGuide(step: Step) {
    for (const target of step.targets) {
      const play = () => void playNote(target.midi, Math.min(target.seconds, 1.5), 0.12)
      this.timers.push(setTimeout(play, target.start * 1000))
    }
  }

  private clearTimers() {
    this.timers.forEach(clearTimeout)
    this.timers = []
  }
}
