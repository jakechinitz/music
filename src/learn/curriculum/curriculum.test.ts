import { describe, expect, it } from 'vitest'
import { curricula, learningOrder } from './index'

describe.each(Object.values(curricula))('$instrument curriculum', (curriculum) => {
  const byId = new Map(curriculum.skills.map((skill) => [skill.id, skill]))

  it('has unique skill and drill ids', () => {
    const drillIds = curriculum.skills.flatMap((skill) => skill.drills.map((drill) => drill.id))
    expect(byId.size).toBe(curriculum.skills.length)
    expect(new Set(drillIds).size).toBe(drillIds.length)
  })

  it('only requires skills that exist, from the same or an earlier stage', () => {
    for (const skill of curriculum.skills) {
      for (const requiredId of skill.requires) {
        const required = byId.get(requiredId)
        expect(required, `${skill.id} requires ${requiredId}`).toBeDefined()
        expect(required!.stage).toBeLessThanOrEqual(skill.stage)
      }
    }
  })

  it('gives every skill a stage, steps, a checkpoint and 2–4 short drills', () => {
    for (const skill of curriculum.skills) {
      expect(skill.stage).toBeGreaterThanOrEqual(1)
      expect(skill.stage).toBeLessThanOrEqual(curriculum.stages.length)
      expect(skill.steps.length).toBeGreaterThanOrEqual(3)
      expect(skill.checkpoint.length).toBeGreaterThan(20)
      expect(skill.drills.length).toBeGreaterThanOrEqual(2)
      expect(skill.drills.length).toBeLessThanOrEqual(4)
      for (const drill of skill.drills) expect(drill.minutes).toBeGreaterThanOrEqual(1)
    }
  })

  it('can be put in an order that respects every prerequisite', () => {
    const order = learningOrder(curriculum)
    const position = new Map(order.map((skill, index) => [skill.id, index]))
    expect(order).toHaveLength(curriculum.skills.length)
    for (const skill of order) {
      for (const requiredId of skill.requires) {
        expect(position.get(requiredId)!).toBeLessThan(position.get(skill.id)!)
      }
    }
  })
})
