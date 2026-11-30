import { useEffect, useState } from 'react'
import { analyzeRecordingFile } from '@/reference/analyze'
import { formatClock } from '@/shared/format'
import { deleteFile, loadFile, saveFile } from '@/shared/storage/files'
import { Button, Notice, Progress, Row, Stack } from '@/shared/ui'
import type { Song } from '@/song/types'

/**
 * Upload the studio recording of the song. It is kept on this device, lined
 * up with the chord chart and measured section by section, so the first pass
 * of effects can follow what the record actually does.
 */
export function ReferencePanel(props: { song: Song; onChange: (song: Song) => void }) {
  const { song, onChange } = props
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const playbackUrl = useFileUrl(song.reference?.fileId)

  const analyse = async (file: Blob, fileId: string, fileName: string) => {
    setError(null)
    setProgress(0)
    try {
      const analysis = await analyzeRecordingFile(file, song, setProgress)
      onChange({ ...song, reference: { fileId, fileName, ...analysis } })
    } catch (failure) {
      setError(`Could not read that recording: ${failure instanceof Error ? failure.message : String(failure)}`)
    } finally {
      setProgress(null)
    }
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    if (song.reference) await deleteFile(song.reference.fileId)
    const saved = await saveFile(file, { name: file.name, kind: 'reference' })
    await analyse(file, saved.id, file.name)
  }

  const reanalyse = async () => {
    const reference = song.reference
    const file = reference && (await loadFile(reference.fileId))
    if (reference && file) await analyse(file, reference.fileId, reference.fileName)
  }

  const remove = async () => {
    if (!song.reference) return
    await deleteFile(song.reference.fileId)
    onChange({ ...song, reference: undefined })
  }

  if (song.sections.length === 0) return <Notice>Add the song's sections and chords first; the recording is lined up against them.</Notice>

  return (
    <Stack>
      <p className="muted">
        Upload the recording you want to sound like (any audio file you own). The app follows it through your chord chart
        and measures how loud, bright and wide each section is. Those numbers steer the first pass of effects.
      </p>

      <Row>
        <input type="file" accept="audio/*" disabled={progress !== null} onChange={(event) => void upload(event.target.files?.[0])} />
        {song.reference && (
          <>
            <Button onClick={reanalyse} disabled={progress !== null} title="Run again after changing the chart">
              Analyse again
            </Button>
            <Button variant="danger" onClick={remove} disabled={progress !== null}>
              Remove
            </Button>
          </>
        )}
      </Row>

      {progress !== null && (
        <Stack tight>
          <span className="muted small">Listening to the recording…</span>
          <Progress fraction={progress} />
        </Stack>
      )}
      {error && <Notice tone="bad">{error}</Notice>}

      {song.reference && progress === null && (
        <Stack>
          <Row spread>
            <strong>{song.reference.fileName}</strong>
            {playbackUrl && <audio controls src={playbackUrl} />}
          </Row>

          {song.reference.matchQuality < 0.5 && (
            <Notice tone="warn">
              The recording did not match the chart well, so the section timings below may be off. Check the key, tempo and
              section order in the Chart tab, then analyse again.
            </Notice>
          )}

          <table className="live-reference">
            <thead>
              <tr>
                <th>Section</th>
                <th>On the record</th>
                <th>Loudness</th>
                <th>Brightness</th>
                <th>Stereo width</th>
              </tr>
            </thead>
            <tbody>
              {song.sections.map((section) => {
                const profile = song.reference?.sections[section.id]
                return (
                  <tr key={section.id}>
                    <td>{section.name}</td>
                    {profile ? (
                      <>
                        <td className="mono">
                          {formatClock(profile.startSeconds)}–{formatClock(profile.endSeconds)}
                        </td>
                        <td className="mono">
                          {profile.loudnessDb > 0 ? '+' : ''}
                          {profile.loudnessDb.toFixed(1)} dB
                        </td>
                        <td className="mono">{Math.round(profile.brightness * 100)}%</td>
                        <td className="mono">{Math.round(profile.width * 100)}%</td>
                      </>
                    ) : (
                      <td colSpan={4} className="muted">
                        not found on the recording
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="muted small">
            Loudness and brightness are relative to the whole song. Use “Design the sound” on the Sound tab to turn these
            into effects.
          </p>
        </Stack>
      )}
    </Stack>
  )
}

/** A temporary URL for playing a saved file, released when no longer shown. */
function useFileUrl(fileId: string | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!fileId) return setUrl(null)
    let created: string | null = null
    let cancelled = false
    void loadFile(fileId).then((blob) => {
      if (!blob || cancelled) return
      created = URL.createObjectURL(blob)
      setUrl(created)
    })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [fileId])
  return url
}
