import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { cyclePaint } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el, TEXT_DY } from '../../core/util';
import { edgeCells } from '../masyu/logic';
import { DEFAULT_VARIANT, EMPTY, NONE, SAME, SIZES, VARIANTS, type BalancePuzzle } from './logic';
import './style.css';

export interface BalanceState {
  /** Per cell: EMPTY, 0 (circle) or 1 (diamond). Givens start filled in. */
  cells: number[];
}

const NEXT: Record<number, number> = { [EMPTY]: 0, 0: 1, 1: EMPTY };
const NAMES = ['circle', 'diamond'];
const SVG_NS = 'http://www.w3.org/2000/svg';

export const balance: GameModule<BalancePuzzle, BalanceState> = {
  id: 'balance',
  title: 'Balance',
  blurb: 'Fill the grid with two shapes, half and half, obeying the = and × signs.',
  icon: `<svg viewBox="0 0 30 30"><circle cx="6.500" cy="8" r="4.800" fill="#0d9488"/><circle cx="23.500" cy="8" r="4.800" fill="#0d9488"/><circle cx="6.500" cy="22" r="4.800" fill="#0d9488"/><rect x="19.500" y="18" width="8" height="8" rx="1" transform="rotate(45 23.500 22)" fill="#db2777"/><g fill="currentColor" font-family="system-ui,sans-serif" font-weight="800" font-size="10" text-anchor="middle"><text x="15" y="11.500">=</text><text x="15" y="25.500">×</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ cells: [...p.givens] }),
  isSolved: (p, s) => s.cells.every((v, i) => v === p.solution[i]),
  mistakes: (p, s) => s.cells.flatMap((v, i) => (v !== EMPTY && p.givens[i] === EMPTY && v !== p.solution[i] ? [i] : [])),
  hasProgress: (p, s) => s.cells.some((v, i) => p.givens[i] === EMPTY && v !== EMPTY),
  isValidSave: (p, s) => Array.isArray(s?.cells) && s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const { size: n, givens, signs } = ctx.puzzle;
    board.classList.add('grid-board');
    board.style.setProperty('--n', String(n));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Balance board'));
    const cells = givens.map((g, i) => {
      const cell = el('div', g === EMPTY ? 'cell' : 'cell given');
      cell.dataset.i = String(i);
      cell.setAttribute('role', 'gridcell');
      cell.append(el('span', 'shape'));
      board.append(cell);
      return cell;
    });

    // The signs sit on the lines between cells, in a drawing laid over the grid.
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'signs');
    svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
    svg.setAttribute('aria-hidden', 'true');
    const signEls = signs.map((sign, e) => {
      if (sign === NONE) return null;
      const [a, b] = edgeCells(n, e);
      const x = ((a % n) + (b % n)) / 2 + 0.5;
      const y = (Math.floor(a / n) + Math.floor(b / n)) / 2 + 0.5;
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'sign');
      const disc = document.createElementNS(SVG_NS, 'circle');
      disc.setAttribute('cx', String(x));
      disc.setAttribute('cy', String(y));
      disc.setAttribute('r', '0.15');
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', String(x));
      text.setAttribute('y', String(y));
      text.setAttribute('dy', TEXT_DY);
      text.textContent = sign === SAME ? '=' : '×';
      g.append(disc, text);
      svg.append(g);
      return g;
    });
    board.append(svg);
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Tap: empty → circle → diamond. Drag to paint.')));

    /** The signs each cell has with its neighbours, in words, for screen readers. */
    const signsAt: string[] = givens.map(() => '');
    signs.forEach((sign, e) => {
      if (sign === NONE) return;
      const [a, b] = edgeCells(n, e);
      const across = b === a + 1;
      const words = sign === SAME ? ['same as the right', 'same as the left', 'same as below', 'same as above'] : ['different from the right', 'different from the left', 'different from below', 'different from above'];
      signsAt[a] += `, ${t(words[across ? 0 : 2])}`;
      signsAt[b] += `, ${t(words[across ? 1 : 3])}`;
    });

    const render = () => {
      const s = ctx.state.cells;
      const clash = new Uint8Array(n * n);
      for (let l = 0; l < 2 * n; l++) {
        const line = Array.from({ length: n }, (_, k) => (l < n ? l * n + k : k * n + (l - n)));
        // Three equal shapes in a row.
        for (let k = 0; k + 2 < n; k++) {
          const three = line.slice(k, k + 3);
          if (s[three[0]] !== EMPTY && three.every((i) => s[i] === s[three[0]])) three.forEach((i) => (clash[i] = 1));
        }
        // More than half a line of one shape.
        for (const v of [0, 1]) {
          const of = line.filter((i) => s[i] === v);
          if (of.length * 2 > n) of.forEach((i) => (clash[i] = 1));
        }
      }
      cells.forEach((cell, i) => {
        const v = s[i];
        cell.classList.remove('wrong');
        cell.classList.toggle('v0', v === 0);
        cell.classList.toggle('v1', v === 1);
        cell.classList.toggle('clash', clash[i] === 1);
        const where = t('Row {r}, column {c}', { r: Math.floor(i / n) + 1, c: (i % n) + 1 });
        cell.setAttribute('aria-label', `${where}: ${v === EMPTY ? t('empty') : t(NAMES[v])}${givens[i] !== EMPTY ? t(', given') : ''}${signsAt[i]}`);
      });
      signEls.forEach((g, e) => {
        if (!g) return;
        const [a, b] = edgeCells(n, e);
        const broken = s[a] !== EMPTY && s[b] !== EMPTY && (s[a] === s[b]) !== (signs[e] === SAME);
        g.setAttribute('class', broken ? 'sign bad' : 'sign');
      });
    };

    const stop = cyclePaint({
      board,
      canEdit: () => !ctx.finished,
      locked: (i) => givens[i] !== EMPTY,
      get: (i) => ctx.state.cells[i],
      set: (i, v) => (ctx.state.cells[i] = v),
      next: (v) => NEXT[v],
      checkpoint: ctx.checkpoint,
      changed: render,
      commit: ctx.commit,
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
