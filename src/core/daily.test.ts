import { describe, expect, it } from 'vitest';
import { generate } from '../games/queens/logic';
import { DAILY, dailyNumber, dailySeed, shareText } from './daily';

describe('daily challenge', () => {
  it('numbers the days from the first one, by the local calendar', () => {
    expect(dailyNumber(new Date(2026, 11, 14, 0, 1))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 14, 23, 59))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 15, 0, 0))).toBe(2);
    expect(dailyNumber(new Date(2027, 11, 14, 12, 0))).toBe(366);
  });

  it('gives every day its own seed, the same on every device', () => {
    expect(dailySeed('queens', 1)).toBe(dailySeed('queens', 1));
    expect(dailySeed('queens', 1)).not.toBe(dailySeed('queens', 2));
    expect(dailySeed('queens', 1)).not.toBe(dailySeed('sudoku', 1));
  });

  it('makes the same puzzle from the same day', () => {
    const seed = dailySeed(DAILY.game, 1);
    expect(generate(DAILY.variant, seed)).toEqual(generate(DAILY.variant, seed));
  });

  it('shares the number, the time and the hints, without the solution', () => {
    expect(shareText('Queens', 42, 97_400, 0)).toBe('Queens #42 · 1:37 · no hints 👑');
    expect(shareText('Queens', 42, 45_000, 2)).toBe('Queens #42 · 45.0s · 2 checks 👑');
  });
});
