/* Language Journey service worker — push notifications only.
 * Intentionally NO fetch handler and NO caching, so it can never serve a stale app version.
 * Updates: this file is served with Cache-Control: no-cache; skipWaiting/claim apply new versions immediately.
 */
const SW_VERSION = 'lj-push-1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'Language Journey';
  const options = {
    body: data.body || 'Your learning session is about to begin.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag || undefined, // same tag => replaces instead of stacking duplicates
    data: { url: data.url || '/schedule', version: SW_VERSION },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/schedule', self.location.origin);
  // Only ever open pages of this app
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin) {
          await client.focus();
          if ('navigate' in client) {
            try {
              await client.navigate(target.href);
              return;
            } catch (e) {
              /* fall through to openWindow */
            }
          }
        }
      }
      await self.clients.openWindow(target.href);
    })()
  );
});
