import { getAudioContext } from '@/shared/audio/context'
import { playClick } from '@/shared/audio/tone'

export const MIN_BPM = 30
export const MAX_BPM = 240

/** How often the scheduler wakes up, and how far ahead it books clicks. */
const WAKE_EVERY_MS = 25
const SCHEDULE_AHEAD_SECONDS = 0.12
/** A longer gap than this between taps starts a new tap-tempo count. */
const TAP_TIMEOUT_MS = 2000

/**
 * A metronome that does not drift. A timer only decides *which* clicks to
 * book; the clicks themselves are scheduled on the audio clock, which is
 * sample-accurate however busy the page is.
 */
export class Metronome {
  bpm = 80
  beatsPerBar = 4
  /** Called as each beat sounds, with its position in the bar (0 = the accented first beat). */
  onBeat: (beat: number) => void = () => {}

  private wakeTimer: ReturnType<typeof setInterval> | null = null
  private nextBeatTime = 0
  private nextBeat = 0

  get running(): boolean {
    return this.wakeTimer !== null
  }

  async start() {
    if (this.running) return
    const context = await getAudioContext()
    this.nextBeatTime = context.currentTime + 0.05
    this.nextBeat = 0
    this.wakeTimer = setInterval(() => this.scheduleDueBeats(context), WAKE_EVERY_MS)
  }

  stop() {
    if (this.wakeTimer) clearInterval(this.wakeTimer)
    this.wakeTimer = null
  }

  private scheduleDueBeats(context: AudioContext) {
    while (this.nextBeatTime < context.currentTime + SCHEDULE_AHEAD_SECONDS) {
      const beat = this.nextBeat % this.beatsPerBar
      void playClick(beat === 0, this.nextBeatTime)

      const delayMs = Math.max(0, (this.nextBeatTime - context.currentTime) * 1000)
      setTimeout(() => this.running && this.onBeat(beat), delayMs)

      this.nextBeatTime += 60 / this.bpm
      this.nextBeat = beat + 1
    }
  }
}

/** Tempo implied by a run of tap times (ms), or null until there are two taps close together. */
export function tempoFromTaps(tapTimes: number[]): number | null {
  let start = tapTimes.length - 1
  while (start > 0 && tapTimes[start] - tapTimes[start - 1] <= TAP_TIMEOUT_MS) start--

  const recent = tapTimes.slice(start).slice(-6)
  if (recent.length < 2) return null

  const averageGap = (recent.at(-1)! - recent[0]) / (recent.length - 1)
  return clampBpm(Math.round(60_000 / averageGap))
}

export function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))
}
