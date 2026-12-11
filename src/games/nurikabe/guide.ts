import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  goal: {
    en: 'Decide which squares are sea and which are island. Each number is the size of its island.',
    es: 'Decide qué casillas son mar y cuáles isla. Cada número es el tamaño de su isla.',
  },
  rules: {
    en: [
      'Each number belongs to an island of exactly that many squares, counting the numbered square itself.',
      'Every island has exactly one number.',
      'Islands can’t touch each other side by side (diagonally is fine).',
      'All the other squares are sea, and the sea forms a single connected area.',
      'The sea never fills a 2×2 block.',
    ],
    es: [
      'Cada número pertenece a una isla de exactamente esa cantidad de casillas, contando la del propio número.',
      'Cada isla tiene exactamente un número.',
      'Las islas no pueden tocarse por los lados (en diagonal sí).',
      'Todas las demás casillas son mar, y el mar forma una única zona conectada.',
      'El mar nunca llena un bloque de 2×2.',
    ],
  },
  controls: {
    en: ['Tap to cycle: empty → sea → dot (island) → empty.', 'Drag to apply the same mark to several squares.', 'A 2×2 block of sea turns red.'],
    es: ['Toca para alternar: vacía → mar → punto (isla) → vacía.', 'Arrastra para aplicar la misma marca a varias casillas.', 'Un bloque de 2×2 de mar se pone rojo.'],
  },
  examples: [
    ex(
      { grid: ['2 :dot #', '# # #', '1 # 1'], mark: 'ok' },
      'A solved 3×3. The 2 and the dotted square next to it make an island of two; each 1 is an island on its own. The dark sea is in one piece and has no 2×2 block.',
      'Un 3×3 resuelto. El 2 y la casilla con punto de al lado forman una isla de dos; cada 1 es una isla por sí solo. El mar oscuro está en una sola pieza y no tiene ningún bloque de 2×2.',
    ),
    ex(
      { grid: ['2 :dot #! #!', '# # #! #!'], mark: 'bad' },
      'Not allowed: four sea squares form a 2×2 block. One of them has to be island.',
      'No permitido: cuatro casillas de mar forman un bloque de 2×2. Una de ellas tiene que ser isla.',
    ),
  ],
  tips: {
    en: [
      'The squares around a 1 are sea. A square that touches two different numbers is sea too.',
      'When an island is complete, surround it with sea.',
      'If a 2×2 area has three sea squares, the fourth must be island.',
      'Every sea square needs a way out to the rest of the sea: a sea square with a single open neighbour continues through it.',
      'Easy puzzles need only these tips. In Hard ones they get stuck again and again: look for a square an island can’t reach its size without, or one the sea needs to stay in one piece.',
    ],
    es: [
      'Las casillas alrededor de un 1 son mar. Una casilla que toca dos números distintos también es mar.',
      'Cuando una isla esté completa, rodéala de mar.',
      'Si un área de 2×2 tiene tres casillas de mar, la cuarta debe ser isla.',
      'Cada casilla de mar necesita una salida hacia el resto del mar: una casilla de mar con una sola vecina abierta continúa por ella.',
      'Los puzzles fáciles solo necesitan estos consejos. En los difíciles se atascan una y otra vez: busca una casilla sin la cual una isla no alcanza su tamaño, o una que el mar necesita para seguir en una sola pieza.',
    ],
  },
};
