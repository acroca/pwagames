import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  goal: {
    en: 'Fill the grid with 0s and 1s following three simple rules.',
    es: 'Llena la cuadrícula con 0 y 1 siguiendo tres reglas sencillas.',
  },
  rules: {
    en: [
      'Never three equal digits in a row, across or down. Two side by side is fine.',
      'Every row and every column has as many 0s as 1s.',
      'No two rows are identical, and no two columns are identical.',
      'Tiles drawn as squares on a grey background are given and can’t be changed.',
    ],
    es: [
      'Nunca tres dígitos iguales seguidos, ni en horizontal ni en vertical. Dos juntos sí se puede.',
      'Cada fila y cada columna tiene tantos 0 como 1.',
      'No hay dos filas idénticas ni dos columnas idénticas.',
      'Las fichas cuadradas sobre fondo gris vienen dadas y no se pueden cambiar.',
    ],
  },
  controls: {
    en: ['Tap a cell to cycle: empty → 0 → 1 → empty.', 'Drag across cells to copy the first cell’s new value along your path.'],
    es: ['Toca una casilla para alternar: vacía → 0 → 1 → vacía.', 'Arrastra por las casillas para copiar el nuevo valor de la primera a lo largo del recorrido.'],
  },
  examples: [
    ex(['0 0 *1 . . .'], 'Two 0s side by side: the next cell can’t be another 0, so it must be 1.', 'Dos 0 juntos: la siguiente casilla no puede ser otro 0, así que debe ser 1.'),
    ex(['1 *0 1 . . .'], 'A gap between two equal digits must hold the other digit, otherwise there would be three in a row.', 'Un hueco entre dos dígitos iguales debe llevar el otro dígito; si no, habría tres seguidos.'),
    ex(['1 0 1 1 *0 *0'], 'A row of 6 holds three 1s and three 0s. Once the three 1s are placed, every remaining cell is a 0 (and vice versa).', 'Una fila de 6 tiene tres 1 y tres 0. Cuando ya están los tres 1, todas las casillas restantes son 0 (y viceversa).'),
    ex(
      ['0 1 1 0 0 1', '0 1 1 0 *1 *0'],
      'The bottom row still needs one 0 and one 1. Ending in “0 1” would copy the row above, so it has to end in “1 0”.',
      'A la fila de abajo le faltan un 0 y un 1. Si terminara en «0 1» copiaría la fila de arriba, así que debe terminar en «1 0».',
    ),
  ],
  tips: {
    en: ['Scan for pairs and for “x _ x” gaps first.', 'Count the 0s and 1s in each line: once half the line is one digit, all the other cells take the other digit.', 'Keep the “no identical lines” rule for the end, on lines that are nearly complete.', 'Easy puzzles need only the first two tips. Hard ones start with fewer digits and those tips keep running dry: then look for a line where only one way of placing the missing digits avoids three in a row, or use the last tip.'],
    es: ['Busca primero parejas y huecos del tipo «x _ x».', 'Cuenta los 0 y 1 de cada línea: cuando media línea ya es de un dígito, las demás casillas llevan el otro.', 'Deja la regla de «sin líneas idénticas» para el final, con líneas casi completas.', 'Los puzzles fáciles solo necesitan los dos primeros consejos. Los difíciles empiezan con menos dígitos y esos consejos se agotan una y otra vez: busca entonces una línea donde solo una forma de colocar los dígitos que faltan evita tres seguidos, o usa el último consejo.'],
  },
};
