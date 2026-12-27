/** Mascotas: una por personaje. Siguen a su dueño, atacan de vez en cuando y nadie las puede tocar. */
import type { Golpe, Luchador } from './combate';
import { MASCOTAS_ELENCO } from './elenco';

export const PRECIO_MASCOTA = 40;
/** Segundos entre ataques, y los que tarda en dar el primero. */
const CADA = 7;
const PRIMERO = 4;
const AVISO = 0.5;
const PASO = 1 / 60;

export interface FichaMascota {
  nombre: string;
  /** Qué hace, para la tienda. */
  texto: string;
  grito: string;
  /** Embiste por el suelo, se lanza en picado o tira algo sin moverse. */
  ataque: 'embiste' | 'picado' | 'lanza';
  vuela?: boolean;
  dano: number;
  /** Además del daño: empuja, levanta, aturde un poco, cura al dueño o le da energía. */
  efecto: 'empuja' | 'levanta' | 'aturde' | 'cura' | 'energia';
  /** A cuánto se lanza; si falta, 11. */
  rapidez?: number;
  /** Color de lo que tira. */
  color: number;
  /** Tono de su voz. */
  voz: number;
}

/** Las de cada uno: todos tienen una y Ciro, tres. */
export const mascotasDe = (personaje: string) => Object.keys(MASCOTAS).filter((id) => id === personaje || id.startsWith(`${personaje}-`));

export const MASCOTAS: Record<string, FichaMascota> = {
  ...MASCOTAS_ELENCO,
  mota: { nombre: 'Estela, el cometa', texto: 'Cae en picado y levanta al rival', grito: '¡Fsss!', ataque: 'picado', vuela: true, dano: 3.5, efecto: 'levanta', color: 0x8fd8ff, voz: 1100 },
  punto: { nombre: 'Bicho, el error', texto: 'Se cuela en el rival y lo deja colgado', grito: '¡3RR0R!', ataque: 'embiste', dano: 3, efecto: 'aturde', color: 0x2affa0, voz: 180 },
  novale: { nombre: 'Garabato, el dinosaurio', texto: 'Escupe fuego de cera que aturde', grito: '¡RAWR!', ataque: 'lanza', dano: 3.5, efecto: 'aturde', color: 0xff7a2a, voz: 200 },
  chiripa: { nombre: 'Potra, la yegüita', texto: 'Da una coz con herradura y te da energía', grito: '¡Hiii!', ataque: 'embiste', dano: 3, efecto: 'energia', color: 0xf2c14e, voz: 760 },
  luego: { nombre: 'Mañana, la perezosa', texto: 'Tarda en llegar, pero su abrazo te aturde bien', grito: 'Ya… voy…', ataque: 'picado', vuela: true, rapidez: 4.5, dano: 3.5, efecto: 'aturde', color: 0xa88a68, voz: 150 },
  carrete: { nombre: 'Negativo, el camaleón', texto: 'Saca la lengua y te trae energía', grito: '¡Clic!', ataque: 'lanza', dano: 3, efecto: 'energia', color: 0xff5f8a, voz: 640 },
  tramoya: { nombre: 'Astilla, el pájaro de madera', texto: 'Picotea y levanta al rival', grito: '¡Toc, toc, toc!', ataque: 'picado', vuela: true, dano: 3.5, efecto: 'levanta', color: 0xd9a26a, voz: 1200 },
  polo: { nombre: 'Tuerca, el erizo', texto: 'Rueda lleno de tornillos y empuja', grito: '¡Clin, clan!', ataque: 'embiste', dano: 3.5, efecto: 'empuja', color: 0xb9c2d0, voz: 850 },
  zarza: { nombre: 'Lunares, la mariquita', texto: 'Muerde en picado y te cura un poco', grito: '¡Brrr!', ataque: 'picado', vuela: true, dano: 3, efecto: 'cura', color: 0xe8344e, voz: 380 },
  jaque: { nombre: 'Alfil, la jirafa', texto: 'Da un cabezazo en diagonal que aturde', grito: '¡Jaque a ti!', ataque: 'embiste', dano: 3.5, efecto: 'aturde', color: 0xfaf6ea, voz: 440 },
  tiriton: { nombre: 'Copo, la foca', texto: 'Escupe una bola de nieve que aturde', grito: '¡Ark, ark!', ataque: 'lanza', dano: 3.5, efecto: 'aturde', color: 0xf4f8ff, voz: 280 },
  remiendo: { nombre: 'Retal, el ratón', texto: 'Muerde con dientes de botón y te cura', grito: '¡Ñic, ñic!', ataque: 'embiste', dano: 4, efecto: 'cura', color: 0xe6c79a, voz: 1600 },
  vidriera: { nombre: 'Prisma, la libélula', texto: 'Lanza un arcoíris que aturde', grito: '¡Cling!', ataque: 'lanza', vuela: true, dano: 3.5, efecto: 'aturde', color: 0xb99aff, voz: 1450 },
  pliegue: { nombre: 'Kami, el zorro de papel', texto: 'Se hace avión y se lanza en picado', grito: '¡Fiuuu!', ataque: 'picado', vuela: false, dano: 3.5, efecto: 'levanta', color: 0xd8262f, voz: 1150 },
  cirio: { nombre: 'Chispa, la polilla', texto: 'Se lanza ardiendo y te da energía', grito: '¡Frrr!', ataque: 'embiste', vuela: true, dano: 3.5, efecto: 'energia', color: 0xffc62e, voz: 1300 },
  azogue: { nombre: 'Gota, el gatito líquido', texto: 'Se escurre entre los pies y empuja', grito: '¡Miaublup!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'empuja', color: 0xc9d4f0, voz: 980 },
  calambre: { nombre: 'Enchufe, la serpiente', texto: 'Muerde con las clavijas y da calambre', grito: '¡Bzzz!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0xff2f9e, voz: 760 },
  antifaz: { nombre: 'Mueca, la máscara araña', texto: 'Cambia de cara según vaya la pelea', grito: '¡Jijiji!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'levanta', color: 0x7b3fd0, voz: 1050 },
  eclipse: { nombre: 'Cometa, el perrito', texto: 'Da vueltas a tu alrededor y embiste ardiendo', grito: '¡Guau!', ataque: 'embiste', vuela: true, dano: 3.5, efecto: 'empuja', color: 0xff7a1f, voz: 620 },
  pesadilla: { nombre: 'Coco, la sombra peluda', texto: 'Sale de debajo de su camita y te muerde los pies', grito: '¡Uuuh!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0x6a45c8, voz: 340 },
  error: { nombre: 'Bicho, el escarabajo', texto: 'Se come trocitos del suelo y de tu rival', grito: '¡Krrk!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0x2fe0ff, voz: 1300 },
  bestia: { nombre: 'Colmillo, el cachorro', texto: 'Se le ha roto la cadenita y muerde todo lo que ve', grito: '¡Grrr!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0x2a2438, voz: 480 },
  jefe: { nombre: 'Llavín, el cofre', texto: 'Parece un premio, pero muerde', grito: '¡Clac, clac!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0x9a5f34, voz: 620 },
  dragon: { nombre: 'Ascua, la lagartija', texto: 'Estornuda fuego y se asusta sola', grito: '¡A… achís!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0xd8432e, voz: 1050 },
  golem: { nombre: 'Guijarro, la piedrecita', texto: 'Lleva un cubo de sombrero y cree que es altísimo', grito: '¡Toc!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'aturde', color: 0x9693a4, voz: 300 },
  arana: { nombre: 'Puntilla, la arañita', texto: 'Baja colgada de su hilo y te pone la zancadilla', grito: '¡Con permiso!', ataque: 'picado', vuela: true, dano: 3.5, efecto: 'aturde', color: 0x8a3fd0, voz: 1250 },
  mimico: { nombre: 'Joyerito, la cajita de música', texto: 'La bailarina da vueltas… y muerde', grito: '¡Clin, clan, ñam!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'empuja', color: 0xff8ab8, voz: 1500 },
  enterrador: { nombre: 'Bisagra, la puertecita', texto: 'Se abre y sale un bicho distinto cada vez', grito: '¡Ñiiic… pum!', ataque: 'lanza', vuela: false, dano: 3.5, efecto: 'energia', color: 0x7a5cff, voz: 520 },
  tresmuertes: { nombre: 'Carroñas, el buitre', texto: 'Lleva sombrero y espera a que alguien se caiga', grito: '¡Craaac!', ataque: 'picado', vuela: true, dano: 4, efecto: 'cura', color: 0xb8323e, voz: 300 },
  cuervo: { nombre: 'Pío Pío Primero', texto: 'Aún no ha salido del huevo y ya manda', grito: '¡PÍO!', ataque: 'embiste', vuela: false, dano: 3.5, efecto: 'energia', color: 0xf0b63c, voz: 900 },
  viboras: { nombre: 'Siseo, la culebrilla', texto: 'Es miope: si no se pone las gafas, muerde la maceta', grito: '¡Ssssí!', ataque: 'embiste', vuela: false, dano: 4, efecto: 'aturde', color: 0x6cc04a, voz: 700 },
  kraken: { nombre: 'Farolillo, el pez abisal', texto: 'Feísimo. Va en su bolsa de agua, con patas', grito: '¡Blub!', ataque: 'embiste', vuela: false, dano: 4, efecto: 'empuja', color: 0x1f7fb8, voz: 260 },
  caido: { nombre: 'Plumón, el angelito malo', texto: 'Gordito y con cuernos. Se cree malísimo', grito: '¡Soy el mal!', ataque: 'embiste', vuela: true, dano: 4, efecto: 'empuja', color: 0xff4a2a, voz: 620 },
  sinsol: { nombre: 'Mosquito, el murciélago', texto: 'Gordito. Solo bebe batidos', grito: '¡Sluuurp!', ataque: 'embiste', vuela: true, dano: 4, efecto: 'empuja', color: 0xc4182f, voz: 700 },
  tajo: { nombre: 'Navajita, el cuchillo', texto: 'Tiene patas y se cree espada', grito: '¡Chas!', ataque: 'embiste', vuela: false, dano: 4, efecto: 'empuja', color: 0xff2f45, voz: 880 },
  bufon: { nombre: 'Risitas, la caja', texto: 'Nunca sabes cuándo se va a abrir', grito: '¡Sorpresa!', ataque: 'embiste', vuela: false, dano: 4, efecto: 'empuja', color: 0xe0264b, voz: 760 },
  ciro: { nombre: 'Coronita', texto: 'Una corona con patas, y muerde', grito: '¡Ñam real!', ataque: 'embiste', vuela: false, dano: 9, efecto: 'aturde', rapidez: 15, color: 0xffc93f, voz: 900 },
  'ciro-chispa': { nombre: 'Chispa, el dragón de oro', texto: 'Se lanza en picado, y te cura', grito: '¡Raaaur!', ataque: 'picado', vuela: true, dano: 10, efecto: 'cura', rapidez: 15, color: 0xffc93f, voz: 420 },
  'ciro-nova': { nombre: 'Nova, la estrella viva', texto: 'Dispara luz y te carga la energía', grito: '¡Ping!', ataque: 'lanza', vuela: true, dano: 10, efecto: 'energia', color: 0x7fe9ff, voz: 1200 },
};

/** Su parte en el combate, sin gráficos. Mira siempre hacia `dir`. */
export class Mascota {
  readonly ficha: FichaMascota;
  x = 0;
  y = 0;
  dir = 1;
  /** Lo rápido que va, para mover patas y alas. */
  vx = 0;
  fase: 'sigue' | 'avisa' | 'ataca' = 'sigue';
  t = 0;
  espera = PRIMERO;
  /** Segundos que le quedan dentro del agujero de Eclipse. */
  fuera = 0;
  /** Por dónde va de su órbita (solo Cometa). */
  vuelta = 0;
  disparo: { x: number; y: number; dir: number; t: number } | null = null;
  /** Contadores para sonidos. */
  gritos = 0;
  aciertos = 0;

  constructor(readonly id: string, readonly dueno: Luchador) {
    this.ficha = MASCOTAS[id];
    this.colocarse();
  }

  private get rapidez() { return this.ficha.rapidez ?? 11; }

  /** Miga y Martes ya van pegados a sus dueños: la suya se pone un poco más atrás. */
  private get sitio() {
    if (this.id === 'eclipse') return { x: this.dueno.x + Math.cos(this.vuelta) * 1.9, y: this.dueno.y + 1 + Math.sin(this.vuelta) * 0.35 };
    const { miga, gato } = this.dueno.ficha.aspecto;
    return { x: this.dueno.x - this.dueno.mira * (miga !== undefined || gato !== undefined ? 1.8 : 1.25), y: this.dueno.y + (this.ficha.vuela ? 1.5 : 0) };
  }

  /** Al empezar cada ronda. */
  colocarse() {
    Object.assign(this, this.sitio, { fase: 'sigue', t: 0, vx: 0, espera: PRIMERO, disparo: null, dir: this.dueno.mira, fuera: 0 });
  }

  /** La ronda ya está decidida: a celebrarlo. */
  parar() {
    this.fase = 'sigue';
    this.disparo = null;
    this.espera = Infinity;
  }

  paso(): Golpe | null {
    const l = this.dueno;
    const e = l.objetivo;
    const antes = this.x;
    let golpe: Golpe | null = null;
    this.vuelta += PASO * 2.6;
    if (this.fuera > 0) {
      this.fuera -= PASO;
      this.vx = 0;
      return null;
    }
    this.t += PASO;
    if (this.disparo) {
      const d = this.disparo;
      d.t += PASO;
      d.x += d.dir * 11 * PASO;
      d.y += (e.y + 0.9 - d.y) * 0.06;
      if (d.t > 1.4) this.disparo = null;
      else if (this.toca(e, d.x, d.y)) {
        golpe = this.pegar(e, d.x - d.dir);
        this.disparo = null;
      }
    }
    if (this.fase === 'sigue') {
      const s = this.sitio;
      this.x += (s.x - this.x) * 0.09;
      if (this.ficha.vuela || l.enSuelo) this.y += (s.y - this.y) * 0.12;
      if (Math.abs(this.x - antes) < 0.01) this.dir = l.mira;
      this.espera -= PASO;
      if (this.espera <= 0 && l.estado !== 'ko' && !e.intocable && Math.abs(e.x - this.x) < 9) {
        this.fase = 'avisa';
        this.t = 0;
        this.gritos++;
      }
    } else if (this.fase === 'avisa') {
      this.dir = Math.sign(e.x - this.x) || 1;
      if (this.t >= AVISO) {
        this.t = 0;
        if (this.ficha.ataque === 'lanza') {
          this.disparo = { x: this.x + this.dir * 0.4, y: this.y + 0.45, dir: this.dir, t: 0 };
          this.volver();
        } else this.fase = 'ataca';
      }
    } else {
      const dx = e.x - this.x;
      this.dir = Math.sign(dx) || this.dir;
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.rapidez * PASO);
      this.y += (e.y + (this.ficha.ataque === 'picado' ? 0.7 : 0) - this.y) * 0.14;
      if (this.toca(e, this.x, this.y + 0.5)) {
        golpe = this.pegar(e, this.x - this.dir);
        this.volver();
      } else if (this.t > 14.3 / this.rapidez) this.volver();
    }
    if (l.estado === 'ko') {
      this.disparo = null;
      if (this.fase !== 'sigue') this.volver();
    }
    this.vx = (this.x - antes) / PASO;
    if (this.fase !== 'avisa' && Math.abs(this.vx) > 0.6) this.dir = Math.sign(this.vx);
    return golpe;
  }

  private volver() {
    this.fase = 'sigue';
    this.t = 0;
    this.espera = CADA;
  }

  private toca(e: Luchador, x: number, y: number) {
    return !e.intocable && Math.abs(e.x - x) < 0.7 && Math.abs(e.y + 0.9 - y) < 1.2;
  }

  private pegar(e: Luchador, origenX: number) {
    const l = this.dueno;
    const { dano, efecto } = this.ficha;
    // Pega igual de fuerte sea quien sea su dueño (6 es lo que quita un puñetazo).
    l.deMascota = true;
    const g = e.recibir('punetazo', l, origenX, dano / (6 * l.ficha.fuerza));
    l.deMascota = false;
    if (g.bloqueado || g.ko || l.estado === 'ko') return g;
    this.aciertos++;
    if (efecto === 'cura') l.vida = Math.min(100, l.vida + 3);
    else if (efecto === 'energia') l.energia = Math.min(100, l.energia + 10);
    else if (e.estado === 'aturdido') {
      if (efecto === 'empuja') e.vx = g.direccion * 8;
      else if (efecto === 'levanta') e.vy = 7;
      else e.aturdimiento += this.rapidez < 6 ? 0.6 : 0.25;
    }
    return g;
  }
}
