import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'No repeats in a line. Each outlined cage makes the result in its corner.', es: 'Sin repetir por línea. Cada recinto (jaula) da el resultado de su esquina.' },
  goal: {
    en: 'Fill the grid so that no digit repeats in a row or column and every cage hits its target. A 4×4 uses 1 to 4, a 5×5 uses 1 to 5 and a 6×6 uses 1 to 6.',
    es: 'Llena la cuadrícula sin repetir ningún dígito en una fila o columna y de modo que cada jaula dé su objetivo. En un 4×4 usas del 1 al 4; en un 5×5, del 1 al 5; en un 6×6, del 1 al 6.',
  },
  rules: {
    en: [
      'Each row and each column contains every digit exactly once.',
      'A cage is a group of squares inside thick lines. Its label gives a target and an operation: combining the cage’s digits with that operation must give the target.',
      '+ and × cages can be any size: add or multiply all their digits.',
      '− and ÷ cages always have two squares: subtract the smaller from the larger, or divide the larger by the smaller.',
      'A digit may repeat inside a cage, as long as the two squares are in different rows and columns.',
      'A single-square cage shows just its digit, already filled in.',
    ],
    es: [
      'Cada fila y cada columna contiene todos los dígitos exactamente una vez.',
      'Una jaula es un grupo de casillas dentro de líneas gruesas. Su etiqueta da un objetivo y una operación: al combinar los dígitos de la jaula con esa operación debe salir el objetivo.',
      'Las jaulas + y × pueden tener cualquier tamaño: suma o multiplica todos sus dígitos.',
      'Las jaulas − y ÷ siempre tienen dos casillas: resta el menor al mayor, o divide el mayor entre el menor.',
      'Un dígito puede repetirse dentro de una jaula si las dos casillas están en filas y columnas distintas.',
      'Una jaula de una sola casilla muestra solo su dígito, ya colocado.',
    ],
  },
  controls: {
    en: ['Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.', 'Turn on Notes (✎) to jot down a square’s possible digits in small.', 'A digit repeated in a row or column turns red, and so does the label of a full cage that misses its target.'],
    es: ['Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.', 'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.', 'Un dígito repetido en una fila o columna se pone rojo, igual que la etiqueta de una jaula llena que no da su objetivo.'],
  },
  examples: [
    ex(
      { grid: ['1 2 3', '2 3 1', '3 1 2'], regions: ['a a b', 'a c b', 'd d d'], regionStyle: 'outline', labels: { a: '5+', b: '2−', c: '3', d: '6×' }, mark: 'ok' },
      'A solved 3×3. “5+” is 1 + 2 + 2: the 2 repeats, which is fine because the two 2s share no row or column. “2−” is 3 − 1, “6×” is 3 × 1 × 2, and the lone 3 was given.',
      'Un 3×3 resuelto. «5+» es 1 + 2 + 2: el 2 se repite, y está bien porque los dos 2 no comparten fila ni columna. «2−» es 3 − 1, «6×» es 3 × 1 × 2, y el 3 suelto venía dado.',
    ),
  ],
  tips: {
    en: [
      'Start with cages that have a single combination: in a 4×4, “7+” on two squares is 3 + 4 and “12×” on two squares is 3 × 4.',
      'In a straight cage (all in one row or column) digits can’t repeat; in a bent cage they can.',
      'Note the candidates of each cage, then let rows and columns remove them, as in a Sudoku.',
      'Easy puzzles fall to these tips alone. In Medium ones, also look for the only square of a row or column where a digit fits.',
      'In Hard ones, and many 6×6 Medium ones: when a cage must hold a digit in one particular row or column, remove it from the rest of that line. And if two squares of a line can only hold the same two digits, remove those from the others.',
    ],
    es: [
      'Empieza por las jaulas con una sola combinación: en un 4×4, «7+» en dos casillas es 3 + 4 y «12×» en dos casillas es 3 × 4.',
      'En una jaula recta (toda en una fila o columna) los dígitos no pueden repetirse; en una jaula doblada sí.',
      'Anota los candidatos de cada jaula y deja que las filas y columnas los eliminen, como en un Sudoku.',
      'Los puzzles fáciles salen solo con estos consejos. En los medios busca además la única casilla de una fila o columna donde cabe un dígito.',
      'En los difíciles y en muchos medios de 6×6: si una jaula tiene que llevar un dígito en una fila o columna concreta, quítalo del resto de esa línea. Y si dos casillas de una línea solo admiten los mismos dos dígitos, quítalos de las demás.',
    ],
  },
};
