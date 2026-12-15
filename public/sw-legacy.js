// Added to the service worker by vite.config.ts (workbox.importScripts).
//
// Until 11 December 2026 the app's pages left each new service worker to take over by itself, and reloaded when
// it did. Since then a new one waits until the page asks it to, on the menu (see main.ts). A page from before
// never asks, so a player who kept such a page open (a phone keeps a tab or an installed app around for weeks)
// would keep the old version for good: reloading doesn't help while the old page is there.
//
// Pages from now on answer a ping. If one of the app's pages doesn't, it is from before: this worker takes over
// at once, and that page reloads itself into the new version.
const PING = 'pwagames:ping';
const PONG = 'pwagames:pong';
/** How long a page has to answer. Ours do straight away; this only has to outlast a busy main thread. */
const WAIT = 3000;

const answered = new Set();

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === PONG && event.source) answered.add(event.source.id);
});

/** The app itself, as opposed to the games' web pages, which live under the same scope. */
function isAppPage(client) {
  const scope = new URL(self.registration.scope).pathname;
  const path = new URL(client.url).pathname;
  return path === scope || path === `${scope}index.html`;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      // A first install has nothing to take over from.
      if (!self.registration.active) return;
      const pages = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(isAppPage);
      if (!pages.length) return;
      for (const page of pages) page.postMessage({ type: PING });
      await new Promise((resolve) => setTimeout(resolve, WAIT));
      if (pages.some((page) => !answered.has(page.id))) await self.skipWaiting();
    })(),
  );
});
