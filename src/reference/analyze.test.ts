import { describe, expect, it } from 'vitest'
import { songFromChart } from '@/song/create'
import { chordsByBeat } from '@/song/timeline'
import { performChords } from '@/testing/synth'
import { analyzeRecording } from './analyze'

const SAMPLE_RATE = 24000

const SONG = songFromChart(`
key: G   bpm: 100   time: 4/4
[Verse]
G | % | Em | % | C | % | D | % |
[Chorus]
C | G | D | Em | C | G | D | % |
[Outro]
G | Em | C | G |
`)

describe('analyzeRecording', () => {
  it('finds each section on the record and measures how loud it is', async () => {
    // The "record": played 8% faster than the chart says, with a chorus twice as loud as the verse.
    const recordedBpm = 108
    const isChorus = (beat: number) => beat >= 32 && beat < 64
    const { samples } = performChords(chordsByBeat(SONG), {
      sampleRate: SAMPLE_RATE,
      bpm: recordedBpm,
      gainAtBeat: (beat) => (isChorus(beat) ? 1 : 0.5),
    })

    const { sections, matchQuality } = await analyzeRecording({ left: samples, right: samples, sampleRate: SAMPLE_RATE }, SONG)
    const secondsPerBeat = 60 / recordedBpm

    expect(matchQuality).toBeGreaterThan(0.6)
    expect(sections.chorus.startSeconds).toBeCloseTo(32 * secondsPerBeat, 0)
    expect(sections.outro.startSeconds).toBeCloseTo(64 * secondsPerBeat, 0)
    expect(sections.chorus.loudnessDb - sections.verse.loudnessDb).toBeGreaterThan(4.5)
    expect(sections.chorus.loudnessDb - sections.verse.loudnessDb).toBeLessThan(7.5)
    expect(sections.verse.width).toBe(0)
  })
})
