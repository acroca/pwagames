/**
 * Jigsaw Sudoku: fill an N×N grid with 1..N so every row, column and irregular region (N cells each) holds each
 * digit exactly once. Some digits are given.
 */
import { allDifferent, bit, fixpoint, gridNeighbours, isSingle, lowest, search, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface JigsawPuzzle {
  size: number;
  /** Row-major region id 0..size-1 per cell; every region is connected and has `size` cells. */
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
  { id: '7', label: '7×7' },
  { id: '9', label: '9×9' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '7';

/** Technique levels for `solveLogic`: singles only, then locked candidates as well, then one-step lookahead too. */
export const SINGLES = 0;
export const LOCKED = 1;
export const LOOKAHEAD = 2;

type Shape = Pick<JigsawPuzzle, 'size' | 'regions' | 'givens'>;

/** The rows, columns and regions as lists of cells. */
export function groupsOf(n: number, regions: number[]): number[][] {
  const out: number[][] = [];
  for (let k = 0; k < n; k++) {
    out.push(Array.from({ length: n }, (_, c) => k * n + c));
    out.push(Array.from({ length: n }, (_, r) => r * n + k));
  }
  for (let g = 0; g < n; g++) out.push(regions.flatMap((r, i) => (r === g ? [i] : [])));
  return out;
}

/** Cells sharing a row, column or region with `i`. */
export function peersOf(n: number, regions: number[]): (i: number) => number[] {
  const cache: number[][] = [];
  return (i) => {
    if (cache[i]) return cache[i];
    const out = new Set<number>();
    for (let k = 0; k < n; k++) {
      out.add(Math.floor(i / n) * n + k);
      out.add(k * n + (i % n));
    }
    regions.forEach((g, j) => g === regions[i] && out.add(j));
    out.delete(i);
    return (cache[i] = [...out]);
  };
}

function propagators(p: Shape, level = LOOKAHEAD): Propagator[] {
  const n = p.size;
  const groups = groupsOf(n, p.regions);
  const props: Propagator[] = groups.map((g) => allDifferent(g, true));
  if (level < LOCKED) return props;
  // Locked candidates: if a digit in one group can only sit where it meets another group, it's out of the rest of that one.
  const rowsCols = groups.slice(0, 2 * n);
  const regionGroups = groups.slice(2 * n);
  const pairs: { a: number[]; b: number[]; inter: number[] }[] = [];
  for (const line of rowsCols) {
    for (const region of regionGroups) {
      const inter = line.filter((c) => region.includes(c));
      if (inter.length > 1 && inter.length < n) {
        pairs.push({ a: line, b: region, inter });
        pairs.push({ a: region, b: line, inter });
      }
    }
  }
  props.push((d) => {
    for (const { a, b, inter } of pairs) {
      let inside = 0;
      let outside = 0;
      for (const c of a) {
        if (inter.includes(c)) inside |= d[c];
        else outside |= d[c];
      }
      // Digits that appear in `a` only inside the overlap can't appear in the rest of `b`.
      const only = inside & ~outside;
      if (only) for (const c of b) if (!inter.includes(c) && !isSingle(d[c])) d[c] &= ~only;
    }
    return true;
  });
  return props;
}

function startDoms(p: Shape): Doms {
  const full = ((1 << (p.size + 1)) - 1) & ~1;
  return Uint32Array.from(p.givens, (g) => (g ? bit(g) : full));
}

/** Checks that `grid` is a complete, valid solution (and agrees with the givens). */
export function validate(p: Shape, grid: number[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  if (grid.some((v, i) => !Number.isInteger(v) || v < 1 || v > n || (p.givens[i] && p.givens[i] !== v))) return false;
  return groupsOf(n, p.regions).every((g) => new Set(g.map((i) => grid[i])).size === n);
}

/**
 * Runs the propagators to a standstill and, with `lookahead`, gets them going again each time by trying the open
 * values one by one and removing the first that propagates to a contradiction. `lookaheads` is how many times that
 * took (0 = plain deductions were enough); `ok` is false on a contradiction.
 */
function deduce(d: Doms, props: Propagator[], lookahead: boolean): { ok: boolean; lookaheads: number } {
  let lookaheads = 0;
  if (!fixpoint(d, props)) return { ok: false, lookaheads };
  const copy = new Uint32Array(d.length);
  // Goes round the variables until a whole round removes nothing.
  for (let i = 0, quiet = 0; lookahead && quiet < d.length; i = (i + 1) % d.length, quiet++) {
    for (let v = 0; v < 32; v++) {
      if (isSingle(d[i]) || !(d[i] & bit(v))) continue;
      copy.set(d);
      copy[i] = bit(v);
      if (fixpoint(copy, props)) continue;
      d[i] &= ~bit(v);
      if (!fixpoint(d, props)) return { ok: false, lookaheads };
      lookaheads++;
      quiet = -1;
    }
  }
  return { ok: true, lookaheads };
}

/**
 * Human-style solver (no guessing), using the techniques up to `level`: naked and hidden singles in rows, columns
 * and regions (SINGLES), locked candidates between them (LOCKED), one-step lookahead (LOOKAHEAD). `grid` holds the
 * decided digits, 0 where undecided; `lookaheads` counts the times the other techniques got stuck.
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
 * Random partition into `n` connected regions of `n` cells: regions are carved out one by one, starting from the
 * awkward corners of what is left, and a carve is rejected if it would strand a piece whose size isn't a multiple of n.
 */
function randomRegions(rng: Rng, n: number): number[] | null {
  const o = gridNeighbours(n, n);
  const owner = new Array<number>(n * n).fill(-1);
  const freeNeighbours = (c: number) => o[c].filter((j) => owner[j] < 0).length;
  const pocketsOk = (): boolean => {
    const seen = new Uint8Array(n * n);
    for (let s = 0; s < n * n; s++) {
      if (owner[s] >= 0 || seen[s]) continue;
      const stack = [s];
      seen[s] = 1;
      let size = 0;
      while (stack.length > 0) {
        const c = stack.pop()!;
        size++;
        for (const j of o[c]) if (owner[j] < 0 && !seen[j]) (seen[j] = 1, stack.push(j));
      }
      if (size % n !== 0) return false;
    }
    return true;
  };
  for (let g = 0; g < n - 1; g++) {
    let done = false;
    for (let attempt = 0; attempt < 60 && !done; attempt++) {
      const free = Array.from({ length: n * n }, (_, c) => c).filter((c) => owner[c] < 0);
      const fewest = Math.min(...free.map(freeNeighbours));
      const starts = free.filter((c) => freeNeighbours(c) <= fewest + (attempt > 20 ? 2 : 0));
      const region = [starts[randInt(rng, starts.length)]];
      owner[region[0]] = g;
      while (region.length < n) {
        const options = region.flatMap((c) => o[c].filter((j) => owner[j] < 0));
        if (options.length === 0) break;
        // Prefer cells that are hard to reach otherwise.
        const scored = options.map((j) => [j, 1 / (1 + freeNeighbours(j))] as const);
        let roll = rng() * scored.reduce((sum, [, w]) => sum + w, 0);
        let pick = scored[scored.length - 1][0];
        for (const [j, w] of scored) if ((roll -= w) < 0) (pick = j, roll = Infinity);
        owner[pick] = g;
        region.push(pick);
      }
      if (region.length === n && pocketsOk()) done = true;
      else for (const c of region) owner[c] = -1;
    }
    if (!done) return null;
  }
  return owner.map((x) => (x < 0 ? n - 1 : x));
}

/** A random full grid for the regions by randomised backtracking (null if it takes too long or can't be done). */
function randomSolution(rng: Rng, n: number, regions: number[]): number[] | null {
  const grid = new Array<number>(n * n).fill(0);
  const rowUsed = new Array<number>(n).fill(0);
  const colUsed = new Array<number>(n).fill(0);
  const regUsed = new Array<number>(n).fill(0);
  let budget = 20000;
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    if (--budget < 0) return false;
    const [r, c] = [Math.floor(i / n), i % n];
    for (const v of shuffle(rng, Array.from({ length: n }, (_, k) => k))) {
      const b = 1 << v;
      if ((rowUsed[r] | colUsed[c] | regUsed[regions[i]]) & b) continue;
      rowUsed[r] |= b;
      colUsed[c] |= b;
      regUsed[regions[i]] |= b;
      grid[i] = v + 1;
      if (fill(i + 1)) return true;
      rowUsed[r] &= ~b;
      colUsed[c] &= ~b;
      regUsed[regions[i]] &= ~b;
    }
    return false;
  };
  return fill(0) ? grid : null;
}

/** Random regions with a full grid that fits them. */
function randomGrid(rng: Rng, n: number): { regions: number[]; solution: number[] } {
  for (;;) {
    const regions = randomRegions(rng, n);
    if (!regions) continue;
    const solution = randomSolution(rng, n, regions);
    if (solution) return { regions, solution };
  }
}

/** Easy gets back one digit for every two it can't do without, so there is always more than one place to go on. */
const EASY_SPARE = 0.5;

/** Hard, by size: the lookaheads a grid must need, and how many thinnings to try before settling for the best seen. */
const HARD: Record<string, { lookaheads: number; tries: number }> = {
  '5': { lookaheads: 2, tries: 40 },
  '6': { lookaheads: 3, tries: 32 },
  '7': { lookaheads: 6, tries: 10 },
  '9': { lookaheads: 20, tries: 4 },
};
/** Hard thins a grid this many times before moving on to another: some small grids never need lookahead. */
const GRID_TRIES = 8;

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Digits are removed in random order while the grid stays solvable: Easy by singles only; Medium by singles and
 * locked candidates and then, for the digits still there, with lookahead; Hard with lookahead from the start, and it
 * keeps the thinning that needs it most. A full grid takes long to find at 9×9, so Hard thins the same one again.
 */
export function generate(variant: string, seed: number): JigsawPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  let { regions, solution } = randomGrid(rng, n);
  let best: JigsawPuzzle | undefined;
  let most = -1;
  for (let tries = 0; ; ) {
    const givens = solution.slice();
    const p: JigsawPuzzle = { size: n, regions, givens, solution, variant: size + difficulty, seed };
    for (const level of difficulty === 'e' ? [SINGLES] : difficulty === 'h' ? [LOOKAHEAD] : [LOCKED, LOOKAHEAD]) {
      for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
        if (!givens[i]) continue;
        givens[i] = 0;
        // A digit lookahead can't do without nearly always leaves two solutions, which the search finds far sooner.
        if ((level === LOOKAHEAD && countSolutions(p) > 1) || !solveLogic(p, level).solved) givens[i] = solution[i];
      }
    }
    if (difficulty === 'e') {
      const removed = shuffle(rng, givens.flatMap((g, i) => (g ? [] : [i])));
      for (const i of removed.slice(0, Math.round((n * n - removed.length) * EASY_SPARE))) givens[i] = solution[i];
    }
    if (countSolutions(p) !== 1) continue;
    if (difficulty !== 'h') return p;
    const { lookaheads } = solveLogic(p);
    if (lookaheads > most) [best, most] = [p, lookaheads];
    if (most >= HARD[size].lookaheads || ++tries === HARD[size].tries) return best!;
    if (tries % GRID_TRIES === 0) ({ regions, solution } = randomGrid(rng, n));
  }
}
