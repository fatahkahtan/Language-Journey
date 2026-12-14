/**
 * Registers the push-only service worker (/sw.js).
 * The worker has no fetch handler and caches nothing, so it cannot affect how the
 * app loads or serve a stale version. Failures are logged and never break the app.
 */
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => undefined))
      .catch((err) => console.warn('Service worker registration failed:', err));
  });
}
