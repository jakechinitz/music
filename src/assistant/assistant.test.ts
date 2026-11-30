import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { emptySong, songFromChart } from '@/song/create'
import { applyEdits } from '@/song/edits'
import { sceneAt } from '@/song/scenes'
import { locate } from '@/song/timeline'
import { describeSong, systemPrompt } from './prompts'
import { draftSchema, draftToEdits, revisionSchema, revisionToEdits, type Draft } from './schema'

const DRAFT: Draft = {
  reply: 'Here you go.',
  title: 'Example',
  artist: 'Someone',
  key: 'D',
  bpm: 96,
  beatsPerBar: 4,
  productionNotes: 'Dry verses, wide choruses.',
  baseEffects: [{ target: 'voice', effect: 'reverb', params: [{ name: 'mix', value: 0.15 }] }],
  sections: [
    { name: 'Verse', chart: 'D | G | D | A |', effects: [] },
    {
      name: 'Chorus',
      chart: 'G | D | A | D |',
      effects: [
        { target: 'voice', effect: 'harmony', params: [{ name: 'voice1', value: 'third-above' }], fromBar: null, toBar: null },
        { target: 'voice', effect: 'delay', params: [{ name: 'mix', value: 0.3 }], fromBar: 4, toBar: 4 },
      ],
    },
    { name: 'Chorus', chart: 'G | D | A | D |', effects: [{ target: 'instrument', effect: 'chorus', params: [], fromBar: null, toBar: null }] },
  ],
}

describe('model output → song', () => {
  it('builds a complete song from a draft', () => {
    const { song, problems } = applyEdits(emptySong(), draftToEdits(draftSchema.parse(DRAFT)))
    expect(problems).toEqual([])
    expect(song).toMatchObject({ title: 'Example', key: 'D', bpm: 96 })
    expect(song.sections.map((section) => section.id)).toEqual(['verse', 'chorus', 'chorus-2'])

    const at = (beat: number) => sceneAt(song, locate(song, beat))
    expect(at(0).voice).toMatchObject({ reverb: { mix: 0.15 } })
    expect(at(16).voice.harmony.voice1).toBe('third-above')
    expect(at(16).voice.delay).toBeUndefined()
    expect(at(28).voice.delay.mix).toBe(0.3)
    expect(at(32).instrument.chorus).toBeDefined()
    expect(at(32).voice.harmony).toBeUndefined()
  })

  it('turns a revision into edits, dropping nulls', () => {
    const edits = revisionToEdits(
      revisionSchema.parse({
        reply: 'Done.',
        edits: [
          { op: 'set_effect', where: { section: 'chorus', fromBar: null, toBar: null }, target: 'voice', effect: 'reverb', params: [{ name: 'mix', value: 0.4 }] },
          { op: 'set_song', title: null, artist: null, key: null, bpm: 100, beatsPerBar: null, productionNotes: null },
        ],
      }),
    )
    expect(edits).toEqual([
      { op: 'set_effect', where: { section: 'chorus' }, target: 'voice', effect: 'reverb', params: { mix: 0.4 } },
      { op: 'set_song', bpm: 100 },
    ])
  })

  it('has schemas that convert to JSON Schema for the API', () => {
    for (const schema of [draftSchema, revisionSchema]) {
      expect(z.toJSONSchema(schema)).toMatchObject({ type: 'object' })
    }
  })
})

describe('prompts', () => {
  it('lists every effect and warns about a shared microphone', () => {
    const prompt = systemPrompt('shared')
    for (const id of ['reverb', 'harmony', 'overdrive', 'delay']) expect(prompt).toContain(`- ${id} (`)
    expect(prompt).toContain('ONE microphone')
    expect(systemPrompt('separate')).not.toContain('ONE microphone')
  })

  it('describes a song with ids and charts', () => {
    const described = JSON.parse(describeSong(songFromChart('[Verse 1]\nG | D |\n[Chorus]\nC | G |')))
    expect(described.sections.map((section: { id: string }) => section.id)).toEqual(['verse-1', 'chorus'])
    expect(described.sections[0].chart).toBe('G | D |')
  })
})
