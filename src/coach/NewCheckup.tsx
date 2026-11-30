import { useEffect, useRef, useState } from 'react'
import { describeMicrophoneError } from '@/shared/audio/microphone'
import { formatClock } from '@/shared/format'
import { createStore } from '@/shared/storage/documents'
import { Button, Card, Field, Notice, Progress, Row, Select, Stack } from '@/shared/ui'
import { runCheckup } from './checkup'
import { startRecording, type ActiveRecording } from './recorder'
import type { Focus, Instrument, Report } from './types'

const FOCUSES = [
  { value: 'singing', label: 'My singing (voice only)' },
  { value: 'playing', label: 'My playing (instrument only)' },
  { value: 'both', label: 'Singing and playing together' },
] as const

const INSTRUMENTS = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
] as const

/** The last choices made, so a daily check-up is one click. */
const preferences = createStore<{ focus: Focus; instrument: Instrument }>('coach-preferences', {
  focus: 'singing',
  instrument: 'guitar',
})

type Stage = { kind: 'idle' } | { kind: 'recording'; startedAt: number } | { kind: 'analysing'; progress: number }

/** Record or upload, say what it is, and get a report. */
export function NewCheckup(props: { onDone: (report: Report) => void }) {
  const { focus, instrument } = preferences.use()
  const [note, setNote] = useState('')
  const [stage, setStage] = useState<Stage>({ kind: 'idle' })
  const [error, setError] = useState<string | null>(null)
  const recording = useRef<ActiveRecording | null>(null)
  const seconds = useElapsedSeconds(stage.kind === 'recording' ? stage.startedAt : null)

  // Leaving the page mid-recording must release the microphone.
  useEffect(() => () => recording.current?.cancel(), [])

  const analyse = async (audio: Blob, name?: string) => {
    setError(null)
    setStage({ kind: 'analysing', progress: 0 })
    try {
      const report = await runCheckup({ recording: audio, name, focus, instrument, note }, (progress) =>
        setStage({ kind: 'analysing', progress }),
      )
      props.onDone(report)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
      setStage({ kind: 'idle' })
    }
  }

  const record = async () => {
    setError(null)
    try {
      recording.current = await startRecording()
      setStage({ kind: 'recording', startedAt: Date.now() })
    } catch (failure) {
      setError(describeMicrophoneError(failure))
    }
  }

  const stop = async () => {
    const active = recording.current
    recording.current = null
    if (active) await analyse(await active.stop())
  }

  const busy = stage.kind !== 'idle'

  return (
    <Card title="New check-up">
      <Stack>
        <Row>
          <Field label="What will I hear?">
            <Select value={focus} options={FOCUSES} onChange={(value) => preferences.update((p) => ({ ...p, focus: value }))} />
          </Field>
          {focus !== 'singing' && (
            <Field label="Instrument">
              <Select
                value={instrument}
                options={INSTRUMENTS}
                onChange={(value) => preferences.update((p) => ({ ...p, instrument: value }))}
              />
            </Field>
          )}
        </Row>

        <Field label="Anything you want me to know? (optional — your level, what feels hard, what you are working on)">
          <input
            type="text"
            value={note}
            placeholder="e.g. three months in, my chord changes feel slow and I run out of breath in the chorus"
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>

        {focus === 'both' && (
          <Notice>
            With voice and instrument in one recording I can judge your timing well and your singing roughly. For sharper
            feedback on your voice, also do a check-up singing on your own.
          </Notice>
        )}

        {stage.kind === 'recording' && (
          <Row>
            <Button variant="danger" size="large" onClick={stop}>
              ■ Stop and analyse
            </Button>
            <span className="coach-clock">{formatClock(seconds)}</span>
            <span className="muted small">{seconds < 30 ? 'Keep going — 30 to 90 seconds works best.' : 'That is plenty. Stop whenever you like.'}</span>
          </Row>
        )}

        {stage.kind === 'analysing' && (
          <Stack tight>
            <span className="muted small">Listening back…</span>
            <Progress fraction={stage.progress} />
          </Stack>
        )}

        {stage.kind === 'idle' && (
          <Row>
            <Button variant="primary" size="large" onClick={record}>
              ● Record now
            </Button>
            <label className="button button--large">
              Upload a recording
              <input
                type="file"
                accept="audio/*,video/*"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void analyse(file, file.name.replace(/\.[^.]+$/, ''))
                  event.target.value = ''
                }}
              />
            </label>
            <span className="muted small">Play a part you know, in a quiet room, close to the microphone.</span>
          </Row>
        )}

        {error && !busy && <Notice tone="bad">{error}</Notice>}
      </Stack>
    </Card>
  )
}

function useElapsedSeconds(startedAt: number | null): number {
  const [, tick] = useState(0)
  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => tick((count) => count + 1), 500)
    return () => clearInterval(timer)
  }, [startedAt])
  return startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000)
}
