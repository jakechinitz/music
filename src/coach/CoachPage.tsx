import { formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Card, Chip, Empty, Row, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { ClaudeReview } from './ClaudeReview'
import { allPatterns } from './focus'
import { NewCheckup } from './NewCheckup'
import { ReportView } from './ReportView'
import { coachStore } from './store'
import './coach.css'

/**
 * Record or upload yourself and get told exactly what to fix and how.
 * `#/coach` starts a check-up and lists earlier ones; `#/coach/<id>` shows one.
 */
export default function CoachPage({ path }: { path: string[] }) {
  const { reports } = coachStore.use()
  const report = reports.find((candidate) => candidate.id === path[0])

  if (report) return <ReportView key={report.id} report={report} />

  return (
    <Page title="Coach" subtitle="Play or sing for a minute. Get the two or three things to fix, and how to fix them.">
      <Stack>
        <NewCheckup onDone={(created) => navigate(`coach/${created.id}`)} />

        <details className="coach-from-claude">
          <summary>Paste a review from the Claude app</summary>
          <Stack tight>
            <p className="muted small">
              When you upload a recording straight to a Claude chat with the guitar or singing coach skill, its reply ends
              with a review file. Paste the reply here and the check-up is logged with its numbers, and its drills go into
              your daily practice.
            </p>
            <ClaudeReview onApplied={(added) => navigate(`coach/${added.id}`)} />
          </Stack>
        </details>

        <Patterns />

        <h2>Earlier check-ups</h2>
        {reports.length === 0 ? (
          <Empty>Your check-ups appear here, so you can see yourself improve.</Empty>
        ) : (
          <Stack tight>
            {reports.map((item) => (
              <button key={item.id} type="button" className="home-item" onClick={() => navigate(`coach/${item.id}`)}>
                <span>
                  <strong>{item.name}</strong>{' '}
                  <span className="muted small">{item.coachRead?.priorities[0]?.title ?? item.findings[0]?.title ?? 'Nothing to fix'}</span>
                </span>
                <span className="muted small">
                  {item.durationSeconds > 0 && `${formatClock(item.durationSeconds)} · `}
                  {formatDate(item.createdAt)}
                </span>
              </button>
            ))}
          </Stack>
        )}
      </Stack>
    </Page>
  )
}

/** Problems that have shown up in check-up after check-up: the habits worth the most attention. */
function Patterns() {
  const { reports } = coachStore.use()
  const patterns = allPatterns(reports)
  if (patterns.length === 0) return null
  return (
    <Card title="Keeps coming back">
      <Stack tight>
        <p className="muted small">
          One check-up can be a bad day. These have shown up again and again, so they are habits, and fixing one of them
          is worth more than polishing anything else.
        </p>
        {patterns.map((pattern) => (
          <Row key={`${pattern.area}:${pattern.findingId}`} spread>
            <span>
              <strong>{pattern.title}</strong>
            </span>
            <Chip>
              {pattern.seenIn} of your last {pattern.outOf} {pattern.area} check-ups
            </Chip>
          </Row>
        ))}
      </Stack>
    </Card>
  )
}
