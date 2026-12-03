import { dayKey } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Progress, Row, Stack } from '@/shared/ui'
import { curricula, instruments } from './curriculum'
import { isPractised, learnProgress, masteredCount, streak, upNext } from './progress'
import { dueSkills } from './review'
import { sessionRun } from './sessionRun'

/** Home screen summary: streak, today's practice, and the next skill on each instrument. */
export default function LearnHomeCard() {
  const progress = learnProgress.use()
  const { run } = sessionRun.use()
  const today = dayKey()
  const doneToday = isPractised(progress.days[today])
  const days = streak(progress.days, today)

  return (
    <Card title="Learn" actions={<Chip tone={days > 0 ? 'good' : undefined}>{days}-day streak</Chip>}>
      <Stack>
        <Row spread>
          <span>{doneToday ? "✓ Today's 5 minutes are done" : "Today's 5 minutes are waiting"}</span>
          <Button variant={doneToday ? 'default' : 'primary'} onClick={() => navigate('learn/practice')}>
            {doneToday ? 'Practise again' : 'Start practice'}
          </Button>
        </Row>

        {instruments.map(({ value: instrument, label }) => {
          const curriculum = curricula[instrument]
          const [next] = upNext(curriculum, progress.skills)
          const mastered = masteredCount(curriculum, progress.skills)
          const due = dueSkills(curriculum, progress.reviews, today).length
          return (
            <div key={instrument} className="stack stack--tight">
              <Row spread>
                <a href={`#/learn/${instrument}`}>{label}</a>
                <span className="muted small">
                  {due > 0 && `${due} to review · `}
                  {mastered}/{curriculum.skills.length} skills
                </span>
              </Row>
              <Progress fraction={mastered / curriculum.skills.length} />
              {next && (
                <span className="small">
                  <span className="muted">Next: </span>
                  <a href={`#/learn/${instrument}/skill/${next.id}`}>{next.title}</a>
                </span>
              )}
            </div>
          )
        })}

        {run && (
          <Button onClick={() => navigate('learn/session')}>Resume your {curricula[run.plan.instrument].title} session</Button>
        )}
      </Stack>
    </Card>
  )
}
