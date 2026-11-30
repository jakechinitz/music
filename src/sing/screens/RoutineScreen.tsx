import { useState } from 'react'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Row, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { findExercise } from '../exercises'
import { buildRoutine, currentStreak } from '../routine'
import { ExerciseFlow } from '../runner/ExerciseFlow'
import { completeRoutineToday, singStore } from '../store'

/** Today's five minutes: the routine's exercises one after another, then the streak. */
export function RoutineScreen() {
  // Planned once, so finishing an exercise does not reshuffle the rest of the session.
  const [routine] = useState(() => buildRoutine(singStore.get()))
  const [position, setPosition] = useState(0)
  const { routineDays } = singStore.use()

  const exercise = findExercise(routine.exerciseIds[position])
  const isLast = position === routine.exerciseIds.length - 1
  const back = <Button onClick={() => navigate('sing')}>← Sing</Button>

  const advance = () => {
    if (isLast) completeRoutineToday()
    setPosition(position + 1)
  }

  if (!exercise) {
    return (
      <Page title="Today's 5 minutes" actions={back}>
        <Card title="Done for today">
          <Stack>
            <p>
              That is your practice for today — a {currentStreak(routineDays)} day streak. Short and often is exactly
              how voices improve; come back tomorrow.
            </p>
            <Row>
              <Button variant="primary" onClick={() => navigate('sing/profile')}>
                See your voice profile
              </Button>
              <Button onClick={() => navigate('sing')}>More exercises</Button>
            </Row>
          </Stack>
        </Card>
      </Page>
    )
  }

  return (
    <Page title="Today's 5 minutes" subtitle={routine.reason} actions={back}>
      <Stack>
        <Row>
          {routine.exerciseIds.map((id, index) => (
            <Chip key={id} tone={index < position ? 'good' : index === position ? 'voice' : undefined}>
              {index + 1}. {findExercise(id)?.title}
            </Chip>
          ))}
        </Row>
        <ExerciseFlow
          key={exercise.id}
          exercise={exercise}
          short
          continueLabel={isLast ? 'Finish' : 'Next exercise'}
          onContinue={advance}
        />
      </Stack>
    </Page>
  )
}
