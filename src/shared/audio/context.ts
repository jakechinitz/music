let context: AudioContext | null = null

/**
 * The one AudioContext the whole app shares. Browsers only let audio start
 * after a click or key press, so call this from an event handler.
 */
export async function getAudioContext(): Promise<AudioContext> {
  context ??= new AudioContext({ latencyHint: 'interactive' })
  if (context.state === 'suspended') await context.resume()
  return context
}
