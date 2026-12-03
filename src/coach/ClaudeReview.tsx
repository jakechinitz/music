import { useState } from 'react'
import { learnProgress } from '@/learn/progress'
import { assignments } from '@/shared/practice/assignments'
import { downloadBlob } from '@/shared/storage/backup'
import { Button, Notice, Row, Stack } from '@/shared/ui'
import { checkupContext } from './context'
import { checkupMessage, exportPack } from './exportPack'
import { importReview } from './reviewFile'
import { coachStore, saveReport } from './store'
import type { Report } from './types'

/**
 * Coaching from a Claude chat instead of the API. With a check-up: hand it
 * over (a message to paste, or a pack with video frames to upload), then paste
 * the reply to put the review on it. Without one: paste a review of a
 * recording that was uploaded straight to the Claude app, and the check-up is
 * logged from that.
 */
export function ClaudeReview(props: { report?: Report; onApplied: (report: Report, problems: string[]) => void }) {
  const { report } = props
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const context = (checkup: Report) =>
    checkupContext(checkup, coachStore.get().reports, learnProgress.get(), assignments.get().drills)

  const copy = async (checkup: Report) => {
    const message = checkupMessage(checkup, context(checkup))
    try {
      await navigator.clipboard.writeText(message)
      setCopied('')
    } catch {
      // Some browsers refuse clipboard access; show the text to copy by hand instead.
      setCopied(message)
    }
  }

  const apply = (text: string) => {
    setError(null)
    try {
      const result = importReview(text, coachStore.get().reports)
      if (report && !result.isNew && result.report.id !== report.id) {
        return setError(`That review is for another check-up (“${result.report.name}”). Paste it on that check-up, or on the Coach page.`)
      }
      // Pasted on a check-up's own page, a review that lost its id still belongs to that check-up.
      const reviewed = report && result.isNew ? { ...report, coachRead: result.report.coachRead } : result.report
      saveReport(reviewed)
      setReply('')
      setCopied(null)
      props.onApplied(reviewed, result.problems)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    }
  }

  return (
    <Stack tight>
      {report && (
        <Row>
          {report.hasVideo ? (
            <Button
              variant="primary"
              title="A zip of the measurements, what the app knows about you, and still frames from the video."
              onClick={async () => downloadBlob(await exportPack(report, context(report)), `${report.name}.zip`)}
            >
              1 · Download the pack for Claude
            </Button>
          ) : (
            <Button variant="primary" onClick={() => copy(report)}>
              1 · Copy for Claude
            </Button>
          )}
          <span className="muted small">
            {report.hasVideo
              ? 'Upload the zip to a Claude chat, so Claude can look at your hands and posture too. No API key, no extra cost.'
              : 'Paste it into any Claude chat — the app or claude.ai. No API key, no extra cost.'}
          </span>
        </Row>
      )}
      {report?.hasVideo && (
        <Row>
          <Button size="small" variant="ghost" onClick={() => copy(report)}>
            or copy the measurements only, without pictures
          </Button>
        </Row>
      )}
      {copied === '' && <Notice>Copied. Paste it into a Claude chat, then paste Claude's whole reply below.</Notice>}
      {copied && (
        <label className="field">
          <span className="field__label">Your browser would not copy automatically. Select all of this and copy it:</span>
          <textarea className="mono" rows={6} readOnly value={copied} onFocus={(event) => event.target.select()} />
        </label>
      )}

      <textarea
        rows={4}
        value={reply}
        placeholder={`${report ? '2 · ' : ''}Paste Claude's reply here (the whole message is fine)`}
        onChange={(event) => setReply(event.target.value)}
      />
      <Row>
        <Button variant="primary" disabled={!reply.trim()} onClick={() => apply(reply)}>
          {report ? '3 · Apply' : 'Apply'}
        </Button>
        <label className="button">
          or import a review file
          <input
            type="file"
            accept=".json,application/json,text/plain"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) apply(await file.text())
            }}
          />
        </label>
      </Row>
      {error && <Notice tone="bad">{error}</Notice>}
    </Stack>
  )
}
