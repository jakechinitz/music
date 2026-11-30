import { useEffect, useRef, useState } from 'react'
import { Button, Card, Row, Select, Slider, Stack } from '@/shared/ui'
import { clampBpm, MAX_BPM, Metronome, MIN_BPM, tempoFromTaps } from './metronome'

const BEATS_PER_BAR = [
  { value: '2', label: '2 beats' },
  { value: '3', label: '3 beats' },
  { value: '4', label: '4 beats' },
  { value: '6', label: '6 beats' },
] as const

export function MetronomePanel() {
  const metronome = useRef(new Metronome()).current
  const taps = useRef<number[]>([])
  const [bpm, setBpm] = useState(metronome.bpm)
  const [beatsPerBar, setBeatsPerBar] = useState(metronome.beatsPerBar)
  const [running, setRunning] = useState(false)
  const [beat, setBeat] = useState<number | null>(null)

  useEffect(() => {
    metronome.onBeat = setBeat
    return () => metronome.stop()
  }, [metronome])

  const changeBpm = (next: number) => {
    metronome.bpm = clampBpm(next)
    setBpm(metronome.bpm)
  }

  const toggle = async () => {
    if (running) {
      metronome.stop()
      setBeat(null)
    } else {
      await metronome.start()
    }
    setRunning(metronome.running)
  }

  const tap = () => {
    taps.current = [...taps.current.slice(-7), performance.now()]
    const tapped = tempoFromTaps(taps.current)
    if (tapped) changeBpm(tapped)
  }

  return (
    <Card
      title="Metronome"
      actions={
        <Button variant={running ? 'default' : 'primary'} onClick={toggle}>
          {running ? 'Stop' : 'Start'}
        </Button>
      }
    >
      <Stack>
        <Row spread>
          <div className="learn-metronome__bpm">
            {bpm} <span className="muted small">bpm</span>
          </div>
          <div className="learn-metronome__beats">
            {Array.from({ length: beatsPerBar }, (_, index) => (
              <span
                key={index}
                className={`learn-metronome__beat ${beat === index ? 'learn-metronome__beat--on' : ''} ${index === 0 ? 'learn-metronome__beat--first' : ''}`}
              />
            ))}
          </div>
        </Row>

        <Slider label="Tempo" value={bpm} min={MIN_BPM} max={MAX_BPM} step={1} onChange={changeBpm} />

        <Row>
          <Button size="small" onClick={() => changeBpm(bpm - 5)}>
            −5
          </Button>
          <Button size="small" onClick={() => changeBpm(bpm + 5)}>
            +5
          </Button>
          <Button size="small" onClick={tap}>
            Tap tempo
          </Button>
          <Select
            value={String(beatsPerBar) as (typeof BEATS_PER_BAR)[number]['value']}
            options={BEATS_PER_BAR}
            onChange={(value) => {
              metronome.beatsPerBar = Number(value)
              setBeatsPerBar(metronome.beatsPerBar)
            }}
          />
        </Row>
        <p className="muted small">
          Find the tempo where you can play it perfectly, stay there until it is easy, then go up 5 bpm. Slow and
          correct is how fast and correct gets built.
        </p>
      </Stack>
    </Card>
  )
}
