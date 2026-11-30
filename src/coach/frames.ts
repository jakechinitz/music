import type { Report } from './types'

/** One still picture taken from a video. */
export interface Frame {
  seconds: number
  /** JPEG bytes, base64-encoded. */
  base64: string
}

const FRAME_COUNT = 6
/** Longest side of a frame in pixels: enough to see finger positions, small enough to send quickly. */
const MAX_SIDE = 768
/** Frames closer together than this show nearly the same picture. */
const MIN_SPACING_SECONDS = 2

/**
 * Which moments of a video are worth looking at: first the moments where
 * something was heard going wrong (that is where form problems show), then
 * evenly spaced moments to fill the set.
 */
export function chooseFrameTimes(report: Pick<Report, 'findings' | 'durationSeconds'>, count = FRAME_COUNT): number[] {
  const latest = Math.max(0.5, report.durationSeconds - 0.5)
  const clamp = (seconds: number) => Math.min(latest, Math.max(0.5, seconds))
  const chosen: number[] = []
  const gapTo = (time: number) => Math.min(...chosen.map((other) => Math.abs(other - time)))

  // Flagged moments first, leaving room for a couple of general views.
  for (const moment of report.findings.flatMap((finding) => finding.moments.slice(0, 2)).map(clamp)) {
    if (chosen.length < count - 2 && gapTo(moment) >= MIN_SPACING_SECONDS) chosen.push(moment)
  }

  // Then keep adding whichever moment is furthest from everything already chosen.
  const candidates = Array.from({ length: 48 }, (_, index) => clamp(((index + 0.5) / 48) * report.durationSeconds))
  while (chosen.length < count) {
    const next = candidates.reduce((best, candidate) => (gapTo(candidate) > gapTo(best) ? candidate : best))
    if (gapTo(next) < MIN_SPACING_SECONDS) break
    chosen.push(next)
  }
  return chosen.sort((a, b) => a - b)
}

/** Takes still pictures from a video file at the given moments. */
export async function captureFrames(video: Blob, times: number[]): Promise<Frame[]> {
  const url = URL.createObjectURL(video)
  const player = Object.assign(document.createElement('video'), { src: url, muted: true, playsInline: true, preload: 'auto' })
  try {
    await once(player, 'loadeddata')
    await repairDuration(player)

    const scale = Math.min(1, MAX_SIDE / Math.max(player.videoWidth, player.videoHeight))
    const canvas = Object.assign(document.createElement('canvas'), {
      width: Math.round(player.videoWidth * scale),
      height: Math.round(player.videoHeight * scale),
    })
    const context = canvas.getContext('2d')
    if (!context || canvas.width === 0) throw new Error('This recording has no picture to look at.')

    const frames: Frame[] = []
    for (const seconds of times) {
      player.currentTime = seconds
      await once(player, 'seeked')
      context.drawImage(player, 0, 0, canvas.width, canvas.height)
      frames.push({ seconds, base64: canvas.toDataURL('image/jpeg', 0.8).split(',')[1] })
    }
    return frames
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Recordings made in the browser do not say how long they are, which breaks
 * seeking. Asking the player to jump far past the end makes it find out.
 */
export async function repairDuration(player: HTMLMediaElement): Promise<void> {
  if (Number.isFinite(player.duration)) return
  player.currentTime = Number.MAX_SAFE_INTEGER
  await once(player, 'durationchange')
  player.currentTime = 0
  await once(player, 'seeked')
}

function once(target: HTMLMediaElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    target.addEventListener(event, () => resolve(), { once: true })
    target.addEventListener('error', () => reject(new Error('The browser could not play this recording.')), { once: true })
  })
}
