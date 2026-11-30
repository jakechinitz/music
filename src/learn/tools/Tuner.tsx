import { useEffect, useRef, useState } from 'react'
import { closeStream, describeMicrophoneError, openMicrophone } from '@/shared/audio/microphone'
import { trackPitch } from '@/shared/audio/pitchTracker'
import { Button, Card, Notice, Stack } from '@/shared/ui'
import { GUITAR_STRINGS, IN_TUNE_CENTS, median, readTuning, tuningAdvice, type TuningReading } from './tuning'

/** Readings are jumpy note to note; the median of the last few is steady enough to tune by. */
const SMOOTHING_READINGS = 7
/** A plucked string is clearly periodic; anything fuzzier is noise or a chord. */
const MIN_CLARITY = 0.85
const NEEDLE_RANGE_CENTS = 50

const ADVICE_TEXT = {
  'in-tune': 'In tune',
  tighten: 'Too low — tighten the string',
  loosen: 'Too high — loosen the string',
}

export function Tuner() {
  const [listening, setListening] = useState(false)
  const [reading, setReading] = useState<TuningReading | null>(null)
  const [error, setError] = useState<string | null>(null)
  const stopListening = useRef<() => void>(() => {})

  useEffect(() => () => stopListening.current(), [])

  async function start() {
    setError(null)
    try {
      const stream = await openMicrophone()
      const recent: number[] = []
      const stopTracking = await trackPitch(
        stream,
        (pitch) => {
          if (!pitch || pitch.clarity < MIN_CLARITY) return
          recent.push(pitch.hz)
          if (recent.length > SMOOTHING_READINGS) recent.shift()
          setReading(readTuning(median(recent)))
        },
        { minHz: 60, maxHz: 500 },
      )
      stopListening.current = () => {
        stopTracking()
        closeStream(stream)
      }
      setListening(true)
    } catch (cause) {
      setError(describeMicrophoneError(cause))
    }
  }

  function stop() {
    stopListening.current()
    stopListening.current = () => {}
    setListening(false)
    setReading(null)
  }

  const advice = reading && tuningAdvice(reading.cents)
  const needle = reading ? Math.max(-1, Math.min(1, reading.cents / NEEDLE_RANGE_CENTS)) : 0

  return (
    <Card
      title="Guitar tuner"
      actions={
        <Button variant={listening ? 'default' : 'primary'} onClick={listening ? stop : start}>
          {listening ? 'Stop' : 'Start tuner'}
        </Button>
      }
    >
      <Stack>
        {error && <Notice tone="bad">{error}</Notice>}

        <div className="learn-tuner__strings">
          {GUITAR_STRINGS.map((string) => (
            <div
              key={string.number}
              className={`learn-tuner__string ${reading?.string === string ? `learn-tuner__string--active learn-tuner__string--${advice}` : ''}`}
            >
              <strong>{string.note.slice(0, -1)}</strong>
              <span className="muted small">{string.number}</span>
            </div>
          ))}
        </div>

        <div className={`learn-tuner__dial ${advice ? `learn-tuner__dial--${advice}` : ''}`}>
          <div className="learn-tuner__zone" style={{ width: `${(IN_TUNE_CENTS / NEEDLE_RANGE_CENTS) * 100}%` }} />
          {reading && <div className="learn-tuner__needle" style={{ left: `${50 + needle * 50}%` }} />}
        </div>

        <p className="learn-tuner__readout">
          {reading && advice ? (
            <>
              <strong>{ADVICE_TEXT[advice]}</strong>{' '}
              <span className="muted mono">
                {reading.string.note} {reading.cents > 0 ? '+' : ''}
                {Math.round(reading.cents)} cents
              </span>
            </>
          ) : (
            <span className="muted">{listening ? 'Pluck one string and let it ring.' : 'Standard tuning: E A D G B E.'}</span>
          )}
        </p>
        <p className="muted small">
          Tune one string at a time, from the thickest (6) to the thinnest (1). Always finish by tightening up to the
          note — it holds its pitch better.
        </p>
      </Stack>
    </Card>
  )
}
