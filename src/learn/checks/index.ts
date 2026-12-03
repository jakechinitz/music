import type { Signal } from '@/shared/analysis/signal'
import { changes } from './changes'
import { notes } from './notes'
import { progression } from './progression'
import { steady } from './steady'
import { tuning } from './tuning'
import type { CheckBrief, CheckKind, CheckOutcome, SkillCheck } from './types'

export * from './types'

/** Every kind of measured test. Add a kind by adding a file and listing it here. */
const kinds = [tuning, steady, changes, progression, notes] as CheckKind[]

function kindOf(check: SkillCheck): CheckKind {
  return kinds.find((kind) => kind.kind === check.kind)!
}

/** What the player is asked to do for a test. */
export function briefFor(check: SkillCheck): CheckBrief {
  return kindOf(check).brief(check)
}

/** Judges a recording of a test, already reduced to the analysis sample rate. */
export function judgeCheck(signal: Signal, check: SkillCheck): CheckOutcome {
  return kindOf(check).judge(signal, check)
}
