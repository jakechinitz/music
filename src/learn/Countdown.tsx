import { useEffect, useRef, useState } from 'react'
import { playClick, wait } from '@/shared/audio/tone'
import { formatClock } from '@/shared/format'
import { Button, Row } from '@/shared/ui'
import { isRunning, newTimer, pauseTimer, startTimer, useTimeLeft, type Timer } from './timer'

/** Two quick high ticks: the signal that a timed block has ended. */
export async function chime() {
  await playClick(true)
  await wait(0.18)
  await playClick(true)
}

/**
 * Fires `onDone` once when a running timer reaches zero. Returns the time left
 * so the caller can display it.
 */
export function useCountdown(timer: Timer, onDone: () => void): number {
  const left = useTimeLeft(timer)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const expired = isRunning(timer) && left === 0
  useEffect(() => {
    if (expired) onDoneRef.current()
  }, [expired])

  return left
}

/** A self-contained start / pause / reset countdown for one drill. */
export function DrillCountdown(props: { minutes: number; onDone: () => void }) {
  const [timer, setTimer] = useState(() => newTimer(props.minutes))
  const [finished, setFinished] = useState(false)

  const left = useCountdown(timer, () => {
    setTimer(newTimer(props.minutes))
    setFinished(true)
    void chime()
    props.onDone()
  })

  const running = isRunning(timer)
  const untouched = !running && left === props.minutes * 60_000

  return (
    <Row>
      <span className="learn-clock learn-clock--small">{formatClock(Math.ceil(left / 1000))}</span>
      <Button
        size="small"
        variant={running ? 'default' : 'primary'}
        onClick={() => {
          setFinished(false)
          setTimer(running ? pauseTimer(timer, Date.now()) : startTimer(timer, Date.now()))
        }}
      >
        {running ? 'Pause' : untouched ? 'Start' : 'Resume'}
      </Button>
      {!untouched && (
        <Button size="small" variant="ghost" onClick={() => setTimer(newTimer(props.minutes))}>
          Reset
        </Button>
      )}
      {finished && <span className="learn-done-mark">✓ logged</span>}
    </Row>
  )
}
