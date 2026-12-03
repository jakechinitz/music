import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AssistantPanel } from '@/assistant/AssistantPanel'
import { formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { downloadBlob } from '@/shared/storage/backup'
import { Button, Card, Empty, Notice, Row, Select, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { applyEdits, type SongEdit } from '@/song/edits'
import { planSong } from '@/song/planner'
import { BASE } from '@/song/scenes'
import { songStore } from '@/song/store'
import { beatAtTime, deleteTake, takeStore, timeAtBeat, updateTake, type Take } from '@/song/takes'
import { locate, sectionStartBeats } from '@/song/timeline'
import type { Song, Where } from '@/song/types'
import { SceneEditor } from '@/song/ui/SceneEditor'
import { SongTimeline } from '@/song/ui/SongTimeline'
import { importTake } from './importTake'
import { TakePlayer } from './player'
import { renderTake } from './render'
import { Waveform } from './Waveform'
import './studio.css'

/**
 * The song editor: take a recorded performance, reshape its production by
 * hand or in plain language, and export the result. `#/studio` lists takes,
 * `#/studio/<id>` opens one.
 */
export default function StudioPage({ path }: { path: string[] }) {
  const { takes } = takeStore.use()
  const take = takes.find((candidate) => candidate.id === path[0])

  if (take) return <TakeEditor key={take.id} take={take} />

  return (
    <Page title="Studio" subtitle="Mix a recorded take by describing what you want, then export it.">
      <Stack>
        <ImportCard />
        {takes.length === 0 ? (
          <Empty>No takes yet. Record one on the Live page, or import an audio file above.</Empty>
        ) : (
          <Stack tight>
            {takes.map((item) => (
              <button key={item.id} type="button" className="home-item" onClick={() => navigate(`studio/${item.id}`)}>
                <span>
                  <strong>{item.name}</strong>
                </span>
                <span className="muted small">
                  {formatClock(item.durationSeconds)} · {formatDate(item.createdAt)}
                </span>
              </button>
            ))}
          </Stack>
        )}
      </Stack>
    </Page>
  )
}

function ImportCard() {
  const { songs } = songStore.use()
  const [songId, setSongId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    try {
      const take = await importTake(file, songs.find((song) => song.id === songId) ?? null)
      navigate(`studio/${take.id}`)
    } catch (failure) {
      setError(`Could not import that file: ${failure instanceof Error ? failure.message : String(failure)}`)
    }
  }

  return (
    <Card title="Import a recording">
      <Stack tight>
        <Row>
          <Select
            value={songId}
            options={[{ value: '', label: 'Not one of my songs' }, ...songs.map((song) => ({ value: song.id, label: `It is: ${song.title}` }))]}
            onChange={setSongId}
          />
          <input type="file" accept="audio/*" onChange={(event) => void onFile(event.target.files?.[0])} />
        </Row>
        <p className="muted small">
          Choosing a song lays its sections over the recording at the song's tempo, so you can talk about “the second chorus”.
        </p>
        {error && <Notice tone="bad">{error}</Notice>}
      </Stack>
    </Card>
  )
}

function TakeEditor({ take }: { take: Take }) {
  const { player, error } = useTakePlayer(take)
  const playing = usePlayer(player, (state) => state.playing)
  const seconds = usePlayer(player, (state) => Math.round(state.seconds * 10) / 10)
  const [selected, setSelected] = useState<Where>({ section: BASE })
  const [problems, setProblems] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)
  const undoStack = useRef<Song[]>([])

  const setSong = (song: Song) => updateTake(take.id, (current) => ({ ...current, song }))

  const edit = (edits: SongEdit[]) => {
    const result = applyEdits(take.song, edits)
    undoStack.current.push(take.song)
    setSong(result.song)
    setProblems(result.problems)
    return result.problems
  }

  const undo = () => {
    const previous = undoStack.current.pop()
    if (previous) setSong(previous)
  }

  const exportWav = async () => {
    if (!player) return
    setExporting(true)
    try {
      downloadBlob(await renderTake(take, player.buffer), `${take.name}.wav`)
    } finally {
      setExporting(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Delete the take "${take.name}" and its recording?`)) return
    await deleteTake(take.id)
    navigate('studio')
  }

  const playhead = locate(take.song, beatAtTime(take.beatMap, seconds))

  return (
    <Page
      title={take.name}
      subtitle={`${formatClock(take.durationSeconds)} · recorded ${formatDate(take.createdAt)}`}
      actions={
        <>
          <Button onClick={() => navigate('studio')}>All takes</Button>
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        </>
      }
    >
      <Stack>
        {error && <Notice tone="bad">{error}</Notice>}

        <Card>
          <Stack>
            <Row>
              <Button variant="primary" size="large" disabled={!player} onClick={() => (playing ? player?.pause() : player?.play())}>
                {playing ? '❚❚ Pause' : '▶ Play'}
              </Button>
              <span className="mono">
                {formatClock(seconds)} / {formatClock(take.durationSeconds)}
              </span>
              <span className="grow" />
              <Button size="small" onClick={() => edit(planSong(take.song))}>
                Quick first pass
              </Button>
              <Button size="small" disabled={undoStack.current.length === 0} onClick={undo}>
                Undo
              </Button>
              <Button disabled={!player || exporting} onClick={exportWav}>
                {exporting ? 'Rendering…' : '⬇ Export WAV'}
              </Button>
            </Row>

            {player ? (
              <Waveform take={take} buffer={player.buffer} seconds={seconds} onSeek={(time) => player.seek(time)} />
            ) : (
              !error && <p className="muted">Loading the recording…</p>
            )}

            <SongTimeline
              song={take.song}
              selected={selected}
              playhead={playhead}
              onSelect={(where) => {
                setSelected(where)
                const index = take.song.sections.findIndex((section) => section.id === where.section)
                if (index >= 0 && where.fromBar === undefined) {
                  player?.seek(timeAtBeat(take.beatMap, sectionStartBeats(take.song)[index]))
                }
              }}
            />
          </Stack>
        </Card>

        <div className="song-columns">
          <Card title={`Sound of: ${whereLabel(take.song, selected)}`}>
            <Stack>
              {problems.map((problem) => (
                <Notice key={problem} tone="warn">
                  {problem}
                </Notice>
              ))}
              <SceneEditor song={take.song} where={selected} onEdit={edit} />
            </Stack>
          </Card>
          <Card title="Tell it what to change">
            <AssistantPanel
              song={take.song}
              layout={take.layout}
              onEdits={edit}
              onUndo={undo}
              onReplace={(updated, found) => {
                undoStack.current.push(take.song)
                // The take's own sections must stay, or the recording no longer lines up with the song.
                setSong({ ...updated, id: take.song.id })
                setProblems(found)
              }}
            />
          </Card>
        </div>
      </Stack>
    </Page>
  )
}

/** Loads the take's audio and keeps the player in step with edits to the take. */
function useTakePlayer(take: Take) {
  const [player, setPlayer] = useState<TakePlayer | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let loaded: TakePlayer | null = null
    let cancelled = false
    TakePlayer.load(take).then(
      (created) => {
        if (cancelled) return created.dispose()
        loaded = created
        setPlayer(created)
      },
      (failure) => setError(failure instanceof Error ? failure.message : String(failure)),
    )
    return () => {
      cancelled = true
      loaded?.dispose()
    }
    // Reload only when a different recording is opened, not on every edit.
  }, [take.id])

  useEffect(() => {
    player?.updateTake(take)
  }, [player, take])

  return { player, error }
}

const neverChanges = () => () => {}

function usePlayer<T extends number | boolean>(player: TakePlayer | null, select: (state: { playing: boolean; seconds: number }) => T): T {
  const read = () => select(player ? player.snapshot() : { playing: false, seconds: 0 })
  return useSyncExternalStore(player ? player.subscribe : neverChanges, read, read)
}

function whereLabel(song: Song, where: Where): string {
  if (where.section === BASE) return 'the whole take'
  const name = song.sections.find((section) => section.id === where.section)?.name ?? where.section
  return where.fromBar === undefined ? name : `${name}, bars ${where.fromBar}–${where.toBar}`
}
