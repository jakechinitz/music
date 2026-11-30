import { useEffect, useRef } from 'react'
import type { TargetNote } from '../exercises/types'
import type { PitchSample, VoiceRange } from '../types'
import { drawRoll, type RollColors } from './drawRoll'

/** The live source the display reads from on every frame. */
export interface RollSource {
  trail: PitchSample[]
  level: number
  now(): number
}

/**
 * The live pitch display. It redraws straight from `source` on every animation
 * frame instead of going through React state, which is what keeps it smooth.
 */
export function PitchRoll(props: { source: RollSource; targets: TargetNote[]; view: VoiceRange }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Latest props, readable from the animation loop without restarting it.
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const canvas = canvasRef.current!
    const context = canvas.getContext('2d')!
    const colors = readColors(canvas)
    const view = { ...latest.current.view }
    let frameId = 0

    const paint = () => {
      const { source, targets, view: wanted } = latest.current
      const scale = window.devicePixelRatio || 1
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale)
        canvas.height = Math.round(height * scale)
      }
      context.setTransform(scale, 0, 0, scale, 0, 0)

      // Glide towards the wanted view, stretched to keep the voice on screen.
      const goal = includeVoice(wanted, source)
      view.low += (goal.low - view.low) * 0.15
      view.high += (goal.high - view.high) * 0.15

      drawRoll(context, { width, height, now: source.now(), trail: source.trail, targets, view, level: source.level, colors })
      frameId = requestAnimationFrame(paint)
    }
    frameId = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frameId)
  }, [])

  return <canvas ref={canvasRef} className="sing-roll" aria-label="Live pitch display" />
}

/** Widens the view when the singer is above or below it. */
function includeVoice(view: VoiceRange, source: RollSource): VoiceRange {
  const latest = source.trail[source.trail.length - 1]
  if (!latest || source.now() - latest.time > 1) return view
  return { low: Math.min(view.low, Math.floor(latest.midi) - 2), high: Math.max(view.high, Math.ceil(latest.midi) + 2) }
}

function readColors(element: HTMLElement): RollColors {
  const style = getComputedStyle(element)
  const token = (name: string) => style.getPropertyValue(name).trim()
  return {
    grid: token('--border'),
    label: token('--text-muted'),
    target: token('--accent'),
    neutral: token('--voice'),
    good: token('--good'),
    warn: token('--warn'),
    bad: token('--bad'),
    text: token('--text'),
  }
}
