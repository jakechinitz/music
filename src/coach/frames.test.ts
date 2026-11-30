import { describe, expect, it } from 'vitest'
import { chooseFrameTimes } from './frames'
import type { Finding } from './types'

const finding = (moments: number[]) => ({ moments }) as Finding

describe('chooseFrameTimes', () => {
  it('spreads frames across a recording with nothing flagged', () => {
    const times = chooseFrameTimes({ findings: [], durationSeconds: 60 })
    expect(times).toHaveLength(6)
    expect(times[0]).toBeLessThan(10)
    expect(times.at(-1)).toBeGreaterThan(45)
  })

  it('looks at flagged moments first, then fills in', () => {
    const times = chooseFrameTimes({ findings: [finding([12, 31, 40]), finding([50])], durationSeconds: 60 })
    expect(times).toHaveLength(6)
    expect(times).toEqual(expect.arrayContaining([12, 31, 50]))
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('does not take two frames of nearly the same moment', () => {
    const times = chooseFrameTimes({ findings: [finding([10, 10.4]), finding([10.9, 30])], durationSeconds: 40 })
    expect(times.filter((time) => time >= 9 && time <= 12)).toHaveLength(1)
  })

  it('stays inside a short recording', () => {
    const times = chooseFrameTimes({ findings: [finding([0, 7.9])], durationSeconds: 8 })
    expect(Math.min(...times)).toBeGreaterThanOrEqual(0.5)
    expect(Math.max(...times)).toBeLessThanOrEqual(7.5)
  })
})
