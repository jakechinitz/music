import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { guitar } from './guitar'
import { learningPathMarkdown } from './markdown'

const SKILL_COPY = fileURLToPath(new URL('../../../skills/acoustic-guitar-coach/references/learning-path.md', import.meta.url))

describe('the guitar skill for the Claude app', () => {
  it('carries the current guitar curriculum', () => {
    const expected = learningPathMarkdown(guitar)
    if (process.env.UPDATE_SKILLS) writeFileSync(SKILL_COPY, expected)
    // If this fails: run `UPDATE_SKILLS=1 npx vitest run src/learn`, then `python skills/package.py`.
    expect(readFileSync(SKILL_COPY, 'utf8')).toBe(expected)
  })
})
