import { useMemo, useState } from 'react'
import { dayKey, formatClock } from '@/shared/format'
import { Button, Card, Chip, Notice, Row, Select, Stack } from '@/shared/ui'
import { chime, useCountdown } from './Countdown'
import { curricula, instruments } from './curriculum'
import { buildDailyPractice, type PracticeItem } from './practice'
import { PracticeCalendar } from './PracticeCalendar'
import { chooseInstrument, isPractised, learnProgress, recordPractice, startLearning, streak } from './progress'
import { isRunning, newTimer, pauseTimer, startTimer, type Timer } from './timer'

/** A practice in progress. It keeps its own copy of the drills so progress changes cannot reshuffle it. */
interface Run {
  items: PracticeItem[]
  index: number
  timer: Timer
  minutesDone: number
}

export function PracticeTab() {
  const progress = learnProgress.use()
  const today = dayKey()
  const curriculum = curricula[progress.instrument]
  const items = useMemo(
    () => buildDailyPractice(curriculum, progress.skills, today),
    [curriculum, progress.skills, today],
  )
  const [run, setRun] = useState<Run | null>(null)
  const doneToday = isPractised(progress.days[today])

  const start = () => setRun({ items, index: 0, timer: startTimer(newTimer(items[0].minutes), Date.now()), minutesDone: 0 })

  const finish = (finished: Run) => {
    recordPractice(finished.minutesDone, finished.minutesDone > 0)
    startLearning(finished.items.filter((item) => !item.review).map((item) => item.skill.id))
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
                  <li key={item.drill.id}>
                    <Row spread>
                      <span>
                        <strong>{item.drill.title}</strong>{' '}
                        <span className="muted small">
                          {item.review ? 'review of' : 'from'} {item.skill.title}
                        </span>
                      </span>
                      <span className="muted mono">{item.minutes} min</span>
                    </Row>
                  </li>
                ))}
              </ol>
              <div>
                <Button variant="primary" size="large" onClick={start}>
                  {doneToday ? 'Go again' : 'Start'}
                </Button>
              </div>
              <p className="muted small">
                Short and daily beats long and rare: five focused minutes every day builds skill faster than an hour
                once a week. The drills rotate each day and always include one quick review.
              </p>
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

  /** Moves on, counting the current drill only if it was actually done. */
  const advance = (completed: boolean) => {
    const minutesDone = run.minutesDone + (completed ? item.minutes : 0)
    const next = run.items[run.index + 1]
    if (completed) void chime()
    if (!next) return onFinish({ ...run, minutesDone })
    onChange({ ...run, minutesDone, index: run.index + 1, timer: startTimer(newTimer(next.minutes), Date.now()) })
  }

  const left = useCountdown(run.timer, () => advance(true))
  const running = isRunning(run.timer)

  return (
    <Card>
      <Stack>
        <Row spread>
          <Row>
            <Chip tone={item.review ? 'good' : 'instrument'}>{item.review ? 'Review' : 'Drill'}</Chip>
            <span className="muted small">
              {run.index + 1} of {run.items.length} · {item.skill.title}
            </span>
          </Row>
          <span className="learn-clock">{formatClock(Math.ceil(left / 1000))}</span>
        </Row>
        <h2>{item.drill.title}</h2>
        <p className="learn-instructions">{item.drill.how}</p>
        <Row>
          <Button variant="primary" onClick={() => advance(true)}>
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
      </Stack>
    </Card>
  )
}
