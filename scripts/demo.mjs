// Records docs/demo.gif, the short clip at the top of the main README: a Queens puzzle being solved.
// Like the screenshots, it plays the same puzzle every time (Math.random is seeded), so it only changes
// when the game looks different. Needs ffmpeg. Run with `npm run demo`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = new URL('../', import.meta.url);
const out = fileURLToPath(new URL('docs/demo.gif', root));
const WIDTH = 390;
const HEIGHT = 664;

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

const server = await createServer({ root: fileURLToPath(root), server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const frames = mkdtempSync(join(tmpdir(), 'demo-'));
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    locale: 'en-US',
    serviceWorkers: 'block',
  });
  await context.route(/umami/, (route) => route.abort());
  const page = await context.newPage();
  await page.addInitScript(seedRandom, 2026);
  await page.goto(server.resolvedUrls.local[0] + '#/queens');
  await page.waitForSelector('#board-wrap .board', { state: 'visible', timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  // A screenshot per step, each shown for its own time: sharp at any size, unlike a screen recording.
  const shown = [];
  const frame = async (seconds) => {
    const file = join(frames, `${String(shown.length).padStart(3, '0')}.png`);
    await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
    shown.push({ file, seconds });
  };
  await frame(1.2);

  const { size, regions, solution } = await page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:game:queens')).puzzle);
  const regionSize = (r) => regions.filter((g) => g === r).length;
  // Smallest regions first, as a person would start.
  const queens = solution.map((c, r) => ({ r, c, region: regions[r * size + c] })).sort((a, b) => regionSize(a.region) - regionSize(b.region));
  const cell = (r, c) => page.locator(`[aria-label^="Row ${r + 1}, column ${c + 1},"]`);
  for (const { r, c } of queens) {
    const target = cell(r, c);
    await target.click();
    await frame(0.25);
    await target.click();
    await page.waitForTimeout(100);
    await frame(0.6);
  }
  // Let the win message settle, then hold on it.
  await page.waitForTimeout(800);
  await frame(3.5);
  await context.close();

  // ffmpeg's concat list: each frame with how long it stays, the last one repeated as the format asks.
  const list = shown.map(({ file, seconds }) => `file '${file}'\nduration ${seconds}`).join('\n') + `\nfile '${shown.at(-1).file}'\n`;
  writeFileSync(join(frames, 'list.txt'), list);
  const filters = `scale=${WIDTH * 1.5}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(frames, 'list.txt'), '-vf', filters, '-loop', '0', out]);
  console.log('docs/demo.gif written');
} finally {
  await browser.close();
  await server.close();
  rmSync(frames, { recursive: true, force: true });
}
