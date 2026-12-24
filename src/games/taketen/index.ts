import { cellName } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { trackStrokes } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import {
  addNumbers,
  canPair,
  clearingMoves,
  clearPair,
  COLS,
  DEFAULT_VARIANT,
  findPair,
  isLive,
  isStuck,
  remaining,
  SIZES,
  VARIANTS,
  type Sheet,
  type TakeTenPuzzle,
} from './logic';
import './style.css';

export interface TakeTenState {
  /** The sheet in play; see `Sheet`. */
  cells: Sheet;
  /** Pairs crossed out so far. */
  moves: number;
  /** Times the remaining numbers were added again. */
  adds: number;
}

/** How long (ms) a refused pair stays marked. A hint stays until the next touch. */
const FLASH = 900;
/** How long (ms) a hint may look for a way to clear the sheet once the player has left the stored one. */
const HINT_BUDGET = 1200;

export const taketen: GameModule<TakeTenPuzzle, TakeTenState> = {
  id: 'taketen',
  title: 'Take Ten',
  blurb: 'Cross out pairs of numbers that are equal or add up to 10 until none are left.',
  aka: ['Numberama'],
  icon: `<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="10" height="10" rx="2.500"/><rect x="18" y="16" width="10" height="10" rx="2.500"/><path d="M12 14l6 2" stroke-dasharray="1.500 2.500" stroke-linecap="round"/><g fill="currentColor" stroke="none" font-family="system-ui, sans-serif" font-size="8" font-weight="700" text-anchor="middle"><text x="7" y="12">3</text><text x="23" y="24">7</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  noCheck: true,
  newState: (p) => ({ cells: p.cells.slice(), moves: 0, adds: 0 }),
  isSolved: (_, s) => remaining(s.cells) === 0,
  mistakes: () => [],
  hasProgress: (_, s) => s.moves > 0 || s.adds > 0,
  isValidSave: (p, s) =>
    Array.isArray(p?.cells) &&
    Array.isArray(s?.cells) &&
    s.cells.every((v: unknown) => Number.isInteger(v) && v !== 0 && Math.abs(v as number) <= 9) &&
    Number.isInteger(s.moves) &&
    Number.isInteger(s.adds),

  mount(ctx) {
    const { board } = ctx;
    board.classList.add('grid-board');
    board.style.setProperty('--n', String(COLS));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Take Ten board'));

    const info = el('p', 'hint taketen-info');
    const addBtn = el('button', 'tool', t('Add numbers'));
    addBtn.type = 'button';
    const hintBtn = el('button', 'tool', t('Hint'));
    hintBtn.type = 'button';
    const bar = el('div', 'tools');
    bar.append(addBtn, hintBtn);
    ctx.toolbar.append(info, bar);

    /** The next pair on a known way to clear the sheet, by the sheet it is for. */
    const plan = new Map<string, [number, number]>();
    const remember = (start: Sheet, moves: [number, number][]) => {
      let cells = start;
      for (const [a, b] of moves) {
        plan.set(cells.join(), [a, b]);
        cells = clearPair(cells, a, b);
      }
    };
    remember(ctx.puzzle.cells, ctx.puzzle.solution);

    let selected = -1;
    /** Squares marked for a while: a hinted pair, or a pair that was refused. */
    let flash: { cells: number[]; cls: string } | null = null;
    let flashTimer = 0;

    const setFlash = (next: typeof flash) => {
      clearTimeout(flashTimer);
      flash = next;
      if (next?.cls === 'nope') {
        flashTimer = window.setTimeout(() => {
          flash = null;
          render();
        }, FLASH);
      }
    };

    const render = () => {
      const sheet = ctx.state.cells;
      if (selected >= sheet.length || !isLive(sheet, selected)) selected = -1;
      const rows = Math.ceil(sheet.length / COLS);
      // Lines come and go, so the squares are rebuilt each time. The last line is padded out with blanks.
      const cells = sheet.map((v, i) => {
        const live = v > 0;
        const cell = el('div', live ? 'cell' : 'cell gone', String(Math.abs(v)));
        cell.dataset.i = String(i);
        cell.setAttribute('role', 'gridcell');
        if (i === selected) cell.classList.add('sel');
        if (flash?.cells.includes(i)) cell.classList.add(flash.cls);
        const where = cellName(COLS, i);
        cell.setAttribute('aria-label', `${where}: ${live ? v : t('crossed out')}`);
        return cell;
      });
      const blanks = Array.from({ length: rows * COLS - sheet.length }, () => el('div', 'cell blank'));
      board.replaceChildren(...cells, ...blanks);
      // Keep the squares the same size while the sheet shrinks; only a sheet that outgrows its start gets smaller ones.
      ctx.fit(COLS, Math.max(rows, ctx.puzzle.rows));

      const left = remaining(sheet);
      const stuck = isStuck(sheet);
      info.textContent = stuck
        ? t('No pairs left. Undo and try another order, or add a copy of the remaining numbers at the end.')
        : t('{n} numbers left', { n: left });
      info.classList.toggle('alert', stuck);
      // Cleared, the sheet is only its border.
      board.classList.toggle('empty', left === 0);
      info.hidden = left === 0;
      hintBtn.disabled = ctx.finished || left === 0 || stuck;
      // Adding while pairs remain only makes the sheet grow until its squares are too small to play.
      addBtn.disabled = ctx.finished || !stuck;
    };

    const pair = (a: number, b: number) => {
      ctx.checkpoint();
      ctx.state.cells = clearPair(ctx.state.cells, a, b);
      ctx.state.moves++;
      selected = -1;
      setFlash(null);
      ctx.commit();
    };

    /** Tries the pair; when it is not allowed, shakes both squares and selects the second. */
    const attempt = (a: number, b: number) => {
      if (canPair(ctx.state.cells, a, b)) return pair(a, b);
      const [x, y] = [ctx.state.cells[a], ctx.state.cells[b]];
      const match = x === y || x + y === 10;
      ctx.tell(t(match ? 'Another number is in the way, or they are not in line.' : 'They are not equal and do not add up to 10.'));
      selected = b;
      setFlash({ cells: [a, b], cls: 'nope' });
      render();
    };

    let from = -1;
    let last = -1;
    const stop = trackStrokes(board, {
      start(i) {
        if (flash?.cls === 'hinted') {
          setFlash(null);
          render();
        }
        if (ctx.finished || !isLive(ctx.state.cells, i)) return false;
        from = last = i;
        return true;
      },
      enter(i) {
        last = i;
        // The finger hides the square, so both ends of the drag are marked.
        [...board.children].forEach((cell, j) => {
          cell.classList.toggle('sel', j === from);
          cell.classList.toggle('over', j === i && j !== from && isLive(ctx.state.cells, j));
        });
      },
      end(moved, cancelled) {
        if (moved) render();
        if (cancelled) return;
        const sheet = ctx.state.cells;
        // A drag from one number to another pairs them directly; a tap selects, then pairs with the next tap.
        if (moved && last !== from) {
          if (isLive(sheet, last)) attempt(from, last);
          return;
        }
        if (selected < 0 || selected === from) {
          selected = selected === from ? -1 : from;
          setFlash(null);
          render();
        } else {
          attempt(selected, from);
        }
      },
    });

    addBtn.addEventListener('click', () => {
      if (ctx.finished || !isStuck(ctx.state.cells)) return;
      ctx.checkpoint();
      ctx.state.cells = addNumbers(ctx.state.cells);
      ctx.state.adds++;
      setFlash(null);
      ctx.commit();
    });
    hintBtn.addEventListener('click', () => {
      if (ctx.finished) return;
      const sheet = ctx.state.cells;
      let found = plan.get(sheet.join());
      if (!found) {
        remember(sheet, clearingMoves(sheet, HINT_BUDGET) ?? []);
        found = plan.get(sheet.join()) ?? findPair(sheet) ?? undefined;
        if (found && !plan.has(sheet.join())) ctx.tell(t('A valid pair, but I see no way to clear the sheet from here. Try undoing.'));
      }
      selected = -1;
      setFlash(found ? { cells: found, cls: 'hinted' } : null);
      render();
    });

    return {
      render,
      showMistakes: () => {},
      destroy() {
        clearTimeout(flashTimer);
        stop();
      },
    };
  },
};
