import { downsample } from '@/shared/analysis/signal'
import { getAudioContext } from '@/shared/audio/context'
import { decodeRecording } from '@/shared/audio/decode'
import { startRecording } from '@/shared/audio/recorder'
import { playClick, wait } from '@/shared/audio/tone'
import { briefFor, judgeCheck } from './index'
import type { CheckOutcome, SkillCheck } from './types'

/** Where a test in progress has got to. */
export type CheckPhase =
  | { kind: 'count-in' }
  /** `until` is the clock time (ms) at which listening ends by itself. */
  | { kind: 'listening'; until: number }
  | { kind: 'judging' }

export interface CheckTake {
  /** Stops listening now and judges what was played, for tests that are over when the player is. */
  finish(): void
  /** Abandons the test; `outcome` then resolves to null. */
  cancel(): void
  outcome: Promise<CheckOutcome | null>
}

const COUNT_IN_BEATS = 4
/** The first note often lands a touch before the beat; do not cut it off. */
const EARLY_MARGIN_SECONDS = 0.12

/**
 * Runs one test with the microphone: an optional count-in, a stretch of
 * listening, then the verdict. The count-in clicks are cut from the recording,
 * and nothing plays while the microphone listens, so it hears only the player.
 */
export async function takeCheck(check: SkillCheck, onPhase: (phase: CheckPhase) => void): Promise<CheckTake> {
  const brief = briefFor(check)
  const recording = await startRecording({ video: false })
  const startedAt = performance.now()
  let cancelled = false
  let judging = false
  let endEarly = () => {}

  const run = async (): Promise<CheckOutcome | null> => {
    if (brief.countInBpm) {
      onPhase({ kind: 'count-in' })
      await countIn(brief.countInBpm)
    }
    const listenFrom = Math.max(0, (performance.now() - startedAt) / 1000 - EARLY_MARGIN_SECONDS)
    if (cancelled) return null

    onPhase({ kind: 'listening', until: Date.now() + brief.seconds * 1000 })
    await Promise.race([wait(brief.seconds), new Promise<void>((resolve) => (endEarly = resolve))])
    if (cancelled) return null

    judging = true
    onPhase({ kind: 'judging' })
    const heard = await decodeRecording(await recording.stop())
    const played = { ...heard, samples: heard.samples.subarray(Math.round(listenFrom * heard.sampleRate)) }
    return judgeCheck(downsample(played), check)
  }

  return {
    finish: () => endEarly(),
    cancel() {
      // Once listening is over the recorder has already been stopped; there is nothing left to abandon.
      if (judging || cancelled) return
      cancelled = true
      recording.cancel()
      endEarly()
    },
    outcome: run(),
  }
}

/** Four clicks at the tempo, the first one accented; resolves on what would be the fifth. */
async function countIn(bpm: number) {
  const context = await getAudioContext()
  const beat = 60 / bpm
  const first = context.currentTime + 0.1
  for (let click = 0; click < COUNT_IN_BEATS; click++) void playClick(click === 0, first + click * beat)
  await wait(0.1 + COUNT_IN_BEATS * beat)
}
