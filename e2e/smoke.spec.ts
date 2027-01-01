import { readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { WHITE } from '../src/games/lightup/logic';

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
  await expect(page.locator('#share-sheet .qr')).toBeVisible();
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible();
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

test('sharing the app shows a QR code and sends the link', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => void ((window as any).shared = data) }),
  );
  await page.goto('./');
  await page.locator('#share-btn').click();
  await expect(page.locator('#share-sheet .qr')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Send…' }).click();
  await expect(page.locator('#share-sheet')).toBeHidden();
  expect(await page.evaluate(() => (window as any).shared.url)).toBe(page.url().replace(/#.*/, ''));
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

const saved = (page: Page, game: string) => page.evaluate((id) => JSON.parse(localStorage.getItem(`pwagames:game:${id}`)!), game);

/** Drags with the mouse over cells of a board, by index. */
const drag = async (page: Page, board: string, path: number[]) => {
  for (const [k, i] of path.entries()) {
    const box = (await page.locator(`${board} [data-i="${i}"]`).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    if (k === 0) await page.mouse.down();
  }
  await page.mouse.up();
};

test('a game starts on an easy puzzle, until one has been solved', async ({ page }) => {
  await open(page, 'queens');
  expect((await saved(page, 'queens')).variant).toBe('7e');
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.removeItem('pwagames:game:queens');
    localStorage.setItem('pwagames:best', JSON.stringify({ 'queens:7e': 60000 }));
  });
  await page.reload();
  await open(page, 'queens');
  expect((await saved(page, 'queens')).variant).toBe('8');
});

test('a drag fills empty squares only, and a drag of bulbs leaves dots', async ({ page }) => {
  await open(page, 'lightup');
  const { size, clues } = (await saved(page, 'lightup')).puzzle as { size: number; clues: number[] };
  // Three squares in a row with no wall among them.
  const at = clues.findIndex((_, i) => i % size < size - 2 && [i, i + 1, i + 2].every((j) => clues[j] === WHITE));
  const cells = async () => ((await saved(page, 'lightup')).state.cells as number[]).slice(at, at + 3);
  await page.locator(`.board-lightup [data-i="${at + 1}"]`).click();
  expect(await cells()).toEqual([0, 1, 0]);
  await drag(page, '.board-lightup', [at, at + 1, at + 2]);
  expect(await cells()).toEqual([2, 1, 2]);
  // One stroke, one step back.
  await page.click('#undo');
  expect(await cells()).toEqual([0, 1, 0]);
});

test('the goal stands under the board, and a full board that is wrong says so', async ({ page }) => {
  await open(page, 'binairo');
  const status = page.locator('#status');
  await expect(status).toHaveText(/^As many 0s as 1s in every line, never three together/);
  await page.locator('#back').click();
  await page.evaluate(() => {
    const key = 'pwagames:game:binairo';
    const save = JSON.parse(localStorage.getItem(key)!);
    const { givens, solution } = save.puzzle;
    const cells = [...solution];
    const free = givens.findIndex((g: number) => g < 0);
    cells[free] = 1 - cells[free];
    localStorage.setItem(key, JSON.stringify({ ...save, state: { cells } }));
  });
  await open(page, 'binairo');
  await expect(status).toHaveText('It’s complete, but something doesn’t fit. Try Check.');
  await page.click('#check');
  await expect(status).toHaveText('1 mistake found');
  await expect(status).toHaveText('It’s complete, but something doesn’t fit. Try Check.', { timeout: 5000 });
});

test('a number tapped with no square picked explains itself, and the pad fits a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => localStorage.setItem('pwagames:best', JSON.stringify({ 'skyscrapers:5': 1 })));
  await open(page, 'skyscrapers');
  await page.click('#more');
  await page.getByRole('radio', { name: '6×6' }).click();
  await page.getByRole('button', { name: 'New puzzle' }).click();
  await expect(page.locator('.board-skyscrapers .cell')).not.toHaveCount(0);
  await expect(page.locator('.pad-btn')).toHaveCount(7);
  const erase = (await page.locator('.pad-erase').boundingBox())!;
  expect(erase.x + erase.width).toBeLessThanOrEqual(360);
  await page.locator('.pad-btn').first().click();
  await expect(page.locator('#status')).toHaveText('Tap a square first.');
  // Asking twice doesn't leave the message there for good.
  await page.locator('.pad-btn').first().click();
  await expect(page.locator('#status')).toHaveClass(/aim/, { timeout: 5000 });
});

test('following Hint clears a Take Ten sheet, also after leaving the stored way', async ({ page }) => {
  await open(page, 'taketen');
  const at = (i: string | number) => page.locator(`#board-wrap [data-i="${i}"]`);
  const { puzzle } = await saved(page, 'taketen');
  const cells: number[] = puzzle.cells;
  // Two neighbours that pair up, other than the pair the stored way starts with.
  const first = [...puzzle.solution[0]].sort((a: number, b: number) => a - b).join();
  const a = cells.findIndex((v, i) => i % 9 < 8 && (v === cells[i + 1] || v + cells[i + 1] === 10) && `${i},${i + 1}` !== first);
  await at(a).click();
  await at(a + 1).click();
  for (let left = cells.length / 2 - 1; left > 0; left--) {
    await page.getByRole('button', { name: 'Hint' }).click();
    const pair = await page.locator('#board-wrap .hinted').evaluateAll((els) => els.map((x) => (x as HTMLElement).dataset.i!));
    expect(pair).toHaveLength(2);
    for (const i of pair) await at(i).click();
  }
  await expect(page.locator('#board-wrap .cell:not(.gone):not(.blank)')).toHaveCount(0);
});

test('two taps place a bridge, a domino or a note that none goes there', async ({ page }) => {
  await open(page, 'bridges');
  const { puzzle: b } = await saved(page, 'bridges');
  const [one, other] = b.edges[0];
  await page.locator('.board-bridges .island').nth(one).click();
  await expect(page.locator('.board-bridges .island').nth(one)).toHaveClass(/picked/);
  await page.locator('.board-bridges .island').nth(other).click();
  expect((await saved(page, 'bridges')).state.bridges[0]).toBe(1);

  await open(page, 'dominosa');
  const cells = page.locator('.board-dominosa .cell');
  const { puzzle: d } = await saved(page, 'dominosa');
  const edge = (x: number, y: number) => d.edges.findIndex(([a, c]: [number, number]) => a === x && c === y);
  await cells.nth(0).click();
  await cells.nth(1).click();
  await expect(cells.nth(1)).toHaveClass(/placed/);
  const box = (await cells.nth(3).boundingBox())!;
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
  const { edges } = (await saved(page, 'dominosa')).state;
  expect([edges[edge(0, 1)], edges[edge(3, 4)]]).toEqual([1, 2]);
});

test('a Numberlink path is drawn as a line, taken back by going back, and cleared from its number', async ({ page }) => {
  await open(page, 'numberlink');
  const { puzzle } = await saved(page, 'numberlink');
  const n: number = puzzle.size;
  const { ends } = puzzle;
  const at = async (i: number): Promise<[number, number]> => {
    const box = (await page.locator('.board-numberlink .cell').nth(i).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  // A number with two free squares after it, across or down, neither of them beside its other number: a finished path
  // gets its whole line.
  const far = (i: number, j: number) => ends.every((v: number, e: number) => e === i || v !== ends[i] || Math.abs(Math.floor(e / n) - Math.floor(j / n)) + Math.abs((e % n) - (j % n)) > 1);
  const start = (i: number, step: number) =>
    ends[i] && [1, 2].every((k) => ends[i + k * step] === 0 && (step > 1 || (i % n) + k < n) && far(i, i + k * step));
  const step = [1, n].find((by) => ends.some((_: number, i: number) => start(i, by)))!;
  const i: number = ends.findIndex((_: number, j: number) => start(j, step));
  const lines = page.locator('.board-numberlink .paths line');
  await page.mouse.move(...(await at(i)));
  await page.mouse.down();
  await page.mouse.move(...(await at(i + 2 * step)), { steps: 8 });
  await expect(lines).toHaveCount(2);
  await page.mouse.move(...(await at(i + step)), { steps: 4 });
  await expect(lines).toHaveCount(1);
  await page.mouse.up();
  expect((await saved(page, 'numberlink')).state.cells[i + step]).toBe(ends[i]);
  await page.mouse.click(...(await at(i)));
  await expect(lines).toHaveCount(0);
  expect((await saved(page, 'numberlink')).state.cells).toEqual(ends);
});

test('a lost Minesweeper game can go one step back or start over, without a best time', async ({ page }) => {
  await open(page, 'minesweeper');
  const cells = page.locator('.board-minesweeper .cell');
  await page.getByRole('button', { name: 'Flag' }).click();
  // The first tap opens, whichever tool is chosen.
  await cells.nth(40).click();
  await expect(cells.nth(40)).toHaveClass(/open/);
  await page.getByRole('button', { name: 'Open' }).click();
  const { puzzle } = await saved(page, 'minesweeper');
  const mines: boolean[] = puzzle.mines;
  await cells.nth(mines.indexOf(true)).click();
  await expect(page.locator('.board-minesweeper')).toHaveClass(/lost/);
  await page.getByRole('button', { name: 'Step back' }).click();
  await expect(page.locator('.board-minesweeper')).not.toHaveClass(/lost/);
  // Nor does starting the same board over make for one, now that its mines have been seen.
  await cells.nth(mines.indexOf(true)).click();
  await page.getByRole('button', { name: 'Retry board' }).click();
  for (const [i, mine] of mines.entries()) if (!mine && !(await cells.nth(i).getAttribute('class'))!.includes('open')) await cells.nth(i).click();
  await expect(page.locator('#board-wrap .board')).toHaveClass(/solved/);
  expect(await page.evaluate(() => localStorage.getItem('pwagames:best'))).toBeNull();
});

test('the water the app puts round a ship goes away with it, and a drag draws a straight ship', async ({ page }) => {
  await open(page, 'battleships');
  const { puzzle } = await saved(page, 'battleships');
  const n: number = puzzle.size;
  // A revealed square stays, and says why.
  const given = page.locator('#board-wrap .cell.given').first();
  const was = await given.getAttribute('class');
  await given.click();
  await expect(page.getByText('it can’t be changed')).toBeVisible();
  expect(await given.getAttribute('class')).toBe(was);
  // With nothing revealed, so that whatever puzzle comes up there is room for a ship.
  await page.locator('#back').click();
  await page.evaluate(() => {
    const key = 'pwagames:game:battleships';
    const old = JSON.parse(localStorage.getItem(key)!);
    const none = old.puzzle.givens.map(() => 0);
    localStorage.setItem(key, JSON.stringify({ ...old, puzzle: { ...old.puzzle, givens: none }, state: { cells: none } }));
  });
  await open(page, 'battleships');
  const at = (i: number) => page.locator(`#board-wrap [data-i="${i}"]`);
  const look = () => page.locator('#board-wrap [data-i]').evaluateAll((all) => all.map((c) => (c.classList.contains('is-ship') ? 2 : c.classList.contains('is-water') ? 1 : 0)));
  const before = await look();
  expect(before.every((v) => v === 0)).toBe(true);
  const i = n + 1;
  await at(i).click();
  await at(i).click();
  await expect(at(i)).toHaveClass(/is-ship/);
  await expect(at(i + n + 1)).toHaveClass(/is-water/);
  // The finger strays into the row below on its way.
  const spot = async (k: number) => {
    const b = (await at(k).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2] as const;
  };
  await page.mouse.move(...(await spot(i)));
  await page.mouse.down();
  await page.mouse.move(...(await spot(i + 1)));
  await page.mouse.move(...(await spot(i + n + 2)));
  await page.mouse.up();
  const { cells } = (await saved(page, 'battleships')).state;
  expect(cells).toEqual(before.map((_, k) => (k >= i && k <= i + 2 ? 2 : 0)));
  for (const k of [i, i + 1, i + 2]) await at(k).click();
  expect((await saved(page, 'battleships')).state.cells).toEqual(before);
  expect(await look()).toEqual(before);
});

/** Reopens a game with other things on its board. */
const reopen = async (page: Page, game: string, state: object) => {
  await page.locator('#back').click();
  await page.evaluate(([id, next]) => {
    const key = `pwagames:game:${id}`;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), state: next }));
  }, [game, state] as const);
  await open(page, game);
};

test('a square that breaks a rule on its own turns red without asking', async ({ page }) => {
  await open(page, 'tents');
  const { puzzle: camp } = await saved(page, 'tents');
  const beside = (n: number, i: number) => [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < n * n);
  const astray = camp.trees.findIndex((tree: boolean, i: number) => !tree && !beside(camp.size, i).some((j) => camp.trees[j]));
  await reopen(page, 'tents', { cells: camp.trees.map((_: boolean, i: number) => (i === astray ? 1 : 0)) });
  await expect(page.locator('.board-tents .cell.clash')).toHaveCount(1);
  await page.goto('./');

  await open(page, 'norinori');
  const { puzzle: tiles } = await saved(page, 'norinori');
  const cells = new Array(tiles.size ** 2).fill(0);
  [cells[0], cells[1], cells[tiles.size]] = [1, 2, 2];
  await reopen(page, 'norinori', { cells });
  await expect(page.locator('.board-norinori .cell.clash')).toHaveCount(1);
  await page.goto('./');

  await open(page, 'nurikabe');
  const { puzzle: isles } = await saved(page, 'nurikabe');
  await reopen(page, 'nurikabe', { cells: isles.clues.map((v: number) => (v ? 0 : 2)) });
  await expect(page.locator('.board-nurikabe .cell.clue:not(.clash)')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText('It’s complete, but something doesn’t fit. Try Check.');
});

test('Norinori dots what the shaded squares rule out, and takes the dots away with them', async ({ page }) => {
  await open(page, 'norinori');
  const { size: n, regions } = (await saved(page, 'norinori')).puzzle;
  const at = (i: number) => page.locator(`.board-norinori [data-i="${i}"]`);
  const auto = page.locator('.board-norinori .cell.auto');
  await at(0).click();
  await expect(auto).toHaveCount(0);
  await at(1).click();
  // The two are drawn as one piece.
  await expect(at(0)).toHaveClass(/join-right/);
  await expect(at(1)).toHaveClass(/join-left/);
  // Below the domino, at least, and the whole region when both halves are in it.
  await expect(at(n)).toHaveClass(/auto/);
  await expect(at(n + 1)).toHaveClass(/auto/);
  if (regions[0] === regions[1]) await expect(page.locator(`.board-norinori .rg-${regions[0]}:not(.auto)`)).toHaveCount(2);
  expect((await saved(page, 'norinori')).state.cells.filter(Boolean)).toEqual([1, 1]);
  // Tapping one shades it; going round to empty brings the automatic dot back.
  await at(n).click();
  await expect(at(n)).toHaveClass(/shaded/);
  await at(n).click();
  await at(n).click();
  await expect(at(n)).toHaveClass(/auto/);
  await at(1).click();
  await at(1).click();
  await expect(auto).toHaveCount(0);
});

test('a board that can’t be finished says why', async ({ page }) => {
  await open(page, 'queens');
  const { puzzle } = await saved(page, 'queens');
  await reopen(page, 'queens', { cells: new Array(puzzle.size ** 2).fill(1) });
  await expect(page.locator('#status')).toHaveText('There’s no room left for every queen. Try Check.');
  await page.goto('./');

  await open(page, 'slitherlink');
  const { puzzle: field, state } = await saved(page, 'slitherlink');
  const n: number = field.size;
  const h = n * (n + 1);
  const edges = state.edges.map(() => 0);
  // Round the first and the last square.
  for (const [r, c] of [[0, 0], [n - 1, n - 1]]) {
    for (const e of [r * n + c, (r + 1) * n + c, h + r * (n + 1) + c, h + r * (n + 1) + c + 1]) edges[e] = 1;
  }
  await reopen(page, 'slitherlink', { edges });
  await expect(page.locator('#status')).toHaveText('There is more than one loop, and there must be just one.');
});

test('tapping a Kakuro clue shows its run and what fits it', async ({ page }) => {
  await open(page, 'kakuro');
  const { puzzle } = await saved(page, 'kakuro');
  const clue = puzzle.across.findIndex((v: number, i: number) => v > 0 && !puzzle.down[i]);
  await page.locator('.board-kakuro .cell').nth(clue).click();
  await expect(page.locator('.combos')).toContainText('→');
  await expect(page.locator('.board-kakuro .cell.rel')).not.toHaveCount(0);
  await page.locator('.board-kakuro .cell').nth(clue + 1).click();
  await expect(page.locator('.board-kakuro .cell.sel')).toHaveCount(1);
});
