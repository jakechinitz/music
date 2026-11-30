import { useEffect, useState } from 'react'
import { Button, Row, Stack } from '@/shared/ui'
import { applyChart, formatChart, parseChart } from '../chart'
import type { Song } from '../types'

/** Edit the song's structure and chords as text. Effects on sections that keep their name are kept. */
export function ChartEditor(props: { song: Song; onSave: (song: Song) => void }) {
  const { song, onSave } = props
  const saved = formatChart(song)
  const [text, setText] = useState(saved)

  // Show outside changes (assistant edits, undo) unless the user is mid-edit.
  useEffect(() => {
    setText(saved)
  }, [saved])

  const chart = parseChart(text)
  const barCount = chart.sections.reduce((total, section) => total + section.bars.length, 0)

  return (
    <Stack tight>
      <textarea
        className="mono"
        rows={Math.min(28, Math.max(10, text.split('\n').length + 1))}
        value={text}
        spellCheck={false}
        onChange={(event) => setText(event.target.value)}
      />
      <Row spread>
        <span className="muted small">
          {chart.sections.length} sections · {barCount} bars — bars are separated by “|”, “%” repeats a bar, “x2” repeats a line
        </span>
        <Row>
          <Button disabled={text === saved} onClick={() => setText(saved)}>
            Revert
          </Button>
          <Button variant="primary" disabled={text === saved || barCount === 0} onClick={() => onSave(applyChart(song, chart))}>
            Save chart
          </Button>
        </Row>
      </Row>
    </Stack>
  )
}
