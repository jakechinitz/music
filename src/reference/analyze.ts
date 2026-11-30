import { ScoreFollower } from '@/follow/follower'
import { ChromaExtractor, chromaSimilarity } from '@/shared/dsp/chroma'
import { Spectrum } from '@/shared/dsp/fft'
import { rms, SILENCE_RMS, toDb } from '@/shared/dsp/level'
import { chordChroma, parseChord } from '@/shared/music/chords'
import { chordsByBeat, sectionStartBeats, songBeats } from '@/song/timeline'
import type { SectionProfile, Song } from '@/song/types'

/**
 * Learns what the studio recording of a song sounds like, section by section.
 *
 * The recording is followed through the chord chart with the same follower
 * that tracks a live performance, which tells us when each section starts and
 * ends on the record. Each section is then measured: how loud, how bright and
 * how wide it is compared with the song as a whole. Those measurements guide
 * the first pass of effects.
 */
export interface RecordingAudio {
  left: Float32Array
  /** Same as `left` for a mono recording. */
  right: Float32Array
  sampleRate: number
}

export interface ReferenceAnalysis {
  sections: Record<string, SectionProfile>
  /** 0..1 — how well the recording matched the chart. Below ~0.5 the section timings are doubtful. */
  matchQuality: number
}

const FRAME = 8192
const HOP = 4096
const CENTROID_FRAME = 2048

interface FrameMeasure {
  seconds: number
  /** Song beat the follower placed this frame on. */
  beat: number
  level: number
  sideLevel: number
  centroidHz: number
  chromaMatch: number | null
}

export async function analyzeRecording(
  audio: RecordingAudio,
  song: Song,
  onProgress: (fraction: number) => void = () => {},
): Promise<ReferenceAnalysis> {
  const frames = await measureFrames(audio, song, onProgress)
  const sounding = frames.filter((frame) => frame.level > SILENCE_RMS)
  const songLevel = meanSquareRoot(sounding.map((frame) => frame.level))
  const songCentroid = mean(sounding.map((frame) => frame.centroidHz))

  const starts = sectionStartBeats(song)
  const ends = [...starts.slice(1), songBeats(song)]
  const sections: Record<string, SectionProfile> = {}

  song.sections.forEach((section, index) => {
    const inSection = sounding.filter((frame) => frame.beat >= starts[index] && frame.beat < ends[index])
    if (inSection.length === 0) return
    const level = meanSquareRoot(inSection.map((frame) => frame.level))
    sections[section.id] = {
      startSeconds: inSection[0].seconds,
      endSeconds: inSection.at(-1)!.seconds + HOP / audio.sampleRate,
      loudnessDb: round(toDb(level) - toDb(songLevel), 1),
      brightness: round(mean(inSection.map((frame) => frame.centroidHz)) / songCentroid, 2),
      width: round(meanSquareRoot(inSection.map((frame) => frame.sideLevel)) / level, 2),
    }
  })

  const matches = frames.flatMap((frame) => (frame.chromaMatch === null ? [] : [frame.chromaMatch]))
  return { sections, matchQuality: round(mean(matches), 2) }
}

/** Decodes an uploaded audio file and analyses it. */
export async function analyzeRecordingFile(
  file: Blob,
  song: Song,
  onProgress?: (fraction: number) => void,
): Promise<ReferenceAnalysis> {
  // An offline context decodes without needing a user gesture or touching the speakers.
  const decoder = new OfflineAudioContext(2, 1, 44100)
  const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
  const left = buffer.getChannelData(0)
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left
  return analyzeRecording({ left, right, sampleRate: buffer.sampleRate }, song, onProgress)
}

async function measureFrames(audio: RecordingAudio, song: Song, onProgress: (fraction: number) => void) {
  const { left, right, sampleRate } = audio
  const chords = chordsByBeat(song)
  const expected = chords.map((symbol) => chordChroma(parseChord(symbol)))
  const follower = new ScoreFollower(chords, song.bpm)
  const chroma = new ChromaExtractor(sampleRate, FRAME)
  const spectrum = new Spectrum(CENTROID_FRAME)

  const mid = new Float32Array(FRAME)
  const side = new Float32Array(FRAME)
  const frames: FrameMeasure[] = []
  let started = false

  for (let start = 0; start + FRAME <= left.length; start += HOP) {
    for (let i = 0; i < FRAME; i++) {
      mid[i] = (left[start + i] + right[start + i]) / 2
      side[i] = (left[start + i] - right[start + i]) / 2
    }
    const level = rms(mid)
    const sounding = level > SILENCE_RMS
    const heard = sounding ? chroma.extract(mid) : null

    // Like a live performance, the song starts on the first sound.
    started ||= sounding
    const beat = started ? follower.advance(HOP / sampleRate, heard).beat : 0
    const expectedHere = expected[Math.min(expected.length - 1, Math.floor(beat))]

    frames.push({
      seconds: start / sampleRate,
      beat,
      level,
      sideLevel: rms(side),
      centroidHz: centroid(spectrum.analyze(mid, (FRAME - CENTROID_FRAME) / 2), sampleRate),
      chromaMatch: heard && expectedHere ? chromaSimilarity(heard, expectedHere) : null,
    })

    if (frames.length % 100 === 0) {
      onProgress(start / left.length)
      await new Promise((resolve) => setTimeout(resolve))
    }
  }
  onProgress(1)
  return frames
}

/** The "centre of mass" of the spectrum: higher means a brighter sound. */
function centroid(magnitudes: Float32Array, sampleRate: number): number {
  let weighted = 0
  let total = 0
  for (let bin = 1; bin < magnitudes.length; bin++) {
    weighted += bin * magnitudes[bin]
    total += magnitudes[bin]
  }
  return total === 0 ? 0 : ((weighted / total) * sampleRate) / (2 * magnitudes.length)
}

function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length
}

/** Average level of several frames, combining their energies rather than their amplitudes. */
function meanSquareRoot(levels: number[]): number {
  return Math.sqrt(mean(levels.map((level) => level * level)))
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits))
}
