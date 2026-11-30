import { useEffect, useMemo, useRef } from 'react'
import { timeAtBeat, type Take } from '@/song/takes'
import { sectionStartBeats } from '@/song/timeline'

const HEIGHT = 96

/** The take as a waveform with its song sections marked. Click to move the playhead. */
export function Waveform(props: { take: Take; buffer: AudioBuffer; seconds: number; onSeek: (seconds: number) => void }) {
  const { take, buffer, seconds, onSeek } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const peaks = useMemo(() => computePeaks(buffer, 1200), [buffer])

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const scale = window.devicePixelRatio || 1
    const width = element.clientWidth
    element.width = width * scale
    element.height = HEIGHT * scale
    context.scale(scale, scale)
    context.clearRect(0, 0, width, HEIGHT)

    const style = getComputedStyle(element)
    context.fillStyle = style.getPropertyValue('--text-muted')
    const middle = HEIGHT / 2
    peaks.forEach((peak, index) => {
      const x = (index / peaks.length) * width
      const half = Math.max(0.5, peak * (middle - 4))
      context.fillRect(x, middle - half, Math.max(1, width / peaks.length - 0.5), half * 2)
    })
  }, [peaks])

  const fraction = (time: number) => `${Math.min(100, (time / buffer.duration) * 100)}%`
  const starts = sectionStartBeats(take.song)

  return (
    <div
      className="studio-waveform"
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        onSeek(((event.clientX - box.left) / box.width) * buffer.duration)
      }}
    >
      <canvas ref={canvas} style={{ height: HEIGHT }} />
      {take.song.sections.map((section, index) => (
        <span key={section.id} className="studio-waveform__section" style={{ left: fraction(timeAtBeat(take.beatMap, starts[index])) }}>
          {section.name}
        </span>
      ))}
      <span className="studio-waveform__playhead" style={{ left: fraction(seconds) }} />
    </div>
  )
}

/** The loudest sample in each of `count` equal slices of the recording. */
function computePeaks(buffer: AudioBuffer, count: number): Float32Array {
  const peaks = new Float32Array(count)
  const sliceLength = Math.max(1, Math.floor(buffer.length / count))
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let slice = 0; slice < count; slice++) {
      const start = slice * sliceLength
      for (let i = start; i < Math.min(start + sliceLength, data.length); i += 8) {
        const value = Math.abs(data[i])
        if (value > peaks[slice]) peaks[slice] = value
      }
    }
  }
  return peaks
}
