import type { Curriculum, Drill, Skill } from './curriculum'
import { dayNumber, upNext, type SkillStatuses } from './progress'

export interface PracticeItem {
  skill: Skill
  drill: Drill
  minutes: number
  /** A quick revisit of a mastered skill, as opposed to work on a current one. */
  review: boolean
}

/**
 * Builds the day's short practice: one minute revisiting something already
 * mastered (so old skills do not fade), then drills from the skills being
 * learned. Which drills come up rotates with the date, so consecutive days
 * differ, while the same day always gives the same practice.
 */
export function buildDailyPractice(
  curriculum: Curriculum,
  statuses: SkillStatuses,
  day: string,
  totalMinutes = 5,
): PracticeItem[] {
  const rotation = dayNumber(day)
  const mastered = curriculum.skills.filter((skill) => statuses[skill.id] === 'mastered')
  const learning = curriculum.skills.filter((skill) => statuses[skill.id] === 'learning')
  // With nothing in progress, practise the next skill that is ready to start.
  const focus = learning.length > 0 ? learning : upNext(curriculum, statuses).slice(0, 1)

  const items: PracticeItem[] = []
  let remaining = totalMinutes

  const add = (skill: Skill, drill: Drill, minutes: number, review: boolean) => {
    items.push({ skill, drill, minutes, review })
    remaining -= minutes
  }

  if (mastered.length > 0 && focus.length > 0) {
    const skill = pick(mastered, rotation)
    add(skill, pick(skill.drills, rotation), 1, true)
  }

  // With everything mastered there is nothing new to drill, so the whole practice is review.
  const sources = focus.length > 0 ? focus : rotate(mastered, rotation)
  for (const { skill, drill } of interleaveDrills(sources, rotation)) {
    if (remaining <= 0) break
    add(skill, drill, Math.min(drill.minutes, remaining), focus.length === 0)
  }

  // A single short skill can leave a minute or two over; spend it on the last drill.
  const last = items.at(-1)
  if (last && remaining > 0) last.minutes += remaining

  return items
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
