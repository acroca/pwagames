# Take Ten (Numberama)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Take Ten (Numberama)" />

## Rules

Cross out pairs of numbers that are equal or add up to 10. A pair must be neighbours — side by side, above
each other or diagonally — or have only crossed-out numbers between them, in a straight line or in reading
order, where the end of a row continues at the start of the next. Emptied rows disappear. When you run out of
pairs you can copy the remaining numbers to the end, but every sheet can be cleared without doing so.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

4, 6 or 8 rows of 9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Not a one-solution puzzle. A whole game is played on a sheet of blanks, picking a random pair of squares with
a clear line between them at each step (preferring pairs that only open up once others are gone) and only then
deciding their two digits, favouring digits that add few ready-made pairs to the starting sheet. The moves are
stored with the puzzle, and tests replay them against the rules to confirm the sheet empties. The difficulty
is how forgiving the sheet is. Easy takes neighbouring pairs wherever there is one and favours digits that add
ready-made pairs; Hard takes a pair that only opens up later whenever there is one and tries harder to avoid
ready-made pairs. For those two, six sheets are built and a few careless games (any open pair, at random) are
played on each: Easy keeps the sheet where they strand the fewest numbers, Hard the one where they strand the
most.

## Hint

While the sheet is one the stored moves pass through, Hint gives their next pair. Otherwise `clearingMoves` looks for
another way to clear it, for a second or so; if it finds none, Hint shows any open pair and says so.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
