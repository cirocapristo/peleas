/** Todos contra todos visto desde arriba: reglas, bots y golpes. Sin gráficos. x hacia la derecha y z hacia abajo. */
import type { Personaje } from '../personajes';
import { estiloDe, type Castigo, type Estilo } from './estilos';
import { LADO, MITAD, celdaDe, centro, indice, levantar, type MapaArena, type Suelo } from './mapas';

export const PASO = 1 / 60;
export const MUNICION = 3;
const RECARGA = 1.25;
const RADIO = 0.55;
export const RADIO_CAIDA = 2.4;
/** A esta distancia se ve a quien está escondido en un arbusto. */
const VER_MATA = 3.2;
const NUBE_EMPIEZA = 18;
const NUBE_TARDA = 85;
export const CADA_MASCOTA = 7;

export interface Mando { mx: number; mz: number; /** Hacia dónde apunta. */ ax: number; az: number; /** Distancia a la que apunta, para lo que cae. */ lejos: number; ataca: boolean; ulti: boolean }
export const mandoVacio = (): Mando => ({ mx: 0, mz: 0, ax: 0, az: 1, lejos: 8, ataca: false, ulti: false });

export interface Tiro {
  de: Jugador; x: number; z: number; dx: number; dz: number; v: number; r: number; queda: number; total: number; dano: number; castigo: Castigo;
  /** 0: su objeto. 1: el de la ulti. 2: el de la mascota. */
  m: 0 | 1 | 2; esc: number; t: number; pegados: Set<object>;
  atraviesa?: boolean; muros?: boolean; busca?: Jugador; vuelve?: boolean; volviendo?: boolean;
  /** Los que caen: salen de aquí y llegan a x,z cuando t = tarda. */
  cae?: { ox: number; oz: number; tarda: number };
}
export interface Caja { x: number; z: number; celda: number; vida: number; golpe: number }
export interface Estrella { x: number; z: number; t: number }
export type Suceso =
  | { tipo: 'golpe'; x: number; z: number; a: Jugador; de: Jugador | null; dano: number }
  | { tipo: 'tiro' | 'ulti'; x: number; z: number; de: Jugador }
  | { tipo: 'zona'; x: number; z: number; r: number; de: Jugador }
  | { tipo: 'cae'; x: number; z: number; a: Jugador; de: Jugador | null }
  | { tipo: 'caja' | 'estrella' | 'choca'; x: number; z: number };

export class Jugador {
  x = 0; z = 0; vx = 0; vz = 0;
  /** Hacia dónde mira: 0 es hacia abajo (z positiva). */
  giro = 0;
  vida: number; tope: number;
  municion = MUNICION; carga = 0; espera = 0;
  estrellas = 0;
  /** Segundos desde que atacó (para la animación) y desde el último golpe, dado o recibido. */
  pego = 9; tranquilo = 9; visto = 9;
  frenado = 0; aturdido = 0; ardiendo = 0; quien: Jugador | null = null;
  gigante = 0; escudo = 2;
  empuje = { x: 0, z: 0 };
  salto: { ox: number; oz: number; x: number; z: number; t: number } | null = null;
  rafaga: { n: number; t: number; ax: number; az: number } | null = null;
  vivo = true; puesto = 0; bajas = 0;
  mascota: string | null = null; esperaMascota = 4; ataqueMascota = 9;
  oculto = false;
  mando = mandoVacio();
  /** Lo que piensa el bot. */
  plan = { t: Math.random() * 0.4, camino: [] as number[], blanco: null as Jugador | Caja | null, dispara: 0, lado: Math.random() < 0.5 ? 1 : -1, error: 0 };
  readonly estilo: Estilo;
  constructor(readonly ficha: Personaje, readonly equipo: number, readonly bot: boolean, readonly n: number) {
    this.estilo = estiloDe(ficha);
    this.tope = this.vida = Math.round(100 * (0.55 + 0.45 * (ficha.aguante ?? 1)) * (this.estilo.forma === 'punos' ? 1.15 : 1));
  }
  get fuerza() { return (0.7 + 0.3 * this.ficha.fuerza) * (1 + this.estrellas * 0.1) * (this.gigante > 0 ? 1.3 : 1); }
  get rapidez() { return 5.4 * (0.6 + 0.4 * this.ficha.velocidad) * (this.estilo.forma === 'punos' ? 1.12 : 1) * (this.frenado > 0 ? 0.55 : 1) * (this.gigante > 0 ? 1.12 : 1); }
}

const hipot = Math.hypot;

export class Arena {
  readonly celdas: Suelo[];
  jugadores: Jugador[] = [];
  tiros: Tiro[] = [];
  cajas: Caja[] = [];
  estrellas: Estrella[] = [];
  sucesos: Suceso[] = [];
  t = 0;
  fin = false;
  /** Medio lado del cuadrado sin nube. */
  seguro = MITAD;
  private cajaEn = new Map<number, Caja>();

  /** `equipos`: cada uno con sus luchadores. El primero del primero es quien juega. `nivel` va de 1 a 10. */
  constructor(readonly mapa: MapaArena, equipos: Personaje[][], readonly nivel: number, conBot = false) {
    const t = levantar(mapa);
    this.celdas = t.celdas;
    for (const celda of t.cajas) {
      const c = { x: centro(celda % LADO), z: centro(Math.floor(celda / LADO)), celda, vida: 45, golpe: 9 };
      this.cajas.push(c);
      this.cajaEn.set(celda, c);
    }
    // En dúo, cada pareja sale de una esquina; si no, cada uno de una salida
    const esquinas = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const sueltas = t.salidas.flat().sort(() => Math.random() - 0.5);
    equipos.forEach((fichas, e) => fichas.forEach((f, i) => {
      const j = new Jugador(f, e, conBot || e > 0 || i > 0, this.jugadores.length);
      const s = fichas.length > 1 ? t.salidas[esquinas[e]][0] : sueltas[e];
      // El compañero, en el primer hueco que haya al lado
      const al = i ? [[2, 0], [-2, 0], [0, 2], [0, -2]].find(([dx, dz]) => this.cabe(s.x + dx, s.z + dz)) ?? [0, 0] : [0, 0];
      j.x = s.x + al[0];
      j.z = s.z + al[1];
      j.giro = Math.atan2(-j.x, -j.z);
      j.mando.ax = Math.sin(j.giro);
      j.mando.az = Math.cos(j.giro);
      this.jugadores.push(j);
    }));
  }

  get equiposVivos() { return new Set(this.jugadores.filter((j) => j.vivo).map((j) => j.equipo)).size; }
  get equipos() { return new Set(this.jugadores.map((j) => j.equipo)).size; }
  get nube() { return this.t > NUBE_EMPIEZA; }
  get faltaNube() { return Math.max(0, NUBE_EMPIEZA - this.t); }

  suelo(x: number, z: number): Suelo { return Math.abs(x) >= MITAD || Math.abs(z) >= MITAD ? 'muro' : this.celdas[celdaDe(x, z)]; }
  private tapado(x: number, z: number, agua: boolean) {
    const s = this.suelo(x, z);
    return s === 'muro' || (agua && s === 'agua') || this.cajaEn.has(celdaDe(x, z));
  }
  cabe(x: number, z: number, r = RADIO) {
    return !this.tapado(x - r, z - r, true) && !this.tapado(x + r, z - r, true) && !this.tapado(x - r, z + r, true) && !this.tapado(x + r, z + r, true);
  }
  /** ¿Hay línea recta sin muros? */
  despejado(ax: number, az: number, bx: number, bz: number) {
    const d = hipot(bx - ax, bz - az);
    for (let i = 0.5; i < d; i += 0.5) if (this.suelo(ax + ((bx - ax) * i) / d, az + ((bz - az) * i) / d) === 'muro') return false;
    return true;
  }
  /** En los arbustos no se te ve, salvo de cerca o si acabas de atacar. */
  ve(yo: Jugador, otro: Jugador) {
    if (yo.equipo === otro.equipo || !otro.oculto) return true;
    return hipot(yo.x - otro.x, yo.z - otro.z) < VER_MATA;
  }

  private mover(j: Jugador, dx: number, dz: number) {
    if (this.cabe(j.x + dx, j.z)) j.x += dx;
    if (this.cabe(j.x, j.z + dz)) j.z += dz;
  }

  paso() {
    if (this.fin) return;
    this.t += PASO;
    const k = Math.max(0, this.t - NUBE_EMPIEZA) / NUBE_TARDA;
    this.seguro = Math.max(0, MITAD * (1 - k * 0.9) - Math.max(0, k - 1) * MITAD * 0.6);
    for (const j of this.jugadores) if (j.vivo) this.pasoJugador(j);
    for (const t of this.tiros) this.pasoTiro(t);
    this.tiros = this.tiros.filter((t) => t.queda > 0);
    for (const e of this.estrellas) {
      e.t += PASO;
      const j = e.t > 0.35 ? this.jugadores.find((x) => x.vivo && hipot(x.x - e.x, x.z - e.z) < 1.3) : undefined;
      if (!j) continue;
      e.t = -1;
      j.estrellas++;
      j.tope += 8;
      j.vida += 8;
      this.sucesos.push({ tipo: 'estrella', x: e.x, z: e.z });
    }
    this.estrellas = this.estrellas.filter((e) => e.t >= 0);
    for (const c of this.cajas) c.golpe += PASO;
    this.contar();
  }

  /** Quien cae se queda con el puesto que tocaba; si caen a la vez los últimos, gana quien aguantó con más vida. */
  private contar() {
    const caidos = this.jugadores.filter((j) => j.vivo && j.vida <= 0);
    if (!caidos.length) return;
    if (caidos.length === this.jugadores.filter((j) => j.vivo).length) caidos.sort((a, b) => a.vida - b.vida).pop()!.vida = 1;
    for (const j of caidos) {
      if (j.vida > 0) continue;
      j.vivo = false;
      j.vida = 0;
      if (j.quien) j.quien.bajas++;
      this.sucesos.push({ tipo: 'cae', x: j.x, z: j.z, a: j, de: j.quien });
      // Suelta sus estrellas, y siempre una por lo menos
      for (let i = 0; i < Math.min(4, 1 + Math.floor(j.estrellas / 2)); i++) this.soltar(j.x + Math.cos(i * 1.6) * 0.8 * (i ? 1 : 0), j.z + Math.sin(i * 1.6) * 0.8 * (i ? 1 : 0));
      if (!this.jugadores.some((x) => x.vivo && x.equipo === j.equipo)) for (const x of this.jugadores) if (x.equipo === j.equipo) x.puesto = this.equiposVivos + 1;
    }
    if (this.equiposVivos > 1) return;
    this.fin = true;
    const gana = this.jugadores.find((j) => j.vivo)!.equipo;
    for (const j of this.jugadores) if (j.equipo === gana) j.puesto = 1;
  }

  private soltar(x: number, z: number) { this.estrellas.push({ x: this.suelo(x, z) === 'libre' ? x : centro(indice(x)), z, t: 0 }); }

  private pasoJugador(j: Jugador) {
    for (const c of ['frenado', 'aturdido', 'gigante', 'escudo', 'espera'] as const) j[c] = Math.max(0, j[c] - PASO);
    for (const c of ['pego', 'tranquilo', 'visto', 'ataqueMascota'] as const) j[c] += PASO;
    j.oculto = this.suelo(j.x, j.z) === 'mata' && j.visto > 1.1;
    if (j.municion < MUNICION) j.municion = Math.min(MUNICION, j.municion + PASO / RECARGA);
    // Sin pelear un rato, la vida vuelve
    if (j.tranquilo > 3) j.vida = Math.min(j.tope, j.vida + j.tope * 0.11 * PASO);
    if (j.ardiendo > 0) { j.ardiendo -= PASO; j.vida -= 4 * PASO; }
    if (Math.max(Math.abs(j.x), Math.abs(j.z)) > this.seguro) {
      j.vida -= (7 + Math.max(0, this.t - NUBE_EMPIEZA) * 0.13) * PASO;
      j.tranquilo = Math.min(j.tranquilo, 1.5);
    }
    if (j.salto) {
      const s = j.salto;
      s.t += PASO / 0.55;
      j.x = s.ox + (s.x - s.ox) * Math.min(1, s.t);
      j.z = s.oz + (s.z - s.oz) * Math.min(1, s.t);
      if (s.t >= 1) { j.salto = null; this.estallar(j, j.x, j.z, 3.4, 42, j.estilo.castigoUlti || 'aturde'); }
      return;
    }
    if (j.bot) this.pensar(j);
    const m = j.mando;
    const largo = hipot(m.mx, m.mz);
    const v = j.aturdido > 0 ? 0 : j.rapidez * Math.min(1, largo);
    const k = 1 - Math.exp(-PASO * 16);
    j.vx += ((largo ? (m.mx / largo) * v : 0) - j.vx) * k;
    j.vz += ((largo ? (m.mz / largo) * v : 0) - j.vz) * k;
    this.mover(j, (j.vx + j.empuje.x) * PASO, (j.vz + j.empuje.z) * PASO);
    j.empuje.x *= Math.exp(-PASO * 7);
    j.empuje.z *= Math.exp(-PASO * 7);
    if (j.aturdido > 0) return;
    j.giro = Math.atan2(m.ax, m.az);
    if (j.rafaga) {
      const r = j.rafaga;
      r.t -= PASO;
      if (r.t <= 0) {
        this.tirar(j, r.ax, r.az, { esc: 0.6 });
        r.t = 0.09;
        if (--r.n <= 0) j.rafaga = null;
      }
    }
    if (m.ulti && j.carga >= 100) this.ulti(j);
    else if (m.ataca && j.municion >= 1 && j.espera <= 0 && !j.rafaga) this.atacar(j);
    if (!j.mascota) return;
    j.esperaMascota -= PASO;
    if (j.esperaMascota > 0) return;
    const e = this.cercano(j, 9);
    if (!e) return;
    j.esperaMascota = CADA_MASCOTA;
    j.ataqueMascota = 0;
    const d = hipot(e.x - j.x, e.z - j.z) || 1;
    this.tirar(j, (e.x - j.x) / d, (e.z - j.z) / d, { m: 2, dano: 9, v: 12, queda: 14, busca: e, castigo: '', esc: 1 });
  }

  /** El rival a la vista más cercano. */
  cercano(j: Jugador, max: number) {
    let mejor: Jugador | undefined;
    let d = max;
    for (const e of this.jugadores) {
      if (!e.vivo || e.equipo === j.equipo || !this.ve(j, e)) continue;
      const x = hipot(e.x - j.x, e.z - j.z);
      if (x < d) { d = x; mejor = e; }
    }
    return mejor;
  }

  private tirar(j: Jugador, ax: number, az: number, mas: Partial<Tiro> = {}) {
    const a = j.estilo.ataque;
    this.tiros.push({ de: j, x: j.x + ax * 0.5, z: j.z + az * 0.5, dx: ax, dz: az, v: a.v, r: a.r, queda: mas.queda ?? a.alcance, total: mas.queda ?? a.alcance, dano: a.dano, castigo: j.estilo.castigo, m: 0, esc: 0.85, t: 0, pegados: new Set(), ...mas });
  }

  /** Tira algo por el aire hasta un punto. */
  private bombear(j: Jugador, x: number, z: number, r: number, dano: number, castigo: Castigo, m: 0 | 1, esc: number, tarda = 0.65) {
    this.tirar(j, 0, 1, { x, z, r, dano, castigo, m, esc, queda: 1, cae: { ox: j.x, oz: j.z, tarda } });
  }

  private atacar(j: Jugador) {
    const { ax, az } = j.mando;
    const a = j.estilo.ataque;
    j.municion -= 1;
    j.espera = j.estilo.forma === 'punos' ? 0.32 : 0.4;
    j.pego = j.tranquilo = j.visto = 0;
    j.escudo = 0;
    this.sucesos.push({ tipo: 'tiro', x: j.x, z: j.z, de: j });
    switch (j.estilo.forma) {
      case 'abanico': for (let i = -2; i <= 2; i++) { const g = Math.atan2(ax, az) + i * 0.15; this.tirar(j, Math.sin(g), Math.cos(g), { esc: 0.6 }); } break;
      case 'rafaga': j.rafaga = { n: 4, t: 0, ax, az }; break;
      case 'bomba': { const d = Math.max(1.5, Math.min(a.alcance, j.mando.lejos)); this.bombear(j, j.x + ax * d, j.z + az * d, a.r, a.dano, j.estilo.castigo, 0, 0.95); break; }
      case 'busca': this.tirar(j, ax, az, { busca: this.enCono(j, a.alcance, 0.7) }); break;
      case 'bumeran': this.tirar(j, ax, az, { vuelve: true, atraviesa: true, queda: a.alcance }); break;
      case 'ola': this.tirar(j, ax, az, { atraviesa: true, esc: 1.5 }); break;
      case 'punos': {
        j.empuje.x += ax * 9;
        j.empuje.z += az * 9;
        for (const e of this.jugadores) if (e.vivo && e.equipo !== j.equipo && this.enfrente(j, e.x, e.z, a.alcance)) this.golpear(j, e, a.dano, j.estilo.castigo, ax, az);
        for (const c of [...this.cajas]) if (this.enfrente(j, c.x, c.z, a.alcance + 0.8)) this.romper(c, a.dano * j.fuerza);
        break;
      }
      default: this.tirar(j, ax, az, { esc: 1 });
    }
  }

  private enfrente(j: Jugador, x: number, z: number, max: number) {
    const dx = x - j.x;
    const dz = z - j.z;
    const d = hipot(dx, dz);
    return d < 1 || (d < max && (dx * j.mando.ax + dz * j.mando.az) / d > 0.45 && this.despejado(j.x, j.z, x, z));
  }

  /** El rival a la vista que mejor cae en la mira. */
  enCono(j: Jugador, max: number, ancho: number) {
    let mejor: Jugador | undefined;
    let nota = Math.cos(ancho);
    for (const e of this.jugadores) {
      if (!e.vivo || e.equipo === j.equipo || !this.ve(j, e)) continue;
      const d = hipot(e.x - j.x, e.z - j.z) || 1;
      const c = ((e.x - j.x) * j.mando.ax + (e.z - j.z) * j.mando.az) / d;
      if (d < max && c > nota) { nota = c; mejor = e; }
    }
    return mejor;
  }

  private ulti(j: Jugador) {
    const { ax, az } = j.mando;
    const cas = j.estilo.castigoUlti;
    j.carga = 0;
    j.pego = j.tranquilo = j.visto = 0;
    this.sucesos.push({ tipo: 'ulti', x: j.x, z: j.z, de: j });
    const d = Math.max(2, Math.min(13, j.mando.lejos));
    const tx = j.x + ax * d;
    const tz = j.z + az * d;
    switch (j.estilo.ulti) {
      case 'lluvia': for (let i = 0; i < 9; i++) { const a = i * 2.4; const l = i ? 1 + Math.sqrt(i) * 1.05 : 0; this.bombear(j, tx + Math.cos(a) * l, tz + Math.sin(a) * l, 1.9, 15, cas, 1, 1.1, 0.55 + i * 0.11); } break;
      case 'terremoto': this.estallar(j, j.x, j.z, 5.8, 54, cas || 'aturde'); break;
      case 'gigante': j.gigante = 4.5; j.vida = Math.min(j.tope, j.vida + j.tope * 0.18); break;
      case 'canon': this.tirar(j, ax, az, { m: 1, v: 15, r: 1.5, dano: 46, queda: 24, atraviesa: true, muros: true, castigo: cas || 'empuja', esc: 2.4 }); break;
      case 'tropa': for (let i = 0; i < 7; i++) { const g = Math.atan2(ax, az) + (i - 3) * 0.45; this.tirar(j, Math.sin(g), Math.cos(g), { m: 1, v: 10.5, r: 0.5, dano: 13, queda: 20, castigo: cas, busca: this.enCono(j, 18, 1.6) ?? this.cercano(j, 18), esc: 0.9 }); } break;
      case 'salto': {
        // Cae en el sitio libre más cercano a donde apunta
        let l = Math.min(d, 10);
        while (l > 0 && !this.cabe(j.x + ax * l, j.z + az * l)) l -= 0.4;
        j.salto = { ox: j.x, oz: j.z, x: j.x + ax * Math.max(0, l), z: j.z + az * Math.max(0, l), t: 0 };
        j.escudo = 0.6;
      }
    }
  }

  private estallar(j: Jugador, x: number, z: number, r: number, dano: number, castigo: Castigo) {
    this.sucesos.push({ tipo: 'zona', x, z, r, de: j });
    for (const e of this.jugadores) {
      const d = hipot(e.x - x, e.z - z);
      if (e.vivo && e.equipo !== j.equipo && !e.salto && d < r + 0.4) this.golpear(j, e, dano, castigo, (e.x - x) / (d || 1), (e.z - z) / (d || 1));
    }
    for (const c of [...this.cajas]) if (hipot(c.x - x, c.z - z) < r + 0.8) this.romper(c, dano * j.fuerza);
  }

  private golpear(de: Jugador, a: Jugador, dano: number, castigo: Castigo, dx: number, dz: number) {
    if (!a.vivo || a.escudo > 0 || a.salto) return;
    // Los rivales flojos también pegan más flojo
    const quita = dano * 0.42 * de.fuerza * (de.bot && de.equipo ? 0.62 + this.nivel * 0.038 : 1) * (a.gigante > 0 ? 0.6 : 1);
    a.vida -= quita;
    a.quien = de;
    a.tranquilo = a.visto = 0;
    de.tranquilo = 0;
    de.carga = Math.min(100, de.carga + quita * 1.9);
    if (castigo === 'frena') a.frenado = 1.6;
    else if (castigo === 'aturde') a.aturdido = Math.max(a.aturdido, dano > 25 ? 0.8 : 0.25);
    else if (castigo === 'empuja') { a.empuje.x += dx * 11; a.empuje.z += dz * 11; }
    else if (castigo === 'atrae') { a.empuje.x -= dx * 7; a.empuje.z -= dz * 7; }
    else if (castigo === 'quema') a.ardiendo = 2;
    else if (castigo === 'cura') de.vida = Math.min(de.tope, de.vida + quita * 0.35);
    this.sucesos.push({ tipo: 'golpe', x: a.x, z: a.z, a, de, dano: quita });
  }

  private romper(c: Caja, dano: number) {
    c.vida -= dano;
    c.golpe = 0;
    if (c.vida > 0) return void this.sucesos.push({ tipo: 'choca', x: c.x, z: c.z });
    this.cajas = this.cajas.filter((x) => x !== c);
    this.cajaEn.delete(c.celda);
    this.estrellas.push({ x: c.x, z: c.z, t: 0 });
    this.sucesos.push({ tipo: 'caja', x: c.x, z: c.z });
  }

  private pasoTiro(q: Tiro) {
    q.t += PASO;
    if (q.cae) {
      if (q.t < q.cae.tarda) return;
      q.queda = 0;
      this.estallar(q.de, q.x, q.z, q.r, q.dano, q.castigo);
      return;
    }
    if (q.busca?.vivo && this.ve(q.de, q.busca)) {
      const d = hipot(q.busca.x - q.x, q.busca.z - q.z) || 1;
      const g = q.m === 2 ? 0.2 : 0.055;
      q.dx += ((q.busca.x - q.x) / d - q.dx) * g;
      q.dz += ((q.busca.z - q.z) / d - q.dz) * g;
      const l = hipot(q.dx, q.dz) || 1;
      q.dx /= l;
      q.dz /= l;
    }
    if (q.volviendo) {
      const d = hipot(q.de.x - q.x, q.de.z - q.z);
      if (d < 0.9 || !q.de.vivo || q.t > 4) { q.queda = 0; return; }
      q.dx = (q.de.x - q.x) / d;
      q.dz = (q.de.z - q.z) / d;
    }
    const l = q.v * PASO;
    q.x += q.dx * l;
    q.z += q.dz * l;
    if (!q.volviendo) q.queda -= l;
    const regresa = () => { q.volviendo = true; q.queda = 1; q.pegados.clear(); };
    if (q.vuelve && !q.volviendo && q.queda <= 0) regresa();
    const caja = this.cajaEn.get(celdaDe(q.x, q.z));
    if (caja && !q.pegados.has(caja)) {
      q.pegados.add(caja);
      this.romper(caja, q.dano * q.de.fuerza);
      if (!q.atraviesa) { q.queda = 0; return; }
    }
    const fuera = Math.abs(q.x) >= MITAD || Math.abs(q.z) >= MITAD;
    if (fuera || (!q.muros && !q.volviendo && this.suelo(q.x, q.z) === 'muro')) {
      if (q.vuelve && !q.volviendo) regresa();
      else if (!q.volviendo) { q.queda = 0; this.sucesos.push({ tipo: 'choca', x: q.x, z: q.z }); return; }
    }
    for (const e of this.jugadores) {
      if (!e.vivo || e.equipo === q.de.equipo || e.salto || q.pegados.has(e) || hipot(e.x - q.x, e.z - q.z) > q.r + RADIO + (e.gigante > 0 ? 0.35 : 0)) continue;
      q.pegados.add(e);
      this.golpear(q.de, e, q.dano, q.castigo, q.dx, q.dz);
      if (!q.atraviesa) { q.queda = 0; return; }
    }
  }

  // ---------- Bots ----------

  /** Camino por celdas, en anchura. Evita la nube. */
  private camino(j: Jugador, tx: number, tz: number) {
    const de = celdaDe(j.x, j.z);
    const a = celdaDe(Math.max(1 - MITAD, Math.min(MITAD - 1, tx)), Math.max(1 - MITAD, Math.min(MITAD - 1, tz)));
    const antes = new Int32Array(LADO * LADO).fill(-1);
    antes[de] = de;
    const cola = [de];
    let cerca = de;
    let mejor = Infinity;
    const [ac, af] = [a % LADO, Math.floor(a / LADO)];
    for (let i = 0; i < cola.length; i++) {
      const n = cola[i];
      const [c, f] = [n % LADO, Math.floor(n / LADO)];
      const d = Math.abs(c - ac) + Math.abs(f - af);
      if (d < mejor) { mejor = d; cerca = n; }
      if (n === a) break;
      for (const [dc, df] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [c2, f2] = [c + dc, f + df];
        const m = f2 * LADO + c2;
        if (c2 < 0 || f2 < 0 || c2 >= LADO || f2 >= LADO || antes[m] >= 0 || this.celdas[m] === 'muro' || this.celdas[m] === 'agua' || this.cajaEn.has(m)) continue;
        antes[m] = n;
        cola.push(m);
      }
    }
    const camino: number[] = [];
    for (let n = cerca; n !== de; n = antes[n]) camino.push(n);
    return camino.reverse();
  }

  private pensar(j: Jugador) {
    const p = j.plan;
    const m = j.mando;
    const a = j.estilo.ataque;
    m.ataca = m.ulti = false;
    p.t -= PASO;
    p.dispara -= PASO;
    const enPeligro = (x: number, z: number, margen: number) => Math.max(Math.abs(x), Math.abs(z)) > this.seguro - margen;
    const e = this.cercano(j, 13);
    const amigo = this.jugadores.find((x) => x.vivo && x !== j && x.equipo === j.equipo);
    if (p.t <= 0) {
      p.t = 0.35 + Math.random() * 0.25;
      if (Math.random() < 0.3) p.lado *= -1;
      p.error = (Math.random() - 0.5) * 2 * (0.42 - this.nivel * 0.036);
      p.blanco = e ?? null;
      const azar = () => (Math.random() * 2 - 1) * Math.max(1, Math.min(this.seguro - 3, 20));
      let meta: { x: number; z: number } | null = null;
      if (enPeligro(j.x, j.z, 2)) meta = { x: j.x * 0.4, z: j.z * 0.4 };
      else {
        const dE = e ? hipot(e.x - j.x, e.z - j.z) : 99;
        const huye = e && j.vida < j.tope * 0.3 && e.vida > j.vida && this.equiposVivos > 2;
        const estrella = this.estrellas.filter((s) => !enPeligro(s.x, s.z, 1)).sort((s, t) => hipot(s.x - j.x, s.z - j.z) - hipot(t.x - j.x, t.z - j.z))[0];
        const caja = this.cajas.filter((c) => !enPeligro(c.x, c.z, 2)).sort((s, t) => hipot(s.x - j.x, s.z - j.z) - hipot(t.x - j.x, t.z - j.z))[0];
        if (huye) meta = { x: j.x + (j.x - e.x) * 2, z: j.z + (j.z - e.z) * 2 };
        else if (estrella && hipot(estrella.x - j.x, estrella.z - j.z) < Math.min(9, dE)) meta = estrella;
        else if (e && (dE > a.alcance * 0.75 || !this.despejado(j.x, j.z, e.x, e.z))) meta = e;
        else if (e) {
          // A buena distancia: se mueve de lado para que no le den
          const s = p.lado * 3;
          const quiere = j.estilo.forma === 'punos' ? 0.5 : 0.55;
          const k = (dE - a.alcance * quiere) / (dE || 1);
          meta = { x: j.x + (e.x - j.x) * k + (-(e.z - j.z) / dE) * s, z: j.z + (e.z - j.z) * k + ((e.x - j.x) / dE) * s };
        } else if (amigo && hipot(amigo.x - j.x, amigo.z - j.z) > 6) meta = amigo;
        else if (caja && j.estrellas < 4 && hipot(caja.x - j.x, caja.z - j.z) < 16) { meta = caja; p.blanco = caja; }
        else if (!p.camino.length) meta = { x: azar(), z: azar() };
        if (meta && enPeligro(meta.x, meta.z, 1.5)) { const t = Math.max(1, this.seguro - 3); meta = { x: Math.max(-t, Math.min(t, meta.x)), z: Math.max(-t, Math.min(t, meta.z)) }; }
      }
      if (meta) p.camino = this.camino(j, meta.x, meta.z);
    }
    m.mx = m.mz = 0;
    while (p.camino.length) {
      const c = p.camino[0];
      const dx = centro(c % LADO) - j.x;
      const dz = centro(Math.floor(c / LADO)) - j.z;
      if (hipot(dx, dz) < 0.45) { p.camino.shift(); continue; }
      m.mx = dx;
      m.mz = dz;
      break;
    }
    const b = p.blanco;
    const vale = b && (b instanceof Jugador ? b.vivo && this.ve(j, b) : b.vida > 0);
    if (!vale) {
      if (hipot(m.mx, m.mz) > 0.1) { const l = hipot(m.mx, m.mz); m.ax = m.mx / l; m.az = m.mz / l; }
      return;
    }
    // Apunta a donde va a estar
    let bx = b.x;
    let bz = b.z;
    const d0 = hipot(bx - j.x, bz - j.z);
    if (b instanceof Jugador) { const s = (a.v ? d0 / a.v : 0.6) * (this.nivel / 11); bx += b.vx * s; bz += b.vz * s; }
    const g = Math.atan2(bx - j.x, bz - j.z) + p.error;
    m.ax = Math.sin(g);
    m.az = Math.cos(g);
    m.lejos = hipot(bx - j.x, bz - j.z);
    const libre = j.estilo.forma === 'bomba' || this.despejado(j.x, j.z, b.x, b.z);
    if (p.dispara > 0 || !libre) return;
    if (d0 < a.alcance * 0.92 + (b instanceof Jugador ? 0 : 0.8)) { m.ataca = true; p.dispara = 0.35 + Math.random() * (1.5 - this.nivel * 0.12); }
    if (j.carga >= 100 && b instanceof Jugador && d0 < (j.estilo.ulti === 'terremoto' ? 5 : 10)) m.ulti = true;
  }
}
