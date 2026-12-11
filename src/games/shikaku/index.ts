import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { trackStrokes } from '../../core/pointer';
import { regionWalls } from '../../core/regions';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { area, cellsOf, DEFAULT_VARIANT, SIZES, VARIANTS, type Rect, type ShikakuPuzzle } from './logic';
import './style.css';

export interface ShikakuState {
  /** The rectangles drawn so far, each as [top, left, bottom, right]. They never overlap. */
  rects: Rect[];
}

const same = (a: Rect, b: Rect) => a.every((v, k) => v === b[k]);
const overlap = (a: Rect, b: Rect) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
const sizes = SIZES.map(({ id, label }) => ({ id, label }));

export const shikaku: GameModule<ShikakuPuzzle, ShikakuState> = {
  id: 'shikaku',
  title: 'Shikaku',
  blurb: 'Cut the grid into rectangles, each holding one number: its area.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 12h17M19 2v26M10 12v16" fill="none" stroke="currentColor" stroke-width="1.6"/><g fill="currentColor" font-family="system-ui,sans-serif" font-weight="700" font-size="8" text-anchor="middle"><text x="10.500" y="10">6</text><text x="23.500" y="18">8</text><text x="6" y="23">4</text><text x="14.500" y="23">4</text></g></svg>`,
  variants: VARIANTS.map(({ id, label }) => ({ id, label })),
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(sizes),
  newState: () => ({ rects: [] }),
  isSolved: (p, s) => s.rects.length === p.rects.length && p.rects.every((r) => s.rects.some((q) => same(q, r))),
  mistakes: (p, s) => s.rects.flatMap((r) => (p.rects.some((q) => same(q, r)) ? [] : cellsOf(r, p.size))),
  hasProgress: (_, s) => s.rects.length > 0,
  isValidSave: (p, s) =>
    Array.isArray(s?.rects) &&
    s.rects.every((r) => Array.isArray(r) && r.length === 4 && r.every((v) => Number.isInteger(v) && v >= 0 && v < p.size)),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, clues } = ctx.puzzle;
    board.classList.add('grid-board');
    board.style.setProperty('--n', String(n));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Shikaku board'));
    const cells = clues.map((clue, i) => {
      const cell = el('div', 'cell');
      cell.dataset.i = String(i);
      cell.setAttribute('role', 'gridcell');
      if (clue) cell.append(el('span', 'num', String(clue)));
      board.append(cell);
      return cell;
    });
    // The area of the rectangle being dragged out.
    const badge = el('span', 'size-badge');
    badge.hidden = true;
    board.append(badge);
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Drag across cells to draw a rectangle. Tap a rectangle to remove it.')));

    /** A rectangle is right when it holds a single number and that number is its area. */
    const fits = (rect: Rect) => {
      const numbers = cellsOf(rect, n).filter((i) => clues[i]);
      return numbers.length === 1 && clues[numbers[0]] === area(rect);
    };
    const spanning = (a: number, b: number): Rect => {
      const [ra, ca, rb, cb] = [Math.floor(a / n), a % n, Math.floor(b / n), b % n];
      return [Math.min(ra, rb), Math.min(ca, cb), Math.max(ra, rb), Math.max(ca, cb)];
    };

    let drag: { from: number; to: number } | null = null;

    const render = () => {
      const owner = new Array<number>(n * n).fill(-1);
      const ok: boolean[] = [];
      ctx.state.rects.forEach((rect, k) => {
        ok.push(fits(rect));
        for (const i of cellsOf(rect, n)) owner[i] = k;
      });
      const preview = drag ? spanning(drag.from, drag.to) : null;
      const inPreview = new Set(preview ? cellsOf(preview, n) : []);
      cells.forEach((cell, i) => {
        const k = owner[i];
        const rect = ctx.state.rects[k];
        cell.classList.toggle('in', k >= 0);
        cell.classList.toggle('ok', k >= 0 && ok[k]);
        cell.classList.toggle('bad', k >= 0 && !ok[k]);
        cell.classList.toggle('preview', inPreview.has(i));
        cell.classList.remove('wrong');
        // Any hue but the reds, which mean a mistake.
        if (rect) cell.style.setProperty('--h', String(70 + (((rect[0] * n + rect[1]) * 137) % 260)));
        const what = clues[i] ? String(clues[i]) : t('empty');
        const where = rect ? t('in a rectangle of {n}', { n: area(rect) }) : t('not in a rectangle');
        cell.setAttribute('aria-label', `${t('Row {r}, column {c}', { r: Math.floor(i / n) + 1, c: (i % n) + 1 })}: ${what}, ${where}`);
      });
      board.querySelector('.walls')?.remove();
      board.append(regionWalls(n, owner));
      badge.hidden = !preview;
      if (preview) {
        badge.textContent = String(area(preview));
        badge.classList.toggle('ok', fits(preview));
        // On the corner where the drag began, which the finger has left.
        const [fromRow, fromCol] = [Math.floor(drag!.from / n), drag!.from % n];
        const inside = (v: number) => Math.min(n - 0.3, Math.max(0.3, v));
        badge.style.setProperty('--x', String(inside(fromCol === preview[1] ? preview[1] : preview[3] + 1)));
        badge.style.setProperty('--y', String(inside(fromRow === preview[0] ? preview[0] : preview[2] + 1)));
        board.append(badge);
      }
    };

    const stop = trackStrokes(board, {
      start(i) {
        if (ctx.finished) return false;
        drag = { from: i, to: i };
        return true;
      },
      enter(i) {
        if (!drag) return;
        drag.to = i;
        render();
      },
      end(moved, cancelled) {
        if (!drag) return;
        const rect = spanning(drag.from, drag.to);
        drag = null;
        if (cancelled) return render();
        const tapped = moved ? -1 : ctx.state.rects.findIndex((r) => overlap(r, rect));
        ctx.checkpoint();
        const { rects } = ctx.state;
        if (tapped >= 0) rects.splice(tapped, 1);
        else ctx.state.rects = [...rects.filter((r) => !overlap(r, rect)), rect];
        ctx.commit();
      },
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
