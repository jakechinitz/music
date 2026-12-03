export interface InputDevice {
  id: string
  label: string
}

/**
 * Opens an audio input exactly as it arrives. The browser's call-quality
 * processing (echo cancelling, noise suppression, auto gain) is switched off
 * because it mangles music.
 */
export function openMicrophone(deviceId?: string, channels: 1 | 2 = 1): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({ audio: rawAudio(deviceId, channels) })
}

/** The same unprocessed audio together with the camera, for recording video of a performance. */
export function openCameraAndMicrophone(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: rawAudio(),
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
  })
}

function rawAudio(deviceId?: string, channels: 1 | 2 = 1): MediaTrackConstraints {
  return {
    deviceId: deviceId ? { exact: deviceId } : undefined,
    channelCount: channels,
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
  }
}

export function closeStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

/** Device names are only visible after microphone permission has been granted once. */
export async function listInputDevices(): Promise<InputDevice[]> {
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices
    .filter((device) => device.kind === 'audioinput')
    .map((device, index) => ({ id: device.deviceId, label: device.label || `Input ${index + 1}` }))
}

export function describeMicrophoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'Microphone or camera access was blocked. Allow it in the browser address bar and try again.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'That audio input was not found. Is it plugged in?'
  return `Could not start audio: ${error instanceof Error ? error.message : String(error)}`
}
