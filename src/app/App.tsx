import { Suspense } from 'react'
import { navigate, useRoute } from '@/shared/router'
import { ErrorBoundary } from './ErrorBoundary'
import { defaultSection, sections } from './sections'

export function App() {
  const [sectionId, ...path] = useRoute()
  const section = sections.find((candidate) => candidate.id === sectionId) ?? defaultSection

  return (
    <div className="app">
      <nav className="app__nav" aria-label="Sections">
        <div className="app__brand">Music</div>
        {sections.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            className={id === section.id ? 'app__link app__link--active' : 'app__link'}
            onClick={() => navigate(id)}
          >
            <span className="app__icon" aria-hidden>
              {icon}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <main className="app__main">
        {/* Keyed by section so one section crashing never takes down another. */}
        <ErrorBoundary key={section.id}>
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <section.Page path={path} />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}
