import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

/**
 * One statement about where a person stood.
 *
 * - `room`: in that room.
 * - `beside`: an object of that type is in a square sharing a side with theirs, in the same room.
 * - `clear`: no object at all is beside them.
 * - `row` / `col`: an object of that type is somewhere in their row / column.
 * - `outer`: on the edge of the house.
 * - `alone`: nobody else was in their room.
 * - `with`: in the same room as the other person.
 * - `diag`: touching the other person corner to corner.
 * - `above` / `below` / `left` / `right`: in a row above / below, or a column to the left / right of, the other's.
 */
export type Clue =
  | { kind: 'room'; room: number }
  | { kind: 'beside' | 'row' | 'col'; object: number }
  | { kind: 'clear' | 'outer' | 'alone' }
  | { kind: 'with' | 'diag' | 'above' | 'below' | 'left' | 'right'; other: number };

export interface AlibiPuzzle {
  size: number;
  /** Row-major, length size²: room id per cell. Rooms are rectangles. */
  rooms: number[];
  /** Per room: index into `ROOMS`. */
  roomNames: number[];
  /** Row-major: -1, or an index into `OBJECTS` for a square nobody can stand on. */
  objects: number[];
  /** Per person, their statements. Person 0 is the victim; persons 1..size-1 are the suspects. */
  clues: Clue[][];
  /** Per person: the cell they stood on. */
  solution: number[];
  /** The only suspect in the victim's room. */
  culprit: number;
  /** Index into `VICTIM_NAMES`. */
  victimName: number;
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
  { id: '7', label: '7×7' },
  { id: '8', label: '8×8' },
  { id: '9', label: '9×9' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

export const VICTIM = 0;
/** Suspect names: person i is `NAMES[i - 1]`. Their initials are all different. */
export const NAMES = ['Ana', 'Bruno', 'Carla', 'Dani', 'Elsa', 'Fidel', 'Gala', 'Hugo'];
/** Names for the victim (translated when shown). They start with a V, which no suspect does. */
export const VICTIM_NAMES = ['Victor', 'Vera', 'Vicente', 'Valeria'];

const [KITCHEN, LOUNGE, LIBRARY, STUDY, BEDROOM, BATHROOM, HALL, GARAGE, PANTRY, DINING, CELLAR, ATTIC] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
];
/**
 * The rooms a house can have, in English (translated when shown): `name` as it reads in a statement, `label` as
 * written on the floor plan. A room of a bigger `size` class is never given less floor than one of a smaller class.
 */
export const ROOMS: { name: string; label: string; size: number }[] = [
  { name: 'the kitchen', label: 'Kitchen', size: 2 },
  { name: 'the lounge', label: 'Lounge', size: 3 },
  { name: 'the library', label: 'Library', size: 2 },
  { name: 'the study', label: 'Study', size: 2 },
  { name: 'the bedroom', label: 'Bedroom', size: 2 },
  { name: 'the bathroom', label: 'Bathroom', size: 1 },
  { name: 'the hall', label: 'Hall', size: 1 },
  { name: 'the garage', label: 'Garage', size: 3 },
  { name: 'the pantry', label: 'Pantry', size: 1 },
  { name: 'the dining room', label: 'Dining room', size: 3 },
  { name: 'the cellar', label: 'Cellar', size: 2 },
  { name: 'the attic', label: 'Attic', size: 2 },
];
const LIVING = [LOUNGE, LIBRARY, STUDY, BEDROOM, HALL, DINING];
/**
 * What can stand in a house. `rooms` lists the rooms (indices into `ROOMS`) an object suits; `once` marks the ones
 * a room has at most one of. New objects go at the end: saved puzzles refer to them by index.
 */
export const OBJECTS: { name: string; icon: string; rooms: number[]; once?: boolean }[] = [
  { name: 'a plant', icon: '🌿', rooms: [...LIVING, KITCHEN, BATHROOM] },
  { name: 'a TV', icon: '📺', rooms: [LOUNGE, BEDROOM, STUDY], once: true },
  { name: 'a piano', icon: '🎹', rooms: [LOUNGE, LIBRARY, DINING, HALL], once: true },
  { name: 'a bookcase', icon: '📚', rooms: [LIBRARY, STUDY, LOUNGE, BEDROOM, HALL] },
  { name: 'a bathtub', icon: '🛁', rooms: [BATHROOM], once: true },
  { name: 'a fireplace', icon: '🔥', rooms: [LOUNGE, LIBRARY, DINING, STUDY, BEDROOM], once: true },
  { name: 'a vase', icon: '🏺', rooms: LIVING },
  { name: 'a clock', icon: '⏰', rooms: [...LIVING, KITCHEN] },
  { name: 'a bed', icon: '🛏️', rooms: [BEDROOM, ATTIC], once: true },
  { name: 'a sofa', icon: '🛋️', rooms: [LOUNGE, LIBRARY, STUDY] },
  { name: 'a toilet', icon: '🚽', rooms: [BATHROOM], once: true },
  { name: 'a stove', icon: '🍳', rooms: [KITCHEN], once: true },
  { name: 'a car', icon: '🚗', rooms: [GARAGE], once: true },
  { name: 'a bicycle', icon: '🚲', rooms: [GARAGE, HALL, CELLAR] },
  { name: 'a box', icon: '📦', rooms: [GARAGE, PANTRY, CELLAR, ATTIC] },
  { name: 'a barrel', icon: '🛢️', rooms: [CELLAR, PANTRY, GARAGE] },
  { name: 'a suitcase', icon: '🧳', rooms: [ATTIC, BEDROOM, CELLAR, GARAGE, HALL] },
  { name: 'a lamp', icon: '💡', rooms: [...LIVING, ATTIC, CELLAR, GARAGE] },
  { name: 'a basket', icon: '🧺', rooms: [BATHROOM, BEDROOM, PANTRY, KITCHEN] },
  { name: 'a wine rack', icon: '🍷', rooms: [CELLAR, PANTRY, DINING, KITCHEN] },
  { name: 'a chair', icon: '🪑', rooms: [...LIVING, KITCHEN, ATTIC] },
];

/**
 * Technique levels of `solveLogic`. The plain ones, simplest first: reading the statements (and keeping out of the
 * row and column of anyone already placed), a square that leaves someone else nowhere to stand, a row or column only
 * one person can reach, and the one suspect in the victim's room.
 */
export const READING = 0;
export const CROWDING = 1;
export const LINES = 2;
export const SCENE = 3;
/** Everything short of trying squares out. */
export const PLAIN = SCENE;
export const LOOKAHEAD = 4;

type Layout = Pick<AlibiPuzzle, 'size' | 'rooms' | 'objects'>;

/** Object types in the squares beside `cell` (sharing a side, same room). */
function besideObjects(p: Layout, cell: number): number[] {
  const n = p.size;
  const r = Math.floor(cell / n);
  const c = cell % n;
  const out: number[] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const r2 = r + dr;
    const c2 = c + dc;
    if (r2 < 0 || c2 < 0 || r2 >= n || c2 >= n) continue;
    const j = r2 * n + c2;
    if (p.objects[j] >= 0 && p.rooms[j] === p.rooms[cell]) out.push(p.objects[j]);
  }
  return out;
}

/** Whether a statement that only involves the person's own square holds there. Null for the other kinds. */
function unaryHolds(p: Layout, clue: Clue, cell: number): boolean | null {
  const n = p.size;
  const r = Math.floor(cell / n);
  const c = cell % n;
  switch (clue.kind) {
    case 'room':
      return p.rooms[cell] === clue.room;
    case 'beside':
      return besideObjects(p, cell).includes(clue.object);
    case 'clear':
      return besideObjects(p, cell).length === 0;
    case 'row':
      return p.objects.some((o, i) => o === clue.object && Math.floor(i / n) === r);
    case 'col':
      return p.objects.some((o, i) => o === clue.object && i % n === c);
    case 'outer':
      return r === 0 || c === 0 || r === n - 1 || c === n - 1;
    default:
      return null;
  }
}

/**
 * Independent rule checker: everyone on a free square, one person per row and column, every statement true,
 * and exactly one suspect (the culprit) in the victim's room.
 */
export function validate(p: AlibiPuzzle, pos: number[]): boolean {
  const n = p.size;
  if (pos.length !== n || p.clues.length !== n) return false;
  if (pos.some((i) => !Number.isInteger(i) || i < 0 || i >= n * n || p.objects[i] >= 0)) return false;
  const row = (i: number) => Math.floor(i / n);
  const col = (i: number) => i % n;
  if (new Set(pos.map(row)).size !== n || new Set(pos.map(col)).size !== n) return false;
  const roomOf = (who: number) => p.rooms[pos[who]];
  for (let who = 0; who < n; who++) {
    for (const clue of p.clues[who]) {
      const here = pos[who];
      const unary = unaryHolds(p, clue, here);
      if (unary === false) return false;
      if (unary === true) continue;
      if (clue.kind === 'alone') {
        if (pos.some((_, q) => q !== who && roomOf(q) === roomOf(who))) return false;
        continue;
      }
      if (!('other' in clue) || clue.other === who || clue.other < 0 || clue.other >= n) return false;
      const there = pos[clue.other];
      const ok =
        clue.kind === 'with'
          ? p.rooms[here] === p.rooms[there]
          : clue.kind === 'diag'
            ? Math.abs(row(here) - row(there)) === 1 && Math.abs(col(here) - col(there)) === 1
            : clue.kind === 'above'
              ? row(here) < row(there)
              : clue.kind === 'below'
                ? row(here) > row(there)
                : clue.kind === 'left'
                  ? col(here) < col(there)
                  : col(here) > col(there);
      if (!ok) return false;
    }
  }
  const company = pos.flatMap((_, q) => (q !== VICTIM && roomOf(q) === roomOf(VICTIM) ? [q] : []));
  return company.length === 1 && company[0] === p.culprit;
}

/**
 * Solver model. Sets of cells are bitsets of `W` 32-bit words. `start` holds each person's cells after their own
 * one-person statements; `allow[(a * P + b) * C + cell]` is where b may stand when a stands on `cell`.
 */
interface Model {
  n: number;
  P: number;
  C: number;
  W: number;
  layout: Layout;
  roomBits: Int32Array;
  lineBits: Int32Array;
  start: Int32Array;
  allow: Int32Array;
  /** `linked[a * P + b]`: whether a statement is about a and b. */
  linked: Uint8Array;
}

/** The part of the model that depends only on the house, shared by every set of statements tried on it. */
interface Base {
  layout: Layout;
  W: number;
  /** The cells without an object. */
  free: Int32Array;
  roomBits: Int32Array;
  /** Rows first, then columns. */
  lineBits: Int32Array;
  /** Per cell: the free cells in another row and column. */
  apart: Int32Array;
  /** The squares each statement met so far leaves; see `ownBits` and `pairBits`. */
  seen: Map<string, Int32Array>;
}

function makeBase(layout: Layout): Base {
  const n = layout.size;
  const C = n * n;
  const W = Math.ceil(C / 32);
  const set = (a: Int32Array, at: number, cell: number) => (a[at * W + (cell >> 5)] |= 1 << (cell & 31));
  const free = new Int32Array(W);
  const roomBits = new Int32Array((Math.max(...layout.rooms) + 1) * W);
  const lineBits = new Int32Array(2 * n * W);
  const apart = new Int32Array(C * W);
  for (let i = 0; i < C; i++) {
    if (layout.objects[i] >= 0) continue;
    set(free, 0, i);
    set(roomBits, layout.rooms[i], i);
    set(lineBits, Math.floor(i / n), i);
    set(lineBits, n + (i % n), i);
    for (let j = 0; j < C; j++) {
      if (Math.floor(j / n) !== Math.floor(i / n) && j % n !== i % n) set(apart, j, i);
    }
  }
  return { layout, W, free, roomBits, lineBits, apart, seen: new Map() };
}

/** The cells a statement leaves its own speaker: all of them unless it is about their square alone. */
function ownBits(base: Base, clue: Clue): Int32Array {
  const { layout, W, seen } = base;
  const key = clue.kind + ('room' in clue ? clue.room : 'object' in clue ? clue.object : '');
  let bits = seen.get(key);
  if (!bits) {
    bits = new Int32Array(W);
    for (let i = 0; i < layout.objects.length; i++) {
      if (unaryHolds(layout, clue, i) !== false) bits[i >> 5] |= 1 << (i & 31);
    }
    seen.set(key, bits);
  }
  return bits;
}

/** Per cell: where the other may be when I am there, for a kind of two-person statement. */
function pairBits(base: Base, kind: string): Int32Array {
  const { layout, W, seen } = base;
  const n = layout.size;
  const C = n * n;
  let bits = seen.get(`pair ${kind}`);
  if (!bits) {
    bits = new Int32Array(C * W);
    for (let cell = 0; cell < C; cell++) {
      for (let j = 0; j < C; j++) {
        const dr = Math.floor(j / n) - Math.floor(cell / n);
        const dc = (j % n) - (cell % n);
        const ok =
          kind === 'with'
            ? layout.rooms[j] === layout.rooms[cell]
            : kind === 'apart'
              ? layout.rooms[j] !== layout.rooms[cell]
              : kind === 'diag'
                ? Math.abs(dr) === 1 && Math.abs(dc) === 1
                : kind === 'above'
                  ? dr > 0
                  : kind === 'below'
                    ? dr < 0
                    : kind === 'left'
                      ? dc > 0
                      : dc < 0;
        if (ok) bits[cell * W + (j >> 5)] |= 1 << (j & 31);
      }
    }
    seen.set(`pair ${kind}`, bits);
  }
  return bits;
}

const MIRROR: Record<string, string> = { with: 'with', apart: 'apart', diag: 'diag', above: 'below', below: 'above', left: 'right', right: 'left' };

function buildModel(base: Base, clues: Clue[][]): Model {
  const { layout, W, free, roomBits, lineBits, apart } = base;
  const n = layout.size;
  const P = n;
  const C = n * n;

  const start = new Int32Array(P * W);
  clues.forEach((list, a) => {
    start.set(free, a * W);
    for (const clue of list) ownBits(base, clue).forEach((bits, k) => (start[a * W + k] &= bits));
  });

  // Everyone stands in a different row and column.
  const allow = new Int32Array(P * P * C * W);
  for (let pair = 0; pair < P * P; pair++) allow.set(apart, pair * C * W);
  const linked = new Uint8Array(P * P);
  const restrict = (a: number, b: number, kind: string) => {
    linked[a * P + b] = 1;
    const at = (a * P + b) * C * W;
    pairBits(base, kind).forEach((bits, k) => (allow[at + k] &= bits));
  };
  clues.forEach((list, a) => {
    for (const clue of list) {
      if (clue.kind === 'alone') {
        for (let b = 0; b < P; b++) {
          if (b === a) continue;
          restrict(a, b, 'apart');
          restrict(b, a, 'apart');
        }
      } else if ('other' in clue) {
        restrict(a, clue.other, clue.kind);
        restrict(clue.other, a, MIRROR[clue.kind]);
      }
    }
  });

  return { n, P, C, W, layout, roomBits, lineBits, start, allow, linked };
}

const sizeOf = (d: Int32Array, from: number, W: number): number => {
  let count = 0;
  for (let k = 0; k < W; k++) for (let m = d[from + k]; m; m &= m - 1) count++;
  return count;
};

/** The only cell of a one-cell set. */
const onlyCell = (d: Int32Array, from: number, W: number): number => {
  for (let k = 0; k < W; k++) if (d[from + k]) return k * 32 + 31 - Math.clz32(d[from + k] & -d[from + k]);
  return -1;
};

/**
 * A square is out for someone if it leaves another person nowhere to stand. With `reading`, only as far as a
 * statement about the two says so or the other's square is known; otherwise also because the other is down to
 * squares in the same row or column. Stops after the first person who loses squares. Returns 1 if anyone did, 0 if
 * not and -1 on a contradiction, as do the other rules.
 */
function crowdRule(m: Model, d: Int32Array, reading: boolean): number {
  const { P, C, W, allow, linked } = m;
  const placed: boolean[] = [];
  for (let b = 0; b < P; b++) placed.push(sizeOf(d, b * W, W) === 1);
  for (let a = 0; a < P; a++) {
    let left = 0;
    let changed = 0;
    for (let k = 0; k < W; k++) {
      for (let bits = d[a * W + k]; bits; bits &= bits - 1) {
        const cell = k * 32 + 31 - Math.clz32(bits & -bits);
        let ok = true;
        for (let b = 0; b < P && ok; b++) {
          if (b === a || (reading && !placed[b] && !linked[a * P + b])) continue;
          const at = ((a * P + b) * C + cell) * W;
          let support = 0;
          for (let j = 0; j < W; j++) support |= allow[at + j] & d[b * W + j];
          ok = support !== 0;
        }
        if (ok) left++;
        else {
          d[a * W + k] &= ~(bits & -bits);
          changed = 1;
        }
      }
    }
    if (!left) return -1;
    if (changed) return 1;
  }
  return 0;
}

/** A row or column only one person can reach is theirs. Stops after the first line that tells something. */
function lineRule(m: Model, d: Int32Array): number {
  const { P, W, lineBits, n } = m;
  for (let line = 0; line < 2 * n; line++) {
    let who = -1;
    let count = 0;
    for (let a = 0; a < P; a++) {
      let hit = 0;
      for (let k = 0; k < W; k++) hit |= d[a * W + k] & lineBits[line * W + k];
      if (hit) {
        who = a;
        count++;
      }
    }
    if (!count) return -1;
    if (count > 1) continue;
    let changed = 0;
    for (let k = 0; k < W; k++) {
      const kept = d[who * W + k] & lineBits[line * W + k];
      if (kept !== d[who * W + k]) {
        d[who * W + k] = kept;
        changed = 1;
      }
    }
    if (changed) return 1;
  }
  return 0;
}

/** The victim's room holds exactly one suspect. */
function sceneRule(m: Model, d: Int32Array): number {
  const { P, C, W, allow, roomBits } = m;
  let changed = 0;
  // Per room: who could be in it and who certainly is.
  let room = -1;
  let oneRoom = true;
  let left = 0;
  for (let k = 0; k < W; k++) {
    for (let bits = d[k]; bits; bits &= bits - 1) {
      const cell = k * 32 + 31 - Math.clz32(bits & -bits);
      const g = m.layout.rooms[cell];
      let possible = 0;
      let certain = 0;
      for (let b = 1; b < P; b++) {
        const at = (b * C + cell) * W;
        let inside = 0;
        let outside = 0;
        for (let j = 0; j < W; j++) {
          inside |= d[b * W + j] & roomBits[g * W + j] & allow[at + j];
          outside |= d[b * W + j] & ~roomBits[g * W + j];
        }
        if (inside) possible++;
        if (!outside) certain++;
      }
      if (!possible || certain > 1) {
        d[k] &= ~(bits & -bits);
        changed = 1;
        continue;
      }
      left++;
      if (room >= 0 && room !== g) oneRoom = false;
      room = g;
    }
  }
  if (!left) return -1;
  if (!oneRoom) return changed;
  // The victim's room is known: its one suspect keeps the others out, or is the only one who can be there.
  const inside: number[] = [];
  const certain: number[] = [];
  for (let b = 1; b < P; b++) {
    let hit = 0;
    let outside = 0;
    for (let j = 0; j < W; j++) {
      hit |= d[b * W + j] & roomBits[room * W + j];
      outside |= d[b * W + j] & ~roomBits[room * W + j];
    }
    if (hit) inside.push(b);
    if (!outside) certain.push(b);
  }
  if (!inside.length || certain.length > 1) return -1;
  for (const b of inside) {
    const stays = inside.length === 1;
    if (!stays && (certain.length !== 1 || certain[0] === b)) continue;
    for (let j = 0; j < W; j++) {
      const kept = d[b * W + j] & (stays ? roomBits[room * W + j] : ~roomBits[room * W + j]);
      if (kept !== d[b * W + j]) {
        d[b * W + j] = kept;
        changed = 1;
      }
    }
    if (!sizeOf(d, b * W, W)) return -1;
  }
  return changed;
}

/** The plain deductions in the order of the technique levels. */
const RULES: ((m: Model, d: Int32Array) => number)[] = [
  (m, d) => crowdRule(m, d, true),
  (m, d) => crowdRule(m, d, false),
  lineRule,
  sceneRule,
];

/**
 * Plain deductions, simplest first and starting over after each one, until nothing changes. `steps[level]` counts
 * how often that technique was the simplest one that told something, and `maxLevel` leaves out the ones above it.
 * Returns false on a contradiction.
 */
function propagate(m: Model, d: Int32Array, steps?: number[], maxLevel = PLAIN): boolean {
  for (let level = 0; level <= Math.min(maxLevel, PLAIN); ) {
    const told = RULES[level](m, d);
    if (told < 0) return false;
    if (!told) level++;
    else {
      if (steps) steps[level]++;
      level = 0;
    }
  }
  return true;
}

/** One-step lookahead: drops every square that leads the plain deductions to a contradiction. */
function probe(m: Model, d: Int32Array): boolean | null {
  const { P, W } = m;
  const copy = new Int32Array(d.length);
  let progress = false;
  for (let a = 0; a < P; a++) {
    for (let k = 0; k < W; k++) {
      for (let bits = d[a * W + k]; bits; bits &= bits - 1) {
        if (sizeOf(d, a * W, W) === 1) break;
        copy.set(d);
        for (let j = 0; j < W; j++) copy[a * W + j] = j === k ? bits & -bits : 0;
        if (!propagate(m, copy)) {
          d[a * W + k] &= ~(bits & -bits);
          progress = true;
        }
      }
    }
    if (!sizeOf(d, a * W, W)) return null;
  }
  return progress;
}

export interface LogicResult {
  solved: boolean;
  /** Per person: their cell, or -1 while undecided. */
  positions: number[];
  /** Hardest technique used. */
  level: number;
  /** Per plain technique: how often it was needed because nothing simpler told anything. */
  steps: number[];
  /** Candidate squares left over, summed over the people (0 when solved). */
  open: number;
}

/** Solves by deduction only, never guessing. `maxLevel` caps the techniques used. */
export function solveLogic(p: Pick<AlibiPuzzle, 'size' | 'rooms' | 'objects' | 'clues'>, maxLevel = LOOKAHEAD): LogicResult {
  return solveWith(makeBase(p), p.clues, maxLevel);
}

function solveWith(base: Base, clues: Clue[][], maxLevel = LOOKAHEAD): LogicResult {
  const m = buildModel(base, clues);
  const { P, W } = m;
  const d = m.start.slice();
  const steps = new Array<number>(PLAIN + 1).fill(0);
  let sound = propagate(m, d, steps, maxLevel);
  let level = steps.reduce((top, count, k) => (count ? k : top), READING);
  while (sound && maxLevel >= LOOKAHEAD) {
    let open = 0;
    for (let a = 0; a < P; a++) open += sizeOf(d, a * W, W) - 1;
    if (!open) break;
    const progress = probe(m, d);
    if (!progress) {
      sound = progress !== null;
      break;
    }
    level = LOOKAHEAD;
    sound = propagate(m, d, steps);
  }
  const positions: number[] = [];
  let open = 0;
  for (let a = 0; a < P; a++) {
    const size = sound ? sizeOf(d, a * W, W) : 0;
    positions.push(size === 1 ? onlyCell(d, a * W, W) : -1);
    open += sound ? size - 1 : m.C;
  }
  return { solved: sound && open === 0, positions, level, steps, open };
}

/** Counts solutions up to `limit`: the plain deductions plus backtracking, with `validate` checking every leaf. */
export function countSolutions(p: AlibiPuzzle, limit = 2): number {
  const m = buildModel(makeBase(p), p.clues);
  const { P, W } = m;
  let count = 0;
  const go = (d: Int32Array): void => {
    if (!propagate(m, d)) return;
    let best = -1;
    let bestSize = Infinity;
    for (let a = 0; a < P; a++) {
      const size = sizeOf(d, a * W, W);
      if (size > 1 && size < bestSize) [best, bestSize] = [a, size];
    }
    if (best < 0) {
      if (validate(p, Array.from({ length: P }, (_, a) => onlyCell(d, a * W, W)))) count++;
      return;
    }
    for (let k = 0; k < W && count < limit; k++) {
      for (let bits = d[best * W + k]; bits && count < limit; bits &= bits - 1) {
        const next = d.slice();
        for (let j = 0; j < W; j++) next[best * W + j] = j === k ? bits & -bits : 0;
        go(next);
      }
    }
  };
  go(m.start.slice());
  return count;
}

/** Cuts the house into rectangular rooms, always splitting one of the biggest rooms along its longer side. */
function makeRooms(n: number, rng: Rng): number[] {
  const target = n <= 6 ? n - 1 : n;
  const rects = [{ r: 0, c: 0, h: n, w: n }];
  while (rects.length < target) {
    const splittable = rects.filter((q) => q.h >= 4 || q.w >= 4).sort((a, b) => b.h * b.w - a.h * a.w);
    if (!splittable.length) break;
    const q = splittable[Math.min(splittable.length - 1, randInt(rng, 2))];
    const tall = q.h >= 4 && (q.w < 4 || q.h > q.w || (q.h === q.w && rng() < 0.5));
    const cut = 2 + randInt(rng, (tall ? q.h : q.w) - 3);
    rects.splice(rects.indexOf(q), 1);
    if (tall) rects.push({ ...q, h: cut }, { ...q, r: q.r + cut, h: q.h - cut });
    else rects.push({ ...q, w: cut }, { ...q, c: q.c + cut, w: q.w - cut });
  }
  // Number the rooms in reading order of their top-left corners.
  rects.sort((a, b) => a.r - b.r || a.c - b.c);
  const rooms = new Array<number>(n * n).fill(0);
  rects.forEach((q, g) => {
    for (let r = q.r; r < q.r + q.h; r++) for (let c = q.c; c < q.c + q.w; c++) rooms[r * n + c] = g;
  });
  return rooms;
}

/** Hands each room a name: the names are drawn at random, then the roomier kinds go to the bigger rooms. */
function nameRooms(rooms: number[], rng: Rng): number[] {
  const count = Math.max(...rooms) + 1;
  const area = new Array<number>(count).fill(0);
  for (const g of rooms) area[g]++;
  // Both lists are shuffled first and the sorts are stable, so ties fall at random.
  const names = shuffle(rng, ROOMS.map((_, i) => i)).slice(0, count).sort((a, b) => ROOMS[a].size - ROOMS[b].size);
  const bySize = shuffle(rng, area.map((_, g) => g)).sort((a, b) => area[a] - area[b]);
  const out = new Array<number>(count);
  bySize.forEach((g, k) => (out[g] = names[k]));
  return out;
}

/**
 * Picks kinds of object for the given squares so that each one suits its room. A try draws `pieces` kinds that
 * come singly (a bathtub, a bed…) and then `kinds` more, covering the rooms that still need one; every square
 * takes a fitting piece not yet placed, or else the fitting kind used least so far, new to its room if possible.
 * Of several tries, the one that repeats an object within a room least is kept, then the one whose commonest kind
 * is rarest, so that no single kind fills the house.
 */
function furnish(
  spots: number[],
  rooms: number[],
  roomNames: number[],
  kinds: number,
  pieces: number,
  rng: Rng,
): number[] | null {
  const kindOf = (cell: number) => roomNames[rooms[cell]];
  const fits = (o: number, room: number) => OBJECTS[o].rooms.includes(room);
  const needed = [...new Set(spots.map(kindOf))];
  const usable = OBJECTS.flatMap((o, i) => (needed.some((room) => o.rooms.includes(room)) ? [i] : []));
  let best: number[] | null = null;
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 60; attempt++) {
    const types = shuffle(rng, usable.filter((o) => OBJECTS[o].once)).slice(0, pieces);
    const total = types.length + kinds;
    while (types.length < total) {
      const bare = needed.filter((room) => !types.some((o) => fits(o, room)));
      const last = types.length === total - 1;
      const options = usable.filter((o) => {
        if (types.includes(o)) return false;
        const covers = bare.filter((room) => fits(o, room)).length;
        return last ? covers === bare.length : covers > 0 || !bare.length;
      });
      if (!options.length) break;
      types.push(options[randInt(rng, options.length)]);
    }
    if (types.length < total) continue;
    const used = new Map<number, number>(types.map((o) => [o, 0]));
    const inRoom = new Set<string>();
    const out: number[] = [];
    let repeats = 0;
    for (const cell of spots) {
      const rank = (o: number) =>
        inRoom.has(`${rooms[cell]}:${o}`) ? 1000 : OBJECTS[o].once && !used.get(o) ? -1 : used.get(o)!;
      const pick = shuffle(rng, types.filter((o) => fits(o, kindOf(cell)))).sort((a, b) => rank(a) - rank(b))[0];
      if (inRoom.has(`${rooms[cell]}:${pick}`)) repeats += OBJECTS[pick].once ? Infinity : 1;
      inRoom.add(`${rooms[cell]}:${pick}`);
      used.set(pick, used.get(pick)! + 1);
      out.push(pick);
    }
    const counts = [...used.values()];
    const score = repeats * spots.length + Math.max(...counts);
    if (score < bestScore && counts.every(Boolean)) [best, bestScore] = [out, score];
  }
  return best;
}

/**
 * Scatters objects of a few kinds, never more than two in a line so every row and column keeps room to stand.
 * Null when the squares picked can't be furnished sensibly.
 */
function makeObjects(n: number, rooms: number[], roomNames: number[], rng: Rng): number[] | null {
  const objects = new Array<number>(n * n).fill(-1);
  const perLine = new Array<number>(2 * n).fill(0);
  const spots: number[] = [];
  for (const cell of shuffle(rng, objects.map((_, i) => i))) {
    if (spots.length >= Math.round(n * 1.4)) break;
    const r = Math.floor(cell / n);
    const c = cell % n;
    if (perLine[r] >= 2 || perLine[n + c] >= 2) continue;
    perLine[r]++;
    perLine[n + c]++;
    spots.push(cell);
  }
  const types = furnish(spots, rooms, roomNames, n <= 6 ? 3 : 4, n <= 6 ? 1 : 2, rng);
  if (!types) return null;
  spots.forEach((cell, k) => (objects[cell] = types[k]));
  return objects;
}

/** A random placement, one person per row and column on free squares, with a victim who has one room-mate. */
function makeSolution(layout: Layout, rng: Rng): { solution: number[]; culprit: number } | null {
  const n = layout.size;
  for (let attempt = 0; attempt < 40; attempt++) {
    const cols: number[] = [];
    const used = new Set<number>();
    const fill = (r: number): boolean => {
      if (r === n) return true;
      for (const c of shuffle(rng, Array.from({ length: n }, (_, i) => i))) {
        if (used.has(c) || layout.objects[r * n + c] >= 0) continue;
        used.add(c);
        cols[r] = c;
        if (fill(r + 1)) return true;
        used.delete(c);
      }
      return false;
    };
    if (!fill(0)) return null;
    const cells = cols.map((c, r) => r * n + c);
    const byRoom = new Map<number, number[]>();
    for (const cell of cells) byRoom.set(layout.rooms[cell], [...(byRoom.get(layout.rooms[cell]) ?? []), cell]);
    const pairs = [...byRoom.values()].filter((list) => list.length === 2);
    if (!pairs.length) continue;
    const scene = shuffle(rng, [...pairs[randInt(rng, pairs.length)]]);
    const others = shuffle(rng, cells.filter((cell) => !scene.includes(cell)));
    const culprit = 1 + randInt(rng, n - 1);
    const solution = [scene[0]];
    for (let who = 1; who < n; who++) solution.push(who === culprit ? scene[1] : others.pop()!);
    return { solution, culprit };
  }
  return null;
}

/** How readily each kind of statement is picked. */
const WEIGHT: Record<Clue['kind'], number> = {
  room: 3,
  beside: 3,
  clear: 0.7,
  row: 1.5,
  col: 1.5,
  outer: 1,
  alone: 2.5,
  with: 2.5,
  diag: 3,
  above: 0.4,
  below: 0.4,
  left: 0.4,
  right: 0.4,
};

/**
 * How much work a solve is, from the `steps` of `solveLogic`: the number of times reading the statements told
 * nothing more and one of the other techniques had to get things going again.
 */
export const effort = (steps: number[]): number => steps[CROWDING] + steps[LINES] + steps[SCENE];

interface Level {
  weight: Record<Clue['kind'], number>;
  /** Statements naming a room, at most. */
  maxRooms: (n: number) => number;
  /** Second statements, at most. */
  maxExtra: (n: number) => number;
  /** The hardest technique the statements are chosen to need. */
  solver: number;
  /** The effort a case of size `n` must take, from least to most. */
  effort: (n: number) => [number, number];
}

/**
 * Effort a Medium and a Hard case of each size must reach. An Easy case takes none, so one is the least that sets
 * Medium apart; the bigger houses, where a single stuck moment is easily missed, ask for a little more. Hard is
 * about twice what a typical Medium case takes, and a Medium case stays under it.
 */
export const MEDIUM_EFFORT: Record<number, number> = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 3 };
export const HARD_EFFORT: Record<number, number> = { 5: 5, 6: 5, 7: 7, 8: 10, 9: 12 };
/** Changes tried per person when reworking a case whose effort is too low. */
const HARDEN_STEPS = 20;
/**
 * Cases built for one puzzle before giving up and using the one that came closest to its level. Only there so the
 * loop is sure to end: a case fits at the first or second go nearly always, and none of thousands needed a tenth.
 */
const ATTEMPTS = 60;

/**
 * What each difficulty (by variant suffix) asks of a case. Easy can be solved by reading the statements alone, and
 * more of them name a room or a neighbouring object. Medium can't: reading gets stuck `MEDIUM_EFFORT` times or
 * more, though fewer than `HARD_EFFORT`. Hard names few rooms, hands out half as many second statements at most and
 * gets stuck that often or more. Medium and Hard are reworked until their effort is high enough.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: {
    weight: { ...WEIGHT, room: 5, beside: 5 },
    maxRooms: (n) => n,
    maxExtra: (n) => n,
    solver: READING,
    effort: () => [0, 0],
  },
  '': {
    weight: WEIGHT,
    maxRooms: (n) => Math.ceil(n / 2),
    maxExtra: (n) => n,
    solver: PLAIN,
    effort: (n) => [MEDIUM_EFFORT[n], HARD_EFFORT[n] - 1],
  },
  h: {
    weight: { ...WEIGHT, room: 1, beside: 2, clear: 1.5, outer: 1.5, above: 0.8, below: 0.8, left: 0.8, right: 0.8 },
    maxRooms: () => 2,
    maxExtra: (n) => Math.floor(n / 2),
    solver: PLAIN,
    effort: (n) => [HARD_EFFORT[n], Infinity],
  },
};

/** Every true statement about one person. Nothing links the victim to a room-mate: that is for the player to find. */
function trueClues(layout: Layout, solution: number[], who: number): Clue[] {
  const n = layout.size;
  const here = solution[who];
  const out: Clue[] = [{ kind: 'room', room: layout.rooms[here] }];
  const types = [...new Set(layout.objects.filter((o) => o >= 0))];
  for (const object of types) {
    for (const kind of ['beside', 'row', 'col'] as const) {
      if (unaryHolds(layout, { kind, object }, here)) out.push({ kind, object });
    }
  }
  for (const kind of ['clear', 'outer'] as const) if (unaryHolds(layout, { kind }, here)) out.push({ kind });
  const mates = solution.filter((cell, q) => q !== who && layout.rooms[cell] === layout.rooms[here]).length;
  if (!mates) out.push({ kind: 'alone' });
  for (let other = 0; other < n; other++) {
    if (other === who) continue;
    const there = solution[other];
    const dr = Math.floor(there / n) - Math.floor(here / n);
    const dc = (there % n) - (here % n);
    if (who !== VICTIM && other !== VICTIM && layout.rooms[there] === layout.rooms[here]) out.push({ kind: 'with', other });
    if (Math.abs(dr) === 1 && Math.abs(dc) === 1) out.push({ kind: 'diag', other });
    out.push({ kind: dr > 0 ? 'above' : 'below', other }, { kind: dc > 0 ? 'left' : 'right', other });
  }
  return out;
}

/**
 * Hands out statements: one each to start with, then swaps or adds statements for whoever the level's deductions
 * can't place, keeping a change only when it leaves fewer open squares. Lookahead is never counted on, so a case
 * can be worked through without trying squares out. Returns null when that doesn't reach a solved puzzle. A case
 * that takes less effort than its level asks is then reworked, dropping second statements and swapping others
 * while it stays solved and its effort neither falls nor passes the most the level allows.
 */
function chooseClues(
  layout: Layout,
  solution: number[],
  rng: Rng,
  level: Level,
): { clues: Clue[][]; effort: number } | null {
  const n = layout.size;
  const base = makeBase(layout);
  const pools = solution.map((_, who) => trueClues(layout, solution, who));
  const clues: Clue[][] = solution.map(() => []);
  const maxRooms = level.maxRooms(n);
  const maxExtra = level.maxExtra(n);

  const allowed = (who: number, clue: Clue, skip?: Clue): boolean => {
    const mine = clues[who].filter((x) => x !== skip);
    if (mine.some((x) => x.kind === clue.kind)) return false;
    if (clue.kind === 'room' && clues.flat().filter((x) => x !== skip && x.kind === 'room').length >= maxRooms) return false;
    if ('other' in clue) {
      // Don't say the same thing from both sides, or two things about the same pair.
      if (mine.some((x) => 'other' in x && x.other === clue.other)) return false;
      if (clues[clue.other].some((x) => 'other' in x && x.other === who)) return false;
    }
    return true;
  };
  const draw = (who: number, skip?: Clue): Clue | null => {
    const options = pools[who].filter((clue) => clue !== skip && allowed(who, clue, skip));
    let roll = rng() * options.reduce((sum, clue) => sum + level.weight[clue.kind], 0);
    for (const clue of options) {
      roll -= level.weight[clue.kind];
      if (roll < 0) return clue;
    }
    return options[options.length - 1] ?? null;
  };

  for (const who of shuffle(rng, solution.map((_, i) => i))) {
    const clue = draw(who);
    if (!clue) return null;
    clues[who].push(clue);
  }

  let res = solveWith(base, clues, level.solver);
  for (let step = 0; step < 14 * n && !res.solved; step++) {
    const stuck = res.positions.flatMap((cell, who) => (cell < 0 ? [who] : []));
    const who = stuck[randInt(rng, stuck.length)];
    const extra = clues.reduce((sum, list) => sum + list.length - 1, 0);
    const before = clues[who].slice();
    if (clues[who].length < 2 && extra < maxExtra && rng() < 0.4) {
      const clue = draw(who);
      if (!clue) continue;
      clues[who].push(clue);
    } else {
      const at = randInt(rng, clues[who].length);
      const clue = draw(who, clues[who][at]);
      if (!clue) continue;
      clues[who][at] = clue;
    }
    const next = solveWith(base, clues, level.solver);
    if (next.open < res.open) res = next;
    else clues[who] = before;
  }
  if (!res.solved) return null;

  const [least, most] = level.effort(n);
  let reached = effort(res.steps);
  for (let step = 0; step < HARDEN_STEPS * n && reached < least; step++) {
    const who = randInt(rng, n);
    const before = clues[who].slice();
    if (before.length > 1 && rng() < 0.5) clues[who].splice(randInt(rng, 2), 1);
    else {
      const at = randInt(rng, before.length);
      const clue = draw(who, before[at]);
      if (!clue) continue;
      clues[who][at] = clue;
    }
    const next = solveWith(base, clues, PLAIN);
    if (next.solved && effort(next.steps) >= reached && effort(next.steps) <= most) reached = effort(next.steps);
    else clues[who] = before;
  }
  return { clues, effort: reached };
}

/**
 * Builds a case with a single solution that the plain deductions reach. The variant is a size followed by a
 * difficulty suffix (see `VARIANTS` and `LEVELS`). Cases are built until one fits the level; should `ATTEMPTS` of
 * them miss it, which isn't expected to happen, the closest is used.
 */
export function generate(variant: string, seed: number): AlibiPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const level = LEVELS[difficulty];
  const [least, most] = level.effort(n);
  const rng = mulberry32(seed);
  let best: AlibiPuzzle | null = null;
  let bestMiss = Infinity;
  for (let attempt = 1; ; ) {
    const rooms = makeRooms(n, rng);
    const roomNames = nameRooms(rooms, rng);
    const objects = makeObjects(n, rooms, roomNames, rng);
    if (!objects) continue;
    const layout: Layout = { size: n, rooms, objects };
    const placed = makeSolution(layout, rng);
    if (!placed) continue;
    const chosen = chooseClues(layout, placed.solution, rng, level);
    if (!chosen) continue;
    const puzzle: AlibiPuzzle = {
      ...layout,
      roomNames,
      clues: chosen.clues,
      solution: placed.solution,
      culprit: placed.culprit,
      victimName: randInt(rng, VICTIM_NAMES.length),
      variant: size + difficulty,
      seed,
    };
    const miss = Math.max(0, least - chosen.effort, chosen.effort - most);
    if (miss < bestMiss) [best, bestMiss] = [puzzle, miss];
    if (!bestMiss || attempt++ >= ATTEMPTS) return best!;
  }
}
