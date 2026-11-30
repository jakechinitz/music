import { describe, expect, it } from 'vitest'
import { applyChart, formatChart, parseBars, parseChart } from './chart'
import { DEMO_CHART, songFromChart } from './create'
import { applyEdits, BASE } from './edits'
import { planSong } from './planner'
import { sceneAt } from './scenes'
import { chordsByBeat, locate, sectionStartBeats, songBeats } from './timeline'

const CHART = `title: Test Song
artist: Nobody
key: Am   bpm: 120   time: 4/4

[Verse]
Am | % | F C | G | x2

[Chorus]
C | G | Am | F |
`

describe('chart text', () => {
  it('reads headers, repeats and split bars', () => {
    const chart = parseChart(CHART)
    expect(chart).toMatchObject({ title: 'Test Song', artist: 'Nobody', key: 'Am', bpm: 120, beatsPerBar: 4 })
    expect(chart.sections.map((section) => section.bars.length)).toEqual([8, 4])
    expect(chart.sections[0].bars.slice(0, 4)).toEqual([['Am'], ['Am'], ['F', 'C'], ['G']])
  })

  it('carries "%" across lines', () => {
    expect(parseBars('G | D |\n% | C |')).toEqual([['G'], ['D'], ['D'], ['C']])
  })

  it('survives a round trip through text', () => {
    const song = songFromChart(CHART)
    const again = applyChart(song, parseChart(formatChart(song)))
    expect(again.sections).toEqual(song.sections)
    expect(again.bpm).toBe(120)
  })

  it('keeps a section\'s effects when its chords are edited', () => {
    const song = applyEdits(songFromChart(CHART), [
      { op: 'set_effect', where: { section: 'chorus' }, target: 'voice', effect: 'harmony', params: {} },
    ]).song
    const edited = applyChart(song, parseChart(CHART.replace('C | G | Am | F |', 'C | G | Am | F | C | G |')))
    expect(edited.sections[1].bars).toHaveLength(6)
    expect(edited.sections[1].scene.voice?.harmony).toBeDefined()
  })
})

describe('timeline', () => {
  const song = songFromChart(CHART)

  it('locates beats in sections and bars', () => {
    expect(songBeats(song)).toBe(48)
    expect(sectionStartBeats(song)).toEqual([0, 32])
    expect(locate(song, 0)).toMatchObject({ sectionIndex: 0, bar: 1, chord: 'Am' })
    expect(locate(song, 8)).toMatchObject({ bar: 3, chord: 'F' })
    expect(locate(song, 10.5)).toMatchObject({ bar: 3, chord: 'C' })
    expect(locate(song, 33)).toMatchObject({ sectionIndex: 1, bar: 1, beat: 1, chord: 'C' })
    expect(locate(song, 999)).toMatchObject({ sectionIndex: 1, bar: 4 })
  })

  it('lists the chord on every beat', () => {
    expect(chordsByBeat(song).slice(8, 12)).toEqual(['F', 'F', 'C', 'C'])
  })
})

describe('edits and scenes', () => {
  const song = songFromChart(CHART)
  const at = (edited: typeof song, beat: number) => sceneAt(edited, locate(edited, beat))

  it('layers base, section and cue settings', () => {
    const { song: edited, problems } = applyEdits(song, [
      { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'reverb', params: { mix: 0.2 } },
      { op: 'set_effect', where: { section: 'chorus' }, target: 'voice', effect: 'reverb', params: { mix: 0.5 } },
      { op: 'set_effect', where: { section: 'chorus', fromBar: 3, toBar: 4 }, target: 'voice', effect: 'delay', params: { mix: 0.4 } },
    ])
    expect(problems).toEqual([])
    expect(at(edited, 0).voice.reverb).toMatchObject({ mix: 0.2, size: 1.8 })
    expect(at(edited, 32).voice.reverb.mix).toBe(0.5)
    expect(at(edited, 32).voice.delay).toBeUndefined()
    expect(at(edited, 40).voice.delay.mix).toBe(0.4)
  })

  it('switches an inherited effect off for one section only', () => {
    const { song: edited } = applyEdits(song, [
      { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'reverb', params: {} },
      { op: 'remove_effect', where: { section: 'verse' }, target: 'voice', effect: 'reverb' },
    ])
    expect(at(edited, 0).voice.reverb).toBeUndefined()
    expect(at(edited, 32).voice.reverb).toBeDefined()
  })

  it('removes a cue once nothing is left in it', () => {
    const where = { section: 'verse', fromBar: 1, toBar: 2 }
    const { song: edited } = applyEdits(song, [
      { op: 'set_effect', where, target: 'instrument', effect: 'tremolo', params: {} },
      { op: 'remove_effect', where, target: 'instrument', effect: 'tremolo' },
    ])
    expect(edited.sections[0].cues).toEqual([])
  })

  it('explains invalid edits instead of applying them', () => {
    const { song: edited, problems } = applyEdits(song, [
      { op: 'set_effect', where: { section: 'nope' }, target: 'voice', effect: 'reverb', params: {} },
      { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'overdrive', params: {} },
      { op: 'set_effect', where: { section: 'chorus', fromBar: 3, toBar: 9 }, target: 'voice', effect: 'reverb', params: {} },
      { op: 'set_song', bpm: 9000 },
    ])
    expect(problems).toHaveLength(4)
    expect(edited.baseScene).toEqual({})
    expect(edited.bpm).toBe(120)
  })

  it('adds, changes and removes sections', () => {
    const { song: edited, problems } = applyEdits(song, [
      { op: 'add_section', name: 'Chorus', chart: 'C | G |', after: 'chorus', copyEffectsFrom: 'chorus' },
      { op: 'set_section', section: 'verse', name: 'Verse 1', chart: 'Am | G |' },
      { op: 'remove_section', section: 'chorus' },
    ])
    expect(problems).toEqual([])
    expect(edited.sections.map((section) => [section.id, section.name, section.bars.length])).toEqual([
      ['verse', 'Verse 1', 2],
      ['chorus-2', 'Chorus', 2],
    ])
  })
})

describe('first-pass planner', () => {
  it('produces only valid edits and gives choruses harmonies', () => {
    const song = songFromChart(CHART)
    const { song: planned, problems } = applyEdits(song, planSong(song))
    expect(problems).toEqual([])
    expect(sceneAt(planned, locate(planned, 32)).voice.harmony).toBeDefined()
    expect(sceneAt(planned, locate(planned, 0)).voice.harmony).toBeUndefined()
  })

  it('handles the demo song', () => {
    const song = songFromChart(DEMO_CHART)
    expect(song.beatsPerBar).toBe(3)
    expect(applyEdits(song, planSong(song)).problems).toEqual([])
  })
})
