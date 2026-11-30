import { useEffect, useState } from 'react'
import { playClick, wait } from '@/shared/audio/tone'
import { formatClock } from '@/shared/format'
import { Button, Row } from '@/shared/ui'

/** A start/pause countdown for one drill. Chimes and reports when the time is up. */
export function DrillTimer(props: { minutes: number; onDone?: () => void }) {
  const total = props.minutes * 60
  const [left, setLeft] = useState(total)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setLeft((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (!running || left > 0) return
    setRunning(false)
    setLeft(total)
    props.onDone?.()
    void playClick(true)
      .then(() => wait(0.18))
      .then(() => playClick(true))
    // `props.onDone` and `total` are read at the moment the countdown ends, not tracked.
  }, [left, running])

  return (
    <Row>
      <span className="coach-clock">{formatClock(left)}</span>
      <Button size="small" variant={running ? 'default' : 'primary'} onClick={() => setRunning(!running)}>
        {running ? 'Pause' : left === total ? 'Start timer' : 'Resume'}
      </Button>
    </Row>
  )
}
