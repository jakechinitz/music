import { rms, SILENCE_RMS } from '../dsp/level'
import { PitchDetector, type PitchDetectorOptions, type PitchEstimate } from '../dsp/pitch'
import { getAudioContext } from './context'

export interface PitchReading extends PitchEstimate {
  /** Loudness of the analysed frame, 0..1. */
  level: number
  /** Seconds on the audio clock when the reading was taken. */
  time: number
}

/**
 * Listens to a stream and reports the pitch being sung or played about 60
 * times a second. `onReading` receives null while there is silence or noise.
 * Returns a function that stops listening.
 */
export async function trackPitch(
  stream: MediaStream,
  onReading: (reading: PitchReading | null, level: number) => void,
  options: PitchDetectorOptions = {},
): Promise<() => void> {
  const context = await getAudioContext()
  const source = context.createMediaStreamSource(stream)
  const analyser = new AnalyserNode(context, { fftSize: 2048 })
  source.connect(analyser)

  const detector = new PitchDetector(context.sampleRate, { frameSize: analyser.fftSize, ...options })
  const frame = new Float32Array(analyser.fftSize)
  let running = true

  const tick = () => {
    if (!running) return
    analyser.getFloatTimeDomainData(frame)
    const level = rms(frame)
    const estimate = level > SILENCE_RMS ? detector.detect(frame) : null
    onReading(estimate && { ...estimate, level, time: context.currentTime }, level)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  return () => {
    running = false
    source.disconnect()
  }
}
