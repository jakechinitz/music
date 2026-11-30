import { chromaSimilarity } from '@/shared/dsp/chroma'
import { chordChroma, parseChord } from '@/shared/music/chords'

/**
 * Follows a live performance through a song it already knows.
 *
 * The follower keeps a belief — a probability for every possible position in
 * the song, at every plausible tempo — and updates it several times a second:
 *
 *   1. Move:   each tempo hypothesis advances its positions by its own speed.
 *   2. Listen: positions whose expected chord matches what was just heard gain
 *              weight; the rest lose it.
 *
 * Between chord changes there is nothing to hear that tells positions apart,
 * so the tempo carries the estimate forward; every chord change snaps it back
 * into place. This is a small hidden Markov model, the standard approach to
 * score following.
 */
export interface FollowerEstimate {
  /** Beats since the start of the song. */
  beat: number
  /** Playing speed relative to the written tempo: 1.1 = 10% fast, 0 = waiting. */
  tempoScale: number
  /** 0..1 — how much of the belief sits close to the estimate. */
  confidence: number
}

/** Positions are tracked in quarter-beat steps. */
const STEPS_PER_BEAT = 4

/** Speeds the player might be at, relative to the written tempo. Index 0 is "paused". */
const TEMPO_SCALES = [0, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3]
const PAUSED = 0
const WRITTEN_TEMPO = TEMPO_SCALES.indexOf(1)

/** How sharply a chord mismatch is punished. Higher trusts the ears more than the clock. */
const LISTENING_SHARPNESS = 7

/** Chance per second of drifting to a neighbouring tempo, pausing, and resuming. */
const TEMPO_DRIFT_RATE = 0.4
const PAUSE_RATE = { whilePlaying: 0.03, whileSilent: 2.5 }
const RESUME_RATE = { whilePlaying: 2, whileSilent: 0.1 }

/** A little belief constantly leaks to nearby positions so the follower can recover from a wrong turn. */
const RECOVERY_RATE = 0.02
const RECOVERY_REACH_BEATS = 8

export class ScoreFollower {
  private readonly stepCount: number
  private readonly stepsPerSecond: number
  /** Expected chroma at each step. */
  private readonly expected: Float32Array[]
  /** belief[tempo][step] */
  private belief: Float32Array[]
  private scratch: Float32Array[]
  private estimate: FollowerEstimate = { beat: 0, tempoScale: 1, confidence: 1 }

  /** `chords` holds the chord sounding on each beat of the song. */
  constructor(chords: string[], bpm: number) {
    const beatChroma = chords.map((symbol) => chordChroma(parseChord(symbol)))
    this.stepCount = Math.max(1, chords.length * STEPS_PER_BEAT)
    this.stepsPerSecond = (bpm / 60) * STEPS_PER_BEAT
    this.expected = Array.from({ length: this.stepCount }, (_, step) => beatChroma[Math.floor(step / STEPS_PER_BEAT)])
    this.belief = TEMPO_SCALES.map(() => new Float32Array(this.stepCount))
    this.scratch = TEMPO_SCALES.map(() => new Float32Array(this.stepCount))
    this.jumpTo(0)
  }

  get current(): FollowerEstimate {
    return this.estimate
  }

  /** Places the follower at a beat with certainty, e.g. at the start or when the player skips to a section. */
  jumpTo(beat: number) {
    const step = Math.min(this.stepCount - 1, Math.max(0, Math.round(beat * STEPS_PER_BEAT)))
    this.belief.forEach((row) => row.fill(0))
    this.belief[WRITTEN_TEMPO][step] = 1
    this.estimate = { beat: step / STEPS_PER_BEAT, tempoScale: 1, confidence: 1 }
  }

  /**
   * Advances by `seconds` of performance. `heard` is the chroma of the audio
   * during that time, or null if the player was silent.
   */
  advance(seconds: number, heard: Float32Array | null): FollowerEstimate {
    this.move(seconds)
    this.changeTempo(seconds, heard !== null)
    this.leakToNeighbours(seconds)
    if (heard) this.listen(heard)
    this.normalize()
    this.estimate = this.summarize()
    return this.estimate
  }

  private move(seconds: number) {
    const last = this.stepCount - 1
    TEMPO_SCALES.forEach((scale, tempo) => {
      if (tempo === PAUSED) return
      const from = this.belief[tempo]
      const to = this.scratch[tempo].fill(0)
      const distance = this.stepsPerSecond * scale * seconds
      const whole = Math.floor(distance)
      const fraction = distance - whole
      // A fractional move splits each position's weight between the two steps it lands between.
      for (let step = 0; step <= last; step++) {
        const weight = from[step]
        if (weight === 0) continue
        to[Math.min(last, step + whole)] += weight * (1 - fraction)
        to[Math.min(last, step + whole + 1)] += weight * fraction
      }
      this.belief[tempo] = to
      this.scratch[tempo] = from
    })
  }

  private changeTempo(seconds: number, playing: boolean) {
    const drift = Math.min(0.3, TEMPO_DRIFT_RATE * seconds)
    const pause = Math.min(0.9, (playing ? PAUSE_RATE.whilePlaying : PAUSE_RATE.whileSilent) * seconds)
    const resume = Math.min(0.9, (playing ? RESUME_RATE.whilePlaying : RESUME_RATE.whileSilent) * seconds)
    const moving = TEMPO_SCALES.length - 1

    for (let step = 0; step < this.stepCount; step++) {
      const paused = this.belief[PAUSED][step]
      let movingTotal = 0
      let previous = 0
      for (let tempo = 1; tempo <= moving; tempo++) {
        const here = this.belief[tempo][step]
        const next = tempo < moving ? this.belief[tempo + 1][step] : 0
        movingTotal += here
        const neighbours = (tempo > 1 ? 1 : 0) + (tempo < moving ? 1 : 0)
        this.belief[tempo][step] = (here * (1 - drift * neighbours) + drift * (previous + next)) * (1 - pause)
        previous = here
      }
      this.belief[PAUSED][step] = paused * (1 - resume) + movingTotal * pause
      this.belief[WRITTEN_TEMPO][step] += paused * resume
    }
  }

  private leakToNeighbours(seconds: number) {
    const leak = Math.min(0.2, RECOVERY_RATE * seconds)
    const reach = RECOVERY_REACH_BEATS * STEPS_PER_BEAT
    const width = 2 * reach + 1
    for (const row of this.belief) {
      // Sliding-window average of the row: each step receives the mean of its neighbourhood.
      let windowSum = 0
      for (let step = 0; step < Math.min(reach, this.stepCount); step++) windowSum += row[step]
      const blurred = this.scratch[0]
      for (let step = 0; step < this.stepCount; step++) {
        if (step + reach < this.stepCount) windowSum += row[step + reach]
        if (step - reach - 1 >= 0) windowSum -= row[step - reach - 1]
        blurred[step] = windowSum / width
      }
      for (let step = 0; step < this.stepCount; step++) row[step] = row[step] * (1 - leak) + blurred[step] * leak
    }
  }

  private listen(heard: Float32Array) {
    for (let step = 0; step < this.stepCount; step++) {
      const likelihood = Math.exp(LISTENING_SHARPNESS * (chromaSimilarity(heard, this.expected[step]) - 1))
      for (const row of this.belief) row[step] *= likelihood
    }
  }

  private normalize() {
    let total = 0
    for (const row of this.belief) for (let step = 0; step < this.stepCount; step++) total += row[step]
    if (total <= 0) return this.jumpTo(this.estimate.beat)
    for (const row of this.belief) for (let step = 0; step < this.stepCount; step++) row[step] /= total
  }

  private summarize(): FollowerEstimate {
    // Find the most likely step, then average around it for a smooth sub-step position.
    let peak = 0
    let peakWeight = -1
    for (let step = 0; step < this.stepCount; step++) {
      const weight = this.weightAt(step)
      if (weight > peakWeight) {
        peak = step
        peakWeight = weight
      }
    }

    const near = STEPS_PER_BEAT * 2
    let mass = 0
    let position = 0
    let tempo = 0
    for (let step = Math.max(0, peak - near); step <= Math.min(this.stepCount - 1, peak + near); step++) {
      TEMPO_SCALES.forEach((scale, index) => {
        const weight = this.belief[index][step]
        mass += weight
        position += weight * step
        tempo += weight * scale
      })
    }
    if (mass === 0) return this.estimate
    return { beat: position / mass / STEPS_PER_BEAT, tempoScale: tempo / mass, confidence: mass }
  }

  private weightAt(step: number): number {
    let weight = 0
    for (const row of this.belief) weight += row[step]
    return weight
  }
}
