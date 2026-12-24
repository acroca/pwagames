/**
 * Take Ten: a sheet of digits read like text, nine to a line. Two numbers can be crossed out together when they are
 * equal or add up to 10 and nothing but crossed-out numbers lies between them: along a column, along a diagonal, or
 * in reading order (so the end of one line continues at the start of the next). A line with every number crossed out
 * disappears. The aim is to cross out everything.
 *
 * Unlike the other games there is no single solution to find. Instead every generated sheet is built backwards from
 * a full sequence of moves, so it can always be cleared without adding numbers. The difficulty is how forgiving the
 * sheet is: how many pairs it shows from the start, and how likely taking pairs without thought is to leave numbers
 * that no longer have a partner.
 */
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, randInt, type Rng } from '../../core/rng';

export const COLS = 9;

export interface TakeTenPuzzle {
  /** Number of full lines at the start. */
  rows: number;
  /** Row-major digits 1..9. */
  cells: number[];
  /**
   * One way to clear the sheet: the pair to cross out at each step, as positions in the sheet as it is at that step
   * (cleared lines having been dropped).
   */
  solution: [number, number][];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '4', label: '4 rows' },
  { id: '6', label: '6 rows' },
  { id: '8', label: '8 rows' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/**
 * A sheet in play is a row-major list of numbers: positive while still there, negated once crossed out. The last
 * line may be shorter than the others.
 */
export type Sheet = number[];

export const isLive = (cells: Sheet, i: number) => cells[i] > 0;

export const remaining = (cells: Sheet) => cells.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

export const matches = (a: number, b: number) => a === b || a + b === 10;

/** Steps to the next square along each line a pair can lie on: reading order, column and the two diagonals. */
const STEPS = [1, COLS, COLS + 1, COLS - 1];

/** The first number still on the sheet after `a` in direction `step`, or -1. */
function nextLive(cells: Sheet, a: number, step: number): number {
  const dc = step === 1 ? 0 : step - COLS;
  let col = a % COLS;
  for (let i = a + step; i < cells.length; i += step) {
    if (step !== 1) {
      col += dc;
      if (col < 0 || col >= COLS) return -1;
    }
    if (cells[i] > 0) return i;
  }
  return -1;
}

/** The numbers after `a` that it has a clear line to, whatever their values. */
export function partners(cells: Sheet, a: number): number[] {
  const out: number[] = [];
  if (!isLive(cells, a)) return out;
  for (const step of STEPS) {
    const b = nextLive(cells, a, step);
    if (b >= 0 && !out.includes(b)) out.push(b);
  }
  return out;
}

/** Whether the numbers at `a` and `b` have a clear line between them. */
export function linked(cells: Sheet, a: number, b: number): boolean {
  if (a === b) return false;
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return partners(cells, lo).includes(hi);
}

/** Whether `a` and `b` can be crossed out together. */
export function canPair(cells: Sheet, a: number, b: number): boolean {
  return isLive(cells, a) && isLive(cells, b) && matches(cells[a], cells[b]) && linked(cells, a, b);
}

/** Drops every line that has nothing left on it. */
function dropClearedRows(cells: Sheet): Sheet {
  const out: Sheet = [];
  for (let start = 0; start < cells.length; start += COLS) {
    const row = cells.slice(start, start + COLS);
    if (row.some((v) => v > 0)) out.push(...row);
  }
  return out;
}

/** The sheet after crossing out `a` and `b`. Does not check that the move is legal. */
export function clearPair(cells: Sheet, a: number, b: number): Sheet {
  const next = cells.slice();
  next[a] = -Math.abs(next[a]);
  next[b] = -Math.abs(next[b]);
  return dropClearedRows(next);
}

/** The sheet after copying every number still on it to the end, in reading order. */
export function addNumbers(cells: Sheet): Sheet {
  return cells.concat(cells.filter((v) => v > 0));
}

/** Every pair that can be crossed out on a sheet right now. */
export function openPairs(cells: Sheet): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 0; a < cells.length; a++) {
    for (const b of partners(cells, a)) if (matches(cells[a], cells[b])) out.push([a, b]);
  }
  return out;
}

/** Some pair that can be crossed out, or null when there is none. */
export function findPair(cells: Sheet): [number, number] | null {
  for (let a = 0; a < cells.length; a++) {
    for (const b of partners(cells, a)) if (matches(cells[a], cells[b])) return [a, b];
  }
  return null;
}

/** Whether numbers are left but none can be paired: the only time more numbers may be added. */
export const isStuck = (cells: Sheet): boolean => remaining(cells) > 0 && !findPair(cells);

/** Plays `moves` from a fresh sheet; returns the final sheet, or null if a move was illegal. */
export function replay(start: Sheet, moves: [number, number][]): Sheet | null {
  let cells = start.slice();
  for (const [a, b] of moves) {
    if (!canPair(cells, a, b)) return null;
    cells = clearPair(cells, a, b);
  }
  return cells;
}

/** How many pairs can be crossed out on a sheet right now. */
export const countPairs = (cells: Sheet): number => openPairs(cells).length;

/**
 * Plays a sheet without thought, crossing out any open pair at random until none is left, and returns how many
 * numbers are stranded (0 when the sheet was cleared).
 */
export function playCarelessly(start: Sheet, rng: Rng): number {
  let cells = start;
  for (;;) {
    const pairs = openPairs(cells);
    if (!pairs.length) return remaining(cells);
    const [a, b] = pairs[randInt(rng, pairs.length)];
    cells = clearPair(cells, a, b);
  }
}

/** Sheets kept at each step of a search for a way to clear one, tried in turn: wider finds more and takes longer. */
const BEAMS = [10, 40, 120];

/**
 * A way to clear a sheet without adding numbers, or null when none was found within `budget` ms. Every pair takes two
 * numbers away, so the search goes step by step and keeps the sheets with most open pairs, those being the furthest
 * from getting stuck.
 */
export function clearingMoves(start: Sheet, budget: number): [number, number][] | null {
  interface Step {
    cells: Sheet;
    pairs: [number, number][];
    prev: Step | null;
    move: [number, number];
  }
  const until = performance.now() + budget;
  for (const width of BEAMS) {
    let beam: Step[] = [{ cells: start, pairs: openPairs(start), prev: null, move: [-1, -1] }];
    while (beam.length) {
      const next = new Map<string, Step>();
      for (const step of beam) {
        if (performance.now() > until) return null;
        for (const move of step.pairs) {
          const cells = clearPair(step.cells, ...move);
          if (!cells.length) {
            const moves = [move];
            for (let s = step; s.prev; s = s.prev) moves.unshift(s.move);
            return moves;
          }
          const key = cells.join();
          if (!next.has(key)) next.set(key, { cells, pairs: openPairs(cells), prev: step, move });
        }
      }
      beam = [...next.values()].sort((a, b) => b.pairs.length - a.pairs.length).slice(0, width);
    }
  }
  return null;
}

/** Squares that touch `id` on the untouched sheet: its eight neighbours plus the reading-order wrap. */
function startNeighbours(id: number, total: number): number[] {
  const r = Math.floor(id / COLS);
  const c = id % COLS;
  const out = new Set<number>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const [rr, cc] = [r + dr, c + dc];
      if ((dr || dc) && rr >= 0 && cc >= 0 && cc < COLS && rr * COLS + cc < total) out.add(rr * COLS + cc);
    }
  }
  if (id > 0) out.add(id - 1);
  if (id + 1 < total) out.add(id + 1);
  return [...out];
}

interface Level {
  /** How often the generator takes a pair that only opens up once other numbers are gone, when one exists. */
  farBias: number;
  /** Digit pairs tried for each move; the one adding fewest ready-made pairs to the starting sheet is kept. */
  valueTries: number;
  /** Easy turns both choices round: the digits adding most ready-made pairs, the sheet stranding fewest numbers. */
  forgiving: boolean;
  /** Sheets built; the one where careless play strands most numbers is kept. */
  sheets: number;
}

/**
 * What each difficulty asks of a sheet. Easy is cleared by neighbouring pairs almost throughout and is full of
 * pairs to take; Hard shows few and is cleared only by pairs that open up as others go, so the order matters.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { farBias: 0, valueTries: 2, forgiving: true, sheets: 6 },
  '': { farBias: 0.75, valueTries: 5, forgiving: false, sheets: 1 },
  h: { farBias: 1, valueTries: 12, forgiving: false, sheets: 6 },
};
/** Careless games played on each sheet to compare them. */
const TRIAL_GAMES = 12;

function build(rows: number, rng: Rng, level: Level): Pick<TakeTenPuzzle, 'cells' | 'solution'> {
  const total = rows * COLS;
  const values = new Array<number>(total).fill(0);
  // Play a whole game on a sheet of blanks, deciding the two digits of each pair as it is crossed out. Whether two
  // squares have a clear line depends only on which squares are left, so the finished sheet replays the same way.
  // The sheet holds square ids (+1, so they are positive) in place of digits.
  let sheet: Sheet = Array.from({ length: total }, (_, i) => i + 1);
  const solution: [number, number][] = [];
  const neighbours = Array.from({ length: total }, (_, id) => startNeighbours(id, total));
  while (sheet.length) {
    const near: [number, number][] = [];
    const far: [number, number][] = [];
    for (let a = 0; a < sheet.length; a++) {
      for (const b of partners(sheet, a)) {
        const touching = neighbours[sheet[a] - 1].includes(sheet[b] - 1);
        (touching ? near : far).push([a, b]);
      }
    }
    const pool = far.length && (!near.length || rng() < level.farBias) ? far : near;
    const [a, b] = pool[randInt(rng, pool.length)];
    const [ia, ib] = [sheet[a] - 1, sheet[b] - 1];
    // Count the pairs a digit would form with the neighbours already decided.
    const clashes = (id: number, v: number, other: number) =>
      neighbours[id].reduce((n, k) => n + (k !== other && values[k] && matches(values[k], v) ? 1 : 0), 0);
    let best: [number, number] = [0, 0];
    let bestScore = Infinity;
    for (let k = 0; k < level.valueTries; k++) {
      const va = 1 + randInt(rng, 9);
      const vb = rng() < 0.5 ? va : 10 - va;
      const score = (clashes(ia, va, ib) + clashes(ib, vb, ia)) * (level.forgiving ? -1 : 1);
      if (score < bestScore) [best, bestScore] = [[va, vb], score];
    }
    [values[ia], values[ib]] = best;
    solution.push([a, b]);
    sheet = clearPair(sheet, a, b);
  }
  return { cells: values, solution };
}

/**
 * Builds a sheet that can be cleared completely. The variant is a number of rows followed by a difficulty suffix
 * (see `VARIANTS`), which sets how the game behind the sheet is played and, away from Medium, which of a few sheets
 * is kept: the one careless play gets furthest on for Easy, the one it gets stuck on soonest for Hard.
 */
export function generate(variant: string, seed: number): TakeTenPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const rows = Number(size);
  const level = LEVELS[difficulty];
  const rng = mulberry32(seed);
  // Numbers careless play strands on a sheet over a few games, negated for Easy so that more is always better.
  const stranded = (cells: number[]) => {
    let n = 0;
    for (let game = 0; game < TRIAL_GAMES; game++) n += playCarelessly(cells, rng);
    return level.forgiving ? -n : n;
  };
  let best = build(rows, rng, level);
  let most = level.sheets > 1 ? stranded(best.cells) : 0;
  for (let k = 1; k < level.sheets; k++) {
    const sheet = build(rows, rng, level);
    const n = stranded(sheet.cells);
    if (n > most) [best, most] = [sheet, n];
  }
  return { rows, ...best, variant: size + difficulty, seed };
}
