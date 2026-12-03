import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { songFileGuide } from './handoffMessage'

const SKILL_COPY = fileURLToPath(new URL('../../skills/song-designer/references/song-file.md', import.meta.url))

describe('the song-designer skill for the Claude app', () => {
  it('carries the current song file format and effect list', () => {
    const expected = songFileGuide()
    if (process.env.UPDATE_SKILLS) writeFileSync(SKILL_COPY, expected)
    // If this fails: run `UPDATE_SKILLS=1 npx vitest run src/assistant`, then `python skills/package.py`.
    expect(readFileSync(SKILL_COPY, 'utf8')).toBe(expected)
  })
})
