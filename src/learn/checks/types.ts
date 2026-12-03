import type { Signal } from '@/shared/analysis/signal'

/**
 * A measured test: something to play into the microphone that shows a skill
 * is really there. A skill can have several; passing them all is what
 * "mastered" means for that skill, rather than a feeling that it went well.
 */
export type SkillCheck = (
  | { kind: 'tuning' }
  /** Keep an even pulse at a tempo, after a count-in, with no click to lean on. */
  | { kind: 'steady'; bpm: number; seconds: number; play: string }
  /** One-minute changes: how many times two chords can be swapped in a minute. */
  | { kind: 'changes'; chords: [string, string]; perMinute: number }
  /** Play chords in order — in time when `bpm` is given, otherwise at any speed. */
  | { kind: 'progression'; chords: string[]; bpm?: number; beatsEach?: number; rounds?: number }
  /** Play single notes in order (a scale, an arpeggio, a tune), written as "C D E F G". */
  | { kind: 'notes'; name: string; notes: string; bpm?: number }
) & {
  /** What the microphone cannot tell, and so is left to the player's honesty. */
  honesty?: string
}

/** What the player is asked to do. */
export interface CheckBrief {
  title: string
  /** Exact instructions. */
  how: string
  /** The bar to clear, in a few words: "30 changes in a minute". */
  target: string
  /** How long the microphone listens. */
  seconds: number
  /** Tempo of the four clicks before listening starts; none when the test is not in time. */
  countInBpm?: number
}

export interface CheckOutcome {
  passed: boolean
  /** One line per thing judged. */
  results: { label: string; value: string; target: string; ok: boolean }[]
  /** What the result means and what to do next. */
  advice: string
}

/** One kind of measured test. Add a kind by adding a file and listing it in `index.ts`. */
export interface CheckKind<Kind extends SkillCheck['kind'] = SkillCheck['kind']> {
  kind: Kind
  brief(check: Extract<SkillCheck, { kind: Kind }>): CheckBrief
  judge(signal: Signal, check: Extract<SkillCheck, { kind: Kind }>): CheckOutcome
}

/** The outcome when too little was heard to judge anything. */
export function unheard(what: string): CheckOutcome {
  return {
    passed: false,
    results: [],
    advice: `I could not hear enough ${what} to judge. Move closer to the microphone, play a little louder, and try again in a quiet room.`,
  }
}

/** Builds an outcome from its lines: passed when every line is ok. */
export function outcome(results: CheckOutcome['results'], onPass: string, onMiss: string): CheckOutcome {
  const passed = results.every((result) => result.ok)
  return { passed, results, advice: passed ? onPass : onMiss }
}
