import { midiToName } from '@/shared/music/notes'
import { mean } from '../measure'
import { comfortZone } from '../range'
import { average, scoreAccuracy } from '../scoring'
import { describeCents, firstTip, NOT_HEARD, NOT_HEARD_TIP, scoreSequence, sequence, type SungNote } from './helpers'
import type { Exercise, Step, Take } from './types'

/** Up five notes of the major scale and back down, as semitones above the starting note. */
const PATTERN = [0, 2, 4, 5, 7, 5, 4, 2, 0]
const TOP_NOTE = 4
const NOTE_SECONDS = 0.6
/** A beat of empty display before the first note, so the singer sees it coming. */
const LEAD_IN = 1

export const scales: Exercise = {
  id: 'scales',
  title: 'Five-note scales',
  trains: 'Moving cleanly from note to note.',
  why:
    'Songs are notes in motion. The five-note scale, moved up a semitone each round, is the most widely used ' +
    'vocal exercise there is: it trains the voice to step accurately and gradually stretches it upward.',
  howTo: [
    'Listen to the scale, then sing it with the bars as they cross the line: up five notes and back down.',
    'Use "ah", or "do-re-mi-fa-so" if you like. Keep it light and connected, not punched.',
    'Each round starts one semitone higher. Stop if it starts to feel like reaching.',
  ],
  minutes: 2,
  needsRange: true,
  playsReference: true,

  plan(range, { short }) {
    const zone = comfortZone(range)
    const rounds = short ? 2 : 4
    return Array.from({ length: rounds }, (_, round): Step => {
      const notes = PATTERN.map((interval) => zone.low + round + interval)
      return {
        title: `Scale from ${midiToName(notes[0])}`,
        prompt: 'Sing each note as its bar reaches the line.',
        reference: notes,
        referenceSeconds: NOTE_SECONDS,
        targets: sequence(notes, NOTE_SECONDS, LEAD_IN),
        seconds: LEAD_IN + notes.length * NOTE_SECONDS + 0.5,
      }
    })
  },

  review(take) {
    const notes = scoreSequence(take)
    const heard = notes.filter((note) => note.accuracy !== null)
    if (heard.length < notes.length / 2) return NOT_HEARD
    const inTune = heard.filter((note) => note.accuracy!.meanAbsCents <= 30).length
    return { text: `${inTune} of ${notes.length} notes in tune.`, tone: inTune >= 7 ? 'good' : inTune >= 4 ? 'ok' : 'bad' }
  },

  evaluate(takes: Take[]) {
    const rounds = takes.map(scoreSequence)
    const all = rounds.flat()
    const heard = all.filter((note) => note.accuracy !== null)
    if (heard.length < all.length / 2) return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }

    const bias = (notes: SungNote[]) => mean(notes.flatMap((note) => (note.accuracy ? [note.accuracy.biasCents] : [])))
    const topBias = bias(rounds.map((notes) => notes[TOP_NOTE]))
    const upBias = bias(rounds.flatMap((notes) => notes.slice(1, TOP_NOTE)))
    const downBias = bias(rounds.flatMap((notes) => notes.slice(TOP_NOTE + 1)))
    const score = average(all.map((note) => scoreAccuracy(note.accuracy)))

    return {
      score,
      aspects: { agility: score },
      metrics: [
        { label: 'Notes in tune', value: `${heard.filter((n) => n.accuracy!.meanAbsCents <= 30).length} of ${all.length}` },
        { label: 'Top note', value: describeCents(topBias) },
        { label: 'On the way up', value: describeCents(upBias) },
        { label: 'On the way down', value: describeCents(downBias) },
      ],
      tip: firstTip(
        [
          [
            topBias <= -25,
            `The top note lands about ${Math.round(-topBias)} cents flat. Think of it before you start, and imagine ` +
              'arriving on it from above rather than climbing up to it. Keep the breath moving through the top.',
          ],
          [
            downBias <= -25 && downBias < upBias - 10,
            'You go flat on the way down — very common, because descending feels like relaxing. Keep the same ' +
              'energy coming down as going up and think of each downward step as small.',
          ],
          [
            upBias >= 25,
            'You overshoot on the way up. Ease off the volume as you rise instead of pushing harder.',
          ],
          [
            heard.length < all.length * 0.85,
            'Some notes were too short or quiet to hear. Sing every note for its full length and join them ' +
              'together smoothly, like one long sound that changes pitch.',
          ],
        ],
        'Clean, accurate steps. Try it on different vowels ("ee", "oh", "oo") — each one tunes a little differently.',
      ),
    }
  },
}
