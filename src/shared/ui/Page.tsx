import type { ReactNode } from 'react'

/** Standard page frame: a title row with optional actions, then the content. */
export function Page(props: { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1>{props.title}</h1>
          {props.subtitle && <p className="muted">{props.subtitle}</p>}
        </div>
        <div className="row">{props.actions}</div>
      </header>
      {props.children}
    </div>
  )
}
