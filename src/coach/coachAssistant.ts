import { z } from 'zod'
import { generate } from '@/assistant/providers'
import type { CoachRead, Report } from './types'

/**
 * Asks the assistant for a teacher's personal reading of a check-up. The model
 * cannot hear the recording: it is given the measurements, the findings the
 * built-in rules produced, and what the player said about themselves.
 */
const drill = z.object({
  title: z.string(),
  minutes: z.number().describe('2 to 5'),
  steps: z.array(z.string()).describe('Exact steps, in order, that can be done right now.'),
  goal: z.string().describe('How the player will know they have got it.'),
})

const coachReadSchema = z.object({
  summary: z.string().describe('Two or three sentences: what is going well, and the one thing to fix first.'),
  priorities: z
    .array(
      z.object({
        title: z.string().describe('The problem in plain words, e.g. "Your high notes land flat".'),
        evidence: z.string().describe('What in the measurements shows it, with the numbers.'),
        cause: z.string().describe('The technique, habit or body position that usually causes this sound.'),
        fixes: z.array(z.string()).describe('Concrete things to do differently, most effective first.'),
        analogy: z.string().describe('One vivid picture that makes the fix click.'),
        drill,
      }),
    )
    .describe('At most three, most important first.'),
})

const SYSTEM = `You are an experienced, warm, plain-spoken music teacher giving feedback on a student's recording.

You cannot hear the recording. You are given measurements an analysis program took from it, the issues that program flagged, and whatever the student told you. Base everything on those. Never claim to have heard something that is not in the measurements, and never comment on things that cannot be measured from sound alone as if you had seen them. You may explain which posture, hand position or breathing habit typically produces a measured symptom, and how the student can check it themselves in a mirror or by feel.

How to coach:
- Pick at most three things, in the order that will make the biggest difference. One problem often causes another; say so and fix the cause.
- Be specific and physical: which finger, which part of the breath, what to do with the jaw, where to look.
- Give one analogy per point, only if it genuinely makes the instruction easier to feel.
- Each drill must be doable right now in two to five minutes, with exact steps and a clear way to know it worked.
- Use what the student said about their level and goals. Do not give a beginner advanced terminology.
- If the measurements show nothing wrong, say so plainly and suggest how to stretch.
- The app has these tools you can point to: Sing (pitch matching, long tones, free singing with a live pitch line), Learn > Tools (tuner, metronome).`

export async function requestCoachRead(report: Report): Promise<CoachRead> {
  const { measures, findings, strengths, focus, instrument, note, durationSeconds } = report
  const briefing = {
    recordingOf: focus === 'singing' ? 'singing only' : focus === 'playing' ? `${instrument} only` : `singing and ${instrument} together (voice numbers are approximate)`,
    seconds: Math.round(durationSeconds),
    studentSays: note || '(nothing)',
    measurements: measures,
    flaggedByTheApp: findings.map(({ title, evidence, severity }) => ({ title, evidence, severity })),
    goingWell: strengths,
  }
  return generate({
    system: SYSTEM,
    schema: coachReadSchema,
    effort: 'high',
    messages: [{ role: 'user', text: `Here is my check-up. What should I work on?\n\n${JSON.stringify(briefing, null, 1)}` }],
  })
}
