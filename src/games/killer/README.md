# Killer Sudoku

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="../../../docs/killer.png" width="240" alt="Killer Sudoku" />

## Rules

Sudoku with cages instead of clues: the digits in each dashed cage add up to its sum, and no digit repeats
inside a cage.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

9×9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Cages are grown over a random grid, then split (or, on easy, given a digit) wherever the solver gets stuck.
Each level allows more techniques and must need its own: Easy falls to singles, cage combinations, locked
candidates and the rule of 45 on single rows, columns and boxes; Medium cannot be finished with those and
needs a cage-confined digit, a naked pair or the rule of 45 over a group of houses; Hard cannot be finished
with Medium's either and needs an innie/outie difference. A puzzle that comes out too easy has neighbouring
cages joined back together until it does need them, or is thrown away. Medium and hard have no givens.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
