import type { ParamValues, Target } from '@/audio/effects'
import { BASE, type SongEdit } from './edits'
import type { Section, SectionProfile, Song } from './types'

/**
 * The built-in first pass: sensible production for a song without asking an
 * LLM. It works from section names (a chorus is treated like a chorus) and,
 * when a studio recording has been analysed, from how loud and bright each
 * section of the record actually is.
 */
export function planSong(song: Song): SongEdit[] {
  const edits: SongEdit[] = [
    { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'compressor', params: { amount: 0.45 } },
    { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'eq', params: { low: -2, mid: 0, high: 2.5 } },
    { op: 'set_effect', where: { section: BASE }, target: 'voice', effect: 'reverb', params: { size: 1.8, mix: 0.18 } },
    { op: 'set_effect', where: { section: BASE }, target: 'instrument', effect: 'compressor', params: { amount: 0.3 } },
    { op: 'set_effect', where: { section: BASE }, target: 'instrument', effect: 'reverb', params: { size: 1.2, mix: 0.12 } },
  ]

  const choruses = song.sections.filter((section) => roleOf(section) === 'chorus')
  for (const section of song.sections) {
    const where = { section: section.id }
    const intensity = intensityOf(section, song.reference?.sections[section.id])
    const set = (target: Target, effect: string, params: ParamValues) =>
      edits.push({ op: 'set_effect', where, target, effect, params })

    switch (roleOf(section)) {
      case 'chorus': {
        const isLast = section === choruses.at(-1) && choruses.length > 1
        set('voice', 'harmony', { voice1: 'third-above', voice2: isLast ? 'fifth-above' : 'off', level: 0.4 + 0.15 * intensity })
        set('voice', 'reverb', { size: 2.4, mix: 0.24 })
        set('instrument', 'chorus', { mix: 0.35 })
        set('instrument', 'level', { gain: 1.5 })
        break
      }
      case 'pre-chorus':
        set('voice', 'delay', { time: '1/4', feedback: 0.3, mix: 0.15 })
        break
      case 'bridge':
        set('voice', 'delay', { time: '1/8.', feedback: 0.4, mix: 0.2 })
        set('voice', 'reverb', { size: 3.2, mix: 0.28 })
        break
      case 'solo':
        set('instrument', 'overdrive', { drive: 0.45, tone: 0.55 })
        set('instrument', 'delay', { time: '1/8.', feedback: 0.35, mix: 0.22 })
        set('instrument', 'level', { gain: 3 })
        break
      case 'intro':
        set('instrument', 'reverb', { size: 2.2, mix: 0.2 })
        break
      case 'outro':
        set('voice', 'reverb', { size: 3.5, mix: 0.3 })
        set('instrument', 'reverb', { size: 3, mix: 0.25 })
        break
      case 'verse':
        // The record is clearly bigger here than a typical verse: thicken the vocal a little.
        if (intensity > 0.75) set('voice', 'harmony', { voice1: 'double', voice2: 'off', level: 0.35 })
        break
    }
  }
  return edits
}

export type SectionRole = 'intro' | 'verse' | 'pre-chorus' | 'chorus' | 'bridge' | 'solo' | 'outro' | 'other'

export function roleOf(section: Section): SectionRole {
  const name = section.name.toLowerCase()
  if (/pre[- ]?chorus|build|lift/.test(name)) return 'pre-chorus'
  if (/chorus|refrain|hook/.test(name)) return 'chorus'
  if (/intro/.test(name)) return 'intro'
  if (/outro|ending|coda/.test(name)) return 'outro'
  if (/bridge|middle/.test(name)) return 'bridge'
  if (/solo|instrumental|interlude|break/.test(name)) return 'solo'
  if (/verse/.test(name)) return 'verse'
  return 'other'
}

/** 0..1: how big this section is on the record, or a guess from its role when there is no record. */
function intensityOf(section: Section, profile?: SectionProfile): number {
  if (profile) return Math.min(1, Math.max(0, 0.5 + profile.loudnessDb / 8))
  return roleOf(section) === 'chorus' ? 0.7 : 0.5
}
