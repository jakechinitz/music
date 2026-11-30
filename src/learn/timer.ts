import { useEffect, useState } from 'react'

/**
 * A pausable countdown stored as plain data, so it can be saved and survive a
 * reload: while running it remembers when it ends, while paused how much is left.
 */
export interface Timer {
  remainingMs: number
  /** Clock time (ms since epoch) at which a running timer reaches zero; null when paused. */
  endsAt: number | null
}

export function newTimer(minutes: number): Timer {
  return { remainingMs: minutes * 60_000, endsAt: null }
}

export function startTimer(timer: Timer, now: number): Timer {
  return timer.endsAt === null ? { ...timer, endsAt: now + timer.remainingMs } : timer
}

export function pauseTimer(timer: Timer, now: number): Timer {
  return { remainingMs: timeLeft(timer, now), endsAt: null }
}

export function timeLeft(timer: Timer, now: number): number {
  return timer.endsAt === null ? timer.remainingMs : Math.max(0, timer.endsAt - now)
}

export function isRunning(timer: Timer): boolean {
  return timer.endsAt !== null
}

/** Milliseconds left, re-rendering a few times a second while the timer runs. */
export function useTimeLeft(timer: Timer): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    setNow(Date.now())
    if (timer.endsAt === null) return
    const interval = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(interval)
  }, [timer])

  return timeLeft(timer, now)
}
