import { dayKey } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Row, Stack } from '@/shared/ui'
import { AssignedDrillCard } from '@/shared/practice/AssignedDrillCard'
import { exercises, findExercise } from '../exercises'
import { ASPECTS } from '../profile'
import { closestVoiceType, formatRange, formatSpan } from '../range'
import { buildRoutine, currentStreak } from '../routine'
import { singStore } from '../store'
import type { ExerciseResult } from '../types'

/** The Sing start screen: today's routine, the singer's range, and every exercise. */
export function PracticeScreen() {
  const state = singStore.use()
  const routine = buildRoutine(state)
  const streak = currentStreak(state.routineDays)
  const doneToday = state.routineDays.includes(dayKey())

  return (
    <Stack>
      <AssignedDrillCard area="voice" />
      <div className="card-grid">
        <Card title="Today's 5 minutes">
          <Stack tight>
            <Row>
              <Chip tone={streak > 0 ? 'good' : undefined}>{streak} day streak</Chip>
              {doneToday && <Chip tone="good">done today</Chip>}
            </Row>
            <p className="muted small">{routine.reason}</p>
            <ol className="sing-routine-list">
              {routine.exerciseIds.map((id) => (
                <li key={id}>{findExercise(id)?.title}</li>
              ))}
            </ol>
            <PracticeDays days={state.routineDays} />
            <div>
              <Button variant="primary" onClick={() => navigate('sing/routine')}>
                {doneToday ? 'Go again' : 'Start'}
              </Button>
            </div>
          </Stack>
        </Card>

        <Card title="Your range">
          {state.range ? (
            <Stack tight>
              <p className="sing-big">{formatRange(state.range)}</p>
              <p className="muted small">
                {formatSpan(state.range)} · closest to a {closestVoiceType(state.range)} range (a rough guide only)
              </p>
              <div>
                <Button size="small" onClick={() => navigate('sing/exercise/range-finder')}>
                  Measure again
                </Button>
              </div>
            </Stack>
          ) : (
            <Stack tight>
              <p className="muted">Not measured yet. It takes a minute and makes every exercise fit your voice.</p>
              <div>
                <Button variant="primary" onClick={() => navigate('sing/exercise/range-finder')}>
                  Find my range
                </Button>
              </div>
            </Stack>
          )}
        </Card>
      </div>

      <h2>Exercises</h2>
      <div className="card-grid">
        {exercises.map((exercise) => {
          const trained = ASPECTS.filter((aspect) => aspect.exerciseId === exercise.id)
          const last = lastScore(state.results, exercise.id)
          return (
            <Card key={exercise.id} title={exercise.title} className="sing-exercise-card">
              <Stack tight>
                <p>{exercise.trains}</p>
                <Row>
                  <Chip>{exercise.minutes} min</Chip>
                  {trained.map((aspect) => (
                    <Chip key={aspect.id} tone="voice">
                      {aspect.label}
                    </Chip>
                  ))}
                  {last !== null && <Chip tone="good">last: {last}</Chip>}
                </Row>
                <div>
                  <Button onClick={() => navigate(`sing/exercise/${exercise.id}`)}>Open</Button>
                </div>
              </Stack>
            </Card>
          )
        })}
      </div>
    </Stack>
  )
}

/** The last two weeks as a row of dots, filled on days the routine was done. */
function PracticeDays({ days }: { days: string[] }) {
  const practised = new Set(days)
  const recent = Array.from({ length: 14 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (13 - index))
    return dayKey(date)
  })
  return (
    <div className="sing-days" aria-label="Practice over the last two weeks">
      {recent.map((day) => (
        <span key={day} title={day} className={practised.has(day) ? 'sing-day sing-day--done' : 'sing-day'} />
      ))}
    </div>
  )
}

function lastScore(results: ExerciseResult[], exerciseId: string): number | null {
  return results.findLast((result) => result.exerciseId === exerciseId && result.score !== null)?.score ?? null
}
