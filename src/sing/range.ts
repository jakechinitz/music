import { midiToName } from '@/shared/music/notes'
import type { VoiceRange } from './types'

/** What the pitch display shows before a range is known: C2 to C6 covers every voice. */
export const FULL_VIEW: VoiceRange = { low: 36, high: 84 }

/** Starting points for people who want to try an exercise before measuring their range. */
export const PRESET_RANGES: { label: string; range: VoiceRange }[] = [
  { label: 'Lower voice (A2–E4)', range: { low: 45, high: 64 } },
  { label: 'Higher voice (G3–D5)', range: { low: 55, high: 74 } },
]

/**
 * The comfortable middle of a range, where exercises place their notes. The
 * top is trimmed more than the bottom because high notes are where beginners strain.
 */
export function comfortZone(range: VoiceRange): VoiceRange {
  const span = range.high - range.low
  const zone = { low: Math.round(range.low + span * 0.2), high: Math.round(range.high - span * 0.3) }
  // Exercises need room for at least a five-note scale.
  const missing = 7 - (zone.high - zone.low)
  return missing <= 0 ? zone : { low: zone.low - Math.floor(missing / 2), high: zone.high + Math.ceil(missing / 2) }
}

export function formatRange(range: VoiceRange): string {
  return `${midiToName(range.low)} – ${midiToName(range.high)}`
}

/** "1 octave + 5 semitones" */
export function formatSpan(range: VoiceRange): string {
  const semitones = range.high - range.low
  const octaves = Math.floor(semitones / 12)
  const rest = semitones % 12
  const parts = [
    octaves > 0 && `${octaves} octave${octaves > 1 ? 's' : ''}`,
    rest > 0 && `${rest} semitone${rest > 1 ? 's' : ''}`,
  ].filter(Boolean)
  return parts.join(' + ') || 'less than a semitone'
}

/** Typical ranges of the classical voice types, lowest to highest. */
const VOICE_TYPES: { name: string; range: VoiceRange }[] = [
  { name: 'bass', range: { low: 40, high: 64 } },
  { name: 'baritone', range: { low: 45, high: 69 } },
  { name: 'tenor', range: { low: 48, high: 72 } },
  { name: 'alto', range: { low: 53, high: 77 } },
  { name: 'mezzo-soprano', range: { low: 57, high: 81 } },
  { name: 'soprano', range: { low: 60, high: 84 } },
]

/**
 * The voice type whose typical range sits closest to this one. Only a rough
 * guide: real classification also depends on tone and where the voice is
 * strongest, which a range alone cannot show.
 */
export function closestVoiceType(range: VoiceRange): string {
  const centre = (range.low + range.high) / 2
  const distance = (type: (typeof VOICE_TYPES)[number]) => Math.abs((type.range.low + type.range.high) / 2 - centre)
  return VOICE_TYPES.reduce((best, type) => (distance(type) < distance(best) ? type : best)).name
}
