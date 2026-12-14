// Generates public/og.png, the 1200x630 picture shown when the site is shared, and public/og/daily-<lang>.png,
// the one of a shared daily challenge result (see scripts/pages.mjs). It opens the real menu and borrows a few
// games' icons from it. Run with `npm run og`.
//
// Needs Playwright with Chromium, which is not a dependency of this project:
// install it globally and point NODE_PATH at it (hence `require`, which honours NODE_PATH).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');

const WIDTH = 1200;
const HEIGHT = 630;
// Some thumbnails crop to the middle square and show it very small, so the title is centred
// and only a few icons are drawn, large. The middle three are the ones such a crop keeps.
const SHOWN = ['Nonogram', 'Binairo', 'Queens', 'Sudoku', 'Minesweeper'];

/**
 * The daily challenge's pictures, one per language: what it is, and the dare. Its icons are games that take turns
 * as the challenge, the middle one picked out as today's. No day or game is named: the picture serves every day.
 */
const DAILY = {
  en: { title: 'Daily challenge', line: '<b>Can you beat me?</b> · a different game every day', days: ['', '', 'Today', '', ''] },
  es: { title: 'Reto diario', line: '<b>¿Me ganas?</b> · cada día un juego distinto', days: ['', '', 'Hoy', '', ''] },
};
const DAILY_SHOWN = ['Sudoku', 'Nonogram', 'Queens', 'Binairo', 'Tents'];

const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    colorScheme: 'light',
    locale: 'en',
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('.card-icon svg');
  async function draw(spec, out) {
    await page.reload();
    await page.waitForSelector('.card-icon svg');
    await page.evaluate(({ shown, title, line, days }) => {
      const cards = [...document.querySelectorAll('.card')];
      const icons = shown.map((title) => {
        const card = cards.find((c) => c.querySelector('.card-title').textContent === title);
        if (!card) throw new Error(`No game called ${title} on the menu`);
        return card.querySelector('.card-icon');
      });
      const style = document.createElement('style');
      style.textContent = `
        body > * { display: none !important; }
        body > .og {
          display: flex !important; flex-direction: column; justify-content: space-between;
          align-items: center; text-align: center;
          position: fixed; inset: 0; box-sizing: border-box; padding: 70px 0 76px;
          background: var(--bar); color: var(--bar-fg);
          font-family: Inter, system-ui, sans-serif;
        }
        .og h1 { margin: 0; font-size: 88px; line-height: 1; font-weight: 800; letter-spacing: -0.02em; }
        .og p { margin: 22px 0 0; font-size: 33px; color: #94a3b8; }
        .og p b { color: var(--bar-fg); font-weight: 600; }
        .og .tiles { display: flex; gap: 22px; }
        .og .tile {
          width: 190px; height: 190px; display: grid; place-items: center;
          background: var(--surface); border-radius: 36px;
        }
        .og .card-icon { width: 62%; height: 62%; }
        .og .day { display: flex; flex-direction: column; align-items: center; gap: 14px; font-size: 26px; font-weight: 700; color: #94a3b8; }
        .og .day.today { color: var(--bar-fg); }
        .og .day.today .tile { outline: 8px solid var(--accent); outline-offset: 6px; }
        .og .day:not(.today) .tile { opacity: 0.55; }
      `;
      document.head.append(style);

      const og = document.createElement('div');
      og.className = 'og';
      const head = document.createElement('div');
      const h1 = document.createElement('h1');
      h1.textContent = title;
      const p = document.createElement('p');
      p.innerHTML = line;
      head.append(h1, p);
      const tiles = document.createElement('div');
      tiles.className = 'tiles';
      icons.forEach((icon, i) => {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.append(icon.cloneNode(true));
        if (!days) return tiles.append(tile);
        // A week of challenges, today's in the middle.
        const day = document.createElement('div');
        day.className = `day${i === 2 ? ' today' : ''}`;
        day.append(tile, days[i] || '\u00a0');
        tiles.append(day);
      });
      og.append(head, tiles);
      document.body.append(og);
    }, spec);
    await page.screenshot({ path: fileURLToPath(new URL(`../public/${out}`, import.meta.url)) });
    console.log(`public/${out} written`);
  }

  // No game count: services cache this picture for a long time, and it would go stale.
  await draw({ shown: SHOWN, title: 'Logic Puzzles', line: '<b>No guessing, ever</b> · free and offline' }, 'og.png');
  for (const [lang, text] of Object.entries(DAILY)) await draw({ shown: DAILY_SHOWN, ...text }, `og/daily-${lang}.png`);
} finally {
  await browser.close();
  await server.close();
}
