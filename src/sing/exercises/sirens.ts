import { mean, measureGlide } from '../measure'
import { comfortZone, formatSpan } from '../range'
import { average, scoreGlide } from '../scoring'
import { firstTip, NOT_HEARD, NOT_HEARD_TIP } from './helpers'
import type { Exercise } from './types'

export const sirens: Exercise = {
  id: 'sirens',
  title: 'Warm-up sirens',
  trains: 'Warms the voice up gently and smooths the join between low and high.',
  why:
    'Sliding through your range with the mouth partly closed — a lip trill, a hum, or singing through a drinking ' +
    'straw — is the standard way singers and voice therapists warm up. The back-pressure lets the vocal folds ' +
    'vibrate with less effort, so it is the safest thing to do first.',
  howTo: [
    'Pick one: a lip trill ("brrr" like a motorboat), a hum on "ng" as in "sing", or humming through a straw.',
    'Slide like a siren from the bottom of your comfortable range to the top and back down.',
    'Keep it quiet and easy. If the sound cuts out or flips, go slower and softer through that spot.',
  ],
  minutes: 1,
  needsRange: true,
  playsReference: true,

  plan(range, { short }) {
    const zone = comfortZone(range)
    return Array.from({ length: short ? 2 : 4 }, (_, index) => ({
      title: `Siren ${index + 1}`,
      prompt: 'Lip trill, hum or straw: slide smoothly from the low note up to the high note and back down.',
      reference: [zone.low, zone.high],
      referenceSeconds: 0.7,
      targets: [],
      seconds: 9,
      view: { low: range.low - 2, high: range.high + 2 },
    }))
  },

  review(take) {
    const glide = measureGlide(take.samples)
    if (!glide) return NOT_HEARD
    const span = formatSpan({ low: Math.round(glide.low), high: Math.round(glide.high) })
    const text = glide.breaks === 0 ? `Smooth slide across ${span}.` : `Covered ${span} with ${glide.breaks} break(s).`
    return { text, tone: glide.breaks <= 1 ? 'good' : 'ok' }
  },

  evaluate(takes, range) {
    const zone = comfortZone(range)
    const glides = takes.map((take) => measureGlide(take.samples))
    const heard = glides.filter((glide) => glide !== null)
    if (heard.length === 0) return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }

    const span = mean(heard.map((glide) => glide.high - glide.low))
    const breaks = mean(heard.map((glide) => glide.breaks))

    return {
      score: average(glides.map((glide) => scoreGlide(glide, zone))),
      // A warm-up: scored for feedback, but lip trills are too noisy to feed the profile.
      aspects: {},
      metrics: [
        { label: 'Average slide', value: formatSpan({ low: 0, high: Math.round(span) }) },
        { label: 'Breaks per slide', value: breaks.toFixed(1) },
      ],
      tip: firstTip(
        [
          [
            breaks >= 2,
            'The sound jumped or cut out several times, most likely where your voice shifts between its low and ' +
              'high registers. Slide more slowly and more quietly through that spot; over days it evens out. ' +
              '(Lip trills can also confuse the microphone — a hum on "ng" is cleaner.)',
          ],
          [
            span < (zone.high - zone.low) * 0.7,
            'You stayed in a narrow part of your range. Let each siren travel a little further at both ends — ' +
              'lightly, without pushing for the extremes.',
          ],
        ],
        'Smooth and even. Your voice is warm: move on while it feels easy.',
      ),
    }
  },
}
