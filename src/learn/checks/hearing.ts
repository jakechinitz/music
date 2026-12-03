import type { Signal } from '@/shared/analysis/signal'
import { ChromaExtractor, chromaSimilarity } from '@/shared/dsp/chroma'
import { rms, SILENCE_RMS } from '@/shared/dsp/level'
import { PitchDetector } from '@/shared/dsp/pitch'
import { chordChroma, parseChord } from '@/shared/music/chords'
import { hzToMidi, mod12, pitchClass } from '@/shared/music/notes'

/**
 * What was played, in order: which of a few expected chords, or which single
 * notes. Deliberately coarse — the tests ask "did the right things happen in
 * the right order", not "exactly when".
 */
export interface Heard<What> {
  what: What
  /** Seconds into the recording. */
  start: number
  end: number
}

const CHORD_FRAME = 4096
const CHORD_HOP = 1024
/** A chord must beat every other candidate by this much, or the frame is too mixed to call. */
const CHORD_MARGIN = 0.02
/** Shorter than this is a transition or a stray string, not a chord that was played. */
const SHORTEST_CHORD_SECONDS = 0.18

/** The chords that were played, out of the ones the test expects. Repeats of the same chord run together. */
export function heardChords(signal: Signal, symbols: string[]): Heard<string>[] {
  const { samples, sampleRate } = signal
  const extractor = new ChromaExtractor(sampleRate, CHORD_FRAME)
  const candidates = [...new Set(symbols)].map((symbol) => ({ symbol, chroma: chordChroma(parseChord(symbol)) }))
  const hopSeconds = CHORD_HOP / sampleRate

  const labels: (string | null)[] = []
  for (let start = 0; start + CHORD_FRAME <= samples.length; start += CHORD_HOP) {
    const chroma = rms(samples, start, CHORD_FRAME) < SILENCE_RMS ? null : extractor.extract(samples, start)
    if (!chroma) {
      labels.push(null)
      continue
    }
    const ranked = candidates
      .map((candidate) => ({ symbol: candidate.symbol, score: chromaSimilarity(chroma, candidate.chroma) }))
      .sort((a, b) => b.score - a.score)
    const clear = ranked.length === 1 || ranked[0].score - ranked[1].score >= CHORD_MARGIN
    // An unclear frame is most likely more of what was already sounding.
    labels.push(clear ? ranked[0].symbol : (labels.at(-1) ?? null))
  }
  return runs(labels, hopSeconds, SHORTEST_CHORD_SECONDS)
}

const NOTE_FRAME = 1024
const NOTE_HOP = 160
const CLEAR_NOTE = 0.8
const SHORTEST_NOTE_SECONDS = 0.05

/** The single notes that were played, as pitch classes (0 = C). Octave is ignored, so hands in octaves count as one line. */
export function heardNotes(signal: Signal): Heard<number>[] {
  const { samples, sampleRate } = signal
  const detector = new PitchDetector(sampleRate, { frameSize: NOTE_FRAME, minHz: 70, maxHz: 1400 })

  const labels: (number | null)[] = []
  for (let start = 0; start + NOTE_FRAME <= samples.length; start += NOTE_HOP) {
    const pitch = rms(samples, start, NOTE_FRAME) < SILENCE_RMS ? null : detector.detect(samples, start)
    labels.push(pitch && pitch.clarity >= CLEAR_NOTE ? mod12(Math.round(hzToMidi(pitch.hz))) : null)
  }
  return runs(labels, NOTE_HOP / sampleRate, SHORTEST_NOTE_SECONDS)
}

/** Pitch classes of notes written as "C D E F#"; anything that is not a note name is skipped. */
export function parseNotes(text: string): number[] {
  return text.split(/\s+/).flatMap((name) => pitchClass(name) ?? [])
}

/** Removes immediate repeats: A A D D A becomes A D A. */
export function collapse<T>(items: T[]): T[] {
  return items.filter((item, index) => index === 0 || item !== items[index - 1])
}

/**
 * How well what was heard follows what was expected: how many expected items
 * turned up in order (longest common subsequence), and how many heard items
 * were not part of that.
 */
export function followed<T>(expected: T[], heard: T[]): { matched: number; extra: number } {
  let row = new Array<number>(heard.length + 1).fill(0)
  for (const want of expected) {
    const next = [0]
    heard.forEach((got, index) => next.push(want === got ? row[index] + 1 : Math.max(row[index + 1], next[index])))
    row = next
  }
  const matched = row[heard.length]
  return { matched, extra: heard.length - matched }
}

/** Turns per-frame labels into stretches of the same label, dropping ones too short to be meant. */
function runs<What>(labels: (What | null)[], hopSeconds: number, shortest: number): Heard<What>[] {
  const stretches: Heard<What>[] = []
  let begin = 0
  for (let index = 1; index <= labels.length; index++) {
    if (index < labels.length && labels[index] === labels[begin]) continue
    const what = labels[begin]
    const [start, end] = [begin * hopSeconds, index * hopSeconds]
    if (what !== null && end - start >= shortest) {
      const last = stretches.at(-1)
      // The same thing again after a gap or a blip is still the same chord or note ringing on.
      if (last && last.what === what && start - last.end < shortest * 2) last.end = end
      else stretches.push({ what, start, end })
    }
    begin = index
  }
  return stretches
}
