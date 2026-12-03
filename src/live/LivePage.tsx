import { useCallback, useEffect, useState } from 'react'
import { AssistantPanel } from '@/assistant/AssistantPanel'
import { assistantSettings, isAssistantReady } from '@/assistant/providers'
import { redesignSong } from '@/assistant/songAssistant'
import { Button, Card, Notice, Row, Select, Stack, Tabs } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import type { SongEdit } from '@/song/edits'
import { planSong } from '@/song/planner'
import { BASE } from '@/song/scenes'
import { addSong, canUndo, deleteSong, editSong, openSong, saveSong, songStore, undo, useCurrentSong } from '@/song/store'
import type { Song, Where } from '@/song/types'
import { ChartEditor } from '@/song/ui/ChartEditor'
import { SceneEditor } from '@/song/ui/SceneEditor'
import { SongTimeline } from '@/song/ui/SongTimeline'
import { NewSongForm } from './NewSongForm'
import { NowPlaying } from './NowPlaying'
import { ReferencePanel } from './ReferencePanel'
import type { LiveSession } from './session'
import { layoutOf, liveSettings } from './settings'
import { StageBar } from './StageBar'
import { useLive, useLiveSession } from './useLiveSession'
import './live.css'

type Tab = 'sound' | 'chart' | 'record'
const TABS = [
  { value: 'sound', label: 'Sound' },
  { value: 'chart', label: 'Chart' },
  { value: 'record', label: 'The record' },
] as const

/**
 * Play a song live and have its production follow you. This page only
 * arranges the pieces; the behaviour lives in `session.ts` (following and
 * switching), `song/` (the model and edits) and `assistant/` (natural language).
 */
export default function LivePage() {
  const song = useCurrentSong()
  const { songs } = songStore.use()
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const create = (created: Song, note?: string) => {
    addSong(created)
    setCreating(false)
    setMessage(note ?? null)
  }

  const layout = layoutOf(liveSettings.use().setup)

  return (
    <Page
      title="Live"
      subtitle="Play and sing. The app follows you through the song and brings the production with it."
      actions={
        <>
          {songs.length > 0 && (
            <Select
              value={song?.id ?? ''}
              options={[...(song ? [] : [{ value: '', label: 'Choose a song…' }]), ...songs.map((s) => ({ value: s.id, label: s.title }))]}
              onChange={(id) => id && openSong(id)}
            />
          )}
          <Button onClick={() => setCreating(true)}>New song</Button>
        </>
      }
    >
      <Stack>
        {message && <Notice>{message}</Notice>}
        {creating || !song ? (
          <NewSongForm layout={layout} onCreate={create} onCancel={song ? () => setCreating(false) : undefined} />
        ) : (
          <SongWorkspace key={song.id} song={song} />
        )}
      </Stack>
    </Page>
  )
}

function SongWorkspace({ song }: { song: Song }) {
  const { session, error, turnOn, turnOff } = useLiveSession(song)
  const plannedLayout = layoutOf(liveSettings.use().setup)
  const layout = session?.layout ?? plannedLayout
  const performing = useLive(session, (live) => live.mode === 'performing')
  const [tab, setTab] = useState<Tab>('sound')
  const [selected, setSelected] = useState<Where>({ section: BASE })
  const [auditionBar, setAuditionBar] = useState(1)
  const [problems, setProblems] = useState<string[]>([])

  const applyEdits = useCallback(
    (edits: SongEdit[]) => {
      const found = editSong(song.id, edits)
      setProblems(found)
      return found
    },
    [song.id],
  )

  // While not performing, the performer hears whatever part of the song is selected.
  useEffect(() => {
    if (!session || performing) return
    const sectionIndex = song.sections.findIndex((section) => section.id === selected.section)
    session.audition(sectionIndex < 0 ? null : { sectionIndex, bar: selected.fromBar ?? auditionBar })
  }, [session, performing, selected, auditionBar, song.sections])

  useSectionKeys(session, performing)

  return (
    <Stack>
      <Card
        title={
          <>
            {song.title} <span className="muted">{song.artist && `· ${song.artist}`}</span>
          </>
        }
        actions={
          <span className="muted small">
            key {song.key} · {song.bpm} bpm · {song.beatsPerBar}/4
          </span>
        }
      >
        <Stack>
          <StageBar
            session={session}
            error={error}
            onTurnOn={turnOn}
            onTurnOff={turnOff}
            onPerform={() => session?.perform()}
            onStopPerforming={() => session?.audition(null)}
          />
          {session && performing && <NowPlaying song={song} session={session} />}
          <LiveTimeline
            song={song}
            session={session}
            selected={selected}
            onSelect={(where, bar) => {
              setSelected(where)
              setAuditionBar(bar ?? 1)
              if (performing) {
                const sectionIndex = song.sections.findIndex((section) => section.id === where.section)
                if (sectionIndex >= 0) session?.jumpToSection(sectionIndex)
              }
            }}
          />
        </Stack>
      </Card>

      <Tabs value={tab} tabs={TABS} onChange={setTab} />

      {tab === 'sound' && (
        <div className="song-columns">
          <Card title={`Sound of: ${describeWhere(song, selected)}`} actions={<SoundActions song={song} layout={layout} onEdits={applyEdits} />}>
            <Stack>
              {problems.map((problem) => (
                <Notice key={problem} tone="warn">
                  {problem}
                </Notice>
              ))}
              {session && !performing && <p className="muted small">You are hearing this part now. Play and adjust.</p>}
              <SceneEditor song={song} where={selected} onEdit={applyEdits} />
            </Stack>
          </Card>
          <Card title="Tell it what you want">
            <AssistantPanel
              song={song}
              layout={layout}
              onEdits={applyEdits}
              onUndo={() => undo(song.id)}
              onReplace={(updated, found) => {
                saveSong(updated)
                setProblems(found)
              }}
            />
          </Card>
        </div>
      )}

      {tab === 'chart' && (
        <Card title="Structure and chords">
          <ChartEditor song={song} onSave={saveSong} />
        </Card>
      )}

      {tab === 'record' && (
        <Card title="What the record sounds like">
          <Stack>
            <ReferencePanel song={song} onChange={saveSong} />
            <label className="field">
              <span className="field__label">Production notes (the assistant reads and writes these)</span>
              <textarea
                rows={4}
                value={song.productionNotes}
                onChange={(event) => saveSong({ ...song, productionNotes: event.target.value })}
              />
            </label>
          </Stack>
        </Card>
      )}

      <Row spread>
        <span />
        <Button
          variant="danger"
          onClick={() => window.confirm(`Delete "${song.title}"? Recorded takes of it are kept.`) && deleteSong(song.id)}
        >
          Delete this song
        </Button>
      </Row>
    </Stack>
  )
}

/** The timeline with the live playhead; isolated so only it re-renders as the bar changes. */
function LiveTimeline(props: {
  song: Song
  session: LiveSession | null
  selected: Where
  onSelect: (where: Where, bar?: number) => void
}) {
  const { song, session, selected, onSelect } = props
  const performing = useLive(session, (live) => live.mode === 'performing')
  const sectionIndex = useLive(session, (live) => live.location?.sectionIndex ?? -1)
  const bar = useLive(session, (live) => live.location?.bar ?? 0)
  const playhead = performing && sectionIndex >= 0 ? { sectionIndex, bar, beat: 0, chord: '' } : null
  return <SongTimeline song={song} selected={selected} playhead={playhead} onSelect={onSelect} />
}

/** First-pass buttons and undo. */
function SoundActions(props: { song: Song; layout: 'shared' | 'separate'; onEdits: (edits: SongEdit[]) => string[] }) {
  const { song, layout, onEdits } = props
  const assistantReady = isAssistantReady(assistantSettings.use())
  const [busy, setBusy] = useState(false)

  const designWithAssistant = async () => {
    setBusy(true)
    try {
      onEdits((await redesignSong(song, layout)).edits)
    } catch (failure) {
      window.alert(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {assistantReady && (
        <Button size="small" disabled={busy} onClick={designWithAssistant} title="Claude designs every section from the record">
          {busy ? 'Designing…' : '✦ Design the sound'}
        </Button>
      )}
      <Button size="small" disabled={busy} onClick={() => onEdits(planSong(song))} title="A sensible starting point, no AI needed">
        Quick first pass
      </Button>
      <Button size="small" disabled={!canUndo(song.id)} onClick={() => undo(song.id)}>
        Undo
      </Button>
    </>
  )
}

/** Arrow keys tell the follower which section you are in, for when it loses you mid-song. */
function useSectionKeys(session: LiveSession | null, performing: boolean) {
  useEffect(() => {
    if (!session || !performing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
      if (step === 0) return
      event.preventDefault()
      session.jumpToSection((session.snapshot().location?.sectionIndex ?? 0) + step)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session, performing])
}

function describeWhere(song: Song, where: Where): string {
  if (where.section === BASE) return 'the whole song'
  const name = song.sections.find((section) => section.id === where.section)?.name ?? where.section
  return where.fromBar === undefined ? name : `${name}, bars ${where.fromBar}–${where.toBar}`
}
