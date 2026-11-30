import { describe, expect, it } from 'vitest'
import { ChromaExtractor } from '@/shared/dsp/chroma'
import { rms, SILENCE_RMS } from '@/shared/dsp/level'
import { parseChart } from '@/song/chart'
import { performChords, type PerformanceOptions } from '@/testing/synth'
import { ScoreFollower } from './follower'

const SAMPLE_RATE = 24000
const FRAME = 4096
const HOP = 2048
const WRITTEN_BPM = 100

/** A typical pop structure: verses and choruses that repeat the same chords. */
const SONG = parseChart(`
[Verse]
G | % | Em | % | C | % | D | % |
[Chorus]
C | G | D | Em | C | G | D | % |
[Verse]
G | % | Em | % | C | % | D | % |
[Chorus]
C | G | D | Em | C | G | D | % |
`)
const CHORDS = SONG.sections.flatMap((section) => section.bars.flatMap((bar) => Array(4).fill(bar[0]) as string[]))

/** Runs the follower over a synthesised performance and reports how far off it was, in beats. */
function follow(options: Partial<PerformanceOptions>) {
  const performance = performChords(CHORDS, { sampleRate: SAMPLE_RATE, bpm: WRITTEN_BPM, ...options })
  const extractor = new ChromaExtractor(SAMPLE_RATE, FRAME)
  const follower = new ScoreFollower(CHORDS, WRITTEN_BPM)
  const errors: number[] = []

  for (let start = 0; start + FRAME <= performance.samples.length; start += HOP) {
    const silent = rms(performance.samples, start, FRAME) < SILENCE_RMS
    const heard = silent ? null : extractor.extract(performance.samples, start)
    const estimate = follower.advance(HOP / SAMPLE_RATE, heard)
    // The frame's audio is centred half a frame before its end.
    const truth = performance.beatAt((start + FRAME / 2) / SAMPLE_RATE)
    errors.push(Math.abs(estimate.beat - truth))
  }

  const sorted = [...errors].sort((a, b) => a - b)
  return {
    median: sorted[Math.floor(sorted.length / 2)],
    worst: sorted[Math.floor(sorted.length * 0.98)],
    final: errors.at(-1)!,
  }
}

describe('ScoreFollower', () => {
  it('follows a performance at the written tempo', () => {
    const result = follow({})
    expect(result.median).toBeLessThan(0.5)
    expect(result.worst).toBeLessThan(2)
  })

  it.each([
    ['20% slow', 80],
    ['10% slow', 90],
    ['15% fast', 115],
    ['25% fast', 125],
  ])('keeps up when the player is %s', (_label, bpm) => {
    const result = follow({ bpm })
    expect(result.median).toBeLessThan(0.75)
    expect(result.worst).toBeLessThan(2.5)
    expect(result.final).toBeLessThan(1.5)
  })

  it('copes with singing and noise on top of the chords', () => {
    const result = follow({ bpm: 108, melody: true, noise: 0.03 })
    expect(result.median).toBeLessThan(0.75)
    expect(result.worst).toBeLessThan(2.5)
  })

  it('waits when the player stops and picks up when they resume', () => {
    const result = follow({ pauseBeforeBeat: { beat: 40, seconds: 4 } })
    expect(result.median).toBeLessThan(0.75)
    expect(result.final).toBeLessThan(1.5)
  })

  it('can be told to jump to a position', () => {
    const follower = new ScoreFollower(CHORDS, WRITTEN_BPM)
    follower.jumpTo(64)
    expect(follower.current.beat).toBe(64)
    expect(follower.advance(0.6, null).beat).toBeGreaterThan(63.9)
  })
})
