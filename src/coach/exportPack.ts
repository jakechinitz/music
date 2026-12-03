import { strToU8, zipSync } from 'fflate'
import { formatClock } from '@/shared/format'
import { loadFile } from '@/shared/storage/files'
import type { CheckupContext } from './context'
import { captureFrames, chooseFrameTimes, type Frame } from './frames'
import { reviewGuide } from './reviewFile'
import type { Report } from './types'

/** More frames than the assistant read uses: in the Claude app there is no per-image cost to keep down. */
const PACK_FRAMES = 10

/**
 * Handing a check-up to a Claude chat, for coaching without an API key: as one
 * zip with still frames when there is video to look at, or as a message to
 * paste when there are only measurements. Either way the reply ends with a
 * review file (see `reviewFile.ts`) that brings the coaching back.
 */

/** The zip: `checkup.json`, the frames it lists, and how to write the reply. */
export async function exportPack(report: Report, context?: CheckupContext): Promise<Blob> {
  const video = report.hasVideo && report.fileId ? await loadFile(report.fileId) : null
  const frames = video ? await captureFrames(video, chooseFrameTimes(report, PACK_FRAMES)) : []

  const files: Record<string, Uint8Array> = {
    'checkup.json': strToU8(JSON.stringify(packManifest(report, frames, context), null, 1)),
    'REPLY-FORMAT.md': strToU8(reviewGuide()),
  }
  for (const frame of frames) files[frameName(frame)] = decodeBase64(frame.base64)
  return new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })
}

/** The message: everything in the pack except pictures, with the reply format spelled out. */
export function checkupMessage(report: Report, context?: CheckupContext): string {
  const { frames: _none, ...checkup } = packManifest(report, [], context)
  return `I recorded a check-up in my Music app's Coach. Please coach me from it the way a good teacher would: the two or three things to fix, why each happens, how to fix it, and a short drill for each.

You cannot hear the recording. These are the measurements the app took from it, what its rules flagged, and what it knows about me:

\`\`\`json
${JSON.stringify(checkup, null, 1)}
\`\`\`

If you have the acoustic-guitar-coach or singing-coach skill, use its references for the advice. Write the feedback for me to read first, then end your reply with a review file so my app can log it and schedule the drills. Follow this guide for the file exactly:

${reviewGuide()}`
}

/** The part of a check-up that Claude reads. Field names match `read_pack` in `skills/shared/scripts/checkup.py`. */
export function packManifest(report: Report, frames: Pick<Frame, 'seconds'>[], context?: CheckupContext) {
  const flagged = report.findings.flatMap((finding) => finding.moments.map((moment) => ({ moment, id: finding.id })))
  return {
    app: 'music-coach',
    version: 2,
    /** Goes back in the review file, so the review lands on this check-up. */
    id: report.id,
    name: report.name,
    recordedAt: report.createdAt,
    focus: report.focus,
    instrument: report.instrument,
    note: report.note,
    durationSeconds: Math.round(report.durationSeconds * 10) / 10,
    measures: report.measures,
    findings: report.findings.map(({ id, severity, title, evidence, moments }) => ({ id, severity, title, evidence, moments })),
    strengths: report.strengths,
    ...(context ? { context } : {}),
    frames: frames.map((frame) => {
      const near = flagged.find(({ moment }) => Math.abs(moment - frame.seconds) < 1)
      return {
        file: frameName(frame),
        seconds: Math.round(frame.seconds * 10) / 10,
        why: near ? `${near.id} flagged at ${formatClock(near.moment)}` : 'general view',
      }
    }),
  }
}

function frameName(frame: Pick<Frame, 'seconds'>): string {
  const minutes = Math.floor(frame.seconds / 60)
  const seconds = (frame.seconds % 60).toFixed(1).padStart(4, '0')
  return `frames/${minutes}m${seconds}s.jpg`
}

function decodeBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0))
}
