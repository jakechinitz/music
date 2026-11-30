import { dayKey } from '@/shared/format'
import { buildProfile, nextFocus } from './profile'
import type { SingState } from './store'

/** Exercise ids for today's five minutes, in the order they are sung. */
export interface Routine {
  exerciseIds: string[]
  /** One line explaining why these were chosen. */
  reason: string
}

const WARM_UP = 'sirens'
/** Rotated through for the last slot so the routine does not feel the same every day. */
const VARIETY = ['pitch-matching', 'scales', 'long-tones', 'intervals']

/**
 * Today's routine: always warm up first, then the exercise for the weakest
 * aspect, then one more for variety. Without a measured range the routine is
 * just the range finder, because every other exercise is placed inside it.
 */
export function buildRoutine(state: Pick<SingState, 'range' | 'results'>, today = new Date()): Routine {
  if (!state.range) {
    return { exerciseIds: ['range-finder'], reason: 'First, find your range so every exercise fits your voice.' }
  }
  const focus = nextFocus(buildProfile(state.results))
  // The range finder is its own short session, so on those days work on accuracy instead.
  const focusExercise = focus.exerciseId === 'range-finder' ? 'pitch-matching' : focus.exerciseId

  const dayNumber = Math.floor(today.getTime() / 86_400_000)
  const options = VARIETY.filter((id) => id !== focusExercise)
  const extra = options[dayNumber % options.length]

  const verb = focus.score === null ? 'has not been measured yet' : 'is your lowest score right now'
  return {
    exerciseIds: [WARM_UP, focusExercise, extra],
    reason: `Warm up, then ${focus.label.toLowerCase()} (it ${verb}), then one more for variety.`,
  }
}

/**
 * Consecutive days of practice ending today — or yesterday, so the streak is
 * not shown as broken before today's session has happened.
 */
export function currentStreak(days: string[], today = new Date()): number {
  const practised = new Set(days)
  const cursor = new Date(today)
  if (!practised.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)

  let streak = 0
  while (practised.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
