import type { InputSetup } from '@/audio/liveEngine'
import type { RackLayout } from '@/audio/rack'
import { createStore } from '@/shared/storage/documents'

/** How the performer is plugged in, remembered between visits. */
export const liveSettings = createStore<{ setup: InputSetup; monitorVolume: number }>('live', {
  setup: { mode: 'single' },
  monitorVolume: 0.8,
})

export function layoutOf(setup: InputSetup): RackLayout {
  return setup.mode === 'single' ? 'shared' : 'separate'
}
