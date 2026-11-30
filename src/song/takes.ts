import { createStore } from '@/shared/storage/documents'
import { deleteFile } from '@/shared/storage/files'
import type { RackLayout } from '@/audio/rack'
import type { Song } from './types'

/**
 * A take is one recorded performance: the dry audio exactly as it was played,
 * where in the song the player was at each moment, and its own copy of the
 * song so the take can be mixed without changing the live version.
 */
export interface Take {
  id: string
  name: string
  createdAt: string
  /** The dry recording in the file store. One channel, or [voice, instrument]. */
  fileId: string
  durationSeconds: number
  layout: RackLayout
  song: Song
  beatMap: BeatMap
}

/** Points of [seconds into the take, beat of the song], in time order. */
export type BeatMap = [seconds: number, beat: number][]

export const takeStore = createStore<{ takes: Take[] }>('takes', { takes: [] })

export function addTake(take: Take) {
  takeStore.update(({ takes }) => ({ takes: [take, ...takes] }))
}

export function updateTake(id: string, change: (take: Take) => Take) {
  takeStore.update(({ takes }) => ({ takes: takes.map((take) => (take.id === id ? change(take) : take)) }))
}

export async function deleteTake(id: string) {
  const take = takeStore.get().takes.find((candidate) => candidate.id === id)
  if (take) await deleteFile(take.fileId)
  takeStore.update(({ takes }) => ({ takes: takes.filter((candidate) => candidate.id !== id) }))
}

/** The beat of the song at a moment of the take, interpolating between known points. */
export function beatAtTime(beatMap: BeatMap, seconds: number): number {
  if (beatMap.length === 0) return 0
  if (seconds <= beatMap[0][0]) return beatMap[0][1]
  for (let i = 1; i < beatMap.length; i++) {
    const [time, beat] = beatMap[i]
    if (seconds <= time) {
      const [previousTime, previousBeat] = beatMap[i - 1]
      const fraction = (seconds - previousTime) / Math.max(1e-6, time - previousTime)
      return previousBeat + (beat - previousBeat) * fraction
    }
  }
  return beatMap.at(-1)![1]
}

/** The moment of the take at which the song reaches a beat (first time it does). */
export function timeAtBeat(beatMap: BeatMap, beat: number): number {
  if (beatMap.length === 0) return 0
  for (let i = 1; i < beatMap.length; i++) {
    const [time, mapBeat] = beatMap[i]
    const [previousTime, previousBeat] = beatMap[i - 1]
    if (beat <= mapBeat && mapBeat > previousBeat) {
      const fraction = Math.max(0, (beat - previousBeat) / (mapBeat - previousBeat))
      return previousTime + (time - previousTime) * fraction
    }
  }
  return beatMap.at(-1)![0]
}

/** A beat map for audio played at a steady tempo from its first sample. */
export function steadyBeatMap(durationSeconds: number, bpm: number): BeatMap {
  return [
    [0, 0],
    [durationSeconds, (durationSeconds * bpm) / 60],
  ]
}
