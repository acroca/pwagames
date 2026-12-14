import { readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const GAMES = readdirSync(new URL('../src/games', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

/** Usage counting is somebody else's server: keep the tests off it. */
test.beforeEach(async ({ page }) => {
  await page.route(/umami/, (route) => route.abort());
});

/** Errors the page logs or throws, apart from the blocked usage script. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|umami/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

const open = async (page: Page, game: string) => {
  await page.goto(`./#/${game}`);
  await expect(page.locator('#board-wrap .board')).toBeVisible({ timeout: 30_000 });
};

/** Makes every generation take at least this long, so a test can act while one is under way. */
const slowGeneration = (page: Page, ms: number) =>
  page.addInitScript((delay) => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
      setTimeout(() => (post as (...a: unknown[]) => void).apply(this, args), delay);
    } as typeof post;
  }, ms);

for (const game of GAMES) {
  test(`${game} opens with a board that fits the screen`, async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, game);
    await expect(page.locator('#loading')).toBeHidden();
    const board = (await page.locator('#board-wrap .board').boundingBox())!;
    const toolbar = (await page.locator('#toolbar').boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(board.x).toBeGreaterThanOrEqual(0);
    expect(board.x + board.width).toBeLessThanOrEqual(width);
    expect(toolbar.y + toolbar.height).toBeLessThanOrEqual(height + 1);
    // And it comes back as it was left.
    const code = await page.locator('#game-meta').textContent();
    await page.reload();
    await expect(page.locator('#board-wrap .board')).toBeVisible();
    expect(await page.locator('#game-meta').textContent()).toBe(code);
    expect(errors).toEqual([]);
  });
}

test('every game is on the menu', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#game-list [data-fav]')).toHaveCount(GAMES.length);
});

test('leaving a game while its puzzle is being created does not leave the next one covered', async ({ page }) => {
  await open(page, 'sudoku');
  await slowGeneration(page, 1500);
  await page.reload();
  await page.evaluate(() => (location.hash = '#/'));
  await page.evaluate(() => (location.hash = '#/binairo'));
  await expect(page.locator('#loading')).toBeVisible();
  await page.evaluate(() => (location.hash = '#/sudoku'));
  await expect(page.locator('.board-sudoku')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  // The board takes taps, and nothing turns up late to cover it.
  const cell = page.locator('.board-sudoku .cell:not(.given)').first();
  await cell.click();
  await expect(cell).toHaveClass(/sel/);
  await page.waitForTimeout(2000);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('.board-sudoku')).toBeVisible();
});

test('a puzzle is still created after an abandoned one was cancelled', async ({ page }) => {
  await slowGeneration(page, 1500);
  await page.goto('./#/binairo');
  await expect(page.locator('#loading')).toBeVisible();
  await page.evaluate(() => (location.hash = '#/'));
  await page.evaluate(() => (location.hash = '#/mosaic'));
  await expect(page.locator('.board-mosaic')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#loading')).toBeHidden();
});

test('the next puzzle is made while this one is played, and used', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  // Counts the puzzles asked of the worker.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const w = window as unknown as { asked: number };
    w.asked = 0;
    Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
      w.asked++;
      (post as (...a: unknown[]) => void).apply(this, args);
    } as typeof post;
  });
  const asked = () => page.evaluate(() => (window as unknown as { asked: number }).asked);
  const seed = () => page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:game:binairo')!).puzzle.seed as number);
  await open(page, 'binairo');
  expect(await asked()).toBe(1);
  const first = await seed();
  await page.locator('.board-binairo .cell:not(.given)').first().click();
  await expect.poll(asked).toBe(2);
  await page.locator('#more').click();
  await page.getByRole('button', { name: 'New puzzle' }).click();
  await expect.poll(seed).not.toBe(first);
  await expect(page.locator('.board-binairo')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  // The new board came from the puzzle made ahead, and no other was asked for: this one is untouched.
  expect(await asked()).toBe(2);
});

test('undoing a restart gives the clock back with the board', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await open(page, 'sudoku');
  const cell = page.locator('.board-sudoku .cell:not(.given)').first();
  await cell.click();
  await page.keyboard.press('5');
  await expect(cell.locator('.val')).toHaveText('5');
  await expect(page.locator('#timer')).toHaveText('0:02', { timeout: 5000 });
  await page.click('#more');
  await page.getByRole('button', { name: 'Restart this puzzle' }).click();
  await expect(cell.locator('.val')).toHaveText('');
  await expect(page.locator('#timer')).toHaveText('0:00');
  await page.click('#undo');
  await expect(cell.locator('.val')).toHaveText('5');
  // Read once, at once: a clock that was left at zero would get there too if given the time.
  const [minutes, seconds] = (await page.locator('#timer').textContent())!.split(':').map(Number);
  expect(minutes * 60 + seconds).toBeGreaterThanOrEqual(2);
});

test('a Sudoku can be solved with the keyboard, and the time is kept', async ({ page }) => {
  await open(page, 'sudoku');
  const { givens, solution } = await page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:game:sudoku')!).puzzle as { givens: number[]; solution: number[] });
  const cells = page.locator('.board-sudoku .cell');
  // A held key repeats, and must not flip its digit on and off.
  const first = givens.findIndex((g) => !g);
  const wrong = String((solution[first] % 9) + 1);
  await cells.nth(first).click();
  await page.keyboard.down(wrong);
  await page.keyboard.down(wrong);
  await page.keyboard.up(wrong);
  await expect(cells.nth(first).locator('.val')).toHaveText(wrong);
  for (let i = 0; i < solution.length; i++) {
    if (givens[i]) continue;
    await cells.nth(i).click();
    await page.keyboard.press(String(solution[i]));
  }
  await expect(page.locator('#status')).toContainText('Solved in');
  await expect(page.locator('.board-sudoku')).toHaveClass(/solved/);
  const best = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('pwagames:best')!)));
  expect(best).toHaveLength(1);
  expect(best[0]).toMatch(/^sudoku:/);
  // Screen readers are told what each cell holds.
  await expect(cells.first()).toHaveAttribute('aria-label', new RegExp(`^Row 1, column 1: ${solution[0]}`));
});

test('the right mouse button flags a Minesweeper cell instead of opening it', async ({ page }) => {
  await open(page, 'minesweeper');
  const cells = page.locator('.board-minesweeper .cell');
  await cells.nth(40).click();
  await expect(page.locator('.board-minesweeper .cell.open').first()).toBeVisible();
  const hidden = page.locator('.board-minesweeper .cell:not(.open)').first();
  await hidden.click({ button: 'right' });
  await expect(hidden).toHaveClass(/flag/);
  await expect(page.locator('.board-minesweeper')).not.toHaveClass(/lost/);
});

test('on a short screen the notes button stands beside the pad, leaving the board its room', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'sudoku');
  const cell = (await page.locator('.board-sudoku .cell').first().boundingBox())!;
  expect(cell.width).toBeGreaterThanOrEqual(30);
  const notes = (await page.locator('.notes-toggle').boundingBox())!;
  const one = (await page.locator('.pad-btn').first().boundingBox())!;
  expect(notes.x + notes.width).toBeLessThanOrEqual(one.x);
  await expect(page.getByRole('button', { name: 'Notes' })).toBeVisible();
});

test('the daily challenge can be solved and its result shared', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  // Day #1, when the challenge is Queens.
  await page.clock.install({ time: new Date(2026, 11, 14, 12) });
  await page.goto('./');
  await page.locator('.daily').click();
  await expect(page.locator('.board-queens')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#game-meta')).toHaveText(/^Daily #\d+$/);
  // One queen short of the solution, with its cell marked: one more tap places it. Edited from the menu, since
  // leaving the game saves it.
  await page.locator('#back').click();
  const seed = await page.evaluate(() => {
    const key = 'pwagames:daily:queens';
    const saved = JSON.parse(localStorage.getItem(key)!);
    const { size, solution } = saved.puzzle;
    const cells = new Array(size * size).fill(0);
    solution.forEach((c: number, r: number) => (cells[r * size + c] = r === 0 ? 1 : 2));
    localStorage.setItem(key, JSON.stringify({ ...saved, state: { cells } }));
    return saved.puzzle.seed;
  });
  await page.locator('.daily').click();
  const last = await page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:daily:queens')!).puzzle.solution[0]);
  await page.locator('.board-queens .cell').nth(last).click();
  await expect(page.locator('#status')).toContainText(/Solved in .*No hints/);
  await page.getByRole('button', { name: 'Share result' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^🧩 Daily challenge #1 · Queens\n⏱️ .* · no hints\nCan you beat me\? .*\/daily\/$/);
  // The link goes straight to today's challenge.
  await page.goto('./daily/');
  await expect(page.locator('#game-meta')).toHaveText(/^Daily #1$/);
  // Back on the menu it shows as done, and the regular Queens game is untouched.
  await page.goto('./');
  await expect(page.locator('.daily.done')).toBeVisible();
  await page.goto('./#/queens');
  await expect(page.locator('.board-queens')).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pwagames:game:queens')!).puzzle.seed)).not.toBe(seed);
});

test('a game’s web page shows its rules and opens the game', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./');
  await page.locator('#pages-link').click();
  await expect(page).toHaveURL(/\/games\/$/);
  await page.getByRole('link', { name: /^Queens/ }).click();
  await expect(page.locator('h1')).toHaveText('Queens');
  await expect(page.locator('.example svg').first()).toBeVisible();
  await page.locator('.page-play').first().click();
  await expect(page.locator('#board-wrap .board')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#game-title')).toHaveText('Queens');
  expect(errors).toEqual([]);
});

test('the games’ web pages lead to today’s challenge, whichever game it is', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 15, 12) });
  await page.goto('./games/queens/');
  await page.locator('#daily .page-play').click();
  await expect(page).toHaveURL(/#\/sudoku\/daily$/);
  await expect(page.locator('.board-sudoku')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#game-meta')).toHaveText(/^Daily #\d+$/);
});
