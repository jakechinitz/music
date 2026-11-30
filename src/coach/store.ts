import { createStore } from '@/shared/storage/documents'
import { deleteFile } from '@/shared/storage/files'
import type { Report } from './types'

/** Every check-up, newest first. */
export const coachStore = createStore<{ reports: Report[] }>('coach', { reports: [] })

export function addReport(report: Report) {
  coachStore.update(({ reports }) => ({ reports: [report, ...reports] }))
}

export function updateReport(id: string, change: (report: Report) => Report) {
  coachStore.update(({ reports }) => ({ reports: reports.map((report) => (report.id === id ? change(report) : report)) }))
}

export async function deleteReport(id: string) {
  const report = coachStore.get().reports.find((candidate) => candidate.id === id)
  if (report) await deleteFile(report.fileId)
  coachStore.update(({ reports }) => ({ reports: reports.filter((candidate) => candidate.id !== id) }))
}

/** The check-up before this one of the same kind, for showing progress. */
export function previousReport(reports: Report[], current: Report): Report | null {
  return (
    reports.find(
      (report) =>
        report.createdAt < current.createdAt && report.focus === current.focus && report.instrument === current.instrument,
    ) ?? null
  )
}
