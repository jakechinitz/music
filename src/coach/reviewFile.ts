import { z } from 'zod'
import { findJson } from '@/shared/chatReply'
import { formatDate } from '@/shared/format'
import { diagnose } from './findings'
import type { CoachRead, Focus, Instrument, Measures, Report } from './types'

/**
 * Coaching done in a Claude chat instead of through the API. The app hands a
 * check-up over as a message (or a pack with video frames), and a "review
 * file" at the end of Claude's reply brings the coaching back: it becomes the
 * check-up's teacher's read, and its drills go into daily practice.
 *
 * A recording uploaded straight to the Claude app works too: the coaching
 * skills measure it there and put the measurements in the review file, so the
 * app can log a check-up it never heard.
 */
export const REVIEW_FILE_FORMAT = 'music-review'

/** How to write a review file, for whoever writes one: a chat given the message below, and the coaching skills. */
export function reviewGuide(): string {
  return `# Review files for the Music app's Coach

## What it is for
The player's Music app keeps every check-up, puts the drills you set into their daily five-minute practice, and tracks which problems keep coming back. A review file carries your coaching into the app. The player pastes your reply (or imports the file) on the app's Coach page, so end every check-up with one, after the feedback written for them to read.

## The file
One JSON object:

\`\`\`json
{
  "format": "${REVIEW_FILE_FORMAT}",
  "version": 1,
  "checkup": "the id you were given, exactly",
  "recordedAt": "2026-03-14",
  "name": "Wonderwall verse, take 2",
  "focus": "playing",
  "instrument": "guitar",
  "durationSeconds": 62.4,
  "note": "what the player said about themselves, if anything",
  "measures": { "voice": null, "rhythm": { "…": "copied exactly from the check-up" }, "tuning": { "…": "…" } },
  "read": {
    "summary": "Two or three sentences: what is going well, and the one thing to fix first.",
    "seen": "What the frames showed about posture and hands, naming frame times. null when there was no picture.",
    "priorities": [
      {
        "finding": "hesitations",
        "title": "Your beat stalls at chord changes",
        "evidence": "What was measured or seen, with numbers and times.",
        "cause": "The habit or position behind it.",
        "fixes": ["Two to four concrete, physical instructions."],
        "analogy": "One picture that makes the fix click, or an empty string.",
        "drill": {
          "title": "Changes without stopping",
          "minutes": 3,
          "steps": ["Exact steps, in order, that can be done right now."],
          "goal": "How the player will know they have got it."
        },
        "watch": { "title": "Lesson title", "url": "https://www.youtube.com/watch?v=…" }
      }
    ]
  }
}
\`\`\`

- **checkup**: the id of the check-up this is about. If you were given one — in a pack's checkup.json, in a message from the app, or printed by the check-up script — keep it exactly: that is how the app attaches your review to the right check-up instead of adding a copy.
- **focus** is what was in the recording: "playing" (instrument alone), "singing" (voice alone) or "both". **instrument** is "guitar" or "piano".
- **measures** are the measurements, copied exactly as given. Never estimate, round or invent a number. When nothing was measured (photos or a question only), use \`{ "voice": null, "rhythm": null, "tuning": null }\`.
- **read.priorities**: at most three, most important first — the same points as your written feedback, not new ones. The first one's drill is what the app schedules every day until the next check-up, so make it the one that matters most.
- **finding** is the id of the flagged problem a priority is about (for example "hesitations", "high-notes-flat"), or null when it comes from the frames or from what the player described. The app uses it to notice a problem that keeps coming back.
- **drill**: two to five minutes, doable right now, with exact steps and a clear test in "goal". Write it to be read on its own weeks later, without the rest of your reply.
- **watch** is optional: one lesson video for the priority, or null.
- Plain text only inside the strings: no markdown, no line breaks.

Put the complete file in a single \`\`\`json code block as the last thing in your reply — always the whole file, never a fragment. If you can create files, also save it as \`<name>.review.json\`.
`
}

// ── Reading a review ─────────────────────────────────────────────────────────

const text = z.string().catch('')
const count = z.number().catch(0)
const moments = z.array(z.number()).catch([])

/** The numbers the app's own rules and progress charts read. Anything extra a skill measured is kept as it is. */
const measureShapes = {
  voice: z.looseObject({
    noteCount: z.number(),
    singingSeconds: z.number(),
    lowestMidi: z.number(),
    highestMidi: z.number(),
    biasCents: z.number(),
    spreadCents: z.number(),
    inTunePercent: z.number(),
    highNotesBiasCents: z.number(),
    lowNotesBiasCents: z.number(),
    scoopPercent: z.number(),
    saggingEndsPercent: z.number(),
    waverCents: z.number(),
    clarity: z.number(),
    dynamicRangeDb: z.number(),
    moments: z.looseObject({ scoops: moments, saggingEnds: moments, flattestNotes: moments }).catch({ scoops: [], saggingEnds: [], flattestNotes: [] }),
  }),
  rhythm: z.looseObject({
    onsetCount: z.number(),
    pulsesPerMinute: z.number(),
    unevennessPercent: z.number(),
    tempoChangePercent: z.number(),
    hesitations: moments,
    loudnessSpreadDb: z.number(),
  }),
  tuning: z.looseObject({ offsetCents: z.number(), agreement: z.number() }),
}

const drillShape = z.object({
  title: text,
  minutes: z.number().catch(3),
  steps: z.array(z.string()).catch([]),
  goal: text,
})

const priorityShape = z.object({
  finding: z.string().nullish().catch(null),
  title: z.string().min(1),
  evidence: text,
  cause: text,
  fixes: z.array(z.string()).catch([]),
  analogy: text,
  drill: drillShape,
  watch: z.object({ title: z.string(), url: z.url() }).nullish().catch(null),
})

export interface ReviewImport {
  /** The check-up with the review on it: an existing one updated, or a new one to add. */
  report: Report
  isNew: boolean
  /** Parts of the file that could not be used, in plain words. Everything else was applied. */
  problems: string[]
}

/**
 * Reads a review file, or a whole chat reply that ends with one. When it names
 * a check-up the app has, the review is attached to it; otherwise a check-up is
 * made from what the file carries. Throws with a readable message when the text
 * holds no usable review.
 */
export function importReview(source: string, reports: Report[], now = new Date()): ReviewImport {
  const file = findJson(source, (value) => value.format === REVIEW_FILE_FORMAT || (typeof value.read === 'object' && value.read !== null))
  if (!file) {
    throw new Error(`No review found. Paste Claude's whole reply: it should end with a block that starts with { and has "${REVIEW_FILE_FORMAT}" in it.`)
  }

  const problems: string[] = []
  const coachRead = readCoachRead(file.read, problems)
  const id = typeof file.checkup === 'string' && /^[\w-]{6,64}$/.test(file.checkup) ? file.checkup : null
  const existing = reports.find((report) => report.id === id)
  if (existing) return { report: { ...existing, coachRead }, isNew: false, problems }

  const measures = readMeasures(file.measures, problems)
  const measured = Boolean(measures.voice || measures.rhythm || measures.tuning)
  if (!measured && coachRead.priorities.length === 0) throw new Error('That review has no measurements and no advice in it, so there is nothing to add.')

  const focus = readFocus(file.focus, measures)
  const instrument: Instrument = file.instrument === 'piano' ? 'piano' : 'guitar'
  const recorded = typeof file.recordedAt === 'string' ? new Date(file.recordedAt) : now
  const createdAt = (Number.isNaN(recorded.getTime()) ? now : recordedTime(recorded, now)).toISOString()

  return {
    report: {
      id: id ?? crypto.randomUUID(),
      createdAt,
      name: text.parse(file.name).trim() || `${measured ? 'Check-up' : 'Advice'} from the Claude app · ${formatDate(createdAt)}`,
      focus,
      instrument,
      hasVideo: false,
      durationSeconds: count.parse(file.durationSeconds),
      note: text.parse(file.note).trim(),
      measures,
      ...diagnose(measures, focus, instrument),
      practised: [],
      coachRead,
    },
    isNew: true,
    problems,
  }
}

/** A bare date means "some time that day"; for today, the time of import keeps several check-ups in order. */
function recordedTime(recorded: Date, now: Date): Date {
  const sameDay = recorded.toISOString().slice(0, 10) === now.toISOString().slice(0, 10)
  const midnight = recorded.getUTCHours() + recorded.getUTCMinutes() + recorded.getUTCSeconds() === 0
  return sameDay && midnight ? now : recorded
}

function readCoachRead(raw: unknown, problems: string[]): CoachRead {
  const read = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const listed = Array.isArray(read.priorities) ? read.priorities : []
  const priorities = listed.flatMap((item, index) => {
    const parsed = priorityShape.safeParse(item)
    if (!parsed.success || parsed.data.drill.steps.length === 0) {
      problems.push(`Priority ${index + 1} has no ${parsed.success ? 'drill steps' : 'title or drill'}, so it was left out.`)
      return []
    }
    const { finding, ...priority } = parsed.data
    return [{ ...priority, findingId: finding ?? null, drill: { ...priority.drill, minutes: Math.min(10, Math.max(1, Math.round(priority.drill.minutes))) } }]
  })
  if (priorities.length > 3) problems.push('The review lists more than three priorities; the first three are used for practice.')

  const seen = typeof read.seen === 'string' && read.seen.trim() ? read.seen.trim() : null
  return { summary: text.parse(read.summary).trim(), seen, priorities, fromChat: true }
}

function readMeasures(raw: unknown, problems: string[]): Measures {
  const given = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const part = <Name extends keyof Measures>(name: Name): Measures[Name] => {
    if (given[name] === null || given[name] === undefined) return null
    const parsed = measureShapes[name].safeParse(given[name])
    if (!parsed.success) problems.push(`The ${name} measurements are incomplete, so they were left out.`)
    return (parsed.success ? parsed.data : null) as Measures[Name]
  }
  return { voice: part('voice'), rhythm: part('rhythm'), tuning: part('tuning') }
}

function readFocus(raw: unknown, measures: Measures): Focus {
  if (raw === 'singing' || raw === 'playing' || raw === 'both') return raw
  if (measures.voice) return measures.rhythm ? 'both' : 'singing'
  return 'playing'
}
