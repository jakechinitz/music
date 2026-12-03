import { measureRhythm } from '@/shared/analysis/rhythm'
import { downsample, type Signal } from '@/shared/analysis/signal'
import { measureTuning } from '@/shared/analysis/tuning'
import { measureVoice } from '@/shared/analysis/voice'
import type { Focus, Measures } from './types'

/** Runs every measurement that applies to what was recorded. */
export async function measureRecording(recording: Signal, focus: Focus, onProgress?: (fraction: number) => void): Promise<Measures> {
  const signal = downsample(recording)
  const hasVoice = focus !== 'playing'
  const hasInstrument = focus !== 'singing'
  return {
    voice: hasVoice ? await measureVoice(signal, onProgress) : null,
    rhythm: hasInstrument ? measureRhythm(signal) : null,
    // A voice on top would pull the tuning estimate around, so only judge the instrument alone.
    tuning: focus === 'playing' ? measureTuning(signal) : null,
  }
}
