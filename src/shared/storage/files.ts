import { createStore } from './documents'

/**
 * Saved files: recordings, uploaded reference tracks, anything too big for JSON.
 * The bytes live in IndexedDB; this index of what exists lives in a normal store
 * so the UI can list files without opening the database.
 */
export type FileKind = 'reference' | 'take' | 'checkup' | 'upload'

export interface SavedFile {
  id: string
  name: string
  kind: FileKind
  mimeType: string
  bytes: number
  createdAt: string
}

const DATABASE = 'music-files'
const BLOBS = 'blobs'

export const fileIndex = createStore<{ files: SavedFile[] }>('files', { files: [] })

export async function saveFile(blob: Blob, details: { name: string; kind: FileKind; id?: string }): Promise<SavedFile> {
  const file: SavedFile = {
    id: details.id ?? crypto.randomUUID(),
    name: details.name,
    kind: details.kind,
    mimeType: blob.type || 'application/octet-stream',
    bytes: blob.size,
    createdAt: new Date().toISOString(),
  }
  await transact('readwrite', (blobs) => blobs.put(blob, file.id))
  fileIndex.update(({ files }) => ({ files: [file, ...files.filter((f) => f.id !== file.id)] }))
  return file
}

export async function loadFile(id: string): Promise<Blob | null> {
  const blob = await transact<Blob | undefined>('readonly', (blobs) => blobs.get(id))
  return blob ?? null
}

export async function deleteFile(id: string): Promise<void> {
  await transact('readwrite', (blobs) => blobs.delete(id))
  fileIndex.update(({ files }) => ({ files: files.filter((file) => file.id !== id) }))
}

export async function renameFile(id: string, name: string): Promise<void> {
  fileIndex.update(({ files }) => ({ files: files.map((file) => (file.id === id ? { ...file, name } : file)) }))
}

/** Asks the browser never to evict our data when disk space runs low. */
export async function requestPersistentStorage(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false
}

export async function storageUsage(): Promise<{ usedBytes: number; quotaBytes: number } | null> {
  const estimate = await navigator.storage?.estimate?.()
  return estimate ? { usedBytes: estimate.usage ?? 0, quotaBytes: estimate.quota ?? 0 } : null
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(BLOBS)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transact<T>(mode: IDBTransactionMode, run: (blobs: IDBObjectStore) => IDBRequest): Promise<T> {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(BLOBS, mode)
      const request = run(transaction.objectStore(BLOBS))
      transaction.oncomplete = () => resolve(request.result as T)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}
