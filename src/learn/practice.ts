import type { AssignedDrill } from '@/shared/practice/assignments'
import type { Curriculum, Drill, Skill } from './curriculum'
import { dayNumber, upNext, type SkillStatuses } from './progress'

/** One timed thing to do in a practice. */
export interface PracticeItem {
  /** A review of a mastered skill that has fallen due, a drill the coach set, or work on a skill being learned. */
  kind: 'review' | 'coach' | 'drill'
  /** Unique within one practice. */
  key: string
  title: string
  /** What it is for: the skill's name, or the problem the coach found. */
  from: string
  how: string
  minutes: number
  /** The skill it drills; none for a coach drill. */
  skillId?: string
  /** The assigned drill it came from, so doing it can be noted there. */
  assignedId?: string
}

/** What competes with new material for the day's minutes. */
export interface PracticeSources {
  /** Mastered skills whose review is due, longest overdue first. */
  due?: Skill[]
  /** The drill the coach has set for this instrument, if there is one and it is still current. */
  assigned?: AssignedDrill | null
}

const REVIEW_MINUTES = 1
const COACH_MINUTES = 2
/** A practice of nothing but reviews stops here; the rest keep until tomorrow. */
const MOST_REVIEWS_AT_ONCE = 10

/**
 * Builds the day's short practice, in the order that protects what has been
 * learned: first a review of whichever mastered skill is most overdue, then the
 * drill the coach set after the last check-up, then drills from the skills
 * being learned. Which drills come up rotates with the date, so consecutive days
 * differ, while the same day always gives the same practice.
 */
export function buildDailyPractice(
  curriculum: Curriculum,
  statuses: SkillStatuses,
  day: string,
  sources: PracticeSources = {},
  totalMinutes = 5,
): PracticeItem[] {
  const rotation = dayNumber(day)
  const { due = [], assigned = null } = sources
  const mastered = curriculum.skills.filter((skill) => statuses[skill.id] === 'mastered')
  const learning = curriculum.skills.filter((skill) => statuses[skill.id] === 'learning')
  // With nothing in progress, practise the next skill that is ready to start.
  const focus = learning.length > 0 ? learning : upNext(curriculum, statuses).slice(0, 1)

  const items: PracticeItem[] = []
  let remaining = totalMinutes
  const add = (item: PracticeItem) => {
    items.push(item)
    remaining -= item.minutes
  }

  if (due.length > 0 && focus.length > 0) add(reviewItem(due[0], rotation))
  if (assigned) add(coachItem(assigned, Math.min(COACH_MINUTES, assigned.minutes)))

  // With everything mastered there is nothing new to drill, so the rest is review: what is due, then the others in turn.
  const everythingKnown = focus.length === 0
  const sourceSkills = everythingKnown ? [...due, ...rotate(mastered.filter((skill) => !due.includes(skill)), rotation)] : focus
  for (const { skill, drill } of interleaveDrills(sourceSkills, rotation)) {
    if (remaining <= 0) break
    add(drillItem(skill, drill, Math.min(drill.minutes, remaining), everythingKnown ? 'review' : 'drill'))
  }

  // A single short skill can leave a minute or two over; spend it on the last drill.
  const last = items.at(-1)
  if (last && remaining > 0) last.minutes += remaining

  return items
}

/** A practice that only clears reviews: a minute on each skill that is due, for catching up after time away. */
export function buildReviewPractice(due: Skill[], day: string): PracticeItem[] {
  return due.slice(0, MOST_REVIEWS_AT_ONCE).map((skill) => reviewItem(skill, dayNumber(day)))
}

function reviewItem(skill: Skill, rotation: number): PracticeItem {
  return drillItem(skill, pick(skill.drills, rotation), REVIEW_MINUTES, 'review')
}

function drillItem(skill: Skill, drill: Drill, minutes: number, kind: 'review' | 'drill'): PracticeItem {
  return { kind, key: drill.id, title: drill.title, from: skill.title, how: drill.how, minutes, skillId: skill.id }
}

function coachItem(assigned: AssignedDrill, minutes: number): PracticeItem {
  const steps = assigned.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')
  return {
    kind: 'coach',
    key: assigned.id,
    title: assigned.title,
    from: assigned.problem,
    how: `${steps}\n\nYou have got it when: ${assigned.goal}`,
    minutes,
    assignedId: assigned.id,
  }
}

/** Takes one drill from each skill in turn until every drill has been offered once. */
function* interleaveDrills(skills: Skill[], rotation: number): Generator<{ skill: Skill; drill: Drill }> {
  const longest = Math.max(0, ...skills.map((skill) => skill.drills.length))
  for (let round = 0; round < longest; round++) {
    for (const skill of skills) {
      if (round < skill.drills.length) yield { skill, drill: pick(skill.drills, rotation + round) }
    }
  }
}

function pick<T>(items: T[], index: number): T {
  return items[index % items.length]
}

function rotate<T>(items: T[], by: number): T[] {
  const offset = items.length === 0 ? 0 : by % items.length
  return [...items.slice(offset), ...items.slice(0, offset)]
}
