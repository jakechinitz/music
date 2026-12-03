import { TARGETS, type ParamValue } from '@/audio/effects'
import { slugify } from '@/shared/format'
import { formatBars, uniqueId } from './chart'
import { emptySong } from './create'
import { applyEdits, BASE, type SongEdit } from './edits'
import { isEmptyScene } from './scenes'
import type { Scene, Song, Where } from './types'

/**
 * A song as a plain, readable file: its structure, chords and sound. It is
 * what moves a song between the app and anywhere else — a backup, another
 * device, or a Claude chat that sets the song up or edits it.
 *
 *   {
 *     "format": "music-song", "version": 1,
 *     "title": "…", "artist": "…", "key": "G", "bpm": 96, "beatsPerBar": 4,
 *     "productionNotes": "…",
 *     "sound": { "voice": { "reverb": { "mix": 0.15 } } },          // the whole song
 *     "sections": [
 *       { "name": "Chorus 1", "chart": "C | G | D | % |",
 *         "sound": { "voice": { "harmony": { "voice1": "third-above" } } },
 *         "moments": [ { "fromBar": 4, "toBar": 4, "sound": { "voice": { "delay": { "mix": 0.3 } } } } ] }
 *     ]
 *   }
 *
 * In a "sound", each path (voice, instrument, master) maps effect ids to their
 * settings. An effect set to null is switched off there; one not mentioned
 * carries on from the layer above. Settings left out keep their defaults.
 */
export const SONG_FILE_FORMAT = 'music-song'
export const SONG_FILE_VERSION = 1

type SoundFile = Partial<Record<string, Record<string, Record<string, ParamValue> | null>>>

export interface SongFile {
  format: typeof SONG_FILE_FORMAT
  version: number
  /** Present when the file came from the app, so importing it updates that song. */
  id?: string
  title: string
  artist: string
  key: string
  bpm: number
  beatsPerBar: number
  productionNotes: string
  sound: SoundFile
  sections: {
    name: string
    chart: string
    sound?: SoundFile
    moments?: { fromBar: number; toBar: number; sound: SoundFile }[]
  }[]
}

export function songToFile(song: Song): SongFile {
  return {
    format: SONG_FILE_FORMAT,
    version: SONG_FILE_VERSION,
    id: song.id,
    title: song.title,
    artist: song.artist,
    key: song.key,
    bpm: song.bpm,
    beatsPerBar: song.beatsPerBar,
    productionNotes: song.productionNotes,
    sound: pruneScene(song.baseScene),
    sections: song.sections.map((section) => ({
      name: section.name,
      chart: formatBars(section.bars),
      ...(isEmptyScene(section.scene) ? {} : { sound: pruneScene(section.scene) }),
      ...(section.cues.length === 0
        ? {}
        : { moments: section.cues.map((cue) => ({ fromBar: cue.fromBar, toBar: cue.toBar, sound: pruneScene(cue.scene) })) }),
    })),
  }
}

export function songFileText(song: Song): string {
  return JSON.stringify(songToFile(song), null, 2) + '\n'
}

export interface ImportResult {
  song: Song
  /** Parts of the file that could not be used, in plain words. Everything else was applied. */
  problems: string[]
}

/**
 * Reads a song file, or a whole chat reply that contains one, into a song.
 * Pass `existing` to update that song in place (keeping its id, recording
 * analysis and takes); otherwise a new song is made. Throws with a readable
 * message when the text holds no usable song.
 */
export function importSongFile(text: string, existing?: Song): ImportResult {
  const file = readFile(text)
  const base = existing ?? emptySong()
  const fresh: Song = { ...emptySong(), id: base.id, reference: base.reference }
  const { song, problems } = applyEdits(fresh, fileToEdits(file))
  if (song.sections.length === 0) throw new Error('The song file has no sections with chords in it.')
  return { song, problems }
}

/** Finds the song in the text, which may be a bare file or a chat reply with a code block around it. */
function readFile(text: string): SongFile {
  const candidates = [text, ...[...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((match) => match[1])]
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1))

  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate.trim())
      if (value && typeof value === 'object' && Array.isArray(value.sections)) return normalise(value)
    } catch {
      // Not this one; try the next candidate.
    }
  }
  throw new Error('No song file found. Paste the whole reply, or the block that starts with { and has "sections" in it.')
}

/** Fills in anything missing with a sensible value, so a hand-written or slightly off file still imports. */
function normalise(raw: Record<string, unknown>): SongFile {
  const text = (value: unknown, fallback: string) => (typeof value === 'string' && value.trim() ? value.trim() : fallback)
  const count = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
  const sections = (raw.sections as Record<string, unknown>[]).filter((section) => section && typeof section === 'object')
  return {
    format: SONG_FILE_FORMAT,
    version: count(raw.version, SONG_FILE_VERSION),
    title: text(raw.title, 'Untitled song'),
    artist: text(raw.artist, ''),
    key: text(raw.key, 'C'),
    bpm: count(raw.bpm, 100),
    beatsPerBar: count(raw.beatsPerBar, 4),
    productionNotes: text(raw.productionNotes, ''),
    sound: asSound(raw.sound),
    sections: sections.map((section, index) => ({
      name: text(section.name, `Section ${index + 1}`),
      chart: text(section.chart, ''),
      sound: asSound(section.sound),
      moments: Array.isArray(section.moments)
        ? (section.moments as Record<string, unknown>[]).map((moment) => ({
            fromBar: count(moment?.fromBar, 1),
            toBar: count(moment?.toBar, count(moment?.fromBar, 1)),
            sound: asSound(moment?.sound),
          }))
        : [],
    })),
  }
}

function asSound(value: unknown): SoundFile {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as SoundFile) : {}
}

/** A file becomes ordinary edits, so it is validated exactly like any other change to a song. */
function fileToEdits(file: SongFile): SongEdit[] {
  const edits: SongEdit[] = [
    {
      op: 'set_song',
      title: file.title,
      artist: file.artist,
      key: file.key,
      bpm: file.bpm,
      beatsPerBar: file.beatsPerBar,
      productionNotes: file.productionNotes,
    },
    ...soundEdits(file.sound, { section: BASE }),
  ]
  const used = new Set<string>()
  for (const section of file.sections) {
    // Mirrors how `add_section` names ids, so the sound below lands on the right section.
    const id = uniqueId(slugify(section.name), used)
    edits.push({ op: 'add_section', name: section.name, chart: section.chart })
    edits.push(...soundEdits(section.sound ?? {}, { section: id }))
    for (const moment of section.moments ?? []) {
      edits.push(...soundEdits(moment.sound, { section: id, fromBar: moment.fromBar, toBar: moment.toBar }))
    }
  }
  return edits
}

function soundEdits(sound: SoundFile, where: Where): SongEdit[] {
  const edits: SongEdit[] = []
  for (const [target, strip] of Object.entries(sound)) {
    if (!strip || typeof strip !== 'object') continue
    const path = TARGETS.find((candidate) => candidate === target)
    for (const [effect, params] of Object.entries(strip)) {
      // An unknown path is still sent on, so the problem is reported rather than silently dropped.
      const editTarget = path ?? (target as (typeof TARGETS)[number])
      edits.push(
        params === null
          ? { op: 'remove_effect', where, target: editTarget, effect }
          : { op: 'set_effect', where, target: editTarget, effect, params: typeof params === 'object' ? params : {} },
      )
    }
  }
  return edits
}

/** A scene without empty paths, for a tidy file. */
function pruneScene(scene: Scene): SoundFile {
  const pruned: SoundFile = {}
  for (const target of TARGETS) {
    const strip = scene[target]
    if (strip && Object.keys(strip).length > 0) pruned[target] = strip
  }
  return pruned
}
