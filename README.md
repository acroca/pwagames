# Logic Puzzles

[![Deploy](https://github.com/acroca/pwagames/actions/workflows/deploy.yml/badge.svg)](https://github.com/acroca/pwagames/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[▶ Play at acroca.com/pwagames](https://acroca.com/pwagames/)**

A free, open-source Progressive Web App with thirty-three logic puzzle games, designed for phones.
No ads, no accounts, works offline.

Every puzzle is generated on the fly, has exactly one solution, and can be solved by logic
alone — no guessing needed. The one exception is Take Ten, a pairing game with many ways through:
its sheets are instead guaranteed to be clearable.

<p align="center">
  <img src="docs/menu.png" width="260" alt="Game menu" />
</p>

## Install

Open the link above on your phone and tap **Install app**, or:

- **iPhone / iPad**: tap the **Share** button (in Safari it's in the bottom bar), then **Add to Home Screen**, then **Add**.
- **Android**: open the browser menu (⋮, or ☰ in Samsung Internet), then **Add to Home screen** or **Install app**.
- **Computer**: in Chrome or Edge, click the install icon at the right end of the address bar. In Safari, **File → Add to Dock**.

If the page opened inside another app (Instagram, WhatsApp…), open it in Safari or Chrome first.
The **Install app** button shows the exact steps for your browser.

It then runs full-screen and works offline.

## Games

Every game comes in Easy, Medium and Hard at each of its sizes.

### Nonogram

Paint the hidden picture. The numbers beside each row and column give the lengths of its runs of filled cells, in order, with at least one empty cell between runs.

**Sizes:** 10×10

<img src="docs/nonogram.png" width="240" alt="Nonogram" />

### Binairo (Takuzu)

Fill the grid with 0s and 1s. Every row and column holds as many 0s as 1s, never three of the same digit in a row, and no two rows or two columns are identical.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/binairo.png" width="240" alt="Binairo (Takuzu)" />

### Queens (Star Battle)

Place one queen in every row, every column and every colored region. No two queens may touch, not even diagonally.

**Sizes:** 7×7 – 10×10

<img src="docs/queens.png" width="240" alt="Queens (Star Battle)" />

### Sudoku

The classic: every row, column and box holds each digit exactly once.

**Sizes:** 4×4, 6×6, 9×9

<img src="docs/sudoku.png" width="240" alt="Sudoku" />

### Jigsaw Sudoku

Sudoku with irregular, jigsaw-shaped regions instead of boxes: every row, column and region holds each digit exactly once.

**Sizes:** 5×5, 6×6, 7×7, 9×9

<img src="docs/jigsaw.png" width="240" alt="Jigsaw Sudoku" />

### Killer Sudoku

Sudoku with cages instead of clues: the digits in each dashed cage add up to its sum, and no digit repeats inside a cage.

**Sizes:** 9×9

<img src="docs/killer.png" width="240" alt="Killer Sudoku" />

### Calcudoku

Fill a Latin square (each digit once per row and column) so that every cage reaches its target using its operation: +, −, × or ÷.

**Sizes:** 4×4, 5×5, 6×6

<img src="docs/calcudoku.png" width="240" alt="Calcudoku" />

### Futoshiki

Fill a Latin square while obeying the greater-than and less-than signs between neighbouring cells.

**Sizes:** 5×5, 6×6

<img src="docs/futoshiki.png" width="240" alt="Futoshiki" />

### Skyscrapers

Fill a Latin square with building heights. Each clue on the edge says how many buildings are visible from that side, since taller buildings hide shorter ones.

**Sizes:** 4×4, 5×5, 6×6

<img src="docs/skyscrapers.png" width="240" alt="Skyscrapers" />

### Kakuro

A crossword of sums: each run of white cells adds up to the clue at its start, using the digits 1–9 without repeating one inside a run.

**Sizes:** 6×6, 8×8 (including clue cells)

<img src="docs/kakuro.png" width="240" alt="Kakuro" />

### Hitori

Shade cells so that no number repeats in any row or column. Shaded cells may not touch side by side, and the unshaded cells must stay connected.

**Sizes:** 6×6, 7×7, 8×8

<img src="docs/hitori.png" width="240" alt="Hitori" />

### Nurikabe

Flood the grid with sea, leaving islands. Each island contains exactly one number and has that many cells; the sea is one connected area with no 2×2 pools.

**Sizes:** 7×7 – 10×10

<img src="docs/nurikabe.png" width="240" alt="Nurikabe" />

### Slitherlink

Draw a single closed loop along the grid lines. Each number says how many of the four sides of its cell are part of the loop.

**Sizes:** 5×5, 6×6, 7×7

<img src="docs/slitherlink.png" width="240" alt="Slitherlink" />

### Minesweeper (no guessing)

Clear the field without hitting a mine: each number counts the mines in the eight surrounding cells. Every board can be finished by logic alone, with no forced guesses.

**Sizes:** 9×9, 9×16

<img src="docs/minesweeper.png" width="240" alt="Minesweeper (no guessing)" />

### Tents

Pitch one tent next to every tree, matched one to one. Tents never touch each other, not even diagonally, and the numbers give the tents in each row and column.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/tents.png" width="240" alt="Tents" />

### Light Up (Akari)

Place bulbs so every white cell is lit. A bulb shines along its row and column until a wall, bulbs never light each other, and a number on a wall says how many bulbs touch it.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/lightup.png" width="240" alt="Light Up (Akari)" />

### Bridges

Join the numbered islands with straight bridges, one or two per pair. Each island has as many bridges as its number, bridges never cross, and all islands end up connected.

**Sizes:** 7×7, 9×9, 11×11

<img src="docs/bridges.png" width="240" alt="Bridges" />

### Battleships

Find the hidden fleet. The numbers give how many ship cells each row and column holds, a few cells are revealed, and ships never touch, not even diagonally.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/battleships.png" width="240" alt="Battleships" />

### Masyu

Draw one closed loop through the centres of cells, visiting every pearl. The loop turns on a black pearl and goes straight on both sides of it; it goes straight through a white pearl and turns just before or after it.

**Sizes:** 6×6, 7×7, 8×8

<img src="docs/masyu.png" width="240" alt="Masyu" />

### Norinori

Shade cells so every outlined region holds exactly two shaded cells, and every shaded cell belongs to exactly one domino. Dominoes never touch side by side.

**Sizes:** 5×5, 6×6

<img src="docs/norinori.png" width="240" alt="Norinori" />

### Fillomino

Fill every cell with a number so that each group of touching equal numbers has exactly that many cells.

**Sizes:** 5×5, 6×6, 8×8

<img src="docs/fillomino.png" width="240" alt="Fillomino" />

### Kuromasu

Shade cells so each number sees exactly that many cells (itself included) along its row and column until a shaded cell. Shaded cells never touch side by side and the unshaded cells stay connected.

**Sizes:** 5×5, 7×7, 9×9

<img src="docs/kuromasu.png" width="240" alt="Kuromasu" />

### Dominosa

The grid shows the numbers of a full double-N domino set. Cut it into dominoes so that every pair of numbers appears exactly once.

**Sizes:** Double 3 – double 6 (4×5 to 7×8)

<img src="docs/dominosa.png" width="240" alt="Dominosa" />

### Numberlink

Connect each pair of equal numbers with a path. Paths never cross or share cells, and together they must fill every cell of the grid.

**Sizes:** 5×5, 6×6, 7×7

<img src="docs/numberlink.png" width="240" alt="Numberlink" />

### Thermometers

Fill each thermometer with mercury from its bulb, without gaps, so that each row and column holds the given number of filled cells.

**Sizes:** 5×5, 6×6, 7×7, 8×8

<img src="docs/thermometers.png" width="240" alt="Thermometers" />

### Mosaic (Fill-a-Pix)

Shade cells so that each number equals the count of shaded cells in the 3×3 block around it, itself included. Solving it reveals a picture.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/mosaic.png" width="240" alt="Mosaic (Fill-a-Pix)" />

### Take Ten (Numberama)

Cross out pairs of numbers that are equal or add up to 10. A pair must be neighbours — side by side, above each other or diagonally — or have only crossed-out numbers between them, in a straight line or in reading order, where the end of a row continues at the start of the next. Emptied rows disappear. When you run out of pairs you can copy the remaining numbers to the end, but every sheet can be cleared without doing so.

**Sizes:** 4, 6 or 8 rows of 9

<img src="docs/taketen.png" width="240" alt="Take Ten (Numberama)" />

### Alibi

A deduction case. Everyone in the house, the victim included, stood on a different square, one person in every row and column, and never on an object. Each person's statement is true: which room they were in, what they stood next to, where they were relative to someone else. Place everyone; the only suspect in the victim's room is the culprit.

**Sizes:** 5×5 – 9×9

<img src="docs/alibi.png" width="240" alt="Alibi" />

### Logic Grid

The classic clue puzzle. A few people each have one item from every group — a pet, a sport, an age — and no two share one. Read the clues ("Ana has a dog or a cat", "Whoever plays tennis is older than Bruno"), cross off what can't be and tick what must be until you know who has what.

**Sizes:** 5 people with 1 group, 4 or 5 people with 2 groups, 4 people with 3 groups

<img src="docs/logicgrid.png" width="240" alt="Logic Grid" />

### Shikaku

Cut the grid into rectangles. Each rectangle holds exactly one number, and that number is its area.

**Sizes:** 6×6, 8×8, 10×10

<img src="docs/shikaku.png" width="240" alt="Shikaku" />

### Suguru (Tectonic)

The grid is cut into regions of one to five cells. A region of three holds 1, 2 and 3, a region of five holds 1 to 5, and equal numbers never touch, not even diagonally.

**Sizes:** 5×5, 6×6, 8×8

<img src="docs/suguru.png" width="240" alt="Suguru" />

### Trail

Draw one path that visits every cell once. It starts on 1, ends on the highest number and passes the numbers in between in order.

**Sizes:** 5×5, 6×6, 7×7

<img src="docs/trail.png" width="240" alt="Trail" />

### Balance

Fill the grid with circles and diamonds. Every row and column holds as many of one as of the other and never three equal in a row, and the signs between cells say whether the two hold the same shape (=) or different ones (×).

**Sizes:** 6×6, 8×8

<img src="docs/balance.png" width="240" alt="Balance" />

## Shared features

Every game has the same app bar and behaviour:

- **Menu cards** list the games, with the in-progress puzzle or your best time. Tap a card's
  heart to make it a **favourite**: favourites are listed first.
- **Undo** steps back through your moves; **Check** flags entries that contradict the
  solution. (Minesweeper has neither: opening a mine ends the game, with an option to retry
  the same board.)
- A **timer** runs while the game is on screen and stops when it's solved; best times are kept
  per game, size and difficulty.
- Progress is **saved automatically** (per game), so you can switch games and come back.
- **English and Spanish**: the language follows the phone's language by default; switch it with
  the EN / ES selector on the menu. A link ending in `?lang=es` (or `?lang=en`) opens the app
  in that language. Translations live beside each game (`es.ts`, `guide.ts`) and in `src/core/es.ts`.
- **Rules**: the menu's Rules button (and *How to play* in each game's sheet) explains every game
  with examples.
- **New** opens a sheet to pick a size and a difficulty, start a new puzzle, restart the current
  one, change game settings, and read the rules.

## Puzzle generation

Generators live next to each game in `src/games/<game>/logic.ts` and are pure functions of a
size/difficulty and a seed. They run in a Web Worker (`src/core/worker.ts`) with a loading
indicator, so the UI never freezes. Once a puzzle has its first move, the next one of the same
kind is made in the background, so "Next puzzle" has it ready; a generation that runs past 30
seconds is given up, with a "Try again" button.

Each generator pairs a *logic solver* (constraint propagation using human techniques only)
with a *counting solver* (propagation + backtracking that stops after finding two solutions).
A puzzle is only accepted if the logic solver solves it completely, which proves its solution
is unique and reachable without guessing. Tests check every generated puzzle with the counting
solver and an independent rule checker.

- **Nonogram**: random pictures are kept only if a line solver fully solves them. The difficulty
  follows how that solve goes when every line is worked in rounds: Easy pictures are fuller and
  their clues alone settle at least half the grid, with at most four rounds in all; Medium takes
  any picture the solver finishes; Hard pictures are sparser, give away a fifth of the grid at
  most on the first round and need twelve rounds or more of playing rows off against columns.
- **Binairo**: givens are removed from a random valid grid while a line solver (no triples,
  balance, unique lines) can still solve it, down to about 30% of the cells. The difficulty sets
  which rules the removal may rely on and how far it goes: Easy stops at 40% and never needs
  more than "no triples" and balance; Medium is the above; Hard goes down to about 24% and is
  re-rolled until the two simple rules run dry many times, so that lines have to be completed by
  elimination or by the unique-lines rule.
- **Queens**: regions are grown around a random queen placement, then reshaped by hill-climbing
  until a solver using singles, region/line confinement and one-step lookahead solves it;
  puzzles that need only singles are rejected as too easy. The difficulty follows what the
  solver needed: Easy stops at regions that fit a single line, Medium needs more, and Hard has
  no regions under three cells and is reshaped further until the solver gets stuck many times.
- **Sudoku**: clues are removed from a random grid while the solution stays unique and a
  human-style solver still finishes it at the chosen level. On 9×9 that is singles (Easy);
  locked candidates and pairs (Medium, singles alone must fail); triples, X-Wing, Swordfish and
  XY-Wing (Hard, Medium techniques must fail). Smaller grids leave little room for technique, so
  there the levels mostly differ in how many clues are left: 8–10, about 6 or the minimum of 4
  on 4×4, all solvable by singles; 16–18 or 12–14 on 6×6, both by singles, while a 6×6 Hard
  keeps 9–12 and needs a locked candidate or a pair.
- **Killer Sudoku**: cages are grown over a random grid, then split (or, on easy, given a digit) wherever the
  solver gets stuck. Each level allows more techniques and must need its own: Easy falls to singles, cage
  combinations, locked candidates and the rule of 45 on single rows, columns and boxes; Medium cannot be
  finished with those and needs a cage-confined digit, a naked pair or the rule of 45 over a group of houses;
  Hard cannot be finished with Medium's either and needs an innie/outie difference. A puzzle that comes out
  too easy has neighbouring cages joined back together until it does need them, or is thrown away. Medium and
  hard have no givens.
- **Calcudoku**: random cages over a random Latin square, with operations re-picked (then cages
  redrawn) until a solver using cage enumeration, hidden singles, cage-confined digits and naked
  subsets solves it. The difficulty follows what the solver needed, trying each technique only
  when the simpler ones are stuck: Easy has smaller cages and a few given digits and falls to
  cage arithmetic and naked singles; Medium must need more than that; Hard has larger cages and
  no given digits, and needs a cage-confined digit or a naked pair or triple at least once,
  twice or three times (4×4, 5×5, 6×6), within a bounded number of tries.
- **Futoshiki**: signs and a few givens are drawn from a random Latin square and thinned while a solver using
  inequality chains, singles and subsets still solves it. Easy is thinned using only bounds passed along the
  signs and singles, then gets clues back (14 signs and 4 givens on 5×5, 20 and 6 on 6×6); Medium is thinned
  with all the techniques and re-rolled until those simple ones run dry at least once but fewer times than on
  Hard (exactly once on 5×5, once or twice on 6×6); Hard starts from all the signs instead of half, so it ends
  up with hardly any givens and no clue to spare, and is re-rolled until the simple techniques run dry at
  least twice (three times on 6×6).
- **Kakuro**: a symmetric layout of runs is filled with random digits; runs the solver can't
  crack are refilled with low/high digits (fewer combinations) until per-run combination logic
  solves the whole grid. Easy must fall to what each sum allows given the digits already placed
  in its run (on 8×8 with runs of at most five cells); Medium is the above; Hard then has runs
  refilled for as long as the solve doesn't get shorter, until the solver has had to weigh the
  candidates of a run against each other at least 10 times (6×6) or 22 times (8×8), about twice
  a typical Medium.
- **Hitori**: a random connected, non-touching shading is laid over a random Latin square and
  each shaded cell copies a number from its row or column; layouts are re-rolled until a solver
  using sandwich/pair patterns, shade/unshade propagation and connectivity (cut cells) solves it.
  A layout is also re-rolled if a number that appears once in its row and column could be shaded
  on top of the solution without breaking a rule, which would be a second answer.
  Easy keeps re-rolling until the patterns and propagation solve it alone, with no connectivity.
  Medium takes the first layout that works. Hard re-rolls until connectivity is needed at least
  three separate times, with at least a fifth of the grid still undecided when the simple rules
  first run dry.
- **Nurikabe**: islands are grown on an all-sea grid (no 2×2 pools, connected sea), then a local search flips
  cells or moves numbers near whatever the solver can't decide, until a solver using reachability, sea/island
  bottlenecks, pool rules and per-island completions solves it; a layout of which the solver decides less than
  half at first is redrawn rather than repaired. Easy runs the whole search with the basic techniques only
  (touching and complete islands, pools, forced exits, reachability), so nothing else is ever needed. Medium
  and Hard take a finished layout and keep flipping cells and moving numbers, while it stays solvable, until
  those basic techniques get stuck the right number of times and bottlenecks or island completions have to
  step in: at least size − 2 times for Hard, at least once and fewer than that for Medium. A layout that won't
  get there is swapped for another.
- **Slitherlink**: the loop is the outline of a random hole-free region; clues are removed in random order
  while a solver using cell counts, dot degrees, no premature loops, inside/outside colouring and 2×2 block
  enumeration still solves it. Easy removes clues only while plain counting (cell counts, dot degrees, no
  early loop) still solves it, and keeps about 15% more of them than Medium. Hard removes every clue the
  solver can spare, 0s first and 3s last, and redraws the loop until counting stalls often (at least 7, 10 or
  13 times on 5×5, 6×6, 7×7). Medium always needs more than counting but stalls fewer times than that: a clue
  whose removal would take it there stays.
- **Minesweeper**: mines are placed after your first tap, outside its 3×3 area; while a
  simulated player using single/pair rules, frontier enumeration and the mine count gets stuck,
  a mine is moved off the stuck frontier (or the layout is redrawn). Easy has fewer mines (8 on
  9×9, 18 on 9×16) and its simulated player knows only the single-number rules. Medium has 10
  and 25 with the full player. Hard has 14 and 32, and a board is redrawn until it needs a whole
  frontier or the mine count worked out at least once, with enough stuck moments besides.
- **Tents**: non-touching tents are placed first, each with a tree beside it, and the row/column counts are
  read off; layouts are re-rolled until a solver using counts, tree adjacency, tent exclusion and "common
  neighbour of a tree's candidates" reasoning solves them. The difficulty decides which layouts are kept: Easy
  ones never need the common-neighbour reasoning, settle at least half of the squares beside a tree straight
  away and finish in a few rounds; Medium ones leave the solver stuck exactly once with only the
  common-neighbour reasoning to go on; Hard ones at least twice.
- **Light Up**: random walls, then bulbs are dropped on any cell nothing lights yet (so none sees
  another) and every wall is numbered; numbers are thinned in random order while a solver using
  wall counts, "someone must light every cell" and one-bulb-per-run still solves the puzzle. The
  difficulty follows how much the wall numbers do on their own: Easy keeps about 70% of them and
  at most one bulb has to be found by "only one place can light this cell"; Medium thins them as
  far as they go; Hard does too and is re-rolled until the numbers run dry many times, so that
  more than half the bulbs come from that reasoning.
- **Bridges**: islands are grown by shooting a straight bridge from a random island to a new one
  (never crossing, never touching another island), then extra bridges are added between facing
  islands; numbers are the resulting bridge counts. Puzzles are kept when a solver using island
  counts, crossing exclusion and "no closed group / only one way out" connectivity solves them.
  Easy has fewer islands and always one whose number settles all its bridges at once. Medium may
  also need "at least one bridge this way". Hard has more islands and is redrawn until it needs
  the rule that a bridge may not complete a group and cut it off from the rest at least twice,
  with many "at least one" steps in between.
- **Skyscrapers**: all edge clues are read off a random Latin square, then dropped in random order
  while a solver (all-different with hidden singles, plus every row/column arrangement consistent
  with a clue and the remaining candidates) still solves it. The difficulty sets how many of the
  dropped clues are handed back and how often the solver has to go round the clues again after
  reading each one on its own: Easy hands back 70% and needs no further round (one on 6×6); Medium
  hands back 30%; Hard hands back none and needs at least 2, 3 or 4 rounds (4×4, 5×5, 6×6), each
  building on what the last one found.
- **Battleships**: the fleet (on 10×10: four ships of length 1, three of 2, two of 3 and one of 4) is
  placed at random without touching; revealed cells (water, single, round ends, middles) are added at
  random until a solver using row/column counts, diagonal exclusion, straightness and "which fleet
  ship can this run still be" reasoning finishes the grid, then thinned again while it still does.
  Easy reveals only ship parts, keeps every one and never needs the fleet reasoning. Medium reveals
  any cell and thins. Hard reveals only water, thins, and is redrawn until the fleet reasoning is
  needed at least three times (twice on 6×6).
- **Masyu**: the loop is the outline of a random region; the region is hill-climbed (one cell flipped at a
  time) until the puzzle with a pearl on every legal site has a single solution that the solver finds, then
  pearls are thinned in random order while it still does. The solver uses degree-0-or-2, black/white pearl
  rules, no premature loops, and one-step lookahead. Easy never uses lookahead, neither when shaping the loop
  nor when thinning, which leaves a few more pearls. Hard makes puzzles until one needs lookahead often (at
  least 3, 5 or 7 times on 6×6, 7×7, 8×8). Medium needs it at least once and fewer times than that: a pearl
  whose removal would take it that far stays, and a puzzle that never needs it is redrawn.
- **Norinori**: non-touching dominoes are planted and regions are grown around them. Where dominoes lie close
  enough to form a ring, each region of the ring takes one half of two neighbouring dominoes and the unshaded
  cell between them, so those dominoes lie across region borders (about two regions in five); any other domino
  is its region's shaded pair. Region borders are then nudged (never breaking the planted answer) to minimise
  what the solver can't decide; a layout is kept once a solver using region counts, the domino rule and
  one-step lookahead finishes the grid. Only small sizes: larger grids are too slow to find. Each level nudges
  the borders of a solved layout further: Easy while the plain deductions alone still solve it, collecting
  two-cell regions (dominoes given away); Medium until the plain deductions stall at least once, but fewer
  times than Hard asks for; Hard towards needing lookahead as often as possible and having few two-cell
  regions, kept only if lookahead is needed at least size − 2 times (otherwise another layout is planted).
- **Fillomino**: the grid is cut into random polyominoes (equal-sized neighbours are rejected) and each cell
  holds its piece's size; numbers are then removed in random order, first while plain deductions (group
  capacity, closed groups, forced growth) still solve it, then again allowing one-step lookahead. Easy stops
  after the first pass, so group capacity, closed groups and forced growth are enough; Medium is both passes,
  with the second held to at most half the lookaheads Hard starts at, and it always needs at least one; Hard
  allows lookahead from the first removal and keeps only a thinning on which the plain deductions get stuck at
  least 22, 38 or 70 times (5×5, 6×6, 8×8). A thinning that misses its level is redone in another order, on a
  new grid after every third miss.
- **Kuromasu**: a random non-touching, connectivity-preserving shading is numbered everywhere, then numbers
  are dropped in random order while a solver using visibility bounds (per-direction minimum/maximum runs),
  shaded-neighbour exclusion, white connectivity (cut cells) and one-step lookahead still solves the grid.
  Easy drops numbers only while the plain deductions (no lookahead) still solve the grid, then puts back
  one number for every two it kept; Medium is as described; Hard generates up to 16, 8 or 4 grids (5×5,
  7×7, 9×9) and keeps the first on which the plain deductions get stuck at least 5, 15 or 24 times, or the
  one where they get stuck most.
- **Dominosa**: a random domino tiling is dealt a shuffled, randomly flipped copy of the full set. For Easy
  and Medium, two dominoes' numbers are swapped again and again until a solver using one-domino-per-cell and
  one-domino-per-pair solves the board. Easy is then re-dealt further until about four dominoes in ten touch
  in only one place, so there are many places to start. Medium is re-dealt further until those two rules
  settle at least half of the board and then stall, so that one-step lookahead is needed to finish: at least
  once, and fewer times than on Hard. Hard is a fresh deal, drawn again until it needs lookahead several times
  (2 to 4, by size); such deals have almost no openings.
- **Numberlink**: a random Hamiltonian path of the grid (a snake shuffled by random "backbite" moves) is cut
  into pieces, whose ends become the pairs. A layout is kept when a solver using cell degrees (1 at a number,
  2 elsewhere), no closed loops, no joining different pairs and one-step lookahead solves it and the counting
  solver agrees it is unique. 8×8 and larger were too slow to find, so they are not offered. Easy cuts the
  path into more pieces (about half as many again) and keeps layouts that need no lookahead. Medium needs
  lookahead at least once and fewer times than Hard asks for: it keeps a layout that does as it stands, or
  takes one that needs none and makes a single change (two neighbouring pieces joined, or an end shifted by
  one cell) that makes it so. Hard joins neighbouring pieces or shifts their ends again and again while the
  solver still finishes, until fewer, longer paths are left, and keeps the result only if lookahead is needed
  at least size − 3 times; otherwise it starts from another layout.
- **Thermometers**: the grid is covered by random snaking thermometers, each filled to a random level, and the
  row/column counts are read off; layouts are kept when plain deductions are enough to make real progress and
  a solver using counts, the mercury rule and one-step lookahead solves them. 10×10 was too slow to find, so it
  is not offered. The difficulty follows how far the plain deductions get: Easy has longer thermometers and
  never needs lookahead, Medium keeps layouts where the plain deductions settle at least half the grid, and
  Hard needs lookahead at least once per row, with the plain deductions settling next to nothing.
- **Mosaic**: a blobby random picture (noise smoothed by majority votes) is numbered everywhere, then numbers
  are dropped in random order, first while plain block-count deductions still solve it and then while one-step
  lookahead does. Easy stops at the plain block-count pass and then puts back one number for every two it
  kept; Medium is the two passes above; Hard drops numbers with lookahead allowed from the start and tries
  pictures until the block counts get stuck at least 5, 8 or 12 times (6×6, 8×8, 10×10), keeping the best of a
  bounded number of tries otherwise.
- **Jigsaw Sudoku**: N connected regions of N cells are carved out one at a time (rejecting carves that would
  strand an odd-sized pocket), a random full grid is found by backtracking, and digits are removed in random
  order while a solver using naked/hidden singles and locked candidates between lines and regions still solves
  it, then again allowing one-step lookahead. The difficulty follows the solver: Easy removes digits only
  while naked and hidden singles alone still solve the grid, then puts back one digit for every two it kept;
  Medium is the two passes above, with the lookahead pass held to at most half the lookaheads Hard starts at,
  and a result that singles alone solve is thrown away; Hard removes digits while the solution stays unique
  and keeps only a thinning that lookahead solves and on which singles and locked candidates get stuck at
  least 2, 3, 6 or 20 times (5×5, 6×6, 7×7, 9×9). A thinning that misses its level is redone in another order,
  on a new grid after every fourth miss.
- **Take Ten**: not a one-solution puzzle. A whole game is played on a sheet of blanks, picking a random pair of
  squares with a clear line between them at each step (preferring pairs that only open up once others are gone) and
  only then deciding their two digits, favouring digits that add few ready-made pairs to the starting sheet. The
  moves are stored with the puzzle, and tests replay them against the rules to confirm the sheet empties. The
  difficulty is how forgiving the sheet is. Easy takes neighbouring pairs wherever there is one and favours digits
  that add ready-made pairs; Hard takes a pair that only opens up later whenever there is one and tries harder to
  avoid ready-made pairs. For those two, six sheets are built and a few careless games (any open pair, at random)
  are played on each: Easy keeps the sheet where they strand the fewest numbers, Hard the one where they strand the
  most.
- **Alibi**: the house is cut into rectangular rooms, which are named so that the roomier kinds (a lounge, a
  garage) get the bigger ones, and objects are scattered over it: a few kinds that repeat plus one or two
  single pieces, each in a room it suits (a bathtub only in the bathroom, a car only in the garage). People
  are placed one per row and column, and a room holding exactly two of them becomes the scene (victim and
  culprit). Everyone gets one true statement, drawn at random from all that hold for them (rooms and
  neighbouring objects are favoured); statements of whoever the solver can't place are then swapped or given a
  second one, keeping a change only if it leaves fewer candidate squares. The solver uses "this square leaves
  someone else nowhere to stand", rows and columns only one person can reach and the
  one-suspect-in-the-victim's-room rule. One-step lookahead is deliberately left out, so no case needs trying
  squares out. The difficulty follows how often reading the statements one at a time (and keeping out of the
  row and column of people already placed) gets stuck, so that one of the other deductions has to get things
  going again. Easy cases never get stuck, and more of their statements name a room or a neighbouring object.
  Medium cases get stuck at least once (twice from 7×7, three times at 9×9) and less often than any Hard case;
  one that reading alone would solve has its statements swapped or dropped until it doesn't. Hard cases name
  at most two rooms and hand out at most half as many second statements; their statements are swapped or
  dropped until reading alone gets stuck 5 to 12 times, depending on the size: about twice as often as in a
  typical Medium case. Cases are built until one fits its level.
- **Logic Grid**: items are dealt to the people at random and every true clue is listed: who has (or doesn't
  have) what, which items of two groups go together (or don't), a choice of two items, and age comparisons.
  Clues are taken in a weighted random order, keeping each one that settles more squares, until the solver
  finishes; then every clue the solver can do without is dropped, plain "Ana has a dog" clues first. The
  solver works on the grid the player sees and reads one clue at a time, plus "one item left for this person"
  and "one person left for this item", so nothing needs trying out. The counting solver tries every way to
  hand out the items. The difficulty follows the clue mix and how many rounds of going back over the clues the
  solver needs, and puzzles are built until one fits its level. Easy picks plain "Ana has a dog" clues more
  readily, only drops a clue while the puzzle is still solved in two to four rounds (by size), and always
  keeps two or three plain clues. Medium keeps one plain clue at most and takes more rounds than Easy allows
  but fewer than Hard asks. Hard never uses plain clues, uses fewer "whoever has a dog plays tennis" links in
  favour of negatives, choices of two and ages, and takes at least 8 to 11 rounds. The one-group size is the
  exception: all its clues name a person, so it can never take more than three rounds. There Medium and Hard
  both take three, and Medium is the one that keeps a plain clue (one or two).

## Project layout

```
src/main.ts              menu + routing
src/style.css            styles of the app and of what several games share
src/core/                shell (app bar, timer, undo, check, autosave), worker, input helpers,
                         number pad shared by the number games
src/games/registry.ts    games in menu order
src/games/<game>/        everything of one game:
                           logic.ts   generator + solvers (no DOM: the worker runs it)
                           index.ts   board, input and the game's entry for the registry
                           style.css  its styles
                           guide.ts   its rules sheet, in English and Spanish
                           es.ts      Spanish for its other text
                           *.test.ts  tests
e2e/                     browser tests of the built app (Playwright)
```

## Development

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # type-check + production build into dist/
npm run e2e      # browser tests of the build in dist/ (Playwright; first `npx playwright install chromium`)
npm run icons    # regenerate PWA icons in public/
```

## Deployment

`.github/workflows/deploy.yml` tests, builds, and publishes to GitHub Pages on every push to
`main`. The repository's Pages source must be set to **GitHub Actions**
(Settings → Pages → Build and deployment).

## Privacy

No accounts, no cookies, no ads. Progress and best times stay in your browser's local storage.
Usage counts (page views, which game was opened, new puzzles started) are collected with
[Umami](https://umami.is/), which stores no personal data. The installed app also sends a
random ID kept in local storage, so its visits count as one returning user; it is tied to
nothing else, and clearing the app's data resets it.

## Contributing

Bug reports, ideas and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Albert Callarisa
