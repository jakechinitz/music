import { closeStream, openCameraAndMicrophone, openMicrophone } from '@/shared/audio/microphone'

/** A recording in progress. */
export interface ActiveRecording {
  /** The live camera picture while recording video, for a preview; null for audio only. */
  preview: MediaStream | null
  stop(): Promise<Blob>
  cancel(): void
}

/** Formats to try for video, best first; browsers differ in what they can record. */
const VIDEO_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']

/** Records the microphone, and optionally the camera, to a compressed file until stopped. */
export async function startRecording(options: { video: boolean }): Promise<ActiveRecording> {
  const stream = options.video ? await openCameraAndMicrophone() : await openMicrophone()
  const recorder = new MediaRecorder(stream, {
    mimeType: options.video ? VIDEO_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) : undefined,
    audioBitsPerSecond: 192_000,
    // Enough to see hands and posture clearly while keeping a minute of video to a few megabytes.
    videoBitsPerSecond: 1_500_000,
  })
  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => chunks.push(event.data)
  recorder.start()

  return {
    preview: options.video ? stream : null,
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          closeStream(stream)
          resolve(new Blob(chunks, { type: recorder.mimeType }))
        }
        recorder.stop()
      }),
    cancel() {
      recorder.onstop = null
      recorder.stop()
      closeStream(stream)
    },
  }
}
