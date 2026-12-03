import { useEffect } from 'react'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Progress, Row, Stack, Tabs } from '@/shared/ui'
import { AllLessons } from './AllLessons'
import { generalResources, practiceAdvice, type Curriculum } from './curriculum'
import { dayKey } from '@/shared/format'
import { chooseInstrument, learnProgress, masteredCount, skillState, upNext } from './progress'
import { dueSkills } from './review'
import { ResourceList } from './ResourceList'
import { SkillTree } from './SkillTree'

/** The path as a tree, or every lesson laid out in full. */
export type LessonView = 'tree' | 'all'

const VIEWS = [
  { value: 'tree', label: 'Skill tree' },
  { value: 'all', label: 'All lessons' },
] as const

/** One instrument's overview: where you are, what is next, and the whole tree. */
export function InstrumentTab({ curriculum, view }: { curriculum: Curriculum; view: LessonView }) {
  const { skills: statuses, reviews, checks } = learnProgress.use()
  const { instrument } = curriculum
  const due = dueSkills(curriculum, reviews, dayKey())
  useEffect(() => {
    chooseInstrument(instrument)
  }, [instrument])

  const mastered = masteredCount(curriculum, statuses)
  const [next] = upNext(curriculum, statuses)
  const openSkill = (skillId: string) => navigate(`learn/${instrument}/skill/${skillId}`)

  return (
    <Stack>
      <Card>
        <Row spread>
          <div className="grow">
            <Row>
              <h2>{curriculum.title}</h2>
              <span className="muted small">
                {mastered} of {curriculum.skills.length} skills mastered
              </span>
            </Row>
            <div className="learn-overview__bar">
              <Progress fraction={mastered / curriculum.skills.length} />
            </div>
          </div>
          {next ? (
            <Row>
              <div className="learn-overview__next">
                <span className="muted small">
                  {skillState(next, statuses) === 'learning' ? 'Keep going with' : 'Up next'}
                </span>
                <strong>{next.title}</strong>
              </div>
              <Button variant="primary" onClick={() => openSkill(next.id)}>
                Open
              </Button>
            </Row>
          ) : (
            <Chip tone="good">Every skill mastered</Chip>
          )}
        </Row>
      </Card>

      {due.length > 0 && (
        <Card>
          <Row spread>
            <span>
              <strong>{due.length === 1 ? '1 skill is' : `${due.length} skills are`} due for review:</strong>{' '}
              <span className="muted">{due.slice(0, 4).map((skill) => skill.title).join(', ')}{due.length > 4 ? '…' : ''}</span>
            </span>
            <Button onClick={() => navigate('learn/practice')}>Review</Button>
          </Row>
        </Card>
      )}

      {Object.keys(statuses).length === 0 && (
        <Card>
          <Row spread>
            <span>
              <strong>Already play a bit?</strong> <span className="muted">A few short tests find where you should start.</span>
            </span>
            <Button onClick={() => navigate(`learn/${instrument}/placement`)}>Find my level</Button>
          </Row>
        </Card>
      )}

      <div className="learn-view-switch">
        <Tabs value={view} tabs={VIEWS} onChange={(next) => navigate(next === 'all' ? `learn/${instrument}/all` : `learn/${instrument}`)} />
        <span className="muted small">
          Nothing is locked. The tree shows a good order; open any lesson whenever you like.{' '}
          <a href={`#/learn/${instrument}/placement`}>Find my level</a>
        </span>
      </div>

      {view === 'all' ? (
        <AllLessons curriculum={curriculum} statuses={statuses} onOpen={openSkill} />
      ) : (
        <SkillTree curriculum={curriculum} statuses={statuses} due={due} checks={checks} onOpen={openSkill} />
      )}

      <details className="learn-details">
        <summary>Recommended courses and books</summary>
        <ResourceList resources={generalResources[instrument]} />
      </details>
      <details className="learn-details">
        <summary>How to practise — what teachers and learners agree on</summary>
        <ul className="learn-list">
          {practiceAdvice[instrument].map((advice) => (
            <li key={advice}>{advice}</li>
          ))}
        </ul>
      </details>
    </Stack>
  )
}
