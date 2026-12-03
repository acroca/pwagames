import { describe, expect, it } from 'vitest';
import { formatResult, formatTime } from './util';

describe('formatResult', () => {
  it('shows tenths of a second under a minute', () => {
    expect(formatResult(6345)).toBe('6.3s');
    expect(formatResult(0)).toBe('0.0s');
    expect(formatResult(850)).toBe('0.8s');
  });

  it('rounds down, so it never reaches 60.0s', () => {
    expect(formatResult(59_999)).toBe('59.9s');
  });

  it('matches formatTime from a minute up', () => {
    expect(formatResult(60_000)).toBe('1:00');
    expect(formatResult(83_400)).toBe(formatTime(83_400));
    expect(formatResult(3_725_000)).toBe('1:02:05');
  });
});
