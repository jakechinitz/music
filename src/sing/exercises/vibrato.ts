import { midiToName } from '@/shared/music/notes'
import { measureVibrato, type Vibrato } from '../measure'
import { comfortZone } from '../range'
import { scoreVibrato } from '../scoring'
import { firstTip, NOT_HEARD, NOT_HEARD_TIP } from './helpers'
import type { Exercise } from './types'

const HOLD_SECONDS = 7

export const vibrato: Exercise = {
  id: 'vibrato',
  title: 'Vibrato check',
  trains: 'Shows whether a held note has an even, natural vibrato.',
  why:
    'Vibrato — a gentle, regular rise and fall of pitch — tends to appear by itself when a note is well ' +
    'supported and the throat is free. It cannot be forced, but seeing its speed and width helps you notice when ' +
    'it turns up and whether it is even.',
  howTo: [
    'Warm up first. Vibrato rarely shows on a cold or tense voice.',
    'Hold a relaxed, fairly full "ah" in the middle of your range.',
    'Do not shake the note on purpose. Let it ring and watch what the line does.',
  ],
  minutes: 1,
  needsRange: true,
  playsReference: true,

  plan(range, { short }) {
    const zone = comfortZone(range)
    const middle = Math.round((zone.low + zone.high) / 2)
    const notes = short ? [middle] : [middle, middle + 2]
    return notes.map((midi) => ({
      title: `Hold ${midiToName(midi)}`,
      prompt: 'Hold a relaxed, full "ah" and let the note ring.',
      reference: [midi],
      referenceSeconds: 1.2,
      targets: [{ midi, start: 0, seconds: HOLD_SECONDS }],
      seconds: HOLD_SECONDS,
    }))
  },

  review(take) {
    const result = measureVibrato(take.samples)
    if (!result) return NOT_HEARD
    if (!result.present) return { text: 'A straight tone — no regular vibrato this time.', tone: 'ok' }
    return { text: `Vibrato at ${result.rateHz.toFixed(1)} per second, ±${Math.round(result.extentCents)} cents.`, tone: 'good' }
  },

  evaluate(takes) {
    const measured = takes.map((take) => measureVibrato(take.samples)).filter((v) => v !== null)
    if (measured.length === 0) return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }

    const best = measured.reduce((a, b) => (scoreVibrato(b) > scoreVibrato(a) ? b : a))
    const score = scoreVibrato(best)

    return {
      score,
      aspects: { vibrato: score },
      metrics: best.present
        ? [
            { label: 'Speed', value: `${best.rateHz.toFixed(1)} per second` },
            { label: 'Width', value: `±${Math.round(best.extentCents)} cents` },
            { label: 'Evenness', value: `${Math.round(best.regularity * 100)}%` },
          ]
        : [{ label: 'Vibrato', value: 'not detected' }],
      tip: vibratoTip(best),
    }
  },
}

function vibratoTip(vibrato: Vibrato): string {
  return firstTip(
    [
      [
        !vibrato.present,
        'No regular vibrato showed up, which is completely normal — a straight tone is a valid sound and vibrato ' +
          'arrives with time. It grows out of steady breath and a loose jaw and throat, so keep working on long ' +
          'tones and warm-ups rather than trying to shake the note.',
      ],
      [
        vibrato.rateHz < 4.5,
        `Your vibrato is slow (${vibrato.rateHz.toFixed(1)} per second; 5–6.5 is typical). A slow, wide swing ` +
          'usually means the breath is not keeping the note buoyant: use a little more airflow and sing slightly softer.',
      ],
      [
        vibrato.rateHz > 7,
        `Your vibrato is fast (${vibrato.rateHz.toFixed(1)} per second; 5–6.5 is typical). A quick flutter tends ` +
          'to come from tension: relax the jaw and tongue and let the breath, not the throat, carry the note.',
      ],
      [
        vibrato.extentCents > 80,
        'Your vibrato swings wide enough to blur the note. Sing a little softer and keep the centre of the pitch in mind.',
      ],
      [vibrato.regularity < 0.65, 'There is vibrato, but it comes and goes. Steadier breath on long tones will even it out.'],
    ],
    'An even, natural vibrato. Try holding the first half of a note straight and letting the vibrato bloom in the second half.',
  )
}
