import { midiToName } from '@/shared/music/notes'
import { measureRange, segments, duration } from '../measure'
import { formatRange, FULL_VIEW } from '../range'
import { NOT_HEARD, NOT_HEARD_TIP } from './helpers'
import type { Exercise } from './types'

export const freeSing: Exercise = {
  id: 'free-sing',
  title: 'Free sing',
  trains: 'See your pitch live while you sing anything you like.',
  why:
    'Sing a song, a phrase you are working on, or just explore. Watching the line while you sing shows where ' +
    'you drift, slide or wobble, without any targets or score.',
  howTo: [
    'Press start and sing. The line shows the note you are on.',
    'Flat stretches of line are held notes; the closer to a grid line, the more in tune.',
    'Press "Finish" when you are done.',
  ],
  minutes: 3,
  needsRange: false,
  playsReference: false,

  plan: (range) => [
    {
      title: 'Free sing',
      prompt: 'Sing anything. Press "Finish" when you are done.',
      reference: [],
      referenceSeconds: 0,
      targets: [],
      seconds: 180,
      view: range.high - range.low >= 12 ? { low: range.low - 3, high: range.high + 3 } : FULL_VIEW,
    },
  ],

  review(take) {
    const range = measureRange(take.samples)
    return range ? { text: `You sang between ${midiToName(range.low)} and ${midiToName(range.high)}.`, tone: 'good' } : NOT_HEARD
  },

  evaluate(takes) {
    const samples = takes.flatMap((take) => take.samples)
    const range = measureRange(samples)
    if (!range) return { score: null, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }
    const sungSeconds = segments(samples).reduce((sum, segment) => sum + duration(segment), 0)
    return {
      score: null,
      aspects: {},
      metrics: [
        { label: 'Notes used', value: formatRange(range) },
        { label: 'Time singing', value: `${Math.round(sungSeconds)} s` },
      ],
      tip: 'Free singing is not scored. If one phrase kept drifting, slow it down and sing it against the pitch-matching exercise.',
    }
  },
}
