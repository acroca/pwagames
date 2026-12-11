# Contributing

Bug reports, ideas and pull requests are welcome.

- **Bugs**: open an issue with the game, the size/level and the puzzle code shown under the
  game title (e.g. `#CTFVNV`), which makes the exact puzzle reproducible.
- **Changes**: fork, branch, and open a pull request against `main`. CI runs the unit tests, a
  production build and the browser tests on every pull request.

## Before opening a pull request

```sh
npm install
npm test         # unit tests (Vitest)
npm run build    # type-check + production build
npm run e2e      # browser tests of that build (Playwright; first `npx playwright install chromium`)
```

## Guidelines

- Every generated puzzle must have exactly one solution, reachable by logic alone. New or
  changed generators need tests that verify this with the counting solver.
- User-facing text needs a Spanish translation: in the game's own `es.ts`, or in
  `src/core/es.ts` for the app itself and for text more than one game uses. Rules go in the
  game's `guide.ts`, in both languages.
- A change players will notice (a new game, a new option, a rule that works differently) gets
  one short, plain line in `src/core/changelog.ts`, in English and Spanish. Small fixes and
  internal work don't.
- A new game is a folder, `src/games/<game>/`, named after the game's id: `logic.ts` (exporting
  `generate`), `index.ts`, `style.css`, `guide.ts` and `es.ts`. The generator, the rules and the
  Spanish text are found by the folder; the only other code to touch is one line in
  `src/games/registry.ts`, which puts the game on the menu. See the project layout in the
  [README](README.md).

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
