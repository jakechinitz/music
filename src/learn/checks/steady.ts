import { measureRhythm } from '@/shared/analysis/rhythm'
import { timingAdvice, timingResults } from './timing'
import { outcome, unheard, type CheckKind } from './types'

export const steady: CheckKind<'steady'> = {
  kind: 'steady',
  brief: (check) => ({
    title: `Steady at ${check.bpm} bpm`,
    how: `${check.play} You get four clicks at ${check.bpm} bpm, then the click stops and you keep that tempo on your own for ${check.seconds} seconds.`,
    target: `even, at ${check.bpm} bpm, with no stalls`,
    seconds: check.seconds,
    countInBpm: check.bpm,
  }),
  judge(signal, check) {
    const rhythm = measureRhythm(signal)
    if (!rhythm) return unheard('clear strums or notes')
    // A long test forgives one late beat; a short one does not.
    const results = timingResults(rhythm, check.bpm, check.seconds >= 45 ? 1 : 0)
    return outcome(results, 'Steady, at the tempo, without a click to lean on. That is real timing.', timingAdvice(results))
  },
}
