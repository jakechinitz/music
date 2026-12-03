import { useMemo, useState } from 'react'
import { dayKey, formatMinutes } from '@/shared/format'
import { Button, Card, Chip, Field, Row, Select, Stack } from '@/shared/ui'
import { curricula, instruments } from './curriculum'
import { chooseInstrument, learnProgress } from './progress'
import { dueSkills } from './review'
import {
  buildSession,
  isRest,
  MAX_SESSION_MINUTES,
  MIN_SESSION_MINUTES,
  SESSION_PRESETS,
  workMinutes,
  type SessionPlan,
} from './session'
import { SessionBlockList } from './SessionBlockList'
import { SessionRunner } from './SessionRunner'
import { beginRun, sessionRun } from './sessionRun'
import { startTimer } from './timer'

/** Plan a long practice day, or carry on with the one in progress. */
export function SessionTab() {
  const { run } = sessionRun.use()
  return run ? <SessionRunner run={run} /> : <SessionBuilder />
}

function SessionBuilder() {
  const progress = learnProgress.use()
  const [minutes, setMinutes] = useState<number>(SESSION_PRESETS[0].minutes)
  const curriculum = curricula[progress.instrument]
  const due = useMemo(() => dueSkills(curriculum, progress.reviews, dayKey()), [curriculum, progress.reviews])
  const plan = useMemo(() => buildSession(curriculum, progress.skills, minutes, due), [curriculum, progress.skills, minutes, due])

  const start = () => {
    const run = beginRun(plan)
    sessionRun.set({ run: { ...run, timer: startTimer(run.timer, Date.now()) } })
  }

  return (
    <Stack>
      <Card title="Build a session">
        <Stack>
          <Row>
            <Field label="Instrument">
              <Select value={progress.instrument} options={instruments} onChange={chooseInstrument} />
            </Field>
            {/* Not a <Field>: a label may only wrap one control. */}
            <div className="field">
              <span className="field__label">Length</span>
              <Row>
                {SESSION_PRESETS.map((preset) => (
                  <Button
                    key={preset.minutes}
                    variant={minutes === preset.minutes ? 'primary' : 'default'}
                    onClick={() => setMinutes(preset.minutes)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </Row>
            </div>
            <Field label="Custom (hours)">
              <input
                type="number"
                className="learn-hours"
                min={MIN_SESSION_MINUTES / 60}
                max={MAX_SESSION_MINUTES / 60}
                step={0.5}
                value={minutes / 60}
                onChange={(event) => {
                  const hours = Number(event.target.value)
                  if (hours > 0) setMinutes(Math.round(hours * 60))
                }}
              />
            </Field>
          </Row>
          <PlanSummary plan={plan} />
          <div>
            <Button variant="primary" size="large" onClick={start}>
              Start this session
            </Button>
          </div>
          <p className="muted small">
            The plan picks up from your skill tree and moves through as many skills as realistically fit, each with a
            lesson, drills and a later consolidation pass. Work comes in stretches of 30 minutes or less, because
            accuracy falls off after that. A long day introduces skills; the daily five minutes is what makes them
            permanent.
          </p>
        </Stack>
      </Card>

      <Card title="The plan">
        <SessionBlockList plan={plan} />
      </Card>
    </Stack>
  )
}

function PlanSummary({ plan }: { plan: SessionPlan }) {
  const work = workMinutes(plan)
  const offInstrument = plan.blocks.filter((block) => block.kind === 'hands-off').length
  const breaks = plan.blocks.filter(isRest).length
  return (
    <Row>
      <Chip tone="instrument">
        {plan.skillIds.length} {plan.skillIds.length === 1 ? 'skill' : 'skills'}
      </Chip>
      <Chip>{formatMinutes(work)} of practice</Chip>
      <Chip>
        {breaks} breaks · {formatMinutes(plan.totalMinutes - work)}
      </Chip>
      {offInstrument > 0 && <Chip>{offInstrument} hands-off blocks</Chip>}
    </Row>
  )
}
