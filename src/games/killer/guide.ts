import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'A Sudoku in which each cage adds up to its number.', es: 'Un Sudoku en el que cada jaula suma su número.' },
  goal: {
    en: 'Solve a Sudoku whose clues are cages with sums. Only Easy puzzles give you a few digits as well.',
    es: 'Resuelve un Sudoku cuyas pistas son jaulas con sumas. Solo los puzzles fáciles te dan además algunos dígitos.',
  },
  rules: {
    en: [
      'All the normal Sudoku rules apply: 1 to 9 once in every row, column and 3×3 box.',
      'A cage is a group of squares inside a dashed outline. Its digits add up to the small number in its corner.',
      'A digit can’t repeat inside a cage.',
    ],
    es: [
      'Valen todas las reglas normales del Sudoku: del 1 al 9 una vez en cada fila, columna y caja de 3×3.',
      'Una jaula es un grupo de casillas dentro de un contorno discontinuo. Sus dígitos suman el número pequeño de su esquina.',
      'Un dígito no puede repetirse dentro de una jaula.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small. Entering a digit removes it from the notes in its row, column, box and cage.',
      'Under the board, the app lists the digits that can fill the selected square’s cage: “10 in 2: 1+9, 2+8…”. Those that don’t fit the digits already in the cage go last, crossed out. The list doesn’t look at the row, column or box: that part is up to you. You can hide the list in New → Settings.',
      'A digit that repeats in its row, column, box or cage turns red. A cage’s sum turns red when its digits go over it, or when the cage is full and doesn’t add up.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla. Al poner un dígito se quita de las notas de su fila, columna, caja y jaula.',
      'Bajo el tablero, la app lista los dígitos que pueden llenar la jaula de la casilla seleccionada: «10 en 2: 1+9, 2+8…». Los que no encajan con los dígitos que ya hay en la jaula van al final, tachados. La lista no mira la fila, la columna ni la caja: eso te toca a ti. Puedes ocultar la lista en Nuevo → Ajustes.',
      'Un dígito que se repite en su fila, columna, caja o jaula se pone rojo. La suma de una jaula se pone roja si sus dígitos se pasan, o si está llena y no cuadra.',
    ],
  },
  examples: [
    ex(
      { grid: ['. . . .'], regions: ['a a b b'], regionStyle: 'cage', labels: { a: '3', b: '17' } },
      'Two squares that add up to 3 can only be 1 and 2. Two that add up to 17 can only be 8 and 9. The rest of the grid decides their order.',
      'Dos casillas que suman 3 solo pueden ser 1 y 2. Dos que suman 17 solo pueden ser 8 y 9. El resto de la cuadrícula decide su orden.',
    ),
    ex(
      { grid: ['. . .', '. . .', '. . *6'], regions: ['a a a', 'b b b', 'c c d'], regionStyle: 'cage', labels: { a: '12', b: '18', c: '9' } },
      'Every row, column and 3×3 box adds up to 45. In this box the three cages total 12 + 18 + 9 = 39, so the last square is 45 − 39 = 6. Its cage carries on outside this box.',
      'Cada fila, columna y caja de 3×3 suma 45. En esta caja las tres jaulas suman 12 + 18 + 9 = 39, así que la última casilla es 45 − 39 = 6. Su jaula sigue fuera de esta caja.',
    ),
  ],
  tips: {
    en: [
      'Start with small cages whose sum is very low or very high: they have few combinations.',
      'It helps to know the extremes by heart. Two squares: 3 is 1+2, 4 is 1+3, 16 is 7+9, 17 is 8+9. Three squares: 6 is 1+2+3, 7 is 1+2+4, 23 is 6+8+9, 24 is 7+8+9.',
      'Use the 45 trick from the second example wherever cages almost fill a row, column or box.',
      'Easy puzzles need only the tips above. On Medium, use the 45 trick on several lines at once: two rows add up to 90, three to 135. And if a cage needs a digit and every square where it fits is in the same row, column or box, remove it from the rest of that row, column or box.',
      'On Hard, compare what sticks out with what is missing: if the cages covering a box total 48 and only one square sticks out, that square is 48 − 45 = 3. If one square inside is also left uncovered, the one outside is 3 more than the one inside. You’ll also need the note-taking tips from regular Sudoku.',
    ],
    es: [
      'Empieza por jaulas pequeñas con una suma muy baja o muy alta: tienen pocas combinaciones.',
      'Ayuda saberse los extremos. Dos casillas: 3 es 1+2, 4 es 1+3, 16 es 7+9, 17 es 8+9. Tres casillas: 6 es 1+2+3, 7 es 1+2+4, 23 es 6+8+9, 24 es 7+8+9.',
      'Usa el truco del 45 del segundo ejemplo donde las jaulas casi llenen una fila, columna o caja.',
      'Los puzzles fáciles salen con los consejos anteriores. En los medios, usa el 45 con varias líneas juntas: dos filas suman 90, tres suman 135. Y si una jaula necesita un dígito y todas las casillas donde cabe están en la misma fila, columna o caja, quítalo del resto de esa fila, columna o caja.',
      'En los difíciles, compara lo que sobra con lo que falta: si las jaulas que cubren una caja suman 48 y solo se sale una casilla, esa casilla es 48 − 45 = 3. Si además queda dentro una casilla sin cubrir, la de fuera vale 3 más que la de dentro. También te harán falta los consejos de notas del Sudoku normal.',
    ],
  },
};
