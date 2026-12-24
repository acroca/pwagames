// Takes the screenshots shown in the READMEs: docs/menu.png and src/games/<game>/screenshot.png, and from each
// game's the picture its web page shows in link previews, public/og/<game>.png.
// Run it after changing how a game or the menu looks. Each game gets the same puzzle every time
// (Math.random is seeded per game) and the clock is frozen, so a picture only changes when the
// game's look does.
//
// Usage: npm run screenshots [-- <game> ...]   (no games: the menu and every game)
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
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

/** The 1200×630 link preview of a game's web page: its icon, name and pitch beside its screenshot. */
async function preview(game, screenshot, out) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', locale: 'en-US', serviceWorkers: 'block' });
  try {
    await context.route(/umami/, (route) => route.abort());
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector('.card-icon svg');
    const shot = `data:image/png;base64,${readFileSync(screenshot).toString('base64')}`;
    await page.evaluate(
      async ({ id, shot }) => {
        const { GAMES } = await import(new URL('src/games/registry.ts', location.href).href);
        const game = GAMES.find((g) => g.id === id);
        const style = document.createElement('style');
        style.textContent = `
          body > * { display: none !important; }
          body > .og {
            display: flex !important; align-items: center; gap: 64px;
            position: fixed; inset: 0; box-sizing: border-box; padding: 0 64px 0 72px;
            background: var(--bar); color: var(--bar-fg); font-family: Inter, system-ui, sans-serif;
          }
          .og .text { flex: 1; display: flex; flex-direction: column; gap: 22px; }
          .og .tile { width: 128px; height: 128px; display: grid; place-items: center; background: var(--surface); color: var(--accent); border-radius: 30px; }
          .og .tile svg { width: 64%; height: 64%; }
          .og h1 { margin: 6px 0 0; font-size: 80px; line-height: 1; font-weight: 800; letter-spacing: -0.02em; }
          .og .aka { margin: -8px 0 0; font-size: 34px; color: #94a3b8; }
          .og .blurb { margin: 0; font-size: 34px; line-height: 1.3; }
          .og .site { margin: 8px 0 0; font-size: 26px; color: #94a3b8; }
          .og .site b { color: var(--bar-fg); }
          .og img { width: 336px; border-radius: 28px; box-shadow: 0 18px 50px rgb(0 0 0 / 0.5); }
        `;
        document.head.append(style);
        const og = document.createElement('div');
        og.className = 'og';
        const text = document.createElement('div');
        text.className = 'text';
        const add = (tag, cls, content) => {
          const node = document.createElement(tag);
          node.className = cls;
          node.innerHTML = content;
          text.append(node);
        };
        add('div', 'tile', game.icon);
        add('h1', '', game.title);
        if (game.aka) add('p', 'aka', game.aka.join(' · '));
        add('p', 'blurb', game.blurb);
        add('p', 'site', '<b>Logic Puzzles</b> · free, no ads, no guessing');
        const img = document.createElement('img');
        img.src = shot;
        og.append(text, img);
        document.body.append(og);
        await img.decode();
      },
      { id: game, shot },
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out, animations: 'disabled' });
    console.log(out.replace(path('.'), ''));
  } finally {
    await context.close();
  }
}

try {
  mkdirSync(path('public/og'), { recursive: true });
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
    await preview(game, path(`src/games/${game}/screenshot.png`), path(`public/og/${game}.png`));
  }
} finally {
  await browser.close();
  await server.close();
}
