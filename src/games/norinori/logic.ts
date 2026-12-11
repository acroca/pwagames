/**
 * Norinori: shade cells so that every outlined region holds exactly two shaded cells, and every shaded cell is part
 * of exactly one domino: it has exactly one shaded orthogonal neighbour (so dominoes never touch side by side).
 */
import { ANY, countBetween, deduce, gridNeighbours, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface NorinoriPuzzle {
  size: number;
  /** Row-major region id per cell; every region is orthogonally connected. */
  regions: number[];
  /** Row-major, true = shaded. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/** Nudges Easy and Hard give a planted layout to become solvable: the ones that make it mostly do so early. */
const QUICK_CLIMB = 700;
/** Border nudges tried to move a solved layout towards Easy or Hard. */
const RESHAPE_MOVES = 600;
/** Hard should need lookahead at least this many times. */
export const hardLookaheads = (n: number): number => n - 2;
/** Layouts Hard reshapes before settling for the best one seen. */
const HARD_LAYOUTS = 6;

type Shape = Pick<NorinoriPuzzle, 'size' | 'regions'>;

/** Domino rule: a shaded cell has exactly one shaded neighbour; a cell with two shaded neighbours can't be shaded. */
const dominoRule = (o: number[][]): Propagator => (d) => {
  for (let i = 0; i < o.length; i++) {
    if (d[i] === NO) continue;
    const near = o[i];
    let yes = 0;
    let open = 0;
    let last = -1;
    for (let k = 0; k < near.length; k++) {
      const m = d[near[k]];
      if (m === YES) yes++;
      else if (m === ANY) {
        open++;
        last = near[k];
      }
    }
    if (d[i] === YES) {
      if (yes > 1 || yes + open < 1) return false;
      if (yes === 1) {
        if (open) for (let k = 0; k < near.length; k++) if (d[near[k]] === ANY) d[near[k]] = NO;
      } else if (open === 1) d[last] = YES;
    } else if (yes >= 2 || (yes === 0 && open === 0)) {
      d[i] = NO;
    }
  }
  return true;
};

/** The domino rule depends on the size alone, and the generator asks for it thousands of times. */
const dominoRules = new Map<number, Propagator>();

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const cells: number[][] = [];
  p.regions.forEach((g, i) => (cells[g] ??= []).push(i));
  const props = cells.map((group) => countBetween(group, 2));
  let domino = dominoRules.get(n);
  if (!domino) dominoRules.set(n, (domino = dominoRule(gridNeighbours(n, n))));
  props.push(domino);
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.size * p.size).fill(ANY);

/** Checks that `grid` (true = shaded) is a complete, valid solution. */
export function validate(p: Shape, grid: boolean[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  const per = new Map<number, number>();
  for (let i = 0; i < n * n; i++) if (grid[i]) per.set(p.regions[i], (per.get(p.regions[i]) ?? 0) + 1);
  const regionCount = Math.max(...p.regions) + 1;
  for (let g = 0; g < regionCount; g++) if ((per.get(g) ?? 0) !== 2) return false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!grid[r * n + c]) continue;
      const nb = [r > 0 && grid[(r - 1) * n + c], r < n - 1 && grid[(r + 1) * n + c], c > 0 && grid[r * n + c - 1], c < n - 1 && grid[r * n + c + 1]];
      if (nb.filter(Boolean).length !== 1) return false;
    }
  }
  return true;
}

/**
 * Human-style solver (no guessing): region counts and the domino rule, plus one-step lookahead whenever those stall
 * (assume a cell is shaded or not and rule it out if that contradicts). `shaded` marks the cells known to be shaded;
 * `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(
  p: Shape,
  lookahead = true,
): { solved: boolean; shaded: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const shaded = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, shaded), shaded, lookaheads, open };
}

/**
 * How many cells the plain deductions leave undecided (999 if they contradict each other): what `fixpoint` over
 * `propagators` comes to, written out over flat arrays. The generator asks this tens of thousands of times per
 * puzzle, and building the propagators each time was most of its work.
 */
function undecided(n: number, o: number[][], regions: number[]): number {
  const size = n * n;
  const d = new Uint8Array(size).fill(ANY);
  // The cells of each region, one region after another: region g has cells[from[g]] to cells[from[g + 1] - 1].
  let count = 0;
  for (let i = 0; i < size; i++) if (regions[i] >= count) count = regions[i] + 1;
  const from = new Int32Array(count + 2);
  for (let i = 0; i < size; i++) from[regions[i] + 2]++;
  for (let g = 0; g < count; g++) from[g + 2] += from[g + 1];
  const cells = new Int32Array(size);
  for (let i = 0; i < size; i++) cells[from[regions[i] + 1]++] = i;
  for (let changed = true; changed; ) {
    changed = false;
    for (let g = 0; g < count; g++) {
      let yes = 0;
      let open = 0;
      for (let k = from[g]; k < from[g + 1]; k++) {
        if (d[cells[k]] === YES) yes++;
        else if (d[cells[k]] === ANY) open++;
      }
      if (yes > 2 || yes + open < 2) return 999;
      if (open === 0 || (yes !== 2 && yes + open !== 2)) continue;
      const to = yes === 2 ? NO : YES;
      for (let k = from[g]; k < from[g + 1]; k++) if (d[cells[k]] === ANY) d[cells[k]] = to;
      changed = true;
    }
    for (let i = 0; i < size; i++) {
      if (d[i] === NO) continue;
      const near = o[i];
      let yes = 0;
      let open = 0;
      let last = -1;
      for (let k = 0; k < near.length; k++) {
        const m = d[near[k]];
        if (m === YES) yes++;
        else if (m === ANY) {
          open++;
          last = near[k];
        }
      }
      if (d[i] === YES) {
        if (yes > 1 || yes + open < 1) return 999;
        if (yes === 1 && open > 0) {
          for (let k = 0; k < near.length; k++) if (d[near[k]] === ANY) d[near[k]] = NO;
          changed = true;
        } else if (yes === 0 && open === 1) {
          d[last] = YES;
          changed = true;
        }
      } else if (yes >= 2 || (yes === 0 && open === 0)) {
        d[i] = NO;
        changed = true;
      }
    }
  }
  let left = 0;
  for (let i = 0; i < size; i++) if (d[i] === ANY) left++;
  return left;
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** Random non-touching dominoes, then regions grown around them (each domino is the shaded pair of its region). */
function plant(rng: Rng, n: number): { regions: number[]; shaded: boolean[] } {
  const o = gridNeighbours(n, n);
  const shaded = new Array<boolean>(n * n).fill(false);
  const regions = new Array<number>(n * n).fill(-1);
  const target = Math.round((n * n) / 5.2);
  let made = 0;
  for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
    if (made >= target) break;
    if (shaded[i] || o[i].some((j) => shaded[j])) continue;
    const mates = shuffle(rng, o[i].filter((j) => !shaded[j] && o[j].every((k) => k === i || !shaded[k])));
    if (mates.length === 0) continue;
    shaded[i] = shaded[mates[0]] = true;
    regions[i] = regions[mates[0]] = made++;
  }
  let free = regions.filter((g) => g < 0).length;
  while (free > 0) {
    const i = randInt(rng, n * n);
    if (regions[i] >= 0) continue;
    const near = o[i].filter((j) => regions[j] >= 0);
    if (near.length === 0) continue;
    regions[i] = regions[near[randInt(rng, near.length)]];
    free--;
  }
  return { regions, shaded };
}

/** Whether the cells of region `g` stay connected without `skip`. */
function connectedWithout(o: number[][], regions: number[], g: number, skip: number): boolean {
  let total = 0;
  let first = -1;
  for (let i = 0; i < regions.length; i++) {
    if (regions[i] !== g || i === skip) continue;
    total++;
    if (first < 0) first = i;
  }
  if (total === 0) return false;
  const seen = new Uint8Array(regions.length);
  const stack = [first];
  seen[first] = 1;
  let reached = 1;
  while (stack.length > 0) {
    for (const j of o[stack.pop()!]) {
      if (j === skip || regions[j] !== g || seen[j]) continue;
      seen[j] = 1;
      reached++;
      stack.push(j);
    }
  }
  return reached === total;
}

/** How many regions have just two cells: dominoes given away for free. */
export function twoCellRegions(regions: number[]): number {
  const sizes = new Map<number, number>();
  for (const g of regions) sizes.set(g, (sizes.get(g) ?? 0) + 1);
  return [...sizes.values()].filter((size) => size === 2).length;
}

/** A copy of `regions` with a random unshaded border cell handed to a neighbouring region, or null if it can't move. */
function nudge(rng: Rng, o: number[][], regions: number[], shaded: boolean[]): number[] | null {
  const i = randInt(rng, regions.length);
  if (shaded[i]) return null;
  const g = regions[i];
  const targets = [...new Set(o[i].map((j) => regions[j]).filter((x) => x !== g))];
  if (targets.length === 0 || !connectedWithout(o, regions, g, i)) return null;
  const next = regions.slice();
  next[i] = targets[randInt(rng, targets.length)];
  return next;
}

/**
 * Nudges the borders of a solved layout towards its level, keeping a change when the solver still finishes and the
 * layout suits the level at least as well. Easy allows no lookahead and collects two-cell regions; Hard wants
 * lookahead as often as possible, then few two-cell regions, then little for the plain deductions to decide.
 */
function reshape(rng: Rng, n: number, o: number[][], start: number[], shaded: boolean[], easy: boolean): number[] {
  const fit = (regions: number[]): number => {
    const res = solveLogic({ size: n, regions }, !easy);
    if (!res.solved) return -Infinity;
    return easy ? twoCellRegions(regions) : res.lookaheads * 1000 - twoCellRegions(regions) * 50 + res.open;
  };
  let regions = start;
  let cur = fit(regions);
  for (let move = 0; move < RESHAPE_MOVES; move++) {
    const next = nudge(rng, o, regions, shaded);
    const f = next ? fit(next) : -Infinity;
    if (next && f >= cur) [regions, cur] = [next, f];
  }
  return regions;
}

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Medium is the layout the border nudging first solves; Easy and Hard reshape it further (see `reshape`).
 */
export function generate(variant: string, seed: number): NorinoriPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  const o = gridNeighbours(n, n);
  let best: { p: NorinoriPuzzle; lookaheads: number } | null = null;
  for (let layouts = 0; ; ) {
    const planted = plant(rng, n);
    let regions = planted.regions;
    // How many cells the deductions leave undecided (0 = solved); the planted solution always stays valid.
    const score = (r: number[]): number => undecided(n, o, r);
    let cur = score(regions);
    let done = false;
    let tried = 99;
    for (let iter = 0; iter < (difficulty ? QUICK_CLIMB : 2500) && !done; iter++) {
      if (cur <= 8 && cur < tried) {
        // Close enough: let lookahead try to finish the grid (once per improvement); Easy does without it.
        tried = cur;
        if (solveLogic({ size: n, regions }, difficulty !== 'e').solved) {
          done = true;
          break;
        }
      }
      const next = nudge(rng, o, regions, planted.shaded);
      if (!next) continue;
      const s2 = score(next);
      if (s2 <= cur) {
        regions = next;
        cur = s2;
      }
    }
    if (!done) continue;
    if (difficulty) regions = reshape(rng, n, o, regions, planted.shaded, difficulty === 'e');
    const p: NorinoriPuzzle = { size: n, regions, solution: [], variant: size + difficulty, seed };
    const res = solveLogic(p);
    if (!res.solved || countSolutions(p) !== 1) continue;
    const puzzle = { ...p, solution: res.shaded };
    if (difficulty !== 'h') return puzzle;
    if (!best || res.lookaheads > best.lookaheads) best = { p: puzzle, lookaheads: res.lookaheads };
    if (best.lookaheads >= hardLookaheads(n) || ++layouts >= HARD_LAYOUTS) return best.p;
  }
}
