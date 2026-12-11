import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  goal: {
    en: 'Shade squares in pairs (dominoes) so that every region ends up with exactly two shaded squares.',
    es: 'Sombrea casillas por parejas (dominós) para que cada región acabe con exactamente dos casillas sombreadas.',
  },
  rules: {
    en: [
      'Every colored region contains exactly two shaded squares.',
      'Every shaded square touches exactly one other shaded square side by side: together they form a domino.',
      'Dominoes never touch each other side by side (diagonally is fine).',
      'A domino may lie across the border between two regions. It then counts as one shaded square for each of them.',
    ],
    es: [
      'Cada región de color contiene exactamente dos casillas sombreadas.',
      'Cada casilla sombreada toca por un lado exactamente a otra casilla sombreada: juntas forman un dominó.',
      'Los dominós nunca se tocan por los lados (en diagonal sí).',
      'Un dominó puede quedar sobre la frontera entre dos regiones. Entonces cuenta como una casilla sombreada para cada una.',
    ],
  },
  controls: {
    en: [
      'Tap to cycle: shaded → dot → empty. A dot is your own mark for a square you know is not shaded.',
      'Drag to apply the same mark to several squares.',
      'Shaded squares that break a rule turn red.',
    ],
    es: [
      'Toca para alternar: sombreada → punto → vacía. El punto es tu propia marca para una casilla que sabes que no se sombrea.',
      'Arrastra para aplicar la misma marca a varias casillas.',
      'Las casillas sombreadas que incumplen una regla se ponen rojas.',
    ],
  },
  examples: [
    ex(
      { grid: ['# # . .', '. . . #', '# # . #'], regions: ['a b b c', 'a b b c', 'a b c c'], mark: 'ok' },
      'A solved grid with three regions. Each region has two shaded squares, and the shaded squares pair up into three dominoes that don’t touch. The two dominoes on the left each lie across a region border.',
      'Una cuadrícula resuelta con tres regiones. Cada región tiene dos casillas sombreadas, y estas se emparejan en tres dominós que no se tocan. Los dos dominós de la izquierda quedan cada uno sobre una frontera entre regiones.',
    ),
    ex(
      { grid: ['#! #! #!', '. . .'], regions: ['a a b', 'a b b'], mark: 'bad' },
      'Not allowed: three shaded squares in a line. The middle one touches two others, so this is not a domino.',
      'No permitido: tres casillas sombreadas en línea. La del medio toca a otras dos, así que esto no es un dominó.',
    ),
  ],
  tips: {
    en: [
      'A region with only two squares is entirely shaded.',
      'Once a region has its two shaded squares, dot the rest of it. Dot the squares around every finished domino too.',
      'A square whose neighbours are all dotted can never be shaded: it would have no partner.',
      'If a shaded square without a partner has a single free neighbour, that neighbour is its partner.',
      'Easy puzzles have more two-square regions and need only these tips. Hard ones have few or none: test a square and, if shading it (or dotting it) leaves some region unable to reach two, it must be the other way. Expect to do that again and again.',
    ],
    es: [
      'Una región de solo dos casillas se sombrea entera.',
      'Cuando una región ya tiene sus dos casillas sombreadas, pon puntos en el resto. Pon puntos también alrededor de cada dominó terminado.',
      'Una casilla con todas sus vecinas con punto nunca puede sombrearse: no tendría pareja.',
      'Si una casilla sombreada sin pareja solo tiene una vecina libre, esa vecina es su pareja.',
      'Los fáciles tienen más regiones de dos casillas y solo piden estos consejos. Los difíciles tienen pocas o ninguna: prueba una casilla y, si sombrearla (o ponerle punto) deja alguna región sin poder llegar a dos, es al revés. Tendrás que hacerlo una y otra vez.',
    ],
  },
};
