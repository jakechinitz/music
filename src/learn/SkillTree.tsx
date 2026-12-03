import { useLayoutEffect, useRef, useState } from 'react'
import type { Curriculum, Skill } from './curriculum'
import { isProven, skillState, type LearnProgress, type SkillState, type SkillStatuses } from './progress'

const STATE_LABEL: Record<SkillState, string> = {
  later: 'Later on the path',
  available: 'Ready to start',
  learning: 'Learning',
  mastered: 'Mastered',
}

const STATE_ICON: Record<SkillState, string> = { later: '·', available: '○', learning: '◐', mastered: '✓' }

/** A prerequisite line from one skill to a skill it unlocks. */
interface Edge {
  from: string
  to: string
  path: string
  /** The prerequisite is mastered. */
  met: boolean
}

/**
 * The curriculum as a tree: one row per stage, one node per skill, and a line
 * from each skill to the skills that build on it. Every node opens. Lines are drawn from the nodes'
 * measured positions, so the layout itself is ordinary wrapping CSS. Pointing
 * at a skill highlights just its own lines, which keeps a dense tree readable.
 */
export function SkillTree(props: {
  curriculum: Curriculum
  statuses: SkillStatuses
  /** Mastered skills whose review has come round. */
  due: Skill[]
  checks: LearnProgress['checks']
  onOpen: (skillId: string) => void
}) {
  const { curriculum, statuses, onOpen } = props
  const container = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLButtonElement>())
  const [edges, setEdges] = useState<Edge[]>([])
  const [focused, setFocused] = useState<string | null>(null)

  useLayoutEffect(() => {
    const element = container.current
    if (!element) return
    const measure = () => setEdges(measureEdges(curriculum, statuses, element, nodes.current))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [curriculum, statuses])

  return (
    <div className={focused ? 'learn-tree learn-tree--focused' : 'learn-tree'} ref={container}>
      <svg className="learn-tree__edges" aria-hidden>
        {edges.map((edge) => {
          const active = edge.from === focused || edge.to === focused
          return (
            <path
              key={`${edge.from}>${edge.to}`}
              d={edge.path}
              className={`${edge.met ? 'learn-tree__edge--met' : ''} ${active ? 'learn-tree__edge--active' : ''}`}
            />
          )
        })}
      </svg>

      {curriculum.stages.map((stageName, index) => (
        <section key={stageName} className="learn-tree__stage">
          <h3 className="learn-tree__stage-name">
            <span className="muted">Stage {index + 1}</span> {stageName}
          </h3>
          <div className="learn-tree__row">
            {curriculum.skills
              .filter((skill) => skill.stage === index + 1)
              .map((skill) => (
                <SkillNode
                  key={skill.id}
                  skill={skill}
                  state={skillState(skill, statuses)}
                  due={props.due.includes(skill)}
                  proven={isProven(skill, props.checks)}
                  onOpen={onOpen}
                  onFocus={setFocused}
                  register={(element) => {
                    if (element) nodes.current.set(skill.id, element)
                    else nodes.current.delete(skill.id)
                  }}
                />
              ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function SkillNode(props: {
  skill: Skill
  state: SkillState
  due: boolean
  /** Its measured tests have all been passed. */
  proven: boolean
  onOpen: (skillId: string) => void
  onFocus: (skillId: string | null) => void
  register: (element: HTMLButtonElement | null) => void
}) {
  const { skill, state, onFocus } = props
  const label = state !== 'mastered' ? STATE_LABEL[state] : props.due ? 'Review due' : props.proven ? 'Mastered · measured' : 'Mastered'
  return (
    <button
      type="button"
      ref={props.register}
      className={`learn-node learn-node--${state} ${props.due ? 'learn-node--due' : ''}`}
      onClick={() => props.onOpen(skill.id)}
      onMouseEnter={() => onFocus(skill.id)}
      onMouseLeave={() => onFocus(null)}
      onFocus={() => onFocus(skill.id)}
      onBlur={() => onFocus(null)}
      title={skill.summary}
    >
      <span className="learn-node__icon" aria-hidden>
        {STATE_ICON[state]}
      </span>
      <span className="learn-node__text">
        <span className="learn-node__title">{skill.title}</span>
        <span className="learn-node__state">{label}</span>
      </span>
    </button>
  )
}

function measureEdges(
  curriculum: Curriculum,
  statuses: SkillStatuses,
  container: HTMLElement,
  nodes: Map<string, HTMLElement>,
): Edge[] {
  const origin = container.getBoundingClientRect()
  const box = (id: string) => {
    const rect = nodes.get(id)?.getBoundingClientRect()
    return rect && { left: rect.left - origin.left, top: rect.top - origin.top, width: rect.width, height: rect.height }
  }

  return curriculum.skills.flatMap((skill) =>
    skill.requires.flatMap((requiredId) => {
      const from = box(requiredId)
      const to = box(skill.id)
      if (!from || !to) return []
      return [{ from: requiredId, to: skill.id, path: connect(from, to), met: statuses[requiredId] === 'mastered' }]
    }),
  )
}

type Box = { left: number; top: number; width: number; height: number }

/** How far a line between two skills in the same row dips into the gap below the row. */
const SAME_ROW_DIP = 16

/**
 * A smooth curve from the bottom of one node to the top of another. Skills in
 * the same row are joined by a shallow loop underneath, so the line never
 * hides behind the nodes between them.
 */
function connect(from: Box, to: Box): string {
  const x1 = from.left + from.width / 2
  const y1 = from.top + from.height
  const x2 = to.left + to.width / 2

  const sameRow = Math.abs(from.top - to.top) < from.height / 2
  if (sameRow) {
    const y2 = to.top + to.height
    const low = Math.max(y1, y2) + SAME_ROW_DIP
    return `M ${x1} ${y1} C ${x1} ${low}, ${x2} ${low}, ${x2} ${y2}`
  }

  const y2 = to.top
  const bend = (y2 - y1) / 2
  return `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`
}
