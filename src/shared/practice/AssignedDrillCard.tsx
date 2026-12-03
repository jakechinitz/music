import { dayKey } from '../format'
import { navigate } from '../router'
import { Button, Card, Chip, Row, Stack } from '../ui'
import { assignedTo, assignments, isStale, markAssignedPractised, type PracticeArea } from './assignments'

/**
 * The drill a teacher has set for one area, ready to do: the problem it is
 * for, its steps, and a way to say it was done today. Renders nothing when no
 * drill is set or the one set has gone out of date.
 */
export function AssignedDrillCard({ area }: { area: PracticeArea }) {
  const today = dayKey()
  const [drill] = assignedTo(assignments.use().drills, area)
  if (!drill || isStale(drill, today)) return null
  const doneToday = drill.practisedOn.includes(today)

  return (
    <Card
      title={`From your coach: ${drill.title}`}
      actions={
        <>
          {drill.recurring && <Chip title="This problem has shown up in several check-ups running.">keeps coming back</Chip>}
          <Chip>{drill.minutes} min</Chip>
        </>
      }
    >
      <Stack tight>
        <p className="muted small">
          For: {drill.problem}. It stays here until a later check-up shows it is fixed.
          {drill.practisedOn.length > 0 && ` Practised on ${drill.practisedOn.length} ${drill.practisedOn.length === 1 ? 'day' : 'days'} so far.`}
        </p>
        <ol>
          {drill.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="small">
          <strong>You have got it when:</strong> {drill.goal}
        </p>
        <Row>
          <Button variant={doneToday ? 'default' : 'primary'} disabled={doneToday} onClick={() => markAssignedPractised(drill.id, today)}>
            {doneToday ? '✓ Done today' : 'Done for today'}
          </Button>
          {drill.link && (
            <Button variant="ghost" onClick={() => navigate(drill.link!)}>
              See the full advice
            </Button>
          )}
        </Row>
      </Stack>
    </Card>
  )
}
