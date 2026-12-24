import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each clue counts the buildings seen from there.', es: 'Cada pista cuenta los edificios que se ven desde ahí.' },
  goal: {
    en: 'Place a building of height 1 to N in every square so that each clue counts the buildings visible from its edge.',
    es: 'Coloca un edificio de altura 1 a N en cada casilla para que cada pista cuente los edificios visibles desde su borde.',
  },
  rules: {
    en: [
      'Each row and each column holds the heights 1 to N exactly once.',
      'A number outside the grid tells how many buildings you can see when you look along that row or column from that side.',
      'A taller building hides every shorter one behind it.',
      'An edge with no number tells you nothing about that view.',
    ],
    es: [
      'Cada fila y cada columna contiene las alturas de 1 a N exactamente una vez.',
      'Un número fuera de la cuadrícula indica cuántos edificios se ven al mirar a lo largo de esa fila o columna desde ese lado.',
      'Un edificio más alto oculta a todos los más bajos que tiene detrás.',
      'Un borde sin número no dice nada sobre esa vista.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes to pencil in possible heights.',
      'Once a row or column is completely filled, its clues turn grey if they are right and red if they are wrong.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas para anotar alturas posibles.',
      'Cuando una fila o columna está completa, sus pistas se ponen grises si son correctas y rojas si no lo son.',
    ],
  },
  examples: [
    ex(
      ['^4 1 2 3 4 ^1'],
      'From the left every building is taller than the one before, so all 4 are visible. From the right the 4 comes first and hides the other three, so only 1 is visible.',
      'Desde la izquierda cada edificio es más alto que el anterior, así que se ven los 4. Desde la derecha el 4 va primero y oculta a los otros tres, así que solo se ve 1.',
    ),
    ex(
      ['^2 3 1 4 2 ^2'],
      'From the left you see the 3 and the 4; the 1 hides behind the 3 and the 2 behind the 4. From the right you see the 2 and the 4.',
      'Desde la izquierda ves el 3 y el 4; el 1 se esconde tras el 3 y el 2 tras el 4. Desde la derecha ves el 2 y el 4.',
    ),
  ],
  tips: {
    en: [
      'A clue of 1 means the tallest building (N) is right next to the clue.',
      'A clue of N means the heights rise 1, 2, … N from that side.',
      'The tallest building is always visible, and it hides everything behind it. With a clue of 3, it can’t be in the first two squares.',
      'With a clue of 2, the first building can’t be the tallest, otherwise you would see only one.',
      'Easy puzzles keep most of their clues, and on 4×4 and 5×5 reading them one by one is enough. Medium and Hard ones give fewer: come back to a clue every time its row or column changes and ask which arrangements still fit.',
    ],
    es: [
      'Una pista de 1 significa que el edificio más alto (N) está justo junto a la pista.',
      'Una pista de N significa que las alturas suben 1, 2, … N desde ese lado.',
      'El edificio más alto siempre se ve, y oculta todo lo que tiene detrás. Con una pista de 3, no puede estar en las dos primeras casillas.',
      'Con una pista de 2, el primer edificio no puede ser el más alto; si lo fuera solo verías uno.',
      'Los puzzles fáciles conservan casi todas sus pistas, y en 4×4 y 5×5 basta con leerlas una a una. Los medios y difíciles dan menos: vuelve a cada pista cada vez que cambie su fila o columna y pregúntate qué disposiciones siguen siendo posibles.',
    ],
  },
};
