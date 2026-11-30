import type { ParamValues, Target } from '@/audio/effects'

/**
 * A song as this app understands it: its structure (sections, bars, chords)
 * and what the production should sound like at each point (scenes).
 * Everything is plain JSON so songs can be saved, exported and edited by hand.
 */
export interface Song {
  id: string
  title: string
  artist: string
  /** "G", "F#m" … */
  key: string
  bpm: number
  beatsPerBar: number
  /** What the finished record sounds like, in words. Written by the assistant or the user. */
  productionNotes: string
  /** The sound that applies everywhere unless a section says otherwise. */
  baseScene: Scene
  sections: Section[]
  /** Analysis of the studio recording, when one has been uploaded. */
  reference?: ReferenceInfo
  updatedAt: string
}

export interface Section {
  /** Stable handle such as "verse-1"; edits refer to sections by this. */
  id: string
  name: string
  /** Each bar is the list of chords played in it, evenly spaced. */
  bars: Bar[]
  /** Changes to the base scene while this section plays. */
  scene: Scene
  /** Changes that last only part of the section. */
  cues: Cue[]
}

export type Bar = string[]

export interface Cue {
  /** First and last bar of the cue within its section, counting from 1. */
  fromBar: number
  toBar: number
  scene: Scene
}

/**
 * Effect settings layered on top of whatever is beneath them:
 *   - an effect with params switches it on (unlisted params keep their defaults or inherited values)
 *   - an effect set to null switches it off
 *   - an effect that is not mentioned is inherited unchanged
 */
export type Scene = Partial<Record<Target, SceneStrip>>
export type SceneStrip = Record<string, ParamValues | null>

export interface ReferenceInfo {
  /** Id of the uploaded recording in the file store. */
  fileId: string
  fileName: string
  /** 0..1 — how well the recording matched the chart. Below ~0.5 the timings are doubtful. */
  matchQuality: number
  /** How each section of the recording sounds, relative to the whole track. */
  sections: Record<string, SectionProfile>
}

export interface SectionProfile {
  /** Seconds into the recording where the section starts and ends. */
  startSeconds: number
  endSeconds: number
  /** Loudness relative to the whole song, in dB. Positive = louder than average. */
  loudnessDb: number
  /** Brightness relative to the whole song: 1 = average, above 1 = brighter. */
  brightness: number
  /** Stereo width, 0 (mono) to about 1 (very wide). */
  width: number
}

/** Which part of a song some effect settings belong to. */
export interface Where {
  /** A section id, or BASE for the sound of the whole song. */
  section: string
  /** Limit to these bars of the section (counting from 1, inclusive). */
  fromBar?: number
  toBar?: number
}

/** Where in a song something happens. */
export interface SongLocation {
  sectionIndex: number
  /** Bar within the section, counting from 1. */
  bar: number
  /** Beat within the bar, counting from 0; fractional while moving. */
  beat: number
  chord: string
}
