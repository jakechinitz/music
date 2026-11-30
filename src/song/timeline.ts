import type { Section, Song, SongLocation } from './types'

/** Converting between "beats since the song started" and section/bar/beat. */

export function sectionBeats(section: Section, beatsPerBar: number): number {
  return section.bars.length * beatsPerBar
}

export function songBeats(song: Song): number {
  return song.sections.reduce((total, section) => total + sectionBeats(section, song.beatsPerBar), 0)
}

/** The beat on which each section starts. */
export function sectionStartBeats(song: Song): number[] {
  const starts: number[] = []
  let beat = 0
  for (const section of song.sections) {
    starts.push(beat)
    beat += sectionBeats(section, song.beatsPerBar)
  }
  return starts
}

/** Finds the section, bar and chord at a beat. Beats past the end land on the last bar. */
export function locate(song: Song, beat: number): SongLocation | null {
  if (song.sections.every((section) => section.bars.length === 0)) return null

  const clamped = Math.min(Math.max(beat, 0), Math.max(0, songBeats(song) - 1e-6))
  let sectionStart = 0
  for (const [sectionIndex, section] of song.sections.entries()) {
    const length = sectionBeats(section, song.beatsPerBar)
    if (clamped < sectionStart + length) {
      const beatInSection = clamped - sectionStart
      const barIndex = Math.floor(beatInSection / song.beatsPerBar)
      const beatInBar = beatInSection - barIndex * song.beatsPerBar
      return {
        sectionIndex,
        bar: barIndex + 1,
        beat: beatInBar,
        chord: chordAt(section.bars[barIndex], beatInBar, song.beatsPerBar),
      }
    }
    sectionStart += length
  }
  return null
}

/** The chord sounding on every beat of the song, in order. */
export function chordsByBeat(song: Song): string[] {
  return song.sections.flatMap((section) =>
    section.bars.flatMap((bar) =>
      Array.from({ length: song.beatsPerBar }, (_, beat) => chordAt(bar, beat, song.beatsPerBar)),
    ),
  )
}

export function secondsPerBeat(song: Song): number {
  return 60 / song.bpm
}

/** Chords share a bar equally: two chords in 4/4 get two beats each. */
function chordAt(bar: string[], beatInBar: number, beatsPerBar: number): string {
  if (bar.length === 0) return ''
  const index = Math.min(bar.length - 1, Math.floor((beatInBar / beatsPerBar) * bar.length))
  return bar[index]
}
