import { dayKey } from '@/shared/format'
import { createStore } from '@/shared/storage/documents'
import type { Aspect, ExerciseResult, VoiceRange } from './types'

/** Everything the Sing section remembers between visits. */
export interface SingState {
  /** Measured by the range finder (or picked from a preset); null until then. */
  range: VoiceRange | null
  /** Oldest first. */
  results: ExerciseResult[]
  /** Days on which the daily routine was completed. */
  routineDays: string[]
  /** Keep playing the guide notes while the singer sings. Needs headphones. */
  guideWhileSinging: boolean
}

/** Enough history for long-term trends without growing forever. */
const MAX_RESULTS = 600

export const singStore = createStore<SingState>('sing', {
  range: null,
  results: [],
  routineDays: [],
  guideWhileSinging: false,
})

export function setRange(range: VoiceRange) {
  singStore.update((state) => ({ ...state, range }))
}

export function recordResult(exerciseId: string, score: number | null, aspects: Partial<Record<Aspect, number>>) {
  const result: ExerciseResult = { exerciseId, day: dayKey(), score, aspects }
  singStore.update((state) => ({ ...state, results: [...state.results, result].slice(-MAX_RESULTS) }))
}

export function completeRoutineToday() {
  const today = dayKey()
  singStore.update((state) =>
    state.routineDays.includes(today) ? state : { ...state, routineDays: [...state.routineDays, today] },
  )
}

export function setGuideWhileSinging(guideWhileSinging: boolean) {
  singStore.update((state) => ({ ...state, guideWhileSinging }))
}
