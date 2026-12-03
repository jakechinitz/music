import { createStore } from '../storage/documents'

/**
 * Drills a teacher has set: the Coach after a check-up, or Claude after a
 * review in the Claude app. Whoever runs a practice (the daily five minutes,
 * the singing routine) picks them up from here, so the section that finds a
 * problem and the section that drills it never need to know about each other.
 */
export type PracticeArea = 'guitar' | 'piano' | 'voice'

export interface AssignedDrill {
  /** The same for the same problem, so days practised survive the drill being set again. */
  id: string
  area: PracticeArea
  title: string
  minutes: number
  steps: string[]
  /** How you know you have got it. */
  goal: string
  /** The problem it fixes, in the teacher's words: "Your beat stalls at chord changes". */
  problem: string
  /** The day it was last set, as a day key ("2026-03-14"). */
  since: string
  /** This problem has shown up in several check-ups running. */
  recurring: boolean
  /** Where the full advice is, as an app route ("coach/<id>"). */
  link?: string
  /** Days it was practised on. */
  practisedOn: string[]
}

/** After this long without a fresh check-up, a drill is probably out of date. */
export const STALE_AFTER_DAYS = 21

export const assignments = createStore<{ drills: AssignedDrill[] }>('assignments', { drills: [] })

/** Replaces everything set for one area, most important first. Drills that were already set keep their history. */
export function assignDrills(area: PracticeArea, drills: Omit<AssignedDrill, 'area' | 'practisedOn'>[]) {
  assignments.update((current) => ({ drills: withAssigned(current.drills, area, drills) }))
}

export function withAssigned(
  current: AssignedDrill[],
  area: PracticeArea,
  drills: Omit<AssignedDrill, 'area' | 'practisedOn'>[],
): AssignedDrill[] {
  const before = new Map(current.filter((drill) => drill.area === area).map((drill) => [drill.id, drill]))
  const set = drills.map((drill) => ({ ...drill, area, practisedOn: before.get(drill.id)?.practisedOn ?? [] }))
  return [...current.filter((drill) => drill.area !== area), ...set]
}

/** What is set for one area, most important first. */
export function assignedTo(drills: AssignedDrill[], area: PracticeArea): AssignedDrill[] {
  return drills.filter((drill) => drill.area === area)
}

export function markAssignedPractised(id: string, day: string) {
  assignments.update(({ drills }) => ({
    drills: drills.map((drill) =>
      drill.id === id && !drill.practisedOn.includes(day) ? { ...drill, practisedOn: [...drill.practisedOn, day] } : drill,
    ),
  }))
}

/** Whole days from one day key to a later one. */
export function daysBetween(from: string, to: string): number {
  const utc = (day: string) => {
    const [year, month, date] = day.split('-').map(Number)
    return Date.UTC(year, month - 1, date)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

export function isStale(drill: AssignedDrill, today: string): boolean {
  return daysBetween(drill.since, today) > STALE_AFTER_DAYS
}
