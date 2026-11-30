import { navigate } from '@/shared/router'
import { Button, Card, Chip, Notice, Row, Stack } from '@/shared/ui'
import { DrillCountdown } from './Countdown'
import { findSkill, resourcesFor, type Curriculum, type Skill } from './curriculum'
import { learnProgress, markSkill, recordPractice, skillState, startLearning, type SkillState } from './progress'
import { ResourceList } from './ResourceList'

const STATE_CHIP: Record<SkillState, { label: string; tone?: 'good' | 'instrument' }> = {
  locked: { label: 'Locked' },
  available: { label: 'Ready to start' },
  learning: { label: 'Learning', tone: 'instrument' },
  mastered: { label: 'Mastered', tone: 'good' },
}

/** Everything about one skill: what to learn, how to drill it, and how to know it is done. */
export function SkillPage({ curriculum, skill }: { curriculum: Curriculum; skill: Skill }) {
  const { skills: statuses } = learnProgress.use()
  const state = skillState(skill, statuses)
  const { instrument } = curriculum

  const missing = skill.requires.map((id) => findSkill(curriculum, id)!).filter((s) => statuses[s.id] !== 'mastered')
  const unlocks = curriculum.skills.filter((candidate) => candidate.requires.includes(skill.id))

  return (
    <Stack>
      <div>
        <Button variant="ghost" size="small" onClick={() => navigate(`learn/${instrument}`)}>
          ← {curriculum.title} skill tree
        </Button>
      </div>

      <Card>
        <Stack tight>
          <Row spread>
            <Row>
              <h2>{skill.title}</h2>
              <Chip tone={STATE_CHIP[state].tone}>{STATE_CHIP[state].label}</Chip>
            </Row>
            <span className="muted small">
              Stage {skill.stage} · {curriculum.stages[skill.stage - 1]}
            </span>
          </Row>
          <p>{skill.summary}</p>
          <StatusActions skill={skill} state={state} />
          {missing.length > 0 && state === 'locked' && (
            <Notice>
              Unlocks after: <SkillLinks instrument={instrument} skills={missing} />
            </Notice>
          )}
        </Stack>
      </Card>

      <Card title="What to learn">
        <ol className="learn-list">
          {skill.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Card>

      <Card title="Lessons">
        <ResourceList resources={resourcesFor(skill.id)} />
      </Card>

      <Card title="Drills">
        <Stack>
          {skill.drills.map((drill) => (
            <div key={drill.id} className="learn-drill">
              <Row spread>
                <h3>
                  {drill.title} <span className="muted">· {drill.minutes} min</span>
                </h3>
                <DrillCountdown
                  minutes={drill.minutes}
                  onDone={() => {
                    recordPractice(drill.minutes)
                    startLearning([skill.id])
                  }}
                />
              </Row>
              <p>{drill.how}</p>
            </div>
          ))}
        </Stack>
      </Card>

      <Notice>
        <strong>You've got it when:</strong> {skill.checkpoint}
      </Notice>

      {unlocks.length > 0 && (
        <p className="muted small">
          Mastering this unlocks: <SkillLinks instrument={instrument} skills={unlocks} />
        </p>
      )}
    </Stack>
  )
}

function StatusActions({ skill, state }: { skill: Skill; state: SkillState }) {
  return (
    <Row>
      {state === 'available' && (
        <Button variant="primary" onClick={() => markSkill(skill.id, 'learning')}>
          Start learning
        </Button>
      )}
      {state === 'learning' && (
        <Button variant="primary" onClick={() => markSkill(skill.id, 'mastered')}>
          I've got it — mark mastered
        </Button>
      )}
      {(state === 'available' || state === 'locked') && (
        <Button onClick={() => markSkill(skill.id, 'mastered')}>I already know this</Button>
      )}
      {state === 'mastered' && <Button onClick={() => markSkill(skill.id, 'learning')}>Needs more work</Button>}
      {(state === 'learning' || state === 'mastered') && (
        <Button variant="ghost" onClick={() => markSkill(skill.id, null)}>
          Reset
        </Button>
      )}
    </Row>
  )
}

function SkillLinks({ instrument, skills }: { instrument: string; skills: Skill[] }) {
  return (
    <>
      {skills.map((skill, index) => (
        <span key={skill.id}>
          {index > 0 && ', '}
          <a href={`#/learn/${instrument}/skill/${skill.id}`}>{skill.title}</a>
        </span>
      ))}
    </>
  )
}
