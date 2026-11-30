import { useEffect } from 'react'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Progress, Row, Stack } from '@/shared/ui'
import { generalResources, practiceAdvice, type Curriculum } from './curriculum'
import { chooseInstrument, learnProgress, masteredCount, skillState, upNext } from './progress'
import { ResourceList } from './ResourceList'
import { SkillTree } from './SkillTree'

/** One instrument's overview: where you are, what is next, and the whole tree. */
export function InstrumentTab({ curriculum }: { curriculum: Curriculum }) {
  const { skills: statuses } = learnProgress.use()
  const { instrument } = curriculum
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

      <SkillTree curriculum={curriculum} statuses={statuses} onOpen={openSkill} />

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
