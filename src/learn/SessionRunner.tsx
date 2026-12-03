import { useState } from 'react'
import { dayKey, formatClock, formatMinutes } from '@/shared/format'
import { Button, Card, Chip, Notice, Progress, Row, Stack } from '@/shared/ui'
import { chime, useCountdown } from './Countdown'
import { curricula, findSkill, resourcesFor, type Curriculum } from './curriculum'
import { learnProgress, markSkill, recordPractice, recordReview, startLearning } from './progress'
import { RecallButtons } from './RecallButtons'
import { ResourceList } from './ResourceList'
import { isRest, type SessionBlock } from './session'
import { blockKindLabel, SessionBlockList } from './SessionBlockList'
import { currentBlock, goToBlock, isFinished, minutesDone, sessionRun, type SessionRun } from './sessionRun'
import { isRunning, pauseTimer, startTimer } from './timer'

/** A block that ran out this long ago ended while the app was closed, so do not chain on from it. */
const STALE_AFTER_MS = 10_000

/** Walks through a session block by block. All state lives in the `sessionRun` store. */
export function SessionRunner({ run }: { run: SessionRun }) {
  const curriculum = curricula[run.plan.instrument]
  const block = currentBlock(run)
  const save = (next: SessionRun | null) => sessionRun.set({ run: next })
  const { reviews } = learnProgress.use()
  /** Index of a review block that has been played and is waiting to be rated. */
  const [rating, setRating] = useState<number | null>(null)
  const review = block?.kind === 'review' && block.skillId ? reviews[block.skillId] : undefined
  const reviewDue = Boolean(review && review.due <= dayKey())

  /** Moves to the next block, logging the current one only if it was actually done. */
  const advance = (completed: boolean) => {
    if (block && completed && !isRest(block)) recordPractice(block.minutes)
    if (block?.kind === 'learn' && block.skillId && completed) startLearning([block.skillId])
    save(goToBlock(run, run.index + 1, Date.now()))
  }

  /** A review that was due is rated before moving on, which sets when it comes back. */
  const complete = () => (reviewDue ? setRating(run.index) : advance(true))

  const left = useCountdown(run.timer, () => {
    const expiredAgo = Date.now() - (run.timer.endsAt ?? 0)
    if (expiredAgo > STALE_AFTER_MS) return save({ ...run, timer: { remainingMs: 0, endsAt: null } })
    void chime()
    complete()
  })

  const running = isRunning(run.timer)
  const toggle = () =>
    save({ ...run, timer: running ? pauseTimer(run.timer, Date.now()) : startTimer(run.timer, Date.now()) })

  return (
    <div className="learn-columns learn-columns--wide">
      <Stack>
        <Card>
          <Stack tight>
            <Row spread>
              <span className="muted small">
                {isFinished(run)
                  ? 'Session complete'
                  : `Block ${run.index + 1} of ${run.plan.blocks.length} · ${formatMinutes(run.plan.totalMinutes - minutesDone(run))} to go`}
              </span>
              <Button
                size="small"
                variant="danger"
                onClick={() => (isFinished(run) || confirm('End this session? Your practice so far stays logged.')) && save(null)}
              >
                {isFinished(run) ? 'Close session' : 'End session'}
              </Button>
            </Row>
            <Progress fraction={minutesDone(run) / run.plan.totalMinutes} />
          </Stack>
        </Card>

        {block ? (
          <Card>
            <Stack>
              <Row spread>
                <Chip tone={isRest(block) ? 'good' : block.handsOn ? 'instrument' : 'voice'}>
                  {blockKindLabel(block.kind)} · {block.minutes} min
                </Chip>
                <span className="learn-clock">{left === 0 ? "Time's up" : formatClock(Math.ceil(left / 1000))}</span>
              </Row>
              <h2>{block.title}</h2>
              <p className="learn-instructions">{block.detail}</p>
              <BlockLesson block={block} curriculum={curriculum} />
              {rating === run.index && block.skillId ? (
                <RecallButtons
                  onRate={(recall) => {
                    recordReview(block.skillId!, recall)
                    advance(true)
                  }}
                />
              ) : (
                <Row>
                  <Button variant="primary" onClick={complete}>
                    Done — next
                  </Button>
                  {left > 0 && <Button onClick={toggle}>{running ? 'Pause' : 'Start'}</Button>}
                  <Button variant="ghost" onClick={() => advance(false)}>
                    Skip
                  </Button>
                  {run.index > 0 && (
                    <Button variant="ghost" onClick={() => save(goToBlock(run, run.index - 1, Date.now()))}>
                      Back
                    </Button>
                  )}
                </Row>
              )}
            </Stack>
          </Card>
        ) : (
          <Notice>
            That is the whole session — well done. Tick off anything you mastered, then close the session. Tomorrow's
            five minutes will keep today's work alive.
          </Notice>
        )}

        <SkillChecklist run={run} curriculum={curriculum} />
      </Stack>

      <Card title="Timetable">
        <SessionBlockList
          plan={run.plan}
          current={run.index}
          onJump={(index) => save(goToBlock(run, index, Date.now()))}
        />
      </Card>
    </div>
  )
}

/** For a lesson block, the skill's steps and lessons inline, so there is no need to leave the session. */
function BlockLesson({ block, curriculum }: { block: SessionBlock; curriculum: Curriculum }) {
  const skill = block.skillId ? findSkill(curriculum, block.skillId) : undefined
  if (!skill) return null
  if (block.kind !== 'learn') {
    return (
      <p className="muted small">
        Part of <a href={`#/learn/${curriculum.instrument}/skill/${skill.id}`}>{skill.title}</a>
      </p>
    )
  }
  return (
    <Stack tight>
      <ol className="learn-list">
        {skill.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <ResourceList resources={resourcesFor(skill.id)} />
      <Notice>
        <strong>You've got it when:</strong> {skill.checkpoint}
      </Notice>
    </Stack>
  )
}

function SkillChecklist({ run, curriculum }: { run: SessionRun; curriculum: Curriculum }) {
  const { skills: statuses } = learnProgress.use()
  if (run.plan.skillIds.length === 0) return null

  return (
    <Card title="Skills in this session">
      <Stack tight>
        <p className="muted small">Tick a skill when you pass its checkpoint. That unlocks what comes after it.</p>
        {run.plan.skillIds.map((skillId) => {
          const skill = findSkill(curriculum, skillId)!
          const mastered = statuses[skillId] === 'mastered'
          return (
            <label key={skillId} className="learn-check">
              <input
                type="checkbox"
                checked={mastered}
                onChange={() => markSkill(skillId, mastered ? 'learning' : 'mastered')}
              />
              <span>
                <strong>{skill.title}</strong> <span className="muted small">— {skill.checkpoint}</span>
              </span>
            </label>
          )
        })}
      </Stack>
    </Card>
  )
}
