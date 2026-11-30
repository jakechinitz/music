import { useState, type MouseEvent } from 'react'
import { Button, Card, Chip, Empty, Stack } from '@/shared/ui'
import type { Curriculum, Skill } from './curriculum'
import { videosFor } from './curriculum/videos'
import { markSkill, skillState, type SkillStatuses } from './progress'
import { SkillContent } from './SkillContent'
import { STATE_CHIP } from './SkillPage'

/**
 * Every lesson of an instrument on one page, in learning order, with nothing
 * hidden: for reading ahead, searching, or working in whatever order suits.
 */
export function AllLessons(props: { curriculum: Curriculum; statuses: SkillStatuses; onOpen: (skillId: string) => void }) {
  const { curriculum, statuses } = props
  const [query, setQuery] = useState('')
  const matches = (skill: Skill) => searchableText(skill).includes(query.trim().toLowerCase())
  const shown = curriculum.skills.filter(matches)

  return (
    <Stack>
      <input
        type="text"
        value={query}
        placeholder={`Search all ${curriculum.skills.length} lessons — e.g. barre, strumming, pedal`}
        onChange={(event) => setQuery(event.target.value)}
      />

      {shown.length === 0 && <Empty>No lesson mentions “{query}”.</Empty>}

      {curriculum.stages.map((stageName, index) => {
        const skills = shown.filter((skill) => skill.stage === index + 1)
        if (skills.length === 0) return null
        return (
          <Stack key={stageName}>
            <div>
              <h2>
                <span className="muted">Stage {index + 1}</span> {stageName}
              </h2>
              <nav className="learn-all__contents">
                {skills.map((skill) => (
                  <a key={skill.id} href={`#${skill.id}`} onClick={(event) => jumpTo(event, skill.id)}>
                    {skill.title}
                  </a>
                ))}
              </nav>
            </div>

            {skills.map((skill) => {
              const state = skillState(skill, statuses)
              return (
                <div key={skill.id} id={skill.id} className="learn-all__skill">
                  <Card
                    title={skill.title}
                    actions={
                      <>
                        <Chip tone={STATE_CHIP[state].tone}>{STATE_CHIP[state].label}</Chip>
                        {state !== 'mastered' && (
                          <Button size="small" onClick={() => markSkill(skill.id, 'mastered')}>
                            Mark mastered
                          </Button>
                        )}
                        <Button size="small" variant="primary" onClick={() => props.onOpen(skill.id)}>
                          Practise
                        </Button>
                      </>
                    }
                  >
                    <Stack tight>
                      <p>{skill.summary}</p>
                      <SkillContent skill={skill} />
                    </Stack>
                  </Card>
                </div>
              )
            })}
          </Stack>
        )
      })}
    </Stack>
  )
}

function searchableText(skill: Skill): string {
  const drills = skill.drills.flatMap((drill) => [drill.title, drill.how])
  const videos = videosFor(skill.id).flatMap((video) => [video.title, video.channel])
  return [skill.title, skill.summary, ...skill.steps, ...drills, skill.checkpoint, ...videos].join(' ').toLowerCase()
}

/** Scrolls to a lesson without changing the URL, which the app uses for navigation. */
function jumpTo(event: MouseEvent, skillId: string) {
  event.preventDefault()
  document.getElementById(skillId)?.scrollIntoView({ behavior: 'smooth' })
}
