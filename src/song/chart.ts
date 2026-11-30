import { slugify } from '@/shared/format'
import type { Bar, Section, Song } from './types'

/**
 * Chord charts as plain text — the quickest way to type in or correct a song.
 *
 *   title: Stand By Me
 *   artist: Ben E. King
 *   key: A    bpm: 118    time: 4/4
 *
 *   [Verse 1]
 *   A | % | F#m | % |
 *   D | E | A | % |
 *
 * Bars are separated by "|". Several chords in one bar share it equally.
 * "%" repeats the previous bar, and "x2" at the end of a line repeats the line.
 */
export interface ChartSection {
  name: string
  bars: Bar[]
}

export interface Chart {
  title?: string
  artist?: string
  key?: string
  bpm?: number
  beatsPerBar?: number
  sections: ChartSection[]
}

const HEADER_FIELD = /(title|artist|key|bpm|tempo|time)\s*:\s*/gi

export function parseChart(text: string): Chart {
  const chart: Chart = { sections: [] }
  let current: ChartSection | null = null

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const heading = /^\[(.+)\]$/.exec(line)
    if (heading) {
      current = { name: heading[1].trim(), bars: [] }
      chart.sections.push(current)
    } else if (!current && /^(title|artist|key|bpm|tempo|time)\s*:/i.test(line)) {
      readHeader(line, chart)
    } else {
      if (!current) {
        current = { name: 'Song', bars: [] }
        chart.sections.push(current)
      }
      current.bars.push(...parseBars(line, current.bars.at(-1)))
    }
  }
  return chart
}

/** Parses one or more lines of bars: "G | D | Em C | % | x2". */
export function parseBars(text: string, previousBar?: Bar): Bar[] {
  const bars: Bar[] = []
  for (const rawLine of text.split('\n')) {
    const repeat = /\bx\s*(\d+)\s*$/i.exec(rawLine)
    const line = repeat ? rawLine.slice(0, repeat.index) : rawLine

    const lineBars: Bar[] = []
    for (const cell of line.split('|')) {
      const chords = cell.trim().split(/\s+/).filter(Boolean)
      if (chords.length === 0) continue
      const last = lineBars.at(-1) ?? bars.at(-1) ?? previousBar
      lineBars.push(chords[0] === '%' && last ? [...last] : chords)
    }

    const times = repeat ? Math.max(1, Number(repeat[1])) : 1
    for (let i = 0; i < times; i++) bars.push(...lineBars.map((bar) => [...bar]))
  }
  return bars
}

export function formatBars(bars: Bar[], barsPerLine = 4): string {
  const lines: string[] = []
  for (let start = 0; start < bars.length; start += barsPerLine) {
    const line = bars.slice(start, start + barsPerLine).map((bar, offset) => {
      const previous = bars[start + offset - 1]
      return previous && sameBar(previous, bar) ? '%' : bar.join(' ')
    })
    lines.push(`${line.join(' | ')} |`)
  }
  return lines.join('\n')
}

export function formatChart(song: Song): string {
  const header = [
    `title: ${song.title}`,
    `artist: ${song.artist}`,
    `key: ${song.key}    bpm: ${song.bpm}    time: ${song.beatsPerBar}/4`,
  ]
  const body = song.sections.map((section) => `[${section.name}]\n${formatBars(section.bars)}`)
  return [...header, '', body.join('\n\n')].join('\n')
}

/**
 * Applies an edited chart to a song. Sections that keep their name keep their
 * effects, so correcting a chord never throws away sound design.
 */
export function applyChart(song: Song, chart: Chart): Song {
  const existing = new Map(song.sections.map((section) => [section.name.toLowerCase(), section]))
  const used = new Set<string>()

  const sections: Section[] = chart.sections.map((chartSection) => {
    const previous = existing.get(chartSection.name.toLowerCase())
    const id = uniqueId(previous?.id ?? slugify(chartSection.name), used)
    return {
      id,
      name: chartSection.name,
      bars: chartSection.bars,
      scene: previous?.scene ?? {},
      cues: (previous?.cues ?? []).filter((cue) => cue.fromBar <= chartSection.bars.length),
    }
  })

  return {
    ...song,
    title: chart.title ?? song.title,
    artist: chart.artist ?? song.artist,
    key: chart.key ?? song.key,
    bpm: chart.bpm ?? song.bpm,
    beatsPerBar: chart.beatsPerBar ?? song.beatsPerBar,
    sections,
  }
}

/** Section ids must be unique even when names repeat ("Chorus", "Chorus"). */
export function uniqueId(wanted: string, used: Set<string>): string {
  const base = wanted || 'section'
  let id = base
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`
  used.add(id)
  return id
}

function readHeader(line: string, chart: Chart) {
  const fields = [...line.matchAll(HEADER_FIELD)]
  fields.forEach((field, index) => {
    const valueStart = field.index + field[0].length
    const valueEnd = fields[index + 1]?.index ?? line.length
    const value = line.slice(valueStart, valueEnd).trim()
    switch (field[1].toLowerCase()) {
      case 'title':
        chart.title = value
        break
      case 'artist':
        chart.artist = value
        break
      case 'key':
        chart.key = value
        break
      case 'bpm':
      case 'tempo':
        if (Number(value) > 0) chart.bpm = Number(value)
        break
      case 'time':
        if (parseInt(value) > 0) chart.beatsPerBar = parseInt(value)
        break
    }
  })
}

function sameBar(a: Bar, b: Bar): boolean {
  return a.length === b.length && a.every((chord, index) => chord === b[index])
}
