import { useSyncExternalStore } from 'react'

/**
 * Hash-based routing: `#/learn/guitar` → ['learn', 'guitar'].
 * Hash routes need no server configuration, so the app works from any static host.
 */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, currentHash, currentHash)
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

export function navigate(path: string) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`
}

function currentHash(): string {
  return window.location.hash
}

function subscribe(listener: () => void): () => void {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}
