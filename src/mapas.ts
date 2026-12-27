/**
 * Mapas del juego. Para añadir uno basta con editar esta lista o la de campos.ts.
 * Las plataformas son macizas: hay que rodearlas para subir. `y` es la altura a la que se pisa;
 * entre un nivel y el siguiente no debe haber más de unos 3 metros, o los lentos no llegan.
 */
import { CAMPOS } from './campos';

export interface Plataforma { x: number; y: number; ancho: number }

export interface Mapa {
  id: string;
  nombre: string;
  /** Media anchura: se puede ir de -limite a +limite. */
  limite: number;
  plataformas: Plataforma[];
  /** Degradado del cielo, de arriba abajo. */
  cielo: [string, string, string, string];
  niebla: number;
  sol: number;
  contra: number;
  suelo: number;
  muro: number;
  tablero: number;
  canto: number;
  /** Cómo se sostienen las plataformas: patas finas, cadenas del techo, columnas gordas, en el aire o nada. */
  soporte?: 'andamio' | 'cadena' | 'columna' | 'flota' | 'nada';
  patron?: 'losas' | 'tierra' | 'tablas' | 'cuadros' | 'puntos' | 'liso';
  /** Color del corte del suelo, el que se ve por delante; si no se dice, el del suelo oscurecido. */
  frente?: number;
  /** Plataformas con bolitas de nube o nieve por debajo. */
  mullido?: boolean;
  /** Color del terreno que se pierde al fondo; si `brilla`, no le afecta la luz. */
  llano?: number;
  brilla?: boolean;
  /** Nieve, burbujas, chispas… */
  motas?: { color: number; n: number; vy: number; vx: number; r: number };
  /** Lo que hay suelto por el suelo y dónde. */
  objetos?: ['caja' | 'barril' | 'rueda' | 'balon' | 'cubo', number][];
  /** Si lo lleva, sustituye a la ciudad del fondo. */
  decorado?: string[];
}

export const MAPAS: Mapa[] = [
  {
    id: 'azotea', nombre: 'Azotea', limite: 13,
    plataformas: [{ x: -7, y: 3, ancho: 4.4 }, { x: 7, y: 3, ancho: 4.4 }],
    cielo: ['#171a45', '#5b3b86', '#d9627a', '#ffb26b'], niebla: 0x6a4a86, sol: 0xffe0b8, contra: 0xff7aa8,
    suelo: 0x8d82a8, muro: 0x6b5f8c, tablero: 0xd98f45, canto: 0xffc873,
  },
  {
    id: 'solar', nombre: 'Solar', limite: 14,
    plataformas: [],
    cielo: ['#3f8fd6', '#7fc1ea', '#c4e6ee', '#f7f0cf'], niebla: 0xbfe0ea, sol: 0xfff3d6, contra: 0x9fd0ff,
    suelo: 0xc9a06a, muro: 0xb5654a, tablero: 0xd98f45, canto: 0xffc873,
  },
  {
    id: 'obra', nombre: 'Obra', limite: 16,
    plataformas: [
      { x: -5.6, y: 3, ancho: 3.6 }, { x: 5.6, y: 3, ancho: 3.6 },
      { x: 0, y: 5.8, ancho: 3.8 }, { x: -11.2, y: 5.8, ancho: 3.6 }, { x: 11.2, y: 5.8, ancho: 3.6 },
    ],
    cielo: ['#5a4a8a', '#c96a7a', '#f2a65a', '#ffe0a0'], niebla: 0xe0a07a, sol: 0xffd09a, contra: 0xff9a6a,
    suelo: 0xa39a94, muro: 0xd9a227, tablero: 0xc8553d, canto: 0xf0c64a,
  },
  {
    id: 'puerto', nombre: 'Puerto', limite: 15,
    plataformas: [{ x: 0, y: 3, ancho: 6.4 }, { x: -7.6, y: 5.6, ancho: 3.8 }, { x: 7.6, y: 5.6, ancho: 3.8 }],
    cielo: ['#123a52', '#2f7f8c', '#f0a58f', '#ffe3b8'], niebla: 0x7fb0b0, sol: 0xffe2c0, contra: 0x6fd0d0,
    suelo: 0x9a7452, muro: 0x5c7f86, tablero: 0x3f7f8a, canto: 0xf6ead8,
  },
  ...CAMPOS,
];
