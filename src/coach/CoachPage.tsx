import { formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Empty, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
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

        <h2>Earlier check-ups</h2>
        {reports.length === 0 ? (
          <Empty>Your check-ups appear here, so you can see yourself improve.</Empty>
        ) : (
          <Stack tight>
            {reports.map((item) => (
              <button key={item.id} type="button" className="home-item" onClick={() => navigate(`coach/${item.id}`)}>
                <span>
                  <strong>{item.name}</strong>{' '}
                  <span className="muted small">{item.findings[0]?.title ?? 'Nothing to fix'}</span>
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
