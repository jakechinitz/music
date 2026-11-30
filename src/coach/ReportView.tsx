import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from 'react'
import { assistantSettings, isAssistantReady } from '@/assistant/providers'
import { formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { downloadBlob } from '@/shared/storage/backup'
import { loadFile } from '@/shared/storage/files'
import { Button, Card, Chip, Notice, Row, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { VideoList, type Video } from '@/shared/ui/VideoList'
import { requestCoachRead } from './coachAssistant'
import { compareMeasures } from './compare'
import { DrillTimer } from './DrillTimer'
import { VOICE_FINDINGS } from './findings'
import { videosForFinding } from './videos'
import { exportPack } from './exportPack'
import { captureFrames, chooseFrameTimes, repairDuration } from './frames'
import { coachStore, deleteReport, previousReport, updateReport } from './store'
import type { Drill, Finding, Report } from './types'

const SEVERITY_LABELS = { 3: 'Fix this first', 2: 'Worth fixing', 1: 'Polish' } as const

/** One check-up: what is going well, what to fix, and the drills that fix it. */
export function ReportView({ report }: { report: Report }) {
  const { reports } = coachStore.use()
  const player = useRef<HTMLMediaElement | null>(null)
  const recordingUrl = useFileUrl(report.fileId)
  const earlier = previousReport(reports, report)

  const playFrom = (seconds: number) => {
    const audio = player.current
    if (!audio) return
    // Start a moment early so the ear has context for what it is about to hear.
    audio.currentTime = Math.max(0, seconds - 1.5)
    void audio.play()
  }

  const markPractised = (findingId: string) =>
    updateReport(report.id, (current) => ({ ...current, practised: [...new Set([...current.practised, findingId])] }))

  const remove = async () => {
    if (!window.confirm('Delete this check-up and its recording?')) return
    await deleteReport(report.id)
    navigate('coach')
  }

  return (
    <Page
      title={report.name}
      subtitle={`${formatClock(report.durationSeconds)} · ${formatDate(report.createdAt)}${report.note ? ` · “${report.note}”` : ''}`}
      actions={
        <>
          <Button onClick={() => navigate('coach')}>New check-up</Button>
          <Button
            title="A zip of the measurements and video frames. Upload it to the Claude app with the acoustic-guitar-coach skill for coaching without an API key."
            onClick={async () => downloadBlob(await exportPack(report), `${report.name}.zip`)}
          >
            Export for the Claude app
          </Button>
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        </>
      }
    >
      <Stack>
        {recordingUrl && <Recording url={recordingUrl} video={report.hasVideo} player={player} />}

        {report.strengths.length > 0 && (
          <Card title="Going well">
            <ul className="coach-list">
              {report.strengths.map((strength) => (
                <li key={strength}>{strength}</li>
              ))}
            </ul>
          </Card>
        )}

        {earlier && <Progression before={earlier} after={report} />}

        <CoachRead report={report} onPlay={recordingUrl ? playFrom : undefined} />

        {report.findings.length === 0 ? (
          <Notice>
            Nothing stood out as a problem in this recording. Try a harder passage, a faster tempo, or a longer take — that
            is where habits show.
          </Notice>
        ) : (
          <>
            <h2>What to work on</h2>
            {report.findings.map((finding) => (
              <FindingCard
                key={finding.id}
                finding={finding}
                videos={videosForFinding(finding.id, report.instrument, VOICE_FINDINGS.has(finding.id))}
                practised={report.practised.includes(finding.id)}
                onPlay={recordingUrl ? playFrom : undefined}
                onPractised={() => markPractised(finding.id)}
              />
            ))}
            <Notice>
              After practising, record the same passage again. The next check-up shows what changed.{' '}
              <Button size="small" onClick={() => navigate('coach')}>
                Check again
              </Button>
            </Notice>
          </>
        )}
      </Stack>
    </Page>
  )
}

/** The recording itself: a video to watch when there is a picture, otherwise an audio player. */
function Recording(props: { url: string; video: boolean; player: RefObject<HTMLMediaElement | null> }) {
  const shared = {
    ref: (element: HTMLMediaElement | null) => {
      props.player.current = element
    },
    src: props.url,
    controls: true,
    // Recordings made in the browser need their length worked out before seeking works.
    onLoadedMetadata: (event: SyntheticEvent<HTMLMediaElement>) => void repairDuration(event.currentTarget),
  }
  return props.video ? <video {...shared} className="coach-video" playsInline /> : <audio {...shared} className="coach-player" />
}

function FindingCard(props: {
  finding: Finding
  videos: Video[]
  practised: boolean
  onPlay?: (seconds: number) => void
  onPractised: () => void
}) {
  const { finding, practised, onPlay } = props
  return (
    <Card
      className={`coach-finding coach-finding--${finding.severity}`}
      title={finding.title}
      actions={
        <>
          {practised && <Chip tone="good">practised</Chip>}
          <Chip>{SEVERITY_LABELS[finding.severity]}</Chip>
        </>
      }
    >
      <Stack>
        <div>
          <h3>What the recording shows</h3>
          <p>{finding.evidence}</p>
          {onPlay && finding.moments.length > 0 && (
            <Row className="coach-moments">
              <span className="muted small">Listen:</span>
              {distinctMoments(finding.moments).map((seconds) => (
                <Button key={seconds} size="small" onClick={() => onPlay(seconds)}>
                  ▶ {formatClock(seconds)}
                </Button>
              ))}
            </Row>
          )}
        </div>
        <Advice cause={finding.cause} fixes={finding.fixes} analogy={finding.analogy} />
        <DrillBox drill={finding.drill} onDone={props.onPractised} />
        {props.videos.length > 0 && (
          <div>
            <h3>Watch a teacher show it</h3>
            <VideoList videos={props.videos} compact />
          </div>
        )}
      </Stack>
    </Card>
  )
}

/** Up to five moments in time order, without two buttons that would show the same clock time. */
function distinctMoments(moments: number[]): number[] {
  const seen = new Set<string>()
  return [...moments]
    .sort((a, b) => a - b)
    .filter((seconds) => !seen.has(formatClock(seconds)) && seen.add(formatClock(seconds)))
    .slice(0, 5)
}

function Advice(props: { cause: string; fixes: string[]; analogy: string }) {
  return (
    <>
      <div>
        <h3>Why it happens</h3>
        <p>{props.cause}</p>
      </div>
      <div>
        <h3>How to fix it</h3>
        <ul className="coach-list">
          {props.fixes.map((fix) => (
            <li key={fix}>{fix}</li>
          ))}
        </ul>
      </div>
      {props.analogy && <blockquote className="coach-analogy">{props.analogy}</blockquote>}
    </>
  )
}

function DrillBox(props: { drill: Drill; onDone?: () => void }) {
  const { drill } = props
  return (
    <div className="coach-drill">
      <Row spread>
        <h3>
          Practise this: {drill.title} <span className="muted">· {drill.minutes} min</span>
        </h3>
        <DrillTimer minutes={drill.minutes} onDone={props.onDone} />
      </Row>
      <ol className="coach-list">
        {drill.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="small">
        <strong>You have got it when:</strong> {drill.goal}
      </p>
    </div>
  )
}

/** Numbers that moved since the previous check-up of the same kind. */
function Progression({ before, after }: { before: Report; after: Report }) {
  const trends = compareMeasures(before.measures, after.measures).filter((trend) => trend.direction !== 'same')
  if (trends.length === 0) return null
  return (
    <Card title={`Since your last check-up (${formatDate(before.createdAt)})`}>
      <ul className="coach-trends">
        {trends.map((trend) => (
          <li key={trend.label} className={`coach-trend coach-trend--${trend.direction}`}>
            <span>{trend.label}</span>
            <span className="mono">
              {trend.before} → {trend.after}
            </span>
            <span>{trend.direction === 'better' ? '▲ better' : '▼ worse'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** The assistant's personal reading of the check-up, fetched on request and then kept. */
function CoachRead({ report, onPlay }: { report: Report; onPlay?: (seconds: number) => void }) {
  const ready = isAssistantReady(assistantSettings.use())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ask = async () => {
    setBusy(true)
    setError(null)
    try {
      const video = report.hasVideo ? await loadFile(report.fileId) : null
      const frames = video ? await captureFrames(video, chooseFrameTimes(report)) : []
      const coachRead = await requestCoachRead(report, frames)
      updateReport(report.id, (current) => ({ ...current, coachRead }))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setBusy(false)
    }
  }

  if (!report.coachRead) {
    if (!ready) return null
    return (
      <Stack tight>
        <Row>
          <Button variant="primary" disabled={busy} onClick={ask}>
            {busy ? 'Thinking it through…' : '✦ Get a personal read from Claude'}
          </Button>
          <span className="muted small">
            {report.hasVideo
              ? 'Sends the measurements, your note and six still frames from your video to Claude, to check posture and hands.'
              : 'Uses the measurements and your note to prioritise and tailor the advice to you.'}
          </span>
        </Row>
        {error && <Notice tone="bad">{error}</Notice>}
      </Stack>
    )
  }

  return (
    <Card title="Your teacher's read" className="coach-read">
      <Stack>
        <p>{report.coachRead.summary}</p>
        {report.coachRead.seen && (
          <div>
            <h3>What I saw</h3>
            <p>{report.coachRead.seen}</p>
            {onPlay && report.coachRead.watched && (
              <Row className="coach-moments">
                <span className="muted small">Frames looked at:</span>
                {report.coachRead.watched.map((seconds) => (
                  // Shown from the moment itself, not the run-up, so the picture matches what was seen.
                  <Button key={seconds} size="small" onClick={() => onPlay(seconds + 1.5)}>
                    ▶ {formatClock(seconds)}
                  </Button>
                ))}
              </Row>
            )}
          </div>
        )}
        {report.coachRead.priorities.map((priority, index) => (
          <div key={priority.title} className="coach-priority">
            <h3>
              {index + 1}. {priority.title}
            </h3>
            <Stack>
              <p>{priority.evidence}</p>
              <Advice cause={priority.cause} fixes={priority.fixes} analogy={priority.analogy} />
              <DrillBox drill={priority.drill} />
            </Stack>
          </div>
        ))}
        <p className="muted small">
          Written from the measurements of your recording{report.coachRead.watched?.length ? ' and still frames from the video' : ''}; the
          assistant does not hear the audio itself.
        </p>
      </Stack>
    </Card>
  )
}

/** A temporary URL for playing a saved file, released when no longer shown. */
function useFileUrl(fileId: string): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let created: string | null = null
    let cancelled = false
    void loadFile(fileId).then((blob) => {
      if (!blob || cancelled) return
      created = URL.createObjectURL(blob)
      setUrl(created)
    })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [fileId])
  return url
}
