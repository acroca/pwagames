# Calcudoku

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="../../../docs/calcudoku.png" width="240" alt="Calcudoku" />

## Rules

Fill a Latin square (each digit once per row and column) so that every cage reaches its target using its
operation: +, −, × or ÷.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

4×4, 5×5, 6×6, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Random cages over a random Latin square, with operations re-picked (then cages redrawn) until a solver using
cage enumeration, hidden singles, cage-confined digits and naked subsets solves it. The difficulty follows
what the solver needed, trying each technique only when the simpler ones are stuck: Easy has smaller cages and
a few given digits and falls to cage arithmetic and naked singles; Medium must need more than that; Hard has
larger cages and no given digits, and needs a cage-confined digit or a naked pair or triple at least once,
twice or three times (4×4, 5×5, 6×6), within a bounded number of tries.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
