/** Mapas del todos contra todos. Se dibuja un cuarto y los otros tres son su reflejo, para que nadie salga con ventaja. */
export const CELDA = 2;
export const LADO = 29;
/** Del centro al borde. */
export const MITAD = (LADO * CELDA) / 2;

export type Suelo = 'libre' | 'muro' | 'mata' | 'agua';
export interface MapaArena {
  id: string;
  nombre: string;
  cuarto: string[];
  suelo: [string, string];
  muro: number;
  tapa: number;
  mata: number;
  agua: number;
  cielo: number;
  luz: number;
  /** Lo que rodea el campo. */
  borde: 'cactus' | 'pino' | 'piruleta';
}

// . libre   # muro   m arbusto   ~ agua   o caja   s salida
export const ARENAS: MapaArena[] = [
  {
    id: 'canon', nombre: 'Cañón Polvoriento', suelo: ['#e9b872', '#e2ad64'], muro: 0xb5653a, tapa: 0xe08a4f, mata: 0x5fae4a, agua: 0x3fb8d8, cielo: 0xf3c98b, luz: 0xfff0d0, borde: 'cactus',
    cuarto: [
      '......mm.......',
      '.s....mm...##..',
      '...##......##..',
      '...#....o......',
      '........##..mmm',
      '.mm.....#...mmm',
      'mmm..~~........',
      'mm...~~..##..o.',
      '..........#....',
      '..##..mm....~~.',
      '..#...mm...m~~.',
      '...........m...',
      '.##.so.##......',
      '.##....#....##.',
      'mm..........#.o',
    ],
  },
  {
    id: 'bosque', nombre: 'Bosque Enredado', suelo: ['#8fce62', '#85c458'], muro: 0x7b6a8f, tapa: 0xa595bd, mata: 0x2f8f4e, agua: 0x3f8fe0, cielo: 0xa9e0c0, luz: 0xfffbe0, borde: 'pino',
    cuarto: [
      'mmm.......mmmmm',
      'm.....##...mmmm',
      '..s...#......#.',
      '......#..mm..#.',
      '.##......mm....',
      '.#...o.......~~',
      '....mmm..##..~~',
      '....mmm...#....',
      '~~..........mm.',
      '~~...##..o..mm.',
      '......#........',
      'mm..........##.',
      'mmm...s~~...#..',
      'mm.....~~mm....',
      'm..##....mm...o',
    ],
  },
  {
    id: 'golosinas', nombre: 'Plaza Golosina', suelo: ['#ffc4dc', '#ffb6d3'], muro: 0x3b78d8, tapa: 0x7db4ff, mata: 0x3cc9a7, agua: 0x7a4a2a, cielo: 0xffdcec, luz: 0xfff4fa, borde: 'piruleta',
    cuarto: [
      '..........~~...',
      '..s..mm...~~.m.',
      '.....mm......m.',
      '..##.....##....',
      '..#...o...#..##',
      '.............#.',
      'mm..##..mmm....',
      'mm..#...mmm...o',
      '..........~~...',
      '.~~.......~~...',
      '.~~..mm........',
      '.....mm..#...mm',
      '..#.....##...mm',
      's.##...o.......',
      '......#....#...',
    ],
  },
];

export interface Terreno { celdas: Suelo[]; cajas: number[]; salidas: { x: number; z: number }[][] }

export const centro = (i: number) => (i + 0.5) * CELDA - MITAD;
export const indice = (x: number) => Math.floor((x + MITAD) / CELDA);
export const celdaDe = (x: number, z: number) => indice(z) * LADO + indice(x);

export function levantar(m: MapaArena): Terreno {
  const M = (LADO - 1) / 2;
  const celdas: Suelo[] = [];
  const cajas: number[] = [];
  // Las cuatro esquinas; cada una con sus dos salidas
  const salidas: Terreno['salidas'] = [[], [], [], []];
  for (let f = 0; f < LADO; f++) for (let c = 0; c < LADO; c++) {
    const letra = m.cuarto[M - Math.abs(f - M)][M - Math.abs(c - M)];
    celdas.push(letra === '#' ? 'muro' : letra === 'm' ? 'mata' : letra === '~' ? 'agua' : 'libre');
    if (letra === 'o') cajas.push(f * LADO + c);
    if (letra === 's') salidas[(f > M ? 2 : 0) + (c > M ? 1 : 0)].push({ x: centro(c), z: centro(f) });
  }
  return { celdas, cajas, salidas };
}
