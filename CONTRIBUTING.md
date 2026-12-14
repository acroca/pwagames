# Contributing

Bug reports, ideas and pull requests are welcome.

- **Bugs**: open an issue with the game, the size and level, and the puzzle code shown under the
  game title (e.g. `#CTFVNV`), which makes the exact puzzle reproducible.
- **Ideas**: a new game, an option, a rule that feels off: open an issue and describe it.
- **Changes**: fork, branch, and open a pull request against `main`. CI runs the unit tests, a
  production build and the browser tests on every pull request.

## Getting started

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # type-check + production build into dist/
npm run e2e      # browser tests of the build in dist/ (Playwright; first `npx playwright install chromium`)
npm run icons    # regenerate PWA icons in public/
npm run screenshots  # retake the READMEs' screenshots (or `npm run screenshots -- queens` for one game)
```

Run `npm test`, `npm run build` and `npm run e2e` before opening a pull request.

## Project layout

```
src/main.ts              menu + routing
src/style.css            styles of the app and of what several games share
src/core/                shell (app bar, timer, undo, check, autosave), worker, input helpers,
                         number pad shared by the number games
src/core/changelog.ts    the menu's "What's new" list
src/games/registry.ts    games in menu order
src/games/<game>/        everything of one game:
                           README.md  its rules, sizes and how its puzzles are generated
                           logic.ts   generator + solvers (no DOM: the worker runs it)
                           index.ts   board, input and the game's entry for the registry
                           style.css  its styles
                           guide.ts   its rules sheet, in English and Spanish
                           es.ts      Spanish for its other text
                           *.test.ts  tests
                           screenshot.png  shown in the READMEs (made by `npm run screenshots`)
docs/menu.png            the menu, shown in the main README (made by `npm run screenshots`)
e2e/                     browser tests of the built app (Playwright)
```

Working on one game? Start with its `README.md`.

## How the app works

Every game shares the same app bar: **New** (pick a size and difficulty, restart, settings, rules),
**Undo**, **Check** (flags entries that contradict the solution) and a **timer**. Progress is saved
per game, and best times per game, size and difficulty. Menu cards show the puzzle in progress or
the best time, and a heart marks a favourite, listed first. Minesweeper has no Undo or Check:
opening a mine ends the game, with an option to retry the same board.

The menu opens with a **daily challenge** (`src/core/daily.ts`, at `#/queens/daily`): one Queens puzzle
a day, the same for everyone, with no server. Its seed comes from the day's number in the player's own
calendar, and generators are pure functions of a variant and a seed, so every device makes the same
puzzle. It is saved apart from the game's own puzzle, can't be restarted or swapped, counts the times
Check was used, and once solved offers a spoiler-free result to share, such as `Queens #42 · 1:37 · no hints 👑`.

The language follows the phone's by default, can be switched with the EN / ES selector on the
menu, and `?lang=es` (or `?lang=en`) in a link opens the app in that language.

## Puzzle generation

Generators live in `src/games/<game>/logic.ts` and are pure functions of a variant (size and
difficulty) and a seed. They run in a Web Worker (`src/core/worker.ts`) with a loading indicator,
so the UI never freezes. Once a puzzle has its first move, the next one of the same kind is made
in the background, so "Next puzzle" has it ready; a generation that runs past 30 seconds is given
up, with a "Try again" button.

Each generator pairs a *logic solver* (constraint propagation using human techniques only) with a
*counting solver* (propagation + backtracking that stops after finding two solutions). A puzzle is
only accepted if the logic solver solves it completely, which proves its solution is unique and
reachable without guessing. Tests check every generated puzzle with the counting solver and an
independent rule checker. The difficulty follows which techniques the logic solver needed and how
often; each game's `README.md` says how.

## Guidelines

- Every generated puzzle must have exactly one solution, reachable by logic alone. New or
  changed generators need tests that verify this with the counting solver.
- User-facing text needs a Spanish translation: in the game's own `es.ts`, or in
  `src/core/es.ts` for the app itself and for text more than one game uses. Rules go in the
  game's `guide.ts`, in both languages.
- Keep the game's `README.md` in step with its code: update it when the rules, the sizes or the
  generator change.
- A change players will notice (a new game, a new option, a rule that works differently) gets
  one short, plain line at the top of `src/core/changelog.ts`, in English and Spanish. Small
  fixes and internal work don't.

## Adding a game

A new game is a folder, `src/games/<game>/`, named after the game's id, with the files listed
above. The generator, the rules and the Spanish text are found by the folder; the only other code
to touch is one line in `src/games/registry.ts`, which puts the game on the menu. Also add the
game to the list in the main `README.md`, and take its screenshot with `npm run screenshots -- <game>`.

## Screenshots

The screenshots in the READMEs are taken by `scripts/screenshots.mjs`, always of the same puzzle
with the clock stopped, so a picture only changes when the game looks different. When a pull
request changes how a game looks, or adds one, retake its screenshot with
`npm run screenshots -- <game>` and commit it; a change to the shared look or the menu retakes
them all with `npm run screenshots`.

## Deployment

`.github/workflows/deploy.yml` tests, builds, and publishes to GitHub Pages on every push to
`main`. Pull requests get a preview build on Cloudflare.

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
