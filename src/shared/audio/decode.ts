import type { Signal } from '../analysis/signal'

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
