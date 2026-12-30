/** What the board works out from the squares the player has marked (no DOM). */
import { isEnd, openSides, pieceAt, SINGLE, UNKNOWN } from './logic';

export const EMPTY = 0;
export const SEA = 1;
export const SHIP = 2;

/** Steps to the squares above, below, left and right, in the order `openSides` uses. */
export const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/**
 * Empty squares that can't be ship because of a ship beside them: the diagonals of every ship square, and the closed
 * sides of a revealed end or one-square boat. Worked out afresh from the ships each time and never saved, so this
 * water always comes and goes with its ship.
 */
export function autoWater(n: number, cells: number[], givens: number[]): Set<number> {
  const out = new Set<number>();
  cells.forEach((v, i) => {
    if (v !== SHIP) return;
    const r = Math.floor(i / n);
    const c = i % n;
    const shaped = isEnd(givens[i]) || givens[i] === SINGLE;
    const open = openSides(givens[i]);
    for (const [dr, dc] of shaped ? [...CORNERS, ...SIDES.filter((_, k) => !open[k])] : CORNERS) {
      const [rr, cc] = [r + dr, c + dc];
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && cells[rr * n + cc] === EMPTY) out.add(rr * n + cc);
    }
  });
  return out;
}

/**
 * The squares a drag from the ship square `from` turns into ship when the finger is on `to`: a straight line, along
 * whichever way the finger has gone further, as ships have no bends. It ends at the first water (`isWater`).
 */
export function shipLine(n: number, from: number, to: number, isWater: (i: number) => boolean): number[] {
  const dr = Math.floor(to / n) - Math.floor(from / n);
  const dc = (to % n) - (from % n);
  const across = Math.abs(dc) >= Math.abs(dr);
  const step = across ? Math.sign(dc) : Math.sign(dr) * n;
  const out: number[] = [];
  for (let k = 1; k <= Math.abs(across ? dc : dr); k++) {
    const i = from + k * step;
    if (isWater(i)) break;
    out.push(i);
  }
  return out;
}

/**
 * Lengths of the ships the player has drawn and closed off: with water, the board edge, or a line that already has all
 * its ship squares. `water` says which squares are water. A ship that would need a revealed piece to have another
 * shape doesn't count.
 */
export function finished(n: number, cells: number[], givens: number[], water: (i: number) => boolean): number[] {
  const out: number[] = [];
  const closed = (r: number, c: number) => r < 0 || r >= n || c < 0 || c >= n || (cells[r * n + c] !== SHIP && water(r * n + c));
  const ship = (r: number, c: number) => r >= 0 && r < n && c >= 0 && c < n && cells[r * n + c] === SHIP;
  const ships = cells.map((v) => v === SHIP);
  const add = (from: number, step: number, len: number) => {
    const run = Array.from({ length: len }, (_, k) => from + k * step);
    if (run.every((i) => givens[i] === UNKNOWN || givens[i] === pieceAt(n, ships, i))) out.push(len);
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!ship(r, c)) continue;
      const [u, l, d, rt] = [ship(r - 1, c), ship(r, c - 1), ship(r + 1, c), ship(r, c + 1)];
      if (!u && !l && !d && !rt) {
        if (closed(r - 1, c) && closed(r + 1, c) && closed(r, c - 1) && closed(r, c + 1)) add(r * n + c, 1, 1);
      } else if (!l && rt && !u && !d) {
        let e = c;
        while (ship(r, e + 1)) e++;
        if (closed(r, c - 1) && closed(r, e + 1)) add(r * n + c, 1, e - c + 1);
      } else if (!u && d && !l && !rt) {
        let e = r;
        while (ship(e + 1, c)) e++;
        if (closed(r - 1, c) && closed(e + 1, c)) add(r * n + c, n, e - r + 1);
      }
    }
  }
  return out;
}
