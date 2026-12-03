import { useState } from 'react'
import { navigate } from '@/shared/router'
import { Button, Card, Chip, Notice, Row, Stack } from '@/shared/ui'
import { CheckRunner, headline } from './checks/CheckRunner'
import type { CheckOutcome } from './checks'
import { findSkill, type Curriculum } from './curriculum'
import { afterTest, placementPart, rungs, startPlacement, type Experience, type Placement } from './placement'
import { recordPlacementTest } from './progress'

const EXPERIENCE: { value: Experience; label: string; detail: string }[] = [
  { value: 'new', label: 'I am just starting', detail: 'Begin with the first test.' },
  { value: 'some', label: 'I can play a few things', detail: 'Begin about a third of the way up.' },
  { value: 'comfortable', label: 'I play songs or pieces comfortably', detail: 'Begin near the top.' },
]

/**
 * Finds where someone who already plays should start: a handful of measured
 * tests instead of ticking boxes. Each pass marks that skill, and everything it
 * is built on, as known.
 */
export function PlacementPage({ curriculum }: { curriculum: Curriculum }) {
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null)
  const back = () => navigate(`learn/${curriculum.instrument}`)

  if (!placement) {
    return (
      <Card title="Find your level">
        <Stack>
          <p>
            A few short tests with the microphone, three to six minutes in all. Each one you pass marks that skill and
            everything it builds on as known, so the app starts you in the right place. Skills it cannot hear, such as
            reading music, stay for you to tick off.
          </p>
          <Stack tight>
            {EXPERIENCE.map((option) => (
              <button
                key={option.value}
                type="button"
                className="home-item"
                onClick={() => setPlacement(startPlacement(curriculum, option.value))}
              >
                <strong>{option.label}</strong>
                <span className="muted small">{option.detail}</span>
              </button>
            ))}
          </Stack>
          <div>
            <Button variant="ghost" onClick={back}>
              Not now
            </Button>
          </div>
        </Stack>
      </Card>
    )
  }

  const skill = placement.next ? findSkill(curriculum, placement.next) : undefined
  if (!skill) return <PlacementResult curriculum={curriculum} placement={placement} onClose={back} />

  const part = placementPart(skill)
  const taken = placement.passed.length + placement.failed.length
  const next = () => {
    setPlacement(afterTest(placement, curriculum, outcome!.passed))
    setOutcome(null)
  }

  return (
    <Card
      title={`Test ${taken + 1}: ${skill.title}`}
      actions={<Chip>{rungs(curriculum).findIndex((rung) => rung.id === skill.id) + 1} of {rungs(curriculum).length} on the ladder</Chip>}
    >
      <Stack>
        <CheckRunner
          key={skill.id}
          check={skill.checks![part]}
          onOutcome={(result) => {
            recordPlacementTest(curriculum, skill, part, result.passed, headline(result))
            setOutcome(result)
          }}
        />
        <Row>
          {outcome && (
            <Button variant="primary" onClick={next}>
              Next
            </Button>
          )}
          {!outcome && (
            <Button variant="ghost" onClick={() => setPlacement(afterTest(placement, curriculum, false))}>
              I can't do this one yet
            </Button>
          )}
          <Button variant="ghost" onClick={() => setPlacement({ ...placement, next: null })}>
            Stop here
          </Button>
        </Row>
      </Stack>
    </Card>
  )
}

function PlacementResult(props: { curriculum: Curriculum; placement: Placement; onClose: () => void }) {
  const { curriculum, placement } = props
  const passed = placement.passed.map((id) => findSkill(curriculum, id)!.title)
  return (
    <Card title="Your level">
      <Stack>
        {passed.length > 0 ? (
          <p>
            You passed {passed.join(', ')}. Those skills, and everything they build on, are marked as known and will come
            back for a quick review now and then.
          </p>
        ) : (
          <p>Nothing passed yet, which just means the start of the path is the right place to begin.</p>
        )}
        <Notice>The skill tree now shows what to learn next. Anything it got wrong you can change on that skill's page.</Notice>
        <div>
          <Button variant="primary" onClick={props.onClose}>
            See my skill tree
          </Button>
        </div>
      </Stack>
    </Card>
  )
}
