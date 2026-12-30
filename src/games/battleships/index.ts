import { sizeAxes } from '../../core/difficulty';
import { buildEdgeBoard, countsMet } from '../../core/edgeboard';
import { t } from '../../core/i18n';
import { trackStrokes } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, isEnd, MIDDLE, openSides, SIZES, UNKNOWN, VARIANTS, WATER, type BattleshipsPuzzle } from './logic';
import { autoWater, EMPTY, finished, SEA, SHIP, shipLine, SIDES } from './play';
import './style.css';

const NAMES = ['empty', 'water', 'ship'];

export interface BattleshipsState {
  /** Per cell: EMPTY, SEA (water) or SHIP. The water the app fills in is never here (see `autoWater`). Revealed cells start filled in and stay locked. */
  cells: number[];
}

const initial = (p: BattleshipsPuzzle): number[] => p.givens.map((g) => (g === UNKNOWN ? EMPTY : g === WATER ? SEA : SHIP));

/** The side facing each of `SIDES`. */
const OPPOSITE = [1, 0, 3, 2];

/** Whether the ships drawn, taking every other square for water, are those of the fleet. */
function fleetMatches({ size: n, fleet, givens }: BattleshipsPuzzle, cells: number[]): boolean {
  const ships = finished(n, cells, givens, () => true);
  return ships.length === fleet.reduce((a, b) => a + b, 0) && fleet.every((want, k) => ships.filter((len) => len === k + 1).length === want);
}

/** Cells of the straight runs of ship squares longer than `longest`. */
function tooLong(n: number, cells: number[], longest: number): Set<number> {
  const out = new Set<number>();
  for (const [line, step] of [[n, 1], [1, n]]) {
    for (let k = 0; k < n; k++) {
      let run: number[] = [];
      for (let q = 0; q <= n; q++) {
        const i = k * line + q * step;
        if (q < n && cells[i] === SHIP) {
          run.push(i);
          continue;
        }
        if (run.length > longest) run.forEach((j) => out.add(j));
        run = [];
      }
    }
  }
  return out;
}

export const battleships: GameModule<BattleshipsPuzzle, BattleshipsState> = {
  id: 'battleships',
  title: 'Battleships',
  blurb: 'Find the hidden fleet from the row and column counts.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 9a2 2 0 012-2h10a2 2 0 012 2v0a2 2 0 01-2 2H7a2 2 0 01-2-2z" fill="currentColor"/><circle cx="23" cy="9" r="2.4" fill="currentColor"/><rect x="5" y="16" width="5" height="9" rx="2.5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".6"><path d="M14 18c1.5-1 3-1 4.500 0s3 1 4.500 0M14 23c1.500-1 3-1 4.500 0s3 1 4.500 0"/></g></svg>`,
  variants: VARIANTS.map(({ id, label }) => ({ id, label })),
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES.map(({ id, label }) => ({ id, label }))),
  settings: [{ id: 'autowater', label: 'Auto-fill water around ships', default: true }],
  newState: (p) => ({ cells: initial(p) }),
  isSolved: (p, s) => s.cells.every((v, i) => (v === SHIP) === p.solution[i]),
  looksDone: (p, s) =>
    countsMet(p.size, s.cells.map((v) => v === SHIP), p.rowCounts, p.colCounts) &&
    (fleetMatches(p, s.cells) || t('The numbers fit but the fleet doesn’t: compare your ships with the list.')),
  mistakes: (p, s) =>
    s.cells.flatMap((v, i) =>
      p.givens[i] === UNKNOWN && ((v === SHIP && !p.solution[i]) || (v === SEA && p.solution[i])) ? [i] : [],
    ),
  hasProgress: (p, s) => s.cells.some((v, i) => p.givens[i] === UNKNOWN && v !== EMPTY),
  isValidSave: (p, s) => Array.isArray(s?.cells) && s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const { size: n, fleet, givens, rowCounts, colCounts } = ctx.puzzle;
    // Older versions saved the app's own water as a 3.
    ctx.state.cells = ctx.state.cells.map((v) => (v > SHIP ? EMPTY : v));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Battleships board'));
    const eb = buildEdgeBoard(board, n, n, { top: true, left: true });
    eb.cells.forEach((cell) => cell.append(el('span', 'ship')));
    eb.top.forEach((c, k) => (c.textContent = String(colCounts[k])));
    eb.left.forEach((c, k) => (c.textContent = String(rowCounts[k])));
    ctx.fit(eb.cols, eb.rows);

    // The fleet, longest ships first; ships tick off as the player closes them in.
    const fleetBox = el('div', 'fleet');
    fleetBox.setAttribute('role', 'group');
    fleetBox.setAttribute('aria-label', t('Fleet'));
    const fleetShips: { len: number; nth: number; node: HTMLElement }[] = [];
    for (let len = fleet.length; len >= 1; len--) {
      for (let nth = 0; nth < fleet[len - 1]; nth++) {
        const node = el('span', 'fleet-ship');
        for (let k = 0; k < len; k++) node.append(el('i'));
        fleetBox.append(node);
        fleetShips.push({ len, nth, node });
      }
    }
    ctx.toolbar.append(fleetBox, el('p', 'hint', t('Tap: water → ship → clear. Drag to add water or extend a ship.')));

    /** The board as the stroke under way would leave it. */
    let draft: number[] | null = null;
    const autoFor = (cells: number[]) => (ctx.setting('autowater') ? autoWater(n, cells, givens) : new Set<number>());

    const render = () => {
      const s = draft ?? ctx.state.cells;
      const auto = autoFor(s);
      const shipAt = (r: number, c: number) => r >= 0 && r < n && c >= 0 && c < n && s[r * n + c] === SHIP;
      const rows = new Array(n).fill(0);
      const cols = new Array(n).fill(0);
      const long = tooLong(n, s, fleet.length);
      eb.cells.forEach((cell, i) => {
        const r = Math.floor(i / n);
        const c = i % n;
        const v = s[i];
        cell.classList.toggle('is-water', v === SEA || auto.has(i));
        cell.classList.toggle('auto', auto.has(i));
        cell.classList.toggle('is-ship', v === SHIP);
        cell.classList.toggle('given', givens[i] !== UNKNOWN);
        cell.classList.remove('wrong');
        let clash = false;
        if (v === SHIP) {
          rows[r]++;
          cols[c]++;
          // A revealed piece keeps its shape whatever is put next to it, and the square that contradicts it is marked.
          const mine = openSides(givens[i]);
          let refused = false;
          const [u, d, l, rt] = SIDES.map(([dr, dc], k) => {
            if (!mine[k] || !shipAt(r + dr, c + dc)) return mine[k] && isEnd(givens[i]);
            const open = openSides(givens[(r + dr) * n + c + dc])[OPPOSITE[k]];
            refused ||= !open;
            return open;
          });
          const pad = 3;
          const el0 = cell.firstElementChild as HTMLElement;
          el0.style.inset = `${u ? 0 : pad}px ${rt ? 0 : pad}px ${d ? 0 : pad}px ${l ? 0 : pad}px`;
          // A revealed middle piece is square even before its neighbours are known.
          const rad = (a: boolean, b: boolean) => (a || b || givens[i] === MIDDLE ? '0' : '50%');
          el0.style.borderRadius = `${rad(u, l)} ${rad(u, rt)} ${rad(d, rt)} ${rad(d, l)}`;
          clash =
            givens[i] === UNKNOWN &&
            (refused ||
              long.has(i) ||
              shipAt(r - 1, c - 1) || shipAt(r - 1, c + 1) || shipAt(r + 1, c - 1) || shipAt(r + 1, c + 1) ||
              ((shipAt(r, c - 1) || shipAt(r, c + 1)) && (shipAt(r - 1, c) || shipAt(r + 1, c))));
        }
        cell.classList.toggle('clash', clash);
        cell.setAttribute('aria-label', `${t('Row {r}, column {c}', { r: r + 1, c: c + 1 })}: ${t(auto.has(i) ? 'water' : NAMES[v])}${givens[i] !== UNKNOWN ? `, ${t('given')}` : ''}`);
      });
      const mark = (clue: HTMLElement, have: number, want: number) => {
        clue.classList.toggle('done', have === want);
        clue.classList.toggle('bad', have > want);
      };
      eb.top.forEach((c, k) => mark(c, cols[k], colCounts[k]));
      eb.left.forEach((c, k) => mark(c, rows[k], rowCounts[k]));
      const isWater = (i: number) => {
        const [r, c] = [Math.floor(i / n), i % n];
        return s[i] === SEA || auto.has(i) || rows[r] === rowCounts[r] || cols[c] === colCounts[c];
      };
      const have = new Array(fleet.length + 1).fill(0);
      for (const len of finished(n, s, givens, isWater)) if (len <= fleet.length) have[len]++;
      const solved = battleships.isSolved(ctx.puzzle, ctx.state);
      for (const { len, nth, node } of fleetShips) {
        node.classList.toggle('found', solved || nth < have[len]);
        // More of a size closed off than the fleet has.
        node.classList.toggle('over', !solved && have[len] > fleet[len - 1]);
      }
    };

    // Nothing changes in the state until the finger lifts: until then the board shows the stroke's draft.
    let stroke: { start: number; before: number[]; auto: Set<number> } | null = null;
    const stop = trackStrokes(board, {
      start(i) {
        if (ctx.finished) return false;
        const before = [...ctx.state.cells];
        stroke = { start: i, before, auto: autoFor(before) };
        draft = [...before];
        // A ship is only cleared when the finger lifts, or a drag from it would make it and its water blink.
        if (givens[i] === UNKNOWN && before[i] !== SHIP) draft[i] = before[i] === SEA || stroke.auto.has(i) ? SHIP : SEA;
        render();
        return true;
      },
      enter(i) {
        if (!stroke || !draft) return;
        const { start, before, auto } = stroke;
        if (before[start] === SHIP) {
          // Drawn afresh each time, so going back shortens the ship.
          draft = [...before];
          for (const j of shipLine(n, start, i, (k) => before[k] === SEA || auto.has(k))) draft[j] = SHIP;
        } else {
          // Not a tap after all: a drag from anything else adds water. The app's own water is left to the app, so it
          // still goes away with its ship.
          if (draft[start] === SHIP) draft[start] = before[start];
          if (before[i] === EMPTY && !auto.has(i)) draft[i] = SEA;
        }
        render();
      },
      end(moved, cancelled) {
        if (!stroke || !draft) return;
        const { start, before } = stroke;
        const after = draft;
        stroke = draft = null;
        if (!moved && before[start] === SHIP && givens[start] === UNKNOWN) after[start] = EMPTY;
        if (!moved && givens[start] !== UNKNOWN) ctx.tell(t('This square was revealed from the start: it can’t be changed.'));
        if (cancelled || after.every((v, i) => v === before[i])) return render();
        ctx.checkpoint();
        ctx.state.cells = after;
        ctx.commit();
      },
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => eb.cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
