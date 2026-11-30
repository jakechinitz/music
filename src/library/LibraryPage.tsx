import { useEffect, useState } from 'react'
import { dayKey, formatBytes, formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { createBackup, downloadBlob, restoreBackup } from '@/shared/storage/backup'
import { deleteFile, fileIndex, loadFile, requestPersistentStorage, saveFile, storageUsage, type SavedFile } from '@/shared/storage/files'
import { Button, Card, Empty, Notice, Row, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { openSong, songStore } from '@/song/store'
import { takeStore } from '@/song/takes'

const KIND_LABELS: Record<SavedFile['kind'], string> = {
  reference: 'Studio recording',
  take: 'Take',
  checkup: 'Coach recording',
  upload: 'Upload',
}

/** Everything saved on this device in one place, with backup and restore. */
export default function LibraryPage() {
  const { songs } = songStore.use()
  const { takes } = takeStore.use()
  const { files } = fileIndex.use()
  const uploads = files.filter((file) => file.kind === 'upload')

  return (
    <Page title="Library" subtitle="Everything saved on this device.">
      <Stack>
        <BackupCard />

        <Card title={`Songs (${songs.length})`}>
          {songs.length === 0 ? (
            <Empty>No songs yet.</Empty>
          ) : (
            <Stack tight>
              {songs.map((song) => (
                <button
                  key={song.id}
                  type="button"
                  className="home-item"
                  onClick={() => {
                    openSong(song.id)
                    navigate('live')
                  }}
                >
                  <span>
                    <strong>{song.title}</strong> <span className="muted">{song.artist}</span>
                  </span>
                  <span className="muted small">
                    {song.sections.length} sections{song.reference ? ' · has studio recording' : ''} · edited {formatDate(song.updatedAt)}
                  </span>
                </button>
              ))}
            </Stack>
          )}
        </Card>

        <Card title={`Takes (${takes.length})`}>
          {takes.length === 0 ? (
            <Empty>No recorded takes yet.</Empty>
          ) : (
            <Stack tight>
              {takes.map((take) => (
                <button key={take.id} type="button" className="home-item" onClick={() => navigate(`studio/${take.id}`)}>
                  <strong>{take.name}</strong>
                  <span className="muted small">
                    {formatClock(take.durationSeconds)} · {formatDate(take.createdAt)}
                  </span>
                </button>
              ))}
            </Stack>
          )}
        </Card>

        <Card
          title={`Your files (${uploads.length})`}
          actions={
            <label className="button">
              Upload a file
              <input
                type="file"
                hidden
                multiple
                onChange={(event) => {
                  for (const file of event.target.files ?? []) void saveFile(file, { name: file.name, kind: 'upload' })
                  event.target.value = ''
                }}
              />
            </label>
          }
        >
          <Stack tight>
            <p className="muted small">Keep anything with your music: sheet music, lyric sheets, backing tracks, voice memos.</p>
            {uploads.map((file) => (
              <FileRow key={file.id} file={file} />
            ))}
          </Stack>
        </Card>

        <Card title="All stored audio">
          <Stack tight>
            {files.filter((file) => file.kind !== 'upload').length === 0 && <Empty>Recordings you make or upload appear here.</Empty>}
            {files
              .filter((file) => file.kind !== 'upload')
              .map((file) => (
                <FileRow key={file.id} file={file} managedElsewhere />
              ))}
          </Stack>
        </Card>
      </Stack>
    </Page>
  )
}

function FileRow(props: { file: SavedFile; managedElsewhere?: boolean }) {
  const { file, managedElsewhere } = props

  const open = async () => {
    const blob = await loadFile(file.id)
    if (blob) downloadBlob(blob, file.name)
  }

  return (
    <div className="home-item" style={{ cursor: 'default' }}>
      <span>
        <strong>{file.name}</strong>{' '}
        <span className="muted small">
          {KIND_LABELS[file.kind]} · {formatBytes(file.bytes)} · {formatDate(file.createdAt)}
        </span>
      </span>
      <Row>
        <Button size="small" onClick={open}>
          Download
        </Button>
        {!managedElsewhere && (
          <Button size="small" variant="danger" onClick={() => window.confirm(`Delete "${file.name}"?`) && void deleteFile(file.id)}>
            Delete
          </Button>
        )}
      </Row>
    </div>
  )
}

function BackupCard() {
  const [usage, setUsage] = useState<{ usedBytes: number; quotaBytes: number } | null>(null)
  const [protectedStorage, setProtectedStorage] = useState<boolean | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void storageUsage().then(setUsage)
    void requestPersistentStorage().then(setProtectedStorage)
  }, [])

  const backUp = async () => {
    setStatus('Preparing backup…')
    downloadBlob(await createBackup(), `music-backup-${dayKey()}.zip`)
    setStatus('Backup downloaded.')
  }

  const restore = async (file: File | undefined) => {
    if (!file) return
    if (!window.confirm('Restoring replaces the songs, takes and progress on this device with the backup. Continue?')) return
    setError(null)
    setStatus('Restoring…')
    try {
      await restoreBackup(file)
      setStatus('Backup restored.')
    } catch (failure) {
      setStatus(null)
      setError(failure instanceof Error ? failure.message : String(failure))
    }
  }

  return (
    <Card
      title="Backup"
      actions={
        <>
          <Button variant="primary" onClick={backUp}>
            Back up everything
          </Button>
          <label className="button">
            Restore from backup
            <input type="file" accept=".zip" hidden onChange={(event) => void restore(event.target.files?.[0])} />
          </label>
        </>
      }
    >
      <Stack tight>
        <p className="muted">
          Everything is saved automatically on this device. A backup is one zip file with your songs, takes, uploads and all
          practice progress — keep it somewhere safe, or use it to move to another device.
        </p>
        <p className="muted small">
          {usage && `Using ${formatBytes(usage.usedBytes)} of about ${formatBytes(usage.quotaBytes)} available. `}
          {protectedStorage === true && 'The browser has agreed not to clear this data automatically.'}
          {protectedStorage === false &&
            'The browser may clear this data if the device runs low on space — installing the app (see Settings) or backing up protects it.'}
        </p>
        {status && <Notice>{status}</Notice>}
        {error && <Notice tone="bad">{error}</Notice>}
      </Stack>
    </Card>
  )
}
