import { saveFile } from '@/shared/storage/files'
import { decodeRecording } from '@/shared/audio/decode'
import { measureRecording } from './analyze'
import { diagnose } from './findings'
import { addReport } from './store'
import type { Focus, Instrument, Report } from './types'

export interface CheckupRequest {
  recording: Blob
  /** File name for uploads; recordings get a dated name. */
  name?: string
  focus: Focus
  instrument: Instrument
  note: string
}

const MIN_SECONDS = 5

/** The whole check-up: decode, measure, diagnose, save. Returns the saved report. */
export async function runCheckup(request: CheckupRequest, onProgress?: (fraction: number) => void): Promise<Report> {
  const signal = await decodeRecording(request.recording)
  const durationSeconds = signal.samples.length / signal.sampleRate
  if (durationSeconds < MIN_SECONDS) throw new Error(`That recording is only ${durationSeconds.toFixed(0)} seconds. Give me at least ${MIN_SECONDS}; 30 to 90 seconds works best.`)

  const measures = await measureRecording(signal, request.focus, onProgress)
  if (!measures.voice && !measures.rhythm) {
    throw new Error(
      request.focus === 'singing'
        ? 'I could not hear enough clear singing in that recording. Record closer to the microphone, in a quiet room.'
        : 'I could not hear enough clear notes or strums in that recording. Record closer to the instrument, in a quiet room.',
    )
  }

  const name = request.name ?? `Check-up ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
  const file = await saveFile(request.recording, { name, kind: 'checkup' })
  const report: Report = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    name,
    focus: request.focus,
    instrument: request.instrument,
    fileId: file.id,
    hasVideo: request.recording.type.startsWith('video/'),
    durationSeconds,
    note: request.note.trim(),
    measures,
    ...diagnose(measures, request.focus, request.instrument),
    practised: [],
  }
  addReport(report)
  return report
}
