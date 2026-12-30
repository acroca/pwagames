import { describe, expect, it } from 'vitest';
import { LEFT, SINGLE, UNKNOWN } from './logic';
import { autoWater, EMPTY, finished, SEA, SHIP, shipLine } from './play';

const N = 5;
const board = (...ships: number[]) : number[] => Array.from({ length: N * N }, (_, i) => (ships.includes(i) ? SHIP : EMPTY));
const blank = new Array<number>(N * N).fill(UNKNOWN);
const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

describe('the water the app fills in', () => {
  it('is the diagonals of a ship square', () => {
    expect(sorted(autoWater(N, board(12), blank))).toEqual([6, 8, 16, 18]);
    expect(sorted(autoWater(N, board(0), blank))).toEqual([6]);
  });
  it('keeps what another ship still needs, and leaves what the player put', () => {
    expect(sorted(autoWater(N, board(12, 14), blank))).toEqual([6, 8, 16, 18]);
    const cells = board(12);
    cells[6] = SEA;
    expect(sorted(autoWater(N, cells, blank))).toEqual([8, 16, 18]);
  });
  it('closes in revealed pieces on every side but the one they go on to', () => {
    const givens = [...blank];
    givens[12] = SINGLE;
    expect(sorted(autoWater(N, board(12), givens))).toEqual([6, 7, 8, 11, 13, 16, 17, 18]);
    givens[12] = LEFT;
    expect(sorted(autoWater(N, board(12), givens))).toEqual([6, 7, 8, 11, 16, 17, 18]);
  });
});

describe('dragging a ship', () => {
  const none = () => false;
  it('keeps to a straight line when the finger strays', () => {
    expect(shipLine(N, 10, 13, none)).toEqual([11, 12, 13]);
    expect(shipLine(N, 10, 18, none)).toEqual([11, 12, 13]);
    expect(shipLine(N, 12, 3, none)).toEqual([7, 2]);
    expect(shipLine(N, 12, 12, none)).toEqual([]);
  });
  it('stops at water instead of jumping over it', () => {
    expect(shipLine(N, 10, 14, (i) => i === 12)).toEqual([11]);
  });
});

it('counts a ship as finished only once both ends are closed', () => {
  expect(finished(N, board(10, 11), blank, () => false)).toEqual([]);
  expect(finished(N, board(10, 11), blank, (i) => i === 12)).toEqual([2]);
});
