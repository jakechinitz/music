import { EffectRack, type RackSettings } from '@/audio/rack'
import { audioBufferToWav } from '@/audio/wav'
import { loadWorklets } from '@/audio/worklets'
import { parseKey } from '@/shared/music/keys'
import { sceneAt } from '@/song/scenes'
import { timeAtBeat, type Take } from '@/song/takes'
import { locate, songBeats } from '@/song/timeline'
import { connectTake } from './player'

/** Extra time after the last note so reverb and delay tails are not cut off. */
const TAIL_SECONDS = 4
const RENDER_QUANTUM = 128

/**
 * Renders a take with all its effects to a WAV file, faster than real time.
 * It uses the same rack and the same scenes as live playback, so the export
 * sounds like what was heard in the Studio.
 */
export async function renderTake(take: Take, dry: AudioBuffer): Promise<Blob> {
  const { sampleRate } = dry
  const context = new OfflineAudioContext(2, Math.ceil((dry.duration + TAIL_SECONDS) * sampleRate), sampleRate)
  await loadWorklets(context)

  const rack = new EffectRack(context, take.layout)
  rack.output.connect(context.destination)
  const source = new AudioBufferSourceNode(context, { buffer: dry })
  connectTake(source, rack, dry.numberOfChannels, take.layout)
  source.start()

  const music = { bpm: take.song.bpm, key: parseKey(take.song.key) }
  const changes = sceneChanges(take)
  rack.apply(changes[0].settings, music, 0, 0)

  // Pausing the render at each change lets every kind of setting switch at exactly that moment.
  const usedFrames = new Set<number>([0])
  for (const change of changes.slice(1)) {
    const frame = Math.ceil((change.seconds * sampleRate) / RENDER_QUANTUM) * RENDER_QUANTUM
    if (usedFrames.has(frame) || frame >= context.length) continue
    usedFrames.add(frame)
    void context.suspend(frame / sampleRate).then(() => {
      rack.apply(change.settings, music)
      void context.resume()
    })
  }

  return audioBufferToWav(await context.startRendering())
}

/** The moments of the take at which the sound changes, starting with time zero. */
function sceneChanges(take: Take): { seconds: number; settings: RackSettings }[] {
  const { song, beatMap } = take
  const changes: { seconds: number; settings: RackSettings }[] = []
  let previous = ''
  // Scenes only ever change on bar lines.
  for (let beat = 0; beat < Math.max(1, songBeats(song)); beat += song.beatsPerBar) {
    const settings = sceneAt(song, locate(song, beat))
    const signature = JSON.stringify(settings)
    if (signature === previous) continue
    previous = signature
    changes.push({ seconds: beat === 0 ? 0 : timeAtBeat(beatMap, beat), settings })
  }
  return changes
}
