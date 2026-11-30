import { useEffect, useRef, useState } from 'react'
import { describeMicrophoneError } from '@/shared/audio/microphone'
import { Button, Notice, Row, Stack } from '@/shared/ui'
import type { Exercise, Step, StepReview, Take } from '../exercises/types'
import type { VoiceRange } from '../types'
import { PitchRoll } from './PitchRoll'
import { ExerciseSession, type Phase } from './session'

/** Semitones shown above and below the targets, so the singer can see a miss. */
const VIEW_MARGIN = 5

/**
 * The screen for an exercise in progress: what to do right now, the live pitch
 * display, and feedback after each step. Starts as soon as it is mounted.
 */
export function ExerciseRunner(props: {
  exercise: Exercise
  steps: Step[]
  guideWhileSinging: boolean
  onDone: (takes: Take[], reviews: StepReview[]) => void
  onStop: () => void
}) {
  const { exercise, steps, guideWhileSinging } = props
  const [session, setSession] = useState<ExerciseSession | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'starting' })
  const [singingSince, setSingingSince] = useState(0)
  const [reviews, setReviews] = useState<StepReview[]>([])
  const [error, setError] = useState<string | null>(null)
  const onDone = useRef(props.onDone)
  onDone.current = props.onDone

  useEffect(() => {
    const collected: StepReview[] = []
    const session = new ExerciseSession(exercise, steps, { guideWhileSinging }, (next) => {
      setPhase(next)
      if (next.kind === 'sing') setSingingSince(next.startedAt)
      if (next.kind === 'review') {
        collected.push(next.review)
        setReviews([...collected])
      }
      if (next.kind === 'done') onDone.current(next.takes, collected)
    })
    setSession(session)
    setReviews([])
    session.run().catch((cause) => setError(describeMicrophoneError(cause)))
    return () => session.stop()
  }, [exercise, steps, guideWhileSinging])

  if (error) {
    return (
      <Stack>
        <Notice tone="bad">{error}</Notice>
        <div>
          <Button onClick={props.onStop}>Back</Button>
        </div>
      </Stack>
    )
  }

  const stepIndex = 'stepIndex' in phase ? phase.stepIndex : 0
  const step = steps[stepIndex]
  const listening = phase.kind === 'sing'
  // Bars stay up through the review so the singer can see how the step went.
  const showTargets = phase.kind === 'sing' || phase.kind === 'review'
  const targets = showTargets ? step.targets.map((target) => ({ ...target, start: target.start + singingSince })) : []

  return (
    <Stack>
      <Row spread>
        <div>
          <p className="muted small">
            Step {stepIndex + 1} of {steps.length}
          </p>
          <h2>{step.title}</h2>
        </div>
        <Row>
          {listening && (
            <Button variant="primary" onClick={() => session?.finishStep()}>
              {steps.length === 1 ? 'Finish' : 'Next step'}
            </Button>
          )}
          <Button onClick={props.onStop}>Stop</Button>
        </Row>
      </Row>

      <StatusLine phase={phase} step={step} />

      {session && <PitchRoll source={session} targets={targets} view={viewFor(step)} />}

      {reviews.length > 0 && (
        <ol className="sing-reviews">
          {reviews.map((review, index) => (
            <li key={index} className={`sing-review sing-review--${review.tone}`}>
              <span className="muted">{steps[index].title}</span> {review.text}
            </li>
          ))}
        </ol>
      )}
    </Stack>
  )
}

/** One line telling the singer what is happening and what to do. */
function StatusLine({ phase, step }: { phase: Phase; step: Step }) {
  switch (phase.kind) {
    case 'starting':
      return <p className="sing-status">Opening the microphone…</p>
    case 'listen':
      return <p className="sing-status sing-status--listen">Listen…</p>
    case 'sing':
      return (
        <div className="sing-status sing-status--sing">
          <p>{step.prompt}</p>
          {/* Keyed so the countdown restarts with each step. */}
          <div className="sing-countdown" key={phase.stepIndex}>
            <div className="sing-countdown__bar" style={{ animationDuration: `${step.seconds}s` }} />
          </div>
        </div>
      )
    case 'review':
      return <p className={`sing-status sing-review--${phase.review.tone}`}>{phase.review.text}</p>
    case 'done':
      return <p className="sing-status">Done.</p>
  }
}

function viewFor(step: Step): VoiceRange {
  if (step.view) return step.view
  const notes = step.targets.map((target) => target.midi)
  return { low: Math.min(...notes) - VIEW_MARGIN, high: Math.max(...notes) + VIEW_MARGIN }
}
