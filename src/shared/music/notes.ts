/** Pitch classes, MIDI numbers and frequencies. A4 = MIDI 69 = 440 Hz. */

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const LETTER_PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "F#" → 6, "Bb" → 10. Returns null for anything that is not a note name. */
export function pitchClass(name: string): number | null {
  const match = /^([A-Ga-g])([#b]?)$/.exec(name.trim())
  if (!match) return null
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0
  return mod12(LETTER_PITCH[match[1].toUpperCase()] + accidental)
}

export function mod12(n: number): number {
  return ((n % 12) + 12) % 12
}

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

/** Fractional MIDI number, so 69.5 is a quarter-tone above A4. */
export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440)
}

/** 60 → "C4" */
export function midiToName(midi: number): string {
  const rounded = Math.round(midi)
  return `${NOTE_NAMES[mod12(rounded)]}${Math.floor(rounded / 12) - 1}`
}

/** "C4" → 60. Returns null when the text is not a note with an octave. */
export function nameToMidi(name: string): number | null {
  const match = /^([A-Ga-g][#b]?)(-?\d)$/.exec(name.trim())
  if (!match) return null
  const pc = pitchClass(match[1])
  return pc === null ? null : pc + 12 * (Number(match[2]) + 1)
}

/** How far `hz` is from the nearest equal-tempered note, in cents (-50..50). */
export function centsOff(hz: number): { midi: number; cents: number } {
  const exact = hzToMidi(hz)
  const midi = Math.round(exact)
  return { midi, cents: (exact - midi) * 100 }
}

export function semitonesToRatio(semitones: number): number {
  return 2 ** (semitones / 12)
}
