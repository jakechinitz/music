import { strFromU8, strToU8, unzip, zip, type Unzipped } from 'fflate'
import { reloadAllStores, STORAGE_PREFIX } from './documents'
import { fileIndex, loadFile, saveFile, type SavedFile } from './files'

/**
 * A backup is an ordinary zip: `documents.json` holds every stored document
 * (songs, progress, settings) and `files/<id>` holds each saved file.
 */
const DOCUMENTS_ENTRY = 'documents.json'
const FILES_FOLDER = 'files/'
/** Never leaves the device, so it stays out of backups that may be shared. */
const SECRET_DOCUMENTS = new Set([`${STORAGE_PREFIX}assistant`])

export async function createBackup(): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {
    [DOCUMENTS_ENTRY]: strToU8(JSON.stringify(readDocuments(), null, 2)),
  }
  for (const file of fileIndex.get().files) {
    const blob = await loadFile(file.id)
    if (blob) entries[FILES_FOLDER + file.id] = new Uint8Array(await blob.arrayBuffer())
  }
  // Audio is already compressed or incompressible; storing is faster than deflating.
  const zipped = await new Promise<Uint8Array>((resolve, reject) =>
    zip(entries, { level: 0 }, (error, data) => (error ? reject(error) : resolve(data))),
  )
  return new Blob([zipped as BlobPart], { type: 'application/zip' })
}

/** Replaces everything on this device with the contents of a backup. */
export async function restoreBackup(backup: Blob): Promise<void> {
  const entries = await new Promise<Unzipped>(async (resolve, reject) =>
    unzip(new Uint8Array(await backup.arrayBuffer()), (error, data) => (error ? reject(error) : resolve(data))),
  )
  const documentsEntry = entries[DOCUMENTS_ENTRY]
  if (!documentsEntry) throw new Error('This file is not a Music backup.')

  const documents = JSON.parse(strFromU8(documentsEntry)) as Record<string, string>
  for (const [key, value] of Object.entries(documents)) {
    if (key.startsWith(STORAGE_PREFIX) && !SECRET_DOCUMENTS.has(key)) localStorage.setItem(key, value)
  }
  reloadAllStores()

  const files: SavedFile[] = fileIndex.get().files
  for (const file of files) {
    const bytes = entries[FILES_FOLDER + file.id]
    if (bytes) await saveFile(new Blob([bytes as BlobPart], { type: file.mimeType }), file)
  }
  // `saveFile` stamps a new date on each file; put the original index back.
  fileIndex.set({ files })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function readDocuments(): Record<string, string> {
  const documents: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(STORAGE_PREFIX) && !SECRET_DOCUMENTS.has(key)) documents[key] = localStorage.getItem(key)!
  }
  return documents
}
