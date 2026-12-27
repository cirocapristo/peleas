/** Campos del 5 al 20. El decorado va con las piezas del taller (ver taller.ts), en metros y con el suelo en y = 0. */
import type { Mapa } from './mapas';

const rep = (n: number, f: (i: number) => string | string[]) => Array.from({ length: n }, (_, i) => f(i)).flat();
/** Número con pocos decimales para las piezas. */
const r = (n: number) => String(Math.round(n * 100) / 100);
const pino = (x: number, z: number, s: number, verde = '#2f7a5a', nieve = '#fff') => [
  `t #6b4a34 ${x} ${r(0.4 * s)} ${z} ${r(0.18 * s)} ${r(0.22 * s)} ${r(0.9 * s)}`,
  ...[0, 1, 2].flatMap((i) => [`k ${verde} ${x} ${r((1.4 + i * 0.85) * s)} ${z} ${r((1.25 - i * 0.3) * s)} ${r(1.5 * s)}`, `k ${nieve} ${x} ${r((1.82 + i * 0.85) * s)} ${z} ${r((0.62 - i * 0.12) * s)} ${r(0.75 * s)} -`]),
];
const nube = (x: number, y: number, z: number, s: number, c = '#fff', extra = '') => [[0, 0, 1], [-0.95, -0.15, 0.7], [0.95, -0.12, 0.75], [0.35, 0.4, 0.7], [-0.45, 0.35, 0.6]]
  .map(([a, b, k]) => `b ${c} ${r(x + a * s)} ${r(y + b * s)} ${z} ${r(k * s)} ${r(k * s * 0.72)} ${r(k * s * 0.7)} - ${extra}`.trim());
const pez = (x: number, y: number, z: number, s: number, c: string, d: string) => [
  `b ${c} ${x} ${y} ${z} ${r(0.7 * s)} ${r(0.45 * s)} ${r(0.25 * s)} ~u`, `p ${d} ${r(x + 0.85 * s)} ${y} ${z} ${r(0.42 * s)} ${r(0.55 * s)} r90 ~u`,
  `k ${d} ${x} ${r(y + 0.5 * s)} ${z} ${r(0.2 * s)} ${r(0.4 * s)} ~u`, `b #fff ${r(x - 0.38 * s)} ${r(y + 0.1 * s)} ${r(z + 0.22 * s)} ${r(0.13 * s)} - ~u`, `b #111 ${r(x - 0.41 * s)} ${r(y + 0.1 * s)} ${r(z + 0.33 * s)} ${r(0.06 * s)} - ~u`,
];

export const CAMPOS: Mapa[] = [
  {
    id: 'feria', nombre: 'Feria', limite: 17, soporte: 'columna', patron: 'cuadros',
    plataformas: [{ x: -9.5, y: 3, ancho: 5 }, { x: 9.5, y: 3, ancho: 5 }, { x: 0, y: 5.6, ancho: 5.4 }],
    cielo: ['#1b1f5a', '#5a3fa0', '#d870b0', '#ffc08a'], niebla: 0x7a559a, sol: 0xffe6c8, contra: 0xff8ad0,
    suelo: 0xc98a9a, muro: 0xe0485a, tablero: 0xf2b632, canto: 0xffffff,
    motas: { color: 0xffd27a, n: 40, vy: 0.5, vx: 0.2, r: 0.05 }, objetos: [['balon', -12], ['balon', -3], ['caja', 3], ['cubo', 6], ['balon', 13]],
    decorado: [
      // Noria
      'a #fff 1 7 -13 6 .16 ~o', 'a #ff7ab8 1 7 -13 5.2 .1 ~o', ...rep(4, (i) => `x #ffe08a 1 7 -13 12 .14 .14 r${i * 45} ~o`), 'd #e0485a 1 7 -12.8 .9 .5', '2 x #6a4fd0 .2 2.6 -13.6 .4 9.6 .4 r-14',
      ...rep(8, (i) => [`b ${['#ff5f6a', '#ffd23f', '#4fc8ff', '#7fe07a'][i % 4]} 1 6.6 -12.4 .75 .8 .7 q6 ~q`]),
      // Carpas de rayas
      ...[[-12, '#e0485a'], [13, '#2f8fe0']].flatMap(([x, c]) => [`t #fff ${x} 1.4 -9 2.6 2.6 2.8`, ...rep(6, (i) => `x ${c} ${r(Number(x) - 2.2 + i * 0.88)} 1.4 ${r(-9 + 2.55 * Math.cos((i - 2.5) * 0.36))} .44 2.8 .12 -`), `k ${c} ${x} 4 -9 3.1 2.4`, `b #ffd23f ${x} 5.4 -9 .25`]),
      // Puesto de algodón y globos
      'x #ff9acb -5 .8 -4.4 2.2 1.6 1', 'x #fff -5 2.5 -4.4 2.6 .3 1.3', '2 x #e0485a 0 1.6 -4.6 .1 .1 .1', ...rep(3, (i) => [`t #fff ${r(-5.6 + i * 0.6)} 1.8 -4.2 .03 .03 .5 -`, `b ${['#ff9ad8', '#9ae0ff', '#ffe08a'][i]} ${r(-5.6 + i * 0.6)} 2.1 -4.2 .24`]),
      ...rep(5, (i) => [`b ${['#ff5f6a', '#ffd23f', '#4fc8ff', '#7fe07a', '#b06aff'][i]} ${r(5 + i * 0.55)} ${r(3 + (i % 2) * 0.5)} -4.6 .34 .42 .34 ~h`, `t #fff ${r(5 + i * 0.55)} ${r(1.8 + (i % 2) * 0.4)} -4.6 .012 .012 2 -`]),
      ...rep(17, (i) => `b ${['#ffe08a', '#ff8ad0', '#8fe3ff'][i % 3]} ${r(-16 + i * 2)} ${r(7.6 - Math.abs(Math.sin(i * 0.8)) * 0.8)} -5.4 .16 * ~l`),
    ],
  },
  {
    id: 'luna', nombre: 'Luna', limite: 18, soporte: 'flota', patron: 'tierra',
    plataformas: [{ x: -12, y: 3, ancho: 4.4 }, { x: -4, y: 4.4, ancho: 3.6 }, { x: 4, y: 3, ancho: 3.6 }, { x: 12, y: 5.4, ancho: 4.4 }],
    cielo: ['#05060f', '#0e1030', '#241f55', '#4a3f86'], niebla: 0x2a2658, sol: 0xffffff, contra: 0x7fa8ff,
    suelo: 0xb9bccb, muro: 0x8d90a8, tablero: 0x9a9db4, canto: 0xe6e8f4, llano: 0x8a8da6,
    objetos: [['caja', -9], ['balon', -1], ['cubo', 7], ['caja', 14]],
    decorado: [
      ...rep(60, (i) => `b #fff ${r(((i * 37) % 97) - 48)} ${r(3 + ((i * 53) % 31))} -46 ${r(0.09 + (i % 4) * 0.04)} * -`),
      // La Tierra, con cara de sueño
      'b #2f8fe0 -11 13 -34 5', 'b #4fb85a -13 15 -30.4 1.9 1.4 1 -', 'b #4fb85a -8.8 11 -30.6 1.6 1.9 1 -', 'b #fff -10.6 17 -31.4 2 .5 1 -', 'e #234 -12.4 13 -29.4 .8', 'e #234 -9.8 13 -29.4 .8', 's #123 -11 11.6 -29.2 .7 .12',
      // Cohete aparcado
      't #f4f6fb 9 3.2 -8 1.1 1.3 4.4', 'k #ff4f4f 9 6.6 -8 1.1 2.4', 'd #59d8ff 9 4 -6.8 .5 .2', 'a #9aa4b8 9 4 -6.75 .5 .1', 'k #ff4f4f 7.6 1.1 -8 .5 2.2 r-10', 'k #ff4f4f 10.4 1.1 -8 .5 2.2 r10', 't #59607a 9 .6 -8 .6 .9 .8',
      // Cráteres, bandera y marcianito
      ...[[-14, -4, 1], [-2, -4.4, 0.7], [4.5, -4.2, 0.9], [15, -4.4, 0.8]].flatMap(([x, z, s]) => [`a #9a9db4 ${x} .08 ${z} ${s} .2 i90`, `d #6a6d86 ${x} .05 ${z} ${s} .04 i90 -`]),
      't #ddd -7 1.6 -4.4 .05 .05 3.2', 'x #ff7ab8 -6.2 2.7 -4.4 1.6 1 .06 ~m', 'g #ffd23f -6.2 2.7 -4.3 .28 -',
      'b #7fe85a 1.6 .7 -4.6 .5 .6 .4 ~h', 'e #234 1.6 1 -4.25 .24 ~h', 't #7fe85a 1.6 1.5 -4.6 .03 .03 .5 ~h', 'b #ffd23f 1.6 1.8 -4.6 .1 * ~h',
      ...rep(5, (i) => `b #8a8da6 ${r(-26 + i * 13)} -1 -22 ${r(7 - (i % 2) * 2)} ${r(3 + (i % 3))} 3`),
    ],
  },
  {
    id: 'volcan', nombre: 'Volcán', limite: 15, soporte: 'columna', patron: 'tierra',
    plataformas: [{ x: 0, y: 3, ancho: 4 }, { x: -8.5, y: 4.4, ancho: 4.2 }, { x: 8.5, y: 4.4, ancho: 4.2 }],
    cielo: ['#2a0f1e', '#6a1f2a', '#d2502a', '#ffb04a'], niebla: 0x8a3a2a, sol: 0xffc08a, contra: 0xff5a2a,
    suelo: 0x6a5a64, muro: 0x4a3f4a, tablero: 0x5a4a55, canto: 0xff7a2a, llano: 0xff5a1f, brilla: true,
    motas: { color: 0xffb04a, n: 70, vy: 1.4, vx: 0.3, r: 0.06 }, objetos: [['barril', -11], ['cubo', -4], ['cubo', 4], ['barril', 11]],
    decorado: [
      'k #4a3540 2 5.4 -26 15 16', 't #3a2a34 2 12.4 -26 2.6 4 3', 't #ff7a2a 2 13.9 -26 2.5 2.5 .3 * -', ...rep(4, (i) => `c ${i % 2 ? '#ffb03a' : '#ff5a1f'} ${r(-1 + i * 2)} ${r(9.5 - (i % 2) * 2)} ${r(-19.6 + (i % 2) * 1.6)} .5 ${r(4 + (i % 3) * 2)} i-42 r${(i - 1.5) * 7} * -`),
      ...nube(1, 17, -26, 3, '#5a4650', '~h'), ...nube(5, 20, -26, 4, '#6a5560', '~h'),
      ...[[-16, 5], [-10, 3.4], [13, 4.4], [18, 6]].flatMap(([x, h]) => [`k #3f3038 ${x} ${h / 2 - 1} -11 2 ${h}`, `k #ff7a2a ${x} ${h - 1.4} -10.6 .4 1 * -`]),
      // Charcos y burbujas de lava
      ...[[-12.5, 1.1], [-5, 0.8], [5, 0.9], [12, 1.2]].flatMap(([x, s]) => [`d #ff5a1f ${x} .03 -3.9 ${s} .04 i90 * -`, `b #ffb03a ${x} .1 -3.9 ${r(s * 0.3)} * ~l`]),
      ...[[-14, 0.8], [-8, 0.6], [1.5, 0.9], [9, 0.7]].flatMap(([x, s]) => [`g #5a4a55 ${x} ${r(s * 0.6)} -4.7 ${s}`, `b #ff7a2a ${x} ${r(s * 0.5)} -4.2 ${r(s * 0.2)} * -`]),
    ],
  },
  {
    id: 'nevera', frente: 0x8fbcd6, nombre: 'Nevera gigante', limite: 14, soporte: 'nada', patron: 'liso',
    plataformas: [{ x: -8, y: 3, ancho: 7 }, { x: 8, y: 3, ancho: 7 }, { x: 0, y: 5.9, ancho: 8 }],
    cielo: ['#e8f6ff', '#cfe8f7', '#b5dcf0', '#d8f0fa'], niebla: 0xc8e6f4, sol: 0xffffff, contra: 0xaee0ff,
    suelo: 0xd4e6f0, muro: 0xffffff, tablero: 0xa8dcf0, canto: 0xffffff,
    motas: { color: 0xffffff, n: 40, vy: -0.4, vx: 0.15, r: 0.05 }, objetos: [['balon', -10], ['balon', 0], ['cubo', 5], ['balon', 11]],
    decorado: [
      'x #eef8fd 0 7 -10 44 26 .6 -', ...rep(4, (i) => `x #bcdcec 0 ${r(1.5 + i * 4.4)} -9.3 44 .16 1 -`), 'b #fff8d0 0 13.4 -9 2.4 .7 .8 *',
      // Leche, huevos, queso, bote de mermelada, pepinillo que mira
      'x #fff -11 2.4 -6.6 2.8 4.8 2.4', 'p #4f8fe0 -11 5.6 -6.6 2 1.7 y45', 'x #4f8fe0 -11 1.4 -5.35 2.84 1 .1 -', 'e #234 -11.6 3.4 -5.3 .4', 'e #234 -10.4 3.4 -5.3 .4', 's #234 -11 2.8 -5.3 .35 .06',
      'x #c9b08a -4.5 .6 -5.9 5 1.1 1.6', ...rep(4, (i) => `b ${i % 2 ? '#fbe6d0' : '#fff6ea'} ${r(-6.3 + i * 1.2)} 1.5 -5.9 .55 .75 .55`),
      't #e0344a 2.2 1.6 -6.4 1.2 1.2 3', 't #fff 2.2 3.4 -6.4 1.3 1.3 .6', 'x #fff 2.2 1.6 -5.25 1.6 1.1 .1 -', 'b #e0344a 2.2 1.6 -5.15 .35 -',
      'p #ffc93a 7.4 1.1 -6 2.4 2.2 y20', ...[[6.7, 1.1], [7.8, 0.7], [7.4, 1.6]].map(([x, y]) => `b #e0a020 ${x} ${y} -4.9 .2 .2 .4 -`),
      'c #5fae5a 12 2 -6.4 .9 2.2', 'e #234 11.7 2.8 -5.6 .32', 'e #234 12.4 2.8 -5.6 .32', 's #234 12 2.2 -5.5 .2 .04', ...rep(4, (i) => `b #3f8a4a ${r(11.6 + (i % 2) * 0.8)} ${r(1 + i * 0.3)} -5.5 .1 -`),
      ...[[-3, 7.2], [4, 7.4]].flatMap(([x, y], i) => [`b ${i ? '#ff8a2a' : '#7fc06a'} ${x} ${y} -8.6 1.1`, `b #3f8a4a ${x} ${Number(y) + 1.1} -8.6 .4 .12 .4`]),
      ...rep(9, (i) => `k #dff6ff ${r(-13 + i * 3.3)} ${r(9.6)} -5 .22 ${r(1 + (i % 3) * 0.5)} r180`),
    ],
  },
  {
    id: 'marino', nombre: 'Fondo del mar', limite: 17, soporte: 'columna', patron: 'tierra',
    plataformas: [{ x: -10.5, y: 3, ancho: 4 }, { x: -4.5, y: 5.6, ancho: 4 }, { x: 4.5, y: 5.6, ancho: 4 }, { x: 10.5, y: 3, ancho: 4 }],
    cielo: ['#5fd0e8', '#2f9ac8', '#1f6aa8', '#17457f'], niebla: 0x2a78ac, sol: 0xd8f8ff, contra: 0x4fd8ff,
    suelo: 0xe0cd9a, muro: 0xc98fa8, tablero: 0xff8a7a, canto: 0xffd0c0, llano: 0xb9b890,
    motas: { color: 0xdff8ff, n: 60, vy: 1, vx: 0.1, r: 0.09 }, objetos: [['barril', -7], ['balon', 0], ['barril', 7]],
    decorado: [
      ...pez(-6, 6, -8, 1.4, '#ff8a2a', '#fff'), ...pez(8, 8, -10, 1.8, '#ffe14d', '#3f6fe0'), ...pez(14, 4, -8.6, 1, '#ff7ab8', '#b06aff'), ...pez(-14, 9.4, -12, 2.2, '#7fe0c0', '#2f9a7a'),
      // Barco hundido
      'x #7a5236 -11 1.8 -13 9 3.6 3 r-14', 'x #5a3a26 -11 3.7 -13 9.6 .4 3.3 r-14', 't #7a5236 -12 7 -13 .2 .24 7 r-20', 'x #e6dcc0 -10.4 8 -13 3.4 2.4 .1 r-20 ~m', ...rep(3, (i) => `d #2a1c14 ${r(-13.6 + i * 2.4)} ${r(2.6 - i * 0.6)} -11.4 .45 .1`),
      // Cofre, corales, algas y pulpo asomado
      'x #a8622a 1.5 .6 -4.5 1.9 1 1.1', 'x #ffd23f 1.5 .6 -3.93 .3 1.02 .06 -', 'b #ffd23f 1.5 1.1 -4.5 .8 .35 .45', 'x #a8622a 1.5 1.7 -4.95 1.9 .25 1.1 i-60 ~a',
      ...[[-14, '#ff5f7a'], [-7.6, '#ff9a4a'], [7, '#b06aff'], [14, '#ff7ab8']].flatMap(([x, c]) => [`c ${c} ${x} .8 -4.6 .2 1.2`, `c ${c} ${r(Number(x) - 0.45)} 1.2 -4.6 .15 .7 r35`, `c ${c} ${r(Number(x) + 0.45)} 1 -4.6 .15 .7 r-35`, `b ${c} ${x} 1.7 -4.6 .28`]),
      ...rep(9, (i) => `b ${i % 2 ? '#3fae6a' : '#5fc86a'} ${r(-16 + i * 4)} 1.6 -6.4 .22 ${r(2 + (i % 3) * 0.6)} .12 ~m`),
      'b #e0604a 11 1.5 -9 1.8 1.9 1.4 ~h', 'e #234 10.3 2 -7.7 .45 ~h', 'e #234 11.7 2 -7.7 .45 ~h', ...rep(4, (i) => `c #e0604a ${r(9.2 + i * 1.2)} -.2 -8.6 .3 1.4 r${(i - 1.5) * -18} ~m`),
    ],
  },
  {
    id: 'nubes', frente: 0xc4d8f6, nombre: 'Entre las nubes', limite: 18, soporte: 'flota', patron: 'liso', mullido: true,
    plataformas: [{ x: -13, y: 5.6, ancho: 4 }, { x: -7, y: 3, ancho: 4.2 }, { x: 0, y: 5.4, ancho: 4.6 }, { x: 7, y: 3, ancho: 4.2 }, { x: 13, y: 5.6, ancho: 4 }],
    cielo: ['#3f9cf0', '#8fd0ff', '#ffd8ea', '#fff0d8'], niebla: 0xd8ecff, sol: 0xfff6e0, contra: 0xffc0e0,
    suelo: 0xeef4ff, muro: 0xffffff, tablero: 0xffffff, canto: 0xffd8ec,
    motas: { color: 0xffffff, n: 24, vy: 0.2, vx: 0.8, r: 0.09 }, objetos: [['balon', -10], ['balon', -2], ['balon', 4], ['balon', 11]],
    decorado: [
      ...['#ff6a6a', '#ffa84a', '#ffe66a', '#7fe08a', '#6ab0ff', '#b98aff'].map((c, i) => `a ${c} 0 -2 -24 ${r(15 - i * 0.75)} .38 180 -`),
      ...nube(-16, 0, -20, 4.4), ...nube(16, 0, -20, 4.6), ...nube(-8, 9, -16, 1.6, '#fff', '~u'), ...nube(9, 11, -18, 2, '#fff', '~u'), ...nube(0, -2, -12, 4), ...nube(-13, -2, -11, 4), ...nube(13, -2, -11, 4),
      // Castillo de aire
      't #ffe0f0 -9.4 3.2 -12 1 1 6', 't #ffe0f0 -5.4 3.2 -12 1 1 6', 'x #fff -7.4 2.2 -12 4 4.4 1.6', 'k #8a7fe0 -9.4 7.4 -12 1.4 2.6', 'k #8a7fe0 -5.4 7.4 -12 1.4 2.6', 'b #b98ad8 -7.4 1.6 -11.1 .8 1.5 .2', 'x #ff7ab8 -9.4 9.3 -12 .9 .5 .06 ~m', 'x #ff7ab8 -5.4 9.3 -12 .9 .5 .06 ~m',
      // Sol dormilón y globo
      'b #ffd23f 12 12 -28 3.4', ...rep(10, (i) => `k #ffb03a ${r(12 + Math.cos(i * 0.628) * 4.3)} ${r(12 + Math.sin(i * 0.628) * 4.3)} -28.4 .7 1.5 r${r(i * 36 - 90)} ~l`), 's #a05a1a 12 11.4 -24.7 1 .14', 's #a05a1a 10.8 13 -24.8 .5 .1', 's #a05a1a 13.2 13 -24.8 .5 .1',
      'b #ff5f6a 4 8 -9 1.5 1.8 1.5 ~h', 'b #fff 4 8 -8.96 .6 1.82 1.52 - ~h', 'x #a8622a 4 5.3 -9 .9 .7 .8 ~h', 't #6b4a34 3.7 6 -9 .03 .03 .9 - ~h', 't #6b4a34 4.3 6 -9 .03 .03 .9 - ~h',
    ],
  },
  {
    id: 'biblioteca', nombre: 'Biblioteca', limite: 15, soporte: 'cadena', patron: 'tablas',
    plataformas: [{ x: -10, y: 3, ancho: 4.6 }, { x: -3.4, y: 5.7, ancho: 4 }, { x: 5, y: 3, ancho: 4.6 }, { x: 11, y: 5.7, ancho: 4 }],
    cielo: ['#2a1c1a', '#4a3024', '#7a5236', '#a8743f'], niebla: 0x6a4630, sol: 0xffe0a8, contra: 0xffa85a,
    suelo: 0xa8683a, muro: 0x6a3f24, tablero: 0x8a3f4a, canto: 0xfdf0d0,
    motas: { color: 0xffe6b0, n: 40, vy: 0.12, vx: 0.12, r: 0.035 }, objetos: [['caja', -7], ['caja', -6.2], ['balon', 0], ['cubo', 8], ['caja', 13]],
    decorado: [
      'x #5a3420 0 6 -9 40 18 .4 -', ...rep(4, (i) => `x #7a4a2a 0 ${r(0.4 + i * 3.2)} -8 40 .3 1.8`), ...rep(6, (i) => `x #7a4a2a ${r(-17.5 + i * 7)} 6 -7.9 .4 14 1.8`),
      ...rep(66, (i) => { const f = Math.floor(i / 22); const h = 1.6 + ((i * 7) % 5) * 0.24; return `x ${['#b8404a', '#3f6fa8', '#3f8a5a', '#d9a23a', '#7a4a8a', '#e6d8b8'][(i * 5 + f) % 6]} ${r(-16.6 + (i % 22) * 1.58)} ${r(0.55 + f * 3.2 + h / 2)} -7.5 ${r(0.7 + ((i * 3) % 4) * 0.16)} ${r(h)} 1.2 - r${(i % 9) === 4 ? 9 : 0}`; }),
      // Escalera, globo terráqueo, vela y libro que vuela
      ...rep(2, (i) => `x #c98a4a ${r(-6.6 + i * 1.1)} 4.4 -5.6 .14 9 .14 i-8`), ...rep(8, (i) => `x #c98a4a -6.05 ${r(0.8 + i)} ${r(-5.2 - i * 0.13)} 1.1 .1 .1 -`),
      't #8a5226 1 .5 -4.4 .3 .6 1', 'b #3f8fd0 1 1.8 -4.4 .8 ~v', 'a #d9a227 1 1.8 -4.4 .92 .06 r20', 'b #5fae5a 1.2 2 -3.75 .3 .3 .15 -',
      ...[[-1.4, 0], [9, 1]].flatMap(([x, i]) => [`t #f6e6c0 ${x} ${r(0.5 + i * 0.1)} -4.6 .22 .24 1`, `k #ffb03a ${x} ${r(1.25 + i * 0.1)} -4.6 .13 .4 * ~l`]),
      'x #b8404a 3.6 8.4 -6 1.4 .1 1.6 r24 ~m', 'x #b8404a 4.8 8.4 -6 1.4 .1 1.6 r-24 ~m', 'x #fff 3.65 8.52 -6 1.25 .1 1.4 r24 ~m', 'x #fff 4.75 8.52 -6 1.25 .1 1.4 r-24 ~m',
    ],
  },
  {
    id: 'tarta', frente: 0xd9a05a, nombre: 'Tarta gigante', limite: 14, soporte: 'columna', patron: 'puntos',
    plataformas: [{ x: -6.5, y: 3, ancho: 4 }, { x: 6.5, y: 3, ancho: 4 }, { x: -11.4, y: 5.6, ancho: 3.4 }, { x: 11.4, y: 5.6, ancho: 3.4 }],
    cielo: ['#ff9ac8', '#ffc0dc', '#ffe0d8', '#fff4dc'], niebla: 0xffd8e4, sol: 0xfff4e0, contra: 0xff9ad0,
    suelo: 0xffd8e6, muro: 0x8a4a2a, tablero: 0xc98a4a, canto: 0xff7ab8, llano: 0xf6e6c8,
    motas: { color: 0xff7ab8, n: 36, vy: -0.6, vx: 0.25, r: 0.07 }, objetos: [['balon', -9], ['balon', 0], ['balon', 9], ['cubo', 3]],
    decorado: [
      // Pisos de tarta con chorretones
      't #f6d8a0 0 2.2 -16 10 10 5', 't #ff9ac8 0 4.9 -16 10.2 10.2 .8', 't #f6d8a0 0 7 -16 6.4 6.4 3.6', 't #fff 0 9 -16 6.6 6.6 .8', ...rep(9, (i) => { const a = (i - 4) * 0.33; return `c #ff9ac8 ${r(Math.sin(a) * 10.1)} ${r(4.2 - (i % 3) * 0.4)} ${r(-16 + Math.cos(a) * 10.1)} .5 ${r(0.8 + (i % 3) * 0.6)}`; }),
      ...rep(5, (i) => [`t ${['#ff5f7a', '#4fc8ff', '#ffe14d', '#7fe07a', '#b06aff'][i]} ${r(-4 + i * 2)} 10.6 -14 .24 .24 2.6`, `k #ffb03a ${r(-4 + i * 2)} 12.4 -14 .24 .8 * ~l`]),
      ...rep(5, (i) => { const x = r(-11 + i * 5.5); return [`k #e8344e ${x} .85 -4.5 .7 1.6 r180`, `b #e8344e ${x} 1.45 -4.5 .72 .4 .7`, `g #3fae5a ${x} 1.85 -4.5 .45 y45`]; }),
      // Piruletas y bastones
      ...[[-8.4, '#4fc8ff'], [8.2, '#ff5f7a'], [2.8, '#7fe07a']].flatMap(([x, c]) => [`t #fff ${x} 1.6 -4.9 .1 .1 3.2`, `d ${c} ${x} 3.8 -4.9 1.1 .3 ~o`, `a #fff ${x} 3.8 -4.7 .7 .1 300 ~o`, `a #fff ${x} 3.8 -4.7 .3 .09 300 ~o`]),
      ...[-13.4, 13].flatMap((x) => [`t #fff ${x} 1.8 -5 .2 .2 3.6`, `a #fff ${x + 0.6} 3.6 -5 .6 .2 180`, ...rep(4, (i) => `t #e8344e ${x} ${r(0.4 + i * 0.9)} -5 .215 .215 .4 -`)]),
    ],
  },
  {
    id: 'selva', nombre: 'Selva perdida', limite: 19, soporte: 'cadena', patron: 'tierra',
    plataformas: [{ x: -14, y: 3, ancho: 4 }, { x: -8, y: 5.7, ancho: 3.8 }, { x: 0, y: 3, ancho: 6 }, { x: 8, y: 5.7, ancho: 3.8 }, { x: 14, y: 3, ancho: 4 }],
    cielo: ['#2f8a7a', '#6fc090', '#c8e69a', '#fff0b0'], niebla: 0x8fc890, sol: 0xfff0b8, contra: 0x8fffb0,
    suelo: 0x7a9a4a, muro: 0x4a7a3f, tablero: 0x8a5a34, canto: 0x7fc85a, llano: 0x3f7a4a,
    motas: { color: 0xc8f07a, n: 40, vy: -0.4, vx: 0.4, r: 0.06 }, objetos: [['barril', -11], ['balon', -4], ['barril', 5], ['caja', 11], ['caja', 11.8]],
    decorado: [
      // Templo con cara
      ...rep(4, (i) => `x ${i % 2 ? '#a8a284' : '#b9b394'} 0 ${r(0.4 + i * 2)} -15 ${16 - i * 3.4} 2.1 ${6 - i}`), 'x #8a8468 0 9 -15 4.6 1 3', 'x #2a2a24 0 1.6 -11.8 2.4 3.4 .4', 'b #7fe85a -1.4 6.6 -12.9 .5 .4 .3 * ~l', 'b #7fe85a 1.4 6.6 -12.9 .5 .4 .3 * ~l', 'z #fff 0 4.4 -12 7 4',
      ...[[-17, 9], [-11, 11], [-5.6, 9.6], [6, 10.4], [11.6, 9], [17.4, 11]].flatMap(([x, h], i) => [`t #7a5236 ${x} ${h / 2 - 1} -8 .4 .6 ${h}`, ...rep(5, (k) => `b ${k % 2 ? '#3f9a4a' : '#5fb85a'} ${r(x + Math.cos(k * 1.26) * 1.6)} ${r(h - 1 + Math.sin(k * 1.26) * 0.5)} ${r(-8 + Math.sin(k * 1.26))} 1.7 .5 .9 r${k * 25 - 50} ~m`), `c #3f8a3a ${r(x + 1.2)} ${r(h - 3.4)} -7 .06 ${i % 2 ? 4 : 2.6} ~m`]),
      // Loro, helechos, flor carnívora
      'b #e8344e -10 8.2 -6.6 .4 .55 .4 ~h', 'k #ffd23f -9.6 8.4 -6.4 .16 .4 r-100 ~h', 'b #3f6fe0 -10.3 8 -6.3 .16 .45 .3 ~h', 'b #111 -9.85 8.5 -6.2 .07 - ~h',
      ...rep(8, (i) => rep(3, (k) => `b ${k % 2 ? '#4fae4a' : '#3f8f4a'} ${r(-17 + i * 4.8 + (k - 1) * 0.5)} .7 -4.6 .16 .9 .1 r${(1 - k) * 32} ~m`)),
      't #3f8a3a 3.4 1 -4.4 .1 .14 2', 'b #ff5f8a 3.4 2.3 -4.4 .7 .4 .6', 'b #ff5f8a 3.4 2.7 -4.4 .7 .35 .6 ~a', 'z #fff 3.4 2.5 -3.85 6 1.1',
    ],
  },
  {
    id: 'nieve', frente: 0xa9c4e2, nombre: 'Pista de nieve', limite: 17, soporte: 'andamio', patron: 'liso', mullido: true,
    plataformas: [{ x: -7.5, y: 3, ancho: 5 }, { x: 0, y: 5.6, ancho: 3.8 }, { x: 7.5, y: 3, ancho: 5 }],
    cielo: ['#4f7fc8', '#8fb8e8', '#d8e8fa', '#ffe8e0'], niebla: 0xcfe0f2, sol: 0xfff4e6, contra: 0xa8d0ff,
    suelo: 0xf0f6ff, muro: 0xd8e6f6, tablero: 0x9a6238, canto: 0xffffff, llano: 0xe6f0fc,
    motas: { color: 0xffffff, n: 130, vy: -1.3, vx: 0.4, r: 0.06 }, objetos: [['balon', -12], ['cubo', -3], ['caja', 4], ['balon', 12]],
    decorado: [
      ...[[-22, 16], [-8, 20], [8, 17], [23, 21]].flatMap(([x, h]) => [`k #8fa8c8 ${x} ${h / 2 - 3} -34 ${r(h * 0.7)} ${h}`, `k #fff ${x} ${r(h - 3 - h * 0.17)} -33.6 ${r(h * 0.27)} ${r(h * 0.36)} -`]),
      ...[[-15, -8, 1.5], [-10.5, -7, 1.2], [5.4, -7.4, 1.3], [15.4, -8, 1.7], [11, -9, 1.4], [-3.4, -9, 1.3]].flatMap(([x, z, s]) => pino(x, z, s)),
      // Iglú, muñeco de nieve, telesilla y trineo
      'h #fff -5 0 -4.6 1.5 .9', 't #e6f0fc -4 .5 -3.8 .6 .6 1.2 i90', 'd #3a4a6a -4 .5 -3.18 .42 .04 -', ...rep(3, (i) => `a #c8dcf0 -5 ${r(0.4 + i * 0.4)} -4.6 ${r(1.44 - i * 0.22)} .03 i90 -`),
      'b #fff 2.8 .7 -4.4 .8', 'b #fff 2.8 1.8 -4.4 .56', 'b #fff 2.8 2.6 -4.4 .42', 'k #ff8a2a 2.8 2.6 -3.85 .08 .5 i90', 'b #222 2.65 2.72 -4.02 .06 -', 'b #222 2.95 2.72 -4.02 .06 -', 'a #e0344a 2.8 2.25 -4.4 .42 .1 i90', 't #222 2.8 3.1 -4.4 .3 .3 .5', 't #222 2.8 2.9 -4.4 .5 .5 .06', 't #7a5236 2 2 -4.4 .04 .04 1 r50 ~m', 't #7a5236 3.6 2 -4.4 .04 .04 1 r-50',
      'x #333 0 9.4 -12 70 .06 .06 -', ...rep(4, (i) => [`x #333 ${r(-24 + i * 14)} 8.6 -12 .08 1.8 .08 ~u`, `x ${['#e0344a', '#3f6fe0', '#ffc02a', '#3fae5a'][i]} ${r(-24 + i * 14)} 7.4 -12 1.8 .7 .8 ~u`]),
      'x #a8622a 10.4 .5 -4.4 2 .16 .8', 'x #e0344a 10.4 .15 -4 2.3 .1 .1', 'x #e0344a 10.4 .15 -4.8 2.3 .1 .1',
    ],
  },
  {
    id: 'tren', nombre: 'Techo del tren', limite: 16, soporte: 'andamio', patron: 'tablas',
    plataformas: [{ x: -10, y: 3, ancho: 5.4 }, { x: 10, y: 3, ancho: 5.4 }],
    cielo: ['#3a4a9a', '#d86a7a', '#ffb06a', '#ffe6a8'], niebla: 0xe0a080, sol: 0xffd8a0, contra: 0xff9a6a,
    suelo: 0x9a4a3a, muro: 0x2f3a4a, tablero: 0x3f5a6a, canto: 0xffc93a, llano: 0xc9a05a,
    motas: { color: 0xffffff, n: 30, vy: 0.2, vx: -9, r: 0.05 }, objetos: [['caja', -7], ['barril', -2], ['barril', 3], ['caja', 7]],
    decorado: [
      // Todo pasa volando: postes, cactus, montes y casitas
      ...rep(5, (i) => [`t #6b4a34 ${r(-40 + i * 16)} 3 -8 .14 .16 9 ~p`, `x #6b4a34 ${r(-40 + i * 16)} 6.6 -8 2 .16 .16 ~p`]),
      ...rep(6, (i) => { const x = -40 + i * 13.3; return [`c #4f9a5a ${r(x)} .6 -13 .5 3 ~p`, `c #4f9a5a ${r(x + 1)} 1.2 -13 .3 1 ~p`, `c #4f9a5a ${r(x - 1)} .8 -13 .3 1 ~p`]; }),
      ...rep(5, (i) => { const x = r(-52 + i * 22); return [`x #f3d9a8 ${x} .6 -20 4 4 3 ~p`, `p #c8453a ${x} 3.7 -20 3.6 2.4 y45 ~p`, `x #5a3a2a ${x} -.2 -18.4 1 2 .1 ~p`]; }),
      ...rep(6, (i) => `k ${i % 2 ? '#b06a5a' : '#c98060'} ${r(-70 + i * 26)} 4 -44 14 ${12 + (i % 3) * 3} ~p`),
      // Chimenea de la máquina, silbato y escotillas
      't #1f2430 13.4 1.4 -4.6 .5 .4 2.8', 't #d9a227 13.4 2.9 -4.6 .65 .5 .3', ...rep(4, (i) => `b #fff ${r(12.8 - i * 1.5)} ${r(3.9 + i * 0.7)} -4.8 ${r(0.5 + i * 0.22)} - ~l`),
      ...[-13, -5, 1.6, 7].flatMap((x) => [`t #59606c ${x} .15 -4 .6 .6 .3`, `a #d9a227 ${x} .4 -4 .22 .05`]), 't #d9a227 -1.6 .5 -4.4 .12 .16 1', 'b #d9a227 -1.6 1.1 -4.4 .25',
    ],
  },
  {
    id: 'castillo', nombre: 'Castillo encantado', limite: 15, soporte: 'columna', patron: 'losas',
    plataformas: [{ x: -11, y: 3, ancho: 4 }, { x: -5.4, y: 5.8, ancho: 3.8 }, { x: 5.4, y: 5.8, ancho: 3.8 }, { x: 11, y: 3, ancho: 4 }, { x: 0, y: 3, ancho: 3.6 }],
    cielo: ['#0f1030', '#2f2560', '#5a3f8a', '#9a6aa8'], niebla: 0x40356a, sol: 0xd8d0ff, contra: 0x9f7fff,
    suelo: 0x7f7a99, muro: 0x5a5478, tablero: 0x7a7398, canto: 0xb0a8d0, llano: 0x3a3a58,
    motas: { color: 0xb8ff8a, n: 34, vy: 0.25, vx: 0.3, r: 0.06 }, objetos: [['barril', -8], ['caja', -2], ['cubo', 2.4], ['barril', 8]],
    decorado: [
      'b #fff1cf -7 15 -40 5 * -', ...[[-15, 12, 2.4], [15, 13, 2.6], [-5, 9.4, 1.9], [6, 10, 2]].flatMap(([x, h, a]) => [`t #575078 ${x} ${h / 2 - 1.4} -17 ${a} ${a + 0.3} ${h}`, `k #3a2f5f ${x} ${r(h + 0.6)} -17 ${r(a + 0.7)} 4.2`, `b #ffd23f ${x} ${r(h * 0.62)} ${r(-17 + a)} .42 .7 .2 * -`]),
      'x #4f4870 0 2.6 -18 30 8 2', ...rep(12, (i) => `x #4f4870 ${r(-14 + i * 2.55)} 7.1 -18 1.3 1.1 2`), 'b #1a1630 0 1 -16.9 2.2 4 .3 -', ...rep(5, (i) => `x #6a6488 ${r(-1.6 + i * 0.8)} 2 -16.6 .12 5 .12 -`),
      // Fantasmas, murciélagos, antorchas, calabazas y telaraña
      ...[[-9, 7.4], [3, 8.6], [13, 6.6]].flatMap(([x, y]) => [`h #f4f0ff ${x} ${y} -10 .8 1.2 ~u`, `t #f4f0ff ${x} ${r(y - 0.45)} -10 .8 .95 .9 ~u`, `b #221a3a ${r(x - 0.28)} ${r(y + 0.25)} -9.3 .13 .2 .1 - ~u`, `b #221a3a ${r(x + 0.28)} ${r(y + 0.25)} -9.3 .13 .2 .1 - ~u`, `b #221a3a ${x} ${r(y - 0.2)} -9.2 .15 .22 .1 - ~u`]),
      ...[-13.4, -7.8, 7.8, 13.4].flatMap((x) => [`t #3a2a24 ${x} 1.2 -4.8 .1 .07 2.4`, `k #ff9a2a ${x} 2.8 -4.8 .28 .9 * ~l`, `k #ffe98a ${x} 2.65 -4.55 .15 .5 * ~l`]),
      ...[[-3.4, 0.6], [3.8, 0.75]].flatMap(([x, s]) => [`b #ff8a1f ${x} ${s} -4.4 ${s} ${r(s * 0.85)} ${s}`, `t #3f8a3a ${x} ${r(s * 1.95)} -4.4 .07 .1 .3`, `p #ffe95a ${r(x - s * 0.35)} ${r(s * 1.2)} ${r(-4.4 + s * 0.88)} .14 .24 * -`, `p #ffe95a ${r(x + s * 0.35)} ${r(s * 1.2)} ${r(-4.4 + s * 0.88)} .14 .24 * -`, `z #ffe95a ${x} ${r(s * 0.8)} ${r(-4.4 + s * 0.96)} 5 ${r(s)} *`]),
    ],
  },
  {
    id: 'escritorio', nombre: 'Escritorio', limite: 16, soporte: 'nada', patron: 'tablas',
    plataformas: [{ x: -9, y: 3, ancho: 6 }, { x: 1, y: 3, ancho: 4 }, { x: 8.6, y: 5.6, ancho: 6 }],
    cielo: ['#f6e6c8', '#f0d8b8', '#e6c8a8', '#d8b088'], niebla: 0xe6cfae, sol: 0xfff0d0, contra: 0xffd0a0,
    suelo: 0xd9a066, muro: 0xffe14d, tablero: 0x4f8fe0, canto: 0xffffff, motas: { color: 0xffffff, n: 16, vy: 0.1, vx: 0.15, r: 0.04 },
    objetos: [['balon', -12], ['cubo', -4], ['caja', 4.6], ['balon', 12]],
    decorado: [
      'x #ecd8b4 0 8 -20 80 40 .4 -',
      // Monitor con cara, teclado, taza, lámpara y lápices
      'x #2a2e3a -2 6 -11 12 7.4 .8', 'x #59c8ff -2 6 -10.55 11.2 6.6 .1 * -', 'e #234 -4 7 -10.3 1', 'e #234 0 7 -10.3 1', 's #123 -2 5.4 -10.3 1.4 .2', 'x #2a2e3a -2 1.4 -11.2 1.6 3 .6', 'x #2a2e3a -2 .2 -11 5 .4 2',
      'x #dfe6f2 -2.6 .25 -4.3 8 .5 1.5', ...rep(24, (i) => `x ${i === 9 ? '#ff5f6a' : '#fff'} ${r(-6 + (i % 12) * 0.62)} .58 ${r(-4.7 + Math.floor(i / 12) * 0.62)} .5 .2 .5 -`),
      't #ff5f7a 6 1.8 -7.4 1.7 1.7 3.6', 'a #ff5f7a 8 1.8 -7.4 1 .24', 't #5a2f1a 6 3.62 -7.4 1.5 1.5 .06 -', 'b #fff 5.4 5 -7.4 .4 .6 .3 - ~h', 'b #fff 6.4 6 -7.4 .5 .8 .3 - ~h', 'e #234 5.4 2.2 -5.75 .34', 'e #234 6.6 2.2 -5.75 .34', 's #234 6 1.6 -5.7 .3 .05',
      't #7fc06a 12.4 1.6 -7.6 1.4 1.2 3.2', ...[['#ffc928', -0.7, 10], ['#e0485a', 0, -4], ['#4f8fe0', 0.7, -14]].flatMap(([c, d, g]) => [`t ${c} ${r(12.4 + Number(d) * 1.5)} 5 -7.6 .3 .3 5 r${g}`, `k #f0d2a0 ${r(12.4 + Number(d) * 1.5 - Math.sin(Number(g) * 0.01745) * 3)} 7.9 -7.6 .3 .9 r${g}`]),
      't #e0485a -12.6 .3 -7.6 1.8 2 .6', 't #b9c2d0 -12 3.4 -7.6 .16 .16 6.4 r-8', 't #b9c2d0 -10.4 7.6 -7.6 .16 .16 4 r-65', 'k #e0485a -8.4 7.6 -7.2 1.7 2.2 r25', 'b #fff6c0 -8 6.7 -7.2 .8 .6 .8 *',
      'x #ffe14d 2.6 .9 -4.8 1.6 1.7 .1 i-14', 'x #ff9acb 4 .9 -4.7 1.6 1.7 .1 i-14 r6', 'a #9aa4b8 10.6 .1 -4 .4 .06 i90', 'c #9aa4b8 -8.6 .1 -4.2 .08 1 r90',
    ],
  },
  {
    id: 'pixel', nombre: 'Dentro de la consola', limite: 18, soporte: 'flota', patron: 'cuadros', brilla: true,
    plataformas: [{ x: -13.5, y: 3, ancho: 3.4 }, { x: -9, y: 5.7, ancho: 3.4 }, { x: -3, y: 3, ancho: 3.4 }, { x: 3, y: 5.7, ancho: 3.4 }, { x: 9, y: 3, ancho: 3.4 }, { x: 13.5, y: 5.7, ancho: 3.4 }],
    cielo: ['#0a0a24', '#1c1450', '#5a1f8a', '#ff4fa8'], niebla: 0x3a1f70, sol: 0xd8e0ff, contra: 0xff4fd0,
    suelo: 0x4a3fa0, muro: 0x35e0d0, tablero: 0xff4fa0, canto: 0x59ffe0, llano: 0x2a1a6a,
    motas: { color: 0x59ffe0, n: 50, vy: 0.9, vx: 0, r: 0.07 }, objetos: [['caja', -11], ['caja', -6], ['caja', 0], ['caja', 6], ['caja', 11]],
    decorado: [
      // Sol a rayas
      'b #ffd23f 0 8 -40 8 8 .3 * -', ...rep(5, (i) => `x #a02f90 0 ${r(7 - i * 1.6)} -39 17 ${r(0.3 + i * 0.16)} .1 * -`),
      ...rep(17, (i) => `x #ff4fd0 ${r(-64 + i * 8)} -1.5 -30 .12 .06 44 * -`), ...rep(6, (i) => `x #ff4fd0 0 -1.5 ${-9 - i * 6} 140 .06 .12 * -`),
      // Montañas de bloques
      ...rep(11, (i) => rep(1 + ((i * 3) % 4), (k) => `x ${['#3f2f9a', '#5a3fc0', '#7a4fe0', '#9a6aff'][k]} ${r(-25 + i * 5)} ${r(k * 2 - 0.5)} -19 ${r(4.6 - k)} 2 2`)),
      // Marcianos de cuadritos, corazón y monedas
      ...[[-9, 9.4, '#7fff5a'], [0, 11, '#ffe14d'], [9, 9.4, '#59d8ff']].flatMap(([x, y, c]) => ['0110110', '1111111', '1011101', '1111111', '0101010', '1010101'].flatMap((f, j) => { const salida: string[] = []; for (const m of f.matchAll(/1+/g)) salida.push(`x ${c} ${r(Number(x) + (m.index! + m[0].length / 2 - 3.5) * 0.42)} ${r(Number(y) - j * 0.42)} -12 ${r(m[0].length * 0.42)} .42 .4 * - ~h`); return salida; })),
      ...rep(6, (i) => `d #ffd23f ${r(-12 + i * 4.8)} 1.6 -4.6 .4 .14 * ~v`),
      ...['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].flatMap((f, j) => { const a = f.indexOf('1'); const b = f.lastIndexOf('1') - a + 1; return [`x #ff4f6a ${r(14.5 + (a + b / 2 - 3.5) * 0.3)} ${r(3.4 - j * 0.3)} -5 ${r(b * 0.3)} .3 .3 * -`]; }),
    ],
  },
  {
    id: 'desierto', nombre: 'Desierto', limite: 20, soporte: 'columna', patron: 'tierra',
    plataformas: [{ x: 0, y: 3, ancho: 8 }],
    cielo: ['#2f9ad8', '#8fd0e8', '#ffe6b0', '#ffc97a'], niebla: 0xf6d8a0, sol: 0xfff0c8, contra: 0xffc88a,
    suelo: 0xe6c07a, muro: 0xc99a5a, tablero: 0xd9ae6a, canto: 0xfff0c8, llano: 0xecc987,
    motas: { color: 0xfff0c8, n: 60, vy: 0.05, vx: 2.4, r: 0.04 }, objetos: [['barril', -14], ['cubo', -8], ['balon', 6], ['barril', 12], ['caja', 15]],
    decorado: [
      ...[[-16, 13], [3, 17], [20, 11]].flatMap(([x, h]) => [`p #e0b060 ${x} ${h / 2 - 2} -30 ${r(h * 0.8)} ${h} y20`, `p #fff0b8 ${x} ${r(h - 2 - h * 0.09)} -29.9 ${r(h * 0.15)} ${r(h * 0.19)} y20 -`]),
      ...rep(6, (i) => `b ${i % 2 ? '#e6bd78' : '#f0cd8c'} ${r(-30 + i * 12)} -2 ${i % 2 ? -15 : -20} 9 ${r(2.4 + (i % 3) * 0.7)} 3 -`),
      ...[[-11.5, 1.2], [8.4, 1], [17, 1.4]].flatMap(([x, s]) => [`c #4f9a5a ${x} ${r(1.5 * s)} -4.7 ${r(0.36 * s)} ${r(2.2 * s)}`, `c #4f9a5a ${r(x + 0.75 * s)} ${r(1.9 * s)} -4.7 ${r(0.22 * s)} ${r(0.8 * s)}`, `c #4f9a5a ${r(x - 0.75 * s)} ${r(1.5 * s)} -4.7 ${r(0.22 * s)} ${r(0.8 * s)}`, `b #ff5fa2 ${x} ${r(3.05 * s)} -4.7 .22 .14 .22`]),
      // Esfinge con gafas, camello, calavera y planta rodadora
      'x #d9ae6a -7 1 -11 7 2.4 3', 'x #d9ae6a -9.4 3.4 -10.6 2.4 3 2.4', 'x #3f6fb0 -9.4 4 -11 3.4 3 1.6', 'x #1c1c26 -10 3.9 -9.3 .9 .5 .2', 'x #1c1c26 -8.8 3.9 -9.3 .9 .5 .2', 'x #1c1c26 -9.4 4 -9.3 .6 .12 .2 -', 's #7a5226 -9.4 3 -9.35 .4 .07',
      'b #c98a4a 11 2.4 -10 1.5 .8 .8', 'b #c98a4a 10.4 3.2 -10 .5 .6 .5', 'b #c98a4a 11.6 3.2 -10 .5 .6 .5', 'c #c98a4a 9.4 3.2 -10 .25 1.2 r24', 'b #c98a4a 8.8 4.2 -10 .6 .35 .35', ...rep(4, (i) => `t #c98a4a ${r(10 + i * 0.7)} .8 ${r(-10 + (i % 2) * 0.5)} .13 .13 2.4`),
      'b #fff6e0 4 .5 -4.3 .55 .5 .45', 'b #332 3.8 .5 -3.9 .13 .15 .1 -', 'b #332 4.2 .5 -3.9 .13 .15 .1 -', 'x #fff6e0 4 .1 -4.1 .5 .2 .3',
      ...rep(3, (i) => `a #a8783a -4 .7 -4 .55 .06 y${i * 60} ~u`),
    ],
  },
  {
    id: 'ballena', nombre: 'Barriga de la ballena', limite: 16, soporte: 'flota', patron: 'puntos', brilla: true,
    plataformas: [{ x: -10.5, y: 4, ancho: 5 }, { x: -2, y: 3, ancho: 3.6 }, { x: 4, y: 5.6, ancho: 3.6 }, { x: 11, y: 3, ancho: 5 }],
    cielo: ['#5a1f3f', '#8a2f55', '#c04f6a', '#e8807a'], niebla: 0x9a3f5a, sol: 0xffd8d0, contra: 0xff7a9a,
    suelo: 0xe0808a, muro: 0xb84f68, tablero: 0x9a6238, canto: 0xe6c08a, llano: 0x6fd0a0,
    motas: { color: 0xc8ffb0, n: 40, vy: 0.7, vx: 0.1, r: 0.1 }, objetos: [['barril', -7], ['barril', -6.2], ['caja', 1], ['cubo', 7], ['balon', 9]],
    decorado: [
      'b #a83f5c 0 5 -30 36 20 3 -',
      ...rep(7, (i) => [`a #ffe6da ${r(-24 + i * 8)} 1.6 -14 8.4 .5 180 y78`, `b #ffe6da ${r(-24 + i * 8)} 10.4 -14 1.3 .8 1.4`]),
      // Corazón que late, campanilla y cosas tragadas
      'b #ff4f6a 7 9 -20 2.4 2.2 1.6 ~l', 'b #ff4f6a 10 9 -20 2.4 2.2 1.6 ~l', 'k #ff4f6a 8.5 6.4 -20 3.3 4.4 r180 ~l', 'c #ff9aa8 -9 11 -16 .8 3 ~m', 'b #ff9aa8 -9 8.6 -16 1.2 ~m',
      'x #9a6238 -1 .4 -9 6 1.6 2 r8 ~h', 't #7a4a2a -1.6 3.6 -9 .12 .14 5 r8 ~h', 'x #fff -.4 4 -9 2.2 2 .08 r8 ~h', 'x #e0485a -.4 4 -8.94 2.2 .4 .08 r8 - ~h',
      'x #f3d9a8 12 1.2 -10 3 3 2.4 r-10 ~h', 'p #d2453a 12.4 3.6 -10 2.7 1.8 y45 r-10 ~h', 'x #59d8ff 12 1.6 -8.75 .9 .9 .1 r-10 * - ~h',
      ...pez(-12, 1.6, -8, 1, '#ffe14d', '#ff8a2a'), 'b #fff -4.4 .3 -4.3 .9 .12 .12 r14', 'b #fff -5.2 .1 -4.3 .22', 'b #fff -3.6 .5 -4.3 .22',
      't #7fc06a 4 .6 -4.4 .2 .25 1', 't #7fc06a 4 1.3 -4.4 .08 .1 .5', 'x #fff6e0 4 .7 -4.12 .24 .34 .05 -',
      ...rep(6, (i) => `b #ff9aa8 ${r(-14 + i * 5.4)} .2 -4.9 ${r(0.7 + (i % 3) * 0.2)} .5 .6 ~l`),
    ],
  },
];
