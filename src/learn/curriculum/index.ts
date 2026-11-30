import { guitar } from './guitar'
import { piano } from './piano'
import type { Curriculum, Instrument, Skill } from './types'

export * from './types'
export { generalResources, practiceAdvice, resourcesFor } from './resources'

export const curricula: Record<Instrument, Curriculum> = { guitar, piano }

export const instruments: readonly { value: Instrument; label: string }[] = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
]

export function isInstrument(text: string | undefined): text is Instrument {
  return text === 'guitar' || text === 'piano'
}

export function findSkill(curriculum: Curriculum, skillId: string): Skill | undefined {
  return curriculum.skills.find((skill) => skill.id === skillId)
}

/**
 * Skills in an order that is safe to learn them in: earlier stages first, and
 * never a skill before its prerequisites.
 */
export function learningOrder(curriculum: Curriculum): Skill[] {
  const ordered: Skill[] = []
  const placed = new Set<string>()
  const waiting = [...curriculum.skills].sort((a, b) => a.stage - b.stage)

  while (waiting.length > 0) {
    const index = waiting.findIndex((skill) => skill.requires.every((id) => placed.has(id)))
    if (index < 0) throw new Error(`Prerequisite cycle in the ${curriculum.instrument} curriculum`)
    const [next] = waiting.splice(index, 1)
    ordered.push(next)
    placed.add(next.id)
  }
  return ordered
}
