import { cellName, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type NurikabePuzzle } from './logic';
import { t } from '../../core/i18n';
import './style.css';

const SEA = MARKED;
const DOT = RULED_OUT;
const NAMES = ['empty', 'sea', 'island'];

/** Sea cells that form a 2×2 pool. */
function pools(n: number, cells: number[]): Set<number> {
  const out = new Set<number>();
  for (let r = 0; r + 1 < n; r++) {
    for (let c = 0; c + 1 < n; c++) {
      const block = [r * n + c, r * n + c + 1, (r + 1) * n + c, (r + 1) * n + c + 1];
      if (block.every((i) => cells[i] === SEA)) block.forEach((i) => out.add(i));
    }
  }
  return out;
}

export const nurikabe: GameModule<NurikabePuzzle, MarkState> = {
  id: 'nurikabe',
  title: 'Nurikabe',
  blurb: 'Flood the grid with sea, leaving islands of the right size.',
  icon: `<svg viewBox="0 0 30 30"><path fill="currentColor" fill-rule="evenodd" d="M2 2h26v26H2zM4 4h10v15H4zM18 16h8v10h-8z"/><g font-family="system-ui,sans-serif" font-weight="700" font-size="8" text-anchor="middle" fill="currentColor"><text x="9" y="12">3</text><text x="22" y="24">2</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<NurikabePuzzle>(),
  // As much sea as the islands leave.
  looksDone: (p, s) => s.cells.filter((v) => v === SEA).length === p.clues.length - p.clues.reduce((a, b) => a + b, 0),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, clues } = ctx.puzzle;
    const cells = gridCells(board, n, t('Nurikabe board'));
    cells.forEach((cell, i) => {
      if (!clues[i]) return;
      cell.classList.add('clue');
      cell.textContent = String(clues[i]);
    });
    ctx.fit(n, n);

    const render = () => {
      const pool = pools(n, ctx.state.cells);
      cells.forEach((cell, i) => {
        const v = ctx.state.cells[i];
        cell.classList.toggle('sea', v === SEA);
        cell.classList.toggle('dot', v === DOT);
        cell.classList.toggle('clash', pool.has(i));
        cell.classList.remove('wrong');
        const what = clues[i] ? t('number {n}', { n: clues[i] }) : t(NAMES[v]);
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${what}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: sea → island → empty. Drag to paint.'), render, locked: (i) => clues[i] > 0 });
  },
};
