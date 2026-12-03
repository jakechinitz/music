import type { SkillCheck } from '../checks/types'

export type Instrument = 'guitar' | 'piano'

/** One short, repeatable exercise. `minutes` is its length in a 5-minute daily practice. */
export interface Drill {
  id: string
  title: string
  minutes: number
  /** Exact instructions, written so they can be followed without a teacher. */
  how: string
}

export interface Skill {
  id: string
  title: string
  summary: string
  /** 1-based index into the curriculum's `stages`. */
  stage: number
  /** Skills that must be mastered before this one unlocks. */
  requires: string[]
  /** What to learn, in order. */
  steps: string[]
  drills: Drill[]
  /** "You've got it when…" — the test for marking the skill mastered. */
  checkpoint: string
  /** The checkpoint as tests the microphone can judge, for skills where sound can show it. */
  checks?: SkillCheck[]
  /** Minutes a first, focused pass through the steps takes (before drilling). */
  learnMinutes: number
}

export interface Curriculum {
  instrument: Instrument
  title: string
  /** Stage names, in order. A skill's `stage` of 1 means the first name. */
  stages: string[]
  skills: Skill[]
}

export type ResourceKind = 'video' | 'course' | 'article' | 'book' | 'tool'

export interface Resource {
  title: string
  url: string
  source: string
  kind: ResourceKind
  why: string
}
