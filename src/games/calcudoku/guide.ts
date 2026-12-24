import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'No repeats in a row or column. Each cage gives its target.', es: 'Sin repetir en filas ni columnas. Cada jaula da su objetivo.' },
  goal: {
    en: 'Fill an N×N grid with the digits 1 to N so that no digit repeats in a row or column and every cage hits its target.',
    es: 'Llena una cuadrícula N×N con los dígitos del 1 al N sin repetir ninguno en una fila o columna y de modo que cada jaula dé su objetivo.',
  },
  rules: {
    en: [
      'Each row and each column contains every digit from 1 to N exactly once.',
      'A cage is a group of squares inside thick lines. Its label gives a target and an operation: combining the cage’s digits with that operation must give the target.',
      '+ and × cages can be any size: add or multiply all their digits.',
      '− and ÷ cages always have two squares: subtract the smaller from the larger, or divide the larger by the smaller.',
      'A digit may repeat inside a cage, as long as the two squares are in different rows and columns.',
      'A single-square cage shows just its digit, already filled in.',
    ],
    es: [
      'Cada fila y cada columna contiene todos los dígitos del 1 al N exactamente una vez.',
      'Una jaula es un grupo de casillas dentro de líneas gruesas. Su etiqueta da un objetivo y una operación: al combinar los dígitos de la jaula con esa operación debe salir el objetivo.',
      'Las jaulas + y × pueden tener cualquier tamaño: suma o multiplica todos sus dígitos.',
      'Las jaulas − y ÷ siempre tienen dos casillas: resta el menor al mayor, o divide el mayor entre el menor.',
      'Un dígito puede repetirse dentro de una jaula si las dos casillas están en filas y columnas distintas.',
      'Una jaula de una sola casilla muestra solo su dígito, ya colocado.',
    ],
  },
  controls: {
    en: ['Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.', 'Turn on Notes to pencil in candidates.', 'A digit repeated in a row or column turns red, and so does the label of a full cage that misses its target.'],
    es: ['Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.', 'Activa Notas para anotar candidatos.', 'Un dígito repetido en una fila o columna se pone rojo, igual que la etiqueta de una jaula llena que no da su objetivo.'],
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
      'Easy puzzles fall to these tips alone. Medium ones also make you find the only square of a row or column where a digit fits. Hard ones give no digits and have bigger cages: when a cage must hold a digit in one particular row or column, remove it from the rest of that line, again and again.',
    ],
    es: [
      'Empieza por las jaulas con una sola combinación: en un 4×4, «7+» en dos casillas es 3 + 4 y «12×» en dos casillas es 3 × 4.',
      'En una jaula recta (toda en una fila o columna) los dígitos no pueden repetirse; en una jaula doblada sí.',
      'Anota los candidatos de cada jaula y deja que las filas y columnas los eliminen, como en un Sudoku.',
      'Los puzzles fáciles salen solo con estos consejos. Los medios te hacen buscar además la única casilla de una fila o columna donde cabe un dígito. Los difíciles no dan dígitos y tienen jaulas más grandes: cuando una jaula debe llevar un dígito en una fila o columna concreta, quítalo del resto de esa línea, una y otra vez.',
    ],
  },
};
