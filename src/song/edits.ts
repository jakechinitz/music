import { findEffect, sanitizeParams, type ParamValues, type Target } from '@/audio/effects'
import { slugify } from '@/shared/format'
import { parseBars, uniqueId } from './chart'
import { BASE, isEmptyScene, mergeScenes } from './scenes'
import type { Scene, Section, Song, Where } from './types'

/**
 * Every change to a song is one of these edits. The sliders, the chart editor,
 * the automatic first pass and the assistant all produce the same edits and go
 * through `applyEdits`, so there is exactly one place where a song is changed
 * and validated.
 */
export type SongEdit =
  | { op: 'set_effect'; where: Where; target: Target; effect: string; params: ParamValues }
  | { op: 'remove_effect'; where: Where; target: Target; effect: string }
  /** Forgets what this place says about an effect, so it follows the layer beneath again. */
  | { op: 'reset_effect'; where: Where; target: Target; effect: string }
  | { op: 'set_song'; title?: string; artist?: string; key?: string; bpm?: number; beatsPerBar?: number; productionNotes?: string }
  | { op: 'add_section'; name: string; chart: string; after?: string; copyEffectsFrom?: string }
  | { op: 'set_section'; section: string; name?: string; chart?: string }
  | { op: 'remove_section'; section: string }

export { BASE }
export type { Where }

export interface EditResult {
  song: Song
  /** Edits that could not be applied, explained in plain words. */
  problems: string[]
}

export function applyEdits(song: Song, edits: SongEdit[]): EditResult {
  const draft = structuredClone(song)
  const problems: string[] = []
  for (const edit of edits) {
    const problem = applyEdit(draft, edit)
    if (problem) problems.push(problem)
  }
  draft.updatedAt = new Date().toISOString()
  return { song: draft, problems }
}

/** Mutates `song`. Returns a description of the problem if the edit is invalid. */
function applyEdit(song: Song, edit: SongEdit): string | null {
  switch (edit.op) {
    case 'set_effect':
    case 'remove_effect':
    case 'reset_effect':
      return editEffect(song, edit)

    case 'set_song': {
      if (edit.title !== undefined) song.title = edit.title
      if (edit.artist !== undefined) song.artist = edit.artist
      if (edit.key !== undefined) song.key = edit.key
      if (edit.productionNotes !== undefined) song.productionNotes = edit.productionNotes
      if (edit.beatsPerBar !== undefined) {
        if (!(edit.beatsPerBar >= 1 && edit.beatsPerBar <= 12)) return `${edit.beatsPerBar} beats per bar is not supported.`
        song.beatsPerBar = Math.round(edit.beatsPerBar)
      }
      if (edit.bpm !== undefined) {
        if (!(edit.bpm >= 30 && edit.bpm <= 300)) return `Tempo ${edit.bpm} is outside 30–300 bpm.`
        song.bpm = edit.bpm
      }
      return null
    }

    case 'add_section': {
      const bars = parseBars(edit.chart)
      if (bars.length === 0) return `Section "${edit.name}" has no bars.`
      const source = edit.copyEffectsFrom ? findSection(song, edit.copyEffectsFrom) : undefined
      const section: Section = {
        id: uniqueId(slugify(edit.name), new Set(song.sections.map((s) => s.id))),
        name: edit.name,
        bars,
        scene: structuredClone(source?.scene ?? {}),
        cues: structuredClone(source?.cues ?? []).filter((cue) => cue.fromBar <= bars.length),
      }
      const afterIndex = edit.after ? song.sections.findIndex((s) => s.id === edit.after) : -1
      if (edit.after && afterIndex < 0) return unknownSection(song, edit.after)
      song.sections.splice(edit.after ? afterIndex + 1 : song.sections.length, 0, section)
      return null
    }

    case 'set_section': {
      const section = findSection(song, edit.section)
      if (!section) return unknownSection(song, edit.section)
      if (edit.name !== undefined) section.name = edit.name
      if (edit.chart !== undefined) {
        const bars = parseBars(edit.chart)
        if (bars.length === 0) return `The new chords for "${section.name}" contain no bars.`
        section.bars = bars
        section.cues = section.cues.filter((cue) => cue.fromBar <= bars.length)
      }
      return null
    }

    case 'remove_section': {
      const index = song.sections.findIndex((section) => section.id === edit.section)
      if (index < 0) return unknownSection(song, edit.section)
      song.sections.splice(index, 1)
      return null
    }
  }
}

function editEffect(song: Song, edit: Extract<SongEdit, { op: 'set_effect' | 'remove_effect' | 'reset_effect' }>): string | null {
  const effect = findEffect(edit.effect)
  if (!effect) return `There is no effect called "${edit.effect}".`
  if (!effect.targets.includes(edit.target)) return `${effect.label} cannot be used on the ${edit.target}.`

  const place = findScene(song, edit.where)
  if (typeof place === 'string') return place

  const strip = (place.scene[edit.target] ??= {})
  if (edit.op === 'set_effect') {
    strip[effect.id] = { ...(strip[effect.id] ?? {}), ...sanitizeParams(effect, edit.params) }
  } else if (edit.op === 'remove_effect' && mergeScenes(...place.beneath)[edit.target]?.[effect.id]) {
    // The effect is switched on by a layer underneath, so this layer must switch it off explicitly.
    strip[effect.id] = null
  } else {
    delete strip[effect.id]
  }

  place.section?.cues.splice(0, Infinity, ...place.section.cues.filter((cue) => !isEmptyScene(cue.scene)))
  return null
}

/** Finds (creating a cue if needed) the scene an edit targets, and the layers beneath it. */
function findScene(song: Song, where: Where): { scene: Scene; beneath: Scene[]; section?: Section } | string {
  if (where.section === BASE) return { scene: song.baseScene, beneath: [] }

  const section = findSection(song, where.section)
  if (!section) return unknownSection(song, where.section)
  if (where.fromBar === undefined && where.toBar === undefined) {
    return { scene: section.scene, beneath: [song.baseScene], section }
  }

  const fromBar = where.fromBar ?? 1
  const toBar = where.toBar ?? section.bars.length
  if (fromBar < 1 || toBar > section.bars.length || fromBar > toBar) {
    return `Bars ${fromBar}–${toBar} do not exist in "${section.name}" (it has ${section.bars.length} bars).`
  }
  let cue = section.cues.find((candidate) => candidate.fromBar === fromBar && candidate.toBar === toBar)
  if (!cue) {
    cue = { fromBar, toBar, scene: {} }
    section.cues.push(cue)
    section.cues.sort((a, b) => a.fromBar - b.fromBar)
  }
  return { scene: cue.scene, beneath: [song.baseScene, section.scene], section }
}

function findSection(song: Song, id: string): Section | undefined {
  return song.sections.find((section) => section.id === id)
}

function unknownSection(song: Song, id: string): string {
  return `There is no section "${id}". Sections are: ${song.sections.map((section) => section.id).join(', ')}.`
}

/** One line describing an edit, for showing what the assistant changed. */
export function describeEdit(song: Song, edit: SongEdit): string {
  const sectionName = (id: string) => (id === BASE ? 'whole song' : (findSection(song, id)?.name ?? id))
  const place = (where: Where) =>
    where.fromBar === undefined ? sectionName(where.section) : `${sectionName(where.section)}, bars ${where.fromBar}–${where.toBar ?? '…'}`

  switch (edit.op) {
    case 'set_effect': {
      const settings = Object.entries(edit.params).map(([name, value]) => `${name} ${value}`)
      return `${place(edit.where)}: ${edit.target} ${findEffect(edit.effect)?.label ?? edit.effect}${settings.length ? ` (${settings.join(', ')})` : ''}`
    }
    case 'remove_effect':
      return `${place(edit.where)}: ${edit.target} ${findEffect(edit.effect)?.label ?? edit.effect} off`
    case 'reset_effect':
      return `${place(edit.where)}: ${edit.target} ${findEffect(edit.effect)?.label ?? edit.effect} back to inherited`
    case 'set_song':
      return `Song details: ${Object.keys(edit).filter((key) => key !== 'op').join(', ')}`
    case 'add_section':
      return `Added section "${edit.name}"`
    case 'set_section':
      return `Changed section "${sectionName(edit.section)}"`
    case 'remove_section':
      return `Removed section "${sectionName(edit.section)}"`
  }
}
