import type { FichaMascota } from '../mascotas';
import type { Receta } from '../mezcla';
import type { Personaje } from '../personajes';

/** Un personaje entero en pocas líneas: del 13 al 100 son todos así. */
export interface Crudo {
  id: string;
  nombre: string;
  lema: string;
  /** Velocidad, fuerza, salto y aguante. */
  v: [number, number, number, number];
  tinte: number[];
  /** Brazos y piernas del taller. */
  miembros: string;
  cuerpo: string[];
  /** Lo que tira con el poder y lo que trae la ulti. */
  objetos: [string[], string[]];
  receta: Receta;
  /** Nombre, grito, cómo ataca, qué hace, sobre qué se mueve y sus piezas mirando a la derecha. */
  mascota: [string, string, FichaMascota['ataque'], FichaMascota['efecto'], 'patas' | 'dos' | 'vuela' | 'nada', string[]];
  /** Nombre de la skin especial y cuánto gira el color. */
  especial: [string, number];
  tamano?: number;
}

export const ficha = (c: Crudo): Personaje => ({
  id: c.id, nombre: c.nombre, lema: c.lema, velocidad: c.v[0], fuerza: c.v[1], salto: c.v[2], aguante: c.v[3],
  dobleSalto: true, poder: 'truco', ulti: 'truco', celebracion: 'truco', receta: c.receta, montaje: { miembros: c.miembros, cuerpo: c.cuerpo, objetos: c.objetos },
  aspecto: { piel: 0xfffefd, pelo: c.tinte[1], peinado: 'calvo', torso: c.tinte[0], pantalon: c.tinte[1], botas: c.tinte[2] ?? c.tinte[1], corpulencia: 1, tamano: c.tamano, tinte: c.tinte },
});

const HACE = { embiste: 'Coge carrerilla y embiste', picado: 'Se lanza en picado', lanza: 'Dispara desde lejos' };
const DEJA = { empuja: 'empuja al rival', levanta: 'lo manda por los aires', aturde: 'lo aturde un poco', cura: 'te cura un poco', energia: 'te trae energía' };
export const animal = ({ mascota: m, tinte }: Crudo, i: number): FichaMascota => ({
  nombre: m[0], grito: m[1], ataque: m[2], efecto: m[3], texto: `${HACE[m[2]]}: ${DEJA[m[3]]}`, vuela: m[4] === 'vuela', dano: 3.2, color: tinte[0], voz: 300 + ((i * 173) % 1300),
});

const partir = (s: string) => s.split(';').map((x) => x.trim()).filter(Boolean);

/**
 * La forma corta de escribir un personaje. Los poderes van como «mecánica:efecto:texto»; el salto, como «mecánica:texto»; la rareza, como «mecánica:sonido:color de sus efectos».
 * La mascota: «nombre|grito|ataque|efecto|cómo anda|piezas».
 */
export function crear(
  id: string, nombre: string, lema: string, v: string, tinte: number[], miembros: string, cuerpo: string, uno: string, dos: string,
  poder: string, salto: string, ulti: string, rareza: string, mascota: string, especial: [string, number], tamano?: number,
): Crudo {
  const [p, pe, pt] = poder.split(':');
  const [s, st] = salto.split(':');
  const [u, ue, ut] = ulti.split(':');
  const [r, suena, luz] = rareza.split(':');
  const m = mascota.split('|');
  return {
    id, nombre, lema, v: v.split(' ').map(Number) as Crudo['v'], tinte, miembros, cuerpo: partir(cuerpo), objetos: [partir(uno), partir(dos)],
    receta: { poder: [p, pt, pe], salto: [s, st], ulti: [u, ut, ue], rareza: r, suena, luz: luz ? Number(luz) : undefined } as Receta,
    mascota: [m[0], m[1], m[2], m[3], m[4], partir(m[5])] as Crudo['mascota'], especial, tamano,
  };
}
