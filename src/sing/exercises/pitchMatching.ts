import { midiToName } from '@/shared/music/notes'
import { mean, measureAccuracy, measureOnset } from '../measure'
import { comfortZone } from '../range'
import { average, scoreAccuracy } from '../scoring'
import type { VoiceRange } from '../types'
import { afterOnset, describeCents, firstTip, NOT_HEARD_TIP, reviewAccuracy, seededRandom } from './helpers'
import type { Exercise, Take } from './types'

const SING_SECONDS = 3.5

export const pitchMatching: Exercise = {
  id: 'pitch-matching',
  title: 'Pitch matching',
  trains: 'Hearing a note and landing on it.',
  why:
    'Singing in tune is mostly a listening skill: hear the note, imagine it, then sing it. Matching single notes ' +
    'with a display that shows whether you are high or low is the fastest way to build that link.',
  howTo: [
    'Listen to the whole note before you make a sound.',
    'Hear it in your head, then sing it on "ah" and hold it.',
    'Watch the line: above the bar means sharp, below means flat. Adjust slowly until it sits on the bar.',
  ],
  minutes: 2,
  needsRange: true,
  playsReference: true,

  plan(range, { short, seed }) {
    return pickNotes(comfortZone(range), short ? 3 : 5, seed).map((midi) => ({
      title: `Match ${midiToName(midi)}`,
      prompt: 'Sing "ah" on the note you just heard and hold it.',
      reference: [midi],
      referenceSeconds: 1.2,
      targets: [{ midi, start: 0, seconds: SING_SECONDS }],
      seconds: SING_SECONDS,
    }))
  },

  review: (take) => reviewAccuracy(accuracyOf(take)),

  evaluate(takes) {
    const accuracies = takes.map(accuracyOf)
    const heard = accuracies.filter((accuracy) => accuracy !== null)
    if (heard.length === 0) return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }

    const onsets = takes.map((take) => measureOnset(take.samples, take.step.targets[0].midi)).filter((o) => o !== null)
    const bias = mean(heard.map((accuracy) => accuracy.biasCents))
    const settled = onsets.flatMap((onset) => (onset.settleSeconds === null ? [] : [onset.settleSeconds]))
    // Notes that never settled count as taking the whole window.
    const settle = mean(onsets.map((onset) => onset.settleSeconds ?? SING_SECONDS))
    const scoop = mean(onsets.map((onset) => onset.initialCents))
    const score = average(accuracies.map(scoreAccuracy))

    return {
      score,
      aspects: { accuracy: score },
      metrics: [
        { label: 'Average distance', value: `${Math.round(mean(heard.map((a) => a.meanAbsCents)))} cents` },
        { label: 'Time in tune', value: `${Math.round(mean(heard.map((a) => a.inTunePercent)))}%` },
        { label: 'Tendency', value: describeCents(bias) },
        { label: 'Time to settle', value: settled.length > 0 ? `${mean(settled).toFixed(1)} s` : 'did not settle' },
      ],
      tip: firstTip(
        [
          [
            heard.some((accuracy) => accuracy.octaveOff),
            'You sang the right note in a different octave. That is a good ear! Next time, slide slowly up or down ' +
              'until your voice locks onto the exact note played.',
          ],
          [
            bias <= -20,
            `You tend to sit about ${Math.round(-bias)} cents flat. Flat singing usually means too little breath ` +
              'energy: take a fuller breath, aim slightly above the note, and keep the air moving to the end.',
          ],
          [
            bias >= 20,
            `You tend to sit about ${Math.round(bias)} cents sharp. That usually comes from pushing: sing a little ` +
              'softer, relax the jaw and let the note sit rather than reaching for it.',
          ],
          [
            scoop <= -40 && settle > 0.4,
            'You slide up into each note from below. Hear the note clearly in your head first, then start right on ' +
              'it — a soft "ha" onset helps.',
          ],
          [
            settle > 1,
            'You find the note, but it takes a while. Hum the note quietly before singing it out, and repeat this ' +
              'exercise daily: the search gets shorter quickly.',
          ],
        ],
        'Solid matching. Keep it sharp by doing this at different volumes, and move on to scales and intervals.',
      ),
    }
  },
}

function accuracyOf(take: Take) {
  return measureAccuracy(afterOnset(take.samples), take.step.targets[0].midi)
}

/** Notes spread across the zone in a shuffled order, without immediate repeats. */
function pickNotes(zone: VoiceRange, count: number, seed: number): number[] {
  const random = seededRandom(seed)
  const pool = Array.from({ length: zone.high - zone.low + 1 }, (_, index) => zone.low + index)
  const picked: number[] = []
  while (picked.length < count) {
    const note = pool[Math.floor(random() * pool.length)]
    const previous = picked[picked.length - 1]
    if (previous === undefined || Math.abs(note - previous) >= 2) picked.push(note)
  }
  return picked
}
