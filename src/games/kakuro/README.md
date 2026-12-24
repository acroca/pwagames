# Kakuro

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Kakuro" />

## Rules

A crossword of sums: each run of white cells adds up to the clue at its start, using the digits 1–9 without
repeating one inside a run.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8 (including clue cells), each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A symmetric layout of runs is filled with random digits; runs the solver can't crack are refilled with
low/high digits (fewer combinations) until per-run combination logic solves the whole grid. Easy must fall to
what each sum allows given the digits already placed in its run (on 8×8 with runs of at most five cells);
Medium and Hard then have runs refilled for as long as the solve doesn't get shorter, until the solver has had
to weigh the candidates of a run against each other often enough: at least 2 times (6×6) or 3 times (8×8) for
Medium, and 10 or 22 for Hard, about twice a typical Medium.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
