import { formatDate } from '@/shared/format'
import { Chip, Row, Stack } from '@/shared/ui'
import { CheckRunner, headline } from './checks/CheckRunner'
import { briefFor } from './checks'
import type { Skill } from './curriculum'
import { checkKey, learnProgress, recordCheck } from './progress'

/**
 * A skill's measured tests. Passing all of them is what marks the skill
 * mastered; each shows when it was last passed and what the last try scored.
 */
export function SkillChecks({ skill }: { skill: Skill }) {
  const { checks: records } = learnProgress.use()
  const checks = skill.checks ?? []

  return (
    <Stack>
      <p className="muted small">
        {checks.length === 1 ? 'Pass this test' : `Pass these ${checks.length} tests`} and the skill is marked mastered: the
        microphone listens and tells you exactly what it measured. Nothing is played back while it listens.
      </p>
      {checks.map((check, part) => {
        const record = records[checkKey(skill.id, part)]
        return (
          <div key={briefFor(check).title} className="learn-drill">
            <Stack tight>
              {record && (
                <Row>
                  {record.passedOn ? <Chip tone="good">Passed {formatDate(record.passedOn)}</Chip> : <Chip>Not passed yet</Chip>}
                  <span className="muted small">Last try: {record.result}</span>
                </Row>
              )}
              <CheckRunner check={check} onOutcome={(outcome) => recordCheck(skill, part, outcome.passed, headline(outcome))} />
            </Stack>
          </div>
        )
      })}
    </Stack>
  )
}
