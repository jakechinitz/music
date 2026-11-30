import { midiToName } from '@/shared/music/notes'
import { mean, measureLoudness, measureStability, measureSustain } from '../measure'
import { comfortZone } from '../range'
import { average, scoreStability, scoreSustain } from '../scoring'
import { firstTip, NOT_HEARD, NOT_HEARD_TIP } from './helpers'
import type { Exercise } from './types'

const MAX_SECONDS = 25

export const longTones: Exercise = {
  id: 'long-tones',
  title: 'Long tones',
  trains: 'Breath support and a steady, even note.',
  why:
    'Holding one note steadily is the foundation of singing technique. How long and how evenly you can hold it ' +
    'is the clearest thing a microphone can hear about how well you manage your breath.',
  howTo: [
    'Stand or sit tall. Breathe in low and quietly: the belly and lower ribs widen, the shoulders stay still.',
    'Sing "ah" at a medium volume and keep it as even as you can — same pitch, same loudness.',
    'Stop while it is still comfortable. Do not squeeze out the last of your air.',
  ],
  minutes: 2,
  needsRange: true,
  playsReference: true,

  plan(range, { short }) {
    const zone = comfortZone(range)
    const middle = Math.round((zone.low + zone.high) / 2)
    const notes = short ? [middle, zone.high - 1] : [zone.low + 1, middle, zone.high - 1]
    return notes.map((midi) => ({
      title: `Hold ${midiToName(midi)}`,
      prompt: 'Take a low, quiet breath, then hold a steady "ah" for as long as it stays comfortable.',
      reference: [midi],
      referenceSeconds: 1.2,
      targets: [{ midi, start: 0, seconds: MAX_SECONDS }],
      seconds: MAX_SECONDS,
      endsOnSilence: true,
    }))
  },

  review(take) {
    const sustain = measureSustain(take.samples)
    const stability = measureStability(take.samples)
    if (!sustain || !stability) return NOT_HEARD
    const steadiness = stability.deviationCents <= 12 ? 'very steady' : stability.deviationCents <= 25 ? 'fairly steady' : 'wavering'
    return { text: `Held for ${sustain.seconds.toFixed(1)} s, ${steadiness}.`, tone: stability.deviationCents <= 25 ? 'good' : 'ok' }
  },

  evaluate(takes) {
    const sustains = takes.map((take) => measureSustain(take.samples)).filter((s) => s !== null)
    const stabilities = takes.map((take) => measureStability(take.samples)).filter((s) => s !== null)
    const loudness = takes.map((take) => measureLoudness(take.samples)).filter((l) => l !== null)
    if (sustains.length === 0 || stabilities.length === 0) {
      return { score: 0, aspects: {}, metrics: [], tip: NOT_HEARD_TIP }
    }

    const longest = Math.max(...sustains.map((sustain) => sustain.seconds))
    const deviation = mean(stabilities.map((stability) => stability.deviationCents))
    const drift = mean(stabilities.map((stability) => stability.driftCents))
    const loudnessDeviation = mean(loudness.map((l) => l.deviationDb))
    const sustainScore = scoreSustain(longest)
    const stabilityScore = average(stabilities.map(scoreStability))

    return {
      score: average([sustainScore, stabilityScore]),
      aspects: { sustain: sustainScore, stability: stabilityScore },
      metrics: [
        { label: 'Longest hold', value: `${longest.toFixed(1)} s` },
        { label: 'Pitch waver', value: `±${Math.round(deviation)} cents` },
        { label: 'Drift start to end', value: `${drift > 0 ? '+' : ''}${Math.round(drift)} cents` },
        { label: 'Volume waver', value: `±${loudnessDeviation.toFixed(1)} dB` },
      ],
      tip: firstTip(
        [
          [
            drift <= -20,
            `Your notes sag about ${Math.round(-drift)} cents flat towards the end — the classic sign of support ` +
              'fading as the air runs low. Keep the ribs wide as you sing, as if still breathing in, and end the ' +
              'note before you are empty.',
          ],
          [
            longest < 8,
            'Your holds are short. Practise the breath on its own: breathe in low for 4 counts, then hiss out on ' +
              '"sss" as slowly and evenly as you can, aiming for 15–20 seconds. Then bring that same slow release to the note.',
          ],
          [
            deviation > 25,
            'The pitch wavers. Sing a touch quieter, picture the note as a straight line drawn across the room, ' +
              'and keep the air flowing at one constant speed.',
          ],
          [
            longest < 12 && deviation <= 25,
            `Nicely steady. Now build length: ${longest.toFixed(0)} seconds is a fair start, and 15–20 on one easy ` +
              'breath is a good goal. Use less air, not more — sing a little quieter and let the breath out slowly.',
          ],
          [
            loudnessDeviation > 3,
            'The pitch holds but the volume swells and fades. Keep your eyes on one spot and feed the note with a ' +
              'perfectly even stream of air.',
          ],
        ],
        'Steady and well supported. For more of a challenge, hold the note while growing gradually louder and then ' +
          'softer again without the pitch moving.',
      ),
    }
  },
}
