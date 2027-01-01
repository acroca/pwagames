# Norinori

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Norinori" />

## Rules

Shade cells so every outlined region holds exactly two shaded cells, and every shaded cell belongs to exactly
one domino. Dominoes never touch side by side.

The app dots the squares that the shaded ones alone rule out (`ruledOut` in `logic.ts`; a setting, on by default).
Those dots are worked out when drawing and never saved. Squares that can't be shaded for want of a partner are
left for the player to find.

Every region has its own colour (`style.css` has eight, and a puzzle has at most eight regions), and a shaded
square is drawn small enough to leave that colour in view. The two halves of a domino are drawn joined, as one piece.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Non-touching dominoes are planted and regions are grown around them. Where dominoes lie close enough to form a
ring, each region of the ring takes one half of two neighbouring dominoes and the unshaded cell between them,
so those dominoes lie across region borders (about two regions in five); any other domino is its region's
shaded pair. Region borders are then nudged (never breaking the planted answer) to minimise what the solver
can't decide; a layout is kept once a solver using region counts, the domino rule and one-step lookahead
finishes the grid. Only small sizes: larger grids are too slow to find. Each level nudges the borders of a
solved layout further: Easy while the plain deductions alone still solve it, collecting two-cell regions
(dominoes given away); Medium until the plain deductions stall at least once, but fewer times than Hard asks
for; Hard towards needing lookahead as often as possible and having few two-cell regions, kept only if
lookahead is needed at least size − 2 times (otherwise another layout is planted).

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
