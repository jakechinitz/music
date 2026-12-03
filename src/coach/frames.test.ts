import { describe, expect, it } from 'vitest'
import { packManifest } from './exportPack'
import { chooseFrameTimes } from './frames'
import type { Finding, Report } from './types'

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

describe('packManifest', () => {
  it('describes a check-up for the Claude app skill, saying why each frame was taken', () => {
    const report = {
      name: 'Tuesday',
      createdAt: '2026-01-01T00:00:00Z',
      focus: 'playing',
      instrument: 'guitar',
      note: 'three months in',
      durationSeconds: 31.02,
      measures: { voice: null, rhythm: null, tuning: { offsetCents: -19, agreement: 0.9 } },
      findings: [{ id: 'hesitations', severity: 3, title: 'The beat stalls', evidence: 'Paused 3 times.', moments: [8, 15.6] } as Finding],
      strengths: ['Even timing.'],
    } as Report
    const manifest = packManifest(report, [{ seconds: 8.4 }, { seconds: 70 }])

    expect(manifest).toMatchObject({ focus: 'playing', note: 'three months in', durationSeconds: 31, strengths: ['Even timing.'] })
    expect(manifest.findings).toEqual([{ id: 'hesitations', severity: 3, title: 'The beat stalls', evidence: 'Paused 3 times.', moments: [8, 15.6] }])
    expect(manifest.frames).toEqual([
      { file: 'frames/0m08.4s.jpg', seconds: 8.4, why: 'hesitations flagged at 0:08' },
      { file: 'frames/1m10.0s.jpg', seconds: 70, why: 'general view' },
    ])
  })
})
