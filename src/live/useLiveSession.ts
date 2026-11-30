import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { InputSetup } from '@/audio/liveEngine'
import { describeMicrophoneError } from '@/shared/audio/microphone'
import type { Song } from '@/song/types'
import { LiveSession, type LiveSnapshot } from './session'

/** Owns the live session for as long as the Live page is open. */
export function useLiveSession(song: Song | null) {
  const [session, setSession] = useState<LiveSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  const turnOn = useCallback(
    async (setup: InputSetup) => {
      if (!song) return
      setError(null)
      try {
        setSession(await LiveSession.start(setup, song))
      } catch (failure) {
        setError(describeMicrophoneError(failure))
      }
    },
    [song],
  )

  const turnOff = useCallback(() => setSession(null), [])

  // Keep the sound in step with every edit to the song.
  useEffect(() => {
    if (session && song) session.updateSong(song)
  }, [session, song])

  // Release the microphone when the session is replaced or the page is left.
  useEffect(() => () => session?.stop(), [session])

  return { session, error, turnOn, turnOff }
}

const IDLE: LiveSnapshot = {
  mode: 'audition',
  started: false,
  beat: 0,
  location: null,
  tempoScale: 1,
  confidence: 1,
  inputLevel: 0,
  outputLevel: 0,
  recording: false,
}

const neverChanges = () => () => {}

/**
 * Reads one value from the live session, re-rendering only when that value
 * changes. The session updates many times a second, so components should
 * select just what they show.
 */
export function useLive<T extends string | number | boolean | null>(
  session: LiveSession | null,
  select: (snapshot: LiveSnapshot) => T,
): T {
  const read = () => select(session ? session.snapshot() : IDLE)
  return useSyncExternalStore(session ? session.subscribe : neverChanges, read, read)
}
