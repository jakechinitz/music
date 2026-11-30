import { useSyncExternalStore } from 'react'

/**
 * Small persisted stores for everything the app remembers as JSON: songs,
 * practice progress, settings. Each store owns one localStorage entry, updates
 * React components that `use()` it, and stays in sync across open tabs.
 *
 *   const counter = createStore('counter', { clicks: 0 })
 *   counter.update((state) => ({ clicks: state.clicks + 1 }))
 *   const { clicks } = counter.use()
 */
export interface Store<T> {
  get(): T
  set(value: T): void
  update(change: (current: T) => T): void
  subscribe(listener: () => void): () => void
  /** React hook: re-renders the component whenever the value changes. */
  use(): T
}

/** Every stored document lives under this prefix, which is what backups collect. */
export const STORAGE_PREFIX = 'music/'

const stores = new Map<string, { reload(): void }>()

export function createStore<T>(name: string, initial: T): Store<T> {
  const storageKey = STORAGE_PREFIX + name
  const listeners = new Set<() => void>()
  let value = read()

  function read(): T {
    try {
      const saved = localStorage.getItem(storageKey)
      // Merging over `initial` keeps old saves working when new fields are added.
      return saved === null ? initial : mergeDefaults(initial, JSON.parse(saved))
    } catch {
      return initial
    }
  }

  function publish(next: T, persist: boolean) {
    value = next
    if (persist) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch (error) {
        console.error(`Could not save "${name}"`, error)
      }
    }
    listeners.forEach((listener) => listener())
  }

  const store: Store<T> = {
    get: () => value,
    set: (next) => publish(next, true),
    update: (change) => publish(change(value), true),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    use: () => useSyncExternalStore(store.subscribe, store.get, store.get),
  }

  stores.set(storageKey, { reload: () => publish(read(), false) })
  return store
}

/** Re-reads every store from disk, e.g. after restoring a backup. */
export function reloadAllStores() {
  stores.forEach((store) => store.reload())
}

function mergeDefaults<T>(defaults: T, saved: unknown): T {
  const isRecord = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v)
  return isRecord(defaults) && isRecord(saved) ? { ...defaults, ...(saved as object) } : (saved as T)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key) stores.get(event.key)?.reload()
  })
}
