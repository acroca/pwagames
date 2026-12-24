# Logic Grid

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Logic Grid" />

## Rules

The classic clue puzzle. A few people each have one item from every group — a pet, a sport, an age — and no
two share one. Read the clues ("Ana has a dog or a cat", "Whoever plays tennis is older than Bruno"), cross
off what can't be and tick what must be until you know who has what.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5 people with 1 group, 4 or 5 people with 2 groups, 4 people with 3 groups, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Items are dealt to the people at random and every true clue is listed: who has (or doesn't have) what, which
items of two groups go together (or don't), a choice of two items, and age comparisons. Clues are taken in a
weighted random order, keeping each one that settles more squares, until the solver finishes; then every clue
the solver can do without is dropped, plain "Ana has a dog" clues first. The solver works on the grid the
player sees and reads one clue at a time, plus "one item left for this person" and "one person left for this
item", so nothing needs trying out. The counting solver tries every way to hand out the items. The difficulty
follows the clue mix and how many rounds of going back over the clues the solver needs, and puzzles are built
until one fits its level. Easy picks plain "Ana has a dog" clues more readily, only drops a clue while the
puzzle is still solved in two to four rounds (by size), and always keeps two or three plain clues. Medium
keeps one plain clue at most and takes more rounds than Easy allows but fewer than Hard asks. Hard never uses
plain clues, uses fewer "whoever has a dog plays tennis" links in favour of negatives, choices of two and
ages, and takes at least 8 to 11 rounds. The one-group size is the exception: without ages all its clues name a
person, so it can never take more than three rounds. There Medium takes three and keeps one or two plain clues,
and Hard is always about ages and takes five or more. It also never says more than two things about what the same
person doesn't have, which would come close to naming the answer.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
