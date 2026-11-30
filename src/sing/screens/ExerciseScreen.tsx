import { navigate } from '@/shared/router'
import { Button, Empty } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { findExercise } from '../exercises'
import { ExerciseFlow } from '../runner/ExerciseFlow'

/** A single exercise, opened from the exercise list. */
export function ExerciseScreen({ exerciseId }: { exerciseId: string | undefined }) {
  const exercise = findExercise(exerciseId)
  const back = <Button onClick={() => navigate('sing')}>← All exercises</Button>

  if (!exercise) {
    return (
      <Page title="Sing" actions={back}>
        <Empty>There is no exercise called "{exerciseId}".</Empty>
      </Page>
    )
  }
  return (
    <Page title={exercise.title} subtitle={exercise.trains} actions={back}>
      {/* Keyed so switching exercise starts from its intro. */}
      <ExerciseFlow key={exercise.id} exercise={exercise} continueLabel="Done" onContinue={() => navigate('sing')} />
    </Page>
  )
}
