import type { ReactNode } from 'react'
import { Card, Stack } from '@/shared/ui'
import type { Exercise, Outcome, StepReview, Step } from '../exercises/types'

/** The result of a finished exercise: score, what was measured, and one thing to work on. */
export function OutcomeCard(props: {
  exercise: Exercise
  outcome: Outcome
  steps: Step[]
  reviews: StepReview[]
  actions: ReactNode
}) {
  const { exercise, outcome, steps, reviews } = props
  return (
    <Card title={`${exercise.title} — result`} actions={props.actions}>
      <Stack>
        <div className="sing-outcome">
          {outcome.score !== null && (
            <div className="sing-score" aria-label={`Score ${outcome.score} out of 100`}>
              <span className="sing-score__value">{outcome.score}</span>
              <span className="muted small">out of 100</span>
            </div>
          )}
          <dl className="sing-metrics">
            {outcome.metrics.map((metric) => (
              <div key={metric.label}>
                <dt className="muted small">{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="sing-tip">
          <h3>Work on this</h3>
          <p>{outcome.tip}</p>
        </div>

        {reviews.length > 1 && (
          <ol className="sing-reviews">
            {reviews.map((review, index) => (
              <li key={index} className={`sing-review sing-review--${review.tone}`}>
                <span className="muted">{steps[index]?.title}</span> {review.text}
              </li>
            ))}
          </ol>
        )}
      </Stack>
    </Card>
  )
}
