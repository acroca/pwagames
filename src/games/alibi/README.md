# Alibi

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="../../../docs/alibi.png" width="240" alt="Alibi" />

## Rules

A deduction case. Everyone in the house, the victim included, stood on a different square, one person in every
row and column, and never on an object. Each person's statement is true: which room they were in, what they
stood next to, where they were relative to someone else. Place everyone; the only suspect in the victim's room
is the culprit.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5 – 9×9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The house is cut into rectangular rooms, which are named so that the roomier kinds (a lounge, a garage) get
the bigger ones, and objects are scattered over it: a few kinds that repeat plus one or two single pieces,
each in a room it suits (a bathtub only in the bathroom, a car only in the garage). People are placed one per
row and column, and a room holding exactly two of them becomes the scene (victim and culprit). Everyone gets
one true statement, drawn at random from all that hold for them (rooms and neighbouring objects are favoured);
statements of whoever the solver can't place are then swapped or given a second one, keeping a change only if
it leaves fewer candidate squares. The solver uses "this square leaves someone else nowhere to stand", rows
and columns only one person can reach and the one-suspect-in-the-victim's-room rule. One-step lookahead is
deliberately left out, so no case needs trying squares out. The difficulty follows how often reading the
statements one at a time (and keeping out of the row and column of people already placed) gets stuck, so that
one of the other deductions has to get things going again. Easy cases never get stuck, and more of their
statements name a room or a neighbouring object. Medium cases get stuck at least once (twice from 7×7, three
times at 9×9) and less often than any Hard case; one that reading alone would solve has its statements swapped
or dropped until it doesn't. Hard cases name at most two rooms and hand out at most half as many second
statements; their statements are swapped or dropped until reading alone gets stuck 5 to 12 times, depending on
the size: about twice as often as in a typical Medium case. Cases are built until one fits its level.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
