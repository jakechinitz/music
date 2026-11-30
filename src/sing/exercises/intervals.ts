import { midiToName } from '@/shared/music/notes'
import { mean } from '../measure'
import { comfortZone } from '../range'
import { average, scoreAccuracy } from '../scoring'
import { describeCents, firstTip, NOT_HEARD, NOT_HEARD_TIP, scoreSequence, sequence } from './helpers'
import type { Exercise, Step } from './types'

const LEAPS = [
  { name: 'third', semitones: 4 },
  { name: 'fifth', semitones: 7 },
  { name: 'octave', semitones: 12 },
]
const NOTE_SECONDS = 0.9
const LEAD_IN = 1

export const intervals: Exercise = {
  id: 'intervals',
  title: 'Interval leaps',
  trains: 'Jumping between notes and landing in tune.',
  why:
    'Melodies leap as well as step. Practising the common leaps — a third, a fifth, an octave — teaches your ' +
    'ear and voice how far each one is, so jumps in real songs land where you mean them to.',
  howTo: [
    'Listen to the three notes: low, high, low.',
    'Sing them with the bars. Hear the high note in your head before you jump.',
    'Land on the note directly instead of sliding up to it.',
  ],
  minutes: 2,
  needsRange: true,
  playsReference: true,

  plan(range, { short }) {
    const zone = comfortZone(range)
    // An octave needs more room than the comfort zone, so it borrows from the full range.
    const leaps = LEAPS.filter((leap) => zone.low + leap.semitones <= range.high - 2).slice(0, short ? 2 : 3)
    const starts = short ? [zone.low] : [zone.low, zone.low + 2]
    return starts.flatMap((start) =>
      leaps.map((leap): Step => {
        const notes = [start, start + leap.semitones, start]
        return {
          title: `A ${leap.name} up from ${midiToName(start)}`,
          prompt: 'Sing low, high, low with the bars.',
          reference: notes,
          referenceSeconds: NOTE_SECONDS,
          targets: sequence(notes, NOTE_SECONDS, LEAD_IN),
          seconds: LEAD_IN + notes.length * NOTE_SECONDS + 0.5,
        }
      }),
    )
  },

  review(take) {
    const [, top] = scoreSequence(take)
    if (!top.accuracy) return NOT_HEARD
    const text = `High note ${describeCents(top.accuracy.biasCents)}.`
    return { text, tone: top.accuracy.meanAbsCents <= 25 ? 'good' : top.accuracy.meanAbsCents <= 50 ? 'ok' : 'bad' }
  },

  evaluate(takes) {
    const rounds = takes.map((take) => ({ take, notes: scoreSequence(take) }))
    const all = rounds.flatMap((round) => round.notes)
    const tops = rounds.flatMap(({ take, notes }) => {
      const [low, top] = notes
      return top.accuracy ? [{ size: take.step.targets[1].midi - low.target.midi, bias: top.accuracy.biasCents }] : []
    })
    if (tops.length === 0) return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }

    const biasOf = (semitones: number) => {
      const matching = tops.filter((top) => top.size === semitones)
      return matching.length === 0 ? null : mean(matching.map((top) => top.bias))
    }
    const measured = LEAPS.flatMap((leap) => {
      const bias = biasOf(leap.semitones)
      return bias === null ? [] : [{ ...leap, bias }]
    })
    const worst = measured.reduce((a, b) => (Math.abs(b.bias) > Math.abs(a.bias) ? b : a))
    const score = average(all.map((note) => scoreAccuracy(note.accuracy)))

    return {
      score,
      aspects: { agility: score },
      metrics: measured.map((leap) => ({ label: `Top of the ${leap.name}`, value: describeCents(leap.bias) })),
      tip: firstTip(
        [
          [
            worst.bias <= -25,
            `Your ${worst.name} falls about ${Math.round(-worst.bias)} cents short. Leaps upward usually do: aim a ` +
              'little over the top, as if landing on the note from above, and give the jump a small extra push of breath.',
          ],
          [
            worst.bias >= 25,
            `You overshoot the ${worst.name} by about ${Math.round(worst.bias)} cents. Sing the leap more gently — ` +
              'a bigger interval does not need a bigger effort.',
          ],
        ],
        'Your leaps land in tune. To go further, sing the three notes without listening to them first.',
      ),
    }
  },
}
