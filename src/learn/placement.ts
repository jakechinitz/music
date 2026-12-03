import { learningOrder, type Curriculum, type Skill } from './curriculum'

/**
 * Finding where someone who already plays should start: a few measured tests,
 * chosen so each result rules out as much as possible. Passing a test credits
 * that skill and everything it is built on.
 */

/** How the player describes themselves, which decides the first test. */
export type Experience = 'new' | 'some' | 'comfortable'

export interface Placement {
  /** Ids of skills whose test was passed, and failed. */
  passed: string[]
  failed: string[]
  /** The skill to test next; null when the placement is finished. */
  next: string | null
}

/** Skills that have a measured test, in learning order: the rungs a placement climbs. */
export function rungs(curriculum: Curriculum): Skill[] {
  return learningOrder(curriculum).filter((skill) => skill.checks?.length)
}

/** The test that stands for a whole skill in a placement: its last one, which pulls the others together. */
export function placementPart(skill: Skill): number {
  return skill.checks!.length - 1
}

export function startPlacement(curriculum: Curriculum, experience: Experience): Placement {
  const ladder = rungs(curriculum)
  const start = { new: 0, some: Math.floor(ladder.length / 3), comfortable: Math.floor((2 * ladder.length) / 3) }[experience]
  return { passed: [], failed: [], next: ladder[start]?.id ?? null }
}

/** Records the result of the test just taken and chooses the next one. */
export function afterTest(placement: Placement, curriculum: Curriculum, passed: boolean): Placement {
  if (!placement.next) return placement
  const ladder = rungs(curriculum).map((skill) => skill.id)
  const result = {
    passed: passed ? [...placement.passed, placement.next] : placement.passed,
    failed: passed ? placement.failed : [...placement.failed, placement.next],
  }
  const highestPassed = Math.max(-1, ...result.passed.map((id) => ladder.indexOf(id)))
  const lowestFailed = Math.min(ladder.length, ...result.failed.map((id) => ladder.indexOf(id)))

  // Nothing between the two is untested, or the ladder has run out: the level is found.
  if (lowestFailed - highestPassed <= 1) return { ...result, next: null }

  const next =
    result.failed.length === 0
      ? Math.min(highestPassed + 2, ladder.length - 1)
      : result.passed.length === 0
        ? Math.max(lowestFailed - 2, 0)
        : Math.floor((highestPassed + lowestFailed) / 2)
  return { ...result, next: ladder[next] }
}
