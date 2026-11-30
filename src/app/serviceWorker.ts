/**
 * Registers the service worker (`public/sw.js`) that keeps a copy of the app
 * on the device, so it opens instantly and works without a connection.
 * Skipped in development, where caching would hide code changes.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Offline support is unavailable:', error)
    })
  })
}
