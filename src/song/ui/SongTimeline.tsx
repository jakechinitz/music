import { useState } from 'react'
import { findEffect, TARGETS } from '@/audio/effects'
import { Chip } from '@/shared/ui'
import { BASE } from '../scenes'
import type { Scene, Section, Song, SongLocation, Where } from '../types'
import './song.css'

/**
 * The song laid out section by section, bar by bar. Clicking selects what the
 * scene editor shows: the whole song, a section, or (shift-click a second
 * bar) a range of bars inside a section.
 */
export function SongTimeline(props: {
  song: Song
  selected: Where
  /** Where the performance currently is, if one is running. */
  playhead: SongLocation | null
  onSelect: (where: Where, bar?: number) => void
}) {
  const { song, selected, playhead, onSelect } = props
  // The first bar clicked, so a shift-click knows where the range starts.
  const [anchor, setAnchor] = useState<{ section: string; bar: number } | null>(null)

  const clickBar = (section: Section, bar: number, extend: boolean) => {
    if (extend && anchor?.section === section.id) {
      onSelect({ section: section.id, fromBar: Math.min(anchor.bar, bar), toBar: Math.max(anchor.bar, bar) }, bar)
    } else {
      setAnchor({ section: section.id, bar })
      onSelect({ section: section.id }, bar)
    }
  }

  return (
    <div className="song-timeline">
      <button
        type="button"
        className={`song-section song-section--base ${selected.section === BASE ? 'song-section--selected' : ''}`}
        onClick={() => onSelect({ section: BASE })}
      >
        <span className="song-section__name">Whole song</span>
        <EffectChips scene={song.baseScene} />
      </button>

      {song.sections.map((section, index) => {
        const isSelected = selected.section === section.id
        const isPlaying = playhead?.sectionIndex === index
        return (
          <div
            key={section.id}
            className={`song-section ${isSelected ? 'song-section--selected' : ''} ${isPlaying ? 'song-section--playing' : ''}`}
          >
            <button type="button" className="song-section__header" onClick={() => onSelect({ section: section.id })}>
              <span className="song-section__name">{section.name}</span>
              <EffectChips scene={section.scene} />
            </button>

            <div className="song-bars">
              {section.bars.map((bar, barIndex) => {
                const number = barIndex + 1
                const inRange = isSelected && selected.fromBar !== undefined && number >= selected.fromBar && number <= (selected.toBar ?? number)
                const inCue = section.cues.some((cue) => number >= cue.fromBar && number <= cue.toBar)
                const isCurrent = isPlaying && playhead?.bar === number
                return (
                  <button
                    key={barIndex}
                    type="button"
                    title={`Bar ${number} — shift-click another bar to select a range`}
                    className={[
                      'song-bar',
                      inRange && 'song-bar--selected',
                      inCue && 'song-bar--cue',
                      isCurrent && 'song-bar--current',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={(event) => clickBar(section, number, event.shiftKey)}
                  >
                    {bar.join(' ')}
                  </button>
                )
              })}
            </div>

            {section.cues.length > 0 && (
              <div className="song-cues">
                {section.cues.map((cue) => (
                  <button
                    key={`${cue.fromBar}-${cue.toBar}`}
                    type="button"
                    className="song-cue"
                    onClick={() => onSelect({ section: section.id, fromBar: cue.fromBar, toBar: cue.toBar }, cue.fromBar)}
                  >
                    bars {cue.fromBar}–{cue.toBar}
                    <EffectChips scene={cue.scene} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** One small chip per effect a scene switches on or off. */
function EffectChips({ scene }: { scene: Scene }) {
  const chips = TARGETS.flatMap((target) =>
    Object.entries(scene[target] ?? {}).map(([effectId, params]) => (
      <Chip key={`${target}-${effectId}`} tone={target} title={`${target}: ${findEffect(effectId)?.label ?? effectId}`}>
        {params === null ? <s>{findEffect(effectId)?.label ?? effectId}</s> : (findEffect(effectId)?.label ?? effectId)}
      </Chip>
    )),
  )
  return chips.length > 0 ? <span className="song-chips">{chips}</span> : null
}
