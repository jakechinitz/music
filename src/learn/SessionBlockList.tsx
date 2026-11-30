import type { BlockKind, SessionPlan } from './session'

const KIND_LABEL: Record<BlockKind, string> = {
  warmup: 'Warm up',
  learn: 'Learn',
  drill: 'Drill',
  consolidate: 'Consolidate',
  review: 'Review',
  play: 'Play',
  'hands-off': 'Hands off',
  break: 'Break',
  meal: 'Meal',
  'wrap-up': 'Wrap up',
}

export function blockKindLabel(kind: BlockKind): string {
  return KIND_LABEL[kind]
}

/** 135 → "2:15" — time since the start of the session. */
export function sessionClock(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

/**
 * The session as a timetable. With `current` set, earlier blocks are dimmed,
 * the current one is highlighted, and clicking a block jumps to it.
 */
export function SessionBlockList(props: { plan: SessionPlan; current?: number; onJump?: (index: number) => void }) {
  const { plan, current, onJump } = props
  let startsAt = 0

  return (
    <ol className="learn-blocks">
      {plan.blocks.map((block, index) => {
        const start = startsAt
        startsAt += block.minutes
        const state = current === undefined ? '' : index < current ? 'done' : index === current ? 'current' : ''
        return (
          <li key={index} className={`learn-block learn-block--${block.kind} ${state && `learn-block--${state}`}`}>
            <button type="button" disabled={!onJump} onClick={() => onJump?.(index)} title={block.detail}>
              <span className="learn-block__time mono">{sessionClock(start)}</span>
              <span className="learn-block__kind">{blockKindLabel(block.kind)}</span>
              <span className="learn-block__title">{block.title}</span>
              <span className="learn-block__minutes mono muted">{block.minutes} min</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
