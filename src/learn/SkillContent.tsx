import { Row, Stack } from '@/shared/ui'
import { VideoList } from '@/shared/ui/VideoList'
import { DrillCountdown } from './Countdown'
import { resourcesFor, type Skill } from './curriculum'
import { videosFor } from './curriculum/videos'
import { recordPractice, startLearning } from './progress'
import { ResourceList } from './ResourceList'

/**
 * The teaching content of one skill: what to learn, where to learn it, how to
 * drill it and how to know it is done. `timers` adds a countdown to each drill.
 */
export function SkillContent({ skill, timers = false }: { skill: Skill; timers?: boolean }) {
  return (
    <Stack tight className="learn-content">
      <div>
        <h4>What to learn</h4>
        <ol className="learn-list">
          {skill.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      {videosFor(skill.id).length > 0 && (
        <div>
          <h4>Watch</h4>
          <VideoList videos={videosFor(skill.id)} />
        </div>
      )}

      <div>
        <h4>Read and courses</h4>
        <ResourceList resources={resourcesFor(skill.id)} />
      </div>

      <div>
        <h4>Drills</h4>
        <Stack tight>
          {skill.drills.map((drill) => (
            <div key={drill.id} className="learn-drill">
              <Row spread>
                <strong>
                  {drill.title} <span className="muted">· {drill.minutes} min</span>
                </strong>
                {timers && (
                  <DrillCountdown
                    minutes={drill.minutes}
                    onDone={() => {
                      recordPractice(drill.minutes)
                      startLearning([skill.id])
                    }}
                  />
                )}
              </Row>
              <p>{drill.how}</p>
            </div>
          ))}
        </Stack>
      </div>

      <p>
        <strong>You've got it when:</strong> {skill.checkpoint}
      </p>
    </Stack>
  )
}
