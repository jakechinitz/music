import type { Curriculum, Skill } from './curriculum'

/**
 * Spaced review: a mastered skill comes back for a quick check after a day,
 * then three, then a week, and so on. Each time it is still solid the gap
 * grows; when it has gone shaky the gap shrinks, and a skill that has been
 * lost goes back to being learned. A skill forgotten is cheaper to catch at
 * a one-minute review than to discover in the middle of a song.
 */

/** Days until the next review, by how many reviews in a row have gone well. */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 120]

/** Where on the ladder a skill starts when it was already known rather than just learned. */
export const KNOWN_STEP = 2

/**
 * Practising a skill also exercises what it is built on, so a good review
 * counts as part of a review of each prerequisite, and half as much again for
 * each level further down.
 */
const CREDIT_PER_LEVEL = 0.5
const SMALLEST_CREDIT = 0.25

export interface ReviewState {
  /** Position in INTERVALS. */
  step: number
  /** Day key ("2026-03-14") the next review is due on. */
  due: string
  /** Part-reviews earned through skills that build on this one; a whole one counts as a review. */
  credit: number
}

/** Review state of every mastered skill, by skill id. */
export type Reviews = Record<string, ReviewState>

/** How a review went. */
export type Recall = 'solid' | 'shaky' | 'lost'

export function firstReview(today: string, step = 0): ReviewState {
  return { step, due: addDays(today, INTERVALS[step]), credit: 0 }
}

/** The schedule after a review. A lost skill has no schedule: it goes back to being learned. */
export function afterReview(state: ReviewState, recall: Exclude<Recall, 'lost'>, today: string): ReviewState {
  const step = recall === 'solid' ? Math.min(INTERVALS.length - 1, state.step + 1) : Math.max(0, state.step - 2)
  return { ...state, step, due: addDays(today, INTERVALS[step]) }
}

/** Passes on the benefit of a good review to the skills underneath, as far down as it is worth anything. */
export function withCredit(reviews: Reviews, curriculum: Curriculum, skillId: string, today: string): Reviews {
  const next = { ...reviews }
  const give = (id: string, credit: number) => {
    if (credit < SMALLEST_CREDIT) return
    for (const prerequisite of curriculum.skills.find((skill) => skill.id === id)?.requires ?? []) {
      const state = next[prerequisite]
      if (state) {
        const total = state.credit + credit
        next[prerequisite] = total >= 1 ? { ...afterReview(state, 'solid', today), credit: total - 1 } : { ...state, credit: total }
      }
      give(prerequisite, credit * CREDIT_PER_LEVEL)
    }
  }
  give(skillId, CREDIT_PER_LEVEL)
  return next
}

/** Mastered skills whose review is due, the longest overdue first. */
export function dueSkills(curriculum: Curriculum, reviews: Reviews, today: string): Skill[] {
  return curriculum.skills
    .filter((skill) => reviews[skill.id] && reviews[skill.id].due <= today)
    .sort((a, b) => reviews[a.id].due.localeCompare(reviews[b.id].due))
}

/** "today", "tomorrow", "in 12 days", "3 days ago" — when a review is due, in words. */
export function describeDue(state: ReviewState, today: string): string {
  const days = daysUntil(today, state.due)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

export function addDays(day: string, delta: number): string {
  const date = new Date(toUtc(day) + delta * 86_400_000)
  return date.toISOString().slice(0, 10)
}

function daysUntil(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000)
}

function toUtc(day: string): number {
  const [year, month, date] = day.split('-').map(Number)
  return Date.UTC(year, month - 1, date)
}
