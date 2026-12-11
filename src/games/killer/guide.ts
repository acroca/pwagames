import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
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
      'Turn on Notes to pencil in candidates. Entering a digit removes it from the notes in its row, column, box and cage.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas para anotar candidatos. Al poner un dígito se quita de las notas de su fila, columna, caja y jaula.',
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
      'Every row, column and 3×3 box adds up to 45. In this box the three cages total 12 + 18 + 9 = 39, so the last square is 45 − 39 = 6.',
      'Cada fila, columna y caja de 3×3 suma 45. En esta caja las tres jaulas suman 12 + 18 + 9 = 39, así que la última casilla es 45 − 39 = 6.',
    ),
  ],
  tips: {
    en: [
      'Start with small cages whose sum is very low or very high: they have few combinations.',
      'Memorise the extremes. Two squares: 3 is 1+2, 4 is 1+3, 16 is 7+9, 17 is 8+9. Three squares: 6 is 1+2+3, 7 is 1+2+4, 23 is 6+8+9, 24 is 7+8+9.',
      'Use the 45 trick from the second example wherever cages almost fill a row, column or box.',
    ],
    es: [
      'Empieza por jaulas pequeñas con una suma muy baja o muy alta: tienen pocas combinaciones.',
      'Memoriza los extremos. Dos casillas: 3 es 1+2, 4 es 1+3, 16 es 7+9, 17 es 8+9. Tres casillas: 6 es 1+2+3, 7 es 1+2+4, 23 es 6+8+9, 24 es 7+8+9.',
      'Usa el truco del 45 del segundo ejemplo donde las jaulas casi llenen una fila, columna o caja.',
    ],
  },
};
