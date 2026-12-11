import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  goal: {
    en: 'Shade squares so that every number can see exactly that many unshaded squares.',
    es: 'Sombrea casillas para que cada número vea exactamente esa cantidad de casillas sin sombrear.',
  },
  rules: {
    en: [
      'A number looks up, down, left and right, as far as the next shaded square or the edge. It counts every square it sees, plus its own.',
      'Numbered squares are never shaded.',
      'Shaded squares can’t touch each other side by side (diagonally is fine).',
      'All unshaded squares must stay connected as one area.',
    ],
    es: [
      'Un número mira hacia arriba, abajo, izquierda y derecha, hasta la siguiente casilla sombreada o el borde. Cuenta todas las casillas que ve, más la suya.',
      'Las casillas con número nunca se sombrean.',
      'Las casillas sombreadas no pueden tocarse por los lados (en diagonal sí).',
      'Todas las casillas sin sombrear deben seguir conectadas como una única zona.',
    ],
  },
  controls: {
    en: [
      'Tap to cycle: shaded → dot → empty. A dot is your own mark for a square you know is not shaded.',
      'Drag to apply the same mark to several squares.',
      'A number turns grey when its view is settled and correct, and red when it can no longer be right. Shaded squares that touch turn red.',
    ],
    es: [
      'Toca para alternar: sombreada → punto → vacía. El punto es tu propia marca para una casilla que sabes que no se sombrea.',
      'Arrastra para aplicar la misma marca a varias casillas.',
      'Un número se pone gris cuando su vista está decidida y es correcta, y rojo cuando ya no puede cumplirse. Las casillas sombreadas que se tocan se ponen rojas.',
    ],
  },
  examples: [
    ex(
      ['*3 * #', '* . .', '# . .'],
      'The 3 sees the highlighted squares: itself, one square to the right and one below. A shaded square blocks its view in each direction.',
      'El 3 ve las casillas resaltadas: la suya, una a la derecha y una debajo. Una casilla sombreada le corta la vista en cada dirección.',
    ),
    ex(
      ['*5 * *', '* . .', '* . .'],
      'In a 3×3 grid, a 5 in the corner has to see its whole row and its whole column (1 + 2 + 2), so none of the highlighted squares can be shaded.',
      'En una cuadrícula de 3×3, un 5 en la esquina tiene que ver toda su fila y toda su columna (1 + 2 + 2), así que ninguna de las casillas resaltadas puede sombrearse.',
    ),
  ],
  tips: {
    en: [
      'A number that already sees its full count is closed off: shade the next square in every direction.',
      'A number equal to everything it could possibly see (its whole row plus its whole column) has no shaded square in its row or column.',
      'If a number can’t reach its count without looking in a certain direction, the first squares that way are unshaded.',
      'The neighbours of a shaded square are unshaded: dot them.',
      'Easy puzzles give way to the tips above and have numbers to spare. Hard ones keep getting stuck: imagine a square shaded (or unshaded) and, if some number can no longer reach its count or the unshaded area splits, it has to be the other way.',
    ],
    es: [
      'Un número que ya ve su cantidad completa queda cerrado: sombrea la siguiente casilla en cada dirección.',
      'Un número igual a todo lo que podría ver (toda su fila más toda su columna) no tiene ninguna casilla sombreada en su fila ni en su columna.',
      'Si un número no puede llegar a su cantidad sin mirar en cierta dirección, las primeras casillas en esa dirección quedan sin sombrear.',
      'Las vecinas de una casilla sombreada no se sombrean: márcalas con punto.',
      'Los puzzles fáciles se resuelven con los consejos anteriores y traen números de sobra. Los difíciles se atascan una y otra vez: imagina una casilla sombreada (o sin sombrear) y, si algún número ya no puede llegar a su cantidad o la zona sin sombrear se parte, tiene que ser al revés.',
    ],
  },
};
