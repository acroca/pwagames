/**
 * Suguru (Tectonic): the grid is cut into regions of one to five cells. A region of k cells holds the numbers 1..k
 * once each, and equal numbers never touch, not even diagonally. A few numbers are given.
 */
import { allDifferent, bit, deduce, gridNeighbours, isSingle, lowest, search, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface SuguruPuzzle {
  size: number;
  /** Row-major region id per cell; every region is connected and has at most `MAX_REGION` cells. */
  regions: number[];
  /** Row-major, 0 = empty. */
  givens: number[];
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
  { id: '8', label: '8×8' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/** The most cells a region has, so also the largest number. */
export const MAX_REGION = 5;

/** Technique levels for `solveLogic`: singles only, then locked candidates as well, then one-step lookahead too. */
export const SINGLES = 0;
export const LOCKED = 1;
export const LOOKAHEAD = 2;

type Shape = Pick<SuguruPuzzle, 'size' | 'regions' | 'givens'>;

/** The cells of each region. */
export function regionCells(regions: number[]): number[][] {
  const out: number[][] = [];
  regions.forEach((g, i) => (out[g] ??= []).push(i));
  return out;
}

/** Cells that may not repeat the number of `i`: the rest of its region and the cells touching it. */
export function peersOf(n: number, regions: number[]): (i: number) => number[] {
  const groups = regionCells(regions);
  const touch = gridNeighbours(n, n, true);
  const cache: number[][] = [];
  return (i) => (cache[i] ??= [...new Set([...groups[regions[i]], ...touch[i]])].filter((j) => j !== i));
}

function propagators(p: Shape, level = LOOKAHEAD): Propagator[] {
  const n = p.size;
  const groups = regionCells(p.regions);
  const touch = gridNeighbours(n, n, true);
  // A region holds each of its numbers once, so a number with a single place left goes there.
  const props: Propagator[] = groups.map((g) => allDifferent(g, true));
  // A decided number is out for every cell touching it.
  props.push((d) => {
    for (let i = 0; i < d.length; i++) {
      if (!isSingle(d[i])) continue;
      for (const j of touch[i]) {
        if (d[j] === d[i]) return false;
        d[j] &= ~d[i];
      }
    }
    return true;
  });
  if (level < LOCKED) return props;
  // Locked candidates: wherever a number ends up in its region, a cell outside that touches all of its places can't hold it.
  const touches = new Uint8Array(n * n * n * n);
  touch.forEach((list, i) => list.forEach((j) => (touches[i * n * n + j] = 1)));
  const places: number[] = [];
  props.push((d) => {
    for (const g of groups) {
      for (let v = 1; v <= g.length; v++) {
        places.length = 0;
        for (const c of g) if (d[c] & bit(v)) places.push(c);
        if (places.length < 2) continue;
        for (const j of touch[places[0]]) {
          if (!(d[j] & bit(v)) || p.regions[j] === p.regions[places[0]]) continue;
          if (places.every((c) => touches[c * n * n + j])) d[j] &= ~bit(v);
        }
      }
    }
    return true;
  });
  return props;
}

function startDoms(p: Shape): Doms {
  const groups = regionCells(p.regions);
  return Uint32Array.from(p.givens, (g, i) => (g ? bit(g) : ((1 << (groups[p.regions[i]].length + 1)) - 1) & ~1));
}

/** Checks that `grid` is a complete, valid solution (and agrees with the givens). */
export function validate(p: Shape, grid: number[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  if (grid.some((v, i) => !Number.isInteger(v) || v < 1 || (p.givens[i] && p.givens[i] !== v))) return false;
  for (const g of regionCells(p.regions)) {
    if (g.some((i) => grid[i] > g.length) || new Set(g.map((i) => grid[i])).size !== g.length) return false;
  }
  return gridNeighbours(n, n, true).every((list, i) => list.every((j) => grid[j] !== grid[i]));
}

/**
 * Human-style solver (no guessing), using the techniques up to `level`: a cell with one number left and a number
 * with one place left in its region (SINGLES), locked candidates (LOCKED), one-step lookahead (LOOKAHEAD). `grid`
 * holds the decided numbers, 0 where undecided; `lookaheads` counts the times the other techniques got stuck.
 */
export function solveLogic(p: Shape, level = LOOKAHEAD): { solved: boolean; grid: number[]; lookaheads: number } {
  const d = startDoms(p);
  const { ok, lookaheads } = deduce(d, propagators(p, level), level >= LOOKAHEAD);
  const grid = Array.from(d, (m) => (isSingle(m) ? lowest(m) : 0));
  return { solved: ok && grid.every(Boolean) && validate(p, grid), grid, lookaheads };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v), limit);
}

/**
 * Random partition into connected regions of at most `MAX_REGION` cells, most of them full-sized. Regions are grown
 * from random cells; the scraps left between them are merged into a neighbour that has room. Region ids are numbered
 * in reading order. Null if too many one-cell regions are left, since each of those is a number given away.
 */
function randomRegions(rng: Rng, n: number): number[] | null {
  const o = gridNeighbours(n, n);
  const owner = new Array<number>(n * n).fill(-1);
  const members: number[][] = [];
  for (const s of shuffle(rng, Array.from({ length: n * n }, (_, i) => i))) {
    if (owner[s] >= 0) continue;
    const target = [5, 5, 5, 5, 4, 4, 3][randInt(rng, 7)];
    const region = [s];
    owner[s] = members.length;
    while (region.length < target) {
      const options = region.flatMap((c) => o[c].filter((j) => owner[j] < 0));
      if (options.length === 0) break;
      const next = options[randInt(rng, options.length)];
      owner[next] = members.length;
      region.push(next);
    }
    members.push(region);
  }
  // Merge scraps of one or two cells into a neighbouring region that stays within the limit.
  for (let g = 0; g < members.length; g++) {
    if (members[g].length === 0 || members[g].length > 2) continue;
    const near = shuffle(rng, [...new Set(members[g].flatMap((c) => o[c].map((j) => owner[j])))]);
    const into = near.find((h) => h !== g && members[h].length + members[g].length <= MAX_REGION);
    if (into === undefined) continue;
    for (const c of members[g]) owner[c] = into;
    members[into].push(...members[g]);
    members[g] = [];
  }
  if (members.filter((m) => m.length === 1).length > Math.floor(n / 4)) return null;
  const ids = new Map<number, number>();
  return owner.map((g) => ids.get(g) ?? (ids.set(g, ids.size), ids.size - 1));
}

/** A random full grid for the regions by randomised backtracking (null if it takes too long or can't be done). */
function randomSolution(rng: Rng, n: number, regions: number[]): number[] | null {
  const groups = regionCells(regions);
  const grid = new Array<number>(n * n).fill(0);
  const used = new Array<number>(groups.length).fill(0);
  let budget = 20000;
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    if (--budget < 0) return false;
    const [r, c] = [Math.floor(i / n), i % n];
    for (const v of shuffle(rng, Array.from({ length: groups[regions[i]].length }, (_, k) => k + 1))) {
      if (used[regions[i]] & bit(v)) continue;
      // Only the cells before this one are filled: the one to the left and the three above.
      if (c > 0 && grid[i - 1] === v) continue;
      if (r > 0 && (grid[i - n] === v || (c > 0 && grid[i - n - 1] === v) || (c < n - 1 && grid[i - n + 1] === v))) continue;
      used[regions[i]] |= bit(v);
      grid[i] = v;
      if (fill(i + 1)) return true;
      used[regions[i]] &= ~bit(v);
      grid[i] = 0;
    }
    return false;
  };
  return fill(0) ? grid : null;
}

/** Random regions with a full grid that fits them. */
function randomGrid(rng: Rng, n: number): { regions: number[]; solution: number[] } {
  for (;;) {
    const regions = randomRegions(rng, n);
    const solution = regions && randomSolution(rng, n, regions);
    if (regions && solution) return { regions, solution };
  }
}

/** Easy gets back one number for every two it can't do without, so there is always more than one place to go on. */
const EASY_SPARE = 0.5;

/** Hard, by size: the lookaheads a grid must need, and how many grids to try before settling for the best seen. */
const HARD: Record<string, { lookaheads: number; tries: number }> = {
  '5': { lookaheads: 3, tries: 30 },
  '6': { lookaheads: 4, tries: 20 },
  '8': { lookaheads: 8, tries: 5 },
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Numbers are removed in random order while the grid stays solvable: Easy by singles only, and it gets a few of them
 * back; Medium by singles and locked candidates and then, for the numbers still there, with lookahead; Hard with
 * lookahead from the start, and it keeps the grid that needs it most.
 */
export function generate(variant: string, seed: number): SuguruPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  let best: SuguruPuzzle | undefined;
  let most = -1;
  for (let tries = 0; ; ) {
    const { regions, solution } = randomGrid(rng, n);
    const givens = solution.slice();
    const p: SuguruPuzzle = { size: n, regions, givens, solution, variant: size + difficulty, seed };
    for (const level of difficulty === 'e' ? [SINGLES] : difficulty === 'h' ? [LOOKAHEAD] : [LOCKED, LOOKAHEAD]) {
      for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
        if (!givens[i]) continue;
        givens[i] = 0;
        if (!solveLogic(p, level).solved) givens[i] = solution[i];
      }
    }
    if (difficulty === 'e') {
      const removed = shuffle(rng, givens.flatMap((g, i) => (g ? [] : [i])));
      for (const i of removed.slice(0, Math.round((n * n - removed.length) * EASY_SPARE))) givens[i] = solution[i];
    }
    if (difficulty !== 'h') return p;
    const { lookaheads } = solveLogic(p);
    if (lookaheads > most) [best, most] = [p, lookaheads];
    // Out of tries, it still goes on until a grid needs lookahead at all.
    if (most >= HARD[size].lookaheads || (++tries >= HARD[size].tries && most > 0)) return best!;
  }
}
