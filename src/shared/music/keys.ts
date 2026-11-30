import { mod12, NOTE_NAMES, pitchClass } from './notes'

export interface Key {
  /** Pitch class of the tonic, 0 = C. */
  tonic: number
  minor: boolean
}

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10]

export const C_MAJOR: Key = { tonic: 0, minor: false }

/** "G" → G major, "F#m" → F♯ minor. Falls back to C major for unknown text. */
export function parseKey(text: string): Key {
  const match = /^([A-Ga-g][#b]?)\s*(m|min|minor)?/.exec(text.trim())
  const tonic = match ? pitchClass(match[1]) : null
  if (!match || tonic === null) return C_MAJOR
  return { tonic, minor: Boolean(match[2]) }
}

export function formatKey(key: Key): string {
  return `${NOTE_NAMES[key.tonic]}${key.minor ? 'm' : ''}`
}

export function scaleSteps(key: Key): number[] {
  return key.minor ? MINOR_STEPS : MAJOR_STEPS
}

/**
 * How many semitones to shift a sung note so the copy lands a given number of
 * scale steps away *within the key* — the way a backing singer harmonises.
 * `steps` = 2 is a third above, -2 a third below, 4 a fifth above, 7 an octave.
 */
export function diatonicShift(midi: number, key: Key, steps: number): number {
  const scale = scaleSteps(key)
  const degree = nearestDegree(mod12(Math.round(midi) - key.tonic), scale)
  const target = degree + steps
  const octave = Math.floor(target / 7)
  const semitoneOf = (d: number) => scale[((d % 7) + 7) % 7]
  return semitoneOf(target) + 12 * octave - scale[degree]
}

/** Index of the scale degree closest to a pitch class relative to the tonic. */
function nearestDegree(relative: number, scale: number[]): number {
  let best = 0
  let bestDistance = Infinity
  scale.forEach((step, degree) => {
    const distance = Math.min(mod12(relative - step), mod12(step - relative))
    if (distance < bestDistance) {
      best = degree
      bestDistance = distance
    }
  })
  return best
}

/** The note of the key closest to a (fractional) MIDI pitch — where pitch correction pulls a voice to. */
export function nearestScaleNote(midi: number, key: Key): number {
  const scale = scaleSteps(key)
  let best = Math.round(midi)
  let bestDistance = Infinity
  // The nearest scale note is never more than two semitones from any pitch.
  for (let candidate = Math.floor(midi) - 2; candidate <= Math.ceil(midi) + 2; candidate++) {
    if (!scale.includes(mod12(candidate - key.tonic))) continue
    const distance = Math.abs(candidate - midi)
    if (distance < bestDistance) {
      best = candidate
      bestDistance = distance
    }
  }
  return best
}
