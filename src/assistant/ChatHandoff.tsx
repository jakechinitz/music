import { useState } from 'react'
import { downloadBlob } from '@/shared/storage/backup'
import { slugify } from '@/shared/format'
import { Button, Notice, Row, Stack } from '@/shared/ui'
import { importSongFile, songFileText } from '@/song/file'
import type { Song } from '@/song/types'
import { chatMessage } from './handoffMessage'
import type { DraftRequest } from './songAssistant'

/**
 * The no-API route: copy a ready-made message into any Claude chat, then paste
 * the reply (or import the file it gives you) to apply it. Edits `song` when
 * one is given; otherwise sets up the new song described by `newSong`.
 */
export function ChatHandoff(props: {
  song?: Song
  newSong?: () => DraftRequest
  onImport: (song: Song, problems: string[]) => void
}) {
  const { song } = props
  const [request, setRequest] = useState('')
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const message = () =>
    song ? chatMessage({ kind: 'edit', song, request }) : chatMessage({ kind: 'new', request: props.newSong!() })

  const copy = async () => {
    const text = message()
    try {
      await navigator.clipboard.writeText(text)
      setCopied('')
    } catch {
      // Some browsers refuse clipboard access; show the text to copy by hand instead.
      setCopied(text)
    }
  }

  const apply = (text: string) => {
    setError(null)
    try {
      const result = importSongFile(text, song)
      props.onImport(result.song, result.problems)
      setReply('')
      setCopied(null)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    }
  }

  return (
    <Stack tight className="chat-handoff">
      {song && (
        <input
          type="text"
          value={request}
          placeholder="What do you want changed? e.g. bigger choruses, harmonies on the bridge"
          onChange={(event) => setRequest(event.target.value)}
        />
      )}
      <Row>
        <Button variant="primary" onClick={copy}>
          1 · Copy for Claude
        </Button>
        <span className="muted small">Paste it into any Claude chat — the app or claude.ai. No API key, no extra cost.</span>
      </Row>
      {copied === '' && <Notice>Copied. Paste it into a Claude chat, then paste Claude's whole reply below.</Notice>}
      {copied && (
        <label className="field">
          <span className="field__label">Your browser would not copy automatically. Select all of this and copy it:</span>
          <textarea className="mono" rows={6} readOnly value={copied} onFocus={(event) => event.target.select()} />
        </label>
      )}

      <textarea
        rows={4}
        value={reply}
        placeholder="2 · Paste Claude's reply here (the whole message is fine)"
        onChange={(event) => setReply(event.target.value)}
      />
      <Row>
        <Button variant="primary" disabled={!reply.trim()} onClick={() => apply(reply)}>
          3 · Apply
        </Button>
        <label className="button">
          or import a song file
          <input
            type="file"
            accept=".json,application/json,text/plain"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) apply(await file.text())
            }}
          />
        </label>
        {song && (
          <Button
            variant="ghost"
            onClick={() => downloadBlob(new Blob([songFileText(song)], { type: 'application/json' }), `${slugify(song.title) || 'song'}.song.json`)}
          >
            Download this song's file
          </Button>
        )}
      </Row>
      {error && <Notice tone="bad">{error}</Notice>}
    </Stack>
  )
}
