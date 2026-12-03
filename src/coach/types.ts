import type { RhythmMeasures } from '@/shared/analysis/rhythm'
import type { TuningMeasures } from '@/shared/analysis/tuning'
import type { VoiceMeasures } from '@/shared/analysis/voice'

/** What the recording is of, which decides what gets analysed. */
export type Focus = 'singing' | 'playing' | 'both'
export type Instrument = 'guitar' | 'piano'

export interface Measures {
  voice: VoiceMeasures | null
  rhythm: RhythmMeasures | null
  tuning: TuningMeasures | null
}

/** One thing to fix, explained the way a teacher would. */
export interface Finding {
  id: string
  /** 3 = fix this first, 1 = polish. */
  severity: 1 | 2 | 3
  title: string
  /** What was measured, with numbers. */
  evidence: string
  /** Seconds into the recording where it can be heard. */
  moments: number[]
  /** Why this usually happens — the technique or habit behind the sound. */
  cause: string
  /** What to do differently, as concrete steps. */
  fixes: string[]
  /** A picture that makes the fix click. */
  analogy: string
  drill: Drill
}

/** A short, specific thing to practise until it works. */
export interface Drill {
  title: string
  minutes: number
  steps: string[]
  /** How you know you have got it. */
  goal: string
}

/** A teacher's personal reading of a check-up, written by the assistant. */
export interface CoachRead {
  summary: string
  /** What the video showed about posture and hands; absent for audio-only check-ups. */
  seen?: string | null
  /** Moments of the video (seconds) the assistant was shown as still frames. */
  watched?: number[]
  priorities: Priority[]
  /** Written in a Claude chat and pasted back, rather than fetched through the API. */
  fromChat?: boolean
}

/** One thing the teacher's read says to work on. */
export interface Priority extends Omit<Finding, 'id' | 'severity' | 'moments'> {
  /** The measured finding this is about, when it is about one. */
  findingId?: string | null
  /** A lesson that shows the fix. */
  watch?: { title: string; url: string } | null
}

/** One recording and everything that was found in it. */
export interface Report {
  id: string
  createdAt: string
  name: string
  focus: Focus
  instrument: Instrument
  /** The recording in the file store. Absent when the check-up was done in the Claude app and only its review came back. */
  fileId?: string
  /** The recording has a picture as well as sound. */
  hasVideo: boolean
  durationSeconds: number
  /** What the player said they were working on. */
  note: string
  measures: Measures
  findings: Finding[]
  strengths: string[]
  /** Ids of findings whose drill has been practised. */
  practised: string[]
  coachRead?: CoachRead
}
