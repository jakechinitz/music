import type { RhythmMeasures } from '@/shared/analysis/rhythm'
import { median, round } from '@/shared/analysis/signal'
import type { CheckOutcome } from './types'

/** How even the playing has to be. The Coach calls under 4% steady and flags 9%; a test sits between. */
const EVEN_ENOUGH_PERCENT = 6
/** How far the average tempo may sit from the count-in, with no click to follow. */
const TEMPO_TOLERANCE_PERCENT = 10
/** How much it may speed up or slow down from start to finish. */
const DRIFT_TOLERANCE_PERCENT = 6

/** The parts of a rhythm measurement the tests judge. */
export type Timing = Pick<RhythmMeasures, 'pulsesPerMinute' | 'unevennessPercent' | 'tempoChangePercent' | 'hesitations'>

/** A gap this much longer than the beat is a stall rather than unevenness. */
const STALL_FRACTION = 0.22

/**
 * Timing worked out from when each thing started, for playing where every
 * start is known to be one beat (a scale, one note per click).
 */
export function timingOfStarts(starts: number[]): Timing | null {
  const gaps = starts.slice(1).map((start, index) => start - starts[index])
  if (gaps.length < 4) return null
  const beat = median(gaps)
  const third = Math.max(2, Math.floor(gaps.length / 3))
  return {
    pulsesPerMinute: round(60 / beat),
    unevennessPercent: round(100 * median(gaps.map((gap) => Math.abs(gap / beat - 1))), 1),
    tempoChangePercent: round(100 * (median(gaps.slice(0, third)) / median(gaps.slice(-third)) - 1), 1),
    hesitations: gaps.flatMap((gap, index) => (gap / beat - 1 > STALL_FRACTION ? [round(starts[index], 1)] : [])),
  }
}

/** The attacks heard may be the beat itself or an even division of it. */
const DIVISIONS = [0.5, 1, 2, 3, 4]

/** The tempo of the beat, given the pulse that was heard and the tempo that was asked for. */
export function playedBpm(rhythm: Timing, bpm: number): number {
  const division = DIVISIONS.reduce((best, candidate) =>
    Math.abs(rhythm.pulsesPerMinute / candidate - bpm) < Math.abs(rhythm.pulsesPerMinute / best - bpm) ? candidate : best,
  )
  return Math.round(rhythm.pulsesPerMinute / division)
}

/** The lines every in-time test shares: tempo, evenness, drift and stalls. */
export function timingResults(rhythm: Timing, bpm: number, stallsAllowed = 0): CheckOutcome['results'] {
  const played = playedBpm(rhythm, bpm)
  const drift = rhythm.tempoChangePercent
  return [
    {
      label: 'Tempo',
      value: `${played} bpm`,
      target: `${bpm} bpm, give or take ${TEMPO_TOLERANCE_PERCENT}%`,
      ok: Math.abs(played / bpm - 1) * 100 <= TEMPO_TOLERANCE_PERCENT,
    },
    {
      label: 'Evenness',
      value: `±${rhythm.unevennessPercent}% of a beat`,
      target: `within ±${EVEN_ENOUGH_PERCENT}%`,
      ok: rhythm.unevennessPercent <= EVEN_ENOUGH_PERCENT,
    },
    {
      label: 'Holding the tempo',
      value: Math.abs(drift) < 1 ? 'no drift' : `${Math.abs(drift)}% ${drift > 0 ? 'faster' : 'slower'} by the end`,
      target: `within ${DRIFT_TOLERANCE_PERCENT}%`,
      ok: Math.abs(drift) <= DRIFT_TOLERANCE_PERCENT,
    },
    {
      label: 'Stalls',
      value: String(rhythm.hesitations.length),
      target: stallsAllowed === 0 ? 'none' : `at most ${stallsAllowed}`,
      ok: rhythm.hesitations.length <= stallsAllowed,
    },
  ]
}

/** What to do about whichever timing line missed, most basic problem first. */
export function timingAdvice(results: CheckOutcome['results']): string {
  const missed = (label: string) => results.some((result) => result.label === label && !result.ok)
  if (missed('Stalls')) return 'The beat stopped somewhere. Slow down until nothing stops it, even if a chord is not ready: keeping the hand moving matters more than a clean change.'
  if (missed('Tempo')) return 'You settled at a different speed from the count-in. Count the four clicks out loud, keep counting as you start, and try again.'
  if (missed('Holding the tempo')) return 'The speed crept away from where you started. Practise with the metronome on, then with it on only every other bar, before trying again.'
  if (missed('Evenness')) return 'The beats were not evenly spaced. Keep your strumming or playing hand moving like a pendulum and try again a little slower in your head.'
  return ''
}
