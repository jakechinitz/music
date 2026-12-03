import { describe, expect, it } from 'vitest'
import { DEMO_CHART, songFromChart } from './create'
import { applyEdits, BASE } from './edits'
import { importSongFile, songFileText, songToFile } from './file'
import { planSong } from './planner'
import { sceneAt } from './scenes'
import { locate, songBeats } from './timeline'

function designedSong() {
  const song = songFromChart(DEMO_CHART)
  return applyEdits(song, [
    ...planSong(song),
    { op: 'remove_effect', where: { section: 'intro' }, target: 'voice', effect: 'reverb' },
    { op: 'set_effect', where: { section: 'verse-2', fromBar: 15, toBar: 16 }, target: 'voice', effect: 'delay', params: { mix: 0.3 } },
  ]).song
}

describe('song files', () => {
  it('survive a round trip with every bar sounding the same', () => {
    const song = designedSong()
    const { song: again, problems } = importSongFile(songFileText(song), song)

    expect(problems).toEqual([])
    expect(again.id).toBe(song.id)
    expect(again.sections.map((section) => [section.id, section.bars])).toEqual(song.sections.map((section) => [section.id, section.bars]))
    for (let beat = 0; beat < songBeats(song); beat += song.beatsPerBar) {
      expect(sceneAt(again, locate(again, beat)), `beat ${beat}`).toEqual(sceneAt(song, locate(song, beat)))
    }
  })

  it('switch an inherited effect off with null', () => {
    const file = songToFile(designedSong())
    expect(file.sections[0].sound?.voice?.reverb).toBeNull()
  })

  it('import from a chat reply with words and a code block around the file', () => {
    const reply = `Here is the song set up. I kept the verses dry.

\`\`\`json
{
  "format": "music-song",
  "version": 1,
  "title": "Test",
  "artist": "Someone",
  "key": "D",
  "bpm": 90,
  "beatsPerBar": 4,
  "sound": { "voice": { "reverb": { "mix": 0.2 } } },
  "sections": [
    { "name": "Verse", "chart": "D | G | D | A |" },
    { "name": "Chorus", "chart": "G | D | A | D |", "sound": { "voice": { "harmony": { "voice1": "third-above" } } },
      "moments": [ { "fromBar": 4, "toBar": 4, "sound": { "voice": { "delay": { "mix": 0.35 } } } } ] }
  ]
}
\`\`\`

Import it with "Paste Claude's reply".`
    const { song, problems } = importSongFile(reply)
    expect(problems).toEqual([])
    expect(song).toMatchObject({ title: 'Test', key: 'D', bpm: 90 })
    const at = (beat: number) => sceneAt(song, locate(song, beat))
    expect(at(0).voice.reverb.mix).toBe(0.2)
    expect(at(16).voice.harmony.voice1).toBe('third-above')
    expect(at(28).voice.delay.mix).toBe(0.35)
    expect(at(16).voice.delay).toBeUndefined()
  })

  it('apply what it can and explain the rest', () => {
    const { song, problems } = importSongFile(
      JSON.stringify({
        title: 'Rough',
        sound: { voice: { reverb: { mix: 5 } }, drums: { reverb: {} }, instrument: { warpdrive: {} } },
        sections: [{ name: 'Verse', chart: 'C | G |', moments: [{ fromBar: 3, toBar: 9, sound: { voice: { delay: {} } } }] }],
      }),
    )
    expect(song.baseScene.voice?.reverb).toEqual({ mix: 1 })
    expect(problems).toHaveLength(3)
  })

  it('refuse text with no song in it', () => {
    expect(() => importSongFile('Sorry, I could not find that song.')).toThrow(/No song file found/)
    expect(() => importSongFile('{"sections": []}')).toThrow(/no sections/)
  })

  it('keep what a song file does not carry when updating a song', () => {
    const song = { ...designedSong(), reference: { fileId: 'f', fileName: 'record.mp3', matchQuality: 0.8, sections: {} } }
    const { song: updated } = importSongFile(songFileText({ ...song, title: 'Renamed' }), song)
    expect(updated.reference?.fileName).toBe('record.mp3')
    expect(updated.title).toBe('Renamed')
    expect(updated.baseScene).toEqual(song.baseScene)
    expect(BASE).toBe('base')
  })
})
