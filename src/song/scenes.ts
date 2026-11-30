import { defaultParams, findEffect, TARGETS, type ParamValues } from '@/audio/effects'
import type { RackSettings } from '@/audio/rack'
import type { Scene, Song, SongLocation, Where } from './types'

/** The section name that means "the whole song" in a `Where`. */
export const BASE = 'base'

/** Layers scenes on top of each other; later scenes win. See `Scene` for the rules. */
export function mergeScenes(...scenes: Scene[]): Scene {
  const merged: Scene = {}
  for (const scene of scenes) {
    for (const target of TARGETS) {
      const strip = scene[target]
      if (!strip) continue
      const mergedStrip = (merged[target] ??= {})
      for (const [effectId, params] of Object.entries(strip)) {
        const beneath = mergedStrip[effectId]
        mergedStrip[effectId] = params === null ? null : { ...(beneath ?? {}), ...params }
      }
    }
  }
  return merged
}

/** The scene layers in force at a location: base, then section, then any cues covering the bar. */
export function sceneLayersAt(song: Song, location: SongLocation | null): Scene[] {
  const section = location && song.sections[location.sectionIndex]
  if (!section) return [song.baseScene]
  const cues = section.cues.filter((cue) => location.bar >= cue.fromBar && location.bar <= cue.toBar)
  return [song.baseScene, section.scene, ...cues.map((cue) => cue.scene)]
}

/**
 * The scene a `Where` points at and the layers beneath it, for showing in an
 * editor. A bar range that has no cue yet is reported with an empty scene.
 */
export function layersFor(song: Song, where: Where): { own: Scene; beneath: Scene[] } {
  if (where.section === BASE) return { own: song.baseScene, beneath: [] }
  const section = song.sections.find((candidate) => candidate.id === where.section)
  if (!section) return { own: {}, beneath: [song.baseScene] }
  if (where.fromBar === undefined) return { own: section.scene, beneath: [song.baseScene] }
  const cue = section.cues.find((candidate) => candidate.fromBar === where.fromBar && candidate.toBar === where.toBar)
  return { own: cue?.scene ?? {}, beneath: [song.baseScene, section.scene] }
}

/** Turns layered scenes into concrete settings for the effect rack, with defaults filled in. */
export function resolveScene(...layers: Scene[]): RackSettings {
  const merged = mergeScenes(...layers)
  const settings: RackSettings = { voice: {}, instrument: {}, master: {} }
  for (const target of TARGETS) {
    for (const [effectId, params] of Object.entries(merged[target] ?? {})) {
      const effect = findEffect(effectId)
      if (params === null || !effect?.targets.includes(target)) continue
      settings[target][effectId] = { ...defaultParams(effect), ...params }
    }
  }
  return settings
}

export function sceneAt(song: Song, location: SongLocation | null): RackSettings {
  return resolveScene(...sceneLayersAt(song, location))
}

/** True when a scene changes nothing. */
export function isEmptyScene(scene: Scene): boolean {
  return TARGETS.every((target) => Object.keys(scene[target] ?? {}).length === 0)
}

/** Short human summary of one effect's settings, e.g. "third-above · 50%". */
export function describeParams(effectId: string, params: ParamValues): string {
  const effect = findEffect(effectId)
  if (!effect) return ''
  return Object.entries(effect.params)
    .filter(([name]) => name in params)
    .map(([name, spec]) => {
      const value = params[name]
      if (spec.kind === 'choice') return spec.options.find((option) => option.value === value)?.label ?? String(value)
      return `${spec.label.toLowerCase()} ${formatParam(value as number, spec.unit)}`
    })
    .join(' · ')
}

export function formatParam(value: number, unit?: string): string {
  if (unit) return `${Number(value.toFixed(1))} ${unit}`
  return `${Math.round(value * 100)}%`
}
