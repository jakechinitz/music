import { dayKey } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Notice, Row, Stack } from '@/shared/ui'
import { findSkill, type Curriculum, type Skill } from './curriculum'
import { isProven, learnProgress, markSkill, recordReview, skillState, type SkillState } from './progress'
import { RecallButtons } from './RecallButtons'
import { describeDue, type ReviewState } from './review'
import { SkillChecks } from './SkillChecks'
import { SkillContent } from './SkillContent'

export const STATE_CHIP: Record<SkillState, { label: string; tone?: 'good' | 'instrument' }> = {
  later: { label: 'Later on the path' },
  available: { label: 'Ready to start' },
  learning: { label: 'Learning', tone: 'instrument' },
  mastered: { label: 'Mastered', tone: 'good' },
}

/** Everything about one skill: what to learn, how to drill it, and how to know it is done. */
export function SkillPage({ curriculum, skill }: { curriculum: Curriculum; skill: Skill }) {
  const { skills: statuses, reviews, checks } = learnProgress.use()
  const state = skillState(skill, statuses)
  const { instrument } = curriculum
  const review = state === 'mastered' ? reviews[skill.id] : undefined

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
              {state === 'mastered' && skill.checks && (
                <Chip title={isProven(skill, checks) ? 'Every test for this skill has been passed.' : 'Marked by you; its tests have not all been passed.'}>
                  {isProven(skill, checks) ? 'measured' : 'your call'}
                </Chip>
              )}
            </Row>
            <span className="muted small">
              Stage {skill.stage} · {curriculum.stages[skill.stage - 1]}
            </span>
          </Row>
          <p>{skill.summary}</p>
          <StatusActions skill={skill} state={state} />
          {review && <ReviewStatus skillId={skill.id} review={review} />}
          {missing.length > 0 && state === 'later' && (
            <Notice>
              This builds on <SkillLinks instrument={instrument} skills={missing} />. You can start it now; it will come
              easier once {missing.length === 1 ? 'that is' : 'those are'} solid.
            </Notice>
          )}
        </Stack>
      </Card>

      {skill.checks && (
        <Card title={state === 'mastered' ? 'Test it again' : 'Prove it'}>
          <SkillChecks skill={skill} />
        </Card>
      )}

      <Card>
        <SkillContent skill={skill} timers />
      </Card>

      {unlocks.length > 0 && (
        <p className="muted small">
          Skills that build on this: <SkillLinks instrument={instrument} skills={unlocks} />
        </p>
      )}
    </Stack>
  )
}

function StatusActions({ skill, state }: { skill: Skill; state: SkillState }) {
  const measured = Boolean(skill.checks)
  return (
    <Row>
      {(state === 'available' || state === 'later') && (
        <Button variant="primary" onClick={() => markSkill(skill.id, 'learning')}>
          Start learning
        </Button>
      )}
      {state === 'learning' && (
        <Button variant={measured ? 'default' : 'primary'} onClick={() => markSkill(skill.id, 'mastered')}>
          {measured ? 'Mark mastered without the test' : "I've got it — mark mastered"}
        </Button>
      )}
      {(state === 'available' || state === 'later') && (
        <Button onClick={() => markSkill(skill.id, 'mastered', true)}>I already know this</Button>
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

/** When a mastered skill comes back for review, and the review itself once it is due. */
function ReviewStatus({ skillId, review }: { skillId: string; review: ReviewState }) {
  const today = dayKey()
  if (review.due > today) {
    return (
      <span className="muted small">
        Next review {describeDue(review, today)}. Each time it is still solid, the wait before the next one grows.
      </span>
    )
  }
  return (
    <Notice>
      <Stack tight>
        <span>This was due for review {describeDue(review, today)}. Play one of its drills for a minute, then say how it went.</span>
        <RecallButtons onRate={(recall) => recordReview(skillId, recall)} />
      </Stack>
    </Notice>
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
