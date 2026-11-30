import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './ui.css'

/** The small set of building blocks every screen is made from. */

function classes(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: 'small' | 'medium' | 'large'
}

export function Button({ variant = 'default', size = 'medium', className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={classes('button', `button--${variant}`, `button--${size}`, className)}
      {...props}
    />
  )
}

export function Card(props: { title?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={classes('card', props.className)}>
      {(props.title || props.actions) && (
        <header className="card__header">
          <h2>{props.title}</h2>
          <div className="row">{props.actions}</div>
        </header>
      )}
      {props.children}
    </section>
  )
}

export function Stack(props: { tight?: boolean; className?: string; children: ReactNode }) {
  return <div className={classes('stack', props.tight && 'stack--tight', props.className)}>{props.children}</div>
}

export function Row(props: { spread?: boolean; className?: string; children: ReactNode }) {
  return <div className={classes('row', props.spread && 'row--spread', props.className)}>{props.children}</div>
}

export function Field(props: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field__label">{props.label}</span>
      {props.children}
    </label>
  )
}

export function Slider(props: {
  label: string
  value: number
  min: number
  max: number
  step: number
  format?: (value: number) => string
  onChange: (value: number) => void
}) {
  const { label, value, format = String, onChange, ...range } = props
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" value={value} onChange={(event) => onChange(Number(event.target.value))} {...range} />
      <span className="slider__value">{format(value)}</span>
    </label>
  )
}

export function Select<T extends string>(props: {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <select value={props.value} onChange={(event) => props.onChange(event.target.value as T)}>
      {props.options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export function Chip(props: { tone?: 'voice' | 'instrument' | 'master' | 'good'; title?: string; children: ReactNode }) {
  return (
    <span className={classes('chip', props.tone && `chip--${props.tone}`)} title={props.title}>
      {props.children}
    </span>
  )
}

export function Tabs<T extends string>(props: {
  value: T
  tabs: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <nav className="tabs">
      {props.tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          className={classes('tabs__tab', tab.value === props.value && 'tabs__tab--active')}
          onClick={() => props.onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

/** A level meter. `level` is 0..1. */
export function Meter(props: { level: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, props.level)) * 100)
  return (
    <div className="meter">
      <div className="meter__fill" style={{ width: `${percent}%` }} />
    </div>
  )
}

/** A completion bar. `fraction` is 0..1. */
export function Progress(props: { fraction: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, props.fraction)) * 100)
  return (
    <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress__fill" style={{ width: `${percent}%` }} />
    </div>
  )
}

export function Notice(props: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode }) {
  return <div className={classes('notice', props.tone && `notice--${props.tone}`)}>{props.children}</div>
}

export function Empty(props: { children: ReactNode }) {
  return <div className="empty">{props.children}</div>
}
