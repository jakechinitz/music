import { LISTEN_FRAME, type InputSetup, LiveEngine } from '@/audio/liveEngine'
import { encodeWav } from '@/audio/wav'
import { ChromaExtractor } from '@/shared/dsp/chroma'
import { rms, SILENCE_RMS } from '@/shared/dsp/level'
import { parseKey } from '@/shared/music/keys'
import { saveFile } from '@/shared/storage/files'
import { resolveScene, sceneLayersAt } from '@/song/scenes'
import { addTake, type BeatMap } from '@/song/takes'
import { chordsByBeat, locate, sectionStartBeats, songBeats } from '@/song/timeline'
import type { Song, SongLocation } from '@/song/types'
import { ScoreFollower } from '@/follow/follower'

/**
 * What the performer is hearing:
 *   - audition:   the sound of one chosen spot in the song, for trying settings.
 *   - performing: the follower tracks the playing and the sound changes with the song.
 */
export type LiveMode = 'audition' | 'performing'

/** Where to audition: a section (and optionally a bar in it), or null for the base sound. */
export interface AuditionSpot {
  sectionIndex: number
  bar: number
}

export interface LiveSnapshot {
  mode: LiveMode
  /** False until the first note of a performance has been heard. */
  started: boolean
  beat: number
  location: SongLocation | null
  tempoScale: number
  confidence: number
  /** 0..1 */
  inputLevel: number
  outputLevel: number
  recording: boolean
}

const TICK_MS = 80
/** Effects change slightly ahead of the estimate to cover analysis and ramp delay. */
const LOOKAHEAD_SECONDS = 0.15
const SCENE_RAMP_SECONDS = 0.12
/** Estimates may wobble backwards a little; only a real jump back is believed. */
const BACKWARD_TOLERANCE_BEATS = 2
const BEAT_MAP_INTERVAL_SECONDS = 0.5

/**
 * One live session: owns the audio engine, listens to the input, follows the
 * song and keeps the effect rack on the right scene. The UI reads `snapshot`
 * and calls the methods; all timing and audio decisions live here.
 */
export class LiveSession {
  private song: Song
  private follower: ScoreFollower
  private readonly chroma: ChromaExtractor
  private readonly inputFrame = new Float32Array(LISTEN_FRAME)
  private readonly outputFrame = new Float32Array(1024)
  private readonly listeners = new Set<() => void>()
  private readonly timer: number

  private auditionSpot: AuditionSpot | null = null
  private lastTickTime: number
  private appliedScene = ''
  private recordingStartedAt = 0
  private beatMap: BeatMap = []
  private state: LiveSnapshot = {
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

  private constructor(
    private readonly engine: LiveEngine,
    song: Song,
  ) {
    this.song = song
    this.follower = new ScoreFollower(chordsByBeat(song), song.bpm)
    this.chroma = new ChromaExtractor(engine.context.sampleRate, LISTEN_FRAME)
    this.lastTickTime = engine.context.currentTime
    this.timer = window.setInterval(() => this.tick(), TICK_MS)
    this.applyScene()
  }

  static async start(setup: InputSetup, song: Song): Promise<LiveSession> {
    return new LiveSession(await LiveEngine.start(setup), song)
  }

  // ── What the UI reads ──────────────────────────────────────────────────

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  readonly snapshot = () => this.state

  get layout() {
    return this.engine.layout
  }

  // ── What the UI can do ─────────────────────────────────────────────────

  /** Call whenever the song is edited so the sound follows the edit immediately. */
  updateSong(song: Song) {
    const structureChanged =
      song.bpm !== this.song.bpm || chordsByBeat(song).join() !== chordsByBeat(this.song).join()
    this.song = song
    if (structureChanged) {
      const beat = Math.min(this.state.beat, Math.max(0, songBeats(song) - 1))
      this.follower = new ScoreFollower(chordsByBeat(song), song.bpm)
      this.follower.jumpTo(beat)
    }
    this.applyScene()
  }

  audition(spot: AuditionSpot | null) {
    this.auditionSpot = spot
    this.update({ mode: 'audition', started: false })
    this.applyScene()
  }

  /** Arms the follower at the top of the song; it starts moving on the first note. */
  perform() {
    this.follower.jumpTo(0)
    this.update({ mode: 'performing', started: false, beat: 0, location: locate(this.song, 0), tempoScale: 1, confidence: 1 })
    this.applyScene()
  }

  /** Manual correction: tell the follower which section is being played. */
  jumpToSection(sectionIndex: number) {
    const start = sectionStartBeats(this.song)[sectionIndex]
    if (start === undefined) return
    this.follower.jumpTo(start)
    this.update({ beat: start, location: locate(this.song, start), started: true })
    this.applyScene()
  }

  setMonitorVolume(volume: number) {
    this.engine.setMonitorVolume(volume)
  }

  startRecording() {
    this.engine.startRecording()
    this.recordingStartedAt = this.engine.context.currentTime
    this.beatMap = [[0, this.state.beat]]
    this.update({ recording: true })
  }

  /** Saves the dry recording as a take and returns its id, or null if nothing was captured. */
  async stopRecording(): Promise<string | null> {
    const recording = this.engine.stopRecording()
    this.update({ recording: false })
    if (!recording) return null

    const durationSeconds = recording.channels[0].length / recording.sampleRate
    const name = `${this.song.title} — ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
    const file = await saveFile(encodeWav(recording.channels, recording.sampleRate), { name: `${name}.wav`, kind: 'take' })
    const id = crypto.randomUUID()
    addTake({
      id,
      name,
      createdAt: new Date().toISOString(),
      fileId: file.id,
      durationSeconds,
      layout: this.engine.layout,
      song: structuredClone(this.song),
      beatMap: [...this.beatMap, [durationSeconds, this.state.beat]],
    })
    return id
  }

  stop() {
    window.clearInterval(this.timer)
    this.engine.stop()
  }

  // ── The loop ───────────────────────────────────────────────────────────

  private tick() {
    const now = this.engine.context.currentTime
    const elapsed = now - this.lastTickTime
    this.lastTickTime = now

    this.engine.readInput(this.inputFrame)
    this.engine.readOutput(this.outputFrame)
    // Loudness of the most recent moment, not of the whole (long) analysis frame.
    const recent = 2048
    const inputLevel = rms(this.inputFrame, LISTEN_FRAME - recent, recent)
    const sounding = inputLevel > SILENCE_RMS

    let { started } = this.state
    if (this.state.mode === 'performing') {
      started ||= sounding
      if (started) this.follow(elapsed, sounding)
    }

    this.update({ started, inputLevel: meterLevel(inputLevel), outputLevel: meterLevel(rms(this.outputFrame)) })
    this.applyScene()
    this.logBeat(now)
  }

  private follow(elapsed: number, sounding: boolean) {
    const heard = sounding ? this.chroma.extract(this.inputFrame) : null
    const estimate = this.follower.advance(elapsed, heard)

    const wobbledBack = estimate.beat < this.state.beat && this.state.beat - estimate.beat < BACKWARD_TOLERANCE_BEATS
    const beat = wobbledBack ? this.state.beat : estimate.beat
    this.update({
      beat,
      location: locate(this.song, beat),
      tempoScale: estimate.tempoScale,
      confidence: estimate.confidence,
    })
  }

  /** Works out which scene should be sounding and sends it to the rack if it changed. */
  private applyScene() {
    const settings = resolveScene(...sceneLayersAt(this.song, this.sceneLocation()))
    const music = { bpm: this.song.bpm * (this.state.mode === 'performing' ? this.state.tempoScale || 1 : 1), key: parseKey(this.song.key) }
    const signature = JSON.stringify([settings, Math.round(music.bpm), music.key])
    if (signature === this.appliedScene) return
    this.appliedScene = signature
    this.engine.rack.apply(settings, music, SCENE_RAMP_SECONDS)
  }

  private sceneLocation(): SongLocation | null {
    if (this.state.mode === 'audition') {
      const spot = this.auditionSpot
      return spot && { sectionIndex: spot.sectionIndex, bar: spot.bar, beat: 0, chord: '' }
    }
    if (!this.state.started) return locate(this.song, 0)
    const lookaheadBeats = LOOKAHEAD_SECONDS * (this.song.bpm / 60) * this.state.tempoScale
    return locate(this.song, this.state.beat + lookaheadBeats)
  }

  private logBeat(now: number) {
    if (!this.state.recording) return
    const seconds = now - this.recordingStartedAt
    if (seconds - (this.beatMap.at(-1)?.[0] ?? 0) >= BEAT_MAP_INTERVAL_SECONDS) this.beatMap.push([seconds, this.state.beat])
  }

  private update(change: Partial<LiveSnapshot>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }
}

/** Maps RMS to a 0..1 meter position on a dB scale (-60 dB → 0, 0 dB → 1). */
function meterLevel(amplitude: number): number {
  return Math.min(1, Math.max(0, 1 + (20 * Math.log10(Math.max(amplitude, 1e-6))) / 60))
}
