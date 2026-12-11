import { describe, expect, it } from 'vitest';
import {
  CROWDING,
  DEFAULT_VARIANT,
  HARD_EFFORT,
  LINES,
  MEDIUM_EFFORT,
  NAMES,
  OBJECTS,
  PLAIN,
  READING,
  ROOMS,
  SCENE,
  SIZES,
  VARIANTS,
  VICTIM,
  VICTIM_NAMES,
  countSolutions,
  effort,
  generate,
  solveLogic,
  validate,
  type AlibiPuzzle,
  type Clue,
} from './logic';

/**
 * A 3×3 house: the left column is room 0, the rest room 1, no objects. The victim stands top middle, the culprit
 * (person 1) middle right and person 2 bottom left.
 */
const tiny = (clues: Clue[][]): AlibiPuzzle => ({
  size: 3,
  rooms: [0, 1, 1, 0, 1, 1, 0, 1, 1],
  roomNames: [0, 1],
  objects: new Array(9).fill(-1),
  clues,
  solution: [1, 5, 6],
  culprit: 1,
  victimName: 0,
  variant: '3',
  seed: 0,
});

const UNIQUE = tiny([
  [{ kind: 'above', other: 1 }],
  [{ kind: 'right', other: 0 }],
  [{ kind: 'room', room: 0 }, { kind: 'below', other: 1 }],
]);
// Without person 1's statement the victim and the culprit can swap columns.
const AMBIGUOUS = tiny([[{ kind: 'above', other: 1 }], [], UNIQUE.clues[2]]);
// Nobody can be left of person 2, who is in the first column.
const IMPOSSIBLE = tiny([UNIQUE.clues[0], [{ kind: 'left', other: 2 }], UNIQUE.clues[2]]);

/** Every room is a filled rectangle. */
const rectangular = (p: AlibiPuzzle): boolean => {
  const n = p.size;
  return [...new Set(p.rooms)].every((g) => {
    const cells = p.rooms.flatMap((h, i) => (h === g ? [i] : []));
    const rows = cells.map((i) => Math.floor(i / n));
    const cols = cells.map((i) => i % n);
    const height = Math.max(...rows) - Math.min(...rows) + 1;
    const width = Math.max(...cols) - Math.min(...cols) + 1;
    return cells.length === height * width;
  });
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('6', 123)).toEqual(generate('6', 123));
    expect(generate('6', 123)).not.toEqual(generate('6', 124));
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 5).variant).toBe(DEFAULT_VARIANT);
    expect(generate('nope', 5).size).toBe(Number(DEFAULT_VARIANT));
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS).toHaveLength(SIZES.length * 3);
    expect(VARIANTS.map((v) => v.id)).toContain('6');
    expect(VARIANTS.find((v) => v.id === '9h')?.label).toBe('9×9 Hard');
    expect(generate('7e', 3).variant).toBe('7e');
  });

  it('has a name for every suspect, room and object it can use', () => {
    const largest = Math.max(...SIZES.map((v) => Number(v.id)));
    expect(NAMES.length).toBeGreaterThanOrEqual(largest - 1);
    expect(new Set(NAMES.map((name) => name[0])).size).toBe(NAMES.length);
    expect(ROOMS.length).toBeGreaterThanOrEqual(largest);
    // The victim's initial is nobody else's.
    for (const name of VICTIM_NAMES) expect(NAMES.map((other) => other[0])).not.toContain(name[0]);
  });

  it('has something to put in every room', () => {
    ROOMS.forEach((_, room) => {
      expect(OBJECTS.filter((o) => o.rooms.includes(room)).length).toBeGreaterThanOrEqual(4);
    });
  });

  for (const { id } of VARIANTS) {
    const n = parseInt(id, 10);
    const difficulty = id.slice(String(n).length);
    it(
      `produces unique ${id} cases of the right difficulty that need no lookahead`,
      () => {
        for (let seed = 1; seed <= (n >= 8 ? 4 : 6); seed++) {
          const p = generate(id, seed * 7919);
          expect(p.size).toBe(n);
          expect(p.variant).toBe(id);
          expect(p.rooms).toHaveLength(n * n);
          expect(p.objects).toHaveLength(n * n);
          expect(rectangular(p)).toBe(true);
          const roomCount = Math.max(...p.rooms) + 1;
          expect(roomCount).toBeGreaterThanOrEqual(4);
          expect(roomCount).toBeLessThanOrEqual(10);
          expect(new Set(p.roomNames).size).toBe(roomCount);
          expect(VICTIM_NAMES[p.victimName]).toBeDefined();
          // A roomier kind of room never gets less floor than a smaller kind.
          const area = p.roomNames.map((_, g) => p.rooms.filter((h) => h === g).length);
          p.roomNames.forEach((a, g) => {
            p.roomNames.forEach((b, h) => {
              if (ROOMS[a].size < ROOMS[b].size) expect(area[g]).toBeLessThanOrEqual(area[h]);
            });
          });
          // Every object suits its room, and a room has no two of the ones that come singly.
          const seen = new Set<string>();
          p.objects.forEach((o, i) => {
            if (o < 0) return;
            expect(OBJECTS[o].rooms).toContain(p.roomNames[p.rooms[i]]);
            if (OBJECTS[o].once) {
              expect(seen.has(`${p.rooms[i]}:${o}`)).toBe(false);
              seen.add(`${p.rooms[i]}:${o}`);
            }
          });
          // Everyone says something, never more than two things.
          expect(p.clues).toHaveLength(n);
          for (const list of p.clues) {
            expect(list.length).toBeGreaterThanOrEqual(1);
            expect(list.length).toBeLessThanOrEqual(2);
          }
          // Nothing spells out who shared the victim's room.
          expect(p.clues.flat().some((clue) => clue.kind === 'with' && clue.other === VICTIM)).toBe(false);
          expect(p.clues[VICTIM].some((clue) => clue.kind === 'with' || clue.kind === 'alone')).toBe(false);
          expect(p.culprit).toBeGreaterThan(VICTIM);
          expect(validate(p, p.solution)).toBe(true);
          expect(countSolutions(p)).toBe(1);
          // Solvable without trying squares out.
          const res = solveLogic(p, PLAIN);
          expect(res.solved).toBe(true);
          expect(res.positions).toEqual(p.solution);
          // Easy needs nothing but reading the statements; Medium gets stuck on that, Hard again and again, and
          // says less.
          const said = p.clues.flat();
          const rooms = said.filter((clue) => clue.kind === 'room').length;
          if (difficulty === 'e') expect(solveLogic(p, READING).solved).toBe(true);
          else expect(rooms).toBeLessThanOrEqual(Math.ceil(n / 2));
          if (difficulty === '') {
            expect(solveLogic(p, READING).solved).toBe(false);
            expect(effort(res.steps)).toBeGreaterThanOrEqual(MEDIUM_EFFORT[n]);
            expect(effort(res.steps)).toBeLessThan(HARD_EFFORT[n]);
          }
          if (difficulty === 'h') {
            expect(effort(res.steps)).toBeGreaterThanOrEqual(HARD_EFFORT[n]);
            expect(solveLogic(p, READING).solved).toBe(false);
            expect(rooms).toBeLessThanOrEqual(2);
            expect(said.length - n).toBeLessThanOrEqual(Math.floor(n / 2));
          }
        }
      },
      120_000,
    );
  }
});

describe('difficulty levels', () => {
  it('asks for some effort of a Medium case, and for less than of a Hard one', () => {
    for (const { id } of SIZES) {
      expect(MEDIUM_EFFORT[Number(id)]).toBeGreaterThanOrEqual(1);
      expect(MEDIUM_EFFORT[Number(id)]).toBeLessThan(HARD_EFFORT[Number(id)]);
    }
  });

  for (const { id } of SIZES) {
    const n = Number(id);
    it(`keeps Easy, Medium and Hard ${id}×${id} cases apart`, () => {
      for (let seed = 1; seed <= (n >= 8 ? 2 : 4); seed++) {
        // Easy: reading the statements is enough, so nothing else is ever called for.
        const easy = generate(`${id}e`, seed * 104729);
        expect(solveLogic(easy, READING).solved).toBe(true);
        expect(effort(solveLogic(easy, PLAIN).steps)).toBe(0);
        // Medium: reading gets stuck, but less often than in any Hard case.
        const medium = generate(id, seed * 104729);
        expect(solveLogic(medium, READING).solved).toBe(false);
        const took = effort(solveLogic(medium, PLAIN).steps);
        expect(took).toBeGreaterThanOrEqual(MEDIUM_EFFORT[n]);
        expect(took).toBeLessThan(HARD_EFFORT[n]);
        // Hard: it gets stuck as often as the size asks.
        const hard = solveLogic(generate(`${id}h`, seed * 104729), PLAIN);
        expect(hard.solved).toBe(true);
        expect(effort(hard.steps)).toBeGreaterThanOrEqual(HARD_EFFORT[n]);
      }
    });
  }
});

describe('countSolutions', () => {
  it('finds the single solution of a unique case', () => {
    expect(countSolutions(UNIQUE)).toBe(1);
  });

  it('finds 2 solutions of an ambiguous case', () => {
    expect(countSolutions(AMBIGUOUS)).toBe(2);
    expect(countSolutions(AMBIGUOUS, 1)).toBe(1);
  });

  it('finds 0 solutions of an impossible case', () => {
    expect(countSolutions(IMPOSSIBLE)).toBe(0);
  });

  it('only counts placements that leave the named culprit with the victim', () => {
    expect(countSolutions({ ...UNIQUE, culprit: 2 })).toBe(0);
  });
});

describe('validate', () => {
  it('accepts the solution', () => {
    expect(validate(UNIQUE, UNIQUE.solution)).toBe(true);
  });

  it('rejects a wrong length or squares off the board', () => {
    expect(validate(UNIQUE, [1, 5])).toBe(false);
    expect(validate(UNIQUE, [1, 5, 9])).toBe(false);
    expect(validate(UNIQUE, [1, 5, -1])).toBe(false);
  });

  it('rejects two people in a row or column', () => {
    const free = tiny([[], [], []]);
    expect(validate(free, [1, 5, 6])).toBe(true);
    expect(validate(free, [1, 2, 6])).toBe(false);
    expect(validate(free, [1, 4, 6])).toBe(false);
  });

  it('rejects someone standing on an object', () => {
    const blocked = { ...tiny([[], [], []]), objects: [-1, -1, -1, -1, -1, -1, 0, -1, -1] };
    expect(validate(blocked, [1, 5, 6])).toBe(false);
  });

  it('rejects a false statement', () => {
    expect(validate(UNIQUE, [2, 4, 6])).toBe(false);
    expect(validate(tiny([[], [], [{ kind: 'alone' }]]), [1, 5, 6])).toBe(true);
    expect(validate(tiny([[], [{ kind: 'alone' }], []]), [1, 5, 6])).toBe(false);
    expect(validate(tiny([[{ kind: 'diag', other: 1 }], [], []]), [1, 5, 6])).toBe(true);
    expect(validate(tiny([[{ kind: 'diag', other: 2 }], [], []]), [1, 5, 6])).toBe(false);
    expect(validate(tiny([[], [{ kind: 'outer' }], []]), [1, 5, 6])).toBe(true);
    expect(validate(tiny([[], [{ kind: 'outer' }], []]), [2, 4, 6])).toBe(false);
  });

  it('reads objects beside a square only within its room', () => {
    // A plant bottom middle: it is beside the bottom-right square, but a wall away from the bottom-left one.
    const plant = (clues: Clue[][]): AlibiPuzzle => ({ ...tiny(clues), objects: [-1, -1, -1, -1, -1, -1, -1, 0, -1], solution: [3, 1, 8] });
    expect(validate({ ...plant([[], [], [{ kind: 'beside', object: 0 }]]), culprit: 2 }, [1, 3, 8])).toBe(true);
    expect(validate({ ...plant([[], [{ kind: 'beside', object: 0 }], []]), culprit: 2 }, [2, 6, 4])).toBe(false);
    expect(validate({ ...plant([[], [{ kind: 'clear' }], []]), culprit: 2 }, [2, 6, 4])).toBe(true);
    expect(validate({ ...plant([[], [{ kind: 'row', object: 0 }], []]), culprit: 2 }, [2, 6, 4])).toBe(true);
    expect(validate({ ...plant([[], [{ kind: 'col', object: 0 }], []]), culprit: 2 }, [2, 6, 4])).toBe(false);
  });

  it('needs exactly one suspect, the culprit, in the victim’s room', () => {
    const free = tiny([[], [], []]);
    // The victim alone in the left room.
    expect(validate(free, [0, 4, 8])).toBe(false);
    // Person 2 is the one with the victim.
    expect(validate(free, [1, 3, 8])).toBe(false);
    expect(validate({ ...free, culprit: 2 }, [1, 3, 8])).toBe(true);
    // Everyone in one room.
    expect(validate({ ...free, rooms: new Array(9).fill(0) }, [1, 5, 6])).toBe(false);
  });
});

describe('solveLogic', () => {
  it('solves a small case with plain deductions', () => {
    expect(solveLogic(UNIQUE)).toMatchObject({ solved: true, positions: [1, 5, 6], level: READING, open: 0 });
  });

  it('reports the techniques it needed beyond reading the statements', () => {
    // Person 2 is somewhere in the left column, which no statement tells the others: they have to see it.
    const crowded = tiny([[], [], [{ kind: 'room', room: 0 }]]);
    expect(solveLogic(crowded, READING)).toMatchObject({ level: READING, steps: [0, 0, 0, 0], open: 18 });
    expect(solveLogic(crowded)).toMatchObject({ level: CROWDING, steps: [0, 2, 0, 0], open: 12 });
    // The victim and person 1 are above person 2, so only person 2 can reach the bottom row. And the victim can't be
    // in the left-hand room, a single column, where nobody could share it.
    const line = tiny([[{ kind: 'above', other: 2 }], [{ kind: 'above', other: 2 }], []]);
    expect(solveLogic(line, CROWDING)).toMatchObject({ level: READING, steps: [3, 0, 0, 0], open: 15 });
    expect(solveLogic(line, LINES)).toMatchObject({ level: LINES, steps: [3, 0, 1, 0], open: 12 });
    expect(solveLogic(line)).toMatchObject({ level: SCENE, steps: [3, 0, 1, 1], open: 10 });
    expect(effort(solveLogic(line).steps)).toBe(2);
  });

  it('does not guess on an ambiguous case', () => {
    const res = solveLogic(AMBIGUOUS);
    expect(res.solved).toBe(false);
    expect(res.positions).toEqual([-1, -1, 6]);
    expect(res.open).toBeGreaterThan(0);
  });

  it('reports an impossible case as unsolved', () => {
    expect(solveLogic(IMPOSSIBLE).solved).toBe(false);
  });

  it('keeps everyone but the culprit out of the victim’s room', () => {
    // The victim and person 1 are pinned to the right-hand room, so person 2 must be in the left column.
    const p = tiny([[{ kind: 'room', room: 1 }], [{ kind: 'room', room: 1 }], []]);
    const res = solveLogic(p, PLAIN);
    expect(res.positions[2]).toBe(-1);
    expect(countSolutions({ ...p, clues: [...p.clues.slice(0, 2), [{ kind: 'room', room: 1 }]] })).toBe(0);
    expect(countSolutions({ ...p, clues: [...p.clues.slice(0, 2), [{ kind: 'room', room: 0 }]] }, 9)).toBe(countSolutions(p, 9));
  });
});
