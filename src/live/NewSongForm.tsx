import { useState } from 'react'
import { ChatHandoff } from '@/assistant/ChatHandoff'
import { assistantSettings, isAssistantReady } from '@/assistant/providers'
import { draftSong } from '@/assistant/songAssistant'
import type { RackLayout } from '@/audio/rack'
import type { CatalogSong } from '@/catalog/catalog'
import { SongSearch } from '@/catalog/SongSearch'
import { Button, Card, Field, Notice, Row, Select, Stack } from '@/shared/ui'
import { parseChart } from '@/song/chart'
import { DEMO_CHART, songFromChart } from '@/song/create'
import { applyEdits } from '@/song/edits'
import { planSong } from '@/song/planner'
import type { Song } from '@/song/types'

const INSTRUMENTS = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
] as const

/**
 * Three ways to start a song: have the assistant recall it by name, paste a
 * chord chart, or load the demo. All end with a complete song that already
 * has a first pass of effects.
 */
export function NewSongForm(props: { layout: RackLayout; onCreate: (song: Song, message?: string) => void; onCancel?: () => void }) {
  const settings = assistantSettings.use()
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [instrument, setInstrument] = useState<'guitar' | 'piano'>('guitar')
  const [chartText, setChartText] = useState('')
  const [notes, setNotes] = useState('')
  const [picked, setPicked] = useState<CatalogSong | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const chartHasBars = parseChart(chartText).sections.some((section) => section.bars.length > 0)

  const createFromChart = (text: string) => {
    const song = songFromChart(text)
    const named = { ...song, title: title.trim() || song.title, artist: artist.trim() || song.artist }
    props.onCreate(applyEdits(named, planSong(named)).song)
  }

  const draftWithAssistant = async () => {
    setBusy(true)
    setError(null)
    try {
      // Details of the picked recording only apply while the title still names it.
      const recording = picked && picked.title === title && picked.artist === artist ? picked : undefined
      const { song, reply, problems } = await draftSong({ title, artist, instrument, chartText, notes, recording }, props.layout)
      props.onCreate(song, [reply, ...problems].join(' '))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="New song" actions={props.onCancel && <Button onClick={props.onCancel}>Cancel</Button>}>
      <Stack>
        <SongSearch
          onPick={(song) => {
            setPicked(song)
            setTitle(song.title)
            setArtist(song.artist)
          }}
        />
        <Row>
          <Field label="Song title">
            <input type="text" value={title} placeholder="e.g. Fast Car" onChange={(event) => setTitle(event.target.value)} />
          </Field>
          <Field label="Artist (the version you have in mind)">
            <input type="text" value={artist} placeholder="e.g. Tracy Chapman" onChange={(event) => setArtist(event.target.value)} />
          </Field>
          <Field label="You play">
            <Select value={instrument} options={INSTRUMENTS} onChange={setInstrument} />
          </Field>
        </Row>

        <Field label="Chord chart (optional with the assistant — paste yours if you play it your own way)">
          <textarea
            className="mono"
            rows={7}
            spellCheck={false}
            placeholder={'key: G    bpm: 96    time: 4/4\n\n[Verse 1]\nG | D | Em | C |\n\n[Chorus]\nC | G | D | % |'}
            value={chartText}
            onChange={(event) => setChartText(event.target.value)}
          />
        </Field>

        <Field label="Anything else the assistant should know (optional)">
          <input
            type="text"
            value={notes}
            placeholder="e.g. the acoustic version, capo 2, I skip the second bridge"
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>

        {error && <Notice tone="bad">{error}</Notice>}

        <Row>
          <Button variant="primary" disabled={busy || !title.trim() || !isAssistantReady(settings)} onClick={draftWithAssistant}>
            {busy ? 'Recalling the record…' : '✦ Set it up with Claude'}
          </Button>
          <Button disabled={busy || !chartHasBars} onClick={() => createFromChart(chartText)}>
            Create from my chart
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => createFromChart(DEMO_CHART)}>
            Load the demo song
          </Button>
        </Row>
        <details className="new-song__chat" open={!isAssistantReady(settings)}>
          <summary>Set it up in a Claude chat instead — free with your Claude plan</summary>
          <p className="muted small">
            Fill in the title (and artist) above, copy the message into a Claude chat, then paste Claude's reply here.
          </p>
          <ChatHandoff
            newSong={() => ({ title: title.trim() || '(song title)', artist, instrument, chartText, notes, recording: picked && picked.title === title ? picked : undefined })}
            onImport={(song, problems) => props.onCreate(song, problems.length ? `Imported. Not applied: ${problems.join(' ')}` : undefined)}
          />
        </details>

        {!isAssistantReady(settings) && (
          <p className="muted small">
            “Set it up with Claude” here needs an API key in Settings. The Claude chat route above does the same for free;
            or paste a chart and you get a sensible first pass you can edit by hand.
          </p>
        )}
      </Stack>
    </Card>
  )
}
