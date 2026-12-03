import { dayKey } from '@/shared/format'
import { createStore } from '@/shared/storage/documents'
import { learningOrder, type Curriculum, type Instrument, type Skill } from './curriculum'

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

export interface LearnProgress {
  /** The instrument last worked on; daily practice and Home default to it. */
  instrument: Instrument
  skills: SkillStatuses
  days: PracticeDays
}

/** Minutes of practice that make a day count towards the streak. */
export const DAILY_MINUTES = 5

export const learnProgress = createStore<LearnProgress>('learn', { instrument: 'guitar', skills: {}, days: {} })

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

export function markSkill(skillId: string, status: SkillStatus | null) {
  learnProgress.update((progress) => ({ ...progress, skills: withStatus(progress.skills, skillId, status) }))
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
