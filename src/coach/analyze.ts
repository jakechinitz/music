import { measureRhythm } from './analysis/rhythm'
import { downsample, type Signal } from './analysis/signal'
import { measureTuning } from './analysis/tuning'
import { measureVoice } from './analysis/voice'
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

/** Decodes any audio (or the audio track of a video) the browser can read into one channel. */
export async function decodeRecording(file: Blob): Promise<Signal> {
  const decoder = new OfflineAudioContext(1, 1, 44100)
  const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
  const samples = new Float32Array(buffer.length)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) samples[i] += data[i] / buffer.numberOfChannels
  }
  return { samples, sampleRate: buffer.sampleRate }
}
