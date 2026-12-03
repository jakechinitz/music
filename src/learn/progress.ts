import { dayKey } from '@/shared/format'
import { createStore } from '@/shared/storage/documents'
import { curricula, learningOrder, type Curriculum, type Instrument, type Skill } from './curriculum'
import { afterReview, firstReview, KNOWN_STEP, withCredit, type Recall, type Reviews } from './review'

/** A skill with no entry has not been started. */
export type SkillStatus = 'learning' | 'mastered'
export type SkillStatuses = Record<string, SkillStatus>

/**
 * What the skill tree shows. Nothing is ever locked: every skill can be opened
 * and started at any time. 'later' only means its groundwork is not mastered
 * yet, so it is not what the app suggests next.
 */
export type SkillState = 'later' | 'available' | SkillStatus

export interface DayLog {
  minutes: number
  /** The 5-minute daily practice was finished on this day. */
  dailyDone: boolean
}

/** Practice history keyed by local calendar day ("2026-03-14"). */
export type PracticeDays = Record<string, DayLog>

/** How one measured test of a skill has gone. */
export interface CheckRecord {
  /** The day it was last passed, if it ever was. */
  passedOn: string | null
  triedOn: string
  /** The headline number of the last try: "34 changes in a minute". */
  result: string
}

export interface LearnProgress {
  /** The instrument last worked on; daily practice and Home default to it. */
  instrument: Instrument
  skills: SkillStatuses
  days: PracticeDays
  /** When each mastered skill is next due for review. */
  reviews: Reviews
  /** Results of measured tests, by `checkKey`. */
  checks: Record<string, CheckRecord>
}

/** Minutes of practice that make a day count towards the streak. */
export const DAILY_MINUTES = 5

export const learnProgress = createStore<LearnProgress>('learn', {
  instrument: 'guitar',
  skills: {},
  days: {},
  reviews: {},
  checks: {},
})

// ---- Skills ----------------------------------------------------------------

export function skillState(skill: Skill, statuses: SkillStatuses): SkillState {
  const status = statuses[skill.id]
  if (status) return status
  return skill.requires.every((id) => statuses[id] === 'mastered') ? 'available' : 'later'
}

/** Skills being learned now, then those ready to start, in a sensible learning order. */
export function upNext(curriculum: Curriculum, statuses: SkillStatuses): Skill[] {
  const order = learningOrder(curriculum)
  const inState = (state: SkillState) => order.filter((skill) => skillState(skill, statuses) === state)
  return [...inState('learning'), ...inState('available')]
}

export function masteredCount(curriculum: Curriculum, statuses: SkillStatuses): number {
  return curriculum.skills.filter((skill) => statuses[skill.id] === 'mastered').length
}

export function withStatus(statuses: SkillStatuses, skillId: string, status: SkillStatus | null): SkillStatuses {
  const { [skillId]: _previous, ...rest } = statuses
  return status ? { ...rest, [skillId]: status } : rest
}

// ---- Mastery, review and tests ---------------------------------------------

function curriculumOf(skillId: string): Curriculum {
  return Object.values(curricula).find((curriculum) => curriculum.skills.some((skill) => skill.id === skillId))!
}

/**
 * Sets a skill's status and keeps its review schedule in step: a mastered
 * skill gets a first review (sooner when it was just learned than when it was
 * already known), and anything else has none.
 */
export function withSkill(
  progress: LearnProgress,
  skillId: string,
  status: SkillStatus | null,
  today: string,
  alreadyKnown = false,
): LearnProgress {
  const { [skillId]: scheduled, ...others } = progress.reviews
  const skills = withStatus(progress.skills, skillId, status)
  if (status !== 'mastered') return { ...progress, skills, reviews: others }
  if (scheduled) return { ...progress, skills }

  const reviews = { ...others, [skillId]: firstReview(today, alreadyKnown ? KNOWN_STEP : 0) }
  // Learning something new exercised what it is built on.
  return { ...progress, skills, reviews: alreadyKnown ? reviews : withCredit(reviews, curriculumOf(skillId), skillId, today) }
}

/** Records how a review went. A lost skill goes back to being learned. */
export function withReview(progress: LearnProgress, skillId: string, recall: Recall, today: string): LearnProgress {
  if (recall === 'lost') return withSkill(progress, skillId, 'learning', today)
  const state = afterReview(progress.reviews[skillId] ?? firstReview(today), recall, today)
  const reviews = { ...progress.reviews, [skillId]: state }
  return { ...progress, reviews: recall === 'solid' ? withCredit(reviews, curriculumOf(skillId), skillId, today) : reviews }
}

export function checkKey(skillId: string, part: number): string {
  return `${skillId}/${part}`
}

/** Whether every measured test of a skill has been passed at some point. */
export function isProven(skill: Skill, checks: LearnProgress['checks']): boolean {
  return Boolean(skill.checks?.length) && skill.checks!.every((_, part) => checks[checkKey(skill.id, part)]?.passedOn)
}

/** Notes a try at a test without drawing any conclusion from it. */
function withCheckRecord(progress: LearnProgress, skill: Skill, part: number, passed: boolean, result: string, today: string): LearnProgress {
  const key = checkKey(skill.id, part)
  const passedOn = passed ? today : (progress.checks[key]?.passedOn ?? null)
  return { ...progress, checks: { ...progress.checks, [key]: { passedOn, triedOn: today, result } } }
}

/**
 * Records a try at one of a skill's tests. Passing the last one outstanding
 * masters the skill; passing one when the skill is already mastered and due
 * counts as its review.
 */
export function withCheckResult(
  progress: LearnProgress,
  skill: Skill,
  part: number,
  passed: boolean,
  result: string,
  today: string,
): LearnProgress {
  const next = withCheckRecord(progress, skill, part, passed, result, today)
  if (!passed) return next

  if (progress.skills[skill.id] !== 'mastered') {
    return isProven(skill, next.checks) ? withSkill(next, skill.id, 'mastered', today) : withSkill(next, skill.id, 'learning', today)
  }
  const due = next.reviews[skill.id]?.due
  return due && due <= today ? withReview(next, skill.id, 'solid', today) : next
}

/**
 * Marks skills as already known, along with everything they are built on.
 * Their first reviews are spread over a few days so they do not all fall due together.
 */
export function withPlacement(progress: LearnProgress, curriculum: Curriculum, skillIds: string[], today: string): LearnProgress {
  const known = new Set<string>()
  const include = (id: string) => {
    if (known.has(id)) return
    known.add(id)
    curriculum.skills.find((skill) => skill.id === id)?.requires.forEach(include)
  }
  skillIds.forEach(include)

  const fresh = learningOrder(curriculum).filter((skill) => known.has(skill.id) && progress.skills[skill.id] !== 'mastered')
  return fresh.reduce((current, skill, index) => {
    const placed = withSkill(current, skill.id, 'mastered', today, true)
    const review = placed.reviews[skill.id]
    return { ...placed, reviews: { ...placed.reviews, [skill.id]: { ...review, due: shiftDay(review.due, index % 5) } } }
  }, progress)
}

/** Gives a review date to skills mastered before reviews existed. */
export function withMissingReviews(progress: LearnProgress, today: string): LearnProgress {
  const unscheduled = Object.keys(progress.skills).filter((id) => progress.skills[id] === 'mastered' && !progress.reviews[id])
  return unscheduled.reduce((current, id, index) => {
    const review = firstReview(today, KNOWN_STEP)
    return { ...current, reviews: { ...current.reviews, [id]: { ...review, due: shiftDay(review.due, index % 5) } } }
  }, progress)
}

// ---- Practice days ---------------------------------------------------------

export function isPractised(log: DayLog | undefined): boolean {
  return Boolean(log && (log.dailyDone || log.minutes >= DAILY_MINUTES))
}

export function withPractice(days: PracticeDays, day: string, minutes: number, dailyDone = false): PracticeDays {
  const previous = days[day] ?? { minutes: 0, dailyDone: false }
  return { ...days, [day]: { minutes: previous.minutes + minutes, dailyDone: previous.dailyDone || dailyDone } }
}

/**
 * Consecutive practised days up to today. A streak stays alive through today
 * even if today's practice has not happened yet.
 */
export function streak(days: PracticeDays, today: string): number {
  let day = isPractised(days[today]) ? today : shiftDay(today, -1)
  let count = 0
  while (isPractised(days[day])) {
    count++
    day = shiftDay(day, -1)
  }
  return count
}

export function totalMinutes(days: PracticeDays): number {
  return Object.values(days).reduce((sum, log) => sum + log.minutes, 0)
}

export interface CalendarDay {
  day: string
  minutes: number
  practised: boolean
  isToday: boolean
  isFuture: boolean
}

/** The last `weeks` weeks as rows of Monday-to-Sunday, ending with the current week. */
export function practiceCalendar(days: PracticeDays, today: string, weeks = 5): CalendarDay[][] {
  const mondayOffset = (toDate(today).getDay() + 6) % 7
  const firstDay = shiftDay(today, -mondayOffset - 7 * (weeks - 1))

  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = shiftDay(firstDay, week * 7 + weekday)
      return {
        day,
        minutes: days[day]?.minutes ?? 0,
        practised: isPractised(days[day]),
        isToday: day === today,
        isFuture: day > today,
      }
    }),
  )
}

export function shiftDay(day: string, delta: number): string {
  const date = toDate(day)
  date.setDate(date.getDate() + delta)
  return dayKey(date)
}

/** Whole days since 1970 — a stable number for rotating drills from day to day. */
export function dayNumber(day: string): number {
  const [year, month, date] = day.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, date) / 86_400_000)
}

function toDate(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

// ---- Store actions ---------------------------------------------------------

/** `alreadyKnown` is for skills the player arrived with, which are reviewed later than ones just learned. */
export function markSkill(skillId: string, status: SkillStatus | null, alreadyKnown = false) {
  learnProgress.update((progress) => withSkill(progress, skillId, status, dayKey(), alreadyKnown))
}

export function recordReview(skillId: string, recall: Recall) {
  learnProgress.update((progress) => withReview(progress, skillId, recall, dayKey()))
}

export function recordCheck(skill: Skill, part: number, passed: boolean, result: string) {
  learnProgress.update((progress) => withCheckResult(progress, skill, part, passed, result, dayKey()))
}

/** Records a placement test. A pass means the skill, and what it is built on, was already known. */
export function recordPlacementTest(curriculum: Curriculum, skill: Skill, part: number, passed: boolean, result: string) {
  learnProgress.update((progress) => {
    const noted = withCheckRecord(progress, skill, part, passed, result, dayKey())
    return passed ? withPlacement(noted, curriculum, [skill.id], dayKey()) : noted
  })
}

/** Promotes untouched skills to "learning"; never demotes a mastered one. */
export function startLearning(skillIds: string[]) {
  learnProgress.update((progress) => {
    const untouched = skillIds.filter((id) => !progress.skills[id])
    const started = Object.fromEntries(untouched.map((id) => [id, 'learning' as const]))
    return { ...progress, skills: { ...progress.skills, ...started } }
  })
}

export function recordPractice(minutes: number, dailyDone = false) {
  learnProgress.update((progress) => ({
    ...progress,
    days: withPractice(progress.days, dayKey(), minutes, dailyDone),
  }))
}

export function chooseInstrument(instrument: Instrument) {
  if (learnProgress.get().instrument !== instrument) {
    learnProgress.update((progress) => ({ ...progress, instrument }))
  }
}

// Skills mastered before spaced review existed join the schedule the first time the app opens.
if (Object.keys(learnProgress.get().skills).some((id) => learnProgress.get().skills[id] === 'mastered' && !learnProgress.get().reviews[id])) {
  learnProgress.update((progress) => withMissingReviews(progress, dayKey()))
}
