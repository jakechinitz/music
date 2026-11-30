import { strToU8, zipSync } from 'fflate'
import { formatClock } from '@/shared/format'
import { loadFile } from '@/shared/storage/files'
import { captureFrames, chooseFrameTimes, type Frame } from './frames'
import type { Report } from './types'

/** More frames than the assistant read uses: in the Claude app there is no per-image cost to keep down. */
const PACK_FRAMES = 10

/**
 * A check-up as one zip for the Claude app: the measurements and findings as
 * `checkup.json`, plus still frames when the check-up is a video. Upload it to
 * a chat that has the acoustic-guitar-coach skill (see `skills/` in this
 * repository) to get coaching without an API key.
 */
export async function exportPack(report: Report): Promise<Blob> {
  const video = report.hasVideo ? await loadFile(report.fileId) : null
  const frames = video ? await captureFrames(video, chooseFrameTimes(report, PACK_FRAMES)) : []

  const files: Record<string, Uint8Array> = {
    'checkup.json': strToU8(JSON.stringify(packManifest(report, frames), null, 1)),
  }
  for (const frame of frames) files[frameName(frame)] = decodeBase64(frame.base64)
  return new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })
}

/** The part of a check-up that the skill reads. Field names match `skills/acoustic-guitar-coach/scripts/checkup.py`. */
export function packManifest(report: Report, frames: Pick<Frame, 'seconds'>[]) {
  const flagged = report.findings.flatMap((finding) => finding.moments.map((moment) => ({ moment, id: finding.id })))
  return {
    app: 'music-coach',
    version: 1,
    name: report.name,
    recordedAt: report.createdAt,
    focus: report.focus,
    instrument: report.instrument,
    note: report.note,
    durationSeconds: Math.round(report.durationSeconds * 10) / 10,
    measures: report.measures,
    findings: report.findings.map(({ id, severity, title, evidence, moments }) => ({ id, severity, title, evidence, moments })),
    strengths: report.strengths,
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
