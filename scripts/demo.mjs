// Records docs/demo.gif, the short clip at the top of the main README: a Queens puzzle being solved.
// Like the screenshots, it plays the same puzzle every time (Math.random is seeded), so it only changes
// when the game looks different. Needs ffmpeg. Run with `npm run demo`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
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
const videos = mkdtempSync(join(tmpdir(), 'demo-'));
let start = 0;
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    locale: 'en-US',
    serviceWorkers: 'block',
    recordVideo: { dir: videos, size: { width: WIDTH * 2, height: HEIGHT * 2 } },
  });
  await context.route(/umami/, (route) => route.abort());
  const page = await context.newPage();
  const began = Date.now();
  await page.addInitScript(seedRandom, 2026);
  await page.goto(server.resolvedUrls.local[0] + '#/queens');
  await page.waitForSelector('#board-wrap .board', { state: 'visible', timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  // The clip starts once the board is up.
  start = (Date.now() - began) / 1000 + 0.3;
  await page.waitForTimeout(1200);

  const { size, regions, solution } = await page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:game:queens')).puzzle);
  const regionSize = (r) => regions.filter((g) => g === r).length;
  // Smallest regions first, as a person would start.
  const queens = solution.map((c, r) => ({ r, c, region: regions[r * size + c] })).sort((a, b) => regionSize(a.region) - regionSize(b.region));
  const cell = (r, c) => page.locator(`[aria-label^="Row ${r + 1}, column ${c + 1},"]`);
  for (const { r, c } of queens) {
    const target = cell(r, c);
    await target.click();
    await page.waitForTimeout(220);
    await target.click();
    await page.waitForTimeout(650);
  }
  await page.waitForTimeout(2500);
  await context.close();

  const video = join(videos, readdirSync(videos).find((f) => f.endsWith('.webm')));
  const filters = `fps=12,scale=360:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(start), '-i', video, '-vf', filters, '-loop', '0', out]);
  console.log('docs/demo.gif written');
} finally {
  await browser.close();
  await server.close();
  rmSync(videos, { recursive: true, force: true });
}
