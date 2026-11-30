import { midiToName } from '@/shared/music/notes'
import { measureRange } from '../measure'
import { closestVoiceType, formatRange, formatSpan, FULL_VIEW } from '../range'
import { scoreRange } from '../scoring'
import { NOT_HEARD, NOT_HEARD_TIP } from './helpers'
import type { Exercise, Take } from './types'

/** A note must be held this long to count, so squeaks and growls are left out. */
const HOLD_SECONDS = 0.35

export const rangeFinder: Exercise = {
  id: 'range-finder',
  title: 'Range finder',
  trains: 'Finds your lowest and highest comfortable notes.',
  why:
    'Every other exercise places its notes inside your range, so they suit your voice rather than someone else\'s. ' +
    'Re-measure every few weeks: range grows slowly with regular, gentle practice.',
  howTo: [
    'Hum or sing a few easy notes first — do not do this on a cold voice.',
    'Slide slowly on "ah". At each end, hold the last note that still feels easy for about two seconds.',
    'Comfortable is the point. Stop before it turns into a croak at the bottom or a strain at the top.',
  ],
  minutes: 1,
  needsRange: false,
  playsReference: false,

  plan: () => [
    {
      title: 'Find your lowest note',
      prompt: 'Start on an easy "ah" and slide slowly down. Hold the lowest note that still sounds like singing.',
      reference: [],
      referenceSeconds: 0,
      targets: [],
      seconds: 10,
      view: FULL_VIEW,
    },
    {
      title: 'Find your highest note',
      prompt: 'Start on an easy "ah" and slide slowly up. Hold the highest note that feels easy — light is fine, no pushing.',
      reference: [],
      referenceSeconds: 0,
      targets: [],
      seconds: 10,
      view: FULL_VIEW,
    },
  ],

  review(take) {
    const range = measureRange(take.samples, HOLD_SECONDS)
    if (!range) return NOT_HEARD
    return { text: `Heard ${midiToName(range.low)} up to ${midiToName(range.high)}.`, tone: 'good' }
  },

  evaluate(takes: Take[]) {
    const range = measureRange(takes.flatMap((take) => take.samples), HOLD_SECONDS)
    if (!range || range.high - range.low < 5) {
      return { score: null, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }
    }
    const score = scoreRange(range)
    return {
      score,
      aspects: { range: score },
      range,
      metrics: [
        { label: 'Range', value: formatRange(range) },
        { label: 'Span', value: formatSpan(range) },
        { label: 'Closest voice type', value: closestVoiceType(range) },
      ],
      tip:
        'Exercises will now sit in the comfortable middle of this range. To extend it, slide and sing scales a ' +
        'note or two beyond comfortable — lightly, never forcing. A few minutes most days beats one long session.',
    }
  },
}
