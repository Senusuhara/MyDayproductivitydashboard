/*
 * MyDay service worker: lets the installed app open without a connection.
 * scripts/pwa-plugin.mjs fills in VERSION and FILES at build time.
 *
 * News is deliberately not handled here. NewsContext always asks the network
 * and keeps its own last good copy in localStorage.
 */
const VERSION = '__VERSION__';
const FILES = __FILES__;

// github.io shares one origin between all of a user's repositories, so cache
// names include this app's path and only our own old caches are ever deleted.
const PREFIX = `myday:${new URL(self.registration.scope).pathname}:`;
const CACHE = PREFIX + VERSION;
const urlOf = (path) => new URL(path, self.registration.scope).href;
const KNOWN = new Set(FILES.map(urlOf));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(urlOf(f), { cache: 'reload' })))),
  );
  // No skipWaiting here: a new version waits until the user accepts it or closes
  // the app, so an open page never loses the files it was built with.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const page = url.origin + url.pathname;

  let file = null;
  if (request.mode === 'navigate' && page === self.registration.scope) file = urlOf('index.html');
  else if (KNOWN.has(page)) file = page;
  if (!file) return;

  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(file))
      .then((hit) => hit || fetch(request)),
  );
});

// The morning quote and general knowledge, sent by scripts/send-quotes.mjs
self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // a push must always show something, so fall through to the defaults
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'MyDay', {
      body: message.body || 'Your quote of the day is ready.',
      icon: urlOf('icons/icon-192.png'),
      tag: message.tag || 'myday-quote',
      data: { page: message.page || '' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const page = event.notification.data?.page;
  const target = self.registration.scope + (page ? `#/${page}` : '');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope));
      if (!open) return self.clients.openWindow(target);
      return open.focus().then((w) => page && w.navigate(target).catch(() => {}));
    }),
  );
});
