/* Offline support: network first, falling back to the last copy seen.
   Old copies of the site are cleared on update; the tutor's saved pictures (procademy-pictures-*) are kept. */
// The build writes both: VERSION from what is in the build, SHELL as every file of it (vite.config.mts). Served
// from the dev server they stay as they are, and the page doesn't register this worker there.
const VERSION = 'procademy-dev';
const SHELL = [/* build:shell */];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => /^procademy-(v\d+|b[0-9a-f]+|dev)$/.test(k) && k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
// the network first, so a fix is seen at once; but when the network is down, or slower than SLOW, the copy kept
// from last time is shown straight away (and the fresh one still replaces it for next time)
const SLOW = 3000;
// files answered from the kept copy because the network was down: fetched fresh once the page says it's back online
const STALE = new Set();
self.addEventListener('fetch', (e) => {
  // only the site's own files: the tutor's model (procademy-models, on the same address but outside the site's
  // folder) is kept by the tutor itself, and a second copy here would take its size again
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const net = fetch(e.request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
    }
    return res;
  });
  e.respondWith(
    new Promise((resolve) => {
      let done = false;
      const answer = (r) => {
        if (!done && r) {
          done = true;
          resolve(r);
        }
      };
      const timer = setTimeout(() => caches.match(e.request).then(answer), SLOW); // slow: only this file's own copy will do
      net.then(
        (r) => {
          clearTimeout(timer);
          answer(r);
        },
        () => {
          clearTimeout(timer);
          STALE.add(e.request.url);
          caches
            .match(e.request)
            .then((r) => r || caches.match('./index.html'))
            .then((r) => answer(r || Response.error()));
        },
      );
    }),
  );
  e.waitUntil(net.catch(() => {}));
});
// back online (the page tells it): the files given from the kept copy are fetched again, quietly, for next time
self.addEventListener('message', (e) => {
  if (e.origin !== self.location.origin) return; // only this site's own pages
  if (!e.data || e.data.type !== 'online' || !STALE.size) return;
  const urls = [...STALE];
  STALE.clear();
  e.waitUntil(
    caches.open(VERSION).then((c) =>
      Promise.all(
        urls.map((u) =>
          fetch(u)
            .then((res) => (res.ok ? c.put(u, res) : null))
            .catch(() => {
              STALE.add(u);
            }),
        ),
      ),
    ),
  );
});
