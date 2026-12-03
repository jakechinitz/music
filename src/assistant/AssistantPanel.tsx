import { useEffect, useRef, useState } from 'react'
import type { RackLayout } from '@/audio/rack'
import { navigate } from '@/shared/router'
import { Button, Notice, Row, Stack } from '@/shared/ui'
import { describeEdit, type SongEdit } from '@/song/edits'
import type { Song } from '@/song/types'
import { ChatHandoff } from './ChatHandoff'
import { useDictation } from './dictation'
import { assistantSettings, isAssistantReady } from './providers'
import { reviseSong } from './songAssistant'
import './assistant.css'

interface Turn {
  role: 'user' | 'assistant'
  text: string
  /** What the assistant changed, one line per edit. */
  changes?: string[]
  problems?: string[]
}

const SUGGESTIONS = [
  'Make the choruses feel bigger',
  'Keep the verses dry and intimate',
  'Add a delay throw on the last bar of each chorus',
  'A little less reverb everywhere',
]

/**
 * Chat with the assistant about the open song. Each request is turned into
 * edits, applied straight away through `onEdits`, and listed so the musician
 * can see exactly what changed (and undo it).
 */
export function AssistantPanel(props: {
  song: Song
  layout: RackLayout
  /** Applies edits and returns any that were rejected, in plain words. */
  onEdits: (edits: SongEdit[]) => string[]
  onUndo: () => void
  /** Replaces the whole song, for a song file brought back from a Claude chat. */
  onReplace: (song: Song, problems: string[]) => void
}) {
  const { song, layout, onEdits, onUndo } = props
  const settings = assistantSettings.use()
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dictation = useDictation((text) => setDraft((current) => `${current} ${text}`.trim()))
  const log = useRef<HTMLDivElement>(null)

  // A different song is a different conversation.
  useEffect(() => {
    setTurns([])
  }, [song.id])
  useEffect(() => {
    // Braces matter: scrollTo returns a promise in current browsers, and an effect must not return one.
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [turns, busy])

  const chatRoute = <ChatHandoff song={song} onImport={props.onReplace} />

  if (!isAssistantReady(settings)) {
    return (
      <Stack tight>
        <p className="muted small">
          Describe what you want in a Claude chat — the app writes the message for you, and you paste the answer back.
        </p>
        {chatRoute}
        <p className="muted small">
          Or add an API key in{' '}
          <Button size="small" variant="ghost" onClick={() => navigate('settings')}>
            Settings
          </Button>{' '}
          to chat right here.
        </p>
      </Stack>
    )
  }

  const send = async (text: string) => {
    const instruction = text.trim()
    if (!instruction || busy) return
    setDraft('')
    setError(null)
    setBusy(true)
    const history = turns.map(({ role, text }) => ({ role, text }))
    setTurns((current) => [...current, { role: 'user', text: instruction }])
    try {
      const proposal = await reviseSong(song, instruction, layout, history)
      const changes = proposal.edits.map((edit) => describeEdit(song, edit))
      const problems = proposal.edits.length > 0 ? onEdits(proposal.edits) : []
      setTurns((current) => [...current, { role: 'assistant', text: proposal.reply, changes, problems }])
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack tight className="assistant">
      <div className="assistant__log" ref={log}>
        {turns.length === 0 && (
          <div className="assistant__suggestions">
            <p className="muted small">Say what you want to hear. For example:</p>
            {SUGGESTIONS.map((suggestion) => (
              <Button key={suggestion} size="small" onClick={() => send(suggestion)}>
                {suggestion}
              </Button>
            ))}
          </div>
        )}
        {turns.map((turn, index) => (
          <div key={index} className={`assistant__turn assistant__turn--${turn.role}`}>
            <p>{turn.text}</p>
            {turn.changes && turn.changes.length > 0 && (
              <ul className="assistant__changes">
                {turn.changes.map((change, changeIndex) => (
                  <li key={changeIndex}>{change}</li>
                ))}
              </ul>
            )}
            {turn.problems?.map((problem, problemIndex) => (
              <p key={problemIndex} className="assistant__problem">
                Not applied: {problem}
              </p>
            ))}
            {turn.changes && turn.changes.length > 0 && index === turns.length - 1 && (
              <Button size="small" onClick={onUndo}>
                Undo these changes
              </Button>
            )}
          </div>
        ))}
        {busy && <p className="muted small">Thinking…</p>}
      </div>

      {error && <Notice tone="bad">{error}</Notice>}

      <details className="assistant__chat-route">
        <summary>Or use a Claude chat instead (no API cost)</summary>
        {chatRoute}
      </details>

      <form
        className="assistant__form"
        onSubmit={(event) => {
          event.preventDefault()
          void send(draft)
        }}
      >
        <textarea
          rows={2}
          placeholder="e.g. Put a third-above harmony on the second half of verse 2"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void send(draft)
            }
          }}
        />
        <Row>
          {dictation.supported && (
            <Button onClick={dictation.toggle} title="Speak your request">
              {dictation.listening ? '■ Stop' : '🎙 Speak'}
            </Button>
          )}
          <Button variant="primary" type="submit" disabled={busy || !draft.trim()}>
            Send
          </Button>
        </Row>
      </form>
    </Stack>
  )
}
