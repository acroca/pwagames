import { t } from './i18n';
import { formatResult } from './util';

/**
 * The daily challenge: one puzzle a day, the same for everyone, as in Wordle. There is no server: the puzzle's
 * seed comes from the date, and the generators are pure functions of a variant and a seed, so every phone makes
 * the same puzzle. The day follows the player's own calendar, so a new one starts at their midnight.
 */

/**
 * Which game each day's challenge is, in turns, so that players get to know them all. Every game but Minesweeper,
 * whose mines are only laid after the first tap. Phones update at different times, so a change here would give
 * players on the old and the new version different games on the same day: add a new schedule from a day still to
 * come instead, and leave the ones in force as they are.
 */
const SCHEDULES: { from: number; games: string[] }[] = [
  {
    from: 1,
    games: [
      'queens', 'sudoku', 'nonogram', 'binairo', 'killer', 'tents', 'kakuro', 'hitori',
      'slitherlink', 'futoshiki', 'lightup', 'nurikabe', 'skyscrapers', 'bridges', 'jigsaw', 'calcudoku',
      'battleships', 'masyu', 'norinori', 'fillomino', 'kuromasu', 'dominosa', 'numberlink', 'thermometers',
      'mosaic', 'taketen', 'alibi', 'logicgrid', 'shikaku', 'suguru', 'trail', 'balance',
    ],
  },
];

/** The id of the game of a day's challenge. It is played at the game's default size and difficulty. */
export function dailyGame(number = dailyNumber()): string {
  const schedule = SCHEDULES.findLast((s) => s.from <= number) ?? SCHEDULES[0];
  const { games } = schedule;
  return games[(((number - schedule.from) % games.length) + games.length) % games.length];
}

/** Every game that takes turns as the daily challenge. */
export const DAILY_GAMES = new Set(SCHEDULES.flatMap((s) => s.games));

/** Day #1 of the daily challenge. */
const FIRST_DAY = Date.UTC(2026, 11, 14);
const DAY = 86_400_000;

/** The challenge's number for a day in the player's calendar: #1 on the first day, #2 on the next, and so on. */
export function dailyNumber(now = new Date()): number {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - FIRST_DAY) / DAY) + 1;
}

/** The seed of a day's puzzle, the same on every device. */
export function dailySeed(game: string, number: number): number {
  let h = 2166136261;
  for (const c of `daily:${game}:${number}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** How much help the player had: none, or how many times they used Check. */
export function hintsText(checks: number): string {
  return checks === 0 ? t('no hints') : t(checks === 1 ? '{n} check' : '{n} checks', { n: checks });
}

/**
 * The text a player shares once they have solved it: no spoilers, just what it was, the time and the hints, and a
 * challenge to the friend who reads it, with the link.
 */
export function shareText(title: string, number: number, elapsed: number, checks: number, url: string): string {
  return [
    `🧩 ${t('Daily challenge #{n} · {game}', { n: number, game: t(title) })}`,
    `⏱️ ${formatResult(elapsed)} · ${hintsText(checks)}`,
    `${t('Can you beat me?')} ${url}`,
  ].join('\n');
}
