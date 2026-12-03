import { curricula } from '@/learn/curriculum'
import { upNext, type LearnProgress } from '@/learn/progress'
import { formatDate } from '@/shared/format'
import { assignedTo, type AssignedDrill } from '@/shared/practice/assignments'
import { compareMeasures } from './compare'
import { covers, fixedSince, patterns } from './focus'
import { previousReport } from './store'
import type { Report } from './types'

/**
 * What the app already knows about the player around one check-up. It goes to
 * Claude with the check-up, so a review written in a chat with no memory can
 * still say "this is the third time" or "your stalls are down from five to two".
 */
export interface CheckupContext {
  /** Where the player is on the app's learning path for this instrument; null for a voice-only check-up. */
  level: { mastered: string[]; learning: string[]; next: string | null } | null
  /** Problems flagged in several recent check-ups. */
  patterns: { problem: string; findingId: string; seenIn: number; outOf: number }[]
  /** How this check-up compares with the one before it of the same kind. */
  sinceLast: { date: string; changes: string[]; fixed: string[] } | null
  /** Drills set after earlier check-ups, and how many days each was practised. */
  practising: { drill: string; problem: string; setOn: string; daysPractised: number }[]
}

export function checkupContext(report: Report, reports: Report[], learn: LearnProgress, drills: AssignedDrill[]): CheckupContext {
  const areas = (['guitar', 'piano', 'voice'] as const).filter((area) => covers(report, area))
  const before = previousReport(reports, report)

  return {
    level: report.focus === 'singing' ? null : levelOn(report.instrument, learn),
    patterns: areas.flatMap((area) => patterns(reports, area)).map(({ title, findingId, seenIn, outOf }) => ({ problem: title, findingId, seenIn, outOf })),
    sinceLast: before && {
      date: formatDate(before.createdAt),
      changes: compareMeasures(before.measures, report.measures)
        .filter((trend) => trend.direction !== 'same')
        .map((trend) => `${trend.label}: ${trend.before} → ${trend.after} (${trend.direction})`),
      fixed: fixedSince(before, report).map((finding) => finding.title),
    },
    practising: areas
      .flatMap((area) => assignedTo(drills, area))
      .map((drill) => ({ drill: drill.title, problem: drill.problem, setOn: drill.since, daysPractised: drill.practisedOn.length })),
  }
}

function levelOn(instrument: Report['instrument'], learn: LearnProgress): CheckupContext['level'] {
  const curriculum = curricula[instrument]
  const titles = (status: string) => curriculum.skills.filter((skill) => learn.skills[skill.id] === status).map((skill) => skill.title)
  const next = upNext(curriculum, learn.skills).find((skill) => !learn.skills[skill.id])
  return { mastered: titles('mastered'), learning: titles('learning'), next: next?.title ?? null }
}
