// Takes the screenshots shown in the READMEs: docs/menu.png and src/games/<game>/screenshot.png.
// Run with `npm run screenshots`; CI runs it on every pull request that touches the app and commits
// whatever changed. Each game gets the same puzzle every time (Math.random is seeded per game), and
// the clock is frozen, so a picture only changes when the game's look does.
//
// Usage: npm run screenshots [-- <game> ...]   (no games: the menu and every game)
import { mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));
const all = readdirSync(new URL('src/games/', root), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const asked = process.argv.slice(2);
const games = asked.length ? asked : all;
for (const g of games) if (!all.includes(g)) throw new Error(`No game called ${g}`);

// A frozen moment: the clock (so timers read 0:00) and the menu's "NEW" badges follow it.
const NOW = new Date('2026-12-14T12:00:00Z').getTime();

/** Replaces Math.random with a PRNG seeded from `seed`, before any of the app runs. */
function seedRandom(seed) {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

const server = await createServer({ root: path('.'), server: { port: 0 }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();

async function shoot(name, hashRoute, ready, out) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 664 },
    deviceScaleFactor: 3,
    hasTouch: true,
    colorScheme: 'light',
    locale: 'en-US',
    serviceWorkers: 'block',
  });
  try {
    await context.route(/umami/, (route) => route.abort());
    const page = await context.newPage();
    await page.clock.install({ time: NOW });
    await page.clock.pauseAt(NOW);
    await page.addInitScript(seedRandom, hash(name));
    await page.goto(url + hashRoute);
    await ready(page);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out, animations: 'disabled', caret: 'hide' });
    console.log(out.replace(path('.'), ''));
  } finally {
    await context.close();
  }
}

try {
  if (!asked.length) {
    mkdirSync(path('docs'), { recursive: true });
    await shoot('menu', '', (page) => page.waitForSelector('.card-icon svg'), path('docs/menu.png'));
  }
  for (const game of games) {
    await shoot(
      game,
      `#/${game}`,
      async (page) => {
        await page.waitForSelector('#board-wrap .board', { state: 'visible', timeout: 60_000 });
        await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
      },
      path(`src/games/${game}/screenshot.png`),
    );
  }
} finally {
  await browser.close();
  await server.close();
}
