import { midiToHz } from '../music/notes'
import { getAudioContext } from './context'

/**
 * Plays a soft, piano-like reference note. Resolves when it has finished,
 * so sequences can be written as a plain loop with `await`.
 */
export async function playNote(midi: number, seconds = 1, volume = 0.25): Promise<void> {
  const context = await getAudioContext()
  const now = context.currentTime
  const envelope = new GainNode(context, { gain: 0 })
  envelope.gain.linearRampToValueAtTime(volume, now + 0.015)
  envelope.gain.exponentialRampToValueAtTime(volume * 0.4, now + seconds * 0.6)
  envelope.gain.linearRampToValueAtTime(0, now + seconds)
  envelope.connect(context.destination)

  // A fundamental plus two quiet overtones is enough to sound like a note, not a beep.
  const partials = [1, 0.35, 0.12]
  for (const [index, level] of partials.entries()) {
    const oscillator = new OscillatorNode(context, { type: 'sine', frequency: midiToHz(midi) * (index + 1) })
    const partialGain = new GainNode(context, { gain: level })
    oscillator.connect(partialGain).connect(envelope)
    oscillator.start(now)
    oscillator.stop(now + seconds)
  }

  await wait(seconds)
}

/** A short metronome tick; accented beats are higher and louder. */
export async function playClick(accented = false, at?: number): Promise<void> {
  const context = await getAudioContext()
  const start = at ?? context.currentTime
  const oscillator = new OscillatorNode(context, { type: 'square', frequency: accented ? 1600 : 1000 })
  const envelope = new GainNode(context, { gain: accented ? 0.3 : 0.18 })
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.05)
  oscillator.connect(envelope).connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + 0.06)
}

export function wait(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000))
}
