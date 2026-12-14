import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GENERATORS } from './generators';
import { GAMES } from './registry';

const folders = readdirSync(new URL('.', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

describe('the games', () => {
  // A game is its folder: the generator, the rules and the Spanish text are found by the folder's name.
  it('are each a folder named after their id, and all on the menu', () => {
    expect(GAMES.map((g) => g.id).sort()).toEqual(folders);
  });

  it('each have a generator', () => {
    expect(Object.keys(GENERATORS).sort()).toEqual(folders);
    for (const id of folders) expect(typeof GENERATORS[id], id).toBe('function');
  });

  it('each have a README.md and a screenshot', () => {
    for (const id of folders) {
      expect(existsSync(new URL(`./${id}/README.md`, import.meta.url)), id).toBe(true);
      expect(existsSync(new URL(`./${id}/screenshot.png`, import.meta.url)), id).toBe(true);
    }
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s offers distinct variants and starts on one of them', (_, game) => {
    const ids = game.variants.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(game.defaultVariant);
  });
});
