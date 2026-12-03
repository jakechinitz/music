import { effects, TARGETS, type ParamSpec } from '@/audio/effects'
import type { RackLayout } from '@/audio/rack'
import { formatBars } from '@/song/chart'
import { BASE } from '@/song/edits'
import type { Song } from '@/song/types'

/**
 * The instructions given to the model. The effect catalogue is generated from
 * the effect registry, so a newly added effect is known to the assistant
 * without touching this file.
 */
export function systemPrompt(layout: RackLayout): string {
  return `You are the sound designer inside a live-performance app.

A solo musician plays a song live — singing while playing acoustic guitar or piano. The app listens, follows where they are in the song, and switches effects automatically so the solo performance carries the feel of the finished studio recording: the reverbs, delays, doubled and harmonised vocals, the lift in the chorus, the drive on a solo. You decide which effects are on in which part of the song and how they are set.

## Signal paths
- voice: the vocal microphone
- instrument: the guitar or piano
- master: everything together, after the two above
${layout === 'shared' ? '\nThis musician uses ONE microphone for voice and instrument together, so every "voice" and "instrument" effect is heard on both. Keep overdrive and tremolo gentle or leave them out, since they would also hit the vocal, and expect harmonies to follow whatever note is loudest.\n' : ''}
## Effects
${effectCatalogue()}

## How settings layer
Settings come in three layers, each overriding the one before:
1. "${BASE}" — the sound of the whole song.
2. a section — what changes while that section plays.
3. a range of bars inside a section — for moments: a delay throw on the last line, a swell into the chorus.
Put what is constant in "${BASE}" and only the differences in sections. To switch an inherited effect off in one place, remove it there.

## Chord charts
Bars are separated by "|". Several chords in one bar share it equally ("Em C" is two beats each in 4/4). "%" repeats the previous bar. Never include lyrics.

## Judgement
${DESIGN_JUDGEMENT}
- When the musician asks for a change, make exactly that change and leave everything else alone. "A bit more" means a small step, not a doubling.
- Refer to sections by their id. If a request is unclear or impossible with these effects, make no edits and say why in the reply.`
}

/**
 * How to choose effects well. Shared by the in-app assistant, the "Copy for
 * Claude" message and the song-designer skill, so all three judge alike.
 */
export const DESIGN_JUDGEMENT = `- Translate what the record does with a full band and studio into this small palette. A stacked chorus vocal becomes backing vocals; a wall of guitars becomes a little drive, chorus and level; a dry, close verse becomes less reverb.
- Contrast between sections is what makes it feel produced. Verses usually stay drier and smaller so choruses can open up.
- This is live, through speakers or headphones, on real takes. Stay musical: vocal reverb mix mostly 0.1–0.35, backing vocal level 0.3–0.6, delays below 0.3 mix unless it is a deliberate moment.
- Backing vocals follow the song key, so make sure the key is right.`

/** Every effect with its paths and settings, generated from the effect registry. */
export function effectCatalogue(): string {
  return effects.map(describeEffect).join('\n')
}

function describeEffect(effect: (typeof effects)[number]): string {
  const paths = TARGETS.filter((target) => effect.targets.includes(target)).join(', ')
  const params = Object.entries(effect.params).map(([name, spec]) => `    - ${name}: ${describeParam(spec)}`)
  return `- ${effect.id} (${paths}) — ${effect.description}\n${params.join('\n')}`
}

function describeParam(spec: ParamSpec): string {
  const note = spec.description ? ` — ${spec.description}` : ''
  if (spec.kind === 'choice') {
    return `one of ${spec.options.map((option) => `"${option.value}"`).join(', ')} (default "${spec.default}")${note}`
  }
  return `${spec.min} to ${spec.max}${spec.unit ? ` ${spec.unit}` : ''} (default ${spec.default})${note}`
}

/** The song as the model sees it: compact, with ids, charts and current effect settings. */
export function describeSong(song: Song): string {
  const sections = song.sections.map((section) => {
    const profile = song.reference?.sections[section.id]
    return {
      id: section.id,
      name: section.name,
      bars: section.bars.length,
      chart: formatBars(section.bars, 8).replace(/\n/g, ' '),
      effects: section.scene,
      barRanges: section.cues.length ? section.cues : undefined,
      onTheRecord: profile && describeProfile(profile),
    }
  })
  return JSON.stringify(
    {
      title: song.title,
      artist: song.artist,
      key: song.key,
      bpm: song.bpm,
      beatsPerBar: song.beatsPerBar,
      productionNotes: song.productionNotes || undefined,
      [BASE]: song.baseScene,
      sections,
    },
    null,
    1,
  )
}

function describeProfile(profile: NonNullable<Song['reference']>['sections'][string]): string {
  const loudness = `${profile.loudnessDb >= 0 ? '+' : ''}${profile.loudnessDb.toFixed(1)} dB vs the song average`
  const brightness = profile.brightness > 1.1 ? 'brighter than average' : profile.brightness < 0.9 ? 'darker than average' : 'average brightness'
  const width = profile.width > 0.5 ? 'wide stereo' : profile.width < 0.2 ? 'narrow, centred' : 'moderate width'
  return `${loudness}, ${brightness}, ${width}`
}
