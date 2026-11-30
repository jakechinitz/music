import { dayKey } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Row, Stack } from '@/shared/ui'
import { buildProfile, nextFocus } from './profile'
import { formatRange } from './range'
import { currentStreak } from './routine'
import { singStore } from './store'

/** The Sing summary on the Home screen. */
export default function SingHomeCard() {
  const { range, results, routineDays } = singStore.use()
  const streak = currentStreak(routineDays)
  const doneToday = routineDays.includes(dayKey())
  const focus = nextFocus(buildProfile(results))

  return (
    <Card title="Sing">
      <Stack tight>
        <Row>
          <Chip tone={streak > 0 ? 'good' : undefined}>{streak} day streak</Chip>
          {doneToday && <Chip tone="good">done today</Chip>}
          <Chip tone="voice">{range ? formatRange(range) : 'range not measured'}</Chip>
        </Row>
        <p className="muted small">
          {range
            ? `Next focus: ${focus.label.toLowerCase()}${focus.score === null ? ' (not measured yet)' : ` (${focus.score})`}.`
            : 'Start by finding your range — it takes a minute.'}
        </p>
        <Row>
          <Button variant="primary" onClick={() => navigate('sing/routine')}>
            {doneToday ? 'Sing again' : "Today's 5 minutes"}
          </Button>
          <Button onClick={() => navigate('sing/profile')}>Voice profile</Button>
        </Row>
      </Stack>
    </Card>
  )
}
