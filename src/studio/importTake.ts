import { saveFile } from '@/shared/storage/files'
import { emptySong } from '@/song/create'
import { addTake, steadyBeatMap, type Take } from '@/song/takes'
import type { Song } from '@/song/types'

/**
 * Brings any audio file into the Studio as a take. If it is a recording of
 * one of your songs, pass the song and the take is laid over its sections at
 * the song's tempo; otherwise it becomes a single free-form section.
 */
export async function importTake(file: File, song: Song | null): Promise<Take> {
  const durationSeconds = await audioDuration(file)
  const saved = await saveFile(file, { name: file.name, kind: 'take' })
  const name = file.name.replace(/\.[^.]+$/, '')

  const takeSong = song ? structuredClone(song) : freeFormSong(name, durationSeconds)
  const take: Take = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    fileId: saved.id,
    durationSeconds,
    layout: 'shared',
    song: takeSong,
    beatMap: steadyBeatMap(durationSeconds, takeSong.bpm),
  }
  addTake(take)
  return take
}

async function audioDuration(file: Blob): Promise<number> {
  const decoder = new OfflineAudioContext(1, 1, 44100)
  return (await decoder.decodeAudioData(await file.arrayBuffer())).duration
}

/** One section spanning the whole file, cut into bars so parts of it can still be selected. */
function freeFormSong(title: string, durationSeconds: number): Song {
  const song = emptySong()
  const bars = Math.max(1, Math.ceil((durationSeconds * song.bpm) / 60 / song.beatsPerBar))
  return {
    ...song,
    title,
    sections: [{ id: 'take', name: 'Whole take', bars: Array.from({ length: bars }, () => ['N.C.']), scene: {}, cues: [] }],
  }
}
