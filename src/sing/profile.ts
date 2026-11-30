import type { Aspect, ExerciseResult } from './types'

/** The measurable aspects of a voice, in the order they are shown. */
export interface AspectInfo {
  id: Aspect
  label: string
  /** What the score means, in plain words. */
  measures: string
  /** The exercise that trains (and measures) this aspect most directly. */
  exerciseId: string
}

export const ASPECTS: AspectInfo[] = [
  {
    id: 'accuracy',
    label: 'Pitch accuracy',
    measures: 'How close you land to the note you are aiming for.',
    exerciseId: 'pitch-matching',
  },
  {
    id: 'stability',
    label: 'Steadiness',
    measures: 'How still a held note stays instead of wavering or sagging.',
    exerciseId: 'long-tones',
  },
  {
    id: 'sustain',
    label: 'Sustain',
    measures: 'How long you can hold a steady note on one breath — the audible sign of breath support.',
    exerciseId: 'long-tones',
  },
  {
    id: 'range',
    label: 'Range',
    measures: 'The distance between your lowest and highest comfortable notes.',
    exerciseId: 'range-finder',
  },
  {
    id: 'agility',
    label: 'Agility',
    measures: 'How accurately you move between notes in scales and leaps.',
    exerciseId: 'scales',
  },
  {
    id: 'vibrato',
    label: 'Vibrato',
    measures: 'Whether a held note has an even, natural oscillation.',
    exerciseId: 'vibrato',
  },
]

export interface AspectStanding extends AspectInfo {
  /** 0..100, or null when the aspect has never been measured. */
  score: number | null
  /** Change between the latest few results and the few before them; null without enough history. */
  trend: number | null
  /** One averaged score per practice day, oldest first. */
  history: { day: string; score: number }[]
}

/** How many of the latest results make up the current score. */
const RECENT = 5
/** Vibrato is an advanced refinement; it only becomes the focus once the basics are solid. */
const BASICS_SOLID = 60

export function buildProfile(results: ExerciseResult[]): AspectStanding[] {
  return ASPECTS.map((aspect) => {
    const scores = results.flatMap((result) => {
      const score = result.aspects[aspect.id]
      return score === undefined ? [] : [{ day: result.day, score }]
    })
    return { ...aspect, score: recentScore(scores), trend: trend(scores), history: dailyAverages(scores) }
  })
}

/**
 * What to practise next: first anything never measured, then the lowest score.
 */
export function nextFocus(profile: AspectStanding[]): AspectStanding {
  const basics = profile.filter((aspect) => aspect.id !== 'vibrato')
  const unmeasured = basics.find((aspect) => aspect.score === null)
  if (unmeasured) return unmeasured

  const basicsSolid = basics.every((aspect) => aspect.score! >= BASICS_SOLID)
  const candidates = basicsSolid ? profile : basics
  return candidates.reduce((weakest, aspect) => ((aspect.score ?? 0) < (weakest.score ?? 0) ? aspect : weakest))
}

/** Average of the latest results, with newer ones counting more. */
function recentScore(scores: { score: number }[]): number | null {
  const recent = scores.slice(-RECENT)
  if (recent.length === 0) return null
  const weights = recent.map((_, index) => index + 1)
  const total = recent.reduce((sum, { score }, index) => sum + score * weights[index], 0)
  return Math.round(total / weights.reduce((sum, weight) => sum + weight, 0))
}

function trend(scores: { score: number }[]): number | null {
  if (scores.length < 4) return null
  const latest = scores.slice(-3)
  const earlier = scores.slice(-6, -3)
  const mean = (list: { score: number }[]) => list.reduce((sum, { score }) => sum + score, 0) / list.length
  return Math.round(mean(latest) - mean(earlier))
}

function dailyAverages(scores: { day: string; score: number }[]): { day: string; score: number }[] {
  const byDay = new Map<string, number[]>()
  for (const { day, score } of scores) byDay.set(day, [...(byDay.get(day) ?? []), score])
  return [...byDay].map(([day, list]) => ({
    day,
    score: Math.round(list.reduce((sum, score) => sum + score, 0) / list.length),
  }))
}
