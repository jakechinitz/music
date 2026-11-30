import { mod12, pitchClass } from './notes'

export interface Chord {
  symbol: string
  root: number
  /** Pitch classes sounding in the chord, root first. */
  tones: number[]
  /** Slash-chord bass note, if any. */
  bass: number | null
}

/** Symbols that mean "nobody plays a chord here". */
const SILENT = new Set(['N.C.', 'NC', '-', ''])

/**
 * Parses chord symbols as they appear on chord sheets: C, Am7, F#m, Bb/D,
 * Gsus4, Dadd9, Cmaj7, E7#9, Bdim, Caug, G5 …
 * Returns null for "no chord" and for text that is not a chord.
 */
export function parseChord(symbol: string): Chord | null {
  const text = symbol.trim()
  if (SILENT.has(text.toUpperCase())) return null

  const match = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(text)
  if (!match) return null

  const root = pitchClass(match[1])
  if (root === null) return null

  const intervals = qualityIntervals(match[2])
  const bass = match[3] ? pitchClass(match[3]) : null
  const tones = [...new Set(intervals.map((interval) => mod12(root + interval)))]
  if (bass !== null && !tones.includes(bass)) tones.push(bass)

  return { symbol: text, root, tones, bass }
}

/** Semitone intervals above the root implied by the text after the root. */
function qualityIntervals(quality: string): number[] {
  const q = quality.replace(/\s/g, '')
  const has = (pattern: RegExp) => pattern.test(q)

  const minor = has(/^(m|min|-)(?!aj)/)
  const diminished = has(/dim|°/)
  const augmented = has(/aug|\+/)
  const power = has(/^5/)

  let third: number | null = minor || diminished ? 3 : 4
  if (has(/sus2/)) third = 2
  else if (has(/sus/)) third = 5
  if (power) third = null

  const fifth = diminished || has(/b5/) ? 6 : augmented || has(/#5/) ? 8 : 7
  const intervals = third === null ? [0, fifth] : [0, third, fifth]

  if (has(/maj7|M7|Δ/)) intervals.push(11)
  else if (has(/dim7/)) intervals.push(9)
  else if (has(/7|9|11|13/) && !has(/add/)) intervals.push(10)
  if (has(/6/)) intervals.push(9)
  if (has(/b9/)) intervals.push(1)
  else if (has(/#9/)) intervals.push(3)
  else if (has(/9/)) intervals.push(2)
  if (has(/11/)) intervals.push(5)
  if (has(/13/)) intervals.push(9)
  if (has(/add2/)) intervals.push(2)
  if (has(/add4/)) intervals.push(5)

  return intervals
}

/**
 * What a chord "looks like" as a 12-bin chroma vector (unit length), used to
 * recognise it in live audio. Root and bass are weighted most heavily because
 * they dominate what a guitar or piano actually produces.
 */
export function chordChroma(chord: Chord | null): Float32Array {
  const chroma = new Float32Array(12)
  if (!chord) return chroma.fill(1 / Math.sqrt(12))

  for (const tone of chord.tones) chroma[tone] += 1
  chroma[chord.root] += 0.5
  if (chord.bass !== null) chroma[chord.bass] += 0.5
  // Every played note also sounds its fifth as a strong overtone.
  for (const tone of chord.tones) chroma[mod12(tone + 7)] += 0.15

  return normalize(chroma)
}

function normalize(vector: Float32Array): Float32Array {
  const length = Math.hypot(...vector)
  return length === 0 ? vector : vector.map((value) => value / length)
}
