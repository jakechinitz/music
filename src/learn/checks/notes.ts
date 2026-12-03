import { collapse, followed, heardNotes, parseNotes } from './hearing'
import { timingAdvice, timingOfStarts, timingResults } from './timing'
import { outcome, unheard, type CheckKind } from './types'

/** Out of time, each note gets this long. */
const FREE_SECONDS_EACH = 1.5
const ENOUGH_IN_ORDER = 0.9
const STRAY_ALLOWED = 0.2

export const notes: CheckKind<'notes'> = {
  kind: 'notes',
  brief(check) {
    const count = parseNotes(check.notes).length
    if (!check.bpm) {
      return {
        title: check.name,
        how: `Play ${check.name}, one note at a time, at an easy speed: ${check.notes}.`,
        target: 'the right notes in the right order',
        seconds: Math.ceil(count * FREE_SECONDS_EACH) + 3,
      }
    }
    return {
      title: `${check.name} at ${check.bpm} bpm`,
      how: `Play ${check.name}, one note per beat: ${check.notes}. You get four clicks at ${check.bpm} bpm, then keep that tempo on your own.`,
      target: 'the right notes, evenly, in time',
      seconds: Math.ceil((count * 60) / check.bpm) + 3,
      countInBpm: check.bpm,
    }
  },
  judge(signal, check) {
    const expected = collapse(parseNotes(check.notes))
    const played = heardNotes(signal)
    const heard = collapse(played.map((note) => note.what))
    if (heard.length < 3) return unheard('clear single notes')

    const { matched, extra } = followed(expected, heard)
    const results = [
      {
        label: 'Notes in order',
        value: `${matched} of ${expected.length}`,
        target: `at least ${Math.ceil(expected.length * ENOUGH_IN_ORDER)}`,
        ok: matched >= expected.length * ENOUGH_IN_ORDER && extra <= Math.max(1, expected.length * STRAY_ALLOWED),
      },
    ]
    // One note per beat, so when each note started is the rhythm.
    const timing = check.bpm ? timingOfStarts(played.map((note) => note.start)) : null
    if (check.bpm && timing) results.push(...timingResults(timing, check.bpm))

    return outcome(
      results,
      'Right notes, right order. Your fingers know the way.',
      results[0].ok
        ? timingAdvice(results.slice(1))
        : 'Some notes were missing or out of order. Play it once very slowly, naming each note, then try again.',
    )
  },
}
