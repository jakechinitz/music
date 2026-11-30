import { z } from 'zod'
import { effects, TARGETS, type ParamValues } from '@/audio/effects'
import { slugify } from '@/shared/format'
import { uniqueId } from '@/song/chart'
import { BASE, type SongEdit, type Where } from '@/song/edits'

/**
 * The shapes the model must answer in, and their translation into `SongEdit`s.
 * Optional fields are nullable rather than omitted because structured-output
 * schemas require every property to be present.
 */

const effectIds = effects.map((effect) => effect.id) as [string, ...string[]]

const params = z
  .array(z.object({ name: z.string(), value: z.union([z.number(), z.string()]) }))
  .describe('Parameter values to set. Omitted parameters keep their current or default value.')

const where = z.object({
  section: z.string().describe(`A section id from the song, or "${BASE}" for the sound of the whole song.`),
  fromBar: z.number().int().nullable().describe('First bar (from 1) if the change covers only part of the section, else null.'),
  toBar: z.number().int().nullable().describe('Last bar, inclusive, or null.'),
})

const edit = z.discriminatedUnion('op', [
  z.object({ op: z.literal('set_effect'), where, target: z.enum(TARGETS), effect: z.enum(effectIds), params }),
  z.object({ op: z.literal('remove_effect'), where, target: z.enum(TARGETS), effect: z.enum(effectIds) }),
  z.object({
    op: z.literal('set_song'),
    title: z.string().nullable(),
    artist: z.string().nullable(),
    key: z.string().nullable(),
    bpm: z.number().nullable(),
    beatsPerBar: z.number().int().nullable(),
    productionNotes: z.string().nullable(),
  }),
  z.object({
    op: z.literal('add_section'),
    name: z.string(),
    chart: z.string().describe('Bars as chord text, e.g. "G | D | Em | C |"'),
    after: z.string().nullable().describe('Id of the section it follows, or null to add at the end.'),
    copyEffectsFrom: z.string().nullable().describe('Id of a section whose effects it should start with, or null.'),
  }),
  z.object({
    op: z.literal('set_section'),
    section: z.string(),
    name: z.string().nullable(),
    chart: z.string().nullable(),
  }),
  z.object({ op: z.literal('remove_section'), section: z.string() }),
])

/** The answer to "change this song like so". */
export const revisionSchema = z.object({
  reply: z.string().describe('One or two sentences to the musician saying what you changed and why, or answering their question.'),
  edits: z.array(edit),
})

const placedEffect = z.object({
  target: z.enum(TARGETS),
  effect: z.enum(effectIds),
  params,
  fromBar: z.number().int().nullable().describe('First bar (from 1) if only part of the section, else null.'),
  toBar: z.number().int().nullable(),
})

/** The answer to "set this song up from scratch". */
export const draftSchema = z.object({
  reply: z.string().describe('Two or three sentences to the musician: how well you know this recording and the idea behind your choices.'),
  title: z.string(),
  artist: z.string(),
  key: z.string().describe('e.g. "G" or "F#m"'),
  bpm: z.number(),
  beatsPerBar: z.number().int(),
  productionNotes: z.string().describe('What the studio recording sounds like, section by section, in a short paragraph.'),
  baseEffects: z.array(placedEffect.omit({ fromBar: true, toBar: true })).describe('The sound that applies to the whole song.'),
  sections: z.array(
    z.object({
      name: z.string().describe('Unique, e.g. "Verse 1", "Chorus 2".'),
      chart: z.string().describe('Bars as chord text, e.g. "G | D | Em C | % |"'),
      effects: z.array(placedEffect).describe('Only what differs from the base sound in this section.'),
    }),
  ),
})

export type Revision = z.infer<typeof revisionSchema>
export type Draft = z.infer<typeof draftSchema>

export function revisionToEdits(revision: Revision): SongEdit[] {
  return revision.edits.map((raw): SongEdit => {
    switch (raw.op) {
      case 'set_effect':
        return { ...raw, where: toWhere(raw.where), params: toParams(raw.params) }
      case 'remove_effect':
        return { ...raw, where: toWhere(raw.where) }
      default:
        return dropNulls(raw) as SongEdit
    }
  })
}

/** A draft becomes ordinary edits: describe the song, add each section, then place the effects. */
export function draftToEdits(draft: Draft): SongEdit[] {
  const used = new Set<string>()
  const edits: SongEdit[] = [
    {
      op: 'set_song',
      title: draft.title,
      artist: draft.artist,
      key: draft.key,
      bpm: draft.bpm,
      beatsPerBar: draft.beatsPerBar,
      productionNotes: draft.productionNotes,
    },
    ...draft.baseEffects.map(
      (placed): SongEdit => ({ op: 'set_effect', where: { section: BASE }, target: placed.target, effect: placed.effect, params: toParams(placed.params) }),
    ),
  ]
  for (const section of draft.sections) {
    // Mirrors how `add_section` names ids, so the effects below land on the right section.
    const id = uniqueId(slugify(section.name), used)
    edits.push({ op: 'add_section', name: section.name, chart: section.chart })
    for (const placed of section.effects) {
      const range = toWhere({ section: id, fromBar: placed.fromBar, toBar: placed.toBar })
      edits.push({ op: 'set_effect', where: range, target: placed.target, effect: placed.effect, params: toParams(placed.params) })
    }
  }
  return edits
}

function toWhere(raw: { section: string; fromBar: number | null; toBar: number | null }): Where {
  return raw.fromBar === null && raw.toBar === null
    ? { section: raw.section }
    : { section: raw.section, fromBar: raw.fromBar ?? undefined, toBar: raw.toBar ?? undefined }
}

function toParams(list: { name: string; value: number | string }[]): ParamValues {
  return Object.fromEntries(list.map(({ name, value }) => [name, value]))
}

function dropNulls<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null)) as Partial<T>
}
