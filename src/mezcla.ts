/** Motor de los personajes del 13 al 100: cada uno mezcla un poder, un salto, una ulti y una rareza. Sin gráficos. */
import { apoyo, LIMITE, PASO, type Luchador, type TipoAtaque } from './combate';
import type { Sonido } from './sonido';
import { Truco, type Pieza } from './trucos';

export type Efecto = '' | 'aturde' | 'levanta' | 'empuja' | 'atrae' | 'quema' | 'hielo' | 'encoge' | 'cura' | 'energia' | 'lento' | 'reves' | 'mudo' | 'plomo';
/** Lo que les pasa a los mandos de quien lo sufre. */
export type Trastorno = 'lento' | 'mudo' | 'plomo';

export interface Cosa extends Pieza {
  /** 0: el objeto del poder. 1: el de la ulti. */
  m: 0 | 1;
  dura: number;
  esc: number;
  giro: number;
  vGiro: number;
  dano: number;
  tipo: TipoAtaque;
  ef: Efecto;
  /** Segundos entre golpe y golpe; con 0, pega una vez y desaparece; con −1, una vez y sigue. */
  cada: number;
  pegados: Map<Luchador, number>;
  /** Pasa por encima de los bloqueos. */
  rompe: boolean;
  /** Si está, no pega por contacto. */
  inerte: boolean;
  mueve?: (q: Cosa) => boolean | void;
  toca?: (e: Luchador, q: Cosa) => void;
  fin?: (q: Cosa) => void;
}

/** Lo que no es un objeto: rayos, charcos, marcas en el suelo, ondas. */
export interface Trazo { tipo: 'marca' | 'onda' | 'rayo' | 'zona' | 'columna' | 'jaula' | 'marea' | 'escudo'; x: number; y: number; ancho: number; alto: number; t: number; dura: number; dir: number; sigue?: Luchador }

type Hacer = (q: Mezcla, rival: Luchador) => boolean | void;
export type IdPoder = keyof typeof PODERES;
export type IdUlti = keyof typeof ULTIS;
export type IdSalto = keyof typeof SALTOS;
type IdRarezas = 'espejo' | 'vampiro' | 'retoño' | 'tercero' | 'colera' | 'blando' | 'escurridizo' | 'brasas' | 'pila' | 'pringue' | 'chiripon' | 'roca' | 'calentito' | 'ladron' | 'sorpresa' | 'rebote';
export type IdRareza = IdRarezas;

export interface Receta {
  /** Mecánica, qué dice la ayuda y qué le pasa a quien lo recibe. */
  poder: [IdPoder, string, Efecto?];
  salto: [IdSalto, string];
  ulti: [IdUlti, string, Efecto?];
  rareza: IdRareza;
  suena?: Sonido; /** Cuál de sus colores (1 a 9) llevan sus efectos; si no se dice, el 2. */ luz?: number;
}

const tope = (x: number, margen = 0.6) => Math.max(margen - LIMITE, Math.min(LIMITE - margen, x));
const lado = (n: number) => Math.sign(n) || 1;
const azar = () => Math.random();

export class Mezcla extends Truco {
  fijas: Cosa[] = [];
  trazos: Trazo[] = [];
  /** Cosas que pasan mientras dura la ulti, y las que dejan los poderes. */
  tareas: { t: number; dura: number; ulti: boolean; hace: (t: number) => void; fin?: () => void }[] = [];
  /** Golpes dados y recibidos, para las rarezas. */
  dados = 0;
  tomados = 0;
  /** Segundos que le quedan con cada ventaja. */
  furia = 0;
  coraza = 0;
  sinDano = 0;
  private quemados = new Map<Luchador, number>();
  private espera = 0;

  constructor(l: Luchador, readonly receta: Receta) { super(l); }

  get yo() { return this.l; }
  get ayuda(): [string, string] { return [this.receta.poder[1], this.receta.salto[1]]; }

  quiere(rival: Luchador, dist: number, mismaAltura: boolean) {
    const [cerca, lejos, altura] = ALCANCE[this.receta.poder[0]] ?? [0, 8, false];
    return !rival.intocable && this.espera <= 0 && dist >= cerca && dist < lejos && (mismaAltura || !altura);
  }

  poder(rival: Luchador) {
    if (this.espera > 0 || rival.intocable) return false;
    if (PODERES[this.receta.poder[0]](this, rival) === false) return false;
    this.espera = 1.1;
    if (!this.gesto) this.posa('lanza', 0.35);
    this.suena.push(this.receta.suena ?? 'gancho');
    return true;
  }

  salto(rival: Luchador, l: number) { SALTOS[this.receta.salto[0]](this, rival, l); }

  ulti(rival: Luchador) {
    this.l.gritar(this.receta.ulti[1]);
    this.posa('alza', 0.8);
    this.suena.push('tropa');
    ULTIS[this.receta.ulti[0]](this, rival);
  }

  potencia(e: Luchador, tipo: TipoAtaque) { return (this.furia > 0 ? 1.7 : 1) * (RAREZAS[this.receta.rareza].pega?.(this, e, tipo) ?? 1); }
  acierta(e: Luchador, tipo: TipoAtaque) {
    this.dados++;
    RAREZAS[this.receta.rareza].da?.(this, e, tipo);
  }

  aguanta(quita: number, de: Luchador) {
    this.sinDano = 0;
    this.tomados++;
    if (this.coraza > 0) quita *= 0.2;
    if (this.l.entrena === 'muneco') return quita;
    return RAREZAS[this.receta.rareza].sufre?.(this, quita, de) ?? quita;
  }

  limpiar() {
    super.limpiar();
    for (const t of this.tareas) t.fin?.();
    this.fijas = [];
    this.trazos = [];
    this.tareas = [];
    this.quemados.clear();
    this.furia = this.coraza = this.crece = this.espera = 0;
  }

  get ocupado() { return this.piezas.length + this.fijas.length > 0 || this.enUlti; }
  get enUlti() { return this.tareas.some((t) => t.ulti); }
  aviso(mio: boolean) { return this.enUlti ? (mio ? this.receta.ulti[1] : `¡Cuidado! ${this.receta.ulti[1]}`) : ''; }
  get marcador() { return this.receta.rareza === 'colera' && this.l.vida < 50 ? 'furia' : this.coraza > 0 ? 'coraza' : ''; }

  // ---------- Herramientas ----------

  /** Suelta algo. Lo que vuela va a `piezas`, que se puede bloquear y comer; lo demás, a `fijas`. */
  suelta(o: Partial<Cosa> & { x: number; y: number }, vuela = true) {
    const q: Cosa = { vx: 0, vy: 0, t: 0, n: 0, r: 0.4, m: 0, dura: 2, esc: 1, giro: 0, vGiro: 0, dano: 6, tipo: 'punetazo', ef: this.receta.poder[2] ?? '', cada: 0, pegados: new Map(), rompe: false, inerte: false, ...o };
    (vuela ? this.piezas : this.fijas).push(q);
    return q;
  }

  traza(tipo: Trazo['tipo'], x: number, y: number, dura: number, ancho = 1, alto = 1, dir = 1, sigue?: Luchador) {
    const z: Trazo = { tipo, x, y, ancho, alto, t: 0, dura, dir, sigue };
    this.trazos.push(z);
    return z;
  }

  durante(dura: number, hace: (t: number) => void, ulti = false, fin?: () => void) { this.tareas.push({ t: 0, dura, hace, ulti, fin }); }
  /** Dentro de `cuando` segundos. */
  luego(cuando: number, hace: () => void, ulti = false) { this.durante(cuando, () => {}, ulti, undefined); this.tareas.at(-1)!.fin = hace; }

  gestea(g: Parameters<Mezcla['posa']>[0], t: number) { this.posa(g, t); }
  tiemblaEn(x: number, y: number, f: number) { this.sacude(x, y, f); }
  toca(e: Luchador, x: number, y: number, dx: number, dy = 1.1) { return this.cerca(e, x, y, dx, dy); }
  suelo(x: number, y = 0) { return apoyo(x, y); }

  da(e: Luchador, dano: number, ef: Efecto = '', tipo: TipoAtaque = 'punetazo', origen = this.l.x, rompe = false) {
    if (e.intocable || e.estado === 'ko') return;
    if (rompe) e.bloqueando = false;
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado && !g.ko) this.aplica(e, ef, lado(e.x - origen));
  }

  aplica(e: Luchador, ef: Efecto, dir = 1) {
    if (e.intocable || e.estado === 'ko' || e.renace > 0) return;
    if (ef === 'aturde' && e.estado === 'aturdido') e.aturdimiento += 0.45;
    else if (ef === 'hielo') { e.cambiar('aturdido'); e.aturdimiento = 1; e.vx = 0; this.traza('jaula', e.x, e.y, 1, 1, 2.1, 1, e); this.suena.push('hielo'); }
    else if (ef === 'levanta') { e.vy = 9; if (e.estado === 'aturdido') e.aturdimiento += 0.15; }
    else if (ef === 'empuja') { e.vx = dir * 13; e.vy = 5; }
    else if (ef === 'atrae') e.vx = lado(this.l.x - e.x) * 9;
    else if (ef === 'quema') this.quemados.set(e, 2);
    else if (ef === 'encoge') e.encogido = Math.max(e.encogido, 2.5);
    else if (ef === 'cura') this.l.vida = Math.min(100, this.l.vida + 3);
    else if (ef === 'energia') { const n = Math.min(12, e.energia); e.energia -= n; this.l.energia = Math.min(100, this.l.energia + n * 0.6); }
    else if (ef === 'reves') e.alReves = Math.max(e.alReves, 2.2);
    else if (ef === 'lento' || ef === 'mudo' || ef === 'plomo') e.trastorno = { tipo: ef, queda: 2.2 };
  }

  /** Golpe en redondo. */
  estalla(x: number, y: number, r: number, dano: number, ef: Efecto = '', rompe = false) {
    this.traza('onda', x, y, 0.35, r);
    this.sacude(x, y, Math.min(0.5, dano * 0.025));
    this.suena.push('aplasta');
    for (const e of this.l.enemigos) if (this.cerca(e, x, y, r, r)) this.da(e, dano, ef, 'patada', x - 0.01 * lado(e.x - x), rompe);
  }

  protected mover() {
    const { l } = this;
    this.sinDano += PASO;
    this.espera -= PASO;
    this.furia = Math.max(0, this.furia - PASO);
    this.coraza = Math.max(0, this.coraza - PASO);
    RAREZAS[this.receta.rareza].siempre?.(this);
    for (const [e, t] of this.quemados) {
      if (e.estado === 'ko' || t <= 0) { this.quemados.delete(e); continue; }
      this.quemados.set(e, t - PASO);
      // Quema, pero nunca remata
      if (!e.intocable) e.vida = Math.max(1, e.vida - 1.6 * PASO);
    }
    for (const z of this.trazos) {
      z.t += PASO;
      if (z.sigue) { z.x = z.sigue.x; z.y = z.sigue.y; }
    }
    this.trazos = this.trazos.filter((z) => z.t < z.dura);
    const vivas = this.tareas;
    this.tareas = [];
    for (const t of vivas) {
      t.t += PASO;
      if (t.t < t.dura) { t.hace(t.t); this.tareas.push(t); } else t.fin?.();
    }
    const paso = (q: Cosa) => {
      q.t += PASO;
      if (q.t < 0) return true;
      if (q.mueve?.(q) === false || q.t > q.dura || Math.abs(q.x) > LIMITE + 5) { q.fin?.(q); return false; }
      q.x += q.vx * PASO;
      q.y += q.vy * PASO;
      q.giro += q.vGiro * PASO;
      if (!q.inerte) for (const e of l.enemigos) {
        if (!this.cerca(e, q.x, q.y, q.r + 0.35, q.r + 0.85)) continue;
        const antes = q.pegados.get(e);
        if (antes !== undefined && (q.cada <= 0 || q.t - antes < q.cada)) continue;
        q.pegados.set(e, q.t);
        if (q.toca) q.toca(e, q);
        else this.da(e, q.dano, q.ef, q.tipo, q.x - (lado(q.vx || e.x - q.x)) * 0.5, q.rompe);
        if (q.cada === 0) { q.fin?.(q); return false; }
      }
      return true;
    };
    this.piezas = (this.piezas as Cosa[]).filter(paso);
    this.fijas = this.fijas.filter(paso);
  }
}

/** Cuándo le conviene al bot: de cuánto a cuánto, y si han de estar a la misma altura. */
const ALCANCE: Record<string, [number, number, boolean]> = {
  recto: [1, 10, true], bumeran: [0, 6, true], rueda: [1, 9, true], abanico: [0, 7, true], orbita: [0, 4, false], rayo: [0.5, 12, true], muro: [1, 5, true],
  ola: [0, 5, true], embiste: [1.5, 7, true], lengua: [1.5, 7, true], nube: [0, 5, false], cepo: [0, 6, true], mina: [0, 5, true], columpio: [0, 6, true], chupa: [0, 5, false],
  bota: [1, 8, false], torreta: [0, 9, true], vecino: [0, 9, false], cono: [0, 3.4, true], espiral: [0, 5, false],
};

const delante = (q: Mezcla, d = 0.8, h = 1.1) => ({ x: q.yo.x + q.yo.mira * d, y: q.yo.y + h });
const hacia = (q: Mezcla, e: Luchador, v: number, x = q.yo.x, y = q.yo.y + 1.1) => {
  const [dx, dy] = [e.x - x, e.y + 0.9 - y];
  const d = Math.hypot(dx, dy) || 1;
  return { vx: (dx / d) * v, vy: (dy / d) * v };
};

const PODERES = {
  /** Un disparo recto y muy rápido. */
  recto: (q) => { q.suelta({ ...delante(q), vx: q.yo.mira * 15, dano: 11, tipo: 'patada', vGiro: -q.yo.mira * 12, dura: 1.2 }); },
  /** Va y vuelve: puede dar dos veces. */
  bumeran: (q) => {
    const d = q.yo.mira;
    q.suelta({ ...delante(q), vx: d * 14, dano: 7, cada: 0.5, vGiro: 18, dura: 1.7, mueve: (c) => { c.vx -= d * 19 * PASO; if (c.t > 0.8) c.vy = (q.yo.y + 1.1 - c.y) * 4; return !(c.t > 0.8 && Math.abs(c.x - q.yo.x) < 0.5); } });
  },
  /** Persigue sin prisa. */
  busca: (q, r) => {
    q.suelta({ ...delante(q, 0.6, 1.8), vx: q.yo.mira * 3, vy: 2, dano: 12, tipo: 'patada', dura: 4, vGiro: 3, mueve: (c) => { const v = hacia(q, r, 7.5, c.x, c.y); c.vx += (v.vx - c.vx) * 0.06; c.vy += (v.vy - c.vy) * 0.06; } });
  },
  /** Le cae encima. */
  cae: (q, r) => {
    const c = q.suelta({ x: r.x, y: r.y + 7, dano: 13, tipo: 'patada', r: 0.6, esc: 1.5, dura: 2, rompe: true }, false);
    const z = q.traza('marca', r.x, q.suelo(r.x, r.y), 0.75, 1.1);
    let piso = 0;
    c.mueve = () => {
      if (c.t < 0.45) { c.x = z.x = r.x; piso = z.y = q.suelo(r.x, r.y); c.y = piso + 5.5; } else c.vy = -26;
      if (c.y < piso + 0.45 && c.t > 0.5) { q.tiemblaEn(c.x, piso, 0.3); q.traza('onda', c.x, piso, 0.3, 1.3); return false; }
    };
    q.gestea('alza', 0.5);
  },
  /** Rebota por todas partes. */
  bota: (q) => {
    q.suelta({ ...delante(q), vx: q.yo.mira * 8, vy: 5, dano: 7, cada: 0.6, dura: 4, vGiro: -9 * q.yo.mira, mueve: (c) => { c.vy -= 20 * PASO; const s = q.suelo(c.x, c.y); if (c.y < s + c.r && c.vy < 0) { c.vy = 8.5; q.suena.push('canica'); } if (Math.abs(c.x) > LIMITE - 0.5) c.vx = -lado(c.x) * Math.abs(c.vx); return c.pegados.size < 1 || c.t - Math.max(...c.pegados.values()) < 1.3; } });
  },
  /** Rueda por el suelo y engorda. */
  rueda: (q) => {
    const d = q.yo.mira;
    const c = q.suelta({ ...delante(q, 0.9, 0.5), vx: d * 9, dano: 12, tipo: 'patada', dura: 2.2, vGiro: -d * 11 });
    c.mueve = () => { c.esc = 1 + c.t * 0.7; c.r = 0.4 * c.esc; c.y = Math.max(q.suelo(c.x, c.y) + c.r, c.y - 10 * PASO); };
  },
  /** Tres a la vez, abiertos. */
  abanico: (q) => { for (const k of [-1, 0, 1]) q.suelta({ ...delante(q), vx: q.yo.mira * 12, vy: k * 3.2, dano: 5.5, r: 0.3, esc: 0.75, dura: 0.9, vGiro: 9, n: k + 1 }); },
  /** Tres por lo alto, una detrás de otra. */
  lanzas: (q, r) => {
    for (let i = 0; i < 3; i++) q.suelta({ ...delante(q, 0.4, 1.5), t: -i * 0.2, n: i, dano: 5, r: 0.35, dura: 2, vGiro: -8, mueve: (c) => {
      if (c.t <= PASO) Object.assign(c, delante(q, 0.4, 1.5), { vy: 6.5, vx: Math.max(-13, Math.min(13, (r.x - q.yo.x) / 0.62)) });
      c.vy -= 20 * PASO;
      return c.y > q.suelo(c.x, c.y + 0.2);
    } });
  },
  /** Se queda en el suelo y revienta si te acercas. */
  mina: (q) => {
    if (q.fijas.length > 2) return false;
    const x = tope(q.yo.x + q.yo.mira * 1.6);
    q.suelta({ x, y: q.suelo(x, q.yo.y) + 0.35, r: 0.55, dura: 7, toca: (_e, c) => { if (c.t > 0.25) q.estalla(c.x, c.y + 0.4, 1.5, 12, q.receta.poder[2]); else c.pegados.clear(); }, mueve: (c) => { c.cada = c.t > 0.25 ? 0 : -1; c.esc = 1 + Math.sin(c.t * 8) * 0.07; } }, false);
    q.gestea('gira', 0.2);
  },
  /** Tres dan vueltas a su alrededor. */
  orbita: (q) => {
    if (q.fijas.length) return false;
    for (let i = 0; i < 3; i++) q.suelta({ x: q.yo.x, y: q.yo.y, n: i, dano: 4, r: 0.3, esc: 0.85, dura: 4.5, cada: 0.75, vGiro: 6, mueve: (c) => { const a = c.t * 4.5 + (i * Math.PI * 2) / 3; const d = Math.min(1.7, c.t * 4); c.x = q.yo.x + Math.cos(a) * d; c.y = q.yo.y + 1.1 + Math.sin(a) * d * 0.75; } }, false);
    q.gestea('alza', 0.35);
  },
  /** Un rayo que cruza el mapa. */
  rayo: (q) => {
    const d = q.yo.mira;
    const [x, y] = [q.yo.x, q.yo.y + 1.15];
    q.gestea('lanza', 0.6);
    q.traza('marca', x + d * 1.2, y - 1.1, 0.3, 0.6);
    q.luego(0.28, () => {
      if (q.yo.estado === 'aturdido') return;
      q.traza('rayo', x, y, 0.3, 14, 0.45, d);
      q.suena.push('pium');
      for (const e of q.yo.enemigos) if ((e.x - x) * d > 0 && (e.x - x) * d < 14 && Math.abs(e.y + 0.9 - y) < 1.05) q.da(e, 11, q.receta.poder[2], 'patada', x);
    });
  },
  /** Lo arrastra hasta él y le da. */
  chupa: (q) => {
    q.gestea('alza', 0.7);
    q.traza('onda', q.yo.x, q.yo.y + 1, 0.7, 4.5, 1, -1, q.yo);
    q.durante(0.65, () => { for (const e of q.yo.enemigos) if (q.toca(e, q.yo.x, q.yo.y + 1, 5, 2.5)) e.vx = lado(q.yo.x - e.x) * 7.5; }, false, () => q.estalla(q.yo.x, q.yo.y + 1, 1.9, 11, q.receta.poder[2]));
  },
  /** Un muro que sale del suelo y lo empuja. */
  muro: (q) => {
    const d = q.yo.mira;
    for (let i = 0; i < 4; i++) {
      const x = q.yo.x + d * (1.3 + i * 1.05);
      const s = q.suelo(x, q.yo.y);
      q.suelta({ x, y: s - 1, t: -i * 0.09, n: i, r: 0.45, esc: 1.15, dano: 5, cada: -1, dura: 0.75, tipo: i === 3 ? 'patada' : 'punetazo', mueve: (c) => { c.y = s - 0.7 + Math.min(1, c.t * 8) * 1.3 - Math.max(0, c.t - 0.5) * 5; } }, false);
    }
  },
  /** Se queda ahí disparando. */
  torreta: (q, r) => {
    if (q.fijas.length) return false;
    const c = q.suelta({ x: q.yo.x, y: q.suelo(q.yo.x, q.yo.y) + 0.55, esc: 1.25, dura: 3.6, inerte: true }, false);
    let n = 0;
    c.mueve = () => { c.esc = 1.25 + Math.sin(c.t * 12) * 0.05; if (c.t > 0.5 + n * 0.75 && n < 4) { n++; q.suelta({ x: c.x, y: c.y + 0.4, ...hacia(q, r, 11, c.x, c.y + 0.4), dano: 4, esc: 0.5, r: 0.25, dura: 1.5, vGiro: 10 }); q.suena.push('pium'); } };
  },
  /** Una ola a cada lado. */
  ola: (q) => {
    for (const d of [-1, 1]) q.suelta({ x: q.yo.x, y: q.yo.y + 0.45, vx: d * 9, dano: 10, tipo: 'patada', dura: 0.8, vGiro: -d * 7, mueve: (c) => { c.y = q.suelo(c.x, c.y + 0.3) + 0.4 + Math.abs(Math.sin(c.t * 12)) * 0.35; } });
    q.tiemblaEn(q.yo.x, q.yo.y, 0.2);
  },
  /** Atraviesa al rival de una embestida. */
  embiste: (q) => {
    const d = q.yo.mira;
    const dados = new Set<Luchador>();
    q.gestea('gira', 0.32);
    q.durante(0.32, () => {
      q.yo.vx = d * 19;
      q.yo.tapada = Math.max(q.yo.tapada, 0.05);
      for (const e of q.yo.enemigos) if (!dados.has(e) && q.toca(e, q.yo.x, q.yo.y + 0.9, 1.1)) { dados.add(e); q.da(e, 12, q.receta.poder[2], 'patada', q.yo.x - d); }
    });
  },
  /** Cinco gotas de lo suyo donde esté el rival. */
  lluvia: (q, r) => {
    for (let i = 0; i < 5; i++) {
      const x = tope(r.x + (i - 2) * 0.95 + (azar() - 0.5) * 0.4);
      q.suelta({ x, y: r.y + 6.5, t: -0.15 - i * 0.11, n: i, vy: -14, dano: 5.5, r: 0.32, esc: 0.8, dura: 1.6, vGiro: 6, mueve: (c) => c.y > q.suelo(c.x, c.y + 0.3) + 0.1 });
    }
    q.gestea('alza', 0.5);
  },
  /** Una trampa que lo deja clavado. */
  cepo: (q) => {
    if (q.fijas.length > 1) return false;
    const x = tope(q.yo.x + q.yo.mira * 2.2);
    q.suelta({ x, y: q.suelo(x, q.yo.y) + 0.25, r: 0.4, dura: 6, toca: (e) => { q.da(e, 8, q.receta.poder[2], 'punetazo'); if (e.estado === 'aturdido') { e.vx = 0; e.aturdimiento = 1.15; q.traza('jaula', e.x, e.y, 1.1, 1, 2.1, 1, e); } } }, false);
  },
  /** Le sale de debajo de los pies. */
  geiser: (q, r) => {
    const x = r.x;
    const y = q.suelo(x, r.y);
    q.traza('marca', x, y, 0.55, 1);
    q.luego(0.5, () => {
      q.traza('columna', x, y, 0.45, 0.8, 4.5);
      q.suelta({ x, y, vy: 11, inerte: true, dura: 0.5, esc: 1.2, vGiro: 8 }, false);
      q.suena.push('brota');
      for (const e of q.yo.enemigos) if (q.toca(e, x, y + 1.6, 1.05, 2.4)) { q.da(e, 11, q.receta.poder[2], 'patada', x); if (e.estado === 'aturdido') e.vy = 10; }
    });
  },
  /** Desaparece y le sale por detrás. */
  detras: (q, r) => {
    q.traza('onda', q.yo.x, q.yo.y + 1, 0.3, 1);
    q.yo.aparecer(tope(r.x - r.mira * 1.1), r.y + 0.05);
    q.yo.mira = lado(r.x - q.yo.x);
    q.suelta({ x: r.x, y: r.y + 1, inerte: true, dura: 0.35, esc: 1.5, vGiro: 14 }, false);
    q.gestea('gira', 0.25);
    q.luego(0.14, () => { if (q.yo.estado !== 'aturdido') q.estalla(q.yo.x + q.yo.mira * 0.8, q.yo.y + 1, 1.2, 10, q.receta.poder[2]); });
  },
  /** Lo engancha y se lo trae. */
  lengua: (q) => {
    const d = q.yo.mira;
    q.suelta({ ...delante(q), vx: d * 19, dura: 0.42, r: 0.35, toca: (e) => { q.da(e, 9, q.receta.poder[2], 'punetazo'); if (e.estado === 'aturdido') { e.aturdimiento = 0.6; q.durante(0.3, () => { e.vx = lado(q.yo.x - e.x) * (Math.abs(q.yo.x - e.x) > 1.1 ? 16 : 0); }); } } });
  },
  /** Una nube que se queda y molesta. */
  nube: (q, r) => {
    if (q.fijas.length > 1) return false;
    const x = tope(q.yo.x + lado(r.x - q.yo.x) * Math.min(3.5, Math.abs(r.x - q.yo.x)));
    const y = q.suelo(x, r.y);
    q.traza('zona', x, y, 3.2, 1.5, 1.6);
    q.suelta({ x, y: y + 0.8, r: 1.15, esc: 1, dura: 3.2, cada: 0.7, dano: 3.6, vGiro: 1.5 }, false);
  },
  /** Se le pega encima y revienta a los dos segundos. */
  lapa: (q) => {
    const d = q.yo.mira;
    q.suelta({ ...delante(q), vx: d * 12, vy: 1.5, dura: 1, vGiro: -9, mueve: (c) => { c.vy -= 6 * PASO; }, toca: (e) => {
      q.da(e, 3, '', 'punetazo');
      const p = q.suelta({ x: e.x, y: e.y + 1.7, inerte: true, dura: 1.6, mueve: (c) => { c.x = e.x; c.y = e.y + 2.2; c.esc = 1 + Math.abs(Math.sin(c.t * c.t * 9)) * 0.4; } }, false);
      p.fin = (c) => q.estalla(c.x, c.y - 1.1, 1.3, 12, q.receta.poder[2], true);
    } });
  },
  /** Le saca la vida a distancia. */
  sorbo: (q, r) => {
    q.gestea('lanza', 0.9);
    let n = 0;
    q.durante(0.95, (t) => { if (t > 0.2 + n * 0.3 && n < 3 && q.yo.estado !== 'aturdido' && Math.abs(r.x - q.yo.x) < 8) { n++; q.da(r, 3.4, q.receta.poder[2], 'punetazo'); q.yo.vida = Math.min(100, q.yo.vida + 1.6); q.suelta({ x: r.x, y: r.y + 1.1, inerte: true, dura: 0.5, esc: 0.6, vGiro: 8, mueve: (c) => { c.x += (q.yo.x - c.x) * 0.12; c.y += (q.yo.y + 1.2 - c.y) * 0.12; } }, false); } });
  },
  /** Un péndulo que barre delante. */
  columpio: (q) => {
    const d = q.yo.mira;
    const [x, y] = [q.yo.x + d * 2.4, q.yo.y + 4.4];
    q.suelta({ x, y, dano: 6.5, tipo: 'patada', r: 0.6, esc: 1.5, cada: 0.55, dura: 2.1, mueve: (c) => { const a = Math.cos(c.t * 5) * 1.05; c.x = x - d * Math.sin(a) * 3.5; c.y = y - Math.cos(a) * 3.5; c.giro = -d * a; } }, false);
  },
  /** Nadie sabe cuánto va a doler. */
  sorteo: (q, r) => {
    const n = 1 + Math.floor(azar() * 6);
    q.suelta({ ...delante(q, 0.5, 1.6), ...hacia(q, r, 12), n: n - 1, dano: 3 + n * 2.6, tipo: n > 3 ? 'patada' : 'punetazo', esc: 0.8 + n * 0.12, dura: 1.3, vGiro: 15 });
    if (n === 6) q.yo.gritar('¡Máximo!');
  },
  /** Un bichejo que camina solo y muerde. */
  vecino: (q, r) => {
    if (q.fijas.length > 1) return false;
    q.suelta({ x: q.yo.x + q.yo.mira, y: q.yo.y + 0.45, r: 0.45, dano: 4.5, cada: 0.95, dura: 5, mueve: (c) => { c.vx += (lado(r.x - c.x) * 5 - c.vx) * 0.07; const s = q.suelo(c.x, r.y + 0.3); c.y += Math.max(-9 * PASO, Math.min(7 * PASO, s + 0.45 + Math.abs(Math.sin(c.t * 11)) * 0.25 - c.y)); c.giro = Math.sin(c.t * 11) * 0.2; } }, false);
  },
  /** Repite el golpe tres veces, ahí donde estaba. */
  replica: (q, r) => {
    for (let i = 0; i < 3; i++) q.luego(0.3 + i * 0.32, () => { const x = r.x; const y = r.y + 1; q.suelta({ x, y: y + 0.6, inerte: true, dura: 0.3, esc: 1.2, n: i, vy: -3 }, false); q.luego(0.14, () => q.estalla(x, y, 1.05, 5, i === 2 ? q.receta.poder[2] : '')); });
  },
  /** Un chorro corto y ancho, muy de cerca. */
  cono: (q) => {
    const d = q.yo.mira;
    q.gestea('lanza', 0.6);
    for (let i = 0; i < 9; i++) q.suelta({ ...delante(q, 0.6, 1.1), t: -i * 0.055, n: i, vx: d * 9, vy: (azar() - 0.5) * 4, esc: 0.45, r: 0.3, dano: 2, dura: 0.45, vGiro: 12, mueve: (c) => { if (c.t <= PASO) Object.assign(c, delante(q, 0.6, 1.1)); c.esc = 0.45 + c.t * 1.3; } });
  },
  /** Una espiral que se abre desde él. */
  espiral: (q) => {
    for (let i = 0; i < 6; i++) { const [x, y] = [q.yo.x, q.yo.y + 1.1]; q.suelta({ x, y, n: i, t: -i * 0.07, dano: 4, r: 0.32, esc: 0.75, dura: 1.2, vGiro: 9, mueve: (c) => { const a = c.t * 6 + i * 1.05; c.x = x + Math.cos(a) * c.t * 4.6; c.y = Math.max(0.2, y + Math.sin(a) * c.t * 3); } }); }
    q.gestea('gira', 0.4);
  },
} satisfies Record<string, Hacer>;

const cadaTanto = (cada: number, hace: (n: number) => void) => { let n = 0; return (t: number) => { while (t >= n * cada) hace(n++); }; };

const ULTIS = {
  /** Cruza el mapa todo lo que tiene, por el suelo. */
  estampida: (q) => {
    const d = q.yo.mira;
    const ef = q.receta.ulti[2] ?? '';
    q.durante(3.6, cadaTanto(0.2, (n) => { if (n < 14) q.suelta({ x: -d * (LIMITE + 1), y: 0.6, vx: d * (12 + (n % 3)), m: 1, n, dano: 5, ef: n % 4 ? '' : ef, esc: 1.2, cada: -1, dura: 5, vGiro: -d * 9, mueve: (c) => { c.y = 0.6 + Math.abs(Math.sin(c.t * 9 + n)) * 0.6; } }, false); }), true);
  },
  /** Llueve por todas partes. */
  diluvio: (q, r) => {
    const ef = q.receta.ulti[2] ?? '';
    q.durante(4, cadaTanto(0.17, (n) => {
      if (n > 20) return;
      const x = tope(n % 2 ? r.x + (azar() - 0.5) * 1.2 : r.x + (azar() - 0.5) * 9);
      q.traza('marca', x, q.suelo(x, r.y), 0.6, 0.7);
      q.suelta({ x, y: r.y + 8, vy: -13, m: 1, n, dano: 6, ef: n % 5 ? '' : ef, r: 0.45, dura: 1.5, vGiro: 5, mueve: (c) => c.y > q.suelo(c.x, c.y + 0.3) + 0.2 }, false);
    }), true);
  },
  /** Una sola cosa, pero descomunal. */
  mastodonte: (q, r) => {
    const z = q.traza('marca', r.x, 0, 1.5, 3);
    const c = q.suelta({ x: r.x, y: 13, m: 1, esc: 5, r: 1.6, inerte: true, dura: 3 }, false);
    c.mueve = () => {
      if (c.t < 1) c.x = z.x += Math.max(-6 * PASO, Math.min(6 * PASO, r.x - z.x));
      else c.vy = -30;
      if (c.y < 1.8 && c.t < 2) { c.vy = 0; c.y = 1.8; if (!c.n) { c.n = 1; q.estalla(c.x, 0.9, 3.4, 34, q.receta.ulti[2], true); q.tiemblaEn(c.x, 0, 0.9); } }
    };
    q.durante(2.6, () => {}, true);
  },
  /** Un rayo enorme que barre de arriba abajo. */
  cañon: (q, r) => {
    q.gestea('lanza', 2.8);
    q.durante(2.8, cadaTanto(0.25, (n) => {
      if (n < 3) return;
      const d = (q.yo.mira = lado(r.x - q.yo.x));
      const y = q.yo.y + 1.2;
      q.traza('rayo', q.yo.x, y, 0.27, 20, 1.6, d);
      if (n % 2) q.suena.push('rayo');
      q.tiemblaEn(q.yo.x, y, 0.15);
      for (const e of q.yo.enemigos) if ((e.x - q.yo.x) * d > 0 && Math.abs(e.y + 0.9 - y) < 1.7) q.da(e, 4.6, n === 9 ? q.receta.ulti[2] : '', 'punetazo', q.yo.x, true);
    }), true);
  },
  /** Un ejército de los suyos. */
  tropa: (q, r) => {
    q.durante(5.5, cadaTanto(0.45, (n) => {
      if (n > 8) return;
      const d = n % 2 ? 1 : -1;
      q.suelta({ x: -d * (LIMITE - 0.4), y: 0.5, m: 1, n, dano: 6, ef: n === 8 ? q.receta.ulti[2] ?? '' : '', cada: 1.3, dura: 4.5, esc: 1.1, mueve: (c) => { c.vx += (lado(r.x - c.x) * 7.5 - c.vx) * 0.06; c.y += Math.max(-10 * PASO, Math.min(8 * PASO, q.suelo(c.x, r.y + 0.2) + 0.5 + Math.abs(Math.sin(c.t * 12 + n)) * 0.3 - c.y)); c.giro = Math.sin(c.t * 12) * 0.2; } }, false);
    }), true);
  },
  /** Lo traga todo y lo escupe. */
  agujero: (q, r) => {
    const [x, y] = [tope((q.yo.x + r.x) / 2, 3), q.yo.y + 2];
    q.suelta({ x, y, m: 1, esc: 2.4, inerte: true, dura: 2.9, vGiro: 9, mueve: (c) => { c.esc = Math.min(2.4, c.t * 4) + Math.sin(c.t * 20) * 0.1; } }, false);
    q.durante(2.8, cadaTanto(0.4, (n) => { q.traza('onda', x, y, 0.4, 5, 1, -1); if (n) for (const e of q.yo.enemigos) if (q.toca(e, x, y, 2, 2.6)) q.da(e, 4, '', 'punetazo', x); }), true, () => q.estalla(x, y, 3.8, 20, q.receta.ulti[2], true));
    q.durante(2.7, () => { for (const e of q.yo.enemigos) if (!e.intocable) { e.vx = Math.max(-8, Math.min(8, (x - e.x) * 5)); if (e.y < y - 1.4) e.vy = Math.max(e.vy, 1.5); } });
  },
  /** Se cambian las barras de vida. */
  cambiazo: (q, r) => {
    q.durante(1.2, () => {}, true, () => {
      if (r.intocable || r.estado === 'ko') return q.estalla(q.yo.x, q.yo.y + 1, 3, 15);
      const [a, b] = [q.yo.vida, r.vida];
      if (b > a) { q.yo.vida = Math.min(100, b); r.vida = Math.max(1, Math.min(b, a + 14)); }
      q.estalla(r.x, r.y + 1, 1.5, 6, q.receta.ulti[2], true);
    });
    q.suelta({ x: q.yo.x, y: q.yo.y + 2.6, m: 1, inerte: true, esc: 1.6, dura: 1.2, vGiro: 8, mueve: (c) => { c.x += (r.x - c.x) * 0.05; } }, false);
    q.suelta({ x: r.x, y: r.y + 2.6, m: 1, inerte: true, esc: 1.6, dura: 1.2, vGiro: -8, mueve: (c) => { c.x += (q.yo.x - c.x) * 0.05; } }, false);
  },
  /** El mundo del revés: los mandos del rival van al contrario. */
  locura: (q) => {
    q.durante(6, () => { for (const e of q.yo.enemigos) if (!e.intocable) e.alReves = Math.max(e.alReves, 0.2); }, true);
    q.durante(5.8, cadaTanto(0.8, (n) => { const e = q.yo.objetivo; if (n) q.suelta({ x: e.x + (n % 2 ? 2.6 : -2.6), y: e.y + 2.4, m: 1, n, ...hacia(q, e, 9, e.x + (n % 2 ? 2.6 : -2.6), e.y + 2.4), dano: 5, ef: q.receta.ulti[2] ?? '', dura: 1.1, vGiro: 9 }); }));
  },
  /** Un remolino que persigue. */
  torbellino: (q, r) => {
    for (let i = 0; i < 7; i++) q.suelta({ x: q.yo.x, y: 0.4 + i * 0.5, m: 1, n: i, inerte: true, esc: 0.8 + i * 0.12, dura: 5, vGiro: 10, mueve: (c) => { const z = zona; const a = c.t * 11 + i * 0.9; c.x = z.x + Math.cos(a) * (0.4 + i * 0.17); } }, false);
    const zona = q.traza('zona', q.yo.x + q.yo.mira, 0, 5, 1.2, 3.4);
    q.durante(5, cadaTanto(0.42, () => { for (const e of q.yo.enemigos) if (q.toca(e, zona.x, 1.6, 1.4, 2.6)) { q.da(e, 5, q.receta.ulti[2], 'patada', zona.x); if (e.estado === 'aturdido') { e.vx = lado(zona.x - e.x) * 2; e.vy = 5; } } }), true);
    q.durante(5, () => { zona.x += Math.max(-5.2 * PASO, Math.min(5.2 * PASO, r.x - zona.x)); });
  },
  /** El suelo se inunda: hay que subirse a algo. */
  marea: (q) => {
    q.traza('marea', 0, 0, 5.5, LIMITE, 0.8);
    q.durante(5.5, cadaTanto(0.55, (n) => {
      if (n < 2) return;
      q.suelta({ x: (azar() - 0.5) * LIMITE * 1.8, y: 0.3, vy: 5, m: 1, n, inerte: true, dura: 0.9, esc: 0.9, vGiro: 4, mueve: (c) => { c.vy -= 11 * PASO; } }, false);
      for (const e of q.yo.enemigos) if (!e.intocable && e.y < 0.9) q.da(e, 5, q.receta.ulti[2], 'punetazo', e.x - lado(e.x), true);
    }), true);
  },
  /** Se hace enorme y casi no nota los golpes. */
  coloso: (q) => {
    q.crece = 7;
    q.furia = q.coraza = 7;
    q.yo.vida = Math.min(100, q.yo.vida + 12);
    q.durante(7, (t) => { q.crece = 7 - t; if (q.yo.enSuelo && Math.abs(q.yo.vx) > 1 && Math.floor(t * 3) !== Math.floor((t - PASO) * 3)) q.tiemblaEn(q.yo.x, q.yo.y, 0.12); }, true, () => { q.crece = 0; q.estalla(q.yo.x, q.yo.y + 1, 2.6, 14, q.receta.ulti[2]); });
  },
  /** Una bandada que persigue. */
  enjambre: (q, r) => {
    q.durante(4.5, cadaTanto(0.28, (n) => { if (n < 11) q.suelta({ x: q.yo.x, y: q.yo.y + 1.8, vx: (azar() - 0.5) * 10, vy: 5 + azar() * 3, m: 1, n, dano: 5, ef: n % 4 ? '' : q.receta.ulti[2] ?? '', esc: 0.8, r: 0.32, dura: 3, vGiro: 6, mueve: (c) => { const v = hacia(q, r, 11, c.x, c.y); c.vx += (v.vx - c.vx) * 0.07; c.vy += (v.vy - c.vy) * 0.07; } }); }), true);
  },
  /** Cinco segundos sin que nada le haga daño, y todo le rebota. */
  santuario: (q) => {
    q.traza('escudo', q.yo.x, q.yo.y, 5, 1.6, 1.6, 1, q.yo);
    q.furia = 5;
    q.durante(5, (t) => { q.yo.tapada = Math.max(q.yo.tapada, 0.05); q.yo.vida = Math.min(100, q.yo.vida + 4.5 * PASO); if (Math.floor(t * 1.6) !== Math.floor((t - PASO) * 1.6)) for (const e of q.yo.enemigos) if (q.toca(e, q.yo.x, q.yo.y + 1, 2.3, 2)) q.da(e, 5, q.receta.ulti[2] ?? 'empuja'); }, true);
    for (let i = 0; i < 5; i++) q.suelta({ x: 0, y: 0, m: 1, n: i, inerte: true, esc: 0.7, dura: 5, vGiro: 3, mueve: (c) => { const a = c.t * 2.6 + i * 1.257; c.x = q.yo.x + Math.cos(a) * 1.9; c.y = q.yo.y + 1.1 + Math.sin(a) * 1.5; } }, false);
  },
  /** Cuenta atrás: se lleva media vida. */
  cuenta: (q, r) => {
    q.suelta({ x: r.x, y: r.y + 3, m: 1, inerte: true, esc: 1.4, dura: 3, mueve: (c) => { c.x = r.x; c.y = r.y + 2.9; c.esc = 1.3 + (c.t % 1) * 0.6; c.giro = Math.sin(c.t * 30) * 0.12 * c.t; } }, false);
    q.durante(3, cadaTanto(1, (n) => { q.yo.gritar(String(3 - n)); q.suena.push('tictac'); if (!r.intocable) q.da(r, 6, 'lento', 'punetazo'); }), true, () => { q.estalla(r.x, r.y + 1, 2.8, Math.max(26, r.vida * 0.55), q.receta.ulti[2], true); q.suena.push('meteorito'); });
  },
  /** El suelo salta cinco veces. */
  terremoto: (q) => {
    q.durante(4, cadaTanto(0.7, (n) => {
      if (!n) return;
      q.tiemblaEn(q.yo.x, 0, 0.7);
      q.suena.push('aplasta');
      for (let i = -3; i < 4; i++) q.suelta({ x: q.yo.x + i * 2.6 + (n % 2) * 1.3, y: -0.6, vy: 9, m: 1, n: i + 3, inerte: true, dura: 0.7, vGiro: 5, mueve: (c) => { c.vy -= 24 * PASO; } }, false);
      for (const e of q.yo.enemigos) if (e.enSuelo && !e.intocable) q.da(e, 7.5, n === 5 ? q.receta.ulti[2] : 'levanta', 'patada', q.yo.x, true);
    }), true);
  },
  /** Dos paredes que se cierran. */
  prensa: (q, r) => {
    const x = r.x;
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) q.suelta({ x: x - d * 7, y: 0.6 + i * 1.1, m: 1, n: i, esc: 1.7, r: 0.55, inerte: true, dura: 2.6, mueve: (c) => { c.vx = c.t < 0.8 ? 0 : c.t < 1.45 ? d * 9.6 : c.t < 1.8 ? 0 : -d * 5; } }, false);
    q.durante(1.45, (t) => { for (const e of q.yo.enemigos) { const pared = 7 - Math.max(0, t - 0.8) * 9.6; if (!e.intocable && Math.abs(e.x - x) < 7.5 && Math.abs(e.x - x) > pared - 0.6) e.vx = -lado(e.x - x) * 10; } }, true, () => q.estalla(x, 1.6, 2.4, 32, q.receta.ulti[2], true));
  },
  /** Columnas que salen por turnos. */
  columnas: (q, r) => {
    q.durante(4, cadaTanto(0.36, (n) => {
      if (n > 9) return;
      const x = tope(r.x + r.vx * 0.25);
      q.traza('marca', x, 0, 0.5, 0.9);
      q.luego(0.45, () => { q.traza('columna', x, 0, 0.35, 0.75, 7); q.suelta({ x, y: 0, vy: 15, m: 1, n, inerte: true, dura: 0.45, vGiro: 9 }, false); q.suena.push('brota'); for (const e of q.yo.enemigos) if (q.toca(e, x, 3, 0.95, 4)) q.da(e, 6.5, n % 3 ? '' : q.receta.ulti[2], 'punetazo', x, true); });
    }), true);
  },
  /** Aparece y desaparece pegando seis veces. */
  fantasmada: (q, r) => {
    q.durante(2.6, cadaTanto(0.38, (n) => {
      if (n > 5 || r.intocable) return;
      const d = n % 2 ? 1 : -1;
      q.traza('onda', q.yo.x, q.yo.y + 1, 0.25, 0.9);
      q.yo.aparecer(tope(r.x + d * 1), r.y + 0.05);
      q.yo.mira = -d;
      q.gestea(n % 2 ? 'lanza' : 'gira', 0.2);
      q.suelta({ x: r.x, y: r.y + 1, m: 1, n, inerte: true, dura: 0.35, esc: 1.4, vGiro: 12 }, false);
      q.da(r, 5.6, n === 5 ? q.receta.ulti[2] ?? 'empuja' : '', n === 5 ? 'patada' : 'punetazo', q.yo.x, true);
    }), true);
    q.durante(2.4, () => { q.yo.tapada = Math.max(q.yo.tapada, 0.05); });
  },
  /** Encoge a todos los rivales. */
  miniatura: (q) => {
    q.durante(7, cadaTanto(1.1, (n) => { const e = q.yo.objetivo; if (n) q.suelta({ x: e.x, y: e.y + 5, vy: -9, m: 1, n, dano: 4, ef: '', dura: 1, vGiro: 4 }); }), true);
    for (const e of q.yo.enemigos) if (!e.intocable) { e.encogido = 7; q.da(e, 6, q.receta.ulti[2], 'punetazo'); }
    q.suena.push('mengua');
  },
  /** Una bola que rueda de pared a pared aplastando. */
  apisona: (q) => {
    const d = q.yo.mira;
    let botes = 0;
    const c = q.suelta({ x: q.yo.x, y: 5, m: 1, esc: 3.3, r: 1.25, dano: 13, tipo: 'patada', ef: q.receta.ulti[2] ?? '', cada: 0.9, dura: 7, rompe: true, vx: 0 }, false);
    c.mueve = () => { c.y = Math.max(1.3, c.y - 9 * PASO); if (c.y < 1.4 && !c.vx) { c.vx = d * 11; q.tiemblaEn(c.x, 0, 0.5); } c.vGiro = -c.vx * 0.8; if (Math.abs(c.x) > LIMITE - 1.2 && c.x * c.vx > 0) { c.vx *= -1; botes++; q.tiemblaEn(c.x, 0, 0.35); } return botes < 4; };
    q.durante(5, () => {}, true);
  },
  /** El tiempo va despacio, menos para él. */
  camaraLenta: (q) => {
    q.furia = 6;
    q.durante(6, () => { for (const e of q.yo.enemigos) if (!e.intocable) e.trastorno = { tipo: 'lento', queda: 0.2 }; q.yo.energia = Math.min(100, q.yo.energia + 13 * PASO); }, true);
    for (let i = 0; i < 6; i++) q.suelta({ x: 0, y: 0, m: 1, n: i, inerte: true, esc: 0.75, dura: 6, vGiro: 0.8, mueve: (c) => { const e = q.yo.objetivo; const a = c.t * 0.9 + i * 1.047; c.x = e.x + Math.cos(a) * 1.5; c.y = e.y + 1.2 + Math.sin(a) * 1.2; } }, false);
  },
  /** Cada vez le toca otra ulti distinta. */
  ruleta: (q, r) => {
    const otras = Object.keys(ULTIS).filter((k) => k !== 'ruleta') as (keyof typeof ULTIS)[];
    for (let i = 0; i < 2; i++) ULTIS[otras.splice(Math.floor(azar() * otras.length), 1)[0]](q, r);
  },
} satisfies Record<string, Hacer>;

const SALTOS = {
  onda: (q) => { q.yo.vy = 12; q.estalla(q.yo.x, q.yo.y + 0.3, 1.8, 5, 'empuja'); },
  teletransporte: (q, _r, d) => { q.traza('onda', q.yo.x, q.yo.y + 1, 0.3, 1); q.yo.aparecer(tope(q.yo.x + d * 3.4), q.yo.y + 1); q.yo.vy = 4; q.suena.push('borra'); },
  bomba: (q) => { q.yo.vy = 12; q.suelta({ x: q.yo.x, y: q.yo.y, vy: -11, dano: 6, esc: 0.9, dura: 1.5, vGiro: 7, mueve: (c) => c.y > q.suelo(c.x, c.y + 0.3) + 0.15, fin: (c) => q.traza('onda', c.x, c.y, 0.25, 0.8) }); },
  cohete: (q) => { q.yo.vy = 16.5; q.traza('columna', q.yo.x, q.yo.y - 0.4, 0.3, 0.5, 1.4); q.suena.push('brota'); let cayo = false; q.durante(2, () => { if (!cayo && q.yo.enSuelo && q.yo.vy <= 0) { cayo = true; q.estalla(q.yo.x, q.yo.y + 0.5, 1.7, 7, 'levanta'); } }); },
  pluma: (q) => { q.yo.vy = 10; q.durante(1.6, () => { if (q.yo.vy < -2 && q.yo.estado !== 'aturdido') q.yo.vy = -2; }); q.suena.push('sopla'); },
  trueque: (q, r) => {
    q.yo.vy = 8;
    if (r.intocable || Math.hypot(r.x - q.yo.x, r.y - q.yo.y) > 9) return;
    const [a, b] = [{ x: q.yo.x, y: q.yo.y }, { x: r.x, y: r.y }];
    q.traza('onda', a.x, a.y + 1, 0.35, 1.1);
    q.traza('onda', b.x, b.y + 1, 0.35, 1.1);
    q.yo.aparecer(b.x, b.y + 0.05);
    r.aparecer(a.x, a.y + 0.05);
    q.suena.push('borra');
  },
  estela: (q) => { q.yo.vy = 11.5; q.durante(0.55, cadaTanto(0.13, (n) => q.suelta({ x: q.yo.x, y: q.yo.y + 0.4, n, dano: 3, esc: 0.6, r: 0.3, dura: 1.3, cada: 0.6, vGiro: 3 }, false))); },
  capullo: (q) => { q.yo.vy = 9.5; q.traza('escudo', q.yo.x, q.yo.y, 0.75, 1.1, 1.1, 1, q.yo); q.durante(0.75, () => { q.yo.tapada = Math.max(q.yo.tapada, 0.05); }); q.suena.push('burbuja'); },
  flecha: (q, r, d) => { const v = hacia(q, r, 1); q.yo.vy = 6; const dados = new Set<Luchador>(); q.gestea('gira', 0.3); q.durante(0.3, () => { q.yo.vx = (Math.abs(r.x - q.yo.x) < 5 ? lado(v.vx) : d) * 15; for (const e of q.yo.enemigos) if (!dados.has(e) && q.toca(e, q.yo.x, q.yo.y + 0.9, 0.95)) { dados.add(e); q.da(e, 6, '', 'patada'); } }); },
  respiro: (q) => { q.yo.vy = 11; q.yo.vida = Math.min(100, q.yo.vida + 2.5); q.traza('onda', q.yo.x, q.yo.y + 0.8, 0.4, 0.9); q.suena.push('burbuja'); },
  mortero: (q, r) => { q.yo.vy = 11; for (const k of [-1, 1]) q.suelta({ x: q.yo.x, y: q.yo.y + 0.6, vx: k * 5 + lado(r.x - q.yo.x) * 2, vy: -5, dano: 4, esc: 0.7, r: 0.3, dura: 1.4, vGiro: 9, mueve: (c) => c.y > q.suelo(c.x, c.y + 0.3) + 0.1 }); },
  iman: (q) => { q.yo.vy = 11.5; q.traza('onda', q.yo.x, q.yo.y + 0.5, 0.4, 4, 1, -1); for (const e of q.yo.enemigos) if (q.toca(e, q.yo.x, q.yo.y + 0.5, 5, 3)) { e.vx = lado(q.yo.x - e.x) * 11; e.vy = Math.max(e.vy, 3); } q.suena.push('iman'); },
} satisfies Record<string, (q: Mezcla, rival: Luchador, lado: number) => void>;

interface Rareza { pega?: (q: Mezcla, e: Luchador, tipo: TipoAtaque) => number; da?: (q: Mezcla, e: Luchador, tipo: TipoAtaque) => void; sufre?: (q: Mezcla, quita: number, de: Luchador) => number; siempre?: (q: Mezcla) => void }
const RAREZAS: Record<IdRarezas, Rareza> = {
  /** Parte del golpe se la lleva quien lo da. */
  espejo: { sufre: (q, n, de) => { if (de !== q.yo && !de.intocable && de.estado !== 'ko') de.vida = Math.max(1, de.vida - n * 0.25); return n; } },
  vampiro: { da: (q) => { q.yo.vida = Math.min(100, q.yo.vida + 1.4); } },
  retoño: { siempre: (q) => { if (q.sinDano > 1.5) q.yo.vida = Math.min(100, q.yo.vida + 1.9 * PASO); } },
  tercero: { pega: (q) => (q.dados % 3 === 2 ? 2.1 : 1) },
  colera: { pega: (q) => 1 + (100 - q.yo.vida) * 0.009 },
  blando: { sufre: (_q, n) => Math.min(6.5, n) },
  escurridizo: { sufre: (q, n) => (q.tomados % 4 === 0 ? 0 : n) },
  brasas: { da: (q, e) => q.aplica(e, 'quema') },
  pila: { siempre: (q) => { q.yo.energia = Math.min(100, q.yo.energia + 7 * PASO); } },
  pringue: { da: (q, e) => q.aplica(e, 'lento') },
  chiripon: { pega: () => (azar() < 0.22 ? 2.6 : 1) },
  roca: { sufre: (q, n) => (Math.abs(q.yo.vx) < 1 ? n * 0.55 : n) },
  calentito: { pega: (q) => 1 + Math.min(0.8, q.dados * 0.045) },
  ladron: { da: (q, e) => q.aplica(e, 'energia') },
  sorpresa: { da: (q, e) => { if (q.dados % 4 === 0) q.aplica(e, (['encoge', 'reves', 'plomo', 'lento'] as const)[Math.floor(azar() * 4)]); } },
  rebote: { sufre: (q, n, de) => { if (q.tomados % 3 === 0 && de !== q.yo) { q.traza('onda', q.yo.x, q.yo.y + 1, 0.3, 1.8); if (!de.intocable && Math.abs(de.x - q.yo.x) < 2.2) { de.vx = lado(de.x - q.yo.x) * 14; de.vy = 5; } } return n * 0.9; } },
};
