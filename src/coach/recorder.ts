import { closeStream, openMicrophone } from '@/shared/audio/microphone'

/** Records the microphone to a compressed audio file until stopped. */
export interface ActiveRecording {
  stop(): Promise<Blob>
  cancel(): void
}

export async function startRecording(): Promise<ActiveRecording> {
  const stream = await openMicrophone()
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 192_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => chunks.push(event.data)
  recorder.start()

  return {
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
