import { describe, expect, it } from 'vitest';
import {
  cageOf,
  cagePass,
  CAGES,
  CONFINED,
  countSolutions,
  createContext,
  DEFAULT_VARIANT,
  generate,
  HARD_STEPS,
  HIDDEN,
  hiddenSingles,
  nakedSingles,
  nakedSubsets,
  opSymbol,
  SIZES,
  solveLogic,
  SUBSETS,
  validate,
  VARIANTS,
  type Cage,
  type CalcudokuPuzzle,
  cageBroken,
} from './logic';

const puzzleOf = (size: number, cages: Cage[], solution: number[] = []): CalcudokuPuzzle => ({
  size,
  cages,
  solution,
  variant: String(size),
  seed: 0,
});

const mask = (...digits: number[]) => digits.reduce((m, d) => m | (1 << (d - 1)), 0);
const freshCandidates = (size: number) => new Uint16Array(size * size).fill((1 << size) - 1);

const connected = (cells: number[], n: number) => {
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of cells) {
      const adjacent = Math.abs(j - i) === n || (Math.abs(j - i) === 1 && Math.floor(j / n) === Math.floor(i / n));
      if (adjacent && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === cells.length;
};

// Hand-made 4×4 puzzle with a unique, logic-solvable solution.
const SOLUTION_4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
const PUZZLE_4 = puzzleOf(
  4,
  [
    { cells: [0, 1], op: '+', target: 3 },
    { cells: [2, 6], op: '+', target: 4 },
    { cells: [4, 8], op: '+', target: 5 },
    { cells: [5, 9], op: '/', target: 4 },
    { cells: [3, 7], op: '-', target: 2 },
    { cells: [10, 11, 15], op: '*', target: 12 },
    { cells: [12, 13], op: '*', target: 12 },
    { cells: [14], op: '=', target: 2 },
  ],
  SOLUTION_4,
);

// A 4×4 with large cages and no givens: it needs a digit confined to a cage's row (the 1 of the "1−" cage).
const HARD_4 = puzzleOf(
  4,
  [
    { cells: [0, 1, 4], op: '+', target: 6 },
    { cells: [6, 7, 11, 15], op: '+', target: 12 },
    { cells: [5, 8, 9, 12], op: '*', target: 36 },
    { cells: [10, 13, 14], op: '*', target: 8 },
    { cells: [2, 3], op: '-', target: 1 },
  ],
  [4, 1, 3, 2, 1, 2, 4, 3, 2, 3, 1, 4, 3, 4, 2, 1],
);

describe('calcudoku helpers', () => {
  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['4e', '4', '4h', '5e', '5', '5h', '6e', '6', '6h']);
    expect(VARIANTS.find((v) => v.id === '6h')?.label).toBe('6×6 Hard');
    expect(SIZES.some((v) => v.id === DEFAULT_VARIANT)).toBe(true);
  });

  it('maps cells to cages and ops to symbols', () => {
    const owner = cageOf(PUZZLE_4);
    expect(owner).toHaveLength(16);
    expect(owner[0]).toBe(0);
    expect(owner[15]).toBe(5);
    expect(owner[14]).toBe(7);
    expect(['+', '-', '*', '/', '='].map((op) => opSymbol(op as Cage['op']))).toEqual(['+', '−', '×', '÷', '']);
  });
});

describe('calcudoku validate', () => {
  it('accepts the solution', () => {
    expect(validate(PUZZLE_4, SOLUTION_4)).toBe(true);
  });

  it('rejects out-of-range or incomplete grids', () => {
    expect(validate(PUZZLE_4, SOLUTION_4.slice(1))).toBe(false);
    expect(validate(PUZZLE_4, SOLUTION_4.map((v, i) => (i === 0 ? 0 : v)))).toBe(false);
    expect(validate(PUZZLE_4, SOLUTION_4.map((v, i) => (i === 0 ? 5 : v)))).toBe(false);
  });

  it('rejects repeated digits in a row', () => {
    // A single all-covering cage isolates the Latin square rules.
    const p = puzzleOf(4, [{ cells: Array.from({ length: 16 }, (_, i) => i), op: '+', target: 40 }]);
    const grid = [...SOLUTION_4];
    [grid[0], grid[4]] = [grid[4], grid[0]];
    expect(validate(p, SOLUTION_4)).toBe(true);
    expect(validate(p, grid)).toBe(false);
  });

  it('rejects repeated digits in a column', () => {
    const p = puzzleOf(4, [{ cells: Array.from({ length: 16 }, (_, i) => i), op: '+', target: 40 }]);
    const grid = [...SOLUTION_4];
    [grid[0], grid[1]] = [grid[1], grid[0]];
    expect(validate(p, grid)).toBe(false);
  });

  it('rejects a grid that misses a cage target', () => {
    // Swapping rows 0 and 1 keeps a Latin square but breaks the cages.
    const grid = [...SOLUTION_4.slice(4, 8), ...SOLUTION_4.slice(0, 4), ...SOLUTION_4.slice(8)];
    expect(validate(PUZZLE_4, grid)).toBe(false);
    const wrongOp = { ...PUZZLE_4, cages: PUZZLE_4.cages.map((c, i) => (i === 0 ? { ...c, op: '/' as const } : c)) };
    expect(validate(wrongOp, SOLUTION_4)).toBe(false);
  });

  it('rejects cages that do not partition the grid', () => {
    expect(validate({ ...PUZZLE_4, cages: PUZZLE_4.cages.slice(1) }, SOLUTION_4)).toBe(false);
    const overlap = { ...PUZZLE_4, cages: [...PUZZLE_4.cages, { cells: [14], op: '=' as const, target: 2 }] };
    expect(validate(overlap, SOLUTION_4)).toBe(false);
  });
});

describe('calcudoku countSolutions', () => {
  it('reports an ambiguous puzzle', () => {
    const p = puzzleOf(2, [
      { cells: [0, 1], op: '+', target: 3 },
      { cells: [2, 3], op: '+', target: 3 },
    ]);
    expect(countSolutions(p)).toBe(2);
    expect(countSolutions(p, 1)).toBe(1);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('counts a unique puzzle once and an impossible one zero times', () => {
    expect(countSolutions(PUZZLE_4)).toBe(1);
    const impossible = puzzleOf(2, [
      { cells: [0, 1], op: '+', target: 4 },
      { cells: [2, 3], op: '+', target: 3 },
    ]);
    expect(countSolutions(impossible)).toBe(0);
    expect(solveLogic(impossible).solved).toBe(false);
  });
});

describe('calcudoku logic techniques', () => {
  it('cage propagation restricts candidates to valid assignments', () => {
    const p = puzzleOf(4, [
      { cells: [0, 1], op: '/', target: 2 },
      { cells: [4, 5], op: '-', target: 3 },
    ]);
    const cand = freshCandidates(4);
    cagePass(createContext(p), cand, false);
    expect(cand[0]).toBe(mask(1, 2, 4));
    expect(cand[1]).toBe(mask(1, 2, 4));
    expect(cand[4]).toBe(mask(1, 4));
  });

  it('cage propagation allows repeats only across different rows and columns', () => {
    // L-shaped cage: cells 1 and 4 may repeat, cells 0/1 and 0/4 may not. Only 2,1,1 sums to 4.
    const p = puzzleOf(4, [{ cells: [0, 1, 4], op: '+', target: 4 }]);
    const cand = freshCandidates(4);
    cagePass(createContext(p), cand, false);
    expect([cand[0], cand[1], cand[4]]).toEqual([mask(2), mask(1), mask(1)]);
  });

  it('eliminates digits confined to a cage from the rest of the row/column', () => {
    // 4 = 1×4 only (2×2 would repeat in the row), so 1 and 4 leave the rest of row 0.
    const p = puzzleOf(4, [{ cells: [0, 1], op: '*', target: 4 }]);
    const ctx = createContext(p);
    const cand = freshCandidates(4);
    cagePass(ctx, cand, false);
    expect(cand[2]).toBe(mask(1, 2, 3, 4));
    cagePass(ctx, cand);
    expect([cand[2], cand[3]]).toEqual([mask(2, 3), mask(2, 3)]);
    expect(cand[4]).toBe(mask(1, 2, 3, 4));
  });

  it('eliminates digits confined to a vertical cage from the rest of the column', () => {
    // 7 = 3+4 only, so 3 and 4 leave the rest of column 0.
    const p = puzzleOf(4, [{ cells: [0, 4], op: '+', target: 7 }]);
    const cand = freshCandidates(4);
    cagePass(createContext(p), cand);
    expect([cand[8], cand[12]]).toEqual([mask(1, 2), mask(1, 2)]);
    expect(cand[1]).toBe(mask(1, 2, 3, 4));
  });

  it('naked singles remove solved digits from peers', () => {
    const ctx = createContext(puzzleOf(4, []));
    const cand = freshCandidates(4);
    cand[5] = mask(3);
    expect(nakedSingles(ctx, cand)).toBe(1);
    expect(cand[4]).toBe(mask(1, 2, 4));
    expect(cand[1]).toBe(mask(1, 2, 4));
    expect(cand[0]).toBe(mask(1, 2, 3, 4));
  });

  it('hidden singles place a digit with one spot in a line', () => {
    const ctx = createContext(puzzleOf(4, []));
    const cand = freshCandidates(4);
    cand[0] = cand[1] = cand[3] = mask(1, 2, 3);
    expect(hiddenSingles(ctx, cand)).toBe(1);
    expect(cand[2]).toBe(mask(4));
  });

  it('naked pairs and triples eliminate from the rest of the line', () => {
    const ctx = createContext(puzzleOf(4, []));
    const pair = freshCandidates(4);
    pair[0] = pair[1] = mask(1, 2);
    expect(nakedSubsets(ctx, pair)).toBe(1);
    expect([pair[2], pair[3]]).toEqual([mask(3, 4), mask(3, 4)]);

    const triple = freshCandidates(4);
    triple[0] = mask(1, 2);
    triple[4] = mask(2, 3);
    triple[8] = mask(1, 3);
    nakedSubsets(ctx, triple);
    expect(triple[12]).toBe(mask(4));
    expect(triple[1]).toBe(mask(1, 2, 3, 4));
  });

  it('solves a hand-made puzzle by logic', () => {
    expect(solveLogic(PUZZLE_4)).toMatchObject({ solved: true, grid: SOLUTION_4 });
  });

  it('respects the technique tier and counts what each tier was needed for', () => {
    expect(solveLogic(PUZZLE_4, CAGES).solved).toBe(false);
    const hidden = solveLogic(PUZZLE_4, HIDDEN);
    expect(hidden.solved).toBe(true);
    expect(hidden.steps.slice(HIDDEN)).toEqual([1, 0, 0]);
    expect(solveLogic(HARD_4, HIDDEN).solved).toBe(false);
    const confined = solveLogic(HARD_4, CONFINED);
    expect(confined).toMatchObject({ solved: true, grid: HARD_4.solution });
    expect(confined.steps.slice(HIDDEN)).toEqual([0, 1, 0]);
    expect(solveLogic(HARD_4)).toEqual(confined);
  });
});

describe('calcudoku generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('5', 42)).toEqual(generate('5', 42));
    expect(generate('5', 42)).not.toEqual(generate('5', 43));
  });

  it('falls back to the default variant', () => {
    expect(generate('9', 1)).toEqual(generate(DEFAULT_VARIANT, 1));
  });

  /** Cages per puzzle over the seeds of each variant, collected by the tests below. */
  const meanCages: Record<string, number> = {};
  for (const { id } of VARIANTS) {
    it(
      `produces unique, logic-solvable, well-formed ${id} puzzles of the right difficulty`,
      () => {
        const n = parseInt(id, 10);
        const [easy, hard] = [id.endsWith('e'), id.endsWith('h')];
        // Hard puzzles take longer to make.
        const seeds = hard ? 2 : 5;
        meanCages[id] = 0;
        for (let seed = 1; seed <= seeds; seed++) {
          const p = generate(id, seed * 104729);
          expect(p.size).toBe(n);
          expect(p.variant).toBe(id);
          expect(p.solution).toHaveLength(n * n);
          expect(validate(p, p.solution)).toBe(true);
          expect(countSolutions(p)).toBe(1);
          const { steps, ...solved } = solveLogic(p);
          expect(solved).toEqual({ solved: true, grid: p.solution });
          // Easy falls to cage arithmetic and naked singles, Medium doesn't, and Hard needs the top tiers repeatedly.
          expect(solveLogic(p, CAGES).solved).toBe(easy);
          if (hard) expect(steps[CONFINED] + steps[SUBSETS]).toBeGreaterThanOrEqual(HARD_STEPS[n]);
          expect(p.cages.filter((c) => c.op === '=').length).toBeLessThanOrEqual(hard ? 0 : easy ? 4 : 2);
          expect(cageOf(p).every((c) => c >= 0)).toBe(true);
          meanCages[id] += p.cages.length / seeds;
          for (const { cells, op, target } of p.cages) {
            expect(cells).toEqual([...cells].sort((a, b) => a - b));
            expect(connected(cells, n)).toBe(true);
            expect(cells.length).toBeLessThanOrEqual(4);
            if (op === '=') expect([cells.length, p.solution[cells[0]]]).toEqual([1, target]);
            else expect(cells.length).toBeGreaterThanOrEqual(2);
            if (op === '-' || op === '/') expect(cells).toHaveLength(2);
          }
        }
      },
      30_000,
    );
  }

  it('makes the cages larger the harder the level', () => {
    for (const { id } of SIZES) {
      expect(meanCages[`${id}e`]).toBeGreaterThan(meanCages[id]);
      expect(meanCages[id]).toBeGreaterThan(meanCages[`${id}h`]);
    }
  });
});

describe('cageBroken', () => {
  it.each([
    ['+', 5, [1, 2, 2], false],
    ['+', 5, [1, 2, 3], true],
    ['-', 1, [1, 3], true],
    ['-', 2, [1, 3], false],
    ['*', 6, [1, 2, 3], false],
    ['*', 6, [2, 2, 3], true],
    ['/', 2, [2, 4], false],
    ['/', 2, [2, 5], true],
    ['+', 5, [4, 4, 0], false],
  ] as const)('%s%d with %j: %s', (op, target, values, broken) =>
    expect(cageBroken({ op, target, cells: values.map((_, i) => i) }, [...values])).toBe(broken));
});
