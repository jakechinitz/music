import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { reviewGuide } from './reviewFile'

const SKILL_COPY = fileURLToPath(new URL('../../skills/shared/references/review-file.md', import.meta.url))

describe('the coaching skills for the Claude app', () => {
  it('carry the current review file format', () => {
    const expected = reviewGuide()
    if (process.env.UPDATE_SKILLS) writeFileSync(SKILL_COPY, expected)
    // If this fails: run `UPDATE_SKILLS=1 npx vitest run src/coach`, then `python skills/package.py`.
    expect(readFileSync(SKILL_COPY, 'utf8')).toBe(expected)
  })
})
