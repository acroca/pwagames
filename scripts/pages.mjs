// Writes the games' web pages and the sitemap into dist/, after `vite build` (it is part of `npm run build`).
// The pages themselves are made by src/pages/pages.ts; this loads it through Vite, with a stand-in DOM so that
// the rules' example drawings come from the app's own code, and borrows the app's stylesheet from the build.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { createServer } from 'vite';

const dist = (p) => fileURLToPath(new URL(`../dist/${p}`, import.meta.url));

const app = readFileSync(dist('index.html'), 'utf8');
const css = /<link rel="stylesheet"[^>]*href="([^"]+)"/.exec(app)?.[1];
if (!css) throw new Error('No stylesheet in dist/index.html: run `vite build` first');
const analytics = /<script[^>]*data-website-id[^>]*><\/script>/.exec(app)?.[0] ?? '';

// Only what the app's code reaches for: Node's own timers and the rest stay as they are.
const window = new Window({ url: 'https://acroca.com/pwagames/' });
for (const name of ['window', 'document', 'navigator', 'localStorage', 'location', 'history']) {
  Object.defineProperty(globalThis, name, { value: window[name], configurable: true });
}
const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const { buildPages } = await server.ssrLoadModule('/src/pages/pages.ts');
  const pages = buildPages({ css, analytics });
  for (const { file, content } of pages) {
    mkdirSync(dirname(dist(file)), { recursive: true });
    writeFileSync(dist(file), content);
  }
  console.log(`${pages.length} pages written to dist/`);
} finally {
  await server.close();
  await window.happyDOM.close();
}
