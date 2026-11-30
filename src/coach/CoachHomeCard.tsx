import { formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Stack } from '@/shared/ui'
import { coachStore } from './store'

/** The thing to work on from the latest check-up, and a shortcut to the next one. */
export default function CoachHomeCard() {
  const { reports } = coachStore.use()
  const latest = reports[0]
  const focus = latest?.findings.find((finding) => !latest.practised.includes(finding.id)) ?? latest?.findings[0]

  return (
    <Card title="Coach" actions={<Button onClick={() => navigate('coach')}>{latest ? 'New check-up' : 'Start'}</Button>}>
      {!latest ? (
        <p className="muted">Record a minute of playing or singing and get the specific things to fix, with drills.</p>
      ) : (
        <Stack tight>
          <button type="button" className="home-item" onClick={() => navigate(`coach/${latest.id}`)}>
            <span>
              <span className="muted small">Work on next</span>
              <br />
              <strong>{focus ? focus.title : 'Nothing to fix — try something harder'}</strong>
              {focus && <span className="muted small"> · {focus.drill.minutes} min drill</span>}
            </span>
            <span className="muted small">{formatDate(latest.createdAt)}</span>
          </button>
        </Stack>
      )}
    </Card>
  )
}
