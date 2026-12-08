/**
 * Numberlink: connect every pair of equal numbers with a path along the grid. Paths never cross or share cells, and
 * together they cover every cell of the grid.
 */
import { ANY, countBetween, fixpoint, NO, probe, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';
import { cellEdges, edgeCells, edgeCount, hEdge, vEdge } from '../masyu/logic';

export interface NumberlinkPuzzle {
  size: number;
  /** Number of pairs. */
  pairs: number;
  /** Per cell: 0, or the pair number (1..pairs) of an endpoint. */
  ends: number[];
  /** Per cell: the pair number of the path through it (endpoints included). */
  solution: number[];
  /** Per edge (horizontal first, see masyu `edgeCount`): true = the path continues across it. */
  links: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
  { id: '7', label: '7×7' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/** Ways of cutting one random path that Easy and Hard try before drawing another (Medium draws one per try). */
const CUTS_PER_PATH = 20;
/** Tries after which Easy stops insisting on a layout that needs no lookahead. */
const EASY_TRIES = 20_000;
/** Changes tried to make a Hard layout harder, and the fewest lookaheads it should end up needing. */
const HARDEN_MOVES = 150;
export const hardLookaheads = (n: number): number => n - 3;
/** Layouts Hard hardens before settling for the best one seen. */
const HARD_LAYOUTS = 8;

type Shape = Pick<NumberlinkPuzzle, 'size' | 'pairs' | 'ends'>;

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const props: Propagator[] = [];
  for (let i = 0; i < n * n; i++) {
    props.push(countBetween(cellEdges(n, i).filter((e) => e >= 0), p.ends[i] ? 1 : 2));
  }
  const total = edgeCount(n);
  const ends = Array.from({ length: total }, (_, e) => edgeCells(n, e));
  // Partial paths: never close a loop, never join two different pairs.
  props.push((d) => {
    const parent = Array.from({ length: n * n }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    for (let e = 0; e < total; e++) if (d[e] === YES) parent[find(ends[e][0])] = find(ends[e][1]);
    const colour = new Int16Array(n * n);
    for (let i = 0; i < n * n; i++) {
      if (!p.ends[i]) continue;
      const r = find(i);
      if (colour[r] && colour[r] !== p.ends[i] && colour[r] > 0) return false;
      if (colour[r] === 0) colour[r] = p.ends[i];
    }
    for (let e = 0; e < total; e++) {
      if (d[e] !== ANY) continue;
      const [ra, rb] = [find(ends[e][0]), find(ends[e][1])];
      if (ra === rb) d[e] = NO;
      else if (colour[ra] && colour[rb] && colour[ra] !== colour[rb]) d[e] = NO;
    }
    return true;
  });
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(edgeCount(p.size)).fill(ANY);

/** The pair number of each cell's path for a drawn set of links, or null if they don't form a valid answer. */
export function coloursOf(p: Shape, links: boolean[]): number[] | null {
  const n = p.size;
  if (links.length !== edgeCount(n)) return null;
  const colours = new Array<number>(n * n).fill(0);
  const nbrs = (i: number) => cellEdges(n, i).flatMap((e) => (e >= 0 && links[e] ? [edgeCells(n, e).find((c) => c !== i)!] : []));
  for (let i = 0; i < n * n; i++) {
    if (nbrs(i).length !== (p.ends[i] ? 1 : 2)) return null;
  }
  for (let k = 1; k <= p.pairs; k++) {
    const [a, b] = p.ends.flatMap((x, i) => (x === k ? [i] : []));
    if (b === undefined) return null;
    let prev = -1;
    let cur = a;
    for (let steps = 0; steps <= n * n; steps++) {
      if (colours[cur]) return null;
      colours[cur] = k;
      if (cur === b) break;
      const next = nbrs(cur).find((c) => c !== prev);
      if (next === undefined) return null;
      [prev, cur] = [cur, next];
    }
    if (cur !== b) return null;
  }
  return colours.every(Boolean) ? colours : null;
}

/** Checks that `links` (per edge) draws a valid complete answer. */
export function validate(p: Shape, links: boolean[]): boolean {
  return coloursOf(p, links) !== null;
}

/**
 * Runs the plain deductions to exhaustion; each time they stall, one-step lookahead on a single variable (assume a
 * value, rule it out if that contradicts) gets them going again. `lookaheads` counts those stalls and `open` is how
 * many variables the plain deductions left undecided at the first one.
 */
function deduce(d: Doms, props: Propagator[], lookahead: boolean): { ok: boolean; lookaheads: number; open: number } {
  if (!fixpoint(d, props)) return { ok: false, lookaheads: 0, open: 0 };
  const open = d.filter((m) => m === ANY).length;
  let lookaheads = 0;
  for (let i = 0, idle = 0; lookahead && idle < d.length; i = (i + 1) % d.length, idle++) {
    if (d[i] !== ANY) continue;
    if (!probe(d, props, [i])) return { ok: false, lookaheads, open };
    if (d[i] !== ANY) {
      lookaheads++;
      idle = 0;
    }
  }
  return { ok: true, lookaheads, open };
}

/**
 * Human-style solver (no guessing): every cell has its path's two neighbours, no closed loops, no joining different
 * pairs, plus one-step lookahead whenever those stall. `links` marks the edges known to be part of a path;
 * `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(
  p: Shape,
  lookahead = true,
): { solved: boolean; links: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const links = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, links), links, lookaheads, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** A random Hamiltonian path of the n×n grid (snake path shuffled by "backbite" moves). */
function hamiltonianPath(rng: Rng, n: number): number[] {
  let path: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const near = (i: number) => {
    const [r, c] = [Math.floor(i / n), i % n];
    return [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1].filter((x) => x >= 0);
  };
  for (let move = 0; move < n * n * 30; move++) {
    if (rng() < 0.5) path.reverse();
    const x = near(path[0])[randInt(rng, near(path[0]).length)];
    const j = path.indexOf(x);
    if (j > 1) path = [...path.slice(0, j).reverse(), ...path.slice(j)];
  }
  return path;
}

/** The puzzle whose paths are the pieces of `path` between the `cuts` (ascending positions along it). */
function cutPath(n: number, path: number[], cuts: number[], variant: string, seed: number): NumberlinkPuzzle {
  const bounds = [0, ...cuts, n * n];
  const solution = new Array<number>(n * n).fill(0);
  const ends = new Array<number>(n * n).fill(0);
  const links = new Array<boolean>(edgeCount(n)).fill(false);
  path.forEach((cell, m) => {
    const k = bounds.findIndex((b) => b > m);
    solution[cell] = k;
    if (m === bounds[k - 1] || m === bounds[k] - 1) ends[cell] = k;
    if (m > bounds[k - 1]) {
      const first = Math.min(cell, path[m - 1]);
      const [r, c] = [Math.floor(first / n), first % n];
      links[Math.abs(cell - path[m - 1]) === 1 ? hEdge(n, r, c) : vEdge(n, r, c)] = true;
    }
  });
  return { size: n, pairs: cuts.length + 1, ends, solution, links, variant, seed };
}

/**
 * Makes a solvable layout harder: joins two neighbouring pieces of the path into one, or moves a cut by one cell, and
 * keeps the change when the solver still finishes and needs lookahead at least as often, up to once per row.
 */
function harden(
  rng: Rng,
  path: number[],
  cuts: number[],
  base: NumberlinkPuzzle,
): { p: NumberlinkPuzzle; lookaheads: number } {
  const n = base.size;
  let p = base;
  let { lookaheads } = solveLogic(p);
  for (let move = 0; move < HARDEN_MOVES && lookaheads < n; move++) {
    const next = cuts.slice();
    const k = randInt(rng, next.length);
    if (rng() < 0.5) next.splice(k, 1);
    else next[k] += rng() < 0.5 ? 1 : -1;
    // At least three pairs, and pieces of at least two cells.
    if (next.length < 2 || [...next, n * n].some((c, j) => c - (j ? next[j - 1] : 0) < 2)) continue;
    const q = cutPath(n, path, next, p.variant, p.seed);
    const res = solveLogic(q);
    if (!res.solved || res.lookaheads < lookaheads || countSolutions(q) !== 1) continue;
    [cuts, p, lookaheads] = [next, q, res.lookaheads];
  }
  return { p, lookaheads };
}

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Easy has more pairs and needs no lookahead; Hard starts from a Medium layout and has pairs taken away until it
 * needs lookahead repeatedly.
 */
export function generate(variant: string, seed: number): NumberlinkPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  let best: { p: NumberlinkPuzzle; lookaheads: number } | null = null;
  for (let tries = 0, layouts = 0; ; ) {
    const path = hamiltonianPath(rng, n);
    for (let k = 0; k < (difficulty ? CUTS_PER_PATH : 1); k++, tries++) {
      const pairs = Math.round(n * (difficulty === 'e' ? 1.4 + 0.2 * rng() : 0.9 + 0.5 * rng()));
      // Cut the path into `pairs` pieces of at least two cells.
      const cuts = shuffle(rng, Array.from({ length: n * n - 3 }, (_, i) => i + 2)).slice(0, pairs - 1).sort((a, b) => a - b);
      if (cuts.some((c, j) => j > 0 && c - cuts[j - 1] < 2)) continue;
      const p = cutPath(n, path, cuts, size + difficulty, seed);
      if (difficulty !== 'e') {
        // Cheap filter first: skip layouts the plain deductions barely dent before spending time on lookahead.
        const d = startDoms(p);
        if (!fixpoint(d, propagators(p)) || d.filter((m) => m === ANY).length > edgeCount(n) * 0.3) continue;
      }
      if (!solveLogic(p, difficulty !== 'e' || tries >= EASY_TRIES).solved || countSolutions(p) !== 1) continue;
      if (difficulty !== 'h') return p;
      const hard = harden(rng, path, cuts, p);
      if (!best || hard.lookaheads > best.lookaheads) best = hard;
      if (best.lookaheads >= hardLookaheads(n) || ++layouts >= HARD_LAYOUTS) return best.p;
    }
  }
}
