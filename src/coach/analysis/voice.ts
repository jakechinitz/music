import { rms, SILENCE_RMS, toDb } from '@/shared/dsp/level'
import { PitchDetector } from '@/shared/dsp/pitch'
import { hzToMidi } from '@/shared/music/notes'
import { breathe, mean, median, percentile, round, standardDeviation, type Signal } from './signal'

/**
 * What can be heard about a singer from a recording of free singing. There is
 * no score to compare against, so each note is judged against the nearest
 * semitone and against the singer's own other notes.
 */
export interface VoiceMeasures {
  noteCount: number
  singingSeconds: number
  /** Lowest and highest notes sung, as MIDI numbers. */
  lowestMidi: number
  highestMidi: number
  /** Typical distance from the nearest note: negative = flat, positive = sharp. */
  biasCents: number
  /** How much notes scatter around that typical distance. Low = consistent. */
  spreadCents: number
  /** Share of notes whose centre lands within 20 cents of a note, 0..100. */
  inTunePercent: number
  /** Bias of the highest third of notes, to catch high notes going flat. */
  highNotesBiasCents: number
  lowNotesBiasCents: number
  /** Share of longer notes that start well below pitch and slide up, 0..100. */
  scoopPercent: number
  /** Share of long notes that sink flat before they end, 0..100. */
  saggingEndsPercent: number
  /** Typical pitch wobble inside held notes, in cents. */
  waverCents: number
  /** 0..1 — how clean and periodic the tone is. Breathy or hoarse tone scores lower. */
  clarity: number
  /** Difference between loud and quiet notes, in dB. */
  dynamicRangeDb: number
  /** When things happened, in seconds, so the singer can listen back. */
  moments: { scoops: number[]; saggingEnds: number[]; flattestNotes: number[] }
}

interface PitchPoint {
  time: number
  midi: number
  level: number
  clarity: number
}

interface Note {
  start: number
  points: PitchPoint[]
  /** Pitch of the settled middle of the note. */
  centre: number
  /** Cents from the nearest semitone. */
  offCents: number
  seconds: number
}

const FRAME = 1024
const HOP_SECONDS = 0.02
/** A note has ended when the pitch moves this far from its centre. */
const NOTE_CHANGE_CENTS = 80
const MIN_NOTE_SECONDS = 0.14
const SCOOP_CENTS = 40
const SAG_CENTS = 25

export async function measureVoice(signal: Signal, onProgress: (fraction: number) => void = () => {}): Promise<VoiceMeasures | null> {
  const notes = findNotes(await trackPitch(signal, onProgress))
  if (notes.length < 4) return null

  const offs = notes.map((note) => note.offCents)
  const biasCents = median(offs)
  const byPitch = [...notes].sort((a, b) => a.centre - b.centre)
  const third = Math.max(1, Math.floor(notes.length / 3))

  const longer = notes.filter((note) => note.seconds >= 0.3)
  const scoops = longer.filter(startsLow)
  const long = notes.filter((note) => note.seconds >= 0.6)
  const sagging = long.filter(endsLow)
  const levels = notes.map((note) => toDb(mean(note.points.map((point) => point.level))))

  return {
    noteCount: notes.length,
    singingSeconds: round(notes.reduce((total, note) => total + note.seconds, 0), 1),
    lowestMidi: Math.round(byPitch[0].centre),
    highestMidi: Math.round(byPitch.at(-1)!.centre),
    biasCents: round(biasCents),
    spreadCents: round(standardDeviation(offs)),
    inTunePercent: round((100 * offs.filter((off) => Math.abs(off) <= 20).length) / offs.length),
    highNotesBiasCents: round(median(byPitch.slice(-third).map((note) => note.offCents))),
    lowNotesBiasCents: round(median(byPitch.slice(0, third).map((note) => note.offCents))),
    scoopPercent: percent(scoops.length, longer.length),
    saggingEndsPercent: percent(sagging.length, long.length),
    waverCents: round(median(long.map(waver))),
    clarity: round(mean(notes.flatMap((note) => note.points.map((point) => point.clarity))), 2),
    dynamicRangeDb: round(percentile(levels, 0.9) - percentile(levels, 0.1), 1),
    moments: {
      scoops: scoops.map((note) => round(note.start, 1)),
      saggingEnds: sagging.map((note) => round(note.start + note.seconds * 0.7, 1)),
      flattestNotes: [...notes]
        .sort((a, b) => a.offCents - b.offCents)
        .slice(0, 3)
        .filter((note) => note.offCents < -20)
        .map((note) => round(note.start, 1)),
    },
  }
}

async function trackPitch(signal: Signal, onProgress: (fraction: number) => void): Promise<PitchPoint[]> {
  const { samples, sampleRate } = signal
  const detector = new PitchDetector(sampleRate, { frameSize: FRAME, minHz: 70, maxHz: 1000 })
  const hop = Math.round(HOP_SECONDS * sampleRate)
  const points: PitchPoint[] = []

  for (let start = 0, frame = 0; start + FRAME <= samples.length; start += hop, frame++) {
    const level = rms(samples, start, FRAME)
    const pitch = level > SILENCE_RMS ? detector.detect(samples, start) : null
    if (pitch && pitch.clarity > 0.7) {
      points.push({ time: (start + FRAME / 2) / sampleRate, midi: hzToMidi(pitch.hz), level, clarity: pitch.clarity })
    }
    if (frame % 400 === 0) {
      onProgress(start / samples.length)
      await breathe()
    }
  }
  return points
}

/** Groups pitch points into notes: a note lasts while the pitch stays near where it settled. */
function findNotes(points: PitchPoint[]): Note[] {
  const notes: Note[] = []
  let current: PitchPoint[] = []

  const close = () => {
    const seconds = current.length * HOP_SECONDS
    if (seconds >= MIN_NOTE_SECONDS) {
      // The middle of the note is where the singer meant it to be; the edges are transitions.
      const centre = median(middle(current).map((point) => point.midi))
      notes.push({ start: current[0].time, points: current, centre, seconds, offCents: (centre - Math.round(centre)) * 100 })
    }
    current = []
  }

  for (const point of points) {
    const previous = current.at(-1)
    if (previous) {
      const paused = point.time - previous.time > HOP_SECONDS * 2.5
      // Compare with the recent pitch, not the first sample, so a scoop does not split its own note.
      const settled = median(current.slice(-6).map((p) => p.midi))
      const jumped = Math.abs(point.midi - settled) * 100 > NOTE_CHANGE_CENTS && current.length >= 4
      if (paused || jumped) close()
    }
    current.push(point)
  }
  close()
  return notes
}

function middle<T>(items: T[]): T[] {
  const edge = Math.floor(items.length * 0.25)
  return items.slice(edge, items.length - edge || undefined)
}

function startsLow(note: Note): boolean {
  const opening = note.points.filter((point) => point.time - note.start <= 0.1)
  return (mean(opening.map((point) => point.midi)) - note.centre) * 100 <= -SCOOP_CENTS
}

function endsLow(note: Note): boolean {
  const last = note.points.slice(-Math.max(2, Math.floor(note.points.length / 5)))
  return (mean(last.map((point) => point.midi)) - note.centre) * 100 <= -SAG_CENTS
}

/** Wobble of the settled part of a note, with slow drift and fast vibrato both left in. */
function waver(note: Note): number {
  return standardDeviation(middle(note.points).map((point) => point.midi * 100))
}

function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : round((100 * part) / whole)
}
