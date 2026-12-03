import { useState } from 'react'
import { navigate } from '@/shared/router'
import { VideoList } from '@/shared/ui/VideoList'
import { Button, Card, Notice, Row, Stack } from '@/shared/ui'
import type { Exercise, Outcome, Step, StepReview, Take } from '../exercises/types'
import { FULL_VIEW, PRESET_RANGES } from '../range'
import { recordResult, setGuideWhileSinging, setRange, singStore } from '../store'
import { videosForExercise } from '../videos'
import { ExerciseRunner } from './ExerciseRunner'
import { OutcomeCard } from './OutcomeCard'

type Stage =
  | { kind: 'intro' }
  | { kind: 'running'; steps: Step[] }
  | { kind: 'outcome'; steps: Step[]; outcome: Outcome; reviews: StepReview[] }

/**
 * One exercise from explanation to result: intro → singing → outcome. Used on
 * its own from the exercise list and chained together by the daily routine.
 */
export function ExerciseFlow(props: {
  exercise: Exercise
  /** Fewer rounds, for the daily routine. */
  short?: boolean
  /** Label and action of the button that leaves the result screen. */
  continueLabel: string
  onContinue: () => void
}) {
  const { exercise, short = false } = props
  const { range, guideWhileSinging } = singStore.use()
  const [stage, setStage] = useState<Stage>({ kind: 'intro' })

  if (exercise.needsRange && !range) return <RangeNeeded />
  const planRange = range ?? FULL_VIEW

  const start = () => setStage({ kind: 'running', steps: exercise.plan(planRange, { short, seed: Date.now() }) })

  const finish = (steps: Step[], takes: Take[], reviews: StepReview[]) => {
    const outcome = exercise.evaluate(takes, planRange)
    // Only keep results where something was actually heard.
    if (outcome.metrics.length > 0) recordResult(exercise.id, outcome.score, outcome.aspects)
    if (outcome.range) setRange(outcome.range)
    setStage({ kind: 'outcome', steps, outcome, reviews })
  }

  if (stage.kind === 'running') {
    return (
      <Card>
        <ExerciseRunner
          exercise={exercise}
          steps={stage.steps}
          guideWhileSinging={guideWhileSinging && exercise.playsReference}
          onDone={(takes, reviews) => finish(stage.steps, takes, reviews)}
          onStop={() => setStage({ kind: 'intro' })}
        />
      </Card>
    )
  }

  if (stage.kind === 'outcome') {
    return (
      <OutcomeCard
        exercise={exercise}
        outcome={stage.outcome}
        steps={stage.steps}
        reviews={stage.reviews}
        actions={
          <>
            <Button onClick={start}>Again</Button>
            <Button variant="primary" onClick={props.onContinue}>
              {props.continueLabel}
            </Button>
          </>
        }
      />
    )
  }

  return (
    <Card title={exercise.title}>
      <Stack>
        <p>{exercise.why}</p>
        <ol className="sing-howto">
          {exercise.howTo.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>

        {videosForExercise(exercise.id).length > 0 && (
          <details className="sing-videos">
            <summary>Watch a teacher show it</summary>
            <VideoList videos={videosForExercise(exercise.id)} compact />
          </details>
        )}

        {exercise.playsReference && (
          <Notice>
            <Stack tight>
              <span>
                This exercise plays notes for you to copy. Headphones are best, so the microphone hears only your voice.
              </span>
              <label className="row">
                <input
                  type="checkbox"
                  checked={guideWhileSinging}
                  onChange={(event) => setGuideWhileSinging(event.target.checked)}
                />
                Keep playing guide notes while I sing (only with headphones)
              </label>
            </Stack>
          </Notice>
        )}

        <Row spread>
          <span className="muted small">
            About {short ? 1 : exercise.minutes} min. Stop if anything hurts or feels scratchy.
          </span>
          <Button variant="primary" size="large" onClick={start}>
            Start
          </Button>
        </Row>
      </Stack>
    </Card>
  )
}

/** Shown instead of an exercise when its notes cannot be placed yet. */
function RangeNeeded() {
  return (
    <Card title="First, find your range">
      <Stack>
        <p>
          Exercises place their notes in the comfortable middle of <em>your</em> voice. Measuring your range takes about
          a minute.
        </p>
        <Row>
          <Button variant="primary" onClick={() => navigate('sing/exercise/range-finder')}>
            Find my range
          </Button>
          <span className="muted small">or start from a typical range:</span>
          {PRESET_RANGES.map((preset) => (
            <Button key={preset.label} size="small" onClick={() => setRange(preset.range)}>
              {preset.label}
            </Button>
          ))}
        </Row>
      </Stack>
    </Card>
  )
}
