import { Chip } from '@/shared/ui'
import type { Resource } from './curriculum'

export function ResourceList({ resources }: { resources: Resource[] }) {
  if (resources.length === 0) return <p className="muted small">No lessons linked yet.</p>
  return (
    <ul className="learn-resources">
      {resources.map((resource) => (
        <li key={resource.url}>
          <a href={resource.url} target="_blank" rel="noreferrer">
            {resource.title}
          </a>
          <Chip>{resource.kind}</Chip>
          <span className="muted small">
            {resource.source} — {resource.why}
          </span>
        </li>
      ))}
    </ul>
  )
}
