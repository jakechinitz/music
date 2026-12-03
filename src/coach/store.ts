import { createStore } from '@/shared/storage/documents'
import { deleteFile } from '@/shared/storage/files'
import { syncAssignments } from './focus'
import type { Report } from './types'

/** Every check-up, newest first. */
export const coachStore = createStore<{ reports: Report[] }>('coach', { reports: [] })

// The drills set for daily practice always follow the latest check-ups.
syncAssignments(coachStore.get().reports)
coachStore.subscribe(() => syncAssignments(coachStore.get().reports))

export function addReport(report: Report) {
  coachStore.update(({ reports }) => ({ reports: [report, ...reports] }))
}

export function updateReport(id: string, change: (report: Report) => Report) {
  coachStore.update(({ reports }) => ({ reports: reports.map((report) => (report.id === id ? change(report) : report)) }))
}

/** Saves a check-up that came back from the Claude app: an existing one with its review, or a new one. */
export function saveReport(report: Report) {
  coachStore.update(({ reports }) => {
    const known = reports.some((candidate) => candidate.id === report.id)
    const next = known ? reports.map((candidate) => (candidate.id === report.id ? report : candidate)) : [report, ...reports]
    return { reports: next.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
  })
}

export async function deleteReport(id: string) {
  const report = coachStore.get().reports.find((candidate) => candidate.id === id)
  if (report?.fileId) await deleteFile(report.fileId)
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
