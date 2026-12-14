import { t } from './i18n';
import { formatResult } from './util';

/**
 * The daily challenge: one puzzle a day, the same for everyone, as in Wordle. There is no server: the puzzle's
 * seed comes from the date, and the generators are pure functions of a variant and a seed, so every phone makes
 * the same puzzle. The day follows the player's own calendar, so a new one starts at their midnight.
 */

/** The game and variant of the daily challenge. */
export const DAILY = { game: 'queens', variant: '8' } as const;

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

/** The text a player shares once they have solved it: no spoilers, just the number, the time and the hints. */
export function shareText(title: string, number: number, elapsed: number, checks: number): string {
  const hints = checks === 0 ? t('no hints') : t(checks === 1 ? '{n} check' : '{n} checks', { n: checks });
  return `${t(title)} #${number} · ${formatResult(elapsed)} · ${hints} 👑`;
}
