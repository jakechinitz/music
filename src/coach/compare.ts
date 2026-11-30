import type { Measures } from './types'

/** One number that can be followed from check-up to check-up. */
export interface Trend {
  label: string
  before: string
  after: string
  direction: 'better' | 'worse' | 'same'
}

interface Metric {
  label: string
  read: (measures: Measures) => number | undefined
  format: (value: number) => string
  /** Which way is improvement, and how big a change is worth mentioning. */
  better: 'higher' | 'lower' | 'closer-to-zero'
  noticeable: number
}

const METRICS: Metric[] = [
  { label: 'Notes in tune', read: (m) => m.voice?.inTunePercent, format: (v) => `${v}%`, better: 'higher', noticeable: 5 },
  { label: 'Typical pitch offset', read: (m) => m.voice?.biasCents, format: signedCents, better: 'closer-to-zero', noticeable: 5 },
  { label: 'Notes scooped into', read: (m) => m.voice?.scoopPercent, format: (v) => `${v}%`, better: 'lower', noticeable: 8 },
  { label: 'Long notes that sag', read: (m) => m.voice?.saggingEndsPercent, format: (v) => `${v}%`, better: 'lower', noticeable: 8 },
  { label: 'Wobble on held notes', read: (m) => m.voice?.waverCents, format: (v) => `±${v} cents`, better: 'lower', noticeable: 4 },
  { label: 'Timing unevenness', read: (m) => m.rhythm?.unevennessPercent, format: (v) => `±${v}%`, better: 'lower', noticeable: 1.5 },
  { label: 'Stalls', read: (m) => m.rhythm?.hesitations.length, format: String, better: 'lower', noticeable: 1 },
  { label: 'Tempo change', read: (m) => m.rhythm?.tempoChangePercent, format: (v) => `${v > 0 ? '+' : ''}${v}%`, better: 'closer-to-zero', noticeable: 2 },
  { label: 'Instrument tuning', read: (m) => m.tuning?.offsetCents, format: signedCents, better: 'closer-to-zero', noticeable: 4 },
]

/** What changed between two check-ups, for every number both of them have. */
export function compareMeasures(before: Measures, after: Measures): Trend[] {
  return METRICS.flatMap((metric) => {
    const was = metric.read(before)
    const now = metric.read(after)
    if (was === undefined || now === undefined) return []
    return [{ label: metric.label, before: metric.format(was), after: metric.format(now), direction: directionOf(metric, was, now) }]
  })
}

function directionOf(metric: Metric, was: number, now: number): Trend['direction'] {
  const improvement =
    metric.better === 'higher' ? now - was : metric.better === 'lower' ? was - now : Math.abs(was) - Math.abs(now)
  if (Math.abs(improvement) < metric.noticeable) return 'same'
  return improvement > 0 ? 'better' : 'worse'
}

function signedCents(value: number): string {
  return `${value > 0 ? '+' : ''}${value} cents`
}
