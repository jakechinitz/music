import { Suspense } from 'react'
import { sections } from '@/app/sections'
import { Page } from '@/shared/ui/Page'

/**
 * The start screen. Each section contributes its own summary card (see
 * `HomeCard` in `app/sections.ts`), so Home never needs editing when a
 * section changes what it wants to show.
 */
export default function HomePage() {
  const cards = sections.filter((section) => section.HomeCard)
  return (
    <Page title={greeting()} subtitle="Everything you have saved, ready where you left it.">
      <div className="card-grid">
        {cards.map(({ id, HomeCard }) => (
          <Suspense key={id} fallback={null}>
            {HomeCard && <HomeCard />}
          </Suspense>
        ))}
      </div>
    </Page>
  )
}

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
