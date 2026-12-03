import { dayKey, slugify } from '@/shared/format'
import { assignDrills, type AssignedDrill, type PracticeArea } from '@/shared/practice/assignments'
import { VOICE_FINDINGS } from './findings'
import type { Drill, Finding, Report } from './types'

/**
 * What the check-ups add up to over time: which problems keep coming back,
 * which were fixed, and which drills belong in daily practice until the next
 * check-up says otherwise.
 */

const AREAS: PracticeArea[] = ['guitar', 'piano', 'voice']
const MOST_DRILLS = 3
/** A problem is a pattern when it shows in at least this many of the last few check-ups. */
const PATTERN_WINDOW = 5
const PATTERN_COUNT = 3

/** Voice findings the coaching skills can flag that the app's own rules do not have. */
const VOICE_ONLY_IN_SKILLS = new Set(['uneven-vibrato', 'short-phrases'])

/** The part of a musician a finding is about: their voice, or the instrument they were playing. */
export function areaOfFinding(findingId: string | null | undefined, report: Pick<Report, 'focus' | 'instrument'>): PracticeArea {
  if (report.focus === 'singing') return 'voice'
  if (report.focus === 'playing') return report.instrument
  return findingId && (VOICE_FINDINGS.has(findingId) || VOICE_ONLY_IN_SKILLS.has(findingId)) ? 'voice' : report.instrument
}

/** Whether a check-up listened to this area at all. */
export function covers(report: Pick<Report, 'focus' | 'instrument'>, area: PracticeArea): boolean {
  return area === 'voice' ? report.focus !== 'playing' : report.focus !== 'singing' && report.instrument === area
}

/** Check-ups that say something about an area, newest first. */
function history(reports: Report[], area: PracticeArea): Report[] {
  return reports.filter((report) => covers(report, area)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export interface Pattern {
  findingId: string
  title: string
  area: PracticeArea
  /** Flagged in this many… */
  seenIn: number
  /** …of the last this many check-ups. */
  outOf: number
}

/** Problems that keep showing up, most persistent first. One check-up is a bad day; three is a habit. */
export function patterns(reports: Report[], area: PracticeArea): Pattern[] {
  const recent = history(reports, area).slice(0, PATTERN_WINDOW)
  const counts = new Map<string, Pattern>()
  for (const report of recent) {
    for (const finding of report.findings.filter((candidate) => areaOfFinding(candidate.id, report) === area)) {
      const seen = counts.get(finding.id)
      if (seen) seen.seenIn++
      else counts.set(finding.id, { findingId: finding.id, title: finding.title, area, seenIn: 1, outOf: recent.length })
    }
  }
  return [...counts.values()].filter((pattern) => pattern.seenIn >= PATTERN_COUNT).sort((a, b) => b.seenIn - a.seenIn)
}

export function allPatterns(reports: Report[]): Pattern[] {
  return AREAS.flatMap((area) => patterns(reports, area))
}

/** Findings in the earlier check-up that the later one no longer has. */
export function fixedSince(before: Report, after: Report): Finding[] {
  const still = new Set(after.findings.map((finding) => finding.id))
  return before.findings.filter((finding) => !still.has(finding.id) && covers(after, areaOfFinding(finding.id, before)))
}

/**
 * The drills the latest check-up of an area asks for, most important first.
 * A teacher's read wins over the built-in findings, since it has already chosen
 * what matters. Empty when the latest check-up found nothing — the problem is fixed.
 */
export function drillsFor(reports: Report[], area: PracticeArea): Omit<AssignedDrill, 'area' | 'practisedOn'>[] {
  const [latest] = history(reports, area)
  if (!latest) return []
  const recurring = new Set(patterns(reports, area).map((pattern) => pattern.findingId))

  const asked: { findingId?: string | null; title: string; drill: Drill }[] = latest.coachRead
    ? latest.coachRead.priorities
    : latest.findings.map((finding) => ({ findingId: finding.id, title: finding.title, drill: finding.drill }))

  return asked
    .filter((item) => areaOfFinding(item.findingId, latest) === area)
    .slice(0, MOST_DRILLS)
    .map((item) => ({
      id: `${area}:${item.findingId ?? slugify(item.title)}`,
      title: item.drill.title,
      minutes: item.drill.minutes,
      steps: item.drill.steps,
      goal: item.drill.goal,
      problem: item.title,
      since: dayKey(new Date(latest.createdAt)),
      recurring: Boolean(item.findingId && recurring.has(item.findingId)),
      link: `coach/${latest.id}`,
    }))
}

/** Brings the drills set for practice in line with the check-ups. Called whenever the check-ups change. */
export function syncAssignments(reports: Report[]) {
  for (const area of AREAS) assignDrills(area, drillsFor(reports, area))
}
