import correctionUrl from './correction.worklet.ts?worker&url'
import harmonyUrl from './harmony.worklet.ts?worker&url'
import recorderUrl from './recorder.worklet.ts?worker&url'
import shiftUrl from './shift.worklet.ts?worker&url'

const loaded = new WeakSet<BaseAudioContext>()

/** Must finish before any effect rack is built on a context (live or offline). */
export async function loadWorklets(context: BaseAudioContext): Promise<void> {
  if (loaded.has(context)) return
  await Promise.all([correctionUrl, harmonyUrl, recorderUrl, shiftUrl].map((url) => context.audioWorklet.addModule(url)))
  loaded.add(context)
}
