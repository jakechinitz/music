import { measureRhythm } from '@/shared/analysis/rhythm'
import { collapse, followed, heardChords } from './hearing'
import { timingAdvice, timingResults } from './timing'
import { outcome, unheard, type CheckKind, type SkillCheck } from './types'

type Progression = Extract<SkillCheck, { kind: 'progression' }>

/** Out of time, each chord gets this long to be found and played. */
const FREE_SECONDS_EACH = 3
/** Share of the chords that must turn up in the right order. */
const ENOUGH_IN_ORDER = 0.85
/** Wrong chords tolerated, as a share of the progression. */
const STRAY_ALLOWED = 0.25

const beatsEach = (check: Progression) => check.beatsEach ?? 4
const sequence = (check: Progression) => Array.from({ length: check.rounds ?? 1 }, () => check.chords).flat()

export const progression: CheckKind<'progression'> = {
  kind: 'progression',
  brief(check) {
    const rounds = check.rounds ?? 1
    const chart = check.chords.join(' – ')
    const times = rounds === 1 ? 'once through' : `${rounds} times round`
    if (!check.bpm) {
      return {
        title: `From memory: ${chart}`,
        how: `Play ${chart}, ${times}, one or two strums on each chord. No tempo: just find each chord without stopping to think.`,
        target: `every chord, in order, within about ${FREE_SECONDS_EACH} seconds each`,
        seconds: sequence(check).length * FREE_SECONDS_EACH + 3,
      }
    }
    return {
      title: `In time: ${chart} at ${check.bpm} bpm`,
      how: `Play ${chart}, ${times}, ${beatsEach(check)} beats on each chord. You get four clicks at ${check.bpm} bpm, then keep that tempo on your own. Keep the rhythm going through every change.`,
      target: 'every change on time, with no stalls',
      seconds: Math.ceil((sequence(check).length * beatsEach(check) * 60) / check.bpm) + 3,
      countInBpm: check.bpm,
    }
  },
  judge(signal, check) {
    const expected = collapse(sequence(check))
    const heard = heardChords(signal, check.chords).map((chord) => chord.what)
    if (heard.length === 0) return unheard('chords')

    const { matched, extra } = followed(expected, heard)
    const results = [
      {
        label: 'Chords in order',
        value: `${matched} of ${expected.length}`,
        target: `at least ${Math.ceil(expected.length * ENOUGH_IN_ORDER)}`,
        ok: matched >= expected.length * ENOUGH_IN_ORDER && extra <= Math.max(1, expected.length * STRAY_ALLOWED),
      },
    ]
    const rhythm = check.bpm ? measureRhythm(signal) : null
    if (check.bpm && !rhythm) return unheard('of a steady rhythm')
    if (check.bpm && rhythm) results.push(...timingResults(rhythm, check.bpm))

    const chordsMissed = !results[0].ok
    return outcome(
      results,
      check.bpm ? 'Every change landed in time. That progression is yours.' : 'Every chord came when you called for it.',
      chordsMissed
        ? 'Some chords did not come through, or came in a different order. Play it once slowly, saying each chord name as you land on it, then try again.'
        : timingAdvice(results.slice(1)),
    )
  },
}
