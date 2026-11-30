import { createStore } from '@/shared/storage/documents'
import { applyEdits, type SongEdit } from './edits'
import type { Song } from './types'

/** All saved songs and which one is open. */
export const songStore = createStore<{ songs: Song[]; currentId: string | null }>('songs', {
  songs: [],
  currentId: null,
})

/** Earlier versions of each song for undo. Kept in memory only. */
const history = new Map<string, Song[]>()
const HISTORY_LIMIT = 50

export function currentSong(): Song | null {
  const { songs, currentId } = songStore.get()
  return songs.find((song) => song.id === currentId) ?? null
}

export function useCurrentSong(): Song | null {
  const { songs, currentId } = songStore.use()
  return songs.find((song) => song.id === currentId) ?? null
}

export function addSong(song: Song) {
  songStore.update(({ songs }) => ({ songs: [song, ...songs.filter((s) => s.id !== song.id)], currentId: song.id }))
}

export function openSong(id: string) {
  songStore.update((state) => ({ ...state, currentId: id }))
}

export function deleteSong(id: string) {
  history.delete(id)
  songStore.update(({ songs, currentId }) => ({
    songs: songs.filter((song) => song.id !== id),
    currentId: currentId === id ? null : currentId,
  }))
}

/** Replaces a song, remembering the previous version for undo. */
export function saveSong(next: Song) {
  const previous = songStore.get().songs.find((song) => song.id === next.id)
  if (previous) {
    const versions = history.get(next.id) ?? []
    history.set(next.id, [...versions.slice(-HISTORY_LIMIT + 1), previous])
  }
  songStore.update((state) => ({
    ...state,
    songs: state.songs.map((song) => (song.id === next.id ? next : song)),
  }))
}

/** Applies edits to a saved song. Returns the problems found, if any. */
export function editSong(songId: string, edits: SongEdit[]): string[] {
  const song = songStore.get().songs.find((candidate) => candidate.id === songId)
  if (!song) return ['That song no longer exists.']
  const result = applyEdits(song, edits)
  saveSong(result.song)
  return result.problems
}

export function canUndo(songId: string): boolean {
  return (history.get(songId)?.length ?? 0) > 0
}

export function undo(songId: string) {
  const previous = history.get(songId)?.pop()
  if (!previous) return
  songStore.update((state) => ({
    ...state,
    songs: state.songs.map((song) => (song.id === songId ? previous : song)),
  }))
}
