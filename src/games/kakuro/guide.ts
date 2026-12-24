import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each run adds up to its clue without repeating a digit.', es: 'Cada tramo suma su pista sin repetir dígitos.' },
  goal: {
    en: 'Fill the white squares with digits so every run adds up to its clue, like a crossword made of sums.',
    es: 'Llena las casillas blancas con dígitos para que cada tramo sume su pista, como un crucigrama de sumas.',
  },
  rules: {
    en: [
      'Fill every white square with a digit from 1 to 9.',
      'A run is an unbroken line of white squares, across or down.',
      'A number in the top-right half of a dark square is the sum of the run to its right.',
      'A number in the bottom-left half of a dark square is the sum of the run below it.',
      'Digits can’t repeat within a run.',
    ],
    es: [
      'Llena cada casilla blanca con un dígito del 1 al 9.',
      'Un tramo es una línea continua de casillas blancas, en horizontal o en vertical.',
      'Un número en la mitad superior derecha de una casilla oscura es la suma del tramo que tiene a su derecha.',
      'Un número en la mitad inferior izquierda de una casilla oscura es la suma del tramo que tiene debajo.',
      'Los dígitos no pueden repetirse dentro de un tramo.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small.',
      'Digits repeated in a run turn red. When a run is full, its clue turns grey if it’s right and red if it doesn’t add up.',
      'Tap a clue to see its run and the combinations that fit it.',
      'Under the board, the app lists the combinations for each of the two runs of the selected square. “→ 10 in 2: 1+9, 2+8…” means the run across adds up to 10 in two squares, and which digits can do it, in any order. Those that clash with digits you already placed go last, crossed out. You can hide the list in New → Settings.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.',
      'Los dígitos repetidos en un tramo salen en rojo. Cuando un tramo está lleno, su pista se pone gris si está bien y roja si no suma.',
      'Toca una pista para ver su tramo y las combinaciones que le valen.',
      'Bajo el tablero salen las combinaciones de cada uno de los dos tramos de la casilla seleccionada. «→ 10 en 2: 1+9, 2+8…» quiere decir que el tramo horizontal suma 10 en dos casillas, y con qué dígitos puede hacerlo, en cualquier orden. Los que chocan con dígitos ya colocados van al final, tachados. Puedes ocultar la lista en Nuevo → Ajustes.',
    ],
  },
  examples: [
    ex(
      { grid: ['\\ 3\\ 4\\', '\\4 1 3', '\\3 2 1'], mark: 'ok' },
      'A solved corner. Across: 1 + 3 = 4 and 2 + 1 = 3. Down: 1 + 2 = 3 and 3 + 1 = 4.',
      'Una esquina resuelta. En horizontal: 1 + 3 = 4 y 2 + 1 = 3. En vertical: 1 + 2 = 3 y 3 + 1 = 4.',
    ),
    ex(
      ['\\ 3\\ 4\\', '\\4 *1 .', '\\3 . .'],
      'How to start it: two squares that add up to 3 are 1 and 2, and two that add up to 4 are 1 and 3 (2 + 2 would repeat). The highlighted square is in a “3” run and a “4” run, so it must be 1.',
      'Cómo empezarla: dos casillas que suman 3 son 1 y 2, y dos que suman 4 son 1 y 3 (2 + 2 repetiría). La casilla resaltada está en un tramo «3» y en un tramo «4», así que debe ser 1.',
    ),
  ],
  tips: {
    en: [
      'Learn the sums with a single combination. Two squares: 3, 4, 16 and 17. Three squares: 6, 7, 23 and 24.',
      'A square belongs to two runs: only digits allowed by both are possible.',
      'Long runs with very low or very high sums also have few combinations: four squares that add up to 10 are always 1, 2, 3 and 4.',
      'Easy puzzles need only the first two tips, counting the digits already placed in each run.',
      'In Medium and Hard ones, note the candidates of every square. If a combination needs a digit that no longer fits in any square of the run, drop it and erase the candidates that only it allowed.',
    ],
    es: [
      'Aprende las sumas con una sola combinación. Dos casillas: 3, 4, 16 y 17. Tres casillas: 6, 7, 23 y 24.',
      'Una casilla pertenece a dos tramos: solo valen los dígitos permitidos por ambos.',
      'Los tramos largos con sumas muy bajas o muy altas también tienen pocas combinaciones: cuatro casillas que suman 10 son siempre 1, 2, 3 y 4.',
      'En los puzzles fáciles basta con los dos primeros consejos, si cuentas los dígitos ya colocados en cada tramo.',
      'En los medios y difíciles, anota los candidatos de cada casilla. Si una combinación necesita un dígito que ya no cabe en ninguna casilla del tramo, descártala y borra los candidatos que solo valían para ella.',
    ],
  },
};
