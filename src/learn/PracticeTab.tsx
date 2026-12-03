import { useMemo, useState } from 'react'
import { dayKey, formatClock } from '@/shared/format'
import { assignedTo, assignments, daysBetween, isStale, markAssignedPractised } from '@/shared/practice/assignments'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Notice, Row, Select, Stack } from '@/shared/ui'
import { chime, useCountdown } from './Countdown'
import { curricula, instruments } from './curriculum'
import { buildDailyPractice, buildReviewPractice, type PracticeItem } from './practice'
import { PracticeCalendar } from './PracticeCalendar'
import { chooseInstrument, isPractised, learnProgress, recordPractice, recordReview, startLearning, streak } from './progress'
import { RecallButtons } from './RecallButtons'
import { dueSkills, type Recall } from './review'
import { isRunning, newTimer, pauseTimer, startTimer, type Timer } from './timer'

/** A practice in progress. It keeps its own copy of the drills so progress changes cannot reshuffle it. */
interface Run {
  items: PracticeItem[]
  index: number
  timer: Timer
  minutesDone: number
  /** The current item is a review that has been played and is waiting to be rated. */
  rating: boolean
}

const KIND_CHIP = {
  review: { label: 'Review', tone: 'good' },
  coach: { label: 'From your coach', tone: 'voice' },
  drill: { label: 'Drill', tone: 'instrument' },
} as const

export function PracticeTab() {
  const progress = learnProgress.use()
  const { drills } = assignments.use()
  const today = dayKey()
  const curriculum = curricula[progress.instrument]
  const due = useMemo(() => dueSkills(curriculum, progress.reviews, today), [curriculum, progress.reviews, today])
  const [fromCoach] = assignedTo(drills, progress.instrument)
  const assigned = fromCoach && !isStale(fromCoach, today) ? fromCoach : null
  const items = useMemo(
    () => buildDailyPractice(curriculum, progress.skills, today, { due, assigned }),
    [curriculum, progress.skills, today, due, assigned],
  )
  const [run, setRun] = useState<Run | null>(null)
  const doneToday = isPractised(progress.days[today])

  const start = (chosen: PracticeItem[]) =>
    setRun({ items: chosen, index: 0, timer: startTimer(newTimer(chosen[0].minutes), Date.now()), minutesDone: 0, rating: false })

  const finish = (finished: Run) => {
    recordPractice(finished.minutesDone, finished.minutesDone > 0)
    startLearning(finished.items.flatMap((item) => (item.kind === 'drill' && item.skillId ? [item.skillId] : [])))
    setRun(null)
  }

  return (
    <div className="learn-columns">
      <Stack>
        {run ? (
          <PracticeRunner run={run} onChange={setRun} onFinish={finish} />
        ) : (
          <Card
            title="Today's 5 minutes"
            actions={<Select value={progress.instrument} options={instruments} onChange={chooseInstrument} />}
          >
            <Stack>
              {doneToday && <Notice>✓ Done for today. Come back tomorrow — or go again if you feel like it.</Notice>}
              <ol className="learn-plan">
                {items.map((item) => (
                  <li key={item.key}>
                    <Row spread>
                      <span>
                        <strong>{item.title}</strong>{' '}
                        <span className="muted small">
                          {item.kind === 'review' ? 'review of' : item.kind === 'coach' ? 'for:' : 'from'} {item.from}
                        </span>
                      </span>
                      <span className="muted mono">{item.minutes} min</span>
                    </Row>
                  </li>
                ))}
              </ol>
              <div>
                <Button variant="primary" size="large" onClick={() => start(items)}>
                  {doneToday ? 'Go again' : 'Start'}
                </Button>
              </div>
              {fromCoach && !assigned && (
                <Notice>
                  Your coach set “{fromCoach.title}” {daysBetween(fromCoach.since, today)} days ago. It has left your daily practice
                  because it is probably out of date.{' '}
                  <Button size="small" onClick={() => navigate('coach')}>
                    Record a new check-up
                  </Button>
                </Notice>
              )}
              <p className="muted small">
                Short and daily beats long and rare. Each day starts with whatever old skill is due for review, then the
                drill from your last check-up, then what you are learning now.
              </p>
            </Stack>
          </Card>
        )}

        {!run && due.length > 1 && (
          <Card title={`${due.length} skills due for review`}>
            <Stack tight>
              <p className="muted small">
                A minute on each keeps them from fading. Skills you keep solid come back less and less often.
              </p>
              <Row>
                {due.slice(0, 8).map((skill) => (
                  <Chip key={skill.id}>{skill.title}</Chip>
                ))}
              </Row>
              <div>
                <Button onClick={() => start(buildReviewPractice(due, today))}>Review them now</Button>
              </div>
            </Stack>
          </Card>
        )}
      </Stack>

      <Card title={`${streak(progress.days, today)}-day streak`}>
        <PracticeCalendar days={progress.days} today={today} />
      </Card>
    </div>
  )
}

function PracticeRunner(props: { run: Run; onChange: (run: Run) => void; onFinish: (run: Run) => void }) {
  const { run, onChange, onFinish } = props
  const item = run.items[run.index]

  /** Moves on, counting the current item only if it was actually done. */
  const advance = (completed: boolean) => {
    const minutesDone = run.minutesDone + (completed ? item.minutes : 0)
    const next = run.items[run.index + 1]
    if (completed && item.assignedId) markAssignedPractised(item.assignedId, dayKey())
    if (!next) return onFinish({ ...run, minutesDone })
    onChange({ ...run, minutesDone, index: run.index + 1, rating: false, timer: startTimer(newTimer(next.minutes), Date.now()) })
  }

  /** A finished review is rated before moving on; anything else just moves on. */
  const complete = () => {
    void chime()
    if (item.kind === 'review' && item.skillId) onChange({ ...run, rating: true, timer: pauseTimer(run.timer, Date.now()) })
    else advance(true)
  }

  const rate = (recall: Recall) => {
    recordReview(item.skillId!, recall)
    advance(true)
  }

  const left = useCountdown(run.timer, complete)
  const running = isRunning(run.timer)
  const chip = KIND_CHIP[item.kind]

  return (
    <Card>
      <Stack>
        <Row spread>
          <Row>
            <Chip tone={chip.tone}>{chip.label}</Chip>
            <span className="muted small">
              {run.index + 1} of {run.items.length} · {item.from}
            </span>
          </Row>
          {!run.rating && <span className="learn-clock">{formatClock(Math.ceil(left / 1000))}</span>}
        </Row>
        <h2>{item.title}</h2>
        <p className="learn-instructions">{item.how}</p>
        {run.rating ? (
          <RecallButtons onRate={rate} />
        ) : (
          <Row>
            <Button variant="primary" onClick={complete}>
              Done — next
            </Button>
            <Button
              onClick={() =>
                onChange({ ...run, timer: running ? pauseTimer(run.timer, Date.now()) : startTimer(run.timer, Date.now()) })
              }
            >
              {running ? 'Pause' : 'Resume'}
            </Button>
            <Button variant="ghost" onClick={() => advance(false)}>
              Skip
            </Button>
          </Row>
        )}
      </Stack>
    </Card>
  )
}
