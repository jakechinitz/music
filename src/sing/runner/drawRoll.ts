import { midiToName } from '@/shared/music/notes'
import type { TargetNote } from '../exercises/types'
import { IN_TUNE_CENTS } from '../measure'
import type { PitchSample, VoiceRange } from '../types'

/** Everything needed to paint one frame of the pitch display. */
export interface RollFrame {
  width: number
  height: number
  /** Current time on the audio clock; sample and target times use the same clock. */
  now: number
  trail: PitchSample[]
  targets: TargetNote[]
  /** Notes at the bottom and top edge (may be fractional while the view glides). */
  view: VoiceRange
  level: number
  colors: RollColors
}

export interface RollColors {
  grid: string
  label: string
  target: string
  neutral: string
  good: string
  warn: string
  bad: string
  text: string
}

/** Seconds of history left of the "now" line, and of upcoming targets right of it. */
const PAST_SECONDS = 4
const FUTURE_SECONDS = 2
const LABEL_WIDTH = 40
/** A gap longer than this between readings is a pause: lift the pen. */
const MAX_GAP_SECONDS = 0.12
const NATURAL_NOTES = new Set([0, 2, 4, 5, 7, 9, 11])

/**
 * Paints the scrolling piano-roll: time runs left to right with "now" two
 * thirds of the way across, pitch runs bottom to top, targets are bars and the
 * voice is a line coloured by how close it is to the target.
 */
export function drawRoll(context: CanvasRenderingContext2D, frame: RollFrame) {
  const { width, height, now, view, colors } = frame
  const rollWidth = width - LABEL_WIDTH
  const x = (time: number) => LABEL_WIDTH + ((time - now + PAST_SECONDS) / (PAST_SECONDS + FUTURE_SECONDS)) * rollWidth
  const y = (midi: number) => height - ((midi - view.low + 0.5) / (view.high - view.low + 1)) * height
  const rowHeight = height / (view.high - view.low + 1)

  context.clearRect(0, 0, width, height)
  drawGrid(context, frame, y, rowHeight)

  for (const target of frame.targets) {
    const active = now >= target.start && now < target.start + target.seconds
    const left = Math.max(LABEL_WIDTH, x(target.start))
    const right = Math.min(width, x(target.start + target.seconds))
    if (right <= left) continue
    context.globalAlpha = active ? 0.55 : 0.28
    context.fillStyle = colors.target
    context.beginPath()
    context.roundRect(left, y(target.midi + 0.5), right - left, rowHeight, Math.min(6, rowHeight / 2))
    context.fill()
  }
  context.globalAlpha = 1

  // The "now" line.
  context.strokeStyle = colors.label
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(x(now), 0)
  context.lineTo(x(now), height)
  context.stroke()

  context.lineWidth = 3
  context.lineCap = 'round'
  for (let i = 1; i < frame.trail.length; i++) {
    const [from, to] = [frame.trail[i - 1], frame.trail[i]]
    if (to.time - from.time > MAX_GAP_SECONDS || x(to.time) < LABEL_WIDTH) continue
    context.strokeStyle = closenessColor(to, frame.targets, colors)
    context.beginPath()
    context.moveTo(Math.max(LABEL_WIDTH, x(from.time)), y(from.midi))
    context.lineTo(x(to.time), y(to.midi))
    context.stroke()
  }

  const latest = frame.trail[frame.trail.length - 1]
  const singing = latest !== undefined && now - latest.time < 0.15
  if (singing) {
    context.fillStyle = closenessColor(latest, frame.targets, colors)
    context.beginPath()
    context.arc(x(latest.time), y(latest.midi), 6, 0, 2 * Math.PI)
    context.fill()
  }

  drawReadout(context, frame, singing ? latest : null)
  drawLevel(context, frame)
}

function drawGrid(context: CanvasRenderingContext2D, frame: RollFrame, y: (midi: number) => number, rowHeight: number) {
  const { width, view, colors } = frame
  context.font = '11px system-ui, sans-serif'
  context.textBaseline = 'middle'
  context.textAlign = 'left'

  for (let midi = Math.ceil(view.low); midi <= Math.floor(view.high); midi++) {
    const pitchClass = ((midi % 12) + 12) % 12
    const isC = pitchClass === 0
    context.strokeStyle = colors.grid
    context.globalAlpha = isC ? 1 : 0.45
    context.lineWidth = 1
    context.beginPath()
    context.moveTo(LABEL_WIDTH, y(midi))
    context.lineTo(width, y(midi))
    context.stroke()

    // Label every note when there is room, otherwise only the naturals or the Cs.
    const roomy = rowHeight >= 13 || (rowHeight >= 7 && NATURAL_NOTES.has(pitchClass)) || isC
    if (roomy) {
      context.globalAlpha = isC ? 1 : 0.7
      context.fillStyle = colors.label
      context.fillText(midiToName(midi), 6, y(midi))
    }
  }
  context.globalAlpha = 1
}

/** The note being sung and how far off it is, in the top-right corner. */
function drawReadout(context: CanvasRenderingContext2D, frame: RollFrame, latest: PitchSample | null) {
  if (!latest) return
  const target = activeTarget(frame.targets, latest.time)
  const reference = target?.midi ?? Math.round(latest.midi)
  const cents = Math.round((latest.midi - reference) * 100)
  const sign = cents > 0 ? '+' : ''

  context.textAlign = 'right'
  context.textBaseline = 'top'
  context.fillStyle = closenessColor(latest, frame.targets, frame.colors)
  context.font = '600 28px system-ui, sans-serif'
  context.fillText(midiToName(latest.midi), frame.width - 12, 10)
  context.font = '13px ui-monospace, monospace'
  context.fillStyle = frame.colors.text
  const suffix = target ? ` from ${midiToName(target.midi)}` : ''
  context.fillText(`${sign}${cents} cents${suffix}`, frame.width - 12, 44)
}

/** A thin input-level bar along the bottom, so the singer can see the microphone works. */
function drawLevel(context: CanvasRenderingContext2D, frame: RollFrame) {
  // Roughly -50 dB..0 dB mapped onto the bar.
  const loudness = Math.min(1, Math.max(0, 1 + Math.log10(Math.max(frame.level, 1e-4)) / 2.5))
  context.fillStyle = frame.colors.neutral
  context.globalAlpha = 0.6
  context.fillRect(LABEL_WIDTH, frame.height - 3, (frame.width - LABEL_WIDTH) * loudness, 3)
  context.globalAlpha = 1
}

function activeTarget(targets: TargetNote[], time: number): TargetNote | undefined {
  return targets.find((target) => time >= target.start && time < target.start + target.seconds)
}

/** Green when in tune, amber when close, red when not; the plain voice colour when there is no target. */
function closenessColor(sample: PitchSample, targets: TargetNote[], colors: RollColors): string {
  const target = activeTarget(targets, sample.time)
  if (!target) return colors.neutral
  const cents = Math.abs(sample.midi - target.midi) * 100
  if (cents <= IN_TUNE_CENTS) return colors.good
  return cents <= 2 * IN_TUNE_CENTS ? colors.warn : colors.bad
}
