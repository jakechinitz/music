import { EffectRack } from '@/audio/rack'
import { loadWorklets } from '@/audio/worklets'
import { getAudioContext } from '@/shared/audio/context'
import { parseKey } from '@/shared/music/keys'
import { loadFile } from '@/shared/storage/files'
import { sceneAt } from '@/song/scenes'
import { beatAtTime, type Take } from '@/song/takes'
import { locate } from '@/song/timeline'

export interface PlayerSnapshot {
  playing: boolean
  seconds: number
}

const TICK_MS = 50

/**
 * Plays a take's dry recording through the effect rack, switching scenes at
 * the same moments of the song as when it was performed. Editing the take's
 * song while it plays is heard immediately.
 */
export class TakePlayer {
  private source: AudioBufferSourceNode | null = null
  /** Position in the take when playback last started, and the audio-clock time it started at. */
  private offset = 0
  private startedAt = 0
  private appliedScene = ''
  private readonly timer: number
  private readonly listeners = new Set<() => void>()
  private state: PlayerSnapshot = { playing: false, seconds: 0 }

  private constructor(
    private readonly context: AudioContext,
    private readonly rack: EffectRack,
    readonly buffer: AudioBuffer,
    private take: Take,
  ) {
    this.timer = window.setInterval(() => this.tick(), TICK_MS)
    this.applyScene()
  }

  static async load(take: Take): Promise<TakePlayer> {
    const file = await loadFile(take.fileId)
    if (!file) throw new Error('The recording for this take is missing from this device.')
    const context = await getAudioContext()
    await loadWorklets(context)
    const buffer = await context.decodeAudioData(await file.arrayBuffer())
    const rack = new EffectRack(context, take.layout)
    rack.output.connect(context.destination)
    return new TakePlayer(context, rack, buffer, take)
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  readonly snapshot = () => this.state

  /** Call when the take's song has been edited. */
  updateTake(take: Take) {
    this.take = take
    this.applyScene()
  }

  play() {
    if (this.state.playing) return
    if (this.offset >= this.buffer.duration - 0.05) this.offset = 0

    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffer })
    connectTake(source, this.rack, this.buffer.numberOfChannels, this.take.layout)
    source.onended = () => {
      if (this.source === source) this.pause()
    }
    source.start(0, this.offset)
    this.source = source
    this.startedAt = this.context.currentTime
    this.update({ playing: true })
  }

  pause() {
    if (!this.source) return
    this.offset = this.position()
    this.source.onended = null
    this.source.stop()
    this.source.disconnect()
    this.source = null
    this.update({ playing: false, seconds: this.offset })
  }

  seek(seconds: number) {
    const wasPlaying = this.state.playing
    this.pause()
    this.offset = Math.min(Math.max(0, seconds), this.buffer.duration)
    this.update({ seconds: this.offset })
    this.applyScene()
    if (wasPlaying) this.play()
  }

  dispose() {
    window.clearInterval(this.timer)
    this.pause()
    this.rack.output.disconnect()
  }

  private position(): number {
    if (!this.source) return this.offset
    return Math.min(this.buffer.duration, this.offset + this.context.currentTime - this.startedAt)
  }

  private tick() {
    if (!this.state.playing) return
    this.update({ seconds: this.position() })
    this.applyScene()
  }

  private applyScene() {
    const { song, beatMap } = this.take
    const settings = sceneAt(song, locate(song, beatAtTime(beatMap, this.position())))
    const signature = JSON.stringify([settings, song.bpm, song.key])
    if (signature === this.appliedScene) return
    this.appliedScene = signature
    this.rack.apply(settings, { bpm: song.bpm, key: parseKey(song.key) })
  }

  private update(change: Partial<PlayerSnapshot>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }
}

/**
 * Routes a take's audio into a rack. Two-channel takes recorded with separate
 * inputs carry the voice on channel 1 and the instrument on channel 2;
 * everything else is treated as one signal.
 */
export function connectTake(source: AudioNode, rack: EffectRack, channels: number, layout: Take['layout']) {
  const context = source.context
  if (layout === 'separate' && channels >= 2) {
    const splitter = new ChannelSplitterNode(context, { numberOfOutputs: 2 })
    source.connect(splitter)
    splitter.connect(rack.inputs.voice, 0)
    splitter.connect(rack.inputs.instrument, 1)
  } else {
    const mono = new GainNode(context, { channelCount: 1, channelCountMode: 'explicit' })
    source.connect(mono).connect(rack.inputs.voice)
  }
}
