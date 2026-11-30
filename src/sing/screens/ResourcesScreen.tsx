import { Card, Chip, Stack } from '@/shared/ui'
import { VideoList } from '@/shared/ui/VideoList'
import { consensus, startingPoints, topics, type Resource } from '../resources'
import { videosForTopic } from '../videos'

/** Recommended reading and watching, grouped by what the singer is working on. */
export function ResourcesScreen() {
  return (
    <Stack>
      <Card title="What teachers agree on">
        <ul className="sing-consensus">
          {consensus.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </Card>

      <Card title="Good places to start">
        <ResourceList resources={startingPoints} />
      </Card>

      <div className="card-grid">
        {topics.map((topic) => (
          <Card key={topic.id} title={topic.title}>
            <Stack tight>
              <VideoList videos={videosForTopic(topic.id)} compact />
              <ResourceList resources={topic.resources} />
            </Stack>
          </Card>
        ))}
      </div>
    </Stack>
  )
}

function ResourceList({ resources }: { resources: Resource[] }) {
  return (
    <ul className="sing-resources">
      {resources.map((resource) => (
        <li key={resource.url}>
          <a href={resource.url} target="_blank" rel="noreferrer">
            {resource.title}
          </a>{' '}
          <Chip>{resource.kind}</Chip>
          <p className="muted small">
            {resource.source} — {resource.why}
          </p>
        </li>
      ))}
    </ul>
  )
}
