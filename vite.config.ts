import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the project at https://<user>.github.io/<repo>/, while Cloudflare's
// pull request previews (built with WORKERS_CI set) are served from the root of their own host.
const base = process.env.BASE_PATH ?? (process.env.WORKERS_CI ? '/' : '/pwagames/');

/**
 * A file from public/ with a hash of its content as `?v=`. Phones, browsers and link previews
 * cache icons and the share picture by URL for a long time; this gives a changed file a new one.
 */
function versioned(file: string): string {
  const hash = createHash('sha256').update(readFileSync(new URL(`./public/${file}`, import.meta.url)));
  return `${file}?v=${hash.digest('hex').slice(0, 8)}`;
}

/**
 * The build's version, as in "2026.12.10 (1be2ba9)": the day of the commit being built and its
 * short hash. It needs no bumping or tagging, and tells exactly which build someone is running.
 */
function version(): string {
  const day = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '.');
  try {
    const [seconds, hash] = execSync('git log -1 --format=%ct,%h', { encoding: 'utf8' }).trim().split(',');
    return `${day(new Date(Number(seconds) * 1000))} (${hash})`;
  } catch {
    // Built outside a git checkout: the day of the build is the best there is.
    return day(new Date());
  }
}

/**
 * The README screenshots the manifest offers to install prompts and app stores, as `[file, label]`. The build
 * copies them to screenshots/, under a hash of their content like the icons, so nothing is kept twice in git.
 */
const SCREENSHOTS = [
  ['docs/menu.png', 'All the games'],
  ['src/games/queens/screenshot.png', 'Queens'],
  ['src/games/nonogram/screenshot.png', 'Nonogram'],
  ['src/games/sudoku/screenshot.png', 'Sudoku'],
  ['src/games/minesweeper/screenshot.png', 'Minesweeper without guessing'],
].map(([file, label]) => {
  const data = readFileSync(new URL(`./${file}`, import.meta.url));
  // A game's is named after its folder: src/games/queens/screenshot.png becomes screenshots/queens.png.
  const name = `screenshots/${file.startsWith('src/games/') ? file.split('/').at(-2) : file.split('/').at(-1)!.replace('.png', '')}.png`;
  return { data, label, name, src: `${name}?v=${createHash('sha256').update(data).digest('hex').slice(0, 8)}` };
});

/** Games the installed app's icon offers straight away (long press on Android, right click on a computer). */
const SHORTCUTS = [
  ['queens', 'Queens'],
  ['sudoku', 'Sudoku'],
  ['nonogram', 'Nonogram'],
  ['minesweeper', 'Minesweeper'],
];

/** Pictures that index.html links to. */
const HTML_PICTURES = ['favicon.svg', 'apple-touch-icon.png', 'og.png'];

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(version()) },
  plugins: [
    {
      name: 'version-pictures',
      transformIndexHtml: (html) =>
        HTML_PICTURES.reduce((out, file) => out.replaceAll(`/${file}"`, `/${versioned(file)}"`), html),
    },
    {
      name: 'manifest-screenshots',
      apply: 'build',
      generateBundle() {
        for (const { name, data } of SCREENSHOTS) this.emitFile({ type: 'asset', fileName: name, source: data });
      },
    },
    VitePWA({
      // The page decides when to switch to a new version (see main.ts): never in the middle of a puzzle.
      registerType: 'prompt',
      manifest: {
        // The same as start_url, which stood for it until now: changing it would make installs look like another app.
        id: base,
        name: 'Logic Puzzles',
        short_name: 'Puzzles',
        description: 'Logic puzzle games. Every puzzle has a unique solution you can reach without guessing.',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['games', 'entertainment', 'education'],
        icons: [
          { src: versioned('pwa-192x192.png'), sizes: '192x192', type: 'image/png' },
          { src: versioned('pwa-512x512.png'), sizes: '512x512', type: 'image/png' },
          { src: versioned('maskable-512x512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: SCREENSHOTS.map(({ src, label }) => ({ src, sizes: '1170x1992', type: 'image/png', form_factor: 'narrow', label })), // the size scripts/screenshots.mjs takes them at,
        shortcuts: SHORTCUTS.map(([id, name]) => ({
          name,
          url: `./#/${id}`,
          icons: [{ src: versioned('pwa-192x192.png'), sizes: '192x192', type: 'image/png' }],
        })),
      },
      workbox: {
        // A first visit is served from the cache straight away, as it was when updates applied themselves.
        clientsClaim: true,
        // Lets the app's pages from before updates waited for the menu take the new version (see the file).
        importScripts: ['sw-legacy.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // Only link previews, install prompts and stores fetch these pictures; the app never shows them. The service
        // worker keeps the script it imports itself.
        globIgnores: ['og.png', 'og/**', 'screenshots/**', 'sw-legacy.js'],
        // The games' web pages and the daily challenge's link (scripts/pages.mjs) are pages of their own, not routes of the app.
        navigateFallbackDenylist: [/\/(games|es\/juegos|daily|es\/reto-diario)\//],
        // Serve the versioned pictures from the precache, which stores them without `?v=`.
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
