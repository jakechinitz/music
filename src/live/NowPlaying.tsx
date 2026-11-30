import { locate } from '@/song/timeline'
import type { Song } from '@/song/types'
import type { LiveSession } from './session'
import { useLive } from './useLiveSession'

/** The big read-at-a-glance display while performing: where you are and what comes next. */
export function NowPlaying(props: { song: Song; session: LiveSession }) {
  const { song, session } = props
  const started = useLive(session, (live) => live.started)
  const wholeBeat = useLive(session, (live) => Math.floor(live.beat))
  const tempoPercent = useLive(session, (live) => Math.round(live.tempoScale * 20) * 5)
  const confident = useLive(session, (live) => live.confidence > 0.5)

  const here = locate(song, wholeBeat)
  if (!here) return null
  const section = song.sections[here.sectionIndex]
  const beatsLeftInBar = song.beatsPerBar - Math.floor(here.beat)
  const next = locate(song, wholeBeat + beatsLeftInBar)
  const nextSection = song.sections[here.sectionIndex + 1]

  return (
    <div className="live-now">
      <div>
        <div className="muted small">{started ? 'Now' : 'Waiting for your first note…'}</div>
        <div className="live-now__section">{section.name}</div>
        <div className="muted">
          bar {here.bar} of {section.bars.length}
        </div>
      </div>
      <div className="live-now__chord">{here.chord || '—'}</div>
      <div>
        <div className="muted small">Next bar</div>
        <div className="live-now__next">{next && next.bar !== here.bar ? next.chord : '—'}</div>
        {nextSection && <div className="muted small">then {nextSection.name}</div>}
      </div>
      <div className="live-now__status">
        <div className={confident ? 'live-now__lock' : 'live-now__lock live-now__lock--searching'}>
          {confident ? 'Locked on' : 'Searching…'}
        </div>
        <div className="muted small">{started ? (tempoPercent === 0 ? 'paused' : `${tempoPercent}% tempo`) : ''}</div>
        <div className="muted small">← → jump between sections</div>
      </div>
    </div>
  )
}
