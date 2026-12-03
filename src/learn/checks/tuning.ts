import { measureTuning } from '@/shared/analysis/tuning'
import { outcome, unheard, type CheckKind } from './types'

const IN_TUNE_CENTS = 8
/** Below this the strings disagree with each other too much to give one reading. */
const AGREEMENT = 0.5

export const tuning: CheckKind<'tuning'> = {
  kind: 'tuning',
  brief: () => ({
    title: 'In tune',
    how: 'Tune up first. Then pick each open string slowly, thickest to thinnest and back, letting every note ring for about a second.',
    target: `every string within ${IN_TUNE_CENTS} cents`,
    seconds: 15,
  }),
  judge(signal) {
    const measured = measureTuning(signal)
    if (!measured) return unheard('clear notes')
    const { offsetCents, agreement } = measured
    return outcome(
      [
        {
          label: 'Overall pitch',
          value: offsetCents === 0 ? 'dead on' : `${Math.abs(offsetCents)} cents ${offsetCents < 0 ? 'flat' : 'sharp'}`,
          target: `within ${IN_TUNE_CENTS} cents`,
          ok: Math.abs(offsetCents) <= IN_TUNE_CENTS,
        },
        {
          label: 'Strings agree with each other',
          value: agreement >= AGREEMENT ? 'yes' : 'not quite',
          target: 'yes',
          ok: agreement >= AGREEMENT,
        },
      ],
      'In tune. Do this before every practice and it becomes a thirty-second habit.',
      'Not in tune yet. Go round every string with the tuner again, coming up to each note from below, then check the first strings once more.',
    )
  },
}
