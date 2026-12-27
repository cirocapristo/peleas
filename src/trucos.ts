/** Los trucos de los últimos personajes, los rotos: cada uno guarda y mueve lo suyo. Sin gráficos. */
import { apoyo, ATAQUES, LIMITE, partirPlataforma, PASO, PLATAFORMAS, type Boton, type Luchador, type TipoAtaque } from './combate';
import type { Sonido } from './sonido';

export type Gesto = 'lanza' | 'alza' | 'abre' | 'foto' | 'gira' | 'cuelga' | null;
/** Algo que va por el aire o por el suelo. Miga se los puede comer. */
export interface Pieza { x: number; y: number; vx: number; vy: number; t: number; n: number; r: number }

const tope = (x: number, margen = 0.6) => Math.max(margen - LIMITE, Math.min(LIMITE - margen, x));

export abstract class Truco {
  /** Para la ayuda de abajo: qué hacen I y W, W. */
  abstract readonly ayuda: [string, string];
  piezas: Pieza[] = [];
  gesto: Gesto = null;
  protected quedaGesto = 0;
  /** Lo que tiene que sonar y temblar; el dibujado lo vacía. */
  suena: Sonido[] = [];
  tiembla: { x: number; y: number; fuerza: number }[] = [];
  /** Mientras pega el truco, el golpe no cuenta como dado con los puños. */
  interno = false;
  /** Segundos que le quedan de ser enorme. */
  crece = 0;

  constructor(protected l: Luchador) {}

  /** Devuelve false si ahora no se puede: entonces no gasta energía. */
  abstract poder(rival: Luchador): boolean;
  abstract ulti(rival: Luchador): void;
  abstract salto(rival: Luchador, lado: number): void;
  protected abstract mover(rival: Luchador): void;
  /** Si al bot le conviene usar el poder. */
  quiere(_rival: Luchador, dist: number, mismaAltura: boolean) { return dist < 7 && mismaAltura; }
  /** Multiplica lo que quita un golpe suyo. */
  potencia(_e: Luchador, _tipo: TipoAtaque) { return 1; }
  /** Ha acertado con puño o pie. */
  acierta(_e: Luchador, _tipo: TipoAtaque) {}
  /** El golpe no hace nada ahora: se lo guarda para luego. */
  apunta(_e: Luchador, _dano: number) { return false; }
  /** Esconde el campo y deja solo a los luchadores. */
  get sinCampo() { return false; }
  /** Lo que le acaban quitando de verdad. */
  aguanta(quita: number, _de: Luchador) { return quita; }
  abstract get ocupado(): boolean;
  abstract get enUlti(): boolean;
  /** Qué avisar mientras dura: a quien lo hace y a quien lo sufre. */
  aviso(_mio: boolean): string { return ''; }
  /** El poder no le cuesta energía ahora mismo. */
  get gratis() { return false; }
  /** Desde dónde tira de cajas y barriles, y cuándo los suelta. */
  succion: { x: number; y: number; radio: number } | null = null;
  escupitajo: { x: number; y: number; dir: number } | null = null;
  /** Le acaban de dejar sin vida: true si se levanta. */
  revive() { return false; }
  /** Empieza una ronda. */
  empieza() {}
  /** Por cuánto se multiplica lo que corre. */
  get rapidez() { return 1; }
  /** Está de pie en algo suyo que no es suelo. */
  get pisa() { return false; }
  /** Bloqueando se mueve, y pasa por debajo de los demás. */
  get seDesliza() { return false; }
  /** El campo está boca abajo. */
  get bocaAbajo() { return false; }
  /** Tarda en darse la vuelta. */
  get pesado() { return false; }
  /** Algo que poner junto al nombre. */
  get marcador() { return ''; }

  paso(rival: Luchador) {
    this.quedaGesto -= PASO;
    if (this.quedaGesto <= 0) this.gesto = null;
    if (this.l.estado === 'ko') return this.limpiar();
    this.mover(rival);
  }

  limpiar() {
    this.piezas = [];
    this.gesto = null;
  }

  protected posa(gesto: Gesto, dura: number) {
    this.gesto = gesto;
    this.quedaGesto = dura;
  }

  /** Daño exacto, sin recargar energía: si no, los trucos se pagarían solos. */
  protected pegar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const { l } = this;
    const queda = l.energia;
    this.interno = true;
    const g = e.recibir(tipo, l, origen, dano / (ATAQUES[tipo].dano * l.ficha.fuerza));
    this.interno = false;
    l.energia = queda;
    l.golpesPropios.push(g);
    return g;
  }

  protected cerca(e: Luchador, x: number, y: number, dx: number, dy = 1.1) {
    return !e.intocable && Math.abs(e.x - x) < dx && Math.abs(e.y + 0.9 - y) < dy;
  }

  protected sacude(x: number, y: number, fuerza: number) {
    this.tiembla.push({ x, y, fuerza });
  }
}

/** Carrete, fotógrafa: pega a la foto y le duele al de verdad. */
export class Carrete extends Truco {
  readonly ayuda: [string, string] = ['foto: pégale a ella desde lejos', 'cambiazo por un cartón'];
  foto: { t: number; e: Luchador; golpes: number } | null = null;
  carton: { x: number; y: number; t: number; mira: number; pego: boolean } | null = null;
  album: { t: number; n: number; x: number; y: number; flash: number } | null = null;
  static readonly DURA_FOTO = 5;
  static readonly DISPAROS = 6;

  quiere(rival: Luchador, dist: number) { return !this.foto && !rival.intocable && dist > 1.5; }

  poder(rival: Luchador) {
    if (this.foto || rival.intocable) return false;
    this.foto = { t: 0, e: rival, golpes: 0 };
    this.posa('foto', 0.35);
    this.suena.push('flash');
    return true;
  }

  salto(_rival: Luchador, lado: number) {
    const { l } = this;
    this.carton = { x: l.x, y: apoyo(l.x, l.y), t: 0, mira: l.mira, pego: false };
    l.aparecer(tope(l.x + lado * 2.4), l.y + 0.8);
    l.vy = 9;
    this.suena.push('flash');
  }

  ulti(rival: Luchador) {
    this.album = { t: 0, n: 0, x: rival.x, y: rival.y + 1, flash: 0 };
    this.l.gritar('¡Decid patata!');
    this.suena.push('carrete');
  }

  protected mover(rival: Luchador) {
    const { l, foto: f, carton: c, album: a } = this;
    if (f) {
      f.t += PASO;
      if (f.t > Carrete.DURA_FOTO || f.e.estado === 'ko') this.foto = null;
      else if ((l.estado === 'punetazo' || l.estado === 'patada') && !l.haGolpeado && l.t >= ATAQUES[l.estado].inicio && !f.e.intocable) {
        // De cerca pega a la persona; de lejos, a su foto.
        const natural = Math.abs(f.e.x - l.x) < ATAQUES[l.estado].alcance && Math.abs(f.e.y - l.y) < 1.3;
        if (!natural) {
          l.haGolpeado = true;
          f.golpes++;
          this.pegar(f.e, l.estado === 'patada' ? 7.5 : 4, l.estado, f.e.x - l.mira);
        }
      }
    }
    if (c) {
      c.t += PASO;
      if (!c.pego && c.t > 0.4) {
        c.pego = true;
        this.suena.push('flash');
        for (const e of l.enemigos) if (this.cerca(e, c.x, c.y + 0.9, 1.7)) {
          this.pegar(e, 6, 'patada', c.x);
          if (e.estado === 'aturdido') e.aturdimiento += 0.25;
        }
      }
      if (c.t > 0.9) this.carton = null;
    }
    if (a) {
      a.t += PASO;
      a.flash = Math.max(0, a.flash - PASO);
      const meta = rival.y + 1;
      // El visor sigue al rival, pero va siempre un pelín por detrás.
      a.x += Math.max(-7 * PASO, Math.min(7 * PASO, rival.x - a.x));
      a.y += (meta - a.y) * 0.08;
      if (a.t > 0.7 + a.n * 0.6) {
        a.n++;
        a.flash = 0.25;
        this.suena.push('flash');
        for (const e of l.enemigos) if (this.cerca(e, a.x, a.y - 0.1, 1.25, 1.5)) {
          e.bloqueando = false;
          this.pegar(e, 6.5, 'punetazo', a.x - l.mira * 0.1);
        }
        if (a.n >= Carrete.DISPAROS) this.album = null;
      }
    }
  }

  limpiar() {
    super.limpiar();
    this.foto = this.carton = this.album = null;
  }

  get ocupado() { return this.foto !== null || this.album !== null; }
  get enUlti() { return this.album !== null; }
  aviso(mio: boolean) {
    if (this.album) return mio ? '¡Sesión de fotos!' : '¡No dejes de moverte o sales en la foto!';
    if (this.foto) return mio ? `Tienes su foto: pégale desde donde quieras (${Math.ceil(Carrete.DURA_FOTO - this.foto.t)})` : 'Tiene tu foto: ¡bloquea!';
    return '';
  }
}

/** Tramoya, titiritera: mueve al rival con hilos. */
export class Tramoya extends Truco {
  readonly ayuda: [string, string] = ['hilos: se pega él solo', 'subir colgada'];
  hilos: { t: number; e: Luchador; golpes: number } | null = null;
  tirones: { e: Luchador; t: number }[] = [];
  mengua: { t: number; quienes: Luchador[] } | null = null;
  sube = 0;
  static readonly DURA_MENGUA = 7;

  quiere(rival: Luchador, dist: number) { return !this.hilos && !rival.intocable && dist < 7; }

  poder(rival: Luchador) {
    if (this.hilos || rival.intocable || Math.abs(rival.x - this.l.x) > 8) return false;
    rival.bloqueando = false;
    rival.cambiar('aturdido');
    rival.aturdimiento = 2.2;
    this.hilos = { t: 0, e: rival, golpes: 0 };
    this.posa('alza', 1.7);
    this.suena.push('hilo');
    return true;
  }

  salto() {
    this.sube = 0.5;
    this.l.flotando = true;
    this.suena.push('hilo');
  }

  ulti() {
    const quienes = this.l.enemigos.filter((e) => !e.intocable);
    for (const e of quienes) e.encogido = Tramoya.DURA_MENGUA;
    this.mengua = { t: 0, quienes };
    this.posa('alza', 0.7);
    this.l.gritar('¡Ahora eres un títere!');
    this.suena.push('mengua');
  }

  acierta(e: Luchador) {
    // Tira del hilo: en vez de alejarse, vuelve.
    if (e.estado !== 'aturdido') return;
    e.vx = Math.sign(this.l.x - e.x) * 2.5;
    this.tirones.push({ e, t: 0 });
  }

  protected mover() {
    const { l, hilos: h } = this;
    for (const t of this.tirones) t.t += PASO;
    this.tirones = this.tirones.filter((t) => t.t < 0.25);
    if (this.sube > 0) {
      this.sube = l.estado === 'aturdido' ? 0 : this.sube - PASO;
      l.vy = 7;
    }
    if (this.mengua && (this.mengua.t += PASO) > Tramoya.DURA_MENGUA) this.mengua = null;
    if (!h) return;
    h.t += PASO;
    const { e } = h;
    if (e.estado !== 'aturdido' || l.estado === 'aturdido' || e.intocable) {
      this.hilos = null; // si le pegan a ella, lo suelta
      return;
    }
    e.vx = 0;
    e.aturdimiento = e.t + 0.5;
    if (h.t < 1.4) e.vy = h.t < 0.25 ? 5 : 0.5;
    if (h.golpes < 3 && h.t > 0.45 + h.golpes * 0.32) {
      h.golpes++;
      this.pegar(e, 3.5, 'punetazo', e.x - 0.01 * e.mira);
      e.vx = 0;
    }
    if (h.t >= 1.4) e.vy = -20;
    if (h.t > 1.5 && (e.enSuelo || h.t > 2.4)) {
      this.hilos = null;
      this.sacude(e.x, e.y, 0.3);
      this.suena.push('aplasta');
      this.pegar(e, 6, 'patada');
    }
  }

  limpiar() {
    super.limpiar();
    for (const e of this.mengua?.quienes ?? []) e.encogido = 0;
    this.hilos = this.mengua = null;
    this.tirones = [];
    this.sube = 0;
  }

  get ocupado() { return this.hilos !== null; }
  get enUlti() { return this.mengua !== null; }
  aviso(mio: boolean) {
    if (this.hilos) return mio ? '¡Que baile!' : '¡Te mueve con sus hilos!';
    if (this.mengua) return `${mio ? 'Es un títere: pega la mitad y le duele más' : 'Eres un títere: pegas la mitad. ¡Aguanta!'} (${Math.ceil(Tramoya.DURA_MENGUA - this.mengua.t)})`;
    return '';
  }
}

/** Polo, medio imán: atrae la chatarra y devuelve parte de cada golpe. */
export class Polo extends Truco {
  readonly ayuda: [string, string] = ['lluvia de chatarra', 'repeler todo'];
  /** Segundos desde que ha repelido, para dibujar la onda. */
  onda: { x: number; y: number; t: number } | null = null;
  bola: { t: number; fase: 'junta' | 'rueda'; x: number; y: number; dir: number; botes: number; pegados: Luchador[] } | null = null;
  devueltos = 0;
  static readonly JUNTA = 1.3;

  quiere(rival: Luchador, dist: number) { return !this.piezas.length && !rival.intocable && dist < 10; }

  poder() {
    if (this.piezas.length) return false;
    const { l } = this;
    // Vienen de todas partes, se quedan girando a su alrededor y salen una a una.
    for (let i = 0; i < 4; i++) this.piezas.push({ x: l.x + (i % 2 ? 7 : -7), y: l.y + 1 + i, vx: 0, vy: 0, t: -0.55 - i * 0.22, n: i, r: 0.35 });
    this.posa('alza', 0.6);
    this.suena.push('iman');
    return true;
  }

  salto() {
    const { l } = this;
    l.vy = 14;
    this.onda = { x: l.x, y: l.y, t: 0 };
    this.suena.push('repele');
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.5, 2.7, 1.9)) {
      this.pegar(e, 5, 'patada');
      if (e.estado === 'aturdido') e.vx = (Math.sign(e.x - l.x) || 1) * 13;
    }
  }

  ulti() {
    const { l } = this;
    this.bola = { t: 0, fase: 'junta', x: l.x, y: l.y + 3.2, dir: l.mira, botes: 0, pegados: [] };
    this.posa('alza', Polo.JUNTA);
    l.gritar('¡Chatarrazo!');
    this.suena.push('iman');
  }

  aguanta(quita: number, de: Luchador) {
    if (de !== this.l && this.l.entrena !== 'muneco' && !de.intocable && de.estado !== 'ko') {
      // Polos opuestos: parte del golpe se la lleva quien lo ha dado.
      de.vida = Math.max(1, de.vida - quita * 0.22);
      this.devueltos++;
      this.suena.push('clonc');
    }
    return quita;
  }

  protected mover(rival: Luchador) {
    const { l, bola: b } = this;
    if (this.onda && (this.onda.t += PASO) > 0.4) this.onda = null;
    this.piezas = this.piezas.filter((p) => {
      p.t += PASO;
      if (p.t < 0) {
        const an = p.t * 7 + p.n * 1.57;
        p.x += (l.x + Math.cos(an) * 1.1 - p.x) * 0.14;
        p.y += (l.y + 1.6 + Math.sin(an) * 0.8 - p.y) * 0.14;
        return true;
      }
      if (p.t - PASO < 0) {
        const d = Math.hypot(rival.x - p.x, rival.y + 0.9 - p.y) || 1;
        p.vx = ((rival.x - p.x) / d) * 15;
        p.vy = ((rival.y + 0.9 - p.y) / d) * 15;
        this.suena.push('gancho');
      }
      p.x += p.vx * PASO;
      p.y = Math.max(0.2, p.y + p.vy * PASO);
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y, 0.6)) {
        this.pegar(e, 4, 'punetazo', p.x - Math.sign(p.vx));
        this.suena.push('clonc');
        return false;
      }
      return p.t < 1.1 && Math.abs(p.x) < LIMITE;
    });
    if (!b) return;
    b.t += PASO;
    if (b.fase === 'junta') {
      b.x = l.x;
      b.y = l.y + 3.2;
      for (const e of l.enemigos) if (!e.intocable) e.separacion += Math.sign(l.x - e.x) * Math.min(Math.abs(l.x - e.x), 1.6 * PASO);
      if (b.t < Polo.JUNTA) return;
      Object.assign(b, { t: 0, fase: 'rueda', dir: Math.sign(rival.x - l.x) || l.mira });
      this.suena.push('rueda');
      return;
    }
    b.x += b.dir * 10 * PASO;
    const suelo = apoyo(b.x, Math.max(b.y - 1.1, 0));
    const cae = b.y > suelo + 1.15;
    b.y = Math.max(suelo + 1.1, b.y - 13 * PASO);
    if (cae && b.y <= suelo + 1.15) {
      this.sacude(b.x, suelo, 0.35);
      this.suena.push('aplasta');
    }
    for (const e of l.enemigos) if (!b.pegados.includes(e) && this.cerca(e, b.x, b.y, 1.25, 1.5)) {
      b.pegados.push(e);
      e.bloqueando = false;
      this.pegar(e, 13, 'patada', b.x - b.dir);
      this.sacude(b.x, b.y - 1, 0.3);
    }
    if (Math.abs(b.x) > LIMITE - 1.1) {
      b.x = Math.sign(b.x) * (LIMITE - 1.1);
      b.dir *= -1;
      b.pegados = [];
      this.sacude(b.x, 0, 0.4);
      this.suena.push('clonc');
      if (++b.botes > 2) this.bola = null;
    }
  }

  limpiar() {
    super.limpiar();
    this.onda = this.bola = null;
  }

  get ocupado() { return this.piezas.length > 0 || this.bola !== null; }
  get enUlti() { return this.bola !== null; }
  aviso(mio: boolean) {
    return this.bola ? (mio ? '¡Chatarrazo!' : '¡Salta la bola o súbete a algo! Rebota en las paredes') : '';
  }
}

export interface Planta { x: number; y: number; t: number; muerde: number; aguante: number; golpeada: boolean }
/** Zarza, jardinera salvaje: se cura sola y siembra plantas que muerden. */
export class Zarza extends Truco {
  readonly ayuda: [string, string] = ['sembrar una planta que muerde (hasta 3)', 'liana'];
  plantas: Planta[] = [];
  liana: { x: number; y: number; t: number; pego: boolean } | null = null;
  selva: { t: number; raices: { x: number; y: number; t: number; pego: boolean }[]; n: number } | null = null;
  private sinDano = 0;
  static readonly AVISO = 0.55;

  quiere(_rival: Luchador, dist: number, mismaAltura: boolean) { return this.plantas.length < 3 && dist < 4 && mismaAltura; }

  poder() {
    const { l } = this;
    if (this.plantas.length > 2) this.plantas.shift();
    const x = tope(l.x + l.mira * 1.3);
    this.plantas.push({ x, y: apoyo(x, l.y), t: 0, muerde: 0.5, aguante: 2, golpeada: false });
    this.posa('lanza', 0.3);
    this.suena.push('brota');
    return true;
  }

  salto() {
    const { l } = this;
    this.liana = { x: l.x, y: apoyo(l.x, l.y), t: 0, pego: false };
    l.vy = 15;
    this.suena.push('brota');
  }

  ulti() {
    this.selva = { t: 0, raices: [], n: 0 };
    this.posa('alza', 0.8);
    this.l.gritar('¡A crecer!');
    this.suena.push('brota');
  }

  aguanta(quita: number) {
    this.sinDano = 0;
    return quita;
  }

  protected mover(rival: Luchador) {
    const { l, liana: v, selva: s } = this;
    this.sinDano += PASO;
    if (this.sinDano > 1.5) l.vida = Math.min(100, l.vida + 1.6 * PASO);
    this.plantas = this.plantas.filter((p) => {
      p.t += PASO;
      p.muerde -= PASO;
      for (const e of l.enemigos) {
        const at = e.estado === 'punetazo' || e.estado === 'patada' ? ATAQUES[e.estado] : null;
        const dx = p.x - e.x;
        if (at && e.t >= at.inicio && e.t < at.inicio + PASO * 1.5 && dx * e.mira > -0.2 && Math.abs(dx) < at.alcance && Math.abs(e.y - p.y) < 1.2) {
          p.aguante--;
          this.suena.push('rasga');
        }
        if (p.muerde <= 0 && p.aguante > 0 && this.cerca(e, p.x, p.y + 0.9, 1.45)) {
          p.muerde = 1.15;
          this.pegar(e, 4, 'punetazo', p.x);
          this.suena.push('noam');
        }
      }
      return p.t < 8 && p.aguante > 0;
    });
    if (v) {
      v.t += PASO;
      if (!v.pego && v.t < 0.6) for (const e of l.enemigos) if (this.cerca(e, v.x, v.y + 1.2, 0.9, 1.6)) {
        v.pego = true;
        this.pegar(e, 5, 'patada', v.x);
        if (e.estado === 'aturdido') e.vy = 9;
      }
      if (v.t > 1) this.liana = null;
    }
    if (s) {
      s.t += PASO;
      if (s.n < 7 && s.t > 0.3 + s.n * 0.75) {
        s.n++;
        s.raices.push({ x: rival.x, y: apoyo(rival.x, rival.y), t: 0, pego: false });
      }
      for (const r of s.raices) {
        r.t += PASO;
        if (r.pego || r.t < Zarza.AVISO) continue;
        r.pego = true;
        this.suena.push('brota');
        for (const e of l.enemigos) if (this.cerca(e, r.x, r.y + 1.1, 0.95, 1.5)) {
          e.bloqueando = false;
          this.pegar(e, 7, 'patada', r.x - l.mira * 0.01);
          l.vida = Math.min(100, l.vida + 4);
        }
      }
      s.raices = s.raices.filter((r) => r.t < 1.2);
      if (s.n >= 7 && !s.raices.length) this.selva = null;
    }
  }

  limpiar() {
    super.limpiar();
    this.plantas = [];
    this.liana = this.selva = null;
  }

  get ocupado() { return this.selva !== null; }
  get enUlti() { return this.selva !== null; }
  aviso(mio: boolean) {
    if (this.selva) return mio ? '¡La selva te cura con cada raíz que acierta!' : '¡Muévete! Las raíces salen justo donde estás';
    return !mio && this.plantas.length > 1 ? 'Dale dos golpes a cada planta para arrancarla' : '';
  }
}

/** Jaque, reina de ajedrez: cada tercer golpe vale doble y sus piezas pelean con ella. */
export class Jaque extends Truco {
  readonly ayuda: [string, string] = ['caballo que cae encima', 'enroque: os cambiáis de sitio'];
  cuenta = 0;
  caballo: { x0: number; y0: number; x: number; y: number; ax: number; ay: number; t: number; pego: boolean } | null = null;
  enroque: { t: number; a: [number, number]; b: [number, number] } | null = null;
  peones: { t: number; n: number; fila: { x: number; dir: number; y: number; reina: boolean; t: number; pego: boolean }[] } | null = null;
  static readonly SALTO = 0.75;
  static readonly PEONES = 8;

  quiere(rival: Luchador, dist: number) { return !this.caballo && !rival.intocable && dist < 11; }

  poder(rival: Luchador) {
    if (this.caballo) return false;
    const { l } = this;
    this.caballo = { x0: l.x, y0: l.y + 1, x: l.x, y: l.y + 1, ax: rival.x, ay: apoyo(rival.x, rival.y), t: 0, pego: false };
    this.posa('lanza', 0.35);
    this.suena.push('relincha');
    return true;
  }

  salto(rival: Luchador) {
    const { l } = this;
    if (rival.intocable || rival.pausado > 0) return;
    const [ax, ay, bx, by] = [l.x, l.y, rival.x, rival.y];
    l.aparecer(bx, by);
    rival.aparecer(ax, ay);
    rival.bloqueando = false;
    rival.cambiar('aturdido');
    rival.aturdimiento = 0.5;
    l.vy = 5;
    l.mira = Math.sign(ax - bx) || l.mira;
    this.enroque = { t: 0, a: [ax, ay], b: [bx, by] };
    this.suena.push('ficha');
  }

  ulti() {
    this.peones = { t: 0, n: 0, fila: [] };
    this.posa('alza', 0.8);
    this.l.gritar('¡Jaque mate!');
    this.suena.push('relincha');
  }

  potencia() { return this.cuenta === 2 ? 2 : 1; }

  acierta(_e: Luchador) {
    this.cuenta = (this.cuenta + 1) % 3;
    if (this.cuenta) return;
    this.l.gritar('¡Jaque!');
    this.suena.push('ficha');
  }

  get marcador() { return this.cuenta === 2 ? '¡el próximo vale doble!' : ''; }

  protected mover(rival: Luchador) {
    const { l, caballo: c, peones: p } = this;
    if (this.enroque && (this.enroque.t += PASO) > 0.45) this.enroque = null;
    if (c) {
      c.t += PASO;
      const k = Math.min(1, c.t / Jaque.SALTO);
      if (k < 0.6) {
        c.ax = rival.x;
        c.ay = apoyo(rival.x, rival.y);
      }
      c.x = c.x0 + (c.ax - c.x0) * k;
      c.y = c.y0 + (c.ay - c.y0) * k + Math.sin(k * Math.PI) * 3.4;
      if (k >= 1 && !c.pego) {
        c.pego = true;
        this.sacude(c.ax, c.ay, 0.35);
        this.suena.push('aplasta');
        for (const e of l.enemigos) if (this.cerca(e, c.ax, c.ay + 0.9, 1.25)) this.pegar(e, 12, 'patada', c.ax - Math.sign(c.ax - c.x0) * 0.01);
      }
      if (c.t > Jaque.SALTO + 0.35) this.caballo = null;
    }
    if (p) {
      p.t += PASO;
      if (p.n < Jaque.PEONES && p.t > 0.5 + p.n * 0.5) {
        const lado = p.n % 2 ? 1 : -1;
        const reina = ++p.n === Jaque.PEONES;
        p.fila.push({ x: lado * (LIMITE - 0.3), dir: -lado, y: apoyo(lado * LIMITE, rival.y), reina, t: 0, pego: false });
        this.suena.push(reina ? 'relincha' : 'ficha');
      }
      p.fila = p.fila.filter((q) => {
        q.t += PASO;
        q.x += q.dir * (q.reina ? 12 : 10) * PASO;
        // Van a la altura del rival: también suben a las plataformas.
        const piso = apoyo(q.x, rival.y);
        q.y += Math.max(-14 * PASO, Math.min(9 * PASO, piso - q.y));
        if (!q.pego) for (const e of l.enemigos) if (this.cerca(e, q.x, q.y + (q.reina ? 1.1 : 0.7), q.reina ? 0.95 : 0.65, q.reina ? 1.4 : 0.95)) {
          q.pego = true;
          this.pegar(e, q.reina ? 14 : 6, q.reina ? 'patada' : 'punetazo', q.x - q.dir);
        }
        return Math.abs(q.x) < LIMITE;
      });
      if (p.n >= Jaque.PEONES && !p.fila.length) this.peones = null;
    }
  }

  limpiar() {
    super.limpiar();
    this.caballo = this.enroque = this.peones = null;
    this.cuenta = 0;
  }

  get ocupado() { return this.caballo !== null || this.peones !== null; }
  get enUlti() { return this.peones !== null; }
  aviso(mio: boolean) {
    return this.peones ? (mio ? '¡Al ataque, peones!' : '¡Salta los peones! La última es la reina') : '';
  }
}

/** Tiritón, yeti: enfría a golpes hasta congelar. */
export class Tiriton extends Truco {
  readonly ayuda: [string, string] = ['bola de nieve que crece', 'soplido helado'];
  frio = new Map<Luchador, { n: number; t: number }>();
  hielos: { e: Luchador; t: number; dura: number }[] = [];
  soplo: { x: number; y: number; t: number } | null = null;
  alud: { t: number; dir: number; x: number; pegados: Luchador[] } | null = null;
  static readonly AVISO = 1.1;

  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.piezas.length && !rival.intocable && mismaAltura && dist > 1.5; }

  poder() {
    if (this.piezas.length) return false;
    const { l } = this;
    this.piezas.push({ x: l.x + l.mira * 0.8, y: l.y + 0.4, vx: l.mira * 8.5, vy: 0, t: 0, n: 0, r: 0.35 });
    this.posa('lanza', 0.35);
    this.suena.push('rueda');
    return true;
  }

  salto() {
    const { l } = this;
    this.soplo = { x: l.x, y: l.y, t: 0 };
    l.vy = 11.5;
    this.suena.push('sopla');
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.2, 2.5, 2.2)) {
      this.pegar(e, 3, 'punetazo');
      this.enfria(e, 1);
    }
  }

  ulti() {
    const { l } = this;
    this.alud = { t: 0, dir: l.mira, x: -l.mira * (LIMITE + 2), pegados: [] };
    this.posa('alza', Tiriton.AVISO);
    l.gritar('¡AVALANCHA!');
    this.suena.push('alud');
  }

  acierta(e: Luchador, tipo: TipoAtaque) { this.enfria(e, tipo === 'patada' ? 2 : 1); }

  private enfria(e: Luchador, n: number) {
    if (e.estado === 'ko' || this.hielos.some((h) => h.e === e)) return;
    const f = this.frio.get(e) ?? { n: 0, t: 0 };
    f.n += n;
    f.t = 0;
    this.frio.set(e, f);
    if (f.n >= 5) this.congela(e, 1.3);
  }

  private congela(e: Luchador, dura: number) {
    if (e.intocable || e.renace > 0) return;
    this.frio.delete(e);
    e.bloqueando = false;
    e.cambiar('aturdido');
    e.aturdimiento = dura;
    e.vx = 0;
    this.hielos.push({ e, t: 0, dura });
    this.suena.push('hielo');
  }

  protected mover() {
    const { l, alud: a } = this;
    if (this.soplo && (this.soplo.t += PASO) > 0.45) this.soplo = null;
    for (const [e, f] of this.frio) if ((f.t += PASO) > 4 || e.estado === 'ko') this.frio.delete(e);
    this.hielos = this.hielos.filter((h) => {
      h.t += PASO;
      // De un golpe se rompe el hielo.
      if (h.e.estado !== 'aturdido' || h.e.aturdimiento !== h.dura || h.t > h.dura) {
        this.suena.push('cristal');
        return false;
      }
      h.e.vx = 0;
      return true;
    });
    this.piezas = this.piezas.filter((p) => {
      p.t += PASO;
      p.r = Math.min(0.95, 0.35 + p.t * 0.5);
      p.x += p.vx * PASO;
      p.y = Math.max(apoyo(p.x, p.y - p.r + 0.1) + p.r, p.y - 11 * PASO);
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y + 0.4, p.r + 0.35, p.r + 0.75)) {
        const g = this.pegar(e, 5 + p.r * 8, 'patada', p.x - Math.sign(p.vx));
        if (!g.bloqueado) this.enfria(e, 2);
        this.suena.push('hielo');
        return false;
      }
      return p.t < 2.2 && Math.abs(p.x) < LIMITE - 0.3;
    });
    if (a) {
      a.t += PASO;
      if (a.t < Tiriton.AVISO) return;
      a.x += a.dir * 12.5 * PASO;
      for (const e of l.enemigos) {
        if (a.pegados.includes(e) || e.intocable || e.y > 2.3 || Math.abs(e.x - a.x) > 1.1) continue;
        a.pegados.push(e);
        e.bloqueando = false;
        this.pegar(e, 20, 'patada', a.x - a.dir);
        if (e.estado !== 'ko') this.congela(e, 1.6);
        this.sacude(e.x, 0, 0.5);
      }
      if (Math.abs(a.x) > LIMITE + 4 && Math.sign(a.x) === a.dir) this.alud = null;
    }
  }

  limpiar() {
    super.limpiar();
    this.frio.clear();
    this.hielos = [];
    this.soplo = this.alud = null;
  }

  get ocupado() { return this.piezas.length > 0 || this.alud !== null; }
  get enUlti() { return this.alud !== null; }
  aviso(mio: boolean) {
    if (this.alud) return mio ? '¡Avalancha!' : '¡Súbete a algo alto o salta dos veces!';
    return !mio && this.hielos.length ? '¡Estás congelado!' : '';
  }
}

/** Remiendo, el último: un muñeco cosido con trozos de todos los demás. */
export class Remiendo extends Truco {
  readonly ayuda: [string, string] = ['tirar tres cosas de los demás', 'tornado de trapo'];
  tornado: { t: number; pegados: Luchador[] } | null = null;
  tropa: { t: number; dir: number; espera: number } | null = null;
  private turno = 0;
  puntadas = 0;
  static readonly TOPE = 6;
  static readonly LARGO = 17;

  quiere(rival: Luchador, dist: number) { return !this.piezas.length && !rival.intocable && dist < 10; }

  poder() {
    if (this.piezas.length) return false;
    const { l } = this;
    for (let i = 0; i < 3; i++) this.piezas.push({ x: l.x, y: l.y + 1.6, vx: 0, vy: 0, t: -i * 0.22, n: this.turno++ % 6, r: 0.4 });
    this.posa('lanza', 0.6);
    return true;
  }

  salto() {
    const { l } = this;
    this.tornado = { t: 0, pegados: [] };
    l.vy = 10;
    this.posa('gira', 0.55);
    this.suena.push('sopla');
  }

  ulti() {
    const { l } = this;
    this.tropa = { t: 0, dir: l.mira, espera: 0 };
    this.posa('alza', 1.2);
    l.gritar('¡TODOS A UNA!');
    this.suena.push('tropa');
  }

  aguanta(quita: number) {
    // Un golpe, por fuerte que sea, solo le arranca una puntada.
    if (quita > Remiendo.TOPE) this.puntadas++;
    return Math.min(Remiendo.TOPE, quita);
  }

  /** Por dónde va la cabeza de la estampida. */
  get cabeza() {
    const q = this.tropa;
    return q ? -q.dir * (LIMITE + 2) + q.dir * Math.max(0, q.t - 0.8) * 11 : 0;
  }

  protected mover(rival: Luchador) {
    const { l, tornado: v, tropa: q } = this;
    this.piezas = this.piezas.filter((p) => {
      p.t += PASO;
      if (p.t < 0) return true;
      if (p.t - PASO < 0) {
        Object.assign(p, { x: l.x + l.mira * 0.5, y: l.y + 1.5, vy: 6.5, vx: Math.max(-14, Math.min(14, (rival.x - l.x) / 0.62)) });
        this.suena.push('gancho');
      }
      p.vy -= 20 * PASO;
      p.x += p.vx * PASO;
      p.y += p.vy * PASO;
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y, 0.7, 1.2)) {
        this.pegar(e, 6, 'punetazo', p.x - Math.sign(p.vx));
        return false;
      }
      return p.y > apoyo(p.x, p.y + 0.2) && Math.abs(p.x) < LIMITE;
    });
    if (v) {
      v.t += PASO;
      l.tapada = Math.max(l.tapada, 0.05);
      for (const e of l.enemigos) if (!v.pegados.includes(e) && this.cerca(e, l.x, l.y + 0.9, 1.35, 1.5)) {
        v.pegados.push(e);
        this.pegar(e, 7, 'patada');
      }
      if (v.t > 0.55) this.tornado = null;
    }
    if (q) {
      q.t += PASO;
      q.espera -= PASO;
      const punta = this.cabeza;
      const fin = punta - q.dir * Remiendo.LARGO;
      if (q.espera <= 0) for (const e of l.enemigos) {
        if (e.intocable || e.y > 1.5 || e.x < Math.min(punta, fin) || e.x > Math.max(punta, fin)) continue;
        q.espera = 0.24;
        e.bloqueando = false;
        this.pegar(e, 5, 'punetazo', e.x - q.dir);
      }
      if ((punta - q.dir * Remiendo.LARGO) * q.dir > LIMITE) this.tropa = null;
    }
  }

  limpiar() {
    super.limpiar();
    this.tornado = this.tropa = null;
  }

  get ocupado() { return this.piezas.length > 0 || this.tropa !== null; }
  get enUlti() { return this.tropa !== null; }
  aviso(mio: boolean) {
    return this.tropa ? (mio ? '¡Vienen todos a ayudarte!' : '¡Vienen TODOS! Salta o súbete a algo') : '';
  }
}

/** Vidriera, guerrera de cristal: cuanto más le pegas, más te devuelve. */
export interface Peque { x: number; y: number; vx: number; vy: number; mira: number; t: number; sale: number; espera: number; fuera: number; n: number }
export class Vidriera extends Truco {
  readonly ayuda: [string, string] = ['rayo que quema, congela o ciega', 'romperse y aparecer detrás'];
  /** 0 rojo, 1 azul, 2 amarillo: el que toca ahora. */
  color = 0;
  rayo: { t: number; dir: number; y: number; color: number; x: number; pego: boolean } | null = null;
  arcos: { x: number; y: number; dir: number; t: number; pegados: Luchador[] }[] = [];
  roto: { t: number; de: [number, number]; a: [number, number] } | null = null;
  grietas = 0;
  /** Lo que le han quitado desde la última vez que reventó. */
  guardado = 0;
  vuelta: { t: number; e: Luchador; dano: number; x: number; y: number } | null = null;
  quemados: { e: Luchador; queda: number }[] = [];
  mil: { t: number; peques: Peque[]; robado: number; x: number; y: number } | null = null;
  private corto = false;
  static readonly GRIETAS = 5;
  static readonly CARGA = 0.32;
  static readonly LARGO = 13;
  /** Lo que dura el K.O. de mentira y cuándo se vuelven a juntar. */
  static readonly MENTIRA = 1.3;
  static readonly JUNTA = 5.4;
  static readonly PEQUES = 7;

  /** Hecha trozos: no hay a quién dar. */
  get deshecha() { return this.roto !== null || this.mil !== null; }
  get mintiendo() { return this.mil !== null && this.mil.t < Vidriera.MENTIRA; }

  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.rayo && !this.deshecha && !rival.intocable && mismaAltura && dist < Vidriera.LARGO * 0.8; }

  poder() {
    if (this.rayo || this.deshecha) return false;
    const { l } = this;
    this.rayo = { t: 0, dir: l.mira, y: l.y + 1.15, x: l.x, color: this.color, pego: false };
    this.color = (this.color + 1) % 3;
    this.posa('abre', 0.75);
    this.suena.push('hilo');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.deshecha) return;
    const { l } = this;
    // Si el rival está en medio, se junta justo detrás de él
    const d = (rival.x - l.x) * lado;
    const x = tope(l.x + lado * (d > 0 && d < 5 ? d + 1.3 : 4.2));
    this.roto = { t: 0, de: [l.x, l.y], a: [x, Math.max(l.y, apoyo(x, l.y + 0.5))] };
    l.tapada = Math.max(l.tapada, 0.5);
    this.suena.push('cristal');
  }

  ulti() {
    const { l } = this;
    this.rayo = null;
    this.roto = null;
    this.mil = { t: 0, robado: 0, x: l.x, y: apoyo(l.x, l.y), peques: [] };
    for (let i = 0; i < Vidriera.PEQUES; i++) {
      const a = (i / (Vidriera.PEQUES - 1)) * 2 - 1;
      this.mil.peques.push({ x: tope(l.x + a * 2.2), y: l.y, vx: 0, vy: 0, mira: Math.sign(a) || 1, t: 0, sale: Vidriera.MENTIRA + i * 0.08, espera: 0.3 + i * 0.12, fuera: 0, n: i });
    }
    l.tapada = 0.2;
    this.suena.push('cristal', 'ko');
    this.sacude(l.x, l.y, 0.3);
  }

  aguanta(quita: number, de: Luchador) {
    if (quita < 0.8 || this.l.entrena === 'muneco') return quita;
    this.grietas++;
    this.guardado += quita;
    this.suena.push('canica');
    if (this.grietas >= Vidriera.GRIETAS) {
      this.vuelta = { t: 0, e: de, dano: this.guardado, x: this.l.x, y: this.l.y + 1.1 };
      this.grietas = this.guardado = 0;
      this.l.gritar('¡Tómalo todo!');
      this.suena.push('cristal');
    }
    return quita;
  }

  get marcador() { return this.grietas ? `grietas ${this.grietas} de ${Vidriera.GRIETAS}` : ''; }

  protected mover(rival: Luchador) {
    const { l, rayo: r, roto: q } = this;
    // El brazo es una cuchilla: llega un poco más lejos que un puño
    if (l.estado === 'punetazo' && !l.haGolpeado && l.t >= ATAQUES.punetazo.inicio && !rival.intocable) {
      const d = (rival.x - l.x) * l.mira;
      if (d > ATAQUES.punetazo.alcance && d < 2.3 && Math.abs(rival.y - l.y) < 1.2) {
        l.haGolpeado = true;
        this.pegar(rival, 4, 'punetazo');
      }
    }
    if (l.estado !== 'patada') this.corto = false;
    else if (!this.corto && l.t >= ATAQUES.patada.inicio) {
      this.corto = true;
      this.arcos.push({ x: l.x + l.mira * 1.1, y: l.y + 1, dir: l.mira, t: 0, pegados: [] });
      this.suena.push('sopla');
    }
    this.arcos = this.arcos.filter((a) => {
      a.t += PASO;
      a.x += a.dir * 3.2 * PASO;
      if (a.t > 0.18) for (const e of l.enemigos) if (!a.pegados.includes(e) && this.cerca(e, a.x, a.y, 0.75, 1.3)) {
        a.pegados.push(e);
        this.pegar(e, 3, 'punetazo', a.x - a.dir);
      }
      return a.t < 0.95;
    });
    if (r) {
      r.t += PASO;
      if (r.t < Vidriera.CARGA) {
        r.x = l.x;
        r.y = l.y + 1.15;
        if (l.estado === 'aturdido') this.rayo = null;
      } else if (!r.pego) {
        r.pego = true;
        this.suena.push('rayo', (['quema', 'hielo', 'flash'] as const)[r.color]);
        for (const e of l.enemigos) {
          const d = (e.x - r.x) * r.dir;
          if (e.intocable || d < -0.2 || d > Vidriera.LARGO || Math.abs(e.y + 0.95 - r.y) > 1.15) continue;
          const g = this.pegar(e, 5.5, 'punetazo', r.x);
          if (g.bloqueado || e.estado === 'ko') continue;
          if (r.color === 0) this.quemados.push({ e, queda: 2.4 });
          else if (r.color === 1) { e.aturdimiento += 0.55; e.trastorno = { tipo: 'lento', queda: 2.2 }; }
          else e.ciego = 2.2;
        }
      }
      if (r.t > 0.85) this.rayo = null;
    }
    // El fuego no remata: para ganar hay que dar el último golpe
    this.quemados = this.quemados.filter((b) => {
      b.queda -= PASO;
      if (b.e.estado !== 'ko' && b.e.vida > 1) b.e.vida = Math.max(1, b.e.vida - 2 * PASO);
      return b.queda > 0 && b.e.estado !== 'ko';
    });
    if (q) {
      q.t += PASO;
      l.tapada = Math.max(l.tapada, 0.12);
      l.vy = 0;
      if (q.t >= 0.36) {
        this.roto = null;
        l.aparecer(...q.a);
        l.mira = Math.sign(rival.x - l.x) || l.mira;
        l.vy = 2;
        this.suena.push('campana');
        for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.5, 1.4)) this.pegar(e, 6, 'patada');
      }
    }
    if (this.vuelta) this.devolver(this.vuelta);
    if (this.mil) this.pasoMil(this.mil, rival);
  }

  /** Los trozos de las grietas vuelan hasta quien dio el último golpe. */
  private devolver(v: NonNullable<Vidriera['vuelta']>) {
    v.t += PASO;
    const k = Math.min(1, v.t / 0.4);
    v.x += (v.e.x - v.x) * k * 0.4;
    v.y += (v.e.y + 1 - v.y) * k * 0.4;
    if (v.t < 0.4) return;
    this.vuelta = null;
    if (v.e.intocable) return;
    v.e.bloqueando = false;
    this.pegar(v.e, v.dano, 'patada');
    this.sacude(v.e.x, v.e.y, 0.35);
    this.suena.push('cristal');
  }

  private pasoMil(m: NonNullable<Vidriera['mil']>, rival: Luchador) {
    const { l } = this;
    m.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (l.estado !== 'poder') l.cambiar('poder');
    l.t = 0;
    if (m.t - PASO < Vidriera.MENTIRA && m.t >= Vidriera.MENTIRA) {
      l.gritar('¡Era mentira!');
      this.suena.push('campana', 'tropa');
    }
    const juntando = m.t > Vidriera.JUNTA;
    for (const p of m.peques) {
      if (m.t < p.sale) continue;
      p.t += PASO;
      p.espera -= PASO;
      if (juntando) {
        p.x += (m.x - p.x) * 0.13;
        p.y += (m.y + 0.6 - p.y) * 0.13;
        continue;
      }
      const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
      const e = vivos.length ? vivos[p.n % vivos.length] : rival;
      p.vy -= 26 * PASO;
      p.y += p.vy * PASO;
      const piso = apoyo(p.x, p.y + 0.3);
      if (p.y <= piso) { p.y = piso; p.vy = 0; }
      if (p.fuera > 0) {
        // Se ha llevado un golpe: sale volando y vuelve
        p.fuera -= PASO;
        p.x = tope(p.x + p.vx * PASO, 0.3);
        continue;
      }
      const dx = e.x - p.x;
      p.mira = Math.sign(dx) || p.mira;
      // Lo rodean: cada una tiene su sitio, a un lado o al otro
      const falta = e.x + (p.n % 2 ? 1 : -1) * (0.6 + (p.n >> 1) * 0.42) - p.x;
      p.vx = Math.abs(falta) > 0.15 ? Math.sign(falta) * (6.6 + (p.n % 3) * 0.7) : 0;
      p.x = tope(p.x + p.vx * PASO, 0.3);
      if (p.y <= piso && (e.y > p.y + 0.9 ? Math.abs(dx) < 3 : Math.random() < 0.012)) p.vy = e.y > p.y + 0.9 ? Math.min(17, 8 + (e.y - p.y) * 2.6) : 7;
      if ((e.estado === 'punetazo' || e.estado === 'patada') && !e.intocable && e.t >= ATAQUES[e.estado].inicio && -dx * e.mira > 0 && Math.abs(dx) < ATAQUES[e.estado].alcance && Math.abs(e.y - p.y) < 1.2) {
        p.fuera = 0.8;
        p.vx = e.mira * 7;
        p.vy = 7;
        this.suena.push('canica');
        continue;
      }
      if (p.espera <= 0 && this.cerca(e, p.x, p.y + 0.6, 2.05, 1.2)) {
        p.espera = 0.95 + (p.n % 4) * 0.12;
        const g = this.pegar(e, 2.4, 'punetazo', p.x);
        // Sin esto, siete a la vez no te dejarían moverte nunca
        if (!g.bloqueado) e.aturdimiento = Math.min(e.aturdimiento, 0.1);
        if (!g.bloqueado) m.robado += 2.4;
        this.suena.push('canica');
      }
    }
    if (m.t < Vidriera.JUNTA + 0.6) return;
    this.mil = null;
    l.cambiar('libre');
    l.aparecer(m.x, m.y);
    l.vy = 6;
    l.vida = Math.min(100, l.vida + m.robado);
    this.grietas = this.guardado = 0;
    this.suena.push('campanazo');
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 2.2, 1.8)) this.pegar(e, 7, 'patada');
  }

  limpiar() {
    super.limpiar();
    if (this.mil && this.l.estado === 'poder') this.l.cambiar('libre');
    this.rayo = this.roto = this.vuelta = this.mil = null;
    this.arcos = [];
    this.quemados = [];
  }

  get ocupado() { return this.rayo !== null || this.mil !== null; }
  get enUlti() { return this.mil !== null; }
  aviso(mio: boolean) {
    const m = this.mil;
    if (m && m.t >= Vidriera.MENTIRA) return mio ? `¡Te curas con lo que quitan! ${Math.max(0, Math.ceil(Vidriera.JUNTA - m.t))}` : '¡Era mentira! Dales golpes para quitártelas de encima';
    if (this.quemados.length && !mio) return '¡Te quemas!';
    return !mio && this.grietas === Vidriera.GRIETAS - 1 ? '¡Otro golpe y te lo devuelve todo!' : '';
  }
}

/** Pliegue, samurái de una sola hoja: se dobla él, dobla el campo y dobla al rival. */
export interface Dragon {
  t: number; fase: 'abre' | 'vuela' | 'envuelve' | 'bola' | 'lanza'; x: number; y: number; z: number; a: number; e: Luchador | null; n: number;
  /** Por dónde ha pasado la cabeza: el cuerpo va detrás. */
  rastro: { x: number; y: number; z: number }[]; px: number; py: number; vx: number; vy: number;
}
export class Pliegue extends Truco {
  readonly ayuda: [string, string] = ['doblar el campo y traerte al rival', 'grulla: golpea volando y cae en picado'];
  doblez: { t: number; e: Luchador; x: number; y: number; dir: number; ancho: number } | null = null;
  corte: { t: number; x: number; y: number; dir: number } | null = null;
  grulla = 0;
  picado: { t: number; pego: boolean } | null = null;
  dragon: Dragon | null = null;
  /** Segundos quieto; de perfil no se le puede dar, pero solo aguanta un rato. */
  quieto = 0;
  private cuenta = new Map<Luchador, number>();
  private corto = false;
  static readonly PREPARA = 0.32;
  static readonly CIERRA = 0.2;
  static readonly TARDA_PERFIL = 0.45;
  static readonly DURA_PERFIL = 1.7;
  static readonly MAX = 4;

  get perfil() { return this.quieto > Pliegue.TARDA_PERFIL; }
  get forma(): 'grulla' | 'estrella' | 'dragon' | '' {
    if (this.dragon) return 'dragon';
    if (this.grulla > 0 || this.picado) return 'grulla';
    return this.l.estado === 'patada' && this.l.t > 0.08 && this.l.t < 0.42 ? 'estrella' : '';
  }

  quiere(rival: Luchador, dist: number) { return !this.ocupado && !rival.intocable && rival.enSuelo && dist > 2 && dist < 16; }

  /** Cada tres golpes, un doblez. */
  private marcar(e: Luchador) {
    const n = (this.cuenta.get(e) ?? 0) + 1;
    this.cuenta.set(e, n % 3);
    if (n < 3 || e.dobleces >= Pliegue.MAX) return;
    e.dobleces++;
    this.suena.push('rasga', 'mengua');
    this.l.gritar('¡Doblado!');
  }
  acierta(e: Luchador) { this.marcar(e); }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado) this.marcar(e);
    return g;
  }

  poder(rival: Luchador) {
    if (this.ocupado || rival.intocable) return false;
    const { l } = this;
    const dir = Math.sign(rival.x - l.x) || l.mira;
    this.doblez = { t: 0, e: rival, x: rival.x, y: rival.y, dir, ancho: Math.max(1.2, Math.abs(rival.x - l.x)) };
    this.posa('abre', 0.5);
    this.suena.push('sopla');
    return true;
  }

  salto() {
    if (this.dragon) return;
    this.grulla = 2.4;
    this.suena.push('rasga', 'sopla');
  }

  ulti() {
    const { l } = this;
    this.doblez = this.picado = null;
    this.grulla = 0;
    this.dragon = { t: 0, fase: 'abre', x: l.x, y: l.y + 1, z: 0, a: Math.PI / 2, e: null, n: 0, rastro: [], px: 0, py: 0, vx: 0, vy: 0 };
    l.gritar('¡Mil pliegues!');
    this.suena.push('rasga', 'voltea');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const parado = l.estado === 'libre' && l.enSuelo && Math.abs(l.vx) < 0.6 && !l.bloqueando && !this.ocupado && l.entrena !== 'muneco';
    // Tras un rato de perfil tiene que descansar, aunque siga quieto
    if (this.quieto < 0) this.quieto = Math.min(0, this.quieto + PASO);
    else this.quieto = parado ? this.quieto + PASO : 0;
    if (this.quieto > Pliegue.TARDA_PERFIL + Pliegue.DURA_PERFIL) this.quieto = -1.4;
    if (this.perfil) l.tapada = Math.max(l.tapada, PASO * 2);

    if (l.estado === 'punetazo' && !this.grulla && !l.haGolpeado && l.t >= ATAQUES.punetazo.inicio && !rival.intocable) {
      const d = (rival.x - l.x) * l.mira;
      if (d > ATAQUES.punetazo.alcance && d < 2.5 && Math.abs(rival.y - l.y) < 1.2) {
        l.haGolpeado = true;
        this.dar(rival, 6, 'punetazo');
      }
    }
    if (l.estado !== 'patada') this.corto = false;
    else if (this.forma === 'estrella') {
      if (!this.corto) this.suena.push('sopla');
      this.corto = true;
      l.vx = l.mira * 13;
    }
    if (this.corte && (this.corte.t += PASO) > 0.35) this.corte = null;
    if (this.doblez) this.pasoDoblez(this.doblez);
    this.volar(rival);
    if (this.dragon) this.pasoDragon(this.dragon);
  }

  private pasoDoblez(d: NonNullable<Pliegue['doblez']>) {
    const { l } = this;
    d.t += PASO;
    if (l.estado === 'aturdido' || d.e.estado === 'ko') { this.doblez = null; return; }
    if (d.t < Pliegue.PREPARA) {
      Object.assign(d, { x: d.e.x, y: d.e.y, dir: Math.sign(d.e.x - l.x) || d.dir, ancho: Math.max(1.2, Math.abs(d.e.x - l.x)) });
      return;
    }
    // Quien está en el aire no pisa la hoja: el doblez le pasa por debajo
    if (d.t - PASO < Pliegue.PREPARA) {
      if (d.e.intocable || !d.e.enSuelo) { this.doblez = null; this.suena.push('resbala'); return; }
      this.suena.push('rasga', 'portazo');
    }
    const k = Math.min(1, (d.t - Pliegue.PREPARA) / Pliegue.CIERRA);
    const x = tope(l.x + d.dir * 1.2);
    d.e.bloqueando = false;
    if (k < 1) { d.e.colocar(d.x + (x - d.x) * k, d.y + (l.y - d.y) * k + 0.02); return; }
    d.e.aparecer(x, l.y);
    this.doblez = null;
    this.corte = { t: 0, x, y: l.y + 1, dir: d.dir };
    this.dar(d.e, 10, 'punetazo');
    if (d.e.estado === 'aturdido') d.e.aturdimiento += 0.3;
    this.sacude(x, l.y, 0.2);
  }

  private volar(rival: Luchador) {
    const { l, picado: p } = this;
    if (this.grulla > 0) {
      this.grulla = l.estado === 'aturdido' || (l.enSuelo && l.vy <= 0 && this.grulla < 2.2) ? 0 : Math.max(0, this.grulla - PASO);
      l.vy = Math.max(l.vy, -1.6);
      if (this.grulla > 0 && (l.estado === 'punetazo' || l.estado === 'patada')) {
        l.cambiar('libre');
        this.grulla = 0;
        this.picado = { t: 0, pego: false };
        this.suena.push('voltea');
      }
    }
    if (!p) return;
    p.t += PASO;
    const dx = rival.x - l.x;
    l.vy = -17;
    l.vx = Math.max(-14, Math.min(14, dx * 9));
    if (!p.pego) for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.6, 1.1, 1.3)) {
      p.pego = true;
      this.dar(e, 11, 'patada');
      this.sacude(e.x, e.y, 0.2);
    }
    if (p.pego || (l.enSuelo && p.t > 0.08) || p.t > 1 || l.estado === 'aturdido') {
      this.picado = null;
      if (p.pego) l.vy = 8;
      else this.suena.push('rasga');
    }
  }

  private pasoDragon(d: Dragon) {
    const { l } = this;
    d.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    if (l.estado !== 'poder') l.cambiar('poder');
    l.t = 0;
    const cambia = (fase: Dragon['fase']) => { d.fase = fase; d.t = 0; d.n = 0; };
    const e = d.e;
    if (e && e.estado === 'ko') { this.soltar(d); return; }
    if (e) {
      // Atrapado: ni se mueve ni le pueden dar los demás
      e.cambiar('aturdido');
      e.aturdimiento = 0.3;
      e.tapada = Math.max(e.tapada, PASO * 3);
    }
    if (d.fase === 'abre') {
      d.y += 2.6 * PASO;
      d.x += Math.cos(d.t * 8) * 2 * PASO;
      if (d.t > 0.8) cambia('vuela');
    } else if (d.fase === 'vuela') {
      const presas = l.enemigos.filter((q) => !q.intocable);
      const p = presas.sort((a, b) => Math.abs(a.x - d.x) - Math.abs(b.x - d.x))[0];
      const meta = p ? Math.atan2(p.y + 1 - d.y, p.x - d.x) : Math.atan2(5 - d.y, -d.x);
      const giro = Math.atan2(Math.sin(meta - d.a), Math.cos(meta - d.a));
      const tuerce = (3.5 + d.t * 2.2) * PASO;
      d.a += Math.max(-tuerce, Math.min(tuerce, giro));
      d.x = tope(d.x + Math.cos(d.a) * 12 * PASO);
      d.y = Math.max(0.5, d.y + Math.sin(d.a) * 12 * PASO);
      if (p && Math.hypot(p.x - d.x, p.y + 1 - d.y) < 1.05) {
        d.e = p;
        d.px = p.x;
        d.py = p.y;
        p.bloqueando = false;
        this.suena.push('iman');
        cambia('envuelve');
      } else if (d.t > 5) { this.soltar(d); return; }
    } else if (e && (d.fase === 'envuelve' || d.fase === 'bola')) {
      const arriba = apoyo(d.px, d.py) + 0.7;
      d.py += (arriba - d.py) * 0.08;
      e.colocar(d.px, d.py);
      const v = d.a;
      d.a = v + 11 * PASO;
      const r = d.fase === 'bola' ? Math.max(0.3, 0.95 - d.t) : 0.95;
      d.x = d.px + Math.cos(d.a) * r;
      d.z = Math.sin(d.a) * r;
      d.y = d.py + 1 + Math.sin(d.a * 0.31) * 0.75;
      if (d.fase === 'envuelve') {
        if (d.t > (d.n + 1) * 0.38) {
          d.n++;
          this.apretar(e, 4, 'punetazo');
          this.suena.push('rasga');
          if (d.n === 3) { cambia('bola'); this.suena.push('aplasta'); }
        }
      } else {
        e.arrugado = PASO * 3;
        if (d.t > 0.6) {
          cambia('lanza');
          d.vx = (d.px > 0 ? -1 : 1) * 15;
          d.vy = 8;
          this.suena.push('voltea');
        }
      }
    } else if (e) {
      d.vy -= 24 * PASO;
      d.px = tope(d.px + d.vx * PASO);
      d.py += d.vy * PASO;
      e.arrugado = PASO * 3;
      e.colocar(d.px, Math.max(d.py, 0.02));
      d.z *= 0.9;
      d.y += (d.py + 2.2 - d.y) * 0.1;
      d.x += (d.px - Math.sign(d.vx) * 2 - d.x) * 0.1;
      d.a = Math.atan2(0.2, d.vx);
      if (d.t > 0.12 && d.vy < 0 && d.py <= apoyo(d.px, d.py + 0.5) + 0.05) {
        e.arrugado = 0;
        e.aparecer(d.px, d.py);
        this.apretar(e, 18, 'patada');
        if (e.estado === 'aturdido') e.aturdimiento = 0.9;
        e.tapada = 0;
        this.sacude(d.px, d.py, 0.5);
        this.suena.push('aplasta');
        this.soltar(d);
        return;
      }
    }
    d.rastro.unshift({ x: d.x, y: d.y, z: d.z });
    if (d.rastro.length > 60) d.rastro.pop();
    l.colocar(tope(d.x), Math.max(0.02, d.y - 0.9));
  }

  /** Le pega aunque lo tenga envuelto. */
  private apretar(e: Luchador, dano: number, tipo: TipoAtaque) {
    e.tapada = 0;
    this.dar(e, dano, tipo);
  }

  private soltar(d: Dragon) {
    if (d.e) d.e.arrugado = 0;
    this.dragon = null;
    this.l.cambiar('libre');
    this.l.aparecer(tope(d.x), Math.max(0.02, d.y - 0.9));
  }

  limpiar() {
    super.limpiar();
    if (this.dragon) {
      if (this.dragon.e) this.dragon.e.arrugado = 0;
      if (this.l.estado === 'poder') this.l.cambiar('libre');
    }
    this.dragon = this.doblez = this.corte = this.picado = null;
    this.grulla = this.quieto = 0;
    this.cuenta.clear();
  }

  get marcador() {
    const n = Math.max(0, ...this.l.enemigos.map((e) => e.dobleces));
    return n ? `rival doblado ${n} de ${Pliegue.MAX}` : '';
  }
  get ocupado() { return this.doblez !== null || this.dragon !== null; }
  get enUlti() { return this.dragon !== null; }
  aviso(mio: boolean) {
    const d = this.dragon;
    if (d) return mio ? '¡Eres el dragón!' : d.fase === 'vuela' || d.fase === 'abre' ? '¡Huye del dragón!' : '¡Te está arrugando!';
    if (this.doblez && !mio) return '¡Salta, que dobla el suelo!';
    return this.perfil && !mio ? 'De perfil no le das: espera a que se mueva' : '';
  }
}

/** Cirio, caballero de cera con una llama por cabeza: mientras le quede una vela encendida, no muere. */
export interface Vela { x: number; y: number; t: number; /** Segundos desde que se apagó; -1, encendida. */ apagada: number }
export class Cirio extends Truco {
  readonly ayuda: [string, string] = ['cera que lo deja de estatua', 'humo: caer encima con la espada'];
  velas: Vela[] = [];
  private espera = 1.5;
  private renacer = false;
  /** Segundos desde que volvió a encenderse. */
  renacido = 9;
  estelas: { x: number; y: number; dir: number; t: number; pegados: Luchador[] }[] = [];
  fila: { x: number; y: number; dir: number; t: number; n: number; pegados: Luchador[] } | null = null;
  chorro: { t: number; x: number; y: number; dir: number; largo: number; pego: boolean } | null = null;
  estatuas: { e: Luchador; queda: number }[] = [];
  humo: { t: number; de: [number, number]; a: [number, number]; cae: boolean; pego: boolean } | null = null;
  carga: { t: number; fase: 'noche' | 'sopla' | 'galopa'; dir: number; vuelta: number; pegados: Luchador[]; x: number; y: number } | null = null;
  private corto = '';
  static readonly CABEN = 3;
  static readonly TARDA = 8;
  static readonly FILA = 8;
  static readonly PASO_FILA = 0.85;
  static readonly PREPARA = 0.24;
  static readonly LARGO = 9;
  static readonly NOCHE = 1.3;
  static readonly SOPLA = 0.7;

  get encendidas() { return this.velas.filter((v) => v.apagada < 0); }
  get escondido() { return this.humo !== null && !this.humo.cae; }

  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !rival.intocable && mismaAltura && dist < Cirio.LARGO * 0.75; }

  /** Una estatua de cera se rompe con el doble de daño. */
  potencia(e: Luchador) { return this.estatuas.some((s) => s.e === e) ? 2 : 1; }
  acierta(e: Luchador) { this.romper(e); }
  private romper(e: Luchador) {
    const n = this.estatuas.length;
    this.estatuas = this.estatuas.filter((s) => s.e !== e);
    if (this.estatuas.length === n) return;
    this.suena.push('cristal');
    this.sacude(e.x, e.y, 0.25);
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano * this.potencia(e), tipo, origen);
    this.romper(e);
    return g;
  }

  poder() {
    if (this.ocupado) return false;
    const { l } = this;
    this.chorro = { t: 0, x: l.x, y: l.y + 1.1, dir: l.mira, largo: 0, pego: false };
    this.posa('lanza', 0.75);
    this.suena.push('sopla');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.carga || this.humo) return;
    const { l } = this;
    const dx = rival.x - l.x;
    const encima = !rival.intocable && Math.abs(dx) < 8;
    const x = tope(encima ? rival.x : l.x + lado * 4);
    this.humo = { t: 0, de: [l.x, l.y], a: [x, (encima ? Math.max(rival.y, l.y - 2) : l.y) + 2.6], cae: false, pego: false };
    this.suena.push('apagar');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.chorro = null;
    this.humo = null;
    this.fila = null;
    this.carga = { t: 0, fase: 'noche', dir: Math.sign(rival.x - l.x) || l.mira, vuelta: 0, pegados: [], x: l.x, y: l.y };
    l.gritar('¡Mil velas!');
    this.suena.push('apagar', 'campanazo');
  }

  aguanta(quita: number, _de: Luchador) {
    const { l } = this;
    if (this.renacer) return 0;
    if (l.entrena || quita < l.vida || !this.encendidas.length) return quita;
    // Le han quitado toda la vida, pero queda una vela: se enciende en ella
    this.renacer = true;
    return Math.max(0, l.vida - 1);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.renacido += PASO;
    if (this.renacer) this.reencender();
    this.pasoVelas();
    const e = l.estado;
    if (e !== 'punetazo' && e !== 'patada') this.corto = '';
    else if (this.corto !== e && l.t >= ATAQUES[e].inicio) {
      this.corto = e;
      if (e === 'punetazo') {
        this.estelas.push({ x: l.x + l.mira * 1.15, y: l.y + 1.15, dir: l.mira, t: 0, pegados: [] });
        this.suena.push('quema');
      } else if (l.enSuelo) {
        this.fila = { x: l.x + l.mira * 1.2, y: l.y, dir: l.mira, t: 0, n: 0, pegados: [] };
        this.suena.push('brota');
        this.sacude(l.x, l.y, 0.12);
      }
    }
    if (e === 'punetazo' && !l.haGolpeado && l.t >= ATAQUES.punetazo.inicio && !rival.intocable) {
      const d = (rival.x - l.x) * l.mira;
      if (d > ATAQUES.punetazo.alcance && d < 2.3 && Math.abs(rival.y - l.y) < 1.2) {
        l.haGolpeado = true;
        this.dar(rival, 5, 'punetazo');
      }
    }
    // La raya de fuego se queda un momento en el aire
    this.estelas = this.estelas.filter((q) => {
      q.t += PASO;
      if (q.t > 0.3) for (const r of l.enemigos) if (!q.pegados.includes(r) && this.cerca(r, q.x, q.y, 0.8)) {
        q.pegados.push(r);
        this.dar(r, 3, 'punetazo', q.x - q.dir);
      }
      return q.t < 0.7;
    });
    const f = this.fila;
    if (f) {
      f.t += PASO;
      while (f.n < Cirio.FILA && f.t > f.n * 0.07) {
        const x = f.x + f.dir * f.n * Cirio.PASO_FILA;
        f.n++;
        if (Math.abs(x) > LIMITE - 0.3) { f.n = Cirio.FILA; break; }
        for (const r of l.enemigos) if (!f.pegados.includes(r) && this.cerca(r, x, f.y + 0.7, 0.7)) {
          f.pegados.push(r);
          this.dar(r, 7, 'patada', x - f.dir);
        }
      }
      if (f.t > 1.1) this.fila = null;
    }
    if (this.chorro) this.pasoChorro(this.chorro);
    this.estatuas = this.estatuas.filter((s) => {
      s.queda -= PASO;
      if (s.queda <= 0 || s.e.estado === 'ko' || s.e.intocable) return false;
      s.e.bloqueando = false;
      if (s.e.estado !== 'aturdido') s.e.cambiar('aturdido');
      s.e.aturdimiento = Math.max(s.e.aturdimiento, s.e.t + PASO * 2);
      s.e.vx = 0;
      return true;
    });
    if (this.humo) this.pasoHumo(this.humo);
    if (this.carga) this.pasoCarga(this.carga);
  }

  private pasoVelas() {
    const { l } = this;
    for (const v of this.velas) {
      v.t += PASO;
      if (v.apagada >= 0) { v.apagada += PASO; continue; }
      // Cualquier golpe que pase por encima la apaga, mire a donde mire
      for (const r of l.enemigos) if ((r.estado === 'punetazo' || r.estado === 'patada') && r.t >= ATAQUES[r.estado].inicio && v.t > 0.5 && Math.abs(r.x - v.x) < 1.4 && Math.abs(r.y - v.y) < 1.2) {
        v.apagada = 0;
        this.suena.push('apagar');
        break;
      }
    }
    this.velas = this.velas.filter((v) => v.apagada < 0.9);
    this.espera -= PASO;
    const vivas = this.encendidas;
    if (this.espera > 0 || vivas.length >= Cirio.CABEN || !l.enSuelo || this.ocupado || l.estado !== 'libre' || vivas.some((v) => Math.abs(v.x - l.x) < 2.5)) return;
    this.velas.push({ x: l.x, y: apoyo(l.x, l.y), t: 0, apagada: -1 });
    this.espera = Cirio.TARDA;
    this.suena.push('canica');
  }

  private reencender() {
    const { l } = this;
    this.renacer = false;
    const v = this.encendidas[0];
    if (!v) return;
    this.velas = this.velas.filter((q) => q !== v);
    this.chorro = null;
    this.humo = null;
    this.carga = null;
    l.cambiar('libre');
    l.aparecer(v.x, v.y);
    l.vy = 5;
    l.vida = 22;
    l.tapada = Math.max(l.tapada, 0.7);
    this.renacido = 0;
    this.espera = Math.max(this.espera, Cirio.TARDA);
    this.posa('alza', 0.7);
    l.gritar('¡Sigo encendido!');
    this.suena.push('fuego', 'campanazo');
    this.sacude(l.x, l.y, 0.35);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.9, 1.6)) this.dar(e, 6, 'patada');
  }

  private pasoChorro(c: NonNullable<Cirio['chorro']>) {
    const { l } = this;
    c.t += PASO;
    if (l.estado === 'aturdido') { this.chorro = null; return; }
    if (c.t < Cirio.PREPARA) {
      Object.assign(c, { x: l.x, y: l.y + 1.1, dir: l.mira });
      return;
    }
    if (c.t - PASO < Cirio.PREPARA) this.suena.push('lava');
    if (!c.pego) c.largo = Math.min(Cirio.LARGO, c.largo + 21 * PASO);
    if (!c.pego) for (const e of l.enemigos) {
      const d = (e.x - c.x) * c.dir;
      if (e.intocable || d < -0.2 || d > c.largo + 0.5 || Math.abs(e.y + 0.9 - c.y) > 1.05) continue;
      c.pego = true;
      const g = this.dar(e, 5, 'punetazo', c.x);
      if (!g.bloqueado && e.estado === 'aturdido') {
        this.estatuas.push({ e, queda: 2.2 });
        this.suena.push('hielo');
      }
      break;
    }
    if (c.t > 0.85) this.chorro = null;
  }

  private pasoHumo(h: NonNullable<Cirio['humo']>) {
    const { l } = this;
    h.t += PASO;
    if (!h.cae) {
      l.tapada = Math.max(l.tapada, 0.1);
      l.vy = 0;
      if (h.t < 0.32) return;
      l.aparecer(...h.a);
      h.cae = true;
      h.t = 0;
      this.suena.push('fuego');
    }
    l.vy = -18;
    l.vx = 0;
    for (const e of l.enemigos) if (!h.pego && this.cerca(e, l.x, l.y + 0.6, 1, 1.4)) {
      h.pego = true;
      this.dar(e, 9, 'patada');
      this.sacude(e.x, e.y, 0.2);
    }
    if (!h.pego && !(l.enSuelo && h.t > 0.06) && h.t < 0.9 && l.estado !== 'aturdido') return;
    this.humo = null;
    l.vy = h.pego ? 6 : 0;
  }

  private pasoCarga(c: NonNullable<Cirio['carga']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    if (l.estado !== 'poder') l.cambiar('poder');
    l.t = 0;
    const cambia = (fase: 'sopla' | 'galopa') => { c.fase = fase; c.t = 0; };
    if (c.fase === 'noche') {
      l.vx = 0;
      if (c.t > Cirio.NOCHE) { cambia('sopla'); this.suena.push('sopla'); }
    } else if (c.fase === 'sopla') {
      l.vx = 0;
      if (c.t > Cirio.SOPLA) {
        cambia('galopa');
        c.x = l.x;
        c.y = apoyo(l.x, l.y);
        this.suena.push('relincha', 'fuego');
      }
    } else {
      const p = l.objetivo;
      c.x += c.dir * 14 * PASO;
      // Galopa por el aire si hace falta, pero sube y baja despacio
      c.y += Math.max(-4.5 * PASO, Math.min(4.5 * PASO, Math.max(0, p.y) - c.y));
      l.mira = c.dir;
      for (const e of l.enemigos) if (!c.pegados.includes(e) && this.cerca(e, c.x + c.dir * 0.8, c.y + 1.1, 1.4, 1.5)) {
        c.pegados.push(e);
        e.bloqueando = false;
        this.dar(e, c.vuelta ? 12 : 20, 'patada', c.x - c.dir);
        this.sacude(e.x, e.y, 0.45);
      }
      l.colocar(tope(c.x), c.y + 0.75);
      if (Math.abs(c.x) > LIMITE - 1 && Math.sign(c.x) === c.dir) {
        if (c.vuelta++) {
          this.carga = null;
          l.cambiar('libre');
          l.aparecer(tope(c.x), c.y);
          return;
        }
        c.dir *= -1;
        c.pegados = [];
        this.suena.push('relincha');
      }
    }
  }

  limpiar() {
    super.limpiar();
    if (this.carga && this.l.estado === 'poder') this.l.cambiar('libre');
    this.velas = [];
    this.estelas = [];
    this.estatuas = [];
    this.fila = this.chorro = this.humo = this.carga = null;
    this.renacer = false;
    this.espera = 1.5;
    this.renacido = 9;
  }

  get marcador() { return this.encendidas.length ? `velas ${this.encendidas.length} de ${Cirio.CABEN}` : ''; }
  get ocupado() { return this.chorro !== null || this.carga !== null; }
  get enUlti() { return this.carga !== null; }
  aviso(mio: boolean) {
    if (this.carga) return mio ? '¡A la carga!' : this.carga.fase === 'galopa' ? '¡Salta el caballo!' : '¡Está juntando las llamas!';
    if (!mio && this.estatuas.length) return '¡Eres una estatua de cera!';
    return !mio && this.l.vida < 40 && this.encendidas.length ? 'No puede morir: ¡apágale las velas a golpes!' : '';
  }
}

/** Azogue, metal líquido: cambia de arma, devuelve los golpes y te cambia la vida por la suya. */
export class Azogue extends Truco {
  readonly ayuda: [string, string] = ['espejo: devuelve lo que le peguen', 'lluvia de gotas; L: charco'];
  /** 0 lanza, 1 martillo, 2 guadaña: la del golpe que está dando. */
  arma = 2;
  espejo: { t: number; x: number; y: number; dir: number; roto: number } | null = null;
  reflejo: { t: number; x: number; y: number; dir: number; e: Luchador; pego: boolean } | null = null;
  devuelve: { t: number; e: Luchador; dano: number; x: number; y: number } | null = null;
  pinchos: { t: number; x: number; y: number; pego: boolean }[] = [];
  gotas: { t: number; de: [number, number]; a: [number, number]; pegados: Luchador[] } | null = null;
  cambio: { t: number; fase: 'copia' | 'agarra' | 'mira' | 'rompe'; e: Luchador; x: number; y: number } | null = null;
  /** Segundos hecha un charco; negativos, descansando. */
  charco = 0;
  private antes = '';
  private libra = false;
  static readonly DURA_ESPEJO = 1.25;
  static readonly SALE = 0.75;
  static readonly BROTA = 0.24;
  static readonly DURA_CHARCO = 1.8;
  static readonly COPIA = 0.9;
  static readonly MIRA = 1.3;

  get seDesliza() { return this.charco > 0; }
  get forma(): 'charco' | 'gotas' | 'copia' | '' {
    if (this.cambio) return this.cambio.fase === 'rompe' || (this.cambio.fase === 'copia' && this.cambio.t < 0.45) ? '' : 'copia';
    if (this.gotas) return 'gotas';
    return this.charco > 0 || (this.l.estado === 'patada' && this.l.t < 0.45) ? 'charco' : '';
  }

  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !rival.intocable && mismaAltura && dist < 7; }
  potencia(_e: Luchador, tipo: TipoAtaque) { return tipo === 'punetazo' ? [1, 1.2, 2][this.arma] : 1; }

  poder() {
    if (this.ocupado) return false;
    const { l } = this;
    this.espejo = { t: 0, x: tope(l.x + l.mira * 0.95), y: l.y, dir: l.mira, roto: 0 };
    this.posa('abre', 0.5);
    this.suena.push('hilo');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.cambio || this.gotas) return;
    const { l } = this;
    const d = (rival.x - l.x) * lado;
    // Llueve por encima del rival y se junta al otro lado
    const x = tope(l.x + lado * (d > 0 && d < 6 ? d + 1.5 : 4.5));
    this.gotas = { t: 0, de: [l.x, l.y], a: [x, apoyo(x, l.y + 0.5)], pegados: [] };
    this.suena.push('canica', 'sopla');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.espejo = this.reflejo = this.gotas = null;
    this.charco = 0;
    this.cambio = { t: 0, fase: 'copia', e: rival, x: l.x, y: l.y };
    l.gritar('¡Cambio!');
    this.suena.push('iman');
  }

  aguanta(quita: number, de: Luchador) {
    const m = this.espejo;
    if (!m || m.roto || m.t > Azogue.DURA_ESPEJO || quita < 0.3 || this.l.entrena === 'muneco') return quita;
    // El espejo se lo traga y lo devuelve, un poco más fuerte
    m.roto = PASO;
    this.libra = true;
    this.devuelve = { t: 0, e: de, dano: Math.min(26, 6 + quita * 1.4), x: m.x, y: m.y + 1.1 };
    this.l.gritar('¡Para ti!');
    this.suena.push('cristal', 'repele');
    return 0;
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    if (this.libra) {
      this.libra = false;
      if (l.estado === 'aturdido') l.cambiar('libre');
      l.vx = 0;
      l.tapada = Math.max(l.tapada, 0.25);
    }
    // Agachada a bloquear es un charco; no puede serlo para siempre
    const quiere = l.bloqueando && l.estado === 'libre' && !this.ocupado && l.entrena !== 'muneco';
    if (this.charco < 0) this.charco = Math.min(0, this.charco + PASO);
    else {
      if (quiere && this.charco === 0) this.suena.push('trago');
      this.charco = quiere ? this.charco + PASO : 0;
    }
    if (this.charco > Azogue.DURA_CHARCO) this.charco = -1.2;
    if (this.charco > 0) l.tapada = Math.max(l.tapada, PASO * 2);

    const e = l.estado;
    if (e !== this.antes) {
      this.antes = e;
      if (e === 'punetazo') this.arma = (this.arma + 1) % 3;
      if (e === 'patada') {
        const d = (rival.x - l.x) * l.mira;
        const x = tope(d > -0.5 && d < 8 && !rival.intocable ? rival.x : l.x + l.mira * 3);
        this.pinchos.push({ t: 0, x, y: apoyo(x, Math.max(l.y, rival.y) + 0.3), pego: false });
        this.suena.push('trago');
      }
    }
    if (e === 'punetazo' && !l.haGolpeado && l.t >= ATAQUES.punetazo.inicio) {
      const largo = [3, 2.1, 2.6][this.arma];
      for (const r of l.enemigos) {
        const d = (r.x - l.x) * l.mira;
        // La guadaña barre también por detrás
        if (r.intocable || Math.abs(r.y - l.y) > 1.3 || Math.abs(d) > largo || (d < ATAQUES.punetazo.alcance && !(this.arma === 2 && d < 0))) continue;
        l.haGolpeado = true;
        this.pegar(r, [5, 7, 12][this.arma], this.arma ? 'patada' : 'punetazo');
        if (this.arma) this.sacude(r.x, r.y, 0.18);
      }
    }
    this.pinchos = this.pinchos.filter((p) => {
      p.t += PASO;
      if (p.t - PASO < Azogue.BROTA && p.t >= Azogue.BROTA) this.suena.push('rasga', 'brota');
      if (!p.pego && p.t >= Azogue.BROTA && p.t < 0.5) for (const r of l.enemigos) if (this.cerca(r, p.x, p.y + 0.8, 1, 1.2)) {
        p.pego = true;
        this.pegar(r, 9, 'patada', p.x - l.mira);
      }
      return p.t < 0.75;
    });
    if (this.espejo) this.pasoEspejo(this.espejo, rival);
    if (this.reflejo) this.pasoReflejo(this.reflejo);
    const v = this.devuelve;
    if (v) {
      v.t += PASO;
      const k = Math.min(1, v.t / 0.25);
      v.x += (v.e.x - v.x) * k * 0.45;
      v.y += (v.e.y + 1 - v.y) * k * 0.45;
      if (v.t > 0.25 && (!v.e.intocable || v.t > 1.5)) {
        this.devuelve = null;
        if (!v.e.intocable) {
          v.e.bloqueando = false;
          this.pegar(v.e, v.dano, 'patada', l.x);
          this.sacude(v.e.x, v.e.y, 0.3);
        }
      }
    }
    if (this.gotas) this.pasoGotas(this.gotas, rival);
    if (this.cambio) this.pasoCambio(this.cambio);
  }

  private pasoEspejo(m: NonNullable<Azogue['espejo']>, rival: Luchador) {
    m.t += PASO;
    if (m.roto) {
      if ((m.roto += PASO) > 0.5) this.espejo = null;
      return;
    }
    // Nadie le ha pegado: sale el reflejo del rival a por él
    if (!this.reflejo && m.t >= Azogue.SALE && m.t - PASO < Azogue.SALE && !rival.intocable) {
      this.reflejo = { t: 0, x: m.x, y: m.y, dir: Math.sign(rival.x - m.x) || m.dir, e: rival, pego: false };
      this.suena.push('sombra');
    }
    if (m.t > Azogue.DURA_ESPEJO + 0.2) this.espejo = null;
  }

  private pasoReflejo(r: NonNullable<Azogue['reflejo']>) {
    r.t += PASO;
    if (!r.pego) {
      r.dir = Math.sign(r.e.x - r.x) || r.dir;
      r.x = tope(r.x + r.dir * 9.5 * PASO);
      r.y += Math.max(-6 * PASO, Math.min(6 * PASO, r.e.y - r.y));
      if (this.cerca(r.e, r.x, r.y + 0.9, 1)) {
        r.pego = true;
        r.t = 1.6;
        this.pegar(r.e, 9, 'patada', r.x - r.dir);
      }
    }
    if (r.t > 2 || r.e.estado === 'ko') this.reflejo = null;
  }

  private pasoGotas(g: NonNullable<Azogue['gotas']>, rival: Luchador) {
    const { l } = this;
    g.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    const [a, b] = [Math.min(g.de[0], g.a[0]) - 0.4, Math.max(g.de[0], g.a[0]) + 0.4];
    if (g.t > 0.2) for (const e of l.enemigos) if (!g.pegados.includes(e) && !e.intocable && e.x > a && e.x < b && e.y < Math.max(g.de[1], g.a[1]) + 2.5) {
      g.pegados.push(e);
      this.pegar(e, 7, 'punetazo', g.de[0]);
      this.suena.push('canica');
    }
    if (g.t < 0.5) return;
    this.gotas = null;
    l.aparecer(...g.a);
    l.mira = Math.sign(rival.x - l.x) || l.mira;
  }

  private pasoCambio(c: NonNullable<Azogue['cambio']>) {
    const { l } = this;
    const { e } = c;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    if (l.estado !== 'poder') l.cambiar('poder');
    l.t = 0;
    const cambia = (fase: 'agarra' | 'mira' | 'rompe') => { c.fase = fase; c.t = 0; };
    const fin = () => {
      this.cambio = null;
      l.cambiar('libre');
      l.aparecer(tope(l.x), l.y);
    };
    if (e.estado === 'ko') return fin();
    if (c.fase === 'copia') {
      l.vx = 0;
      if (c.t > Azogue.COPIA) { cambia('agarra'); c.x = l.x; c.y = l.y; }
    } else if (c.fase === 'agarra') {
      const dx = e.x - c.x;
      l.mira = Math.sign(dx) || l.mira;
      c.x = tope(c.x + Math.max(-11.5 * PASO, Math.min(11.5 * PASO, dx)));
      c.y += Math.max(-9 * PASO, Math.min(9 * PASO, e.y - c.y));
      l.colocar(c.x, Math.max(0.02, c.y));
      if (!e.intocable && Math.abs(dx) < 1.1 && Math.abs(e.y - c.y) < 1) {
        cambia('mira');
        c.y = apoyo(e.x, e.y);
        c.x = tope(e.x, 2.2);
        this.suena.push('pausa');
      } else if (c.t > 3) return fin();
    } else if (c.fase === 'mira') {
      const lado = l.mira;
      e.bloqueando = false;
      e.cambiar('aturdido');
      e.aturdimiento = 0.3;
      e.tapada = Math.max(e.tapada, PASO * 3);
      e.mira = -lado;
      e.colocar(c.x + lado * 0.95, c.y + 0.02);
      l.colocar(c.x - lado * 0.95, c.y + 0.02);
      if (c.t > Azogue.MIRA) {
        cambia('rompe');
        // Se cambian las barras; si la del otro estuviera peor, no hay trato
        const [mia, suya] = [l.vida, e.vida];
        if (suya > mia) { l.vida = suya; e.vida = Math.max(1, mia); }
        e.tapada = 0;
        this.pegar(e, 3, 'patada');
        this.suena.push('cristal', 'campanazo');
        this.sacude(c.x, c.y, 0.5);
        l.gritar('¡Gracias por la vida!');
      }
    } else if (c.t > 0.5) fin();
  }

  limpiar() {
    super.limpiar();
    if (this.cambio && this.l.estado === 'poder') this.l.cambiar('libre');
    this.espejo = this.reflejo = this.devuelve = this.gotas = this.cambio = null;
    this.pinchos = [];
    this.charco = 0;
    this.libra = false;
  }

  get marcador() { return `toca ${['lanza', 'martillo', 'guadaña'][(this.arma + 1) % 3]}`; }
  get ocupado() { return (this.espejo !== null && !this.espejo.roto) || this.cambio !== null || this.gotas !== null; }
  get enUlti() { return this.cambio !== null; }
  aviso(mio: boolean) {
    const c = this.cambio;
    if (c) return c.fase === 'rompe' ? (mio ? '¡Ahora su vida es tuya!' : '¡Te ha cambiado la vida!') : mio ? '¡Agárralo!' : c.fase === 'mira' ? '¡Os vais a cambiar la vida!' : '¡Que no te agarre!';
    return !mio && this.espejo && !this.espejo.roto ? '¡No le pegues: el espejo lo devuelve!' : '';
  }
}

/** Calambre, letrero de neón: lo que escribe se hace realidad, y hasta pone las normas. */
export type Norma = 'SALTAR' | 'PEGAR' | 'PARARSE';
export class Calambre extends Truco {
  readonly ayuda: [string, string] = ['escribe PUM, MURO o ZAS', 'viajar por el cable'];
  /** Letras de R-O-T-O encendidas. */
  letras = 0;
  /** Segundos que le quedan de estar roto del todo. */
  roto = 0;
  toca = 0;
  palabras: { tipo: 0 | 1 | 2; t: number; x: number; y: number; hecho: boolean; lados: Map<Luchador, number>; toques: Map<Luchador, number> }[] = [];
  siluetas: { x: number; y: number; mira: number; t: number; pegados: Luchador[] }[] = [];
  cable: { t: number; de: [number, number]; a: [number, number]; pegados: Luchador[] } | null = null;
  cartel: { t: number; norma: Norma } | null = null;
  rayos: { x: number; y: number; t: number }[] = [];
  bums: { x: number; y: number; t: number }[] = [];
  private visto = new Map<Luchador, { suelo: boolean; estado: string; quieto: number; espera: number }>();
  private antes = '';
  private chispa = 0;
  static readonly PALABRAS = ['PUM', 'MURO', 'ZAS'] as const;
  static readonly ESCRIBE = 0.45;
  static readonly DURA_MURO = 4;
  static readonly VIAJE = 0.34;
  static readonly AVISA = 1.2;
  static readonly DURA_CARTEL = 8;
  static readonly DURA_ROTO = 5;

  get rapidez() { return this.roto > 0 ? 1.9 : 1; }
  get norma() { return this.cartel && this.cartel.t > Calambre.AVISA ? this.cartel.norma : null; }

  quiere(rival: Luchador, dist: number) { return !this.ocupado && !rival.intocable && dist < 7; }
  potencia() { return this.roto > 0 ? 1.4 : 1; }

  /** Cada golpe le roba luz al rival y enciende una letra. */
  private enciende(e: Luchador) {
    e.energia = Math.max(0, e.energia - 8);
    if (this.roto > 0) { this.explota(e); return; }
    this.letras++;
    if (this.letras < 4) { this.suena.push('tictac'); return; }
    this.letras = 0;
    this.roto = Calambre.DURA_ROTO;
    this.l.gritar('¡ROTO!');
    this.suena.push('rayo', 'campanazo');
    this.sacude(this.l.x, this.l.y, 0.3);
  }
  private explota(e: Luchador) {
    if (this.chispa > 0 || e.estado === 'ko') return;
    this.chispa = 0.5;
    this.bums.push({ x: e.x, y: e.y + 1, t: 0 });
    this.pegar(e, 5, 'patada');
    this.suena.push('estalla');
    this.sacude(e.x, e.y, 0.2);
  }
  acierta(e: Luchador) { this.enciende(e); }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano * this.potencia(), tipo, origen);
    if (!g.bloqueado) this.enciende(e);
    return g;
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    const tipo = this.toca as 0 | 1 | 2;
    this.toca = (this.toca + 1) % 3;
    const d = rival.x - l.x;
    const dir = Math.sign(d) || l.mira;
    // El muro, a su espalda: para que no pueda huir
    const x = tope(tipo === 1 ? l.x + Math.max(-7, Math.min(7, d)) + dir * 1.5 : l.x + Math.max(-7, Math.min(7, d)), 0.4);
    this.palabras.push({ tipo, t: 0, x, y: tipo === 0 ? Math.max(rival.y, 0) : apoyo(x, rival.y + 0.3), hecho: false, lados: new Map(), toques: new Map() });
    this.posa('alza', 0.45);
    this.suena.push('hilo');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.cable) return;
    const { l } = this;
    const d = (rival.x - l.x) * lado;
    const x = tope(l.x + lado * (d > 0 && d < 7 ? d + 1.5 : 5));
    this.cable = { t: 0, de: [l.x, l.y], a: [x, Math.max(apoyo(x, l.y + 0.5), Math.min(l.y, rival.y))], pegados: [] };
    this.suena.push('apagar');
  }

  ulti() {
    const normas: Norma[] = ['SALTAR', 'PEGAR', 'PARARSE'];
    this.cartel = { t: 0, norma: normas[Math.floor(Math.random() * 3)] };
    this.visto.clear();
    this.l.gritar('¡Norma nueva!');
    this.posa('alza', 0.9);
    this.suena.push('apagar', 'chispas');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.chispa = Math.max(0, this.chispa - PASO);
    this.roto = Math.max(0, this.roto - PASO);
    if (this.roto > 0) for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1)) this.explota(e);
    const e = l.estado;
    if (e !== this.antes) {
      this.antes = e;
      if (e === 'patada') {
        this.siluetas.push({ x: l.x + l.mira * 0.5, y: l.y, mira: l.mira, t: 0, pegados: [] });
        if (this.siluetas.length > 3) this.siluetas.shift();
        this.suena.push('zumbido');
      }
    }
    if (e === 'punetazo' && !l.haGolpeado && l.t >= ATAQUES.punetazo.inicio && !rival.intocable) {
      const d = (rival.x - l.x) * l.mira;
      if (d > ATAQUES.punetazo.alcance && d < 2.6 && Math.abs(rival.y - l.y) < 1.3) {
        l.haGolpeado = true;
        this.dar(rival, 6, 'punetazo');
      }
    }
    this.siluetas = this.siluetas.filter((s) => {
      s.t += PASO;
      if (s.t > 0.35) for (const r of l.enemigos) if (!s.pegados.includes(r) && this.cerca(r, s.x, s.y + 0.9, 0.75, 1.3)) {
        s.pegados.push(r);
        this.dar(r, 5, 'punetazo', s.x - s.mira);
        if (r.estado === 'aturdido') r.aturdimiento += 0.3;
        this.suena.push('chispas');
      }
      return s.t < 2.4;
    });
    this.palabras = this.palabras.filter((p) => this.pasoPalabra(p));
    if (this.cable) this.pasoCable(this.cable, rival);
    if (this.cartel) this.pasoCartel(this.cartel);
    for (const q of [...this.rayos, ...this.bums]) q.t += PASO;
    this.rayos = this.rayos.filter((q) => q.t < 0.35);
    this.bums = this.bums.filter((q) => q.t < 0.45);
  }

  private pasoPalabra(p: Calambre['palabras'][number]) {
    const { l } = this;
    p.t += PASO;
    if (p.t < Calambre.ESCRIBE) return l.estado !== 'aturdido' || p.t > 0.3;
    if (p.tipo === 1) {
      if (!p.hecho) { p.hecho = true; this.suena.push('portazo'); }
      for (const e of l.enemigos) {
        const d = e.x - p.x;
        const lado = p.lados.get(e) ?? (Math.sign(d) || 1);
        p.lados.set(e, lado);
        p.toques.set(e, (p.toques.get(e) ?? 0) - PASO);
        // Que no se cuele: si lo ha cruzado o lo toca, lo devuelve a su lado
        if (d * lado > 0.65 || e.y > p.y + 3.2 || e.y < p.y - 1.5 || e.intocable) {
          if (e.y > p.y + 3.2 || e.intocable) p.lados.delete(e);
          continue;
        }
        const vy = e.vy;
        e.colocar(tope(p.x + lado * 0.7), e.y);
        e.vy = vy;
        if (p.toques.get(e)! <= 0) {
          p.toques.set(e, 0.9);
          this.dar(e, 4, 'punetazo', p.x);
          this.suena.push('chispas');
        }
      }
      return p.t < Calambre.ESCRIBE + Calambre.DURA_MURO;
    }
    if (!p.hecho) {
      p.hecho = true;
      this.suena.push(p.tipo ? 'rayo' : 'estalla');
      this.sacude(p.x, p.y, 0.35);
      if (p.tipo) this.rayos.push({ x: p.x, y: p.y, t: 0 });
      else this.bums.push({ x: p.x, y: p.y + 1, t: 0 });
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y + 1, p.tipo ? 0.95 : 1.7, p.tipo ? 2.2 : 1.7)) this.dar(e, p.tipo ? 12 : 10, 'patada', p.x - (Math.sign(e.x - p.x) || 1));
    }
    return p.t < Calambre.ESCRIBE + 0.35;
  }

  private pasoCable(c: NonNullable<Calambre['cable']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    const k = Math.min(1, c.t / Calambre.VIAJE);
    const [x, y] = [c.de[0] + (c.a[0] - c.de[0]) * k, c.de[1] + (c.a[1] - c.de[1]) * k];
    for (const e of l.enemigos) if (!c.pegados.includes(e) && this.cerca(e, x, y + 1, 0.8, 1.5)) {
      c.pegados.push(e);
      this.dar(e, 8, 'punetazo', c.de[0]);
      this.suena.push('chispas');
    }
    if (k < 1) return;
    this.cable = null;
    l.aparecer(...c.a);
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    this.suena.push('campana');
  }

  private pasoCartel(c: NonNullable<Calambre['cartel']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t < Calambre.AVISA) { l.tapada = Math.max(l.tapada, 0.1); return; }
    if (c.t - PASO < Calambre.AVISA) this.suena.push('campanazo');
    for (const e of l.enemigos) {
      if (e.estado === 'ko') continue;
      const v = this.visto.get(e) ?? { suelo: e.enSuelo, estado: e.estado, quieto: 0, espera: 0 };
      v.espera -= PASO;
      const suelto = e.estado !== 'aturdido' && !e.intocable;
      v.quieto = suelto && Math.abs(e.vx) < 0.9 ? v.quieto + PASO : 0;
      const falta = c.norma === 'SALTAR' ? v.suelo && !e.enSuelo && e.vy > 5 && suelto
        : c.norma === 'PEGAR' ? e.estado !== v.estado && (e.estado === 'punetazo' || e.estado === 'patada' || e.estado === 'poder')
          : v.quieto > 0.5;
      v.suelo = e.enSuelo;
      v.estado = e.estado;
      this.visto.set(e, v);
      if (!falta || v.espera > 0 || e.intocable) continue;
      v.espera = 0.8;
      v.quieto = 0;
      this.rayos.push({ x: e.x, y: e.y, t: 0 });
      e.bloqueando = false;
      this.pegar(e, 12, 'patada');
      if (e.estado === 'aturdido') e.aturdimiento += 0.25;
      this.suena.push('rayo');
      this.sacude(e.x, e.y, 0.35);
    }
    if (c.t > Calambre.AVISA + Calambre.DURA_CARTEL) this.cartel = null;
  }

  limpiar() {
    super.limpiar();
    this.palabras = [];
    this.siluetas = [];
    this.rayos = [];
    this.bums = [];
    this.cable = this.cartel = null;
    this.letras = this.roto = 0;
    this.visto.clear();
  }

  get marcador() { return this.roto > 0 ? '¡ROTO!' : `${'ROTO'.slice(0, this.letras).padEnd(4, '·')} · toca ${Calambre.PALABRAS[this.toca]}`; }
  get ocupado() { return this.cable !== null || this.palabras.some((p) => p.t < Calambre.ESCRIBE) || (this.cartel !== null && this.cartel.t < Calambre.AVISA); }
  get enUlti() { return this.cartel !== null; }
  aviso(mio: boolean) {
    if (this.cartel) return mio ? `Si el rival ${{ SALTAR: 'salta', PEGAR: 'pega', PARARSE: 'se para' }[this.cartel.norma]}, le cae un rayo` : `¡PROHIBIDO ${this.cartel.norma}!`;
    return this.roto > 0 ? (mio ? '¡Todo lo que tocas explota!' : '¡No dejes que te toque!') : '';
  }
}

/** Antifaz, ladrón de caras: cada máscara es otro luchador, con su propia vida. */
export interface Guerrero { x: number; y: number; vy: number; mira: number; t: number; espera: number; fuera: number; fx: number; n: number }
export class Antifaz extends Truco {
  readonly ayuda: [string, string] = ['cambiar de cara', 'dejar la capa y salir detrás'];
  static readonly NOMBRES = ['Tigre', 'Demonio', 'Cuervo', 'Calavera'];
  static readonly DURA_GUERREROS = 5.5;
  /** 0 tigre, 1 demonio, 2 cuervo, 3 calavera. */
  cara = 0;
  /** Lo que le queda a cada máscara; 0, rota. */
  vidas = [100, 100, 100, 100];
  /** Segundos desde el último cambio de cara. */
  cambio = 9;
  rotura: { t: number; cara: number; x: number; y: number } | null = null;
  capa: { x: number; y: number; t: number; mira: number; caza: number } | null = null;
  robo: { t: number; fase: 'mano' | 'guerreros'; x: number; y: number; e: Luchador; guerreros: Guerrero[] } | null = null;
  /** De quién es la cara que lleva robada. */
  robada: Luchador | null = null;
  zarpas: { x: number; y: number; dir: number; t: number; cara: number }[] = [];
  private antes = '';
  private hecho = false;
  private cae = false;
  private aleteos = 0;

  get vivas() { return this.vidas.filter((v, i) => (i === this.cara ? this.l.vida : v) > 0).length; }
  get rapidez() { return [1.45, 0.78, 1.12, 1.05][this.cara]; }
  get libres() { return [0, 1, 2, 3].filter((i) => i !== this.cara && this.vidas[i] > 0); }

  quiere(rival: Luchador, dist: number) { return dist < 2.1 && !rival.intocable && this.libres.length > 0 && this.cambio > 2.5; }
  potencia(_e: Luchador, tipo: TipoAtaque) { return tipo === 'punetazo' ? [0.8, 1.9, 0.8, 1][this.cara] : [0.8, 1.5, 0.8, 0.9][this.cara]; }
  acierta(e: Luchador, tipo: TipoAtaque) {
    if (this.cara === 3) this.chupa(tipo === 'punetazo' ? 5 : 8);
    if (this.cara === 1 && e.estado === 'aturdido') e.aturdimiento += 0.15;
  }
  private chupa(n: number) { this.l.vida = Math.min(100, this.l.vida + n * 0.9); }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado) {
      if (this.cara === 3) this.chupa(dano);
      if (this.cara === 1 && e.estado === 'aturdido') e.aturdimiento += 0.15;
    }
    return g;
  }

  private poner(cara: number) {
    const { l } = this;
    this.vidas[this.cara] = Math.max(0, l.vida);
    this.cara = cara;
    l.vida = this.vidas[cara];
    this.cambio = 0;
    this.piezas = [];
  }

  poder() {
    const sig = [1, 2, 3].map((i) => (this.cara + i) % 4).find((i) => this.vidas[i] > 0);
    if (sig === undefined || (this.robo && this.robo.fase === 'mano')) return false;
    const { l } = this;
    this.poner(sig);
    this.posa('abre', 0.3);
    l.gritar(`¡${Antifaz.NOMBRES[sig]}!`);
    this.suena.push('estalla', (['fuego', 'aplasta', 'palomas', 'susto'] as const)[sig]);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 2.1, 1.6)) this.dar(e, 8, 'patada');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    const { l } = this;
    // El cuervo, después de la capa, sigue aleteando
    if (this.cara === 2) {
      if (++this.aleteos < 5) l.saltosExtra = 1;
      if (this.aleteos > 1) { l.vy = 10.5; this.suena.push('palomas'); return; }
    }
    this.capa = { x: l.x, y: apoyo(l.x, l.y), t: 0, mira: l.mira, caza: 0 };
    const d = rival.x - l.x;
    const cerca = !rival.intocable && Math.abs(d) < 9;
    l.aparecer(tope(cerca ? rival.x + (Math.sign(d) || lado) * 1.25 : l.x + lado * 4), cerca ? rival.y + 0.2 : l.y);
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    l.vy = 3;
    this.suena.push('sombra');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.robo = { t: 0, fase: 'mano', x: l.x, y: l.y + 1.3, e: rival, guerreros: [] };
    this.posa('lanza', 1);
    l.gritar('¡Tu cara es mía!');
    this.suena.push('sombra', 'grito');
  }

  aguanta(quita: number, _de: Luchador) {
    const { l } = this;
    if (this.cae) return 0;
    if (l.entrena || quita < l.vida || !this.libres.length) return quita;
    // Se le rompe la máscara, pero debajo hay otra
    this.cae = true;
    return Math.max(0, l.vida - 1);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.cambio += PASO;
    if (this.cae) this.romperse();
    this.crece = this.cara === 1 ? 0.1 : 0;
    if (l.enSuelo) this.aleteos = 0;
    else if (this.cara === 2) l.vy = Math.max(l.vy, -2.6);
    if (this.rotura && (this.rotura.t += PASO) > 1) this.rotura = null;
    this.zarpas = this.zarpas.filter((z) => (z.t += PASO) < 0.28);

    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    // Al tigre las garras le van más deprisa que a los demás los puños
    if (this.cara === 0 && (e === 'punetazo' || e === 'patada')) l.t += PASO * 0.8;
    if (this.cara === 0 && e === 'patada' && l.t < 0.34) l.vx = l.mira * 11;
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    this.piezas = this.piezas.filter((p) => {
      p.t += PASO;
      p.x += p.vx * PASO;
      p.y += p.vy * PASO;
      for (const r of l.enemigos) if (this.cerca(r, p.x, p.y, 0.55, 1)) {
        this.dar(r, 4.5, 'punetazo', p.x - p.vx);
        return false;
      }
      return p.t < 0.8 && Math.abs(p.x) < LIMITE && p.y > apoyo(p.x, p.y + 0.4) - 0.1;
    });
    const c = this.capa;
    if (c) {
      c.t += PASO;
      if (c.caza > 0) c.caza += PASO;
      else for (const r of l.enemigos) if ((r.estado === 'punetazo' || r.estado === 'patada') && Math.abs(r.x - c.x) < 1.7 && Math.abs(r.y - c.y) < 1.4) {
        c.caza = PASO;
        r.enredado = 2.5;
        r.cambiar('aturdido');
        r.aturdimiento = 0.9;
        this.suena.push('sopla');
        l.gritar('¡Ahí no estoy!');
      }
      if (c.t > 3.5 || c.caza > 0.5) this.capa = null;
    }
    if (this.robada) this.robada.sinCara = true;
    if (this.robo) this.pasoRobo(this.robo);
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l, cara } = this;
    const pie = tipo === 'patada';
    if (cara === 2) {
      // Plumas como cuchillos: tres rectas, o cinco en abanico hacia abajo
      const n = pie ? 5 : 3;
      const dy = Math.max(-0.6, Math.min(0.6, (rival.y - l.y) / Math.max(2, Math.abs(rival.x - l.x))));
      for (let i = 0; i < n; i++) {
        const a = (i - (n - 1) / 2) * (pie ? 0.24 : 0.1) + Math.atan(dy);
        this.piezas.push({ x: l.x + l.mira * 0.6, y: l.y + 1.15, vx: Math.cos(a) * 15 * l.mira, vy: Math.sin(a) * 15, t: 0, n: i, r: a });
      }
      this.suena.push('sopla');
      return;
    }
    const largo = pie ? [2, 2.9, 0, 2.7][cara] : [2, 2.7, 0, 2.3][cara];
    this.zarpas.push({ x: l.x + l.mira * largo * 0.65, y: l.y + 1.1, dir: l.mira, t: 0, cara: pie ? cara + 4 : cara });
    if (cara === 1) { this.sacude(l.x + l.mira * 1.6, l.y, pie ? 0.4 : 0.25); this.suena.push('aplasta'); }
    if (l.haGolpeado) return;
    for (const r of l.enemigos) {
      const d = (r.x - l.x) * l.mira;
      // El pisotón del demonio pega a los dos lados
      if (r.intocable || Math.abs(d) > largo || (d < 0 && !(cara === 1 && pie)) || Math.abs(r.y - l.y) > (cara === 1 ? 1.6 : 1.25)) continue;
      l.haGolpeado = true;
      this.dar(r, pie ? [7, 14, 0, 9][cara] : [4.5, 11, 0, 6][cara], pie || cara === 1 ? 'patada' : 'punetazo');
    }
  }

  private romperse() {
    const { l } = this;
    this.cae = false;
    const vieja = this.cara;
    const sig = this.libres.sort((a, b) => this.vidas[b] - this.vidas[a])[0];
    if (sig === undefined) return;
    this.rotura = { t: 0, cara: vieja, x: l.x, y: l.y + 1.6 };
    l.vida = 0;
    this.poner(sig);
    this.vidas[vieja] = 0;
    l.cambiar('libre');
    l.vx = 0;
    l.tapada = Math.max(l.tapada, 0.9);
    this.posa('abre', 0.5);
    l.gritar(`¡Aún me quedan ${this.vivas}!`);
    this.suena.push('cristal', 'susto');
    this.sacude(l.x, l.y, 0.35);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 2.3, 1.8)) this.dar(e, 6, 'patada');
  }

  private pasoRobo(q: NonNullable<Antifaz['robo']>) {
    const { l } = this;
    q.t += PASO;
    if (q.fase === 'mano') {
      const [dx, dy] = [q.e.x - q.x, q.e.y + 1.5 - q.y];
      const d = Math.hypot(dx, dy) || 1;
      const v = Math.min(d, 11 * PASO);
      q.x += (dx / d) * v;
      q.y += (dy / d) * v;
      l.vx = 0;
      l.tapada = Math.max(l.tapada, 0.1);
      if (d < 0.6 && !q.e.intocable) {
        this.robada = q.e;
        q.e.sinCara = true;
        q.e.bloqueando = false;
        q.e.truco?.limpiar();
        this.pegar(q.e, 8, 'patada', l.x);
        this.suena.push('rasga', 'susto', 'tropa');
        this.sacude(q.e.x, q.e.y, 0.4);
        q.fase = 'guerreros';
        q.t = 0;
        for (let n = 0; n < 4; n++) q.guerreros.push({ x: tope(l.x + (n - 1.5) * 1.3), y: l.y, vy: 7, mira: l.mira, t: 0, espera: 0.4 + n * 0.22, fuera: 0, fx: 0, n });
      } else if (q.t > 2.6) this.robo = null;
      return;
    }
    if (q.t > Antifaz.DURA_GUERREROS) { this.robo = null; return; }
    for (const g of q.guerreros) {
      g.t += PASO;
      g.espera -= PASO;
      const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
      const e = vivos.length ? vivos[g.n % vivos.length] : q.e;
      g.vy -= 26 * PASO;
      g.y += g.vy * PASO;
      const piso = apoyo(g.x, g.y + 0.3);
      if (g.y <= piso) { g.y = piso; g.vy = 0; }
      if (g.fuera > 0) { g.fuera -= PASO; g.x = tope(g.x + g.fx * PASO); continue; }
      const dx = e.x - g.x;
      g.mira = Math.sign(dx) || g.mira;
      const falta = e.x + (g.n % 2 ? 1 : -1) * (g.n > 1 ? 1.8 : 0.85) - g.x;
      if (Math.abs(falta) > 0.15) g.x = tope(g.x + Math.sign(falta) * [8.5, 5, 7, 6.5][g.n] * PASO);
      if (g.y <= piso && e.y > g.y + 0.9 && Math.abs(dx) < 3.5) g.vy = Math.min(17, 8 + (e.y - g.y) * 2.6);
      // De un buen golpe se deshacen un rato
      if ((e.estado === 'punetazo' || e.estado === 'patada') && !e.intocable && e.t >= ATAQUES[e.estado].inicio && -dx * e.mira > 0 && Math.abs(dx) < ATAQUES[e.estado].alcance && Math.abs(e.y - g.y) < 1.2) {
        g.fuera = 0.9;
        g.fx = e.mira * 7;
        g.vy = 6;
        continue;
      }
      if (g.espera <= 0 && this.cerca(e, g.x, g.y + 0.9, 1.9, 1.3)) {
        g.espera = [0.75, 1.5, 1, 1.1][g.n];
        const k = this.pegar(e, [3, 7, 3.5, 4][g.n], 'punetazo', g.x);
        if (!k.bloqueado) {
          e.aturdimiento = Math.min(e.aturdimiento, 0.12);
          if (g.n === 3) this.chupa(4);
        }
      }
    }
  }

  limpiar() {
    super.limpiar();
    this.cara = 0;
    this.vidas = [100, 100, 100, 100];
    this.capa = this.robo = this.rotura = null;
    if (this.robada && this.l.estado !== 'ko') this.robada.sinCara = false;
    this.robada = null;
    this.zarpas = [];
    this.cae = false;
    this.crece = 0;
    this.cambio = 9;
  }

  get marcador() { return `${Antifaz.NOMBRES[this.cara]} · ${this.vivas} ${this.vivas === 1 ? 'cara' : 'caras'}`; }
  get ocupado() { return this.robo?.fase === 'mano'; }
  get enUlti() { return this.robo !== null; }
  aviso(mio: boolean) {
    const q = this.robo;
    if (q) return q.fase === 'mano' ? (mio ? '¡A por su cara!' : '¡Que no te coja la mano!') : mio ? '¡Los cuatro a por él!' : '¡Sin cara, sin poder y sin ulti!';
    return '';
  }
}

/** Eclipse, caballero con un agujero negro en el pecho: se traga golpes, trastos y barras de vida. */
export class Eclipse extends Truco {
  readonly ayuda: [string, string] = ['tragar, y otra vez para escupir', 'caerse por un agujero'];
  static readonly ABRE = 1.8;
  static readonly INTRO = 1.1;
  static readonly TRAGA = 3.9;
  static readonly PORTAL = 5;
  /** De 0 a 100: lo que ha engordado el agujero a base de golpes. */
  masa = 0;
  boca: { t: number; muerde: number } | null = null;
  /** Lo que se ha tragado y aún no ha escupido. */
  carga = 0;
  cosas = 0;
  bala: { x: number; y: number; dir: number; t: number; dano: number; r: number; pegados: Luchador[] } | null = null;
  puno: { x0: number; y0: number; x1: number; y1: number; dir: number; t: number } | null = null;
  arco: { x: number; y: number; dir: number; t: number } | null = null;
  portales: { x: number; y: number; t: number; trampa: boolean }[] = [];
  vuelta: { e: Luchador; dano: number; t: number } | null = null;
  colapso: { t: number; x: number; y: number; golpes: number; presas: { e: Luchador; r: number; a: number }[] } | null = null;
  nova: { x: number; y: number; t: number; chica: boolean } | null = null;
  private antes = '';
  private hecho = false;

  get gratis() { return this.boca !== null || this.carga > 0; }
  get lleno() { return this.masa >= 100; }
  quiere(rival: Luchador, dist: number) { return !this.gratis && !rival.intocable && !this.bala && dist < 6; }
  potencia() { return 1 + this.masa * 0.006; }
  acierta(e: Luchador, tipo: TipoAtaque) { if (tipo === 'patada') this.arrastra(e); }
  private arrastra(e: Luchador) { if (e.estado === 'aturdido') e.vx = (Math.sign(this.l.x - e.x) || 1) * 7; }

  aguanta(quita: number, de: Luchador) {
    if (this.l.entrena) return quita;
    if (this.boca) { this.carga += quita; return 0; }
    if (this.lleno) {
      this.masa = 0;
      this.vuelta = { e: de, dano: Math.max(10, Math.min(30, quita * 2)), t: 0 };
      this.suena.push('traga');
      this.l.gritar('¡Pa dentro!');
      return 0;
    }
    this.masa = Math.min(100, this.masa + quita * 1.7);
    if (this.lleno) this.suena.push('iman');
    return quita;
  }

  /** Lo acerca sin quitarle lo que estuviera haciendo. */
  private jala(e: Luchador, v: number) {
    const d = this.l.x - e.x;
    if (e.intocable || Math.abs(d) < 0.85) return;
    const { vx, vy } = e;
    e.colocar(tope(e.x + Math.sign(d) * Math.min(Math.abs(d) - 0.8, v * PASO)), e.y);
    e.vx = vx;
    e.vy = vy;
  }

  poder() {
    if (this.colapso || this.bala) return false;
    if (this.gratis) { this.escupe(); return true; }
    this.boca = { t: 0, muerde: 0 };
    this.posa('abre', Eclipse.ABRE);
    this.suena.push('traga');
    return true;
  }

  private escupe() {
    const { l } = this;
    this.bala = { x: l.x + l.mira * 0.9, y: l.y + 1.1, dir: l.mira, t: 0, dano: 11 + Math.min(16, this.carga) + this.masa * 0.04, r: 0.65 + Math.min(0.5, this.carga * 0.03), pegados: [] };
    this.escupitajo = { x: l.x + l.mira * 1.1, y: l.y + 1.1, dir: l.mira };
    for (const e of l.enemigos) if (e.mascota && e.mascota.fuera > 0) e.mascota.fuera = 0.4;
    this.boca = null;
    this.carga = this.cosas = 0;
    this.posa('lanza', 0.4);
    this.suena.push('meteorito');
    this.sacude(l.x, l.y, 0.4);
  }

  salto(rival: Luchador, lado: number) {
    const { l } = this;
    const [x, y] = [l.x, apoyo(l.x, l.y)];
    const d = (rival.x - l.x) * lado;
    l.aparecer(tope(l.x + lado * (d > 0 && d < 8 && !rival.intocable ? d + 1.4 : 5)), Math.max(l.y, rival.intocable ? 0 : rival.y));
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    l.vy = 4;
    this.portales = [{ x, y, t: 0, trampa: true }, { x: l.x, y: l.y + 1, t: Eclipse.PORTAL - 0.6, trampa: false }];
    this.suena.push('voltea');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.boca = null;
    this.colapso = { t: 0, x: tope((l.x + rival.x) / 2, 3), y: Math.min(l.y, rival.y) + 3.6, golpes: 0, presas: [] };
    this.posa('alza', Eclipse.TRAGA);
    l.gritar('¡Eclipse total!');
    this.suena.push('apagar', 'campanazo');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      if (e === 'patada') this.media(); else this.traves(rival);
    }
    if (this.puno && (this.puno.t += PASO) > 0.38) this.puno = null;
    if (this.arco && (this.arco.t += PASO) > 0.32) this.arco = null;
    if (this.nova && (this.nova.t += PASO) > 0.9) this.nova = null;
    this.portales = this.portales.filter((p) => this.pasoPortal(p));
    if (!l.entrena && this.masa > 25 && !this.colapso) for (const r of l.enemigos) if (this.cerca(r, l.x, l.y + 0.9, 1.5 + this.masa / 28, 1.6)) this.jala(r, this.masa * 0.017);
    this.succion = null;
    if (this.boca) this.pasoBoca(this.boca);
    if (this.bala) this.pasoBala(this.bala);
    const v = this.vuelta;
    if (v && (v.t += PASO) > 0.22) {
      this.vuelta = null;
      if (!v.e.intocable) {
        this.pegar(v.e, v.dano, 'patada');
        this.nova = { x: v.e.x, y: v.e.y + 1, t: 0.3, chica: true };
        this.suena.push('repele', 'estalla');
        this.sacude(v.e.x, v.e.y, 0.4);
      }
    }
    if (this.colapso) this.pasoColapso(this.colapso);
  }

  /** El puño entra por un agujero y sale por otro, detrás de su cabeza. */
  private traves(rival: Luchador) {
    const { l } = this;
    const d = (rival.x - l.x) * l.mira;
    const llega = !rival.intocable && d > 0 && d < 6.5 && Math.abs(rival.y - l.y) < 3;
    const x1 = llega ? rival.x + l.mira * 0.95 : l.x + l.mira * 2.6;
    this.puno = { x0: l.x + l.mira * 0.95, y0: l.y + 1.2, x1, y1: (llega ? rival.y : l.y) + 1.5, dir: l.mira, t: 0 };
    this.suena.push('burbuja');
    if (!llega || l.haGolpeado) return;
    l.haGolpeado = true;
    this.pegar(rival, 6 * this.potencia(), 'punetazo', x1);
  }

  private media() {
    const { l } = this;
    this.arco = { x: l.x, y: l.y + 0.9, dir: l.mira, t: 0 };
    this.suena.push('fuego');
    if (l.haGolpeado) return;
    for (const e of l.enemigos) {
      const d = (e.x - l.x) * l.mira;
      if (e.intocable || d < -0.3 || d > 2.9 || Math.abs(e.y - l.y) > 1.5) continue;
      l.haGolpeado = true;
      this.pegar(e, 8.5 * this.potencia(), 'patada');
      this.arrastra(e);
    }
  }

  private pasoPortal(p: Eclipse['portales'][number]) {
    p.t += PASO;
    if (p.trampa && p.t > 0.35) for (const e of this.l.enemigos) {
      if (e.intocable || Math.abs(e.x - p.x) > 0.75 || e.y < p.y - 0.3 || e.y > p.y + 0.5) continue;
      // Cae por el agujero y sale por el techo
      this.pegar(e, 9, 'patada');
      if (e.estado === 'ko') return false;
      e.cambiar('aturdido');
      e.aturdimiento = 1.1;
      e.colocar(tope(p.x), 8.2);
      e.vy = -6;
      this.portales.push({ x: p.x, y: 9.6, t: Eclipse.PORTAL - 0.8, trampa: false });
      this.suena.push('voltea');
      return false;
    }
    return p.t < Eclipse.PORTAL;
  }

  private pasoBoca(b: NonNullable<Eclipse['boca']>) {
    const { l } = this;
    const [x, y] = [l.x + l.mira * 0.5, l.y + 1.1];
    b.t += PASO;
    b.muerde -= PASO;
    this.succion = { x, y, radio: 6 };
    for (const e of l.enemigos) {
      if (this.cerca(e, x, y, 6, 2.4)) this.jala(e, 4.2);
      if (b.muerde <= 0 && this.cerca(e, x, y, 1.15, 1.3)) {
        b.muerde = 0.45;
        this.pegar(e, 2.5, 'punetazo', e.x + Math.sign(e.x - l.x));
        this.carga += 2.5;
      }
      // Disparos y mascota, para dentro
      const t = e.truco;
      if (t) {
        const antes = t.piezas.length;
        t.piezas = t.piezas.filter((p) => p.t < 0 || Math.hypot(p.x - x, p.y - y) > 1.7);
        this.traga(antes - t.piezas.length);
      }
      const m = e.mascota;
      if (m && m.fuera <= 0) {
        if (m.disparo && Math.hypot(m.disparo.x - x, m.disparo.y - y) < 1.7) { m.disparo = null; this.traga(1); }
        if (Math.hypot(m.x - x, m.y - y) < 3.2) { m.fuera = 7; m.disparo = null; this.traga(2); }
      }
    }
    if (b.t < Eclipse.ABRE) return;
    this.boca = null;
    this.carga = Math.max(1, this.carga);
  }
  private traga(n: number) {
    if (n <= 0) return;
    this.cosas += n;
    this.carga += n * 3;
    this.suena.push('trago');
  }

  private pasoBala(b: NonNullable<Eclipse['bala']>) {
    b.t += PASO;
    b.x += b.dir * 15 * PASO;
    for (const e of this.l.enemigos) if (!b.pegados.includes(e) && this.cerca(e, b.x, b.y, b.r + 0.35, b.r + 0.9)) {
      b.pegados.push(e);
      this.pegar(e, b.dano, 'patada', b.x - b.dir);
      this.suena.push('estalla');
      this.sacude(e.x, e.y, 0.45);
    }
    if (b.t > 1.2 || Math.abs(b.x) > LIMITE) this.bala = null;
  }

  private pasoColapso(c: NonNullable<Eclipse['colapso']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.1);
    l.vx = 0;
    if (c.t < Eclipse.INTRO) return;
    this.succion = { x: c.x, y: c.y, radio: 99 };
    if (c.t - PASO < Eclipse.INTRO) {
      this.suena.push('traga', 'meteorito');
      for (const e of l.enemigos) if (!e.intocable) c.presas.push({ e, r: Math.min(9, Math.hypot(e.x - c.x, e.y - c.y)), a: Math.atan2(e.y - c.y, e.x - c.x) });
      for (const e of l.enemigos) if (e.mascota) { e.mascota.fuera = Eclipse.TRAGA - Eclipse.INTRO; e.mascota.disparo = null; }
    }
    // Giran cada vez más cerca, sin poder soltarse
    c.presas = c.presas.filter(({ e }) => !e.intocable);
    const k = (c.t - Eclipse.INTRO) / (Eclipse.TRAGA - Eclipse.INTRO);
    for (const p of c.presas) {
      p.r += (Math.max(1.5, 3.4 - k * 2) - p.r) * 0.05;
      p.a += (2 + k * 7) * PASO;
      if (p.e.estado !== 'aturdido') p.e.cambiar('aturdido');
      p.e.aturdimiento = 0.3;
      p.e.colocar(tope(c.x + Math.cos(p.a) * p.r), Math.max(0.05, c.y - 0.9 + Math.sin(p.a) * p.r * 0.75));
    }
    if (k * 5 > c.golpes + 0.5 && c.golpes < 5) {
      c.golpes++;
      for (const { e } of c.presas) this.pegar(e, 5, 'punetazo', c.x);
    }
    if (c.t < Eclipse.TRAGA) return;
    this.colapso = null;
    this.succion = null;
    this.nova = { x: c.x, y: c.y, t: 0, chica: false };
    this.escupitajo = { x: c.x, y: c.y, dir: 0 };
    for (const e of l.enemigos) if (c.presas.some((p) => p.e === e) || this.cerca(e, c.x, c.y, 5, 4)) {
      this.pegar(e, 22, 'patada', c.x);
      if (e.estado === 'aturdido') { e.vy = 7; e.aturdimiento += 0.4; }
    }
    this.suena.push('meteorito', 'estalla', 'cristal');
    this.sacude(c.x, 0, 1);
  }

  limpiar() {
    super.limpiar();
    this.masa = this.carga = this.cosas = 0;
    this.boca = this.bala = this.puno = this.arco = this.vuelta = this.colapso = this.nova = this.succion = null;
    this.portales = [];
  }

  get marcador() { return this.gratis ? (this.boca ? 'tragando…' : '¡I para escupir!') : this.lleno ? '¡agujero lleno!' : `agujero ${Math.round(this.masa)} %`; }
  get ocupado() { return this.colapso !== null; }
  get enUlti() { return this.colapso !== null; }
  aviso(mio: boolean) {
    if (this.colapso) return mio ? '¡Se lo está tragando todo!' : '¡Se está tragando tu barra de vida!';
    return this.lleno && !mio ? '¡Agujero lleno! Si le pegas, te lo devuelve doble' : '';
  }
}

/** Pesadilla, rey de los malos sueños: duerme a golpes, y si lo tumban… era un sueño. */
export class Pesadilla extends Truco {
  readonly ayuda: [string, string] = ['sacar una pesadilla', 'deshacerse en murciélagos'];
  static readonly SUSTOS = ['Cama', 'Payaso', 'Araña'];
  static readonly SALE = 0.5;
  static readonly DURA = [1.6, 1.1, 1.3];
  static readonly VIAJE = 0.36;
  static readonly INTRO = 0.9;
  /** Cuándo pasa cada puerta; en la última está él. */
  static readonly PUERTAS = [1.5, 2.1, 2.7, 3.3, 3.9, 4.8];
  static readonly REBOBINA = 0.95;
  toca = 0;
  susto: { tipo: 0 | 1 | 2; t: number; x: number; y: number; dir: number; golpes: number; presas: Luchador[] } | null = null;
  mano: { t: number; x: number; y: number } | null = null;
  corte: { t: number; x: number; y: number; dir: number } | null = null;
  bandada: { t: number; de: [number, number]; a: [number, number]; pegados: Luchador[] } | null = null;
  /** De 0 a 100, lo que le pesan los ojos a cada rival. */
  sueno = new Map<Luchador, number>();
  dormidos = new Map<Luchador, number>();
  pasillo: { t: number; x: number; y: number; dir: number; n: number; presas: Luchador[] } | null = null;
  rebobina: { t: number; vida: number } | null = null;
  soñado = false;
  private historia: { x: number; y: number; vida: number; otros: [number, number][] }[] = [];
  private cae = false;
  private antes = '';
  private hecho = false;

  /** Dónde pone la camita del rival número i cuando gana. */
  static camita(l: Luchador, i: number): [number, number] { return [tope(l.x + (i ? -1 : 1) * (l.x > 0 ? -2 : 2), 1.6), apoyo(l.x, l.y + 0.2)]; }

  quiere(rival: Luchador, dist: number) { return !this.susto && !this.ocupado && !rival.intocable && dist < 8; }
  potencia(e: Luchador) { return this.dormidos.has(e) ? 3 : 1; }
  acierta(e: Luchador) { this.pesa(e, 20); }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x, sueno = 20) {
    const g = this.pegar(e, dano * this.potencia(e), tipo, origen);
    if (!g.bloqueado) this.pesa(e, sueno);
    return g;
  }

  /** Bostezo, piernas de plomo y a dormir. */
  private pesa(e: Luchador, n: number) {
    if (this.dormidos.delete(e)) { this.sueno.set(e, 0); this.suena.push('susto'); return; }
    if (e.estado === 'ko' || this.pasillo) return;
    const antes = this.sueno.get(e) ?? 0;
    const ahora = antes + n;
    if (antes < 25 && ahora >= 25) this.suena.push('bostezo');
    if (ahora < 100) { this.sueno.set(e, ahora); return; }
    this.sueno.set(e, 0);
    this.dormidos.set(e, 2.6);
    this.suena.push('ronquido');
  }

  aguanta(quita: number) {
    const { l } = this;
    if (this.cae || this.rebobina) return 0;
    if (l.entrena || this.soñado || quita < l.vida || this.historia.length < 20) return quita;
    this.cae = true;
    return Math.max(0, l.vida - 1);
  }

  poder(rival: Luchador) {
    if (this.susto || this.ocupado) return false;
    const { l } = this;
    const tipo = this.toca as 0 | 1 | 2;
    this.toca = (this.toca + 1) % 3;
    const d = Math.max(-8, Math.min(8, rival.x - l.x));
    const dir = Math.sign(d) || l.mira;
    const x = tope(l.x + d - (tipo === 1 ? dir * 1.1 : 0), 0.4);
    this.susto = { tipo, t: 0, x, y: apoyo(x, rival.y + 0.3), dir, golpes: 0, presas: [] };
    this.posa('alza', 0.6);
    this.suena.push((['sombra', 'despertador', 'hilo'] as const)[tipo]);
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.bandada) return;
    const { l } = this;
    const d = (rival.x - l.x) * lado;
    const x = tope(l.x + lado * (d > 0 && d < 8 && !rival.intocable ? d + 1.4 : 5));
    this.bandada = { t: 0, de: [l.x, l.y], a: [x, Math.max(apoyo(x, l.y + 0.5), Math.min(l.y, rival.y))], pegados: [] };
    this.suena.push('palomas');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.susto = null;
    this.pasillo = { t: 0, x: tope(rival.x, 4), y: Math.max(0, apoyo(rival.x, rival.y + 0.2)), dir: Math.sign(rival.x - l.x) || l.mira, n: 0, presas: [] };
    this.posa('abre', Pesadilla.INTRO);
    l.gritar('No despiertes…');
    this.suena.push('apagar', 'campanazo');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    if (this.cae) this.despierta();
    if (this.rebobina) { this.atras(this.rebobina); return; }
    // Nunca bajo el suelo: Caído puede estar tirando a alguien por un agujero
    this.historia.push({ x: l.x, y: Math.max(0.02, l.y), vida: l.vida, otros: l.enemigos.map((e) => [e.x, Math.max(0.02, e.y)]) });
    if (this.historia.length > 300) this.historia.shift();

    for (const [e, s] of this.sueno) {
      this.sueno.set(e, Math.max(0, s - 2.5 * PASO));
      if (s > 55 && e.estado !== 'ko') e.trastorno = { tipo: 'lento', queda: 0.12 };
    }
    for (const [e, q] of this.dormidos) {
      if (q <= 0 || e.estado === 'ko') { this.dormidos.delete(e); continue; }
      this.dormidos.set(e, q - PASO);
      if (e.enSuelo && !e.intocable) {
        if (e.estado !== 'aturdido') e.cambiar('aturdido');
        e.aturdimiento = Math.max(e.aturdimiento, 0.1);
        e.t = 0;
        e.vx = 0;
      }
    }

    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    if (this.mano && (this.mano.t += PASO) > 0.34) this.mano = null;
    if (this.corte && (this.corte.t += PASO) > 0.32) this.corte = null;
    if (this.susto) this.pasoSusto(this.susto);
    if (this.bandada) this.pasoBandada(this.bandada, rival);
    if (this.pasillo) this.pasoPasillo(this.pasillo);
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const pie = tipo === 'patada';
    const largo = pie ? 2.7 : 3.2;
    const d = (rival.x - l.x) * l.mira;
    const llega = !rival.intocable && d > -0.4 && d < largo && Math.abs(rival.y - l.y) < 1.7;
    if (pie) {
      this.corte = { t: 0, x: l.x, y: l.y + 1, dir: l.mira };
      this.suena.push('sopla');
    } else this.mano = { t: 0, x: llega ? rival.x : l.x + l.mira * largo, y: (llega ? rival.y : l.y) + 1.25 };
    if (l.haGolpeado) return;
    for (const e of pie ? l.enemigos : [rival]) {
      const q = (e.x - l.x) * l.mira;
      // La capa corta a los dos lados
      if (e.intocable || Math.abs(q) > largo || (!pie && q < -0.4) || Math.abs(e.y - l.y) > 1.7) continue;
      l.haGolpeado = true;
      this.dar(e, pie ? 8 : 6, tipo);
    }
  }

  private pasoSusto(s: NonNullable<Pesadilla['susto']>) {
    const { l } = this;
    s.t += PASO;
    const listo = s.t - Pesadilla.SALE;
    if (listo >= 0 && listo - PASO < 0) {
      this.sacude(s.x, s.y, 0.35);
      this.suena.push((['noam', 'aplasta', 'rasga'] as const)[s.tipo]);
      const [cx, ancho] = s.tipo === 1 ? [s.x + s.dir * 1, 1.35] : [s.x, s.tipo ? 1 : 1.15];
      s.presas = l.enemigos.filter((e) => this.cerca(e, cx, s.y + 1, ancho, 1.8));
      if (s.tipo === 1) for (const e of s.presas) { this.dar(e, 13, 'patada', s.x - s.dir, 26); if (e.estado === 'aturdido') { e.vx = s.dir * 9; e.vy = 6; } }
      if (s.tipo === 2) for (const e of s.presas) { this.dar(e, 7, 'punetazo', l.x, 30); if (e.estado !== 'ko') { e.cambiar('aturdido'); e.aturdimiento = 1.5; e.enredado = 2; } }
    }
    if (s.tipo === 0 && listo >= 0) {
      s.presas = s.presas.filter((e) => !e.intocable);
      for (const e of s.presas) {
        e.colocar(s.x, s.y + 0.75);
        if (e.estado !== 'aturdido') e.cambiar('aturdido');
        e.aturdimiento = Math.max(e.aturdimiento, 0.15);
      }
      if (s.golpes < 3 && listo >= s.golpes * 0.33) {
        s.golpes++;
        for (const e of s.presas) this.dar(e, 4.5, 'punetazo', l.x, 10);
        if (s.presas.length) this.suena.push('noam');
      }
    }
    if (s.t < Pesadilla.DURA[s.tipo]) return;
    if (s.tipo === 0) for (const e of s.presas) { e.vy = 9; e.vx = s.dir * 4; }
    this.susto = null;
  }

  private pasoBandada(c: NonNullable<Pesadilla['bandada']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    const k = Math.min(1, c.t / Pesadilla.VIAJE);
    const [x, y] = [c.de[0] + (c.a[0] - c.de[0]) * k, c.de[1] + (c.a[1] - c.de[1]) * k];
    for (const e of l.enemigos) if (!c.pegados.includes(e) && this.cerca(e, x, y + 1, 0.9, 1.6)) {
      c.pegados.push(e);
      this.dar(e, 7, 'punetazo', c.de[0]);
      this.suena.push('picotazo');
    }
    if (k < 1) return;
    this.bandada = null;
    l.aparecer(...c.a);
    l.mira = Math.sign(rival.x - l.x) || l.mira;
  }

  private pasoPasillo(c: NonNullable<Pesadilla['pasillo']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (c.t < Pesadilla.INTRO) return;
    if (c.t - PASO < Pesadilla.INTRO) {
      this.dormidos.clear();
      c.presas = l.enemigos.filter((e) => !e.intocable);
      this.suena.push('toctoc');
    }
    c.presas = c.presas.filter((e) => !e.intocable);
    // Corren y corren, pero no se mueven del sitio
    c.presas.forEach((e, i) => {
      const { vx } = e;
      e.perdido = c.dir;
      e.mira = c.dir;
      e.bloqueando = false;
      e.colocar(tope(c.x - c.dir * i * 1.1), c.y + 0.02);
      if (e.estado === 'libre') e.vx = vx;
    });
    const ultima = c.n === Pesadilla.PUERTAS.length - 1;
    if (c.t >= Pesadilla.PUERTAS[c.n]) {
      c.n++;
      for (const e of c.presas) {
        this.pegar(e, ultima ? 22 : 5.5, ultima ? 'patada' : 'punetazo', c.x + c.dir);
        if (!ultima && e.estado === 'aturdido') e.aturdimiento = Math.min(e.aturdimiento, 0.16);
      }
      this.sacude(c.x, c.y, ultima ? 0.9 : 0.25);
      this.suena.push(...(ultima ? (['grito', 'meteorito'] as const) : (['portazo', 'susto'] as const)));
    }
    if (c.n < Pesadilla.PUERTAS.length) return;
    for (const e of l.enemigos) e.perdido = 0;
    for (const e of c.presas) if (e.estado === 'aturdido') { e.vx = -c.dir * 9; e.vy = 7; e.aturdimiento += 0.3; }
    this.pasillo = null;
  }

  private despierta() {
    this.cae = false;
    this.soñado = true;
    this.susto = this.bandada = null;
    if (this.pasillo) { for (const e of this.l.enemigos) e.perdido = 0; this.pasillo = null; }
    this.rebobina = { t: 0, vida: Math.max(35, this.historia[0].vida) };
    this.l.gritar('Era un sueño…');
    this.suena.push('rebobina', 'eco');
  }

  /** Los cinco últimos segundos, al revés. */
  private atras(r: NonNullable<Pesadilla['rebobina']>) {
    const { l } = this;
    r.t += PASO;
    const k = Math.min(1, r.t / Pesadilla.REBOBINA);
    const h = this.historia[Math.round((this.historia.length - 1) * (1 - k))];
    l.tapada = Math.max(l.tapada, 0.5);
    l.cambiar('libre');
    l.colocar(h.x, h.y);
    l.enemigos.forEach((e, i) => {
      if (e.intocable || !h.otros[i]) return;
      e.colocar(...h.otros[i]);
      if (e.estado !== 'aturdido') e.cambiar('aturdido');
      e.aturdimiento = 0.35;
    });
    l.vida += (r.vida - l.vida) * k;
    if (k < 1) return;
    l.vida = r.vida;
    this.rebobina = null;
    this.historia = [];
  }

  limpiar() {
    super.limpiar();
    this.susto = this.mano = this.corte = this.bandada = this.rebobina = null;
    if (this.pasillo) for (const e of this.l.enemigos) e.perdido = 0;
    this.pasillo = null;
    this.sueno.clear();
    this.dormidos.clear();
    this.historia = [];
    this.cae = this.soñado = false;
  }

  get marcador() { return `toca ${Pesadilla.SUSTOS[this.toca]}${this.soñado ? '' : ' · sueño listo'}`; }
  get ocupado() { return this.bandada !== null || this.pasillo !== null || this.rebobina !== null; }
  get enUlti() { return this.pasillo !== null; }
  get sinCampo() { return this.pasillo !== null && this.pasillo.t > Pesadilla.INTRO * 0.75; }
  aviso(mio: boolean) {
    if (this.pasillo) return mio ? '¡Corre, corre, que no llegas!' : '¡No te despiertas!';
    if (this.dormidos.size) return mio ? '¡Se ha dormido! El siguiente golpe hace el triple' : 'Te has dormido… Zzz';
    return !mio && [...this.sueno.values()].some((s) => s > 55) ? 'Te pesan los ojos…' : '';
  }
}

/** Error: salió mal y no debería estar aquí. Estropea botones, copia, borra y cuelga el juego. */
export class Fallo extends Truco {
  readonly ayuda: [string, string] = ['estropear algo del juego', 'salir por un lado y entrar por el otro'];
  static readonly FALLOS = ['Lag', 'Copiar', 'Borrar'];
  static readonly CUELGA = 0.6;
  static readonly AZUL = 5.6;
  static readonly SALIDA = 0.62;
  static readonly COPIAS = 5;
  static readonly PARES: [Boton, Boton][] = [['punetazo', 'saltar'], ['saltar', 'bajar'], ['patada', 'bloquear'], ['bloquear', 'punetazo'], ['poder', 'patada']];
  toca = 0;
  triple: { e: Luchador | null; n: number; t: number; x: number; y: number; dir: number } | null = null;
  estiron: { t: number; x: number; y: number; dir: number } | null = null;
  /** Partidos por la mitad, y cuánto llevan. */
  partidos = new Map<Luchador, number>();
  copias: { t: number; q: { x: number; y: number; vy: number; mira: number; espera: number; pega: number; n: number }[] } | null = null;
  borrado: { t: number; e: Luchador; x: number; y: number; dentro: boolean; x1: number } | null = null;
  fuera: { t: number; lado: number; x: number; y: number; cae: [number, number]; pego: boolean } | null = null;
  azul: { t: number; suma: number; presas: Luchador[] } | null = null;
  /** Segundos de imagen rota, y del cartelito de ERROR. */
  tirones = 0;
  escudo = 9;
  /** Dónde se deshacen los rivales cuando gana; lo pone el dibujado. */
  restos: [number, number][] = [];
  private vaPorBoton = 0;
  private antes = '';
  private hecho = false;

  quiere(rival: Luchador, dist: number) { return !this.ocupado && !this.borrado && !rival.intocable && dist < 7; }
  acierta(e: Luchador) { this.estropea(e); }
  apunta(_e: Luchador, dano: number) {
    if (!this.azul || this.azul.t < Fallo.CUELGA) return false;
    this.azul.suma += dano;
    return true;
  }
  aguanta(quita: number) {
    if (this.l.entrena || quita < 8.5 || this.escudo < 5) return quita;
    this.escudo = 0;
    this.tirones = Math.max(this.tirones, 0.2);
    this.suena.push('repele');
    return 0;
  }

  private estropea(e: Luchador) {
    if (e.estado === 'ko' || e.botones.length >= 3) return;
    const libres = Fallo.PARES.filter(([de]) => !e.botones.some((b) => b.de === de));
    const [de, a] = libres[this.vaPorBoton++ % libres.length];
    e.botones.push({ de, a, queda: 4 });
    this.suena.push('chispas');
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado) this.estropea(e);
    return g;
  }

  poder(rival: Luchador) {
    const { l } = this;
    if (this.ocupado || this.borrado || (this.toca !== 1 && rival.intocable)) return false;
    const tipo = this.toca;
    this.toca = (tipo + 1) % 3;
    this.posa('lanza', 0.4);
    this.tirones = Math.max(this.tirones, 0.12);
    if (tipo === 0) {
      for (const e of l.enemigos) if (!e.intocable && Math.abs(e.x - l.x) < 9) { this.dar(e, 5, 'punetazo'); e.lag = 5; }
      l.gritar('Cargando…');
      this.suena.push('pausa');
    } else if (tipo === 1) {
      this.copias = { t: 0, q: [0, 1, 2].map((n) => ({ x: tope(l.x + (n - 1) * 1.4), y: l.y, vy: 6, mira: l.mira, espera: 0.4 + n * 0.25, pega: 0, n })) };
      l.gritar('¡Copiar y pegar!');
      this.suena.push('flash', 'graba');
    } else {
      this.borrado = { t: 0, e: rival, x: rival.x, y: apoyo(rival.x, rival.y + 0.1), dentro: false, x1: rival.x };
      l.gritar('¿Borrar?');
      this.suena.push('hilo');
    }
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.fuera) return;
    const { l } = this;
    const x = rival.intocable ? l.x + lado * 4 : rival.x - lado * 0.7;
    this.fuera = { t: 0, lado, x: l.x, y: l.y, cae: [tope(x), Math.max(0, rival.intocable ? l.y : rival.y)], pego: false };
    this.tirones = Math.max(this.tirones, 0.15);
    this.suena.push('apagar');
  }

  ulti() {
    this.copias = null;
    this.azul = { t: 0, suma: 0, presas: [] };
    this.tirones = Fallo.CUELGA;
    this.l.gritar('¡Ups!');
    this.suena.push('zumbido', 'apagar');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.escudo += PASO;
    this.tirones = Math.max(0, this.tirones - PASO);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    const g = this.triple;
    if (g) {
      g.t += PASO;
      if (g.e && g.n < 3 && g.t >= g.n * 0.085) {
        g.n++;
        if (!g.e.intocable) this.dar(g.e, 2.8, 'punetazo');
      }
      if (g.t > 0.36) this.triple = null;
    }
    if (this.estiron && (this.estiron.t += PASO) > 0.34) this.estiron = null;
    for (const [x, t] of this.partidos) if (t > 1 || x.estado === 'ko') this.partidos.delete(x); else this.partidos.set(x, t + PASO);
    if (this.copias) this.pasoCopias(this.copias);
    if (this.borrado) this.pasoBorrado(this.borrado);
    if (this.fuera) this.pasoFuera(this.fuera, rival);
    if (this.azul) this.pasoAzul(this.azul);
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const largo = tipo === 'patada' ? 3.1 : 2.5;
    const alcanza = (x: Luchador) => { const d = (x.x - l.x) * l.mira; return !x.intocable && d > -0.3 && d < largo && Math.abs(x.y - l.y) < 1.4; };
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'punetazo') {
      const e = !antes && alcanza(rival) ? rival : null;
      this.triple = { e, n: 0, t: 0, x: e ? e.x : l.x + l.mira * 2, y: (e ?? l).y + 1.25, dir: l.mira };
      this.suena.push('graba');
      return;
    }
    this.estiron = { t: 0, x: l.x, y: l.y + 0.9, dir: l.mira };
    this.suena.push('rasga');
    for (const e of l.enemigos) if (!antes && alcanza(e)) {
      if (this.dar(e, 9, 'patada').bloqueado) continue;
      this.partidos.set(e, 0);
      if (e.estado === 'aturdido') e.aturdimiento += 0.25;
    }
  }

  private pasoCopias(c: NonNullable<Fallo['copias']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t > Fallo.COPIAS) { this.copias = null; this.suena.push('borra'); return; }
    const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
    if (!vivos.length) return;
    for (const g of c.q) {
      g.espera -= PASO;
      g.pega = Math.max(0, g.pega - PASO);
      const e = vivos[g.n % vivos.length];
      g.vy -= 26 * PASO;
      g.y += g.vy * PASO;
      const piso = apoyo(g.x, g.y + 0.3);
      if (g.y <= piso) { g.y = piso; g.vy = 0; }
      g.mira = Math.sign(e.x - g.x) || g.mira;
      const falta = e.x + [-1.1, 1.1, -2][g.n] - g.x;
      if (Math.abs(falta) > 0.15) g.x = tope(g.x + Math.sign(falta) * (6 + g.n * 0.6) * PASO);
      if (g.y <= piso && e.y > g.y + 0.9 && Math.abs(e.x - g.x) < 3.5) g.vy = Math.min(17, 8 + (e.y - g.y) * 2.6);
      if (g.espera > 0 || !this.cerca(e, g.x, g.y + 0.9, 2.1, 1.3)) continue;
      g.espera = 1.15;
      g.pega = 0.28;
      this.pegar(e, 3.2, 'punetazo', g.x);
      if (e.estado === 'aturdido') e.aturdimiento = Math.min(e.aturdimiento, 0.16);
    }
  }

  private pasoBorrado(b: NonNullable<Fallo['borrado']>) {
    const { e } = b;
    b.t += PASO;
    // El recuadro lo sigue un poco; si corre, se escapa
    if (b.t < 0.4) b.x += Math.max(-3 * PASO, Math.min(3 * PASO, e.x - b.x));
    if (!b.dentro) {
      if (b.t < 0.62) return;
      if (e.intocable || Math.abs(e.x - b.x) > 1.05 || Math.abs(e.y - b.y) > 2.2) { this.borrado = null; this.suena.push('mengua'); return; }
      b.dentro = true;
      b.y = apoyo(b.x, e.y + 0.1);
      b.x1 = tope(b.x + (Math.sign(e.x - this.l.x) || this.l.mira) * 4.5);
      this.suena.push('traga', 'portazo');
    }
    if (e.estado === 'ko') { this.borrado = null; return; }
    // Papelera, bola y al suelo
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = 0.5;
    e.arrugado = PASO * 3;
    const k = Math.max(0, (b.t - 1.25) / 0.5);
    e.colocar(b.x + (b.x1 - b.x) * Math.min(1, k), b.y + (k > 0 ? Math.sin(Math.min(1, k) * Math.PI) * 2.6 + 0.02 : 0.02));
    if (b.t - PASO < 1.25 && b.t >= 1.25) this.suena.push('eructo');
    if (k < 1) return;
    e.arrugado = 0;
    this.borrado = null;
    e.aparecer(b.x1, b.y);
    this.dar(e, 13, 'patada', b.x);
    this.sacude(b.x1, b.y, 0.35);
  }

  private pasoFuera(f: NonNullable<Fallo['fuera']>, rival: Luchador) {
    const { l } = this;
    f.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    if (f.t < Fallo.SALIDA) return;
    this.fuera = null;
    l.aparecer(...f.cae);
    l.mira = Math.sign(rival.x - l.x) || f.lado;
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.5, 1.5)) this.dar(e, 9, 'patada');
    this.sacude(l.x, l.y, 0.35);
    this.suena.push('aplasta');
  }

  private pasoAzul(c: NonNullable<Fallo['azul']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t - PASO < Fallo.CUELGA && c.t >= Fallo.CUELGA) {
      c.presas = l.enemigos.filter((e) => !e.intocable);
      this.suena.push('campanazo');
    }
    l.tapada = Math.max(l.tapada, 0.1);
    for (const e of c.t < Fallo.CUELGA ? l.enemigos : c.presas) if (e.estado !== 'ko') e.pausado = PASO * 3;
    if (c.t < Fallo.AZUL) return;
    this.azul = null;
    for (const e of c.presas) {
      e.pausado = 0;
      this.pegar(e, Math.min(50, 22 + c.suma * 0.75), 'patada');
      if (e.estado === 'aturdido') { e.vy = 7; e.aturdimiento += 0.4; }
    }
    this.tirones = 0.25;
    this.sacude(l.x, l.y, 0.8);
    this.suena.push('cristal', 'meteorito');
  }

  limpiar() {
    super.limpiar();
    if (this.azul) for (const e of this.l.enemigos) e.pausado = 0;
    if (this.borrado?.dentro) this.borrado.e.arrugado = 0;
    this.triple = this.estiron = this.copias = this.borrado = this.fuera = this.azul = null;
    this.partidos.clear();
    this.tirones = 0;
    this.escudo = 9;
    this.restos = [];
  }

  get sinCampo() { return this.azul !== null && this.azul.t > Fallo.CUELGA; }
  get marcador() { return `toca ${Fallo.FALLOS[this.toca]}`; }
  get ocupado() { return this.fuera !== null || (this.azul !== null && this.azul.t < Fallo.CUELGA); }
  get enUlti() { return this.azul !== null; }
  aviso(mio: boolean) {
    if (this.azul) return mio ? '¡Pégale! Le llegará todo al 100 %' : 'El juego no responde…';
    if (mio) return '';
    const yo = this.l.objetivo;
    return yo?.lag > 0 ? 'Vas con retraso…' : yo?.botones.length ? '¡Tienes botones estropeados!' : '';
  }
}

/** Bestia: un cazador con un monstruo encadenado a la espalda. Cinco cadenas, y luego… */
export class Bestia extends Truco {
  readonly ayuda: [string, string] = ['abrir un candado', 'engancharse con la cadena'];
  static readonly CANDADOS = ['Boca', 'Zarpas', 'Rugido'];
  static readonly SUELTA = 9;
  /** Cuándo ataca desde la oscuridad, cuándo se lo traga y cuándo lo escupe. */
  static readonly ATAQUES = [1.3, 1.8, 2.25, 2.65, 3, 3.3];
  static readonly TRAGA = 4.3;
  static readonly ESCUPE = 5.3;
  cadenas = 5;
  /** Segundos que le quedan de estar suelta. */
  suelta = 0;
  /** Segundos desde que se rompió la última cadena. */
  rota = 9;
  toca = 0;
  latigo: { t: number; x: number; y: number; dir: number; segundo: boolean } | null = null;
  salton: { t: number; dir: number; hecho: boolean } | null = null;
  muerde: { t: number; e: Luchador | null; golpes: number; dir: number } | null = null;
  garras: { x: number; y: number; dir: number; t: number; pegados: Luchador[] } | null = null;
  rugido: { t: number; x: number; y: number; dir: number } | null = null;
  gancho: { t: number; de: [number, number]; a: [number, number]; e: Luchador | null } | null = null;
  noche: { t: number; n: number; lado: number; e: Luchador; x: number; y: number; dentro: boolean } | null = null;
  babas = new Map<Luchador, number>();
  private golpes = 0;
  private antes = '';
  private hecho = false;

  get rapidez() { return this.suelta > 0 ? 1.65 : 1; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.garras && !this.rugido && this.suelta <= 0 && !rival.intocable && mismaAltura && dist < [2.9, 6.5, 5][this.toca]; }
  acierta() { this.tensa(); }

  /** Cada tres golpes, dados o recibidos, salta una cadena. */
  private tensa() {
    if (this.suelta > 0 || this.noche || ++this.golpes < 3) return;
    this.golpes = 0;
    this.cadenas--;
    this.rota = 0;
    this.suena.push('llaves', 'cristal');
    this.sacude(this.l.x, this.l.y, 0.2);
    if (this.cadenas > 0) return;
    const { l } = this;
    this.suelta = Bestia.SUELTA;
    this.muerde = this.garras = this.salton = null;
    l.cambiar('libre');
    l.tapada = Math.max(l.tapada, 0.5);
    l.gritar('¡SUELTA!');
    this.rugido = { t: 0, x: l.x, y: l.y + 1.3, dir: 0 };
    this.suena.push('grito', 'meteorito');
    this.sacude(l.x, l.y, 0.8);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 3, 2)) this.pegar(e, 8, 'patada');
  }
  aguanta(quita: number) {
    if (this.l.entrena) return quita;
    if (this.suelta > 0) return quita * 0.45;
    this.tensa();
    return quita;
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado) {
      if (this.suelta > 0) this.l.vida = Math.min(100, this.l.vida + dano * 0.55);
      this.tensa();
    }
    return g;
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    const tipo = this.toca;
    this.toca = (tipo + 1) % 3;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    if (tipo === 0) {
      this.muerde = { t: 0, e: null, golpes: 0, dir: l.mira };
      this.posa('abre', 1.1);
      this.suena.push('llaves', 'noam');
    } else if (tipo === 1) {
      this.garras = { x: l.x + l.mira * 0.6, y: apoyo(l.x, l.y + 0.1), dir: l.mira, t: 0, pegados: [] };
      this.posa('lanza', 0.5);
      this.suena.push('llaves', 'aplasta');
    } else {
      this.rugido = { t: 0, x: l.x + l.mira * 0.8, y: l.y + 1.6, dir: l.mira };
      this.posa('abre', 0.8);
      this.suena.push('llaves', 'grito');
      this.sacude(l.x, l.y, 0.6);
      for (const e of l.enemigos) {
        const d = (e.x - l.x) * l.mira;
        if (e.intocable || d < -0.5 || d > 6.5 || Math.abs(e.y - l.y) > 3) continue;
        e.bloqueando = false;
        this.dar(e, 7, 'patada');
        e.asustado = 2.8;
        if (e.estado === 'aturdido') { e.vx = l.mira * 15; e.vy = 4; }
      }
    }
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.gancho) return;
    const { l } = this;
    const llega = !rival.intocable && Math.abs(rival.x - l.x) < 10 && Math.abs(rival.y - l.y) < 6;
    const a: [number, number] = llega ? [rival.x, rival.y] : [tope(l.x + lado * 5), l.y];
    this.gancho = { t: 0, de: [l.x, l.y], a, e: llega ? rival : null };
    l.mira = Math.sign(a[0] - l.x) || l.mira;
    this.suena.push('gancho');
  }

  ulti(rival: Luchador) {
    this.muerde = this.garras = this.gancho = null;
    this.noche = { t: 0, n: 0, lado: 1, e: rival, x: rival.x, y: rival.y, dentro: false };
    this.l.gritar('Hora de comer');
    this.suena.push('llaves', 'apagar');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.rota += PASO;
    if (this.suelta > 0) {
      this.suelta -= PASO;
      // No hay golpe que la pare
      if (l.estado === 'aturdido') { l.cambiar('libre'); l.vx = 0; }
      if (this.suelta <= 0) {
        this.suelta = 0;
        this.cadenas = 5;
        this.rota = 9;
        l.gritar('¡A casa!');
        this.suena.push('llaves', 'portazo');
      }
    }
    for (const [e, t] of this.babas) if (t <= 0 || e.estado === 'ko') this.babas.delete(e); else this.babas.set(e, t - PASO);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    const g = this.latigo;
    if (g) {
      g.t += PASO;
      if (!g.segundo && g.t > 0.17) {
        g.segundo = true;
        if (this.suelta <= 0) for (const r of l.enemigos) if (this.enfrente(r, 2.7)) { this.pegar(r, 4, 'punetazo'); break; }
      }
      if (g.t > 0.42) this.latigo = null;
    }
    const s = this.salton;
    if (s) {
      s.t += PASO;
      if (s.t < 0.24) l.vx = s.dir * (this.suelta > 0 ? 13 : 7);
      if (!s.hecho && s.t >= 0.24) {
        s.hecho = true;
        this.suena.push('aplasta');
        this.sacude(l.x, l.y, 0.45);
        for (const r of l.enemigos) if (this.cerca(r, l.x + s.dir * 0.6, l.y + 0.9, this.suelta > 0 ? 2.4 : 1.7, 1.4)) this.dar(r, this.suelta > 0 ? 12 : 10, 'patada');
      }
      if (s.t > 0.5) this.salton = null;
    }
    if (this.muerde) this.pasoMuerde(this.muerde);
    if (this.garras) this.pasoGarras(this.garras);
    if (this.rugido && (this.rugido.t += PASO) > 0.7) this.rugido = null;
    if (this.gancho) this.pasoGancho(this.gancho);
    if (this.noche) this.pasoNoche(this.noche);
  }

  private enfrente(r: Luchador, largo: number) {
    const d = (r.x - this.l.x) * this.l.mira;
    return !r.intocable && d > -0.4 && d < largo && Math.abs(r.y - this.l.y) < 1.6;
  }
  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') { this.salton = { t: 0, dir: l.mira, hecho: antes }; this.suena.push('sopla'); return; }
    const libre = this.suelta > 0;
    const largo = libre ? 2.6 : 3;
    this.latigo = { t: 0, x: this.enfrente(rival, largo) ? rival.x : l.x + l.mira * largo, y: l.y + 1.2, dir: l.mira, segundo: false };
    this.suena.push(libre ? 'noam' : 'llaves');
    if (antes) return;
    for (const r of l.enemigos) if (this.enfrente(r, largo)) this.dar(r, libre ? 9 : 5, 'punetazo');
  }

  private pasoMuerde(m: NonNullable<Bestia['muerde']>) {
    const { l } = this;
    m.t += PASO;
    l.vx = 0;
    if (!m.e && m.t < 0.4 && m.t > 0.18) for (const r of l.enemigos) if (this.enfrente(r, 3.3)) { m.e = r; r.bloqueando = false; break; }
    if (!m.e) { if (m.t > 0.55) this.muerde = null; return; }
    const { e } = m;
    if (e.intocable) { this.muerde = null; return; }
    // Como un perro con un trapo
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = 0.2;
    e.colocar(tope(l.x + m.dir * (1.5 + Math.sin(m.t * 22) * 0.55)), l.y + 0.75 + Math.abs(Math.sin(m.t * 22)) * 0.55);
    if (m.golpes < 4 && m.t > 0.4 + m.golpes * 0.17) {
      m.golpes++;
      if (m.golpes === 1) this.dar(e, 4, 'punetazo'); else this.pegar(e, 4, 'punetazo');
      this.suena.push('noam');
    }
    if (m.t < 1.15) return;
    this.muerde = null;
    if (e.estado === 'aturdido') { e.vx = m.dir * 12; e.vy = 6; e.aturdimiento = 0.5; }
  }

  private pasoGarras(g: NonNullable<Bestia['garras']>) {
    g.t += PASO;
    if (g.t < 0.18) return;
    g.x += g.dir * 15 * PASO;
    for (const e of this.l.enemigos) if (!g.pegados.includes(e) && this.cerca(e, g.x, g.y + 0.7, 0.8, 1.2)) {
      g.pegados.push(e);
      this.dar(e, 12, 'patada', g.x - g.dir);
      if (e.estado === 'aturdido') { e.vy = 10; e.vx = g.dir * 2; e.aturdimiento += 0.2; }
      this.sacude(e.x, e.y, 0.3);
    }
    if (g.t > 0.8 || Math.abs(g.x) > LIMITE) this.garras = null;
  }

  private pasoGancho(c: NonNullable<Bestia['gancho']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.1);
    l.vy = 0;
    if (c.e && !c.e.intocable) c.a = [c.e.x, c.e.y];
    const k = Math.max(0, (c.t - 0.14) / 0.24);
    const dir = Math.sign(c.a[0] - c.de[0]) || l.mira;
    const x = c.de[0] + (c.a[0] - dir * 0.9 - c.de[0]) * Math.min(1, k);
    if (k > 0) l.colocar(tope(x), c.de[1] + (c.a[1] - c.de[1]) * Math.min(1, k) + 0.05);
    if (k < 1) return;
    this.gancho = null;
    l.aparecer(l.x, l.y);
    for (const e of l.enemigos) if (this.cerca(e, l.x + dir * 0.8, l.y + 0.9, 1.5, 1.5)) this.dar(e, 10, 'patada', l.x - dir);
    this.suena.push('aplasta');
    this.sacude(l.x, l.y, 0.35);
  }

  private pasoNoche(c: NonNullable<Bestia['noche']>) {
    const { l } = this;
    const { e } = c;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.1);
    l.vx = 0;
    if (!c.dentro) { c.x = e.x; c.y = e.y; }
    if (c.t < 0.8) return;
    if (e.estado === 'ko') { this.noche = null; return; }
    e.asustado = Math.max(e.asustado, 0.1);
    if (c.n < Bestia.ATAQUES.length && c.t >= Bestia.ATAQUES[c.n]) {
      c.n++;
      c.lado = c.n % 2 ? 1 : -1;
      for (const r of l.enemigos) if (!r.intocable) {
        this.pegar(r, 4.5, 'punetazo', r.x + c.lado);
        if (r.estado === 'aturdido') r.vx = -c.lado * 3;
      }
      this.suena.push('rasga', 'noam');
      this.sacude(c.x, c.y, 0.3);
    }
    if (c.t < Bestia.TRAGA) return;
    if (!c.dentro) {
      if (e.intocable) { if (c.t > Bestia.ESCUPE) this.noche = null; return; }
      c.dentro = true;
      c.y = apoyo(e.x, e.y + 0.1);
      this.suena.push('trago', 'aplasta');
      this.sacude(c.x, c.y, 0.7);
    }
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = 0.4;
    e.arrugado = PASO * 3;
    e.colocar(c.x, c.y + 0.02);
    if (c.t < Bestia.ESCUPE) return;
    this.noche = null;
    e.arrugado = 0;
    this.suena.push('eructo');
    this.pegar(e, 21, 'patada', c.x - (Math.sign(l.x - c.x) || 1) * -1);
    this.babas.set(e, 4);
    if (e.estado === 'aturdido') { e.vy = 11; e.aturdimiento += 0.5; }
    this.sacude(c.x, c.y, 0.7);
  }

  limpiar() {
    super.limpiar();
    if (this.noche?.dentro) this.noche.e.arrugado = 0;
    this.latigo = this.salton = this.muerde = this.garras = this.rugido = this.gancho = this.noche = null;
    this.babas.clear();
    this.cadenas = 5;
    this.golpes = this.suelta = 0;
    this.rota = 9;
  }

  get sinCampo() { return this.noche !== null && this.noche.t > 0.8; }
  get marcador() { return this.suelta > 0 ? `¡SUELTA! ${Math.ceil(this.suelta)}` : `${this.cadenas} ${this.cadenas === 1 ? 'cadena' : 'cadenas'} · toca ${Bestia.CANDADOS[this.toca]}`; }
  get ocupado() { return this.muerde !== null || this.gancho !== null || this.noche !== null; }
  get enUlti() { return this.noche !== null; }
  aviso(mio: boolean) {
    if (this.noche) return mio ? 'La Bestia tiene hambre…' : 'Algo te está mirando…';
    if (this.suelta > 0) return mio ? '¡Está suelta! Cada mordisco te cura' : '¡La Bestia está suelta! ¡Corre!';
    return !mio && this.l.objetivo?.asustado > 0 ? '¡Tienes tanto miedo que no puedes atacar!' : '';
  }
}

/** Jefe Final: el malo del final de un videojuego. Hay que ganarle tres veces. */
export class JefeFinal extends Truco {
  readonly ayuda: [string, string] = ['ataque de jefe', 'caer con la espada por delante'];
  static readonly ATAQUES = ['Espadas', 'Rayo', 'Esbirros'];
  static readonly MARCA = 0.7;
  static readonly CAMBIA = 1.5;
  static readonly ESBIRROS = 6;
  /** Cuándo sube la lava del castillo, y cuándo se acaba. */
  static readonly LAVA = 5.4;
  static readonly FIN = 6.4;
  fase = 1;
  /** Segundos que lleva transformándose. */
  cambio: { t: number; de: number } | null = null;
  toca = 0;
  tajo: { t: number; x: number; y: number; dir: number; n: number } | null = null;
  onda: { t: number; x: number; y: number; pegados: Luchador[] } | null = null;
  llamas: { x: number; y: number; t: number; pegados: Luchador[] }[] = [];
  espadas: { x: number; y: number; t: number; pego: boolean }[] = [];
  rayo: { t: number; x: number; y: number; dir: number; pegados: Luchador[] } | null = null;
  esbirros: { t: number; q: { x: number; y: number; vy: number; mira: number; espera: number; pega: number; n: number }[] } | null = null;
  humo: { t: number; de: [number, number]; a: [number, number] } | null = null;
  castillo: { t: number; n: number; x: number; peligros: { tipo: number; x: number; y: number; t: number; pego: boolean }[]; quemados: boolean } | null = null;
  private antes = '';
  private hecho = false;

  get rapidez() { return [1, 1.25, 0.85][this.fase - 1]; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.espadas.length && !this.rayo && !this.esbirros && !rival.intocable && dist < 9 && (this.toca !== 1 || mismaAltura); }

  /** Al vaciarle la vida se ríe y pasa de fase. */
  aguanta(quita: number) {
    const { l } = this;
    if (this.cambio) return 0;
    if (l.entrena || this.fase === 3 || quita < l.vida) return quita;
    this.cambio = { t: 0, de: this.fase };
    this.tajo = this.onda = this.humo = null;
    l.vida = 1;
    l.gritar('¡JA, JA, JA!');
    this.suena.push('jefe');
    return 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    const tipo = this.toca;
    if ((tipo === 1 && this.rayo) || (tipo === 2 && this.esbirros)) return false;
    this.toca = (tipo + 1) % 3;
    this.posa('alza', 0.6);
    if (tipo === 0) {
      const n = 5 + this.fase * 2;
      for (let i = 0; i < n; i++) {
        const x = tope(rival.x + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.35 : 0));
        this.espadas.push({ x, y: apoyo(x, rival.y + 0.3), t: -i * 0.09, pego: false });
      }
      l.gritar('¡Caed!');
      this.suena.push('campanazo');
    } else if (tipo === 1) {
      l.mira = Math.sign(rival.x - l.x) || l.mira;
      this.rayo = { t: 0, x: l.x, y: l.y, dir: l.mira, pegados: [] };
      this.suena.push('zumbido');
    } else {
      this.esbirros = { t: 0, q: [0, 1, 2].map((n) => ({ x: tope(l.x + (n - 1) * 1.5), y: apoyo(l.x, l.y + 0.1), vy: 5, mira: l.mira, espera: 0.7 + n * 0.25, pega: 0, n })) };
      l.gritar('¡A por él!');
      this.suena.push('sombra');
    }
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.humo) return;
    const { l } = this;
    const llega = !rival.intocable && Math.abs(rival.x - l.x) < 11;
    this.humo = { t: 0, de: [l.x, l.y], a: llega ? [rival.x, rival.y] : [tope(l.x + lado * 5), l.y] };
    this.suena.push('sombra');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.tajo = this.onda = this.rayo = this.humo = null;
    this.espadas = [];
    const dir = Math.sign(l.x - rival.x) || 1;
    // El trono, cerca del rival y donde ninguna plataforma le tape la cara
    const sitios = [3.4, -3.4, 4.6, -4.6, 5.8, -5.8, 7, -7, 2.4, -2.4].map((d) => rival.x + d * dir).filter((x) => Math.abs(x) < LIMITE - 1);
    const tapado = (x: number) => PLATAFORMAS.some((p) => p.y > 1.2 && p.y < 5 && Math.abs(p.x - x) < p.ancho / 2 + 0.9);
    this.castillo = { t: 0, n: 0, x: sitios.find((x) => !tapado(x)) ?? sitios[0] ?? l.x, peligros: [], quemados: false };
    l.gritar('Bienvenido a MI castillo');
    this.suena.push('jefe');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.crece = this.fase === 3 && !(this.cambio && this.cambio.t < 0.9) ? 1 : 0;
    if (this.cambio) { this.pasoCambio(this.cambio); return; }
    // Al Coloso no hay quien lo empuje
    if (this.fase === 3 && l.estado === 'aturdido') { l.cambiar('libre'); l.vx = 0; }
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    const g = this.tajo;
    if (g) {
      g.t += PASO;
      if (this.fase === 3 && g.n > 0 && g.n < 4 && g.t >= g.n * 0.1) {
        g.n++;
        for (const r of l.enemigos) if (this.enfrente(r, 3.3)) this.pegar(r, 3.4, 'punetazo');
        this.suena.push('punetazo');
      }
      if (g.t > 0.45) this.tajo = null;
    }
    if (this.onda) this.pasoOnda(this.onda);
    this.llamas = this.llamas.filter((f) => (f.t += PASO) < 3);
    for (const f of this.llamas) for (const r of l.enemigos) if (f.t > 0.25 && !f.pegados.includes(r) && this.cerca(r, f.x, f.y + 0.6, 0.65, 0.9)) {
      f.pegados.push(r);
      this.pegar(r, 3.5, 'punetazo', f.x);
      this.suena.push('quema');
    }
    this.pasoEspadas();
    if (this.rayo) this.pasoRayo(this.rayo);
    if (this.esbirros) this.pasoEsbirros(this.esbirros);
    if (this.humo) this.pasoHumo(this.humo);
    if (this.castillo) this.pasoCastillo(this.castillo, rival);
  }

  private pasoCambio(c: NonNullable<JefeFinal['cambio']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.arrugado = l.pausado = l.enredado = 0;
    l.vx = 0;
    if (l.estado !== 'libre') l.cambiar('libre');
    const hasta = c.de === 1 ? 60 : 45;
    l.vida = Math.min(hasta, 1 + (hasta - 1) * Math.max(0, (c.t - 0.7) / (JefeFinal.CAMBIA - 0.75)));
    if (c.t >= 0.7 && this.fase === c.de) {
      this.fase = c.de + 1;
      l.gritar(`¡FASE ${this.fase}!`);
      this.suena.push('fuego', 'meteorito');
      this.sacude(l.x, l.y, 0.9);
      for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 3.6, 2.4)) {
        this.pegar(e, 7, 'patada');
        if (e.estado === 'aturdido') e.vx = (Math.sign(e.x - l.x) || 1) * 12;
      }
    }
    if (c.t >= JefeFinal.CAMBIA) this.cambio = null;
  }

  private enfrente(r: Luchador, largo: number) {
    const d = (r.x - this.l.x) * this.l.mira;
    return !r.intocable && d > -0.4 && d < largo && Math.abs(r.y - this.l.y) < 1.7;
  }
  private golpear(tipo: 'punetazo' | 'patada', _rival: Luchador) {
    const { l, fase } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') {
      this.onda = { t: 0, x: l.x, y: apoyo(l.x, l.y + 0.1), pegados: [] };
      this.suena.push('aplasta');
      this.sacude(l.x, l.y, 0.3 + fase * 0.1);
      return;
    }
    this.tajo = { t: 0, x: l.x, y: l.y + 1.15, dir: l.mira, n: antes ? 9 : 1 };
    this.suena.push(fase === 2 ? 'fuego' : fase === 3 ? 'punetazo' : 'rasga');
    if (!antes) for (const r of l.enemigos) if (this.enfrente(r, fase === 3 ? 3.3 : 2.9)) this.pegar(r, [8, 8.5, 3.4][fase - 1], 'punetazo');
    if (fase === 2) for (const d of [1.6, 2.6]) this.llamas.push({ x: tope(l.x + l.mira * d), y: apoyo(l.x + l.mira * d, l.y + 0.2), t: 0, pegados: [] });
    if (this.llamas.length > 10) this.llamas.splice(0, this.llamas.length - 10);
  }

  private pasoOnda(o: NonNullable<JefeFinal['onda']>) {
    o.t += PASO;
    const r = o.t * 13;
    for (const e of this.l.enemigos) {
      if (e.intocable || o.pegados.includes(e) || Math.abs(Math.abs(e.x - o.x) - r) > 0.7 || Math.abs(e.y - o.y) > 0.75) continue;
      o.pegados.push(e);
      this.pegar(e, this.fase === 3 ? 13 : 10, 'patada', o.x);
      if (e.estado === 'aturdido') e.vy = 7;
    }
    if (o.t > (this.fase === 3 ? 0.55 : 0.38)) this.onda = null;
  }

  private pasoEspadas() {
    this.espadas = this.espadas.filter((s) => (s.t += PASO) < 1.3);
    for (const s of this.espadas) if (!s.pego && s.t >= JefeFinal.MARCA) {
      s.pego = true;
      this.suena.push('cristal');
      this.sacude(s.x, s.y, 0.15);
      for (const e of this.l.enemigos) if (this.cerca(e, s.x, s.y + 1, 0.85, 1.5)) this.pegar(e, 8, 'patada', s.x);
    }
  }

  private pasoRayo(r: NonNullable<JefeFinal['rayo']>) {
    const { l } = this;
    if (r.t < JefeFinal.MARCA && l.estado === 'aturdido') { this.rayo = null; return; }
    if (r.t < JefeFinal.MARCA && r.t + PASO >= JefeFinal.MARCA) { this.suena.push('meteorito'); this.sacude(l.x, l.y, 0.6); }
    r.t += PASO;
    l.vx = 0;
    if (r.t < JefeFinal.MARCA) { r.x = l.x; r.y = l.y; return; }
    for (const e of l.enemigos) if (!e.intocable && !r.pegados.includes(e) && (e.x - r.x) * r.dir > 0 && e.y < r.y + 1.75 && e.y > r.y - 1.4) {
      r.pegados.push(e);
      this.pegar(e, 15, 'patada', r.x);
      if (e.estado === 'aturdido') e.vx = r.dir * 13;
    }
    if (r.t > JefeFinal.MARCA + 0.45) this.rayo = null;
  }

  private pasoEsbirros(c: NonNullable<JefeFinal['esbirros']>) {
    c.t += PASO;
    if (c.t > JefeFinal.ESBIRROS) { this.esbirros = null; return; }
    const vivos = this.l.enemigos.filter((e) => e.estado !== 'ko');
    if (!vivos.length || c.t < 0.5) return;
    for (const g of c.q) {
      g.espera -= PASO;
      g.pega = Math.max(0, g.pega - PASO);
      const e = vivos[g.n % vivos.length];
      g.vy -= 26 * PASO;
      g.y += g.vy * PASO;
      const piso = apoyo(g.x, g.y + 0.3);
      if (g.y <= piso) { g.y = piso; g.vy = 0; }
      g.mira = Math.sign(e.x - g.x) || g.mira;
      const falta = e.x + [-0.9, 0.9, -1.7][g.n] - g.x;
      if (Math.abs(falta) > 0.15) g.x = tope(g.x + Math.sign(falta) * (4.6 + g.n * 0.5) * PASO);
      if (g.y <= piso && e.y > g.y + 0.9 && Math.abs(e.x - g.x) < 3) g.vy = Math.min(17, 8 + (e.y - g.y) * 2.6);
      if (g.espera > 0 || !this.cerca(e, g.x, g.y + 0.7, 1.9, 1.2)) continue;
      g.espera = 1.3;
      g.pega = 0.3;
      this.pegar(e, 3.4, 'punetazo', g.x);
      if (e.estado === 'aturdido') e.aturdimiento = Math.min(e.aturdimiento, 0.16);
    }
  }

  private pasoHumo(h: NonNullable<JefeFinal['humo']>) {
    const { l } = this;
    h.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    if (h.t < 0.5) return;
    this.humo = null;
    l.aparecer(h.a[0], h.a[1]);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.4, 1.5)) this.pegar(e, 10, 'patada', l.x - l.mira);
    if (this.fase === 2) this.llamas.push({ x: l.x, y: apoyo(l.x, l.y + 0.2), t: 0, pegados: [] });
    this.sacude(l.x, l.y, 0.5);
    this.suena.push('aplasta', 'rasga');
  }

  private pasoCastillo(c: NonNullable<JefeFinal['castillo']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (c.t < 0.7) return;
    l.colocar(c.x, 0.02);
    // Pinchos, lámparas y lava, donde vaya a estar el rival
    if (c.n < 9 && c.t > 1 + c.n * 0.42) {
      const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
      const e = vivos.length ? vivos[c.n % vivos.length] : rival;
      const x = tope(e.x + e.vx * 0.3);
      c.peligros.push({ tipo: c.n % 3, x, y: apoyo(x, e.y + 0.3), t: 0, pego: false });
      c.n++;
    }
    for (const p of c.peligros) {
      p.t += PASO;
      if (p.pego || p.t < 0.6) continue;
      p.pego = true;
      this.suena.push((['rasga', 'cristal', 'lava'] as const)[p.tipo]);
      this.sacude(p.x, p.y, 0.25);
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y + 0.9, 1.05, 1.3)) {
        this.pegar(e, 5.5, 'patada', p.x);
        if (e.estado === 'aturdido') { e.vx *= 0.3; e.vy = 5; }
      }
    }
    c.peligros = c.peligros.filter((p) => p.t < 1.15);
    if (!c.quemados && c.t >= JefeFinal.LAVA) {
      c.quemados = true;
      this.suena.push('lava', 'meteorito');
      this.sacude(rival.x, 0, 0.9);
      for (const e of l.enemigos) if (!e.intocable && e.y < 1) {
        this.pegar(e, 16, 'patada', l.x);
        if (e.estado === 'aturdido') { e.vy = 14; e.vx *= 0.3; e.aturdimiento += 0.3; }
      }
    }
    if (c.t < JefeFinal.FIN) return;
    this.castillo = null;
    l.aparecer(c.x, 0.02);
  }

  limpiar() {
    super.limpiar();
    this.tajo = this.onda = this.rayo = this.esbirros = this.humo = this.castillo = this.cambio = null;
    this.llamas = [];
    this.espadas = [];
    // En la ronda siguiente vuelve a empezar; caído se queda como estaba
    if (this.l.vida > 0) { this.fase = 1; this.crece = 0; }
  }

  get sinCampo() { return this.castillo !== null && this.castillo.t > 0.7; }
  get marcador() { return `FASE ${this.fase} de 3 · toca ${JefeFinal.ATAQUES[this.toca]}`; }
  get ocupado() { return this.cambio !== null || this.humo !== null || this.castillo !== null || (this.rayo !== null && this.rayo.t < JefeFinal.MARCA + 0.45); }
  get enUlti() { return this.castillo !== null; }
  aviso(mio: boolean) {
    if (this.castillo) return mio ? 'Estás en tu trono. Disfruta' : this.castillo.t > 4.3 && !this.castillo.quemados ? '¡Sube la lava! ¡SALTA!' : '¡Quítate de lo rojo!';
    if (this.cambio) return mio ? '' : '¡No está acabado!';
    return '';
  }
}

/** Dragón: empieza siendo un huevo y crece a golpes. En cada tamaño pelea distinto. */
export class Dragonazo extends Truco {
  readonly ayuda: [string, string] = ['aliento', 'rebotar o caer en picado'];
  static readonly TALLAS = ['HUEVO', 'CRÍA', 'JOVEN', '¡DRAGÓN!'];
  static readonly ALIENTOS = ['Fuego', 'Hielo', 'Trueno'];
  /** Golpes que hay que dar para pasar de cada talla. */
  static readonly FALTAN = [3, 5, 6];
  static readonly CRECE = 0.95;
  static readonly SOPLA = 0.75;
  /** Cuándo empieza cada pasada, lo que dura, y cuándo cae él. */
  static readonly PASADAS = [1.5, 2.45, 3.4];
  static readonly PASA = 0.8;
  static readonly APUNTA = 4.4;
  static readonly CAE = 5.15;
  talla = 1;
  golpes = 0;
  renacido = false;
  cambio: { t: number; de: number } | null = null;
  toca = 0;
  boca: { t: number; x: number; y: number; dir: number; doble: boolean } | null = null;
  cola: { t: number; x: number; y: number; dir: number } | null = null;
  rueda: { t: number; dir: number; pego: boolean } | null = null;
  aliento: { t: number; tipo: number; dir: number; pegados: Luchador[] } | null = null;
  rayos: { t: number; ps: [number, number][] } | null = null;
  llamas: { x: number; y: number; t: number; pegados: Luchador[] }[] = [];
  hielos = new Map<Luchador, number>();
  vuelo: { t: number; de: [number, number]; a: [number, number]; e: Luchador | null; garra: boolean; cogido: boolean } | null = null;
  noche: { t: number; x: number; caeX: number; caeY: number; pegados: Luchador[]; pasada: number } | null = null;
  private antes = '';
  private hecho = false;

  get rapidez() { return [0.95, 1.1, 1.45, 1.05][this.talla - 1]; }
  private get largo() { return [4, 4.6, 6, 8][this.talla - 1]; }
  private get fuerza() { return [0.8, 0.85, 1, 1.3][this.talla - 1]; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.aliento && !rival.intocable && mismaAltura && dist < this.largo - 0.6; }

  empieza() {
    this.talla = 1;
    this.golpes = this.toca = 0;
    this.renacido = false;
  }

  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado && this.talla < 4 && !this.cambio && !this.noche && ++this.golpes >= Dragonazo.FALTAN[this.talla - 1]) this.crecer(this.talla + 1);
    return g;
  }
  private crecer(a: number) {
    this.cambio = { t: 0, de: this.talla };
    this.golpes = 0;
    this.talla = a;
    this.boca = this.cola = this.rueda = this.aliento = null;
    this.suena.push('cristal', 'fuego');
  }
  aguanta(quita: number) {
    const { l } = this;
    if (this.cambio) return 0;
    if (l.entrena || this.talla < 4) return quita;
    quita *= 0.7; // escamas de dragón
    if (this.renacido || quita < l.vida) return quita;
    // Cae el dragón, pero deja un huevo
    this.renacido = true;
    this.crecer(1);
    l.vida = 1;
    l.gritar('…¿crac?');
    return 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.aliento) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    const tipo = this.talla === 1 ? 3 : this.toca;
    this.aliento = { t: 0, tipo, dir: l.mira, pegados: [] };
    this.posa('abre', Dragonazo.SOPLA);
    if (tipo === 3) { l.gritar('¡Hip!'); this.suena.push('eructo'); return true; }
    this.toca = (tipo + 1) % 3;
    this.suena.push((['fuego', 'sopla', 'zumbido'] as const)[tipo]);
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.vuelo) return;
    const { l } = this;
    const llega = !rival.intocable && Math.abs(rival.x - l.x) < 10;
    this.vuelo = { t: 0, de: [l.x, l.y], a: llega ? [rival.x, rival.y] : [tope(l.x + lado * 5), l.y], e: llega ? rival : null, garra: this.talla === 4, cogido: false };
    this.suena.push(this.talla === 1 ? 'burbuja' : 'sopla');
  }

  ulti(rival: Luchador) {
    this.vuelo = this.aliento = this.rueda = null;
    this.noche = { t: 0, x: rival.x, caeX: rival.x, caeY: rival.y, pegados: [], pasada: -1 };
    this.l.gritar('Que se haga de noche');
    this.suena.push('sopla', 'apagar');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.llamas = this.llamas.filter((f) => (f.t += PASO) < 2.6);
    for (const f of this.llamas) for (const r of l.enemigos) if (f.t > 0.2 && !f.pegados.includes(r) && this.cerca(r, f.x, f.y + 0.6, 0.65, 0.9)) {
      f.pegados.push(r);
      this.pegar(r, 3, 'punetazo', f.x);
      this.suena.push('quema');
    }
    for (const [e, t] of this.hielos) {
      if (t <= 0 || e.estado === 'ko' || e.intocable) { this.hielos.delete(e); this.suena.push('cristal'); continue; }
      this.hielos.set(e, t - PASO);
      if (e.estado !== 'aturdido') e.cambiar('aturdido');
      e.aturdimiento = Math.max(e.aturdimiento, 0.1);
      e.vx = 0;
    }
    if (this.rayos && (this.rayos.t += PASO) > 0.45) this.rayos = null;
    if (this.cambio) { this.pasoCambio(this.cambio); return; }
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    const b = this.boca;
    if (b) {
      b.t += PASO;
      if (b.doble && b.t > 0.14) {
        b.doble = false;
        this.suena.push('rasga');
        for (const r of l.enemigos) if (this.enfrente(r, 2.9)) this.pegar(r, 4.5, 'punetazo');
      }
      if (b.t > 0.4) this.boca = null;
    }
    if (this.cola && (this.cola.t += PASO) > 0.4) this.cola = null;
    const g = this.rueda;
    if (g) {
      g.t += PASO;
      l.vx = g.dir * 12;
      if (!g.pego) for (const r of l.enemigos) if (this.cerca(r, l.x + g.dir * 0.4, l.y + 0.8, 1, 1.2)) { g.pego = true; this.dar(r, 9, 'patada'); this.suena.push('aplasta'); break; }
      if (g.t > 0.42 || l.estado === 'aturdido') { this.rueda = null; l.vx *= 0.3; }
    }
    if (this.aliento) this.pasoAliento(this.aliento);
    if (this.vuelo) this.pasoVuelo(this.vuelo);
    if (this.noche) this.pasoNoche(this.noche, rival);
  }

  private pasoCambio(c: NonNullable<Dragonazo['cambio']>) {
    const { l } = this;
    if (!c.t) for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 3.2, 2.4)) {
      this.pegar(e, 5, 'patada');
      if (e.estado === 'aturdido') e.vx = (Math.sign(e.x - l.x) || 1) * 11;
    }
    if (!c.t) this.sacude(l.x, l.y, 0.4 + this.talla * 0.12);
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.arrugado = l.pausado = l.enredado = 0;
    l.vx = 0;
    if (l.estado !== 'libre') l.cambiar('libre');
    // Al crecer recupera vida; al renacer, media barra
    if (this.talla === 1) l.vida = Math.max(l.vida, 60 * Math.min(1, c.t / 0.9));
    else l.vida = Math.min(100, l.vida + (24 * PASO) / Dragonazo.CRECE);
    if (c.t < Dragonazo.CRECE) return;
    this.cambio = null;
    if (this.talla === 4) { l.gritar('¡GRAAAUR!'); this.suena.push('grito'); this.sacude(l.x, l.y, 0.7); }
  }

  private enfrente(r: Luchador, largo: number) {
    const d = (r.x - this.l.x) * this.l.mira;
    return !r.intocable && d > -0.4 && d < largo && Math.abs(r.y - this.l.y) < 1.7;
  }
  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l, talla } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') {
      if (talla === 1) { this.rueda = { t: 0, dir: l.mira, pego: antes }; this.suena.push('sopla'); return; }
      // Coletazo: barre por delante y por detrás
      const largo = [0, 2.4, 3.2, 4.4][talla - 1];
      this.cola = { t: 0, x: l.x, y: l.y + 0.8, dir: l.mira };
      this.suena.push('sopla');
      if (!antes) for (const r of l.enemigos) if (!r.intocable && Math.abs(r.x - l.x) < largo && Math.abs(r.y - l.y) < 1.5) this.dar(r, [0, 9.5, 10, 13][talla - 1], 'patada');
      return;
    }
    const largo = [2, 2.3, 2.9, 3.7][talla - 1];
    this.boca = { t: 0, x: this.enfrente(rival, largo) ? rival.x : l.x + l.mira * largo * 0.8, y: l.y + 1.1, dir: l.mira, doble: talla === 3 && !antes };
    this.suena.push(talla === 1 ? 'punetazo' : talla === 3 ? 'rasga' : 'noam');
    if (!antes) for (const r of l.enemigos) if (this.enfrente(r, largo)) {
      this.dar(r, [7, 7.5, 5, 13][talla - 1], 'punetazo');
      if (talla === 4 && r.estado === 'aturdido') { r.vy = 9; r.aturdimiento += 0.2; }
    }
  }

  private pasoAliento(a: NonNullable<Dragonazo['aliento']>) {
    const { l } = this;
    if (l.estado === 'aturdido' && this.talla < 4) { this.aliento = null; return; }
    const antes = a.t;
    a.t += PASO;
    l.vx = 0;
    if (a.t > Dragonazo.SOPLA) this.aliento = null;
    if (a.t < 0.16) return;
    const llega = this.largo * Math.min(1, (a.t - 0.1) / 0.25);
    if (a.tipo === 0) {
      const n = this.talla + 1;
      for (let i = 0; i < n; i++) {
        const cuando = 0.22 + i * 0.09;
        if (antes < cuando && a.t >= cuando) { const x = tope(l.x + a.dir * (1.4 + (i * (this.largo - 1.6)) / (n - 1))); this.llamas.push({ x, y: apoyo(x, l.y + 0.3), t: 0, pegados: [] }); }
      }
      if (this.llamas.length > 12) this.llamas.splice(0, this.llamas.length - 12);
    }
    for (const e of l.enemigos) {
      const d = (e.x - l.x) * a.dir;
      if (a.pegados.includes(e) || e.intocable || d < -0.3 || d > llega || Math.abs(e.y - l.y) > 1.8) continue;
      a.pegados.push(e);
      if (a.tipo === 0) this.dar(e, 12 * this.fuerza, 'patada');
      else if (a.tipo === 1) {
        if (!this.dar(e, 8 * this.fuerza, 'punetazo').bloqueado && !this.cambio) { this.hielos.set(e, 1.3); this.suena.push('cristal'); }
      } else if (a.tipo === 2) {
        this.dar(e, 13 * this.fuerza, 'patada');
        // Salta a los demás
        const ps: [number, number][] = [[l.x + a.dir * 0.8, l.y + 1.4], [e.x, e.y + 1.1]];
        for (const o of l.enemigos) if (o !== e && !o.intocable && !a.pegados.includes(o) && Math.abs(o.x - e.x) < 7) { a.pegados.push(o); this.dar(o, 10 * this.fuerza, 'patada', e.x); ps.push([o.x, o.y + 1.1]); }
        this.rayos = { t: 0, ps };
        this.suena.push('chispas', 'meteorito');
      } else {
        this.dar(e, 6, 'punetazo');
        if (e.estado === 'aturdido') { e.vx = a.dir * 14; e.vy = 4; }
      }
      if (this.cambio) return;
    }
  }

  private pasoVuelo(v: NonNullable<Dragonazo['vuelo']>) {
    const { l } = this;
    v.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    const { e } = v;
    if (e && !v.cogido && !e.intocable) v.a = [e.x, e.y];
    const dir = Math.sign(v.a[0] - v.de[0]) || l.mira;
    if (!v.garra) {
      // Dos botes si es un huevo; si vuela, sube y cae en picado
      const dura = 0.56;
      const k = Math.min(1, v.t / dura);
      const alto = this.talla === 1 ? Math.abs(Math.sin(k * Math.PI * 2)) * 2.4 : Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.7 * 3.6;
      l.colocar(tope(v.de[0] + (v.a[0] - v.de[0]) * k), v.de[1] + (v.a[1] - v.de[1]) * k + (k < 1 ? alto : 0) + 0.02);
      if (k < 1) return;
      this.vuelo = null;
      l.aparecer(l.x, l.y);
      this.sacude(l.x, l.y, 0.35);
      this.suena.push('aplasta');
      for (const r of l.enemigos) if (this.cerca(r, l.x, l.y + 0.9, 1.4, 1.5)) this.dar(r, 10, 'patada', l.x - dir);
      return;
    }
    if (!v.cogido) {
      const k = Math.min(1, v.t / 0.32);
      l.colocar(tope(v.de[0] + (v.a[0] - v.de[0]) * k), v.de[1] + (v.a[1] + 1.7 - v.de[1]) * k + Math.sin(k * Math.PI) * 1.2);
      if (k < 1) return;
      if (e && !e.intocable && this.cerca(e, l.x, l.y - 0.8, 1.5, 2)) { v.cogido = true; v.t = 1; this.pegar(e, 5, 'punetazo'); this.suena.push('rasga'); } else { this.vuelo = null; l.aparecer(l.x, l.y); }
      return;
    }
    if (!e || e.estado === 'ko' || e.intocable) { this.vuelo = null; l.aparecer(l.x, l.y); return; }
    const u = Math.min(1, (v.t - 1) / 0.5);
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = 0.4;
    const x = tope(v.a[0] + dir * u * 2);
    l.colocar(x, v.a[1] + 1.7 + u * 2.6);
    e.colocar(x, v.a[1] + 0.1 + u * 2.6);
    if (u < 1) return;
    this.vuelo = null;
    const piso = apoyo(x, v.a[1] + 0.3);
    e.aparecer(x, piso + 0.05);
    this.pegar(e, 14, 'patada', x - dir);
    this.sacude(x, piso, 0.6);
    this.suena.push('aplasta');
    l.aparecer(tope(x - dir * 2), v.a[1] + 3);
  }

  /** Por dónde va el fuego de la pasada n, o null. */
  frente(): { n: number; x: number; dir: number } | null {
    const c = this.noche;
    if (!c) return null;
    const n = Dragonazo.PASADAS.findIndex((p) => c.t >= p && c.t < p + Dragonazo.PASA);
    if (n < 0) return null;
    const dir = n % 2 ? -1 : 1;
    return { n, dir, x: c.x + dir * (((c.t - Dragonazo.PASADAS[n]) / Dragonazo.PASA) * 2 - 1) * 11 };
  }

  private pasoNoche(c: NonNullable<Dragonazo['noche']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = l.vy = 0;
    if (c.t < 0.6) return;
    l.colocar(c.x, 3);
    const f = this.frente();
    if (f) {
      if (c.pasada !== f.n) { c.pasada = f.n; c.pegados = []; this.suena.push('fuego', 'meteorito'); }
      for (const e of l.enemigos) if (!e.intocable && !c.pegados.includes(e) && Math.abs(e.x - f.x) < 0.9) {
        c.pegados.push(e);
        this.pegar(e, 8, 'patada', f.x - f.dir);
        this.sacude(e.x, e.y, 0.3);
      }
    }
    if (c.t < Dragonazo.APUNTA) { c.caeX = tope(rival.x); c.caeY = apoyo(c.caeX, rival.y + 0.3); return; }
    if (c.t < Dragonazo.CAE) return;
    this.noche = null;
    l.aparecer(c.caeX, c.caeY + 0.05);
    this.sacude(c.caeX, c.caeY, 1);
    this.suena.push('meteorito', 'aplasta', 'grito');
    for (const e of l.enemigos) if (this.cerca(e, c.caeX, c.caeY + 0.9, 2.4, 2)) {
      this.pegar(e, 18, 'patada', c.caeX - l.mira * 0.1);
      if (e.estado === 'aturdido') { e.vy = 11; e.aturdimiento += 0.4; }
    }
    for (const d of [-2.4, -1.2, 1.2, 2.4]) this.llamas.push({ x: tope(c.caeX + d), y: apoyo(c.caeX + d, c.caeY + 0.3), t: 0, pegados: [] });
    // Baja siendo ya el dragón
    this.talla = 4;
    this.golpes = 0;
  }

  limpiar() {
    super.limpiar();
    this.cambio = this.boca = this.cola = this.rueda = this.aliento = this.rayos = this.vuelo = this.noche = null;
    this.llamas = [];
    this.hielos.clear();
  }

  get marcador() { return `${Dragonazo.TALLAS[this.talla - 1]}${this.talla < 4 ? ` ${this.golpes}/${Dragonazo.FALTAN[this.talla - 1]}` : ''}${this.talla > 1 ? ` · toca ${Dragonazo.ALIENTOS[this.toca]}` : ''}`; }
  get ocupado() { return this.cambio !== null || this.vuelo !== null || this.noche !== null; }
  get enUlti() { return this.noche !== null; }
  aviso(mio: boolean) {
    if (!this.noche) return '';
    return mio ? 'Estás en el cielo…' : this.noche.t > Dragonazo.APUNTA ? '¡QUÍTATE DE AHÍ!' : 'Algo tapa la luna…';
  }
}

/** Gólem: pequeño y de piedra, pero se va poniendo encima los trozos del campo. */
export class Golem extends Truco {
  readonly ayuda: [string, string] = ['desmontar un trozo y lanzarlo', 'deshacerse en piedras'];
  static readonly NOMBRES = ['Barril', 'Farola', 'Puerta', 'Campana', 'Motor'];
  /** Golpes que cuesta cada trozo. */
  static readonly CUESTA = 2;
  static readonly RUEDA = 0.55;
  static readonly MONTA = 1.7;
  /** Cuándo cae cada puño, cuánto avisa, y cuándo se deja caer entero. */
  static readonly PUNOS = [2.4, 3.2, 4];
  static readonly AVISO = 0.55;
  static readonly SALTA = 4.7;
  static readonly CAE = 5.5;
  /** Los que lleva puestos, siempre en el mismo orden. */
  trozos = 0;
  golpes = 0;
  nuevo = 9;
  golpe: { t: number; tipo: number; x: number; y: number; dir: number; pego: boolean } | null = null;
  columna: { t: number; x: number; y: number; pego: boolean } | null = null;
  lanzado: { tipo: number; t: number; x: number; y: number; vx: number; vy: number; dir: number; a: [number, number]; pegados: Luchador[]; roto: number } | null = null;
  caidos: { tipo: number; t: number; x: number; y: number; dir: number }[] = [];
  /** Segundos hasta que la puerta vuelva a parar, y desde que sonó la campana. */
  puerta = 0;
  campana = 9;
  rodando: { t: number; de: [number, number]; a: [number, number] } | null = null;
  todo: { t: number; x: number; n: number; blanco: [number, number]; pegado: number } | null = null;
  private antes = '';
  private hecho = false;

  get rapidez() { return this.trozos >= 5 ? 1.4 : 1; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.lanzado && !rival.intocable && mismaAltura && dist < 7 && (this.trozos === 0 || this.trozos >= 3); }

  empieza() {
    this.trozos = this.golpes = 0;
    this.nuevo = 9;
  }

  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado && this.trozos < 5 && !this.todo && ++this.golpes >= Golem.CUESTA) {
      this.golpes = 0;
      this.trozos++;
      this.nuevo = 0;
      this.suena.push('aplasta', 'llaves');
      this.sacude(this.l.x, this.l.y, 0.2);
      this.l.gritar(`¡${Golem.NOMBRES[this.trozos - 1]}!`);
    }
    return g;
  }

  aguanta(quita: number, de: Luchador) {
    const { l } = this;
    if (l.entrena) return quita;
    // La campana aturde a quien le da de cerca
    if (this.trozos >= 4 && this.campana > 2.5 && Math.abs(de.x - l.x) < 2.6 && !de.intocable) {
      this.campana = 0;
      this.suena.push('campanazo');
      if (de.estado !== 'ko') { de.cambiar('aturdido'); de.aturdimiento = 0.8; de.vx = 0; }
    }
    if (this.trozos >= 3 && this.puerta <= 0 && quita > 3) {
      this.puerta = 4.5;
      this.suena.push('portazo');
      return 0;
    }
    if (this.trozos > 0 && quita >= 8) {
      this.trozos--;
      this.golpes = 0;
      this.caidos.push({ tipo: this.trozos, t: 0, x: l.x, y: l.y + 1.2, dir: Math.sign(l.x - de.x) || 1 });
      this.suena.push('llaves', 'aplasta');
      return 0;
    }
    // Cuanto más lleva encima, menos le duele
    return quita * (1 - 0.06 * this.trozos);
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.lanzado) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    const tipo = this.trozos - 1;
    if (tipo >= 0) { this.trozos--; this.golpes = 0; }
    const lejos = Math.min(7, Math.abs(rival.x - l.x));
    const x = tope(l.x + l.mira * (rival.intocable ? 4 : lejos));
    this.lanzado = { tipo, t: 0, x: l.x + l.mira * 0.6, y: l.y + 1.5, vx: 0, vy: 0, dir: l.mira, a: [x, apoyo(x, rival.y + 0.3)], pegados: [], roto: 0 };
    this.posa(tipo === 4 || tipo < 0 ? 'lanza' : 'alza', 0.45);
    this.suena.push((['sopla', 'gancho', 'zumbido', 'sopla', 'campanazo', 'fuego'] as const)[tipo + 1]);
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.rodando) return;
    const { l } = this;
    const llega = !rival.intocable && Math.abs(rival.x - l.x) < 10;
    this.rodando = { t: 0, de: [l.x, l.y], a: llega ? [rival.x, rival.y] : [tope(l.x + lado * 5), l.y] };
    this.suena.push('aplasta');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.golpe = this.columna = this.lanzado = this.rodando = null;
    const dir = Math.sign(l.x - rival.x) || 1;
    const x = rival.x + dir * 3.6;
    this.todo = { t: 0, x: Math.abs(x) < LIMITE - 1 ? x : rival.x - dir * 3.6, n: 0, blanco: [rival.x, 0], pegado: -1 };
    l.gritar('Me lo llevo todo');
    this.suena.push('aplasta', 'traga');
    this.sacude(l.x, l.y, 0.9);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.nuevo += PASO;
    this.campana += PASO;
    this.puerta = Math.max(0, this.puerta - PASO);
    this.caidos = this.caidos.filter((c) => (c.t += PASO) < 1.6);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) {
      this.hecho = true;
      this.golpear(e, rival);
    }
    const g = this.golpe;
    if (g) {
      g.t += PASO;
      // El motor embiste
      if (g.tipo === 5 && g.t < 0.26) {
        l.vx = g.dir * 15;
        if (!g.pego) for (const r of l.enemigos) if (this.cerca(r, l.x + g.dir * 0.6, l.y + 0.9, 1.2, 1.4)) { g.pego = true; this.dar(r, 12, 'punetazo'); this.suena.push('aplasta'); break; }
      }
      if (g.t > 0.42) this.golpe = null;
    }
    const c = this.columna;
    if (c) {
      c.t += PASO;
      if (!c.pego && c.t >= 0.2) {
        c.pego = true;
        this.suena.push('aplasta');
        this.sacude(c.x, c.y, 0.35);
        for (const r of l.enemigos) if (this.cerca(r, c.x, c.y + 1, 1, 1.5)) {
          this.dar(r, 10, 'patada', c.x - l.mira);
          if (r.estado === 'aturdido') { r.vy = 12; r.vx *= 0.3; }
        }
      }
      if (c.t > 0.85) this.columna = null;
    }
    if (this.lanzado) this.pasoLanzado(this.lanzado);
    if (this.rodando) this.pasoRodando(this.rodando);
    if (this.todo) this.pasoTodo(this.todo, rival);
  }

  private enfrente(r: Luchador, largo: number) {
    const d = (r.x - this.l.x) * this.l.mira;
    return !r.intocable && d > -0.4 && d < largo && Math.abs(r.y - this.l.y) < 1.6;
  }
  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') {
      const x = !rival.intocable && Math.abs(rival.x - l.x) < 5 ? rival.x : tope(l.x + l.mira * 2.5);
      if (!this.columna) this.columna = { t: 0, x, y: apoyo(x, rival.y + 0.3), pego: antes };
      return;
    }
    const n = this.trozos;
    const largo = [2.1, 2.5, 4.3, 2.5, 2.4, 0][n];
    this.golpe = { t: 0, tipo: n, x: l.x + l.mira * largo * 0.8, y: l.y + 1.1, dir: l.mira, pego: antes };
    this.suena.push((['punetazo', 'aplasta', 'rasga', 'portazo', 'campanazo', 'fuego'] as const)[n]);
    if (antes || n === 5) return;
    for (const r of l.enemigos) if (this.enfrente(r, largo)) {
      this.dar(r, [7, 11, 9.5, 10, 10, 0][n], 'punetazo');
      if (r.estado !== 'aturdido') continue;
      if (n === 3) { r.vx = l.mira * 13; r.vy = 4; }
      if (n === 4) r.aturdimiento += 0.3;
    }
  }

  private revienta(c: NonNullable<Golem['lanzado']>, radio: number, dano: number, empuje: number) {
    c.roto = PASO;
    this.sacude(c.x, c.y, 0.6);
    for (const e of this.l.enemigos) if (!c.pegados.includes(e) && this.cerca(e, c.x, c.y + 0.6, radio, radio + 0.4)) {
      c.pegados.push(e);
      this.dar(e, dano, 'patada', c.x === e.x ? this.l.x : c.x);
      if (e.estado === 'aturdido') { e.vy = 6; e.vx = (Math.sign(e.x - c.x) || c.dir) * empuje; }
    }
  }
  private pasoLanzado(c: NonNullable<Golem['lanzado']>) {
    const { l } = this;
    c.t += PASO;
    if (c.roto) { c.roto += PASO; if (c.roto > 0.55) this.lanzado = null; return; }
    if (c.tipo < 0) {
      // La cabeza va y vuelve
      const k = Math.sin(Math.min(1, c.t / 0.9) * Math.PI);
      c.x = l.x + c.dir * (0.4 + k * 6);
      c.y = l.y + 1.5 - k * 0.4;
      for (const e of l.enemigos) if (!c.pegados.includes(e) && this.cerca(e, c.x, c.y, 0.8, 1.1)) { c.pegados.push(e); this.dar(e, 9, 'punetazo', c.x - c.dir); this.suena.push('aplasta'); }
      if (c.t >= 0.9) this.lanzado = null;
    } else if (c.tipo === 0) {
      // Barril: en arco, y explota
      const k = Math.min(1, c.t / 0.5);
      c.x = l.x + c.dir * 0.6 + (c.a[0] - l.x - c.dir * 0.6) * k;
      c.y = l.y + 1.8 + (c.a[1] - l.y - 1.4) * k + Math.sin(k * Math.PI) * 2;
      if (k === 1) { this.suena.push('meteorito', 'fuego'); this.revienta(c, 1.8, 17, 9); }
    } else if (c.tipo === 1 || c.tipo === 2) {
      // Farola y puerta: del cielo, con aviso
      [c.x, c.y] = c.a;
      if (c.t > (c.tipo === 1 ? 0.45 : 0.55)) {
        this.suena.push(c.tipo === 1 ? 'chispas' : 'portazo', 'aplasta');
        this.revienta(c, c.tipo === 1 ? 0.95 : 1.15, c.tipo === 1 ? 18 : 16, 3);
        if (c.tipo === 2) for (const e of c.pegados) if (e.estado === 'aturdido') { e.vy = 0; e.vx = 0; e.aturdimiento += 0.7; }
      }
    } else if (c.tipo === 3) {
      if (c.t > 0.3) { c.x = l.x; c.y = l.y + 0.4; this.suena.push('campanazo'); this.revienta(c, 4.6, 15, 15); }
    } else {
      // Motor: un cohete todo recto
      if (c.t < 0.18) { c.x = l.x + c.dir * 0.8; c.y = l.y + 1; return; }
      c.vx = Math.min(24, c.vx + 90 * PASO);
      c.x += c.dir * c.vx * PASO;
      if (Math.abs(c.x) > LIMITE + 1 || l.enemigos.some((e) => this.cerca(e, c.x, c.y + 0.1, 0.9, 1.2))) { this.suena.push('meteorito', 'fuego'); this.revienta(c, 1.7, 21, 12); }
    }
  }

  private pasoRodando(r: NonNullable<Golem['rodando']>) {
    const { l } = this;
    r.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vy = 0;
    const k = Math.min(1, r.t / Golem.RUEDA);
    // Por el suelo, y al final salta y se monta encima
    l.colocar(tope(r.de[0] + (r.a[0] - r.de[0]) * Math.min(1, k * 1.35)), r.de[1] + (r.a[1] - r.de[1]) * k + (k > 0.74 && k < 1 ? Math.sin(((k - 0.74) / 0.26) * Math.PI * 0.8) * 2.2 : 0) + 0.02);
    if (k < 1) return;
    this.rodando = null;
    l.aparecer(l.x, l.y);
    this.sacude(l.x, l.y, 0.45);
    this.suena.push('aplasta');
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.4, 1.5)) this.dar(e, 10, 'patada', l.x - l.mira);
  }

  private pasoTodo(c: NonNullable<Golem['todo']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = l.vy = 0;
    if (c.t < 0.5) return;
    l.colocar(c.x, 0.02);
    if (c.t < Golem.MONTA) {
      if (Math.floor(c.t * 5) !== Math.floor((c.t - PASO) * 5)) { this.suena.push('aplasta'); this.sacude(c.x, 1, 0.3); }
      return;
    }
    const cae = c.n < 3 ? Golem.PUNOS[c.n] : Golem.CAE;
    if (c.t < cae - Golem.AVISO) { const x = tope(rival.x + rival.vx * 0.12); c.blanco = [x, apoyo(x, rival.y + 0.3)]; }
    if (c.t < cae) return;
    const ultimo = c.n === 3;
    c.n++;
    const [x, y] = c.blanco;
    this.suena.push('aplasta', 'meteorito');
    this.sacude(x, y, ultimo ? 1 : 0.6);
    for (const e of l.enemigos) if (this.cerca(e, x, y + 0.9, ultimo ? 2.7 : 1.35, 2)) {
      this.pegar(e, ultimo ? 21 : 9, 'patada', x);
      if (e.estado === 'aturdido') { e.vy = ultimo ? 11 : 5; e.vx *= ultimo ? 1 : 0.25; }
    }
    if (!ultimo) return;
    this.todo = null;
    this.trozos = 5;
    this.golpes = 0;
    this.nuevo = 0;
    l.aparecer(x, y + 0.05);
  }

  limpiar() {
    super.limpiar();
    this.golpe = this.columna = this.lanzado = this.rodando = this.todo = null;
    this.caidos = [];
    this.puerta = 0;
    this.campana = 9;
  }

  get marcador() { return this.trozos ? `${this.trozos} de 5 · ${Golem.NOMBRES[this.trozos - 1]}` : 'sin trozos'; }
  get ocupado() { return this.rodando !== null || this.todo !== null; }
  get enUlti() { return this.todo !== null; }
  aviso(mio: boolean) {
    if (!this.todo) return '';
    return mio ? '¡Eres enorme!' : this.todo.t > Golem.SALTA ? '¡QUE SE CAE!' : '¡Cuidado con los puños!';
  }
}

/** Hilo tendido de lado a lado: `a` siempre es el extremo de la izquierda. */
interface Hilo { a: [number, number]; b: [number, number]; t: number; vibra: number; de: number; dir: number }
/** Doña Araña: llena el campo de hilos, corre por ellos y envuelve al rival hasta hacerlo un capullo. */
export class DonaArana extends Truco {
  readonly ayuda: [string, string] = ['hilo que se queda y te trae al rival', 'subir al techo; en un hilo, L para bajar'];
  static readonly HILOS = 5;
  static readonly RAPIDO = 34;
  static readonly VUELTAS = 3;
  static readonly CAPULLO = 1.9;
  static readonly SUBE = 0.3;
  static readonly ACECHA = 0.95;
  static readonly CAE = 1.2;
  /** Cuánto avisa antes de saltar encima en la ulti, y cuándo muerde. */
  static readonly AVISO = 0.5;
  static readonly MUERDE = 1.1;
  hilos: Hilo[] = [];
  /** El hilo en el que está de pie. */
  sobre: Hilo | null = null;
  suelta = 0;
  /** Ojos de la frente que se le han abierto. */
  abiertos = 0;
  /** Solo para dibujar: en el todos contra todos, si va en su forma de verdad. */
  forma = false;
  golpe: { t: number; tipo: 'paraguas' | 'pata' | 'barrido'; x: number; y: number; dir: number } | null = null;
  tiron: { e: Luchador; t: number; de: [number, number] } | null = null;
  vueltas = new Map<Luchador, number>();
  presa: { e: Luchador; t: number; x: number; y: number } | null = null;
  techo: { t: number; de: [number, number]; x: number; y: number; dir: number } | null = null;
  cena: { t: number; f: number; fase: 'luces' | 'baja' | 'caza' | 'ataca' | 'falla' | 'come'; x: number; y: number; blanco: [number, number]; n: number; e: Luchador | null; mordio: boolean } | null = null;
  private disparo: { h: Hilo; pego: boolean } | null = null;
  private libre = new Map<Luchador, number>();
  private espera = new Map<Luchador, number>();
  private tocando = new Map<Luchador, Set<Hilo>>();
  private quietos: { e: Luchador; t: number }[] = [];
  private antes = '';
  private hecho = false;

  static alto(h: Hilo, x: number) { return h.a[1] + ((h.b[1] - h.a[1]) * (x - h.a[0])) / (h.b[0] - h.a[0] || 1); }
  /** Hasta dónde ha llegado un hilo recién lanzado: [izquierda, derecha]. */
  static tramo(h: Hilo): [number, number] {
    const r = h.t * DonaArana.RAPIDO;
    return [Math.max(h.a[0], h.de - r), Math.min(h.b[0], h.de + r)];
  }

  get rapidez() { return this.sobre ? 1.7 : 1; }
  get pisa() { return this.sobre !== null; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.tiron && !this.presa && !rival.intocable && mismaAltura && (dist > 1.8 || this.hilos.length < 2) && dist < 11; }

  empieza() {
    this.hilos = [];
    this.abiertos = 0;
  }

  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const g = this.pegar(e, dano, tipo, origen);
    if (!g.bloqueado) this.envuelve(e);
    return g;
  }

  private envuelve(e: Luchador) {
    if (this.presa || this.cena || e.estado === 'ko' || e.intocable || (this.libre.get(e) ?? 0) > 0) return;
    const n = (this.vueltas.get(e) ?? 0) + 1;
    this.vueltas.set(e, n);
    if (n < DonaArana.VUELTAS) return;
    this.vueltas.set(e, 0);
    this.tiron = null;
    this.presa = { e, t: 0, x: e.x, y: apoyo(e.x, e.y + 0.1) + 0.45 };
    this.suena.push('hilo', 'rasga');
    this.l.gritar('¡Envuelto para llevar!');
  }

  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.tiron) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    const y = l.y + 1.15;
    // Sube hacia delante, cada vez con otra cuesta; por detrás baja hasta el suelo
    const cuesta = [0.13, 0.22, 0.08, 0.28, 0.17][Math.floor(this.l.x * 7 + this.hilos.length * 3 + 100) % 5];
    const lejos = l.mira * LIMITE;
    const sube = Math.min(cuesta, (6 - y) / Math.max(1, Math.abs(lejos - l.x)));
    const atras = Math.max(-LIMITE, Math.min(LIMITE, l.x - l.mira * Math.min(30, sube > 0.01 ? (y - 0.05) / sube : 30)));
    const puntas = [[atras, y - sube * Math.abs(atras - l.x)], [lejos, y + sube * Math.abs(lejos - l.x)]] as [number, number][];
    if (l.mira < 0) puntas.reverse();
    const h: Hilo = { a: puntas[0], b: puntas[1], t: 0, vibra: 0, de: l.x, dir: l.mira };
    this.hilos.push(h);
    if (this.hilos.length > DonaArana.HILOS) this.hilos.shift();
    // Que no se quede pegado sin moverse quien ya estaba ahí: a ese le da el disparo
    this.disparo = { h, pego: false };
    this.posa('lanza', 0.35);
    this.suena.push('hilo', 'gancho');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    this.techo = { t: 0, de: [l.x, l.y], x: l.x, y: l.y, dir: rival.intocable ? lado : 0 };
    this.sobre = null;
    this.suena.push('hilo', 'sopla');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.golpe = this.tiron = this.techo = this.presa = null;
    this.sobre = null;
    this.cena = { t: 0, f: 0, fase: 'luces', x: l.x, y: l.y, blanco: [rival.x, rival.y], n: 0, e: null, mordio: false };
    this.abiertos = 6;
    l.gritar('La cena está servida');
    this.suena.push('apagar', 'susto');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    for (const m of [this.libre, this.espera]) for (const [e, q] of m) m.set(e, Math.max(0, q - PASO));
    for (const h of this.hilos) { h.t += PASO; h.vibra = Math.max(0, h.vibra - PASO); }
    this.suelta = Math.max(0, this.suelta - PASO);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e); }
    if (this.golpe && (this.golpe.t += PASO) > 0.4) this.golpe = null;
    this.pasoSobre();
    if (this.disparo) this.pasoDisparo(this.disparo);
    if (this.tiron) this.pasoTiron(this.tiron);
    if (!this.cena) this.pasoPegajoso();
    if (this.presa) this.pasoPresa(this.presa);
    if (this.techo) this.pasoTecho(this.techo, rival);
    if (this.cena) this.pasoCena(this.cena, rival);
  }

  /** Se queda de pie en el hilo que pise al caer; bloqueando se suelta. */
  private pasoSobre() {
    const { l } = this;
    const antes = this.sobre;
    this.sobre = null;
    if (antes && l.bloqueando) this.suelta = 0.4;
    if (this.suelta > 0 || this.ocupado || l.estado === 'aturdido' || (!antes && l.enSuelo) || l.vy > 0.6) return;
    const cabe = (h: Hilo) => {
      const [x0, x1] = DonaArana.tramo(h);
      const y = DonaArana.alto(h, l.x);
      return l.x > x0 && l.x < x1 && y - apoyo(l.x, y) > 0.25 && l.y - y > -0.25 && l.y - y < 0.42;
    };
    const h = antes && cabe(antes) ? antes : this.hilos.find(cabe);
    if (!h) return;
    this.sobre = h;
    // Lo justo para acabar el paso a la altura del hilo (medio punto es lo que baja la gravedad)
    l.vy = 0.5 + Math.max(-9, Math.min(5, (DonaArana.alto(h, l.x + l.vx * PASO) - l.y) / PASO));
    if (!antes) { h.vibra = Math.max(h.vibra, 0.3); this.suena.push('hilo'); }
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') {
      this.golpe = { t: 0, tipo: 'barrido', x: l.x, y: l.y, dir: l.mira };
      this.suena.push('voltea', 'rasga');
      if (!antes) for (const r of l.enemigos) if (this.cerca(r, l.x, l.y + 0.8, 2.9, 1.3)) this.dar(r, 9.5, 'patada');
      return;
    }
    const d = (r: Luchador) => (r.x - l.x) * l.mira;
    const cerca = l.enemigos.filter((r) => !r.intocable && Math.abs(r.y - l.y) < 1.6 && d(r) > -0.4 && d(r) < 2.4);
    const lejos = l.enemigos.filter((r) => !r.intocable && Math.abs(r.y - l.y) < 2.8 && d(r) >= 2.4 && d(r) < 5);
    const pata = !cerca.length && lejos.length > 0;
    const r = (pata ? lejos : cerca)[0];
    this.golpe = { t: 0, tipo: pata ? 'pata' : 'paraguas', x: r?.x ?? l.x + l.mira * 1.9, y: (r?.y ?? l.y) + 1.05, dir: l.mira };
    this.suena.push(pata ? 'rasga' : 'punetazo');
    if (!antes) for (const x of pata ? lejos : cerca) this.dar(x, pata ? 7.5 : 8.5, 'punetazo');
  }

  private pasoDisparo(d: NonNullable<DonaArana['disparo']>) {
    const { h } = d;
    const [x0, x1] = DonaArana.tramo(h);
    const punta = h.dir > 0 ? x1 : x0;
    const previa = punta - h.dir * DonaArana.RAPIDO * PASO;
    for (const e of this.l.enemigos) {
      const y = DonaArana.alto(h, e.x);
      if (d.pego || e.intocable || (e.x - h.de) * h.dir < 0 || (punta - e.x) * h.dir < -0.3 || (previa - e.x) * h.dir > 0.5 || y < e.y - 0.3 || y > e.y + 2.2) continue;
      d.pego = true;
      h.vibra = 0.6;
      const g = this.dar(e, 8, 'punetazo');
      if (!g.bloqueado && e.estado === 'aturdido' && !this.presa) { this.tiron = { e, t: 0, de: [e.x, e.y] }; this.suena.push('gancho'); }
    }
    if (h.t > 1.2 || punta === (h.dir > 0 ? h.b[0] : h.a[0])) this.disparo = null;
  }

  private pasoTiron(q: NonNullable<DonaArana['tiron']>) {
    const { l } = this;
    q.t += PASO;
    if (q.e.estado === 'ko' || q.e.intocable) { this.tiron = null; return; }
    this.para(q.e, 0.4);
    const k = Math.min(1, q.t / 0.26);
    const meta = tope(l.x + (Math.sign(q.de[0] - l.x) || l.mira) * 1.1);
    q.e.colocar(q.de[0] + (meta - q.de[0]) * k * k, q.de[1] + (l.y + 0.05 - q.de[1]) * k + Math.sin(k * Math.PI) * 0.5);
    if (k < 1) return;
    q.e.aparecer(q.e.x, q.e.y);
    this.tiron = null;
  }

  /** Quien cruza un hilo se queda pegado: hay que entrar en él, no vale estar ya dentro. */
  private pasoPegajoso() {
    this.quietos = this.quietos.filter((q) => {
      if ((q.t -= PASO) <= 0 || q.e.estado !== 'aturdido' || q.e === this.presa?.e || q.e === this.tiron?.e) return false;
      q.e.vx = 0;
      q.e.vy = 0.5;
      return true;
    });
    for (const e of this.l.enemigos) {
      const antes = this.tocando.get(e) ?? new Set();
      const ahora = new Set(this.hilos.filter((h) => {
        const [x0, x1] = DonaArana.tramo(h);
        const y = DonaArana.alto(h, e.x);
        return e.x > x0 && e.x < x1 && y > e.y + 0.15 && y < e.y + 1.7;
      }));
      this.tocando.set(e, ahora);
      if (e.intocable || e.estado === 'aturdido' || (this.espera.get(e) ?? 0) > 0) continue;
      const h = [...ahora].find((x) => !antes.has(x) && x.t > 0.5);
      if (!h) continue;
      this.espera.set(e, 2.4);
      h.vibra = 1;
      this.abiertos = Math.min(6, this.abiertos + 1);
      this.para(e, 0.55);
      this.quietos.push({ e, t: 0.5 });
      this.suena.push('hilo', 'burbuja');
      this.envuelve(e);
    }
  }

  private pasoPresa(c: NonNullable<DonaArana['presa']>) {
    c.t += PASO;
    const { e } = c;
    if (e.estado === 'ko' || c.t > DonaArana.CAPULLO) {
      this.presa = null;
      this.libre.set(e, 2.2);
      this.espera.set(e, 1.5);
      e.arrugado = 0;
      this.suena.push('rasga');
      return;
    }
    this.para(e, 0.2);
    e.arrugado = Math.max(e.arrugado, 0.05);
    e.colocar(c.x, c.y);
  }

  private pasoTecho(c: NonNullable<DonaArana['techo']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    if (c.t < DonaArana.ACECHA) {
      const meta = c.dir ? tope(c.de[0] + c.dir * 5) : rival.x;
      if (c.t > DonaArana.SUBE) c.x = tope(c.x + Math.max(-15 * PASO, Math.min(15 * PASO, meta - c.x)));
      c.y = apoyo(c.x, rival.intocable ? 0.1 : rival.y + 0.3);
    }
    const sube = Math.min(1, c.t / DonaArana.SUBE);
    const cae = Math.max(0, c.t - DonaArana.ACECHA) / (DonaArana.CAE - DonaArana.ACECHA);
    // Lo demás de la subida es dibujo: así la cámara no la persigue hasta el techo
    const alto = c.y + 0.4;
    l.colocar(c.x, cae > 0 ? alto + (c.y + 0.02 - alto) * Math.min(1, cae * cae) : sube < 1 ? c.de[1] + sube * 0.5 : alto);
    if (cae > 0 && cae < 0.1) this.suena.push('picado');
    if (cae < 1) return;
    this.techo = null;
    l.aparecer(c.x, c.y);
    this.suena.push('aplasta');
    this.sacude(c.x, c.y, 0.45);
    for (const e of l.enemigos) if (this.cerca(e, c.x, c.y + 0.9, 1.35, 1.5)) this.dar(e, 11, 'patada', c.x - l.mira);
  }

  private pasoCena(c: NonNullable<DonaArana['cena']>, rival: Luchador) {
    const { l } = this;
    c.t += PASO;
    c.f += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    const pasa = (fase: typeof c.fase) => { c.fase = fase; c.f = 0; };
    const acaba = () => { this.cena = null; l.aparecer(tope(c.x), c.y); };
    if (c.fase === 'luces') {
      if (c.f > 1.5) {
        const dir = Math.sign(l.x - rival.x) || 1;
        c.x = Math.abs(rival.x + dir * 4) < LIMITE - 1.5 ? rival.x + dir * 4 : rival.x - dir * 4;
        c.y = 0;
        this.suena.push('hilo', 'sopla');
        pasa('baja');
      }
    } else if (c.fase === 'baja') {
      if (c.f > 0.7) { this.suena.push('aplasta', 'grito'); this.sacude(c.x, 0, 0.9); pasa('caza'); }
    } else if (c.fase === 'caza') {
      const [dx, dy] = [rival.x - c.x, rival.y - c.y];
      c.x += Math.max(-6 * PASO, Math.min(6 * PASO, dx));
      c.y = Math.max(0, c.y + Math.max(-5 * PASO, Math.min(5 * PASO, dy)));
      if (Math.floor(c.f * 7) !== Math.floor((c.f - PASO) * 7)) this.suena.push('toctoc');
      if (c.n >= 4 || c.t > 9) return acaba();
      if (c.f > 0.25 && !rival.intocable && Math.abs(dx) < 2.6 && Math.abs(dy) < 1.8) {
        const x = tope(rival.x + rival.vx * 0.12);
        c.blanco = [x, apoyo(x, rival.y + 0.3)];
        this.suena.push('grito');
        pasa('ataca');
      }
    } else if (c.fase === 'ataca') {
      if (c.f < DonaArana.AVISO) { l.colocar(tope(c.x), c.y + 0.02); return; }
      c.n++;
      [c.x, c.y] = c.blanco;
      this.suena.push('aplasta');
      this.sacude(c.x, c.y, 0.6);
      for (const e of l.enemigos) if (this.cerca(e, c.x, c.y + 0.9, 1.6, 1.7)) {
        if (c.e) this.pegar(e, 12, 'patada', c.x);
        else { c.e = e; this.suena.push('hilo', 'traga'); }
      }
      pasa(c.e ? 'come' : 'falla');
    } else if (c.fase === 'falla') {
      if (c.f > 0.45) pasa('caza');
    } else if (c.e) {
      const { e } = c;
      if (!c.mordio) {
        this.para(e, 0.3);
        e.arrugado = c.f > 0.3 ? 0.08 : 0;
        e.colocar(c.x, c.y + Math.min(0.7, c.f * 2));
        if (Math.floor(c.f * 6) !== Math.floor((c.f - PASO) * 6)) this.suena.push('hilo');
      }
      if (!c.mordio && c.f > DonaArana.MUERDE) {
        c.mordio = true;
        e.arrugado = 0;
        this.suena.push('traga', 'meteorito');
        this.sacude(c.x, c.y, 1);
        this.pegar(e, 44, 'patada', c.x - (Math.sign(-c.x) || 1));
        if (e.estado === 'aturdido') e.vy = 8;
      }
      if (c.f > DonaArana.MUERDE + 0.45) return acaba();
    }
    l.colocar(tope(c.x), c.y + 0.02);
  }

  limpiar() {
    super.limpiar();
    if (this.presa) this.presa.e.arrugado = 0;
    if (this.cena?.e) this.cena.e.arrugado = 0;
    this.sobre = null;
    this.golpe = this.tiron = this.presa = this.techo = this.cena = this.disparo = null;
    for (const m of [this.vueltas, this.libre, this.espera, this.tocando]) m.clear();
    this.quietos = [];
    this.suelta = 0;
  }

  get marcador() {
    const n = Math.max(0, ...this.vueltas.values());
    return `${this.hilos.length} de 5 hilos${n ? ` · envuelto ${n} de 3` : ''}`;
  }
  get ocupado() { return this.techo !== null || this.cena !== null; }
  get enUlti() { return this.cena !== null; }
  aviso(mio: boolean) {
    if (!this.cena) return '';
    if (mio) return this.cena.fase === 'luces' ? 'Todos los ojos abiertos…' : '¡A cenar!';
    return this.cena.fase === 'luces' ? '¿Quién ha apagado la luz?' : this.cena.fase === 'come' ? '¡Ñam!' : '¡Corre! Salta cuando se levante';
  }
}

/** Mímico: un cofre con dientes que se disfraza de lo que hay por el campo… y que al final es el campo. */
export class Mimico extends Truco {
  readonly ayuda: [string, string] = ['tragarte al rival; quieto te disfrazas', 'cambiarte por un cofre falso y caer'];
  static readonly COFRES = 3;
  /** Lo que tarda en disfrazarse si no se mueve. */
  static readonly QUIETO = 0.65;
  static readonly ASPIRA = 0.45;
  static readonly MASTICA = [0.55, 1.05, 1.55];
  static readonly ESCUPE = 1.95;
  static readonly CAMBIA = 0.22;
  static readonly CAE = 0.55;
  /** Cuándo muerde el campo, cuánto avisa, y cuándo llega la lengua. */
  static readonly BOCADOS = [2.5, 3.6, 4.7];
  static readonly AVISO = 0.6;
  static readonly LENGUA = 5.9;
  static readonly FIN = 7;
  quieto = 0;
  /** De qué va disfrazado: caja, barril, cubo o cofre cerrado. */
  disfraz: { t: number; que: number } | null = null;
  /** Segundos sin poder disfrazarse después de morder. */
  hambre = 0;
  cofres: { x: number; y: number; t: number; muerde: number }[] = [];
  bocado = 9;
  golpe: { t: number; tipo: 'lengua' | 'clac'; x: number; y: number; dir: number; pego: boolean } | null = null;
  trago: { t: number; dentro: boolean; e: Luchador | null; dir: number; n: number; x: number; y: number } | null = null;
  cambio: { t: number; de: [number, number]; a: [number, number]; pego: boolean } | null = null;
  campo: { t: number; n: number; blanco: [number, number]; e: Luchador | null; escupio: boolean; vistos: object[] } | null = null;
  private espera = 1.2;
  /** Solo para dibujar: en el todos contra todos, mientras dura la ulti. */
  enorme = false;
  private cuantos = 0;
  private antes = '';
  private hecho = false;

  get sinCampo() { return this.trago?.dentro === true && this.l.enemigos.length === 1; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !rival.intocable && mismaAltura && dist < 3.6; }

  empieza() { this.cofres = []; this.espera = 1.2; }

  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    this.disfraz = null;
    this.trago = { t: 0, dentro: false, e: null, dir: l.mira, n: 0, x: l.x, y: l.y };
    this.suena.push('traga', 'sopla');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    // El cofre que le pille más cerca al rival
    const c = [...this.cofres].filter((q) => !q.muerde).sort((p, q) => Math.abs(p.x - rival.x) - Math.abs(q.x - rival.x))[0];
    const de: [number, number] = [l.x, apoyo(l.x, l.y)];
    const a: [number, number] = c ? [c.x, c.y] : [tope(l.x + lado * 1.6), 0];
    if (!c) a[1] = apoyo(a[0], l.y);
    if (c) { [c.x, c.y] = de; c.t = 0; }
    this.cambio = { t: 0, de: [l.x, l.y], a, pego: false };
    this.suena.push('portazo', 'susto');
  }

  ulti(rival: Luchador) {
    this.golpe = this.trago = this.cambio = this.disfraz = null;
    this.campo = { t: 0, n: 0, blanco: [rival.x, rival.y], e: null, escupio: false, vistos: [{}, {}, {}] };
    this.l.gritar('Siempre fui yo');
    this.suena.push('susto', 'llaves');
  }

  aguanta(quita: number) {
    this.disfraz = null;
    this.quieto = 0;
    this.hambre = Math.max(this.hambre, 0.8);
    return quita;
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.bocado += PASO;
    this.hambre = Math.max(0, this.hambre - PASO);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= PASO) { this.hecho = true; this.golpear(e); }
    this.pasoDisfraz();
    this.pasoCofres();
    if (this.golpe) this.pasoGolpe(this.golpe);
    if (this.trago) this.pasoTrago(this.trago);
    if (this.cambio) this.pasoCambio(this.cambio);
    if (this.campo) this.pasoCampo(this.campo, rival);
  }

  private pasoDisfraz() {
    if (this.l.entrena === 'muneco') return; // el muñeco de entrenar no muerde
    const { l } = this;
    const quieto = l.estado === 'libre' && l.enSuelo && Math.abs(l.vx) < 0.4 && !l.bloqueando && !this.ocupado && !this.golpe && l.enemigos.some((e) => e.estado !== 'ko');
    this.quieto = quieto ? this.quieto + PASO : 0;
    if (!quieto) { this.disfraz = null; return; }
    const cerca = l.enemigos.find((e) => this.cerca(e, l.x, l.y + 0.8, 1.75, 1.3));
    if (!this.disfraz) {
      if (this.quieto > Mimico.QUIETO && this.hambre <= 0 && !cerca) {
        this.disfraz = { t: 0, que: this.cofres.length && this.cuantos % 2 ? 3 : this.cuantos % 3 };
        this.cuantos++;
        this.suena.push('toctoc');
      }
      return;
    }
    this.disfraz.t += PASO;
    if (!cerca || this.disfraz.t < 0.15) return;
    // ¡Era yo!
    this.disfraz = null;
    this.hambre = 2.5;
    this.bocado = 0;
    l.mira = Math.sign(cerca.x - l.x) || l.mira;
    cerca.bloqueando = false;
    this.pegar(cerca, 17, 'patada');
    if (cerca.estado === 'aturdido') cerca.aturdimiento += 0.4;
    l.gritar('¡Sorpresa!');
    this.suena.push('susto', 'clonc');
    this.sacude(l.x, l.y, 0.5);
  }

  private pasoCofres() {
    if (this.l.entrena === 'muneco') return;
    const { l } = this;
    this.cofres = this.cofres.filter((c) => {
      c.t += PASO;
      if (c.muerde) return (c.muerde += PASO) < 0.6;
      if (c.t < 0.5 || this.trago?.dentro || this.campo) return true;
      const e = l.enemigos.find((r) => {
        if (r.intocable || r.estado === 'aturdido' || Math.abs(r.y - c.y) > 1.1) return false;
        const d = (c.x - r.x) * r.mira;
        return Math.abs(d) < 0.7 || ((r.estado === 'punetazo' || r.estado === 'patada') && d > 0 && d < 1.6);
      });
      if (!e) return true;
      c.muerde = PASO;
      e.bloqueando = false;
      this.pegar(e, 9, 'punetazo', c.x);
      if (e.estado === 'aturdido') e.aturdimiento += 0.35;
      this.suena.push('clonc', 'susto');
      return true;
    });
    if ((this.espera -= PASO) > 0 || this.cofres.length >= Mimico.COFRES || this.ocupado || this.disfraz || !l.enSuelo || l.estado !== 'libre') return;
    if (this.cofres.some((c) => Math.abs(c.x - l.x) < 2.8 && Math.abs(c.y - l.y) < 1) || l.enemigos.some((e) => Math.abs(e.x - l.x) < 1.7)) return;
    this.cofres.push({ x: l.x, y: apoyo(l.x, l.y), t: 0, muerde: 0 });
    this.espera = 2.4;
    this.suena.push('toctoc');
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    this.disfraz = null;
    if (tipo === 'patada') {
      this.golpe = { t: 0, tipo: 'clac', x: l.x, y: l.y, dir: l.mira, pego: antes };
      l.vy = Math.max(l.vy, 7);
      this.suena.push('sopla');
      return;
    }
    const d = (r: Luchador) => (r.x - l.x) * l.mira;
    const r = l.enemigos.filter((x) => !x.intocable && Math.abs(x.y - l.y) < 1.5 && d(x) > -0.4 && d(x) < 4.9).sort((a, b) => d(a) - d(b))[0];
    this.golpe = { t: 0, tipo: 'lengua', x: r?.x ?? l.x + l.mira * 4.4, y: (r?.y ?? l.y) + 0.95, dir: l.mira, pego: antes };
    this.suena.push('burbuja');
  }

  private pasoGolpe(g: NonNullable<Mimico['golpe']>) {
    const { l } = this;
    g.t += PASO;
    if (l.estado === 'aturdido') { this.golpe = null; return; }
    if (g.tipo === 'lengua') {
      if (!g.pego && g.t >= 0.1) {
        g.pego = true;
        for (const e of l.enemigos) if (!e.intocable && (e.x - l.x) * g.dir > -0.4 && Math.abs(e.x - g.x) < 0.8 && Math.abs(e.y + 0.95 - g.y) < 1.2) {
          const lejos = Math.abs(e.x - l.x);
          const r = this.pegar(e, 8, 'punetazo');
          this.suena.push('palmada');
          // Se le queda pegada y se lo trae un poco
          if (!r.bloqueado && e.estado === 'aturdido' && lejos > 1.6) { e.vx = -g.dir * Math.min(15, 4 + lejos * 2.6); e.aturdimiento += 0.12; }
        }
      }
      if (g.t > 0.3) this.golpe = null;
      return;
    }
    if (g.t < 0.26) l.vx = g.dir * 7.5;
    else if (!g.pego) {
      g.pego = true;
      [g.x, g.y] = [l.x + g.dir * 0.5, l.y];
      this.suena.push('clonc', 'portazo');
      this.sacude(g.x, g.y, 0.35);
      for (const e of l.enemigos) if (this.cerca(e, g.x, l.y + 0.8, 1.35, 1.6)) this.pegar(e, 12, 'patada');
    }
    if (g.t > 0.5) this.golpe = null;
  }

  private pasoTrago(c: NonNullable<Mimico['trago']>) {
    const { l } = this;
    c.t += PASO;
    if (!c.dentro) {
      l.vx = 0;
      if (l.estado === 'aturdido') { this.trago = null; return; }
      // Aspira a quien tenga delante
      const r = l.enemigos.filter((e) => !e.intocable && Math.abs(e.y - l.y) < 1.8 && (e.x - l.x) * c.dir > -0.5 && Math.abs(e.x - l.x) < 5.5).sort((a, b) => Math.abs(a.x - l.x) - Math.abs(b.x - l.x))[0];
      if (r) r.vx = -c.dir * 13;
      if (c.t < Mimico.ASPIRA) return;
      if (!r || Math.abs(r.x - l.x) > 2.3) { this.trago = null; this.suena.push('clonc'); return; }
      Object.assign(c, { dentro: true, t: 0, e: r, x: l.x, y: l.y });
      this.suena.push('clonc', 'traga');
      return;
    }
    const e = c.e!;
    l.tapada = Math.max(l.tapada, 0.12);
    l.colocar(c.x, c.y + 0.01);
    if (e.estado === 'ko') { this.trago = null; e.arrugado = 0; return; }
    this.para(e, 0.3);
    const solos = l.enemigos.length === 1;
    if (!solos) e.arrugado = Math.max(e.arrugado, 0.06);
    e.colocar(c.x, c.y + (solos ? 1.1 + Math.sin(c.t * 5) * 0.15 : 0.02));
    if (c.n < 3 && c.t >= Mimico.MASTICA[c.n]) {
      c.n++;
      this.suena.push('clonc', 'aplasta');
      this.sacude(c.x, c.y + 1, 0.5);
      this.pegar(e, 5, 'punetazo', c.x);
      return;
    }
    if (c.t < Mimico.ESCUPE) return;
    this.trago = null;
    e.arrugado = 0;
    // Hacia donde haya sitio
    const dir = Math.abs(c.x + c.dir * 3) > LIMITE ? -c.dir : c.dir;
    l.mira = dir;
    e.aparecer(tope(c.x + dir * 0.9), c.y + 0.3);
    this.pegar(e, 7, 'patada', c.x - dir);
    if (e.estado === 'aturdido') { e.vx = dir * 17; e.vy = 6; e.aturdimiento += 0.2; }
    this.suena.push('eructo');
  }

  private pasoCambio(c: NonNullable<Mimico['cambio']>) {
    const { l } = this;
    c.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    if (c.t < Mimico.CAMBIA) { l.colocar(...c.de); return; }
    const k = Math.min(1, (c.t - Mimico.CAMBIA) / (Mimico.CAE - Mimico.CAMBIA));
    l.colocar(c.a[0], c.a[1] + 0.02 + (1 - k * k) * 2.2);
    if (k < 1) return;
    this.cambio = null;
    l.aparecer(...c.a);
    this.suena.push('aplasta', 'clonc');
    this.sacude(c.a[0], c.a[1], 0.6);
    for (const e of l.enemigos) if (this.cerca(e, c.a[0], c.a[1] + 0.8, 1.7, 1.5)) this.pegar(e, 12, 'patada', c.a[0]);
  }

  private pasoCampo(c: NonNullable<Mimico['campo']>, rival: Luchador) {
    const { l } = this;
    const antes = c.t;
    c.t += PASO;
    const pasa = (t: number) => antes < t && c.t >= t;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (pasa(1.3)) { this.suena.push('traga', 'aplasta'); this.sacude(rival.x, 0, 0.8); }
    if (c.n < 3) {
      if (pasa(Mimico.BOCADOS[c.n] - Mimico.AVISO)) this.suena.push('grito');
      if (c.t >= Mimico.BOCADOS[c.n]) {
        c.n++;
        this.suena.push('clonc', 'aplasta');
        this.sacude(rival.x, rival.y, 0.8);
        // Muerde a quien esté pisando algo: todo es él
        for (const e of l.enemigos) if (!e.intocable && e.y - apoyo(e.x, e.y + 0.1) < 0.5) {
          e.bloqueando = false;
          this.pegar(e, 9, 'patada', e.x - e.mira * 0.1);
          if (e.estado === 'aturdido') { e.vx *= 0.3; e.vy = 9; }
        }
      }
      return;
    }
    if (c.t < Mimico.LENGUA) {
      if (c.t < Mimico.LENGUA - 0.5) { const x = tope(rival.x + rival.vx * 0.15); c.blanco = [x, apoyo(x, rival.y + 0.3)]; }
      else if (antes < Mimico.LENGUA - 0.5) this.suena.push('traga');
      return;
    }
    if (pasa(Mimico.LENGUA)) {
      this.suena.push('palmada', 'aplasta');
      c.e = l.enemigos.find((e) => this.cerca(e, c.blanco[0], c.blanco[1] + 0.9, 1.5, 1.7)) ?? null;
    }
    if (!c.e) { if (c.t > Mimico.LENGUA + 0.4) this.acaba(c); return; }
    const { e } = c;
    if (!c.escupio) {
      if (e.estado === 'ko') { this.acaba(c); return; }
      // La lengua lo sube y se lo lleva al fondo
      const k = (c.t - Mimico.LENGUA) / (Mimico.FIN - Mimico.LENGUA);
      this.para(e, 0.3);
      if (k > 0.45) e.arrugado = Math.max(e.arrugado, 0.06);
      e.colocar(c.blanco[0], c.blanco[1] + Math.min(1, k * 2.4) * 1.8);
      if (k < 1) return;
      c.escupio = true;
      e.arrugado = 0;
      this.suena.push('eructo', 'meteorito');
      this.sacude(e.x, e.y, 1);
      this.pegar(e, 19, 'patada', e.x + (Math.sign(e.x) || 1));
      return;
    }
    if (c.t > Mimico.FIN + 0.3) this.acaba(c);
  }

  private acaba(c: NonNullable<Mimico['campo']>) {
    this.campo = null;
    const x = tope(c.blanco[0] + (c.blanco[0] > 0 ? -2.6 : 2.6));
    this.l.aparecer(x, apoyo(x, 1));
  }

  limpiar() {
    super.limpiar();
    if (this.trago?.e) this.trago.e.arrugado = 0;
    if (this.campo?.e) this.campo.e.arrugado = 0;
    this.golpe = this.trago = this.cambio = this.campo = this.disfraz = null;
    this.quieto = this.hambre = 0;
    this.bocado = 9;
  }

  get marcador() { return `cofres falsos: ${this.cofres.filter((c) => !c.muerde).length}`; }
  get ocupado() { return this.trago !== null || this.cambio !== null || this.campo !== null; }
  get enUlti() { return this.campo !== null; }
  aviso(mio: boolean) {
    if (!this.campo) return '';
    if (mio) return this.campo.t < 1.3 ? 'Nunca hubo un campo…' : '¡Todo eres tú!';
    return this.campo.t < 1.3 ? '¿Por qué sonríe?' : this.campo.n < 3 ? '¡El suelo muerde! ¡Salta!' : '¡Que viene la lengua!';
  }
}

/** Enterrador de Mundos: abre puertas, y por cada una se cuela un mundo con otras reglas. */
export class Enterrador extends Truco {
  readonly ayuda: [string, string] = ['abrir el mundo que viene', 'puerta a la espalda del rival'];
  static readonly NOMBRES = ['Mundo sin Peso', 'Mundo Lento', 'Mundo de las Espadas', 'Mundo al Revés'];
  static readonly SIGNOS = ['☁', '⏳', '⚔', '⇄'];
  static readonly DURA = 5.5;
  static readonly ABRE = 0.42;
  static readonly CAE_ESPADA = 0.55;
  static readonly TRAMPA = 0.26;
  static readonly HUNDE = 0.55;
  static readonly ATERRIZA = 0.95;
  static readonly SALE = 0.3;
  /** Ulti: se abren las tres, clava la llave, y el campo se cierra. */
  static readonly TRES = 1.1;
  static readonly CLAVA = 5;
  static readonly CIERRA = 6.7;
  static readonly HUECO = 1.3;
  siguiente = 0;
  /** Los que están abiertos ahora mismo. `x`, por dónde entró cada uno. */
  mundos: { que: number; t: number; dura: number; x: number }[] = [];
  golpe: { t: number; dir: number; n: number } | null = null;
  seguidos = 0;
  abre: { t: number; x: number; y: number; dir: number; que: number; hecho: boolean } | null = null;
  trampa: { t: number; x: number; y: number; e: Luchador | null; pego: boolean } | null = null;
  paso_: { t: number; de: [number, number]; a: [number, number]; dir: number; pego: boolean } | null = null;
  espadas: { x: number; y: number; t: number; pego: boolean }[] = [];
  candados: { e: Luchador; t: number }[] = [];
  fin: { t: number; x: number; hueco: number; cerro: boolean } | null = null;
  /** Va andando por el aire. */
  porAire = false;
  private suelta = 0;
  private espera = 0;
  private antes = '';
  private hecho = false;

  esta(que: number) { return this.mundos.some((m) => m.que === que); }
  get pisa() { return this.porAire; }
  get rapidez() { return this.mundos.length ? 1.15 : 1; }
  quiere(rival: Luchador, dist: number) { return !this.ocupado && !this.fin && this.mundos.length === 0 && !rival.intocable && dist < 9; }

  empieza() { this.siguiente = Math.floor(Math.random() * 4); this.seguidos = 0; }

  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.fin) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    this.abre = { t: 0, x: tope(l.x + l.mira * 1.7, 1), y: apoyo(l.x, l.y), dir: l.mira, que: this.siguiente, hecho: false };
    this.siguiente = (this.siguiente + 1 + Math.floor(Math.random() * 3)) % 4;
    this.posa('lanza', 0.55);
    this.suena.push('llaves');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    let dir = lado;
    let x = tope(l.x + lado * 4);
    let y = l.y;
    if (!rival.intocable) {
      // Por la espalda, si cabe
      dir = rival.mira || 1;
      x = rival.x - dir * 1.35;
      if (Math.abs(x) > LIMITE - 0.6) { dir = -dir; x = rival.x - dir * 1.35; }
      y = rival.y;
    }
    this.paso_ = { t: 0, de: [l.x, l.y], a: [tope(x), y], dir, pego: false };
    this.suena.push('portazo');
  }

  ulti(rival: Luchador) {
    this.golpe = this.abre = this.paso_ = null;
    this.mundos = [];
    this.fin = { t: 0, x: rival.x, hueco: 0, cerro: false };
    this.l.gritar('Fin del mundo');
    this.suena.push('llaves', 'campanazo');
    this.sacude(rival.x, 0, 0.7);
  }

  aguanta(quita: number) { this.seguidos = 0; return quita; }

  protected mover(rival: Luchador) {
    const { l } = this;
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e, rival); }
    if (this.golpe && (this.golpe.t += PASO) > 0.35) this.golpe = null;
    this.candados = this.candados.filter((c) => (c.t -= PASO) > 0 && c.e.estado !== 'ko');
    this.pasoMundos();
    this.pasoAire(rival);
    if (this.abre) this.pasoAbre(this.abre);
    if (this.trampa) this.pasoTrampa(this.trampa);
    if (this.paso_) this.pasoPuerta(this.paso_);
    if (this.fin) this.pasoFin(this.fin, rival);
  }

  private pasoMundos() {
    this.mundos = this.mundos.filter((m) => (m.t += PASO) < m.dura);
    for (const e of this.l.enemigos) {
      if (e.estado === 'ko') continue;
      if (this.esta(0)) e.ingravido = Math.max(e.ingravido, 0.05) + PASO;
      if (this.esta(1)) e.despacio = 0.06;
      if (this.esta(3)) e.alReves = Math.max(e.alReves, 0.1);
    }
    this.espadas = this.espadas.filter((s) => {
      s.t += PASO;
      if (!s.pego && s.t >= Enterrador.CAE_ESPADA) {
        s.pego = true;
        this.suena.push('rasga');
        this.sacude(s.x, s.y, 0.2);
        for (const e of this.l.enemigos) if (this.cerca(e, s.x, s.y + 1.7, 0.75, 2.6)) this.pegar(e, 6, 'punetazo', s.x);
      }
      return s.t < 1.1;
    });
    if (!this.esta(2) || (this.espera -= PASO) > 0) return;
    this.espera = 0.62;
    for (const e of this.l.enemigos) if (e.estado !== 'ko' && !e.intocable) {
      const x = tope(e.x + e.vx * 0.2);
      this.espadas.push({ x, y: apoyo(x, e.y + 0.2), t: 0, pego: false });
    }
  }

  /** En el mundo sin peso anda por el aire, a la altura del rival; bloqueando baja. */
  private pasoAire(rival: Luchador) {
    const { l } = this;
    const iba = this.porAire;
    this.porAire = false;
    this.suelta = l.bloqueando && iba ? 0.4 : Math.max(0, this.suelta - PASO);
    if (!this.esta(0) || this.suelta > 0 || this.ocupado || l.estado === 'aturdido' || (!iba && l.enSuelo) || l.vy > 0.6) return;
    if (l.y - apoyo(l.x, l.y) < 0.3) return;
    this.porAire = true;
    l.vy = 0.5 + Math.max(-3, Math.min(3, (rival.intocable ? 0 : rival.y - l.y) * 3));
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'patada') {
      if (this.trampa || antes) return;
      const x = !rival.intocable && Math.abs(rival.x - l.x) < 5.5 ? rival.x : tope(l.x + l.mira * 2.5);
      this.trampa = { t: 0, x, y: apoyo(x, rival.y + 0.2), e: null, pego: false };
      this.suena.push('llaves', 'toctoc');
      return;
    }
    this.golpe = { t: 0, dir: l.mira, n: this.seguidos };
    this.suena.push('rasga', 'punetazo');
    if (antes) return;
    let dio = false;
    for (const e of l.enemigos) {
      const d = (e.x - l.x) * l.mira;
      if (e.intocable || d < -0.5 || d > 2.7 || Math.abs(e.y - l.y) > 1.7) continue;
      const g = this.pegar(e, 8.5, 'punetazo');
      if (g.bloqueado) continue;
      dio = true;
      if (this.seguidos >= 2 && e.estado !== 'ko') {
        e.trastorno = { tipo: 'mudo', queda: 4 };
        this.candados = this.candados.filter((c) => c.e !== e);
        this.candados.push({ e, t: 4 });
        this.suena.push('llaves', 'clonc');
      }
    }
    this.seguidos = dio ? (this.seguidos + 1) % 3 : 0;
  }

  private pasoAbre(c: NonNullable<Enterrador['abre']>) {
    const { l } = this;
    c.t += PASO;
    if (!c.hecho && l.estado === 'aturdido') { this.abre = null; return; }
    if (!c.hecho && c.t >= Enterrador.ABRE) {
      c.hecho = true;
      this.mundos = [{ que: c.que, t: 0, dura: Enterrador.DURA, x: c.x }];
      this.espera = 0.3;
      this.suena.push('portazo', 'sopla', 'campanazo');
      this.sacude(c.x, c.y + 1, 0.7);
      l.gritar(`¡${Enterrador.NOMBRES[c.que]}!`);
      for (const e of l.enemigos) if (!e.intocable && (e.x - l.x) * c.dir > -0.3 && Math.abs(e.x - c.x) < 3.2 && Math.abs(e.y - l.y) < 2.4) {
        this.pegar(e, 10, 'patada');
        if (e.estado === 'aturdido') { e.vx = c.dir * 14; e.vy = 5; }
      }
    }
    if (c.t > 1.15) this.abre = null;
  }

  private pasoTrampa(c: NonNullable<Enterrador['trampa']>) {
    c.t += PASO;
    if (!c.e) {
      if (c.t >= Enterrador.TRAMPA && c.t < Enterrador.TRAMPA + 0.16) {
        c.e = this.l.enemigos.find((e) => !e.intocable && Math.abs(e.x - c.x) < 0.95 && Math.abs(e.y - c.y) < 0.55) ?? null;
        if (c.e) { c.t = Enterrador.TRAMPA; this.suena.push('portazo', 'traga'); }
      } else if (c.t > 0.7) this.trampa = null;
      return;
    }
    const { e } = c;
    if (e.estado === 'ko') { this.trampa = null; e.arrugado = 0; return; }
    if (c.pego) { if (c.t > Enterrador.ATERRIZA + 0.3) this.trampa = null; return; }
    this.para(e, 0.3);
    if (c.t < Enterrador.HUNDE) {
      if (c.t > Enterrador.TRAMPA + 0.12) e.arrugado = Math.max(e.arrugado, 0.05);
      e.colocar(c.x, c.y + 0.02);
      return;
    }
    e.arrugado = 0;
    const k = Math.min(1, (c.t - Enterrador.HUNDE) / (Enterrador.ATERRIZA - Enterrador.HUNDE));
    e.colocar(c.x, c.y + 0.02 + (1 - k * k) * 4.2);
    if (k < 1) return;
    c.pego = true;
    this.suena.push('aplasta');
    this.sacude(c.x, c.y, 0.5);
    this.pegar(e, 12, 'patada', c.x - this.l.mira);
  }

  private pasoPuerta(c: NonNullable<Enterrador['paso_']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t < Enterrador.SALE) {
      l.tapada = Math.max(l.tapada, 0.12);
      l.colocar(...(c.t < 0.15 ? c.de : c.a));
      return;
    }
    if (!c.pego) {
      c.pego = true;
      l.aparecer(...c.a);
      l.mira = c.dir;
      this.golpe = { t: 0, dir: c.dir, n: 2 };
      this.suena.push('portazo', 'rasga');
      for (const e of l.enemigos) if ((e.x - l.x) * c.dir > -0.6 && this.cerca(e, l.x + c.dir * 1.2, l.y + 0.9, 1.5, 1.5)) { e.bloqueando = false; this.pegar(e, 10, 'punetazo'); }
    }
    if (c.t > 0.7) this.paso_ = null;
  }

  private pasoFin(c: NonNullable<Enterrador['fin']>, rival: Luchador) {
    const { l } = this;
    const antes = c.t;
    c.t += PASO;
    const pasa = (t: number) => antes < t && c.t >= t;
    if (c.t < Enterrador.TRES) { l.tapada = Math.max(l.tapada, 0.12); l.vx = 0; }
    if (pasa(Enterrador.TRES)) {
      this.mundos = [0, 1, 2].map((que) => ({ que, t: 0, dura: Enterrador.CLAVA - Enterrador.TRES, x: c.x + (que - 1) * 4 }));
      this.espera = 0.5;
      this.suena.push('portazo', 'meteorito', 'sopla');
      this.sacude(c.x, 1, 1);
    }
    if (c.t < Enterrador.CLAVA) return;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (pasa(Enterrador.CLAVA)) {
      this.golpe = this.abre = this.paso_ = null;
      this.espadas = [];
      // Solo se libra quien quepa por la cerradura
      const lado = rival.x > 0 ? -1 : 1;
      c.hueco = tope(rival.x + lado * (3.4 + Math.random()), 2);
      this.suena.push('llaves', 'grito');
      this.sacude(l.x, l.y, 0.6);
    }
    if (pasa(Enterrador.CIERRA)) {
      c.cerro = true;
      this.suena.push('portazo', 'meteorito', 'aplasta');
      this.sacude(c.hueco, 1, 1.2);
      for (const e of l.enemigos) if (!e.intocable && !(Math.abs(e.x - c.hueco) < Enterrador.HUECO && e.y < 1.6)) {
        e.bloqueando = false;
        this.pegar(e, 28, 'patada', e.x + (Math.sign(e.x - c.hueco) || 1));
        if (e.estado === 'aturdido') e.vy = 7;
      }
    }
    if (c.t > Enterrador.CIERRA + 0.7) this.fin = null;
  }

  limpiar() {
    super.limpiar();
    if (this.trampa?.e) this.trampa.e.arrugado = 0;
    for (const e of this.l.enemigos) e.ingravido = e.despacio = 0;
    this.golpe = this.abre = this.trampa = this.paso_ = this.fin = null;
    this.mundos = [];
    this.espadas = [];
    this.candados = [];
    this.porAire = false;
    this.suelta = 0;
  }

  get marcador() { return `viene ${Enterrador.SIGNOS[this.siguiente]}`; }
  get ocupado() { return this.abre !== null || (this.paso_ !== null && !this.paso_.pego) || (this.fin !== null && (this.fin.t < Enterrador.TRES || this.fin.t > Enterrador.CLAVA)); }
  get enUlti() { return this.fin !== null; }
  aviso(mio: boolean) {
    const f = this.fin;
    if (f && f.t > Enterrador.CLAVA) return mio ? 'Cerrando el mundo…' : '¡Métete en la cerradura!';
    if (f && f.t < Enterrador.TRES) return mio ? 'Las tres a la vez…' : '¿Tres puertas?';
    if (f) return '¡Tres mundos a la vez!';
    return this.mundos.map((m) => Enterrador.NOMBRES[m.que]).join(' + ');
  }
}

/** Tresmuertes: pistolero, zombi, esqueleto y fantasma. Cada vez que lo matan se levanta de otra forma. */
export class Tresmuertes extends Truco {
  readonly ayuda: [string, string] = ['cambia según lo muerto que esté', 'ataúd encima del rival'];
  static readonly NOMBRES = ['vivo', 'zombi', 'esqueleto', 'fantasma'];
  static readonly VIDAS = [100, 30, 24, 24];
  static readonly SALE = 0.8;
  static readonly LEVANTA = 1.35;
  static readonly CAE = 0.45;
  static readonly ABRE = 0.62;
  /** Ulti: lo que hace cada muerto y cuándo. */
  static readonly MANOS = 1.9;
  static readonly HUESOS = [2.9, 3.2, 3.5];
  static readonly PASADA = 4.3;
  static readonly DISPARO = 5.9;
  forma = 0;
  /** Acaba de caer y se está levantando. */
  tumba: { t: number; x: number; y: number } | null = null;
  rafaga: { t: number; n: number } | null = null;
  brazo: { t: number; x: number; y: number; dir: number; e: Luchador | null; n: number } | null = null;
  huesos: { t: number; x: number; y: number; dir: number; dio: Luchador[]; vuelve: boolean }[] = [];
  pinchos: { x: number; y: number; t: number; pego: boolean }[] = [];
  remolino: { t: number; n: number } | null = null;
  dentro: { t: number; e: Luchador; n: number } | null = null;
  pasa: { t: number; dir: number; dio: Luchador[] } | null = null;
  caja_: { t: number; x: number; y: number; pego: boolean } | null = null;
  garra: { t: number; dir: number } | null = null;
  fogonazo = 9;
  hora: { t: number; x: number; y: number; lados: number[]; blancos: [number, number][]; n: number; tiro: { y: number; dir: number } | null } | null = null;
  private antes = '';
  private hecho = false;

  empieza() { this.forma = 0; }
  get rapidez() { return [1, 0.82, 1.12, 1.35][this.forma]; }
  get seDesliza() { return this.forma === 3; }
  get gratis() { return this.forma === 3 && !this.ocupado; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) {
    return !this.ocupado && !rival.intocable && dist < [7, 5.5, 3.2, 4][this.forma] && (mismaAltura || this.forma > 1);
  }
  potencia(_e: Luchador, tipo: TipoAtaque) { return tipo === 'patada' && this.forma === 1 ? 1.35 : 1; }
  aguanta(quita: number) { return this.forma === 1 ? quita * 0.62 : quita; }

  revive() {
    if (this.forma >= 3) return false;
    const { l } = this;
    this.forma++;
    l.vida = Tresmuertes.VIDAS[this.forma];
    this.suelta();
    this.para(l, Tresmuertes.LEVANTA);
    l.tapada = Tresmuertes.LEVANTA;
    this.tumba = { t: 0, x: l.x, y: apoyo(l.x, l.y) };
    l.energia = Math.max(l.energia, 60);
    l.gritar(['', '¡Una!', '¡Dos!', '¡Y tres!'][this.forma]);
    this.suena.push('campanazo', 'ko');
    this.sacude(l.x, l.y, 0.8);
    return true;
  }

  private suelta() {
    if (this.dentro) this.dentro.e.perdido = 0;
    this.rafaga = this.brazo = this.remolino = this.dentro = this.pasa = this.caja_ = this.garra = this.hora = this.tumba = null;
    this.huesos = [];
    this.pinchos = [];
    this.piezas = [];
  }
  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }
  private bala(vx: number, vy: number, n: number) {
    const { l } = this;
    this.piezas.push({ x: l.x + l.mira * 0.9, y: l.y + 1.35, vx, vy, t: 0, n, r: 0.14 });
    this.fogonazo = 0;
    this.suena.push('pium');
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    if (this.forma === 0) { this.rafaga = { t: 0, n: 0 }; this.posa('lanza', 0.75); }
    else if (this.forma === 1) {
      if (this.brazo) return false;
      this.brazo = { t: 0, x: l.x + l.mira * 0.7, y: apoyo(l.x, l.y + 0.1), dir: l.mira, e: null, n: 0 };
      this.posa('lanza', 0.4);
      this.suena.push('rasga', 'aplasta');
    } else if (this.forma === 2) { this.remolino = { t: 0, n: 0 }; this.suena.push('chispas', 'sopla'); }
    else {
      const e = l.enemigos.find((q) => this.cerca(q, l.x, l.y + 0.9, 4.2, 3));
      if (!e || l.energia < 40) return false;
      l.energia -= 40;
      this.dentro = { t: 0, e, n: 0 };
      l.gritar('Con permiso…');
      this.suena.push('susto', 'traga');
    }
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const x = rival.intocable ? tope(l.x + lado * 3.5) : tope(rival.x);
    this.caja_ = { t: 0, x, y: rival.intocable ? apoyo(x, l.y) : apoyo(x, rival.y + 0.2), pego: false };
    this.suena.push('portazo');
  }

  ulti(rival: Luchador) {
    const { l } = this;
    this.suelta();
    const lado = Math.sign(l.x - rival.x) || 1;
    this.hora = { t: 0, x: rival.x, y: rival.y, lados: [-lado, lado, -lado], blancos: [], n: 0, tiro: null };
    l.gritar('Ha llegado tu hora');
    this.suena.push('campanazo', 'campanazo');
    this.sacude(rival.x, 0, 0.7);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.fogonazo += PASO;
    if (this.tumba) {
      l.vx = 0;
      l.tapada = Math.max(l.tapada, 0.05);
      const antes = this.tumba.t;
      this.tumba.t += PASO;
      if (antes < Tresmuertes.SALE && this.tumba.t >= Tresmuertes.SALE) {
        this.suena.push('grito', 'meteorito');
        this.sacude(l.x, l.y, 0.6);
        for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 2.4, 2)) { this.pegar(e, 7, 'patada'); if (e.estado === 'aturdido') e.vx = Math.sign(e.x - l.x) * 9; }
      }
      if (this.tumba.t > Tresmuertes.LEVANTA) { this.tumba = null; l.cambiar('libre'); }
      return;
    }
    // El zombi casi ni se entera, y el fantasma se va apagando
    if (this.forma === 1 && l.estado === 'aturdido') l.aturdimiento = Math.min(l.aturdimiento, 0.1);
    if (this.forma === 3 && !l.entrena && !this.hora) l.vida = Math.max(0, l.vida - 2 * PASO);
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e, rival); }
    if (this.garra && (this.garra.t += PASO) > 0.3) this.garra = null;
    this.pasoBalas(rival);
    this.pasoSueltos();
    if (this.brazo) this.pasoBrazo(this.brazo);
    if (this.remolino) this.pasoRemolino(this.remolino, rival);
    if (this.dentro) this.pasoDentro(this.dentro);
    if (this.pasa) this.pasoPasa(this.pasa);
    if (this.caja_) this.pasoCaja(this.caja_, rival);
    if (this.hora) this.pasoHora(this.hora, rival);
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l, forma: f } = this;
    if (tipo === 'patada' && f < 2) return; // patada con espuela, de las de toda la vida
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (antes) return;
    if (tipo === 'punetazo') {
      if (f === 0) {
        const d = Math.max(1, Math.abs(rival.x - l.x));
        this.bala(l.mira * 19, rival.intocable ? 0 : Math.max(-5, Math.min(5, ((rival.y - l.y) / d) * 19)), 0);
      } else if (f === 2) {
        if (this.huesos.length < 3) this.huesos.push({ t: 0, x: l.x + l.mira * 0.6, y: l.y + 1.2, dir: l.mira, dio: [], vuelve: false });
        this.suena.push('sopla');
      } else {
        this.garra = { t: 0, dir: l.mira };
        this.suena.push('rasga');
        for (const e of l.enemigos) {
          const d = (e.x - l.x) * l.mira;
          if (e.intocable || d < -0.4 || d > (f === 1 ? 2 : 2.5) || Math.abs(e.y - l.y) > 1.5) continue;
          if (f === 3) e.bloqueando = false; // la mano helada atraviesa la guardia
          const g = this.pegar(e, 8, 'punetazo');
          if (g.bloqueado) continue;
          if (f === 1) l.vida = Math.min(Tresmuertes.VIDAS[1], l.vida + 4);
          else { l.vida = Math.min(Tresmuertes.VIDAS[3], l.vida + 3); e.trastorno = { tipo: 'lento', queda: 0.9 }; }
        }
      }
      return;
    }
    if (f === 2) {
      for (let i = 0; i < 6; i++) { const x = l.x + l.mira * (1 + i * 0.75); if (Math.abs(x) < LIMITE - 0.2) this.pinchos.push({ x, y: apoyo(x, l.y + 0.1), t: -i * 0.05, pego: false }); }
      this.suena.push('brota');
    } else { this.pasa = { t: 0, dir: l.mira, dio: [] }; this.suena.push('susto'); }
  }

  private pasoBalas(rival: Luchador) {
    const { l } = this;
    const r = this.rafaga;
    if (r) {
      r.t += PASO;
      if (l.estado === 'aturdido') this.rafaga = null;
      else if (r.t > 0.12 + r.n * 0.095) {
        const d = Math.max(1, Math.abs(rival.x - l.x));
        const sube = rival.intocable ? 0 : Math.max(-6, Math.min(6, ((rival.y - l.y) / d) * 18));
        this.bala(l.mira * 18, sube + [0, 1.6, -1.2, 0.8, -0.5, 0][r.n], r.n === 5 ? 2 : 1);
        if (++r.n > 5) this.rafaga = null;
      }
    }
    this.piezas = this.piezas.filter((p) => {
      p.t += PASO;
      p.x += p.vx * PASO;
      p.y += p.vy * PASO;
      for (const e of l.enemigos) if (this.cerca(e, p.x, p.y, 0.55, 1.05)) {
        this.pegar(e, [5.5, 3.6, 8][p.n], p.n === 2 ? 'patada' : 'punetazo', p.x - p.vx * 0.05);
        return false;
      }
      return p.t < (p.n ? 0.6 : 0.38) && Math.abs(p.x) < LIMITE + 1;
    });
  }

  private pasoSueltos() {
    const { l } = this;
    this.huesos = this.huesos.filter((h) => {
      h.t += PASO;
      if (!h.vuelve && h.t > 0.4) { h.vuelve = true; h.dio = []; }
      if (h.vuelve) { h.x += Math.sign(l.x - h.x) * Math.min(Math.abs(l.x - h.x), 15 * PASO); h.y += (l.y + 1.2 - h.y) * 0.15; } else h.x += h.dir * 13 * PASO;
      for (const e of l.enemigos) if (!h.dio.includes(e) && this.cerca(e, h.x, h.y, 0.65, 1.1)) { h.dio.push(e); this.pegar(e, 5.5, 'punetazo', h.x - h.dir * 0.2); }
      return h.t < 1.4 && !(h.vuelve && Math.abs(h.x - l.x) < 0.5);
    });
    this.pinchos = this.pinchos.filter((p) => {
      p.t += PASO;
      if (!p.pego && p.t > 0.12) { p.pego = true; for (const e of l.enemigos) if (Math.abs(e.x - p.x) < 0.6 && Math.abs(e.y - p.y) < 0.8 && !e.intocable) { this.pegar(e, 9, 'patada', p.x - l.mira); this.pinchos.forEach((q) => { q.pego = true; }); } }
      return p.t < 0.6;
    });
  }

  private pasoBrazo(b: NonNullable<Tresmuertes['brazo']>) {
    b.t += PASO;
    if (!b.e) {
      const presa = this.l.enemigos.find((q) => !q.intocable);
      if (presa && Math.abs(presa.y - b.y) < 1.5) b.dir = Math.sign(presa.x - b.x) || b.dir;
      b.x = tope(b.x + b.dir * 6 * PASO);
      b.y = apoyo(b.x, b.y + 0.2);
      if (presa && Math.abs(presa.x - b.x) < 0.5 && Math.abs(presa.y - b.y) < 0.5) { b.e = presa; b.t = 0; this.suena.push('noam'); } else if (b.t > 2.4) this.brazo = null;
      return;
    }
    const { e } = b;
    if (e.estado === 'ko' || e.tapada > 0) { this.brazo = null; return; }
    [b.x, b.y] = [e.x, e.y];
    this.para(e, 0.25);
    if (b.t > 0.2 + b.n * 0.35) {
      b.n++;
      this.pegar(e, 4.2, 'punetazo');
      e.vx = 0;
      if (b.n >= 3) this.brazo = null;
    }
  }

  private pasoRemolino(r: NonNullable<Tresmuertes['remolino']>, rival: Luchador) {
    const { l } = this;
    r.t += PASO;
    l.tapada = Math.max(l.tapada, 0.1);
    l.vx = Math.sign(rival.x - l.x) * Math.min(5.5, Math.abs(rival.x - l.x) * 6);
    if (r.t > 0.2 + r.n * 0.24) {
      r.n++;
      this.suena.push('chispas');
      for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 1, 1.9, 1.8)) this.pegar(e, 3.4, 'punetazo');
      if (r.n >= 7) {
        this.remolino = null;
        for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 1, 2.1, 1.8)) this.pegar(e, 6, 'patada');
        this.suena.push('voltea');
      }
    }
  }

  /** Metido en el rival, lo hace andar y pegarse a sí mismo. */
  private pasoDentro(d: NonNullable<Tresmuertes['dentro']>) {
    const { l } = this;
    const { e } = d;
    d.t += PASO;
    const fin = (d.n >= 4 && d.t > 2.2) || e.estado === 'ko';
    if (!fin) {
      l.tapada = Math.max(l.tapada, 0.12);
      if (d.t < 0.25) { l.colocar(l.x + (e.x - l.x) * 0.25, l.y + (e.y - l.y) * 0.25); return; }
      l.colocar(e.x, e.y);
      e.perdido = Math.floor(d.t * 2.5) % 2 ? 1 : -1;
      if (d.t > 0.45 + d.n * 0.45 && d.n < 4) { d.n++; e.bloqueando = false; this.pegar(e, 4.5, 'punetazo', e.x + 0.1); }
      return;
    }
    e.perdido = 0;
    this.dentro = null;
    l.aparecer(tope(e.x - e.mira * 1.3), e.y);
    if (e.estado === 'ko') return;
    this.pegar(e, 6, 'patada');
    this.suena.push('susto');
  }

  private pasoPasa(p: NonNullable<Tresmuertes['pasa']>) {
    const { l } = this;
    p.t += PASO;
    l.tapada = Math.max(l.tapada, 0.05);
    l.vx = p.dir * 17;
    for (const e of l.enemigos) if (!p.dio.includes(e) && this.cerca(e, l.x, l.y + 0.9, 0.8, 1.3)) { p.dio.push(e); e.bloqueando = false; this.pegar(e, 9, 'punetazo'); e.trastorno = { tipo: 'lento', queda: 1.2 }; }
    if (p.t > 0.26) { this.pasa = null; l.vx = 0; }
  }

  private pasoCaja(c: NonNullable<Tresmuertes['caja_']>, rival: Luchador) {
    const { l } = this;
    const antes = c.t;
    c.t += PASO;
    if (c.t < 0.18 && !rival.intocable) { c.x += Math.max(-0.12, Math.min(0.12, rival.x - c.x)); c.y = apoyo(c.x, rival.y + 0.2); }
    if (c.t < Tresmuertes.ABRE) {
      l.tapada = Math.max(l.tapada, 0.12);
      l.colocar(c.t < 0.15 ? l.x : c.x, c.t < 0.15 ? l.y : c.y + 0.02);
    }
    if (!c.pego && c.t >= Tresmuertes.CAE) {
      c.pego = true;
      this.suena.push('meteorito', 'aplasta');
      this.sacude(c.x, c.y, 0.6);
      for (const e of l.enemigos) if (this.cerca(e, c.x, c.y + 1, 1.15, 1.8)) { this.pegar(e, 10, 'patada', c.x); if (e.estado === 'aturdido') e.vx = (Math.sign(e.x - c.x) || -l.mira) * 8; }
    }
    if (antes < Tresmuertes.ABRE && c.t >= Tresmuertes.ABRE) { l.aparecer(c.x, c.y + 0.02); this.suena.push('portazo'); }
    if (c.t > 1.1) this.caja_ = null;
  }

  private pasoHora(h: NonNullable<Tresmuertes['hora']>, rival: Luchador) {
    const { l } = this;
    const T = Tresmuertes;
    const antes = h.t;
    h.t += PASO;
    const pasa = (t: number) => antes < t && h.t >= t;
    if (h.t < 1 || h.t > T.DISPARO - 0.9) { l.tapada = Math.max(l.tapada, 0.12); l.vx = 0; }
    // El zombi: salen manos de debajo
    if (h.t < T.MANOS - 0.55 && !rival.intocable) { h.x = rival.x; h.y = apoyo(rival.x, rival.y); }
    if (pasa(T.MANOS)) {
      this.suena.push('noam', 'brota');
      for (const e of l.enemigos) if (!e.intocable && Math.abs(e.x - h.x) < 1.25 && Math.abs(e.y - h.y) < 0.7) { this.pegar(e, 9, 'patada'); this.para(e, 0.75); e.vy = 0; }
    }
    // El esqueleto: huesos por el aire
    T.HUESOS.forEach((t, i) => {
      if (pasa(t - 0.6)) { const x = tope(rival.x + rival.vx * 0.3 + [0, 0.4, -0.4][i]); h.blancos[i] = [x, apoyo(x, rival.y + 0.2)]; this.suena.push('sopla'); }
      if (!pasa(t)) return;
      const [x, y] = h.blancos[i];
      this.suena.push('aplasta');
      this.sacude(x, y, 0.3);
      for (const e of l.enemigos) if (this.cerca(e, x, y + 0.8, 0.95, 1.5)) this.pegar(e, 6, 'punetazo', x);
    });
    // El fantasma cruza el campo entero, a ras de suelo
    if (pasa(T.PASADA - 0.5)) { h.y = apoyo(rival.x, rival.y); h.x = Math.sign(l.x - rival.x) || 1; this.suena.push('susto'); }
    if (h.t > T.PASADA && h.t < T.PASADA + 0.55) {
      const x = h.x * (LIMITE - ((h.t - T.PASADA) / 0.55) * LIMITE * 2);
      for (const e of l.enemigos) if (h.n < 1 && !e.intocable && Math.abs(e.x - x) < 1 && Math.abs(e.y - h.y) < 1.05) { h.n = 1; e.bloqueando = false; this.pegar(e, 11, 'patada', x + h.x); }
    }
    // Y él, con una sola bala
    if (h.t > T.DISPARO - 0.9 && h.t < T.DISPARO - 0.3) { l.mira = Math.sign(rival.x - l.x) || l.mira; h.tiro = { y: (rival.intocable ? l.y : rival.y) + 0.95, dir: l.mira }; if (antes <= T.DISPARO - 0.9) this.suena.push('tictac'); }
    if (pasa(T.DISPARO) && h.tiro) {
      this.fogonazo = 0;
      this.suena.push('meteorito', 'pium');
      this.sacude(l.x, l.y, 1.2);
      const { y, dir } = h.tiro;
      for (const e of l.enemigos) if (!e.intocable && (e.x - l.x) * dir > -0.3 && Math.abs(e.y + 0.95 - y) < 1.15) { e.bloqueando = false; this.pegar(e, 24, 'patada'); }
    }
    if (h.t > T.DISPARO + 0.8) this.hora = null;
  }

  limpiar() {
    super.limpiar();
    this.suelta();
  }

  get marcador() { return this.forma < 3 ? `${Tresmuertes.NOMBRES[this.forma]} · muertes ${this.forma} de 3` : 'fantasma · se apaga'; }
  get ocupado() { return this.tumba !== null || this.remolino !== null || this.dentro !== null || (this.caja_ !== null && this.caja_.t < Tresmuertes.ABRE) || (this.hora !== null && (this.hora.t < 1 || this.hora.t > Tresmuertes.DISPARO - 0.9)); }
  get enUlti() { return this.hora !== null; }
  aviso(mio: boolean) {
    if (this.tumba) return ['', 'Se levanta… ¡zombi!', 'Se levanta… ¡esqueleto!', 'Ya solo queda el fantasma'][this.forma];
    if (this.dentro) return mio ? 'Llevas tú su cuerpo' : '¡Se te ha metido dentro!';
    const h = this.hora;
    if (!h) return this.forma === 3 && this.l.vida <= Tresmuertes.VIDAS[3] ? (mio ? 'Te apagas: ¡acaba antes del amanecer!' : 'Aguanta: se está apagando') : '';
    if (h.t > Tresmuertes.DISPARO - 0.9) return mio ? 'Solo una bala' : '¡SALTA cuando dispare!';
    return mio ? 'Tus tres muertos trabajan' : '¡Muévete, que son tres!';
  }
}

/** Rey Cuervo: cada cuervo le quita algo al rival, y mientras lo tenga lo usa él. */
export class ReyCuervo extends Truco {
  readonly ayuda: [string, string] = ['cuervo ladrón', 'volar en bandada a su espalda'];
  static readonly QUE = ['saltar', 'patada', 'poder', 'bloquear', 'punetazo'] as const;
  static readonly NOMBRES = ['el salto', 'la patada', 'el poder', 'la guardia', 'el puñetazo'];
  static readonly TIENE = 8.5;
  static readonly VUELA = 0.5;
  /** Ulti: cuántos bajan, y cuándo cae el grande. */
  static readonly BAJAN = 9;
  static readonly PICA = (i: number) => 1.5 + i * 0.36;
  static readonly GARRA = 5.6;
  static readonly SUELTA = 6.5;
  botines: { e: Luchador; que: number; t: number; x: number; y: number }[] = [];
  /** Los que se les escapan, para que se vea que lo devuelven. */
  sueltos: { que: number; t: number; x: number; y: number; e: Luchador }[] = [];
  ladrones: { t: number; x: number; y: number; dir: number }[] = [];
  bandada: { t: number; de: [number, number]; a: [number, number]; dir: number; pego: boolean } | null = null;
  tajo: { t: number; dir: number; gordo: boolean } | null = null;
  capa: { t: number; bota: boolean; dir: number } | null = null;
  festin: { t: number; picos: { x: number; y: number; lado: number; estado: 0 | 1 | 2 }[]; x: number; y: number; e: Luchador | null; solto: boolean } | null = null;
  private toca = 0;
  /** Cada tres picotazos que da, otro robo. */
  private dados = 0;
  private antes = '';
  private hecho = false;
  private enSuelo = true;

  tiene(que: number) { return this.botines.some((b) => b.que === que); }
  get rapidez() { return this.tiene(0) ? 1.2 : 1; }
  get gratis() { return this.tiene(2) && !this.ocupado && !this.ladrones.length; }
  aguanta(quita: number) { return this.tiene(3) ? quita * 0.55 : quita; }
  quiere(rival: Luchador, dist: number) { return !this.ocupado && !rival.intocable && !this.ladrones.length && this.botines.length < 3 && dist < 8; }

  poder(rival: Luchador) {
    if (this.ocupado || this.ladrones.length) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    const n = this.tiene(2) ? 3 : 1;
    for (let i = 0; i < n; i++) this.ladrones.push({ t: -i * 0.16, x: l.x + l.mira * 0.7, y: l.y + 1.6 + i * 0.3, dir: l.mira });
    this.posa('lanza', 0.45);
    this.suena.push('palomas', 'sopla');
    return true;
  }

  private roba(e: Luchador) {
    if (this.botines.length >= 3) return;
    const suyos = this.botines.filter((b) => b.e === e).map((b) => b.que);
    for (let i = 0; i < 5; i++) {
      const que = (this.toca + i) % 5;
      // Siempre le deja o el puño o el pie
      if (suyos.includes(que) || (que === 4 && suyos.includes(1)) || (que === 1 && suyos.includes(4))) continue;
      this.toca = (que + 1) % 5;
      this.l.vida = Math.min(100, this.l.vida + 5);
      this.botines.push({ e, que, t: 0, x: e.x, y: e.y + 1.3 });
      e.bloqueando = false;
      this.l.gritar(`¡Me quedo ${ReyCuervo.NOMBRES[que]}!`);
      this.suena.push('traga', 'monedas');
      return;
    }
  }
  private devuelve(b: ReyCuervo['botines'][number]) {
    this.botines = this.botines.filter((q) => q !== b);
    this.sueltos.push({ que: b.que, t: 0, x: b.x, y: b.y, e: b.e });
    this.suena.push('palomas');
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    let [x, y, dir] = [tope(l.x + lado * 4.5), l.y, lado];
    if (!rival.intocable) {
      dir = Math.sign(l.x - rival.x) || 1;
      x = rival.x - dir * 1.4;
      if (Math.abs(x) > LIMITE - 0.6) { x = rival.x + dir * 1.4; dir = -dir; }
      y = rival.y;
    }
    this.bandada = { t: 0, de: [l.x, l.y], a: [tope(x), y], dir, pego: rival.intocable };
    this.suena.push('palomas');
  }

  ulti(rival: Luchador) {
    this.bandada = this.tajo = this.capa = null;
    this.ladrones = [];
    this.festin = { t: 0, picos: [], x: rival.x, y: rival.y, e: null, solto: false };
    this.l.gritar('¡A comer!');
    this.suena.push('palomas', 'grito');
    this.sacude(rival.x, 0, 0.6);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    // Con el salto robado sube más y baja planeando
    if (this.tiene(0) && l.estado === 'libre') { if (this.enSuelo && l.vy > 9) l.vy *= 1.2; if (l.vy < -3.5) l.vy = -3.5; }
    this.enSuelo = l.enSuelo;
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e); }
    if (this.tajo && (this.tajo.t += PASO) > 0.32) this.tajo = null;
    if (this.capa && (this.capa.t += PASO) > 0.45) this.capa = null;
    this.pasoBotines();
    this.ladrones = this.ladrones.filter((c) => this.pasoLadron(c, rival));
    if (this.bandada) this.pasoBandada(this.bandada);
    if (this.festin) this.pasoFestin(this.festin, rival);
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    const gordo = tipo === 'punetazo' ? this.tiene(4) : this.tiene(1);
    if (tipo === 'punetazo') { this.tajo = { t: 0, dir: l.mira, gordo }; this.suena.push('picotazo', 'rasga'); } else { this.capa = { t: 0, bota: gordo, dir: l.mira }; this.suena.push('palomas', gordo ? 'aplasta' : 'sopla'); }
    if (antes) return;
    for (const e of l.enemigos) {
      const d = (e.x - l.x) * l.mira;
      if (e.intocable || Math.abs(e.y - l.y) > 1.6) continue;
      if (tipo === 'punetazo') { if (d > -0.4 && d < (gordo ? 3.8 : 2.5)) { const g = this.pegar(e, gordo ? 12 : 8.5, 'punetazo'); if (!g.bloqueado && e.estado !== 'ko' && ++this.dados % 3 === 0) this.roba(e); } }
      else if (Math.abs(d) < 2.3 || (gordo && d > 0 && d < 4.6)) this.pegar(e, gordo ? 16 : 11, 'patada');
    }
  }

  private pasoBotines() {
    const { l } = this;
    this.sueltos = this.sueltos.filter((s) => { s.t += PASO; s.x += (s.e.x - s.x) * 0.12; s.y += (s.e.y + 1.2 - s.y) * 0.12; return s.t < 0.6; });
    this.botines.forEach((b, i) => {
      b.t += PASO;
      const an = b.t * 1.9 + i * 2.1;
      b.x += (l.x + Math.cos(an) * 1.45 - b.x) * 0.12;
      b.y += (l.y + 1.75 + i * 0.28 + Math.sin(an * 1.7) * 0.25 - b.y) * 0.12;
      const { e } = b;
      if (b.t > ReyCuervo.TIENE || e.estado === 'ko') return this.devuelve(b);
      if (e.estado !== 'punetazo' && e.estado !== 'patada') return;
      const at = ATAQUES[e.estado];
      if (b.t < 0.6 || e.t < at.inicio || e.t > at.inicio + at.activo + 0.04) return;
      // Un golpe cerca del cuervo, y lo suelta
      const d = (b.x - e.x) * e.mira;
      if (d > -0.3 && d < 1.7 && Math.abs(b.y - e.y - 1.4) < 1.3) { this.devuelve(b); this.suena.push('cristal'); }
    });
    for (const e of l.enemigos) e.robado = this.botines.filter((b) => b.e === e).map((b) => ReyCuervo.QUE[b.que]);
  }

  private pasoLadron(c: ReyCuervo['ladrones'][number], rival: Luchador) {
    c.t += PASO;
    if (c.t < 0) return true;
    c.x += c.dir * 10.5 * PASO;
    if (!rival.intocable && (rival.x - c.x) * c.dir > 0) c.y += Math.max(-5, Math.min(5, (rival.y + 1.1 - c.y) * 5)) * PASO;
    for (const e of this.l.enemigos) if (this.cerca(e, c.x, c.y, 0.65, 1.1)) {
      const g = this.pegar(e, 8, 'punetazo', c.x - c.dir * 0.4);
      if (!g.bloqueado && e.estado !== 'ko') this.roba(e);
      return false;
    }
    return c.t < 0.95 && Math.abs(c.x) < LIMITE + 1;
  }

  private pasoBandada(c: NonNullable<ReyCuervo['bandada']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t < ReyCuervo.VUELA) {
      const k = c.t / ReyCuervo.VUELA;
      l.tapada = Math.max(l.tapada, 0.12);
      l.colocar(c.de[0] + (c.a[0] - c.de[0]) * k, c.de[1] + (c.a[1] - c.de[1]) * k + Math.sin(k * Math.PI) * 1.8);
      return;
    }
    l.aparecer(...c.a);
    l.mira = c.dir;
    this.bandada = null;
    this.tajo = { t: 0, dir: c.dir, gordo: this.tiene(4) };
    this.suena.push('picotazo', 'rasga');
    if (!c.pego) for (const e of l.enemigos) if (this.cerca(e, l.x + c.dir * 1.2, l.y + 0.9, 1.5, 1.5)) { e.bloqueando = false; this.pegar(e, 9, 'punetazo'); }
  }

  private pasoFestin(f: NonNullable<ReyCuervo['festin']>, rival: Luchador) {
    const { l } = this;
    const R = ReyCuervo;
    const antes = f.t;
    f.t += PASO;
    const pasa = (t: number) => antes < t && f.t >= t;
    if (f.t < 1) { l.tapada = Math.max(l.tapada, 0.12); l.vx = 0; }
    for (let i = 0; i < R.BAJAN; i++) {
      const T = R.PICA(i);
      if (pasa(T - 0.6)) { f.picos[i] = { x: 0, y: 0, lado: i % 2 ? 1 : -1, estado: 0 }; this.suena.push('picado'); }
      const p = f.picos[i];
      if (!p) continue;
      const k = (f.t - T + 0.6) / 0.6;
      if (p.estado === 0) {
        p.x = rival.x + p.lado * (1 - k) * 6;
        p.y = rival.y + 1.3 + (1 - k) ** 2 * 5;
        // Se les puede espantar a golpes
        const at = rival.estado === 'punetazo' || rival.estado === 'patada' ? ATAQUES[rival.estado] : null;
        if (at && k > 0.55 && rival.t > at.inicio - 0.02 && rival.t < at.inicio + at.activo + 0.08 && Math.abs(p.x - rival.x) < 2) { p.estado = 2; this.suena.push('palomas', 'cristal'); continue; }
        if (k < 1) continue;
        p.estado = rival.intocable ? 2 : 1;
        if (p.estado === 2) continue;
        const g = this.pegar(rival, 4, 'punetazo', rival.x + p.lado);
        if (g.bloqueado) p.estado = 2;
        else { rival.aturdimiento = Math.min(rival.aturdimiento, 0.12); this.suena.push('noam'); }
      } else if (p.estado === 1 && f.t < T + 0.55) {
        // Le lleva el bocado al rey
        const u = (f.t - T) / 0.55;
        p.x += (l.x - p.x) * u * 0.35;
        p.y += (l.y + 1.6 + Math.sin(u * 3) - p.y) * u * 0.35;
      }
      if (p.estado === 1 && pasa(T + 0.55)) l.vida = Math.min(100, l.vida + 3.5);
    }
    // Y al final, uno solo hecho de todos
    if (f.t > R.GARRA - 1.1 && f.t < R.GARRA - 0.5) { f.x = rival.x; f.y = apoyo(rival.x, rival.y); }
    if (pasa(R.GARRA - 0.9)) this.suena.push('grito');
    if (pasa(R.GARRA)) {
      this.suena.push('meteorito', 'traga');
      this.sacude(f.x, f.y, 0.9);
      f.e = l.enemigos.find((e) => !e.intocable && Math.abs(e.x - f.x) < 1.5 && Math.abs(e.y - f.y) < 1.4) ?? null;
    }
    if (f.e && f.t > R.GARRA && f.t < R.SUELTA) {
      const { e } = f;
      if (e.estado !== 'aturdido') e.cambiar('aturdido');
      e.aturdimiento = Math.max(e.aturdimiento, 0.4);
      const k = (f.t - R.GARRA) / (R.SUELTA - R.GARRA);
      const sube = Math.sin(Math.min(1, k * 1.35) * Math.PI * 0.5) * (k < 0.72 ? 1 : 1 - ((k - 0.72) / 0.28) ** 2);
      e.colocar(f.x, f.y + 0.02 + sube * 5);
    }
    if (pasa(R.SUELTA) && f.e) {
      f.solto = true;
      this.suena.push('aplasta', 'meteorito');
      this.sacude(f.x, f.y, 1.1);
      this.pegar(f.e, 18, 'patada', f.x - l.mira);
    }
    if (f.t > (f.e ? R.SUELTA + 0.6 : R.GARRA + 0.8)) this.festin = null;
  }

  limpiar() {
    super.limpiar();
    for (const e of this.l.enemigos) e.robado = [];
    this.botines = [];
    this.sueltos = [];
    this.ladrones = [];
    this.bandada = this.tajo = this.capa = this.festin = null;
  }

  get marcador() { return this.botines.length ? `tiene ${this.botines.map((b) => ReyCuervo.NOMBRES[b.que].split(' ')[1]).join(', ')}` : ''; }
  get ocupado() { return this.bandada !== null || (this.festin !== null && this.festin.t < 1); }
  get enUlti() { return this.festin !== null; }
  aviso(mio: boolean) {
    const f = this.festin;
    if (f) return f.e ? (mio ? '¡Arriba con él!' : '¡Se te lleva!') : f.t > ReyCuervo.GARRA - 1.1 ? (mio ? 'Baja el grande…' : '¡Sal de debajo!') : mio ? 'Te traen su vida a bocados' : '¡Pégales antes de que te piquen!';
    if (mio || !this.botines.length) return '';
    return `¡Te falta ${this.botines.map((b) => ReyCuervo.NOMBRES[b.que]).join(' y ')}! Pégale al cuervo`;
  }
}

/** Mil Víboras: quien la mira se va haciendo de piedra. Las estatuas se quedan, y las rompe o las despierta. */
export class MilViboras extends Truco {
  readonly ayuda: [string, string] = ['¡mírame! y despertar estatuas', 'mudar de piel'];
  static readonly ALCANCE = 8;
  static readonly DURA_PIEDRA = 1.7;
  static readonly DESTELLO = 0.45;
  static readonly DESPIERTA = 4.5;
  static readonly REVIENTA = 0.75;
  /** Ulti: cuándo se abren los ojos, y cuánto rato. */
  static readonly ABRE = [2, 3.5, 5];
  static readonly ABIERTOS = 0.45;
  /** De 0 a 100: a los 100, piedra. */
  miradas = new Map<Luchador, number>();
  /** Le está mirando ahora mismo. */
  mirando = new Set<Luchador>();
  private inmune = new Map<Luchador, number>();
  piedras: { e: Luchador; t: number; id: number }[] = [];
  estatuas: { x: number; y: number; t: number; id: number }[] = [];
  soldados: { x: number; y: number; dir: number; t: number; dura: number; id: number; pega: number; golpes: number }[] = [];
  cascotes: { x: number; y: number; t: number }[] = [];
  destello: { t: number; hecho: boolean } | null = null;
  muda: { x: number; y: number; t: number; mira: number; pego: boolean } | null = null;
  repta: { t: number; de: [number, number]; a: [number, number]; dir: number } | null = null;
  mordisco: { t: number; dir: number } | null = null;
  cola: { t: number; dir: number } | null = null;
  jardin: { t: number; vistos: object[]; pillado: number } | null = null;
  private cuenta = 0;
  private antes = '';
  private hecho = false;

  get seDesliza() { return this.repta !== null; }
  medidor(e: Luchador) { return this.miradas.get(e) ?? 0; }
  quiere(rival: Luchador, dist: number) { return !this.ocupado && !this.jardin && !rival.intocable && dist < 7 && !this.piedras.length && (this.estatuas.length > 0 || rival.mira === Math.sign(this.l.x - rival.x)); }
  empieza() { this.miradas.clear(); this.inmune.clear(); }

  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }
  /** Lo que pega a uno de piedra lo rompe y hace el doble. */
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const p = this.piedras.find((q) => q.e === e);
    if (p) { this.saca(p); dano *= 1.9; }
    return this.pegar(e, dano, tipo, origen);
  }
  private saca(p: MilViboras['piedras'][number]) {
    this.piedras = this.piedras.filter((q) => q !== p);
    const { e } = p;
    e.arrugado = 0;
    this.inmune.set(e, 1.6);
    this.suena.push('cristal', 'aplasta');
    this.sacude(e.x, e.y, 0.4);
    // Sale del cascarón, y el cascarón se queda
    if (this.estatuas.length > 2) this.rompe(this.estatuas[0], false);
    this.estatuas.push({ x: e.x, y: apoyo(e.x, e.y), t: 0, id: p.id });
  }
  private mira(e: Luchador, cuanto: number) {
    if (this.piedras.some((p) => p.e === e) || (this.inmune.get(e) ?? 0) > 0 || e.estado === 'ko') return;
    const m = this.medidor(e) + cuanto;
    if (m < 100) { this.miradas.set(e, Math.max(0, m)); return; }
    this.miradas.set(e, 0);
    this.piedras.push({ e, t: 0, id: ++this.cuenta });
    e.bloqueando = false;
    this.para(e, MilViboras.DURA_PIEDRA);
    this.suena.push('graba', 'clonc', 'hielo');
    this.sacude(e.x, e.y, 0.4);
    this.l.gritar('De piedra.');
  }
  private rompe(s: MilViboras['estatuas'][number], hiere = true) {
    this.estatuas = this.estatuas.filter((q) => q !== s);
    this.cascotes.push({ x: s.x, y: s.y, t: 0 });
    this.suena.push('cristal', 'meteorito');
    this.sacude(s.x, s.y, 0.5);
    if (hiere) for (const e of this.l.enemigos) if (this.cerca(e, s.x, s.y + 0.9, 2.7, 1.9)) this.dar(e, 10, 'patada', s.x);
  }
  private ve(e: Luchador) {
    const { l } = this;
    return !e.intocable && !e.bloqueando && Math.abs(e.x - l.x) < MilViboras.ALCANCE && Math.abs(e.y - l.y) < 3.2 && e.mira === (Math.sign(l.x - e.x) || e.mira);
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.destello) return false;
    this.l.mira = Math.sign(rival.x - this.l.x) || this.l.mira;
    this.destello = { t: 0, hecho: false };
    this.posa('abre', 0.8);
    this.suena.push('chispas');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    this.muda = { x: l.x, y: apoyo(l.x, l.y), t: 0, mira: l.mira, pego: false };
    let x = l.x + lado * 4;
    if (!rival.intocable) {
      const d = Math.sign(rival.x - l.x) || lado;
      x = rival.x + d * 1.9;
      if (Math.abs(x) > LIMITE - 0.6) x = rival.x - d * 1.9;
    }
    x = tope(x);
    this.repta = { t: 0, de: [l.x, l.y], a: [x, apoyo(x, l.y)], dir: Math.sign(x - l.x) || lado };
    this.suena.push('rasga', 'sopla');
  }

  ulti(rival: Luchador) {
    this.destello = this.muda = this.repta = this.cola = this.mordisco = null;
    this.jardin = { t: 0, vistos: [{}, {}, {}], pillado: -1 };
    for (const [i, d] of [[0, -3.4], [1, 3.4]] as const) { const x = tope(rival.x + d); this.soldados.push({ x, y: apoyo(x, 0), dir: 1, t: -0.6 - i * 0.4, dura: 5.8, id: 0, pega: 0, golpes: 0 }); }
    this.l.gritar('Bienvenido a mi jardín');
    this.suena.push('grito', 'graba');
    this.sacude(rival.x, 0, 0.7);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e); }
    if (this.mordisco && (this.mordisco.t += PASO) > 0.32) this.mordisco = null;
    if (this.cola && (this.cola.t += PASO) > 0.42) this.cola = null;
    this.pasoMiradas();
    this.cascotes = this.cascotes.filter((c) => (c.t += PASO) < 0.8);
    this.estatuas.forEach((s) => { s.t += PASO; });
    this.soldados = this.soldados.filter((s) => this.pasoSoldado(s, rival));
    const d = this.destello;
    if (d) {
      d.t += PASO;
      if (!d.hecho && l.estado === 'aturdido') this.destello = null;
      else if (!d.hecho && d.t >= MilViboras.DESTELLO) {
        d.hecho = true;
        this.suena.push('rayo', 'susto');
        this.sacude(l.x, l.y + 1, 0.5);
        for (const x of l.enemigos) {
          if (this.ve(x)) { this.pegar(x, 5, 'punetazo'); this.mira(x, 70); } else if (x.bloqueando && Math.abs(x.x - l.x) < MilViboras.ALCANCE) this.mira(x, 20);
        }
        for (const s of this.estatuas) this.soldados.push({ x: s.x, y: s.y, dir: 1, t: 0, dura: MilViboras.DESPIERTA, id: s.id, pega: 0, golpes: 0 });
        this.estatuas = [];
      }
      if (d.t > 0.95) this.destello = null;
    }
    const m = this.muda;
    if (m) {
      m.t += PASO;
      if (!m.pego && m.t > MilViboras.REVIENTA) {
        m.pego = true;
        this.suena.push('estalla', 'rasga');
        for (const x of l.enemigos) if (this.cerca(x, m.x, m.y + 0.9, 1.8, 1.7)) { this.dar(x, 9, 'patada', m.x); this.mira(x, 25); }
      }
      if (m.t > 1.15) this.muda = null;
    }
    const r = this.repta;
    if (r) {
      r.t += PASO;
      const k = Math.min(1, r.t / 0.34);
      l.tapada = Math.max(l.tapada, 0.08);
      l.colocar(r.de[0] + (r.a[0] - r.de[0]) * k, r.de[1] + (r.a[1] - r.de[1]) * Math.min(1, k * 2));
      if (k >= 1) this.repta = null;
    }
    if (this.jardin) this.pasoJardin(this.jardin);
  }

  private pasoMiradas() {
    const { l } = this;
    this.mirando.clear();
    for (const [e, t] of this.inmune) this.inmune.set(e, t - PASO);
    for (const e of l.enemigos) {
      if (e.estado === 'ko') { this.miradas.set(e, 0); continue; }
      if (Math.abs(e.x - l.x) < MilViboras.ALCANCE + 1) e.deEspaldas = 0.1;
      if (!this.ocupado && l.estado !== 'aturdido' && !e.entrena && this.ve(e)) { this.mirando.add(e); this.mira(e, 23 * PASO); } else if (this.medidor(e) > 0) this.mira(e, -15 * PASO);
    }
    for (const p of [...this.piedras]) {
      p.t += PASO;
      if (p.e.estado === 'ko') { this.piedras = this.piedras.filter((q) => q !== p); p.e.arrugado = 0; continue; }
      this.para(p.e, 0.2);
      p.e.arrugado = 0.05;
      if (p.t > MilViboras.DURA_PIEDRA) this.saca(p);
    }
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'punetazo') { this.mordisco = { t: 0, dir: l.mira }; this.suena.push('picotazo'); } else { this.cola = { t: 0, dir: l.mira }; this.suena.push('sopla', 'patada'); }
    if (antes) return;
    for (const e of l.enemigos) {
      const d = (e.x - l.x) * l.mira;
      if (e.intocable || Math.abs(e.y - l.y) > (tipo === 'patada' ? 1.1 : 1.7)) continue;
      if (tipo === 'punetazo' ? d < -0.4 || d > 3 : Math.abs(d) > 2.8) continue;
      const g = this.dar(e, tipo === 'punetazo' ? 8 : 10, tipo);
      if (tipo === 'punetazo' && !g.bloqueado && !e.entrena) this.mira(e, 12);
    }
    // El coletazo revienta las estatuas que pille
    if (tipo === 'patada') for (const s of [...this.estatuas]) if (s.t > 0.3 && Math.abs(s.x - l.x) < 3 && Math.abs(s.y - l.y) < 1.2) this.rompe(s);
  }

  private pasoSoldado(s: MilViboras['soldados'][number], rival: Luchador) {
    s.t += PASO;
    if (s.t < 0) return true;
    if (s.pega > 0) s.pega -= PASO;
    if (!rival.intocable) {
      s.dir = Math.sign(rival.x - s.x) || s.dir;
      const lejos = Math.abs(rival.x - s.x);
      if (lejos > 1) s.x = tope(s.x + s.dir * 3.1 * PASO);
      s.y = apoyo(s.x, Math.max(s.y, 0) + 0.1);
      if (lejos < 1.35 && Math.abs(rival.y - s.y) < 1.2 && s.pega <= 0) {
        s.pega = 0.95;
        s.golpes++;
        this.suena.push('aplasta');
        const g = this.pegar(rival, s.id ? 5 : 3, 'punetazo', s.x);
        if (!g.bloqueado) rival.aturdimiento = Math.min(rival.aturdimiento, 0.2);
      }
    }
    // Un buen golpe del rival los deja hechos cascotes
    for (const e of this.l.enemigos) if ((e.estado === 'punetazo' || e.estado === 'patada') && s.t > 0.4 && e.t >= ATAQUES[e.estado].inicio && e.t < ATAQUES[e.estado].inicio + PASO * 1.5 && (s.x - e.x) * e.mira > -0.3 && Math.abs(s.x - e.x) < 1.7 && Math.abs(s.y - e.y) < 1.2) s.t = s.dura;
    if (s.t < s.dura) return true;
    this.cascotes.push({ x: s.x, y: s.y, t: 0 });
    this.suena.push('cristal');
    return false;
  }

  private pasoJardin(j: NonNullable<MilViboras['jardin']>) {
    const { l } = this;
    const antes = j.t;
    j.t += PASO;
    if (j.t < 1) { l.tapada = Math.max(l.tapada, 0.12); l.vx = 0; }
    MilViboras.ABRE.forEach((t, i) => {
      if (antes < t - 0.6 && j.t >= t - 0.6) this.suena.push('tictac', 'zumbido');
      if (antes < t && j.t >= t) { this.suena.push('rayo', 'grito'); this.sacude(l.x, 2, 0.8); }
      if (j.t < t || j.t > t + MilViboras.ABIERTOS || j.pillado === i) return;
      for (const e of l.enemigos) if (!this.piedras.some((p) => p.e === e) && this.ve(e)) {
        j.pillado = i;
        this.pegar(e, 13, 'patada');
        this.inmune.set(e, 0);
        this.mira(e, 100);
      }
    });
    if (j.t > 6.3) this.jardin = null;
  }

  limpiar() {
    super.limpiar();
    for (const p of this.piedras) p.e.arrugado = 0;
    for (const e of this.l.enemigos) e.deEspaldas = 0;
    this.miradas.clear();
    this.mirando.clear();
    this.piedras = [];
    this.estatuas = [];
    this.soldados = [];
    this.cascotes = [];
    this.destello = this.muda = this.repta = this.mordisco = this.cola = this.jardin = null;
  }

  get marcador() { return this.estatuas.length ? `estatuas: ${this.estatuas.length}` : ''; }
  get ocupado() { return this.repta !== null || (this.jardin !== null && this.jardin.t < 1); }
  get enUlti() { return this.jardin !== null; }
  aviso(mio: boolean) {
    const j = this.jardin;
    if (j) {
      const cerca = MilViboras.ABRE.some((t) => j.t > t - 0.7 && j.t < t + MilViboras.ABIERTOS);
      return cerca ? (mio ? '¡Abre los ojos!' : '¡DATE LA VUELTA!') : mio ? 'Tu jardín de piedra' : 'Cuando abra los ojos, no mires';
    }
    if (mio) return '';
    if (this.piedras.length) return '¡Eres una estatua!';
    const m = Math.max(0, ...this.miradas.values());
    return m > 45 ? '¡No la mires! Date la vuelta o tápate' : '';
  }
}

/** Kraken: un traje de buzo con algo dentro. Cada golpe sube el agua, y con el campo inundado sale. */
export class Kraken extends Truco {
  readonly ayuda: [string, string] = ['ancla que engancha', 'alcantarilla y chorro'];
  static readonly ALTOS = [0, 0.35, 1.1, 9.5];
  static readonly SUELTO = 8;
  static readonly SALE = 0.6;
  static readonly AIRE = 4;
  /** Ulti: cuándo cae cada tentáculo, cuándo sube la boca y cuándo escupe. */
  static readonly CAEN = [1.7, 2.3, 2.9, 3.5, 4.1];
  static readonly OJO = 4.5;
  static readonly BOCA = 6.1;
  static readonly ESCUPE = 7;
  /** De 0 a 100. */
  nivel = 0;
  /** Por dónde va el agua de verdad. */
  alto = 0;
  /** Segundos que le quedan fuera del traje. */
  fuera = 0;
  /** En el menú: que se le vea fuera, sin mar. */
  asoma = false;
  /** Desde que le saltaron el tapón. */
  tapon = 9;
  aire = new Map<Luchador, number>();
  latigo: { t: number; dir: number; largo: number } | null = null;
  olas: { x: number; y: number; dir: number; t: number; dio: Luchador[] }[] = [];
  ancla_: { t: number; x: number; y: number; dir: number; e: Luchador | null; vuelve: boolean } | null = null;
  chorro: { t: number; de: [number, number]; x: number; y: number; pego: boolean } | null = null;
  presas: { x: number; y: number; t: number; e: Luchador | null }[] = [];
  fondo: { t: number; golpes: [number, number][]; x: number; y: number; e: Luchador | null } | null = null;
  porAgua = false;
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private espera = 2;
  private antes = '';
  private hecho = false;

  empieza() { this.nivel = this.alto = this.fuera = 0; this.tapon = 9; this.asoma = false; }
  get fase() { return this.fuera > 0 ? 3 : this.nivel >= 45 ? 2 : this.nivel >= 10 ? 1 : 0; }
  get rapidez() { return this.fuera > 0 ? 1.35 : 1; }
  get pesado() { return this.fuera <= 0; }
  get pisa() { return this.porAgua; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.ancla_ && !rival.intocable && mismaAltura && dist > 1.4 && dist < 6; }
  acierta() { this.sube(8); }
  aguanta(quita: number, de: Luchador) {
    const { l } = this;
    if (this.fuera > 0) return quita * 0.7;
    if (quita <= 0 || !this.fase || Math.sign(de.x - l.x) === l.mira || Math.abs(de.x - l.x) > 3) return quita;
    // Por la espalda: salta el tapón y se vacía
    this.nivel = Math.max(0, this.nivel - 35);
    this.tapon = 0;
    this.suena.push('burbuja', 'traga', 'monedas');
    return quita * 1.15;
  }

  private sube(n: number) {
    if (this.fuera > 0 || this.l.entrena) return;
    this.nivel = Math.min(100, this.nivel + n);
    this.suena.push('burbuja');
    if (this.nivel < 100) return;
    const { l } = this;
    this.fuera = Kraken.SUELTO;
    this.latigo = null;
    l.tapada = Math.max(l.tapada, 0.5);
    l.gritar('¡POR FIN FUERA!');
    this.suena.push('grito', 'marea', 'estalla');
    this.sacude(l.x, l.y, 1);
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 3, 2)) this.pegar(e, 7, 'patada');
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x, agua = 9) {
    const g = this.pegar(e, dano * (this.fuera > 0 ? 1.25 : 1), tipo, origen);
    if (!g.bloqueado) this.sube(agua);
    return g;
  }
  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.ancla_) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    this.ancla_ = { t: 0, x: l.x + l.mira * 0.6, y: l.y + 1.15, dir: l.mira, e: null, vuelve: false };
    this.posa('lanza', 0.6);
    this.suena.push('llaves', 'gancho');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const x = rival.intocable ? tope(l.x + lado * 4) : tope(rival.x);
    this.chorro = { t: 0, de: [l.x, apoyo(l.x, l.y)], x, y: apoyo(x, rival.intocable ? l.y : rival.y + 0.2), pego: false };
    this.suena.push('traga', 'burbuja');
  }

  ulti(rival: Luchador) {
    this.latigo = this.ancla_ = this.chorro = null;
    this.presas = [];
    this.fondo = { t: 0, golpes: [], x: rival.x, y: rival.y, e: null };
    this.l.gritar('Bienvenido al fondo');
    this.suena.push('marea', 'apagar');
    this.sacude(rival.x, 0, 0.7);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const e = l.estado;
    if (e !== this.antes || (e !== 'libre' && l.t < PASO * 1.5)) { this.antes = e; this.hecho = false; }
    if ((e === 'punetazo' || e === 'patada') && !this.hecho && l.t >= ATAQUES[e].inicio) { this.hecho = true; this.golpear(e); }
    if (this.latigo && (this.latigo.t += PASO) > 0.34) this.latigo = null;
    this.tapon += PASO;
    this.pasoAgua(rival);
    this.pasoNado(rival);
    this.olas = this.olas.filter((o) => this.pasoOla(o));
    this.presas = this.presas.filter((p) => this.pasoPresa(p));
    if (this.ancla_) this.pasoAncla(this.ancla_);
    if (this.chorro) this.pasoChorro(this.chorro);
    if (this.fondo) this.pasoFondo(this.fondo, rival);
  }

  private pasoAgua(rival: Luchador) {
    const { l } = this;
    if (this.fuera > 0) {
      this.fuera -= PASO;
      if (this.fuera <= 0) { this.fuera = 0; this.nivel = 20; this.aire.clear(); this.suena.push('traga', 'apagar'); }
    } else this.nivel = Math.max(0, this.nivel - 0.8 * PASO);
    this.alto += (Kraken.ALTOS[this.fase] - this.alto) * (this.fase === 3 ? 0.035 : 0.06);
    const { fase } = this;
    for (const e of l.enemigos) {
      const moja = e.y < this.alto - 0.1 && fase > 0;
      e.frena = !moja ? 1 : [1, 0.82, 0.68, 0.7][fase];
      if (fase !== 3 || e.estado === 'ko') continue;
      e.ingravido = Math.max(e.ingravido, 0.05) + PASO;
      const a = (this.aire.get(e) ?? Kraken.AIRE) - PASO;
      this.aire.set(e, a);
      // Sin aire se va ahogando, pero eso solo no lo remata
      if (a < 0 && !e.intocable && !e.entrena) e.vida = Math.max(1, e.vida - 3.2 * PASO);
    }
    if (fase !== 2 || this.fondo || (this.espera -= PASO) > 0) return;
    this.espera = 2.3;
    if (!rival.intocable && rival.y < this.alto) { this.presas.push({ x: rival.x, y: apoyo(rival.x, rival.y), t: 0, e: null }); this.suena.push('burbuja'); }
  }

  /** Fuera del traje nada a la altura del rival; bloqueando se posa. */
  private pasoNado(rival: Luchador) {
    const { l } = this;
    this.porAgua = this.fuera > 0 && this.alto > 2.2 && !this.ocupado && !l.bloqueando && l.estado !== 'aturdido' && l.vy < 7;
    if (!this.porAgua) return;
    const meta = Math.max(apoyo(l.x, l.y) + 0.35, rival.intocable ? 0.6 : rival.y);
    l.vy = 0.5 + Math.max(-4, Math.min(4, (meta - l.y) * 4));
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'punetazo') {
      const largo = 2.3 + this.nivel * 0.021 + (this.fuera > 0 ? 0.5 : 0);
      this.latigo = { t: 0, dir: l.mira, largo };
      this.suena.push('sopla', 'punetazo');
      if (!antes) for (const e of l.enemigos) { const d = (e.x - l.x) * l.mira; if (!e.intocable && d > -0.4 && d < largo && Math.abs(e.y - l.y) < 1.7) this.dar(e, 8.5, 'punetazo'); }
      return;
    }
    if (antes) return;
    const y = apoyo(l.x, l.y);
    this.suena.push('aplasta', 'marea');
    this.sacude(l.x, y, 0.5);
    const dio: Luchador[] = [];
    for (const e of l.enemigos) if (this.cerca(e, l.x + l.mira * 0.5, l.y + 0.7, 1.5, 1.3)) { dio.push(e); this.dar(e, 10, 'patada'); }
    for (const dir of [-1, 1]) this.olas.push({ x: l.x + dir * 0.6, y, dir, t: 0, dio: [...dio] });
  }

  private pasoOla(o: Kraken['olas'][number]) {
    o.t += PASO;
    o.x += o.dir * 8.5 * PASO;
    for (const e of this.l.enemigos) if (!o.dio.includes(e) && !e.intocable && Math.abs(e.x - o.x) < 0.7 && e.y - o.y < 0.85 && e.y > o.y - 0.4) { o.dio.push(e); this.dar(e, 8, 'patada', o.x - o.dir); }
    return o.t < 0.62 && Math.abs(o.x) < LIMITE + 0.5;
  }

  /** Con el agua por la cintura, algo le agarra las piernas. */
  private pasoPresa(p: Kraken['presas'][number]) {
    const antes = p.t;
    p.t += PASO;
    if (antes < 0.6 && p.t >= 0.6) {
      p.e = this.l.enemigos.find((e) => !e.intocable && Math.abs(e.x - p.x) < 0.75 && Math.abs(e.y - p.y) < 0.6) ?? null;
      if (p.e) { this.suena.push('marea', 'mengua'); this.dar(p.e, 6, 'punetazo', p.x, 5); if (p.e.estado !== 'ko') this.para(p.e, 0.75); }
    }
    if (p.e && p.t < 1.35 && p.e.estado === 'aturdido') p.e.vx = 0;
    return p.t < (p.e ? 1.45 : 0.95);
  }

  private pasoAncla(a: NonNullable<Kraken['ancla_']>) {
    const { l } = this;
    a.t += PASO;
    if (a.e) {
      const { e } = a;
      if (e.estado === 'ko' || e.tapada > 0) { this.ancla_ = null; return; }
      this.para(e, 0.25);
      const meta = l.x + a.dir * 1.15;
      const d = meta - e.x;
      e.colocar(e.x + Math.sign(d) * Math.min(Math.abs(d), 15 * PASO), e.y + (l.y - e.y) * 0.15);
      [a.x, a.y] = [e.x, e.y + 1];
      if (Math.abs(d) < 0.25 || a.t > 0.8) { this.ancla_ = null; this.suena.push('clonc'); this.dar(e, 10, 'patada'); this.sacude(e.x, e.y, 0.4); }
      return;
    }
    if (a.vuelve) { a.x += Math.sign(l.x - a.x) * 20 * PASO; if (Math.abs(a.x - l.x) < 0.7 || a.t > 1.3) this.ancla_ = null; return; }
    a.x += a.dir * 16 * PASO;
    for (const e of l.enemigos) if (this.cerca(e, a.x, a.y, 0.6, 1.2)) {
      const g = this.pegar(e, 4, 'punetazo', a.x - a.dir * 0.4);
      if (g.bloqueado || e.estado === 'ko') a.vuelve = true; else { a.e = e; a.t = 0; this.suena.push('gancho'); }
      return;
    }
    if (a.t > 0.44 || Math.abs(a.x) > LIMITE) a.vuelve = true;
  }

  private pasoChorro(c: NonNullable<Kraken['chorro']>) {
    const { l } = this;
    c.t += PASO;
    if (c.t < Kraken.SALE) { l.tapada = Math.max(l.tapada, 0.12); l.colocar(c.t < 0.2 ? c.de[0] : c.x, (c.t < 0.2 ? c.de[1] : c.y) + 0.02); return; }
    if (!c.pego) {
      c.pego = true;
      l.aparecer(c.x, c.y + 0.3);
      l.vy = 8;
      this.suena.push('marea', 'estalla');
      this.sacude(c.x, c.y, 0.5);
      for (const e of l.enemigos) if (this.cerca(e, c.x, c.y + 1.4, 1.05, 2.2)) { e.bloqueando = false; this.dar(e, 10, 'patada', c.x - l.mira * 0.2); if (e.estado === 'aturdido') { e.vy = 11; e.aturdimiento += 0.15; } }
    }
    if (c.t > 1.15) this.chorro = null;
  }

  private pasoFondo(f: NonNullable<Kraken['fondo']>, rival: Luchador) {
    const { l } = this;
    const K = Kraken;
    const antes = f.t;
    f.t += PASO;
    const pasa = (t: number) => antes < t && f.t >= t;
    if (f.t < 1.1 || f.t > K.OJO) { l.tapada = Math.max(l.tapada, 0.12); l.vx = 0; }
    K.CAEN.forEach((t, i) => {
      if (pasa(t - 0.6)) { const x = tope(rival.x + rival.vx * 0.25); f.golpes[i] = [x, apoyo(x, rival.y + 0.2)]; this.suena.push('burbuja'); }
      if (!pasa(t)) return;
      const [x, y] = f.golpes[i];
      this.suena.push('aplasta', 'marea');
      this.sacude(x, y, 0.6);
      for (const e of l.enemigos) if (this.cerca(e, x, y + 0.9, 0.95, 1.6)) { this.pegar(e, 6.5, 'patada', x); e.aturdimiento = Math.min(e.aturdimiento, 0.3); }
    });
    if (pasa(K.OJO)) { this.suena.push('susto', 'zumbido'); this.sacude(rival.x, 2, 0.5); }
    if (f.t > K.OJO && f.t < K.BOCA - 0.75) { f.x = tope(rival.x, 1); f.y = apoyo(rival.x, rival.y); }
    if (pasa(K.BOCA - 0.75)) this.suena.push('grito');
    if (pasa(K.BOCA)) {
      this.suena.push('traga', 'meteorito');
      this.sacude(f.x, f.y, 1.2);
      f.e = l.enemigos.find((e) => !e.intocable && Math.abs(e.x - f.x) < 1.9 && Math.abs(e.y - f.y) < 3) ?? null;
    }
    if (f.e && f.t > K.BOCA && f.t < K.ESCUPE) { this.para(f.e, 0.3); f.e.arrugado = 0.05; f.e.colocar(f.x, f.y + 0.02); }
    if (pasa(K.ESCUPE) && f.e) {
      this.suena.push('eructo', 'estalla');
      f.e.arrugado = 0;
      f.e.bloqueando = false;
      this.pegar(f.e, 25, 'patada', f.x - l.mira);
      if (f.e.estado !== 'ko') f.e.vy = 12;
      if (!l.entrena && this.fuera <= 0) this.nivel = Math.max(this.nivel, 60);
    }
    if (f.t > (f.e ? K.ESCUPE + 0.5 : K.BOCA + 0.8)) this.fondo = null;
  }

  limpiar() {
    super.limpiar();
    if (this.fondo?.e) this.fondo.e.arrugado = 0;
    for (const e of this.l.enemigos) { e.frena = 1; if (this.fuera > 0) e.ingravido = 0; }
    this.latigo = this.ancla_ = this.chorro = this.fondo = null;
    this.olas = [];
    this.presas = [];
    this.aire.clear();
    this.nivel = this.fuera = 0;
    this.porAgua = false;
    this.alto *= 0.9;
  }

  get marcador() { return this.fuera > 0 ? `¡fuera del traje! ${Math.ceil(this.fuera)}` : `agua ${Math.round(this.nivel)}%`; }
  get ocupado() { return (this.chorro !== null && !this.chorro.pego) || (this.fondo !== null && (this.fondo.t < 1.1 || this.fondo.t > Kraken.OJO)); }
  get enUlti() { return this.fondo !== null; }
  aviso(mio: boolean) {
    const f = this.fondo;
    if (f) return f.e ? (mio ? 'Ñam.' : '¡Se te ha tragado!') : f.t > Kraken.BOCA - 0.75 ? (mio ? 'Sube la boca…' : '¡CORRE, sube desde abajo!') : f.t > Kraken.OJO ? (mio ? 'Lo estás mirando' : 'Algo te está mirando…') : mio ? 'Todo a oscuras' : 'No se ve nada. Fíjate en las marcas rojas';
    if (this.fuera > 0) { const a = Math.min(Kraken.AIRE, ...this.aire.values()); return mio ? 'Estás suelto: ¡a por él!' : a > 0 ? `Aguanta la respiración: ${Math.ceil(a)}` : '¡Te estás ahogando!'; }
    return !mio && this.fase === 2 ? '¡Sube el agua! Dale por la espalda, en el tapón' : '';
  }
}

/** Caído: seis alas atadas. Cada trozo de vida que pierde suelta una, y cada una le da algo. */
export class Caido extends Truco {
  readonly ayuda: [string, string] = ['pecado: arrancarse una cadena', 'plumas: sale por detrás'];
  /** Al bajar de cada una de estas vidas se rompe una cadena. */
  static readonly CADENAS = [86, 72, 58, 44, 30, 16];
  static readonly ALAS = ['¡VUELA!', '¡PLUMAS COMO CUCHILLOS!', '¡QUEMA!', '¡SU SOMBRA PELEA!', '¡SE CURA PEGANDO!', '¡LA CARA!'];
  static readonly RAYOS = [1, 1.9, 2.8];
  static readonly PESA = 2.4;
  static readonly CAE = 3.1;
  static readonly SUELO = 3.55;
  abiertas = 0;
  /** Cuántas cadenas le han roto ya a golpes. */
  private rotas = 0;
  /** Desde que se abrió la última. */
  desde = 9;
  /** Con la cara descubierta: siete segundos boca abajo y cinco del derecho. */
  private cielo = 0;
  /** Lo que ha pegado cada rival en la ronda. */
  culpa = new Map<Luchador, number>();
  brasas = new Map<Luchador, number>();
  private guardia = new Map<Luchador, number>();
  latigo: { t: number; dir: number } | null = null;
  picado: { t: number; de: [number, number]; a: [number, number] } | null = null;
  crateres: { x: number; y: number; t: number; tic: number }[] = [];
  plumas: { x: number; y: number; t: number; pego: boolean }[] = [];
  ecos: { t: number; tipo: 'punetazo' | 'patada'; x: number; y: number; dir: number; pego: boolean }[] = [];
  nube: { t: number; de: [number, number]; x: number; y: number; salio: boolean } | null = null;
  juicio: { t: number; x: number; y: number; e: Luchador | null; c: number; peso: number } | null = null;
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private llueve = 1;
  private antes = '';
  private hecho = false;

  empieza() { this.abiertas = this.rotas = this.cielo = 0; this.desde = 9; this.culpa.clear(); }
  get bocaAbajo() { return this.abiertas === 6 && this.cielo % 12 < 7 && this.l.estado !== 'ko'; }
  get rapidez() { return this.abiertas ? 1.15 : 1; }
  quiere(_rival: Luchador, dist: number) { return !this.ocupado && (this.abiertas < 6 ? this.l.vida > 34 : dist < 7); }
  aguanta(quita: number, de: Luchador) { this.culpa.set(de, (this.culpa.get(de) ?? 0) + quita); return quita; }

  private abre() {
    if (this.abiertas >= 6) return;
    this.abiertas++;
    this.desde = 0;
    this.cielo = 0;
    const { l } = this;
    l.gritar(Caido.ALAS[this.abiertas - 1]);
    this.suena.push('clonc', 'repele', 'palomas');
    if (this.abiertas === 6) this.suena.push('grito', 'trueno');
    this.sacude(l.x, l.y, 0.5);
    // Al soltarse, el ala aparta a quien esté pegado
    for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.5, 1.6)) this.pegar(e, 3, 'patada');
  }
  /** Le han parado el golpe justo a tiempo: un ala menos. */
  private ata(e: Luchador) {
    this.abiertas--;
    this.desde = 9;
    const { l } = this;
    e.gritar('¡Atado!');
    this.suena.push('llaves', 'clonc', 'campana');
    l.cambiar('aturdido');
    l.aturdimiento = 0.55;
    this.latigo = null;
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x) {
    const justo = e.bloqueando && (this.guardia.get(e) ?? 9) < 0.28;
    const g = this.pegar(e, dano, tipo, origen);
    if (g.bloqueado) { if (justo && this.abiertas > 0) this.ata(e); return g; }
    if (this.abiertas >= 3) this.brasas.set(e, 2);
    if (this.abiertas >= 5 && !this.l.entrena) this.l.vida = Math.min(100, this.l.vida + dano * 0.3);
    return g;
  }
  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }
  private suelta(x: number, y: number) { const q = tope(x); this.plumas.push({ x: q, y: apoyo(q, y + 0.2), t: 0, pego: false }); }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    if (this.abiertas < 6) {
      if (!l.entrena) l.vida = Math.max(1, l.vida - 8);
      // La vida que se quita él no cuenta para las cadenas
      while (this.rotas < 6 && l.vida <= Caido.CADENAS[this.rotas]) this.rotas++;
      this.posa('abre', 0.5);
      this.abre();
      return true;
    }
    this.posa('alza', 0.7);
    for (let i = -4; i <= 4; i++) this.suelta(rival.x + i * 0.75, rival.y);
    this.suena.push('palomas', 'sopla');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const x = rival.intocable ? tope(l.x + lado * 4) : tope(rival.x - rival.mira * 1.15);
    this.nube = { t: 0, de: [l.x, l.y], x, y: rival.intocable ? l.y : rival.y, salio: false };
    this.suena.push('palomas', 'sombra');
  }

  ulti(rival: Luchador) {
    this.latigo = this.picado = this.nube = null;
    this.juicio = { t: 0, x: rival.x, y: apoyo(rival.x, rival.y), e: null, c: 0, peso: 0 };
    this.l.gritar('Que empiece el Juicio');
    this.suena.push('campanazo', 'trueno');
    this.sacude(rival.x, 3, 0.6);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    this.desde += PASO;
    this.rescata();
    while (l.entrena !== 'muneco' && this.rotas < 6 && l.vida <= Caido.CADENAS[this.rotas]) { this.rotas++; this.abre(); }
    for (const e of l.enemigos) this.guardia.set(e, e.bloqueando ? (this.guardia.get(e) ?? 0) + PASO : 0);
    const s = l.estado;
    if (s !== this.antes || (s !== 'libre' && l.t < PASO * 1.5)) { this.antes = s; this.hecho = false; }
    if ((s === 'punetazo' || s === 'patada') && !this.hecho && l.t >= (s === 'patada' ? 0.03 : ATAQUES[s].inicio)) { this.hecho = true; this.golpear(s, rival); }
    if (this.latigo && (this.latigo.t += PASO) > 0.32) this.latigo = null;
    // Un ala ya basta para volar: con W mantenida sube, y cae despacio
    if (this.abiertas && !l.enSuelo && !this.picado) { l.volando = true; if (s !== 'aturdido') l.vy = Math.max(l.vy, -4.5); }
    if (this.abiertas >= 2 && !this.juicio && (this.llueve -= PASO) < 0) {
      this.llueve = 1.7;
      if (!rival.intocable) for (const d of [-1.1, 0, 1.1]) this.suelta(rival.x + rival.vx * 0.2 + d, rival.y);
    }
    for (const [e, q] of this.brasas) {
      if (q <= 0 || e.estado === 'ko') { this.brasas.delete(e); continue; }
      this.brasas.set(e, q - PASO);
      if (!e.intocable && !e.entrena) e.vida = Math.max(Math.min(e.vida, 1), e.vida - 1.6 * PASO);
    }
    if (this.abiertas === 6) {
      const antes = this.bocaAbajo;
      this.cielo += PASO;
      if (this.bocaAbajo) for (const e of l.enemigos) e.alReves = Math.max(e.alReves, 0.1);
      if (antes !== this.bocaAbajo) this.suena.push('voltea');
    }
    this.plumas = this.plumas.filter((p) => this.pasoPluma(p));
    this.ecos = this.ecos.filter((e) => this.pasoEco(e));
    this.crateres = this.crateres.filter((c) => this.pasoCrater(c));
    if (this.picado) this.pasoPicado(this.picado);
    if (this.nube) this.pasoNube(this.nube);
    if (this.juicio) this.pasoJuicio(this.juicio, rival);
  }

  private golpear(tipo: 'punetazo' | 'patada', rival: Luchador) {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'punetazo') {
      this.latigo = { t: 0, dir: l.mira };
      this.suena.push('llaves', 'punetazo');
      if (this.abiertas >= 4) this.ecos.push({ t: 0, tipo, x: l.x - l.mira * 0.5, y: l.y, dir: l.mira, pego: false });
      if (!antes) this.azota(l.x, l.y, l.mira, 8);
      return;
    }
    if (antes || this.ocupado) return;
    const d = (rival.x - l.x) * l.mira;
    const x = tope(!rival.intocable && d > 0 && d < 4 ? rival.x : l.x + l.mira * 2.4);
    this.picado = { t: 0, de: [l.x, l.y], a: [x, apoyo(x, Math.max(l.y, rival.intocable ? 0 : Math.min(rival.y, l.y + 1.5)) + 0.2)] };
    this.suena.push('sopla');
  }
  private azota(x: number, y: number, dir: number, dano: number) {
    for (const e of this.l.enemigos) { const d = (e.x - x) * dir; if (!e.intocable && d > -0.4 && d < 2.6 && Math.abs(e.y - y) < 1.6) this.dar(e, dano, 'punetazo', x); }
  }

  private pasoPicado(p: NonNullable<Caido['picado']>) {
    const { l } = this;
    if (l.estado === 'aturdido') { this.picado = null; return; }
    p.t += PASO;
    const k = Math.min(1, p.t / 0.44);
    const [x0, y0] = p.de;
    const [x1, y1] = p.a;
    // Sube de golpe y se tira
    const alto = Math.max(y0, y1) + 2;
    l.colocar(x0 + (x1 - x0) * k, k < 0.5 ? y0 + (alto - y0) * Math.sin(k * Math.PI) : alto + (y1 - alto) * ((k - 0.5) * 2) ** 2 + 0.02);
    if (k < 1) return;
    this.picado = null;
    this.suena.push('aplasta', 'fuego');
    this.sacude(x1, y1, 0.7);
    if (this.crateres.length > 2) this.crateres.shift();
    this.crateres.push({ x: x1, y: y1, t: 0, tic: 0.5 });
    if (this.abiertas >= 4) this.ecos.push({ t: 0, tipo: 'patada', x: x1, y: y1, dir: l.mira, pego: false });
    for (const e of l.enemigos) if (this.cerca(e, x1, y1 + 0.8, 1.45, 1.3)) this.dar(e, 10.5, 'patada', x1 - l.mira * 0.2);
  }
  private pasoCrater(c: Caido['crateres'][number]) {
    c.t += PASO;
    c.tic -= PASO;
    for (const e of this.l.enemigos) if (c.tic <= 0 && !e.intocable && Math.abs(e.x - c.x) < 0.95 && e.y - c.y < 0.5 && e.y > c.y - 0.3) { c.tic = 0.6; this.suena.push('quema'); if (!e.entrena) e.vida = Math.max(Math.min(e.vida, 1), e.vida - 2.2); }
    return c.t < 3;
  }
  private pasoPluma(p: Caido['plumas'][number]) {
    p.t += PASO;
    if (!p.pego && p.t > 0.75) {
      p.pego = true;
      const e = this.l.enemigos.find((q) => this.cerca(q, p.x, p.y + 0.9, 0.42, 1.2));
      if (e) { this.pegar(e, 2.6, 'punetazo', p.x - 0.1); if (e.estado === 'aturdido') e.aturdimiento = Math.min(e.aturdimiento, 0.18); this.suena.push('picotazo'); }
    }
    return p.t < 1.3;
  }
  private pasoEco(e: Caido['ecos'][number]) {
    e.t += PASO;
    if (!e.pego && e.t > 0.32) {
      e.pego = true;
      this.suena.push('sombra');
      if (e.tipo === 'punetazo') this.azota(e.x, e.y, e.dir, 3.5);
      else for (const q of this.l.enemigos) if (this.cerca(q, e.x, e.y + 0.8, 1.6, 1.4)) this.dar(q, 4.5, 'patada', e.x);
    }
    return e.t < 0.6;
  }
  private pasoNube(n: NonNullable<Caido['nube']>) {
    const { l } = this;
    n.t += PASO;
    if (n.t < 0.3) { l.tapada = Math.max(l.tapada, 0.1); l.colocar(...n.de); return; }
    if (!n.salio) {
      n.salio = true;
      const e = l.objetivo;
      // Sale donde esté ahora, no donde estaba
      if (!e.intocable) { n.x = tope(e.x - e.mira * 1.15); n.y = e.y; }
      l.aparecer(n.x, n.y);
      l.mira = Math.sign(e.x - n.x) || l.mira;
      this.suena.push('palomas');
      if (this.cerca(e, n.x, n.y + 0.9, 1.7, 1.2)) { e.bloqueando = false; this.dar(e, 6.5, 'punetazo', n.x); }
    }
    if (n.t > 0.95) this.nube = null;
  }

  /** El juicio se ha cortado con alguien bajo el suelo: se le sube, y se insiste unos pasos porque el motor aún lo estaba bajando. */
  private rescate: { e: Luchador; x: number; y: number; n: number } | null = null;
  private rescata() {
    const r = this.rescate;
    if (!r) return;
    if (r.e.y < r.y - 0.2) r.e.colocar(r.x, r.y + 0.03);
    if (--r.n <= 0) this.rescate = null;
  }

  private pasoJuicio(j: NonNullable<Caido['juicio']>, rival: Luchador) {
    const { l } = this;
    const K = Caido;
    const antes = j.t;
    j.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (!j.e) {
      const i = K.RAYOS.findIndex((t) => j.t < t + PASO);
      if (i < 0) { if (j.t > K.RAYOS[2] + 0.5) this.juicio = null; return; }
      const cae = K.RAYOS[i];
      if (j.t < cae - 0.42) { if (!rival.intocable) { j.x = tope(rival.x, 1); j.y = apoyo(rival.x, rival.y); } return; }
      if (antes < cae && j.t >= cae) {
        this.suena.push('rayo');
        this.sacude(j.x, j.y, 0.7);
        const e = l.enemigos.find((q) => !q.intocable && Math.abs(q.x - j.x) < 1.15 && q.y > j.y - 1 && q.y < j.y + 4);
        if (e) { j.e = e; j.peso = Math.min(1, (this.culpa.get(e) ?? 0) / 85); this.suena.push('campanazo', 'monedas'); }
      }
      return;
    }
    const { e } = j;
    const c0 = j.c;
    j.c += PASO;
    const pasa = (t: number) => c0 < t && j.c >= t;
    // Si lo rematan a medio caer, que no se quede debajo del suelo
    if (e.estado === 'ko') { this.rescate = { e, x: j.x, y: j.y, n: 8 }; this.rescata(); this.juicio = null; return; }
    this.para(e, 0.3);
    if (j.c < K.PESA) e.colocar(j.x, j.y + 0.02 + this.plato(j));
    else if (j.c < K.CAE) { const k = (j.c - K.PESA) / (K.CAE - K.PESA); e.colocar(j.x, j.y + this.plato(j) * (1 - k) - k * k * 6, true); }
    else e.colocar(j.x, j.y + 0.05 + 9 * (1 - Math.min(1, (j.c - K.CAE) / (K.SUELO - K.CAE)) ** 2));
    if (pasa(1.3)) { l.gritar(j.peso > 0.45 ? '¡CULPABLE!' : 'Inocente… me da igual'); this.suena.push('tampon'); }
    if (pasa(K.PESA)) { this.suena.push('traga', 'fuego'); this.sacude(j.x, j.y, 0.8); }
    if (pasa(K.SUELO)) {
      e.colocar(j.x, j.y + 0.03);
      e.bloqueando = false;
      this.suena.push('meteorito');
      this.sacude(j.x, j.y, 1.3);
      this.pegar(e, 22 + j.peso * 30, 'patada', j.x - l.mira);
      this.juicio = null;
    }
  }
  /** Lo alto que está el plato del rival: sube y, según pesen sus golpes, baja. */
  plato(j: NonNullable<Caido['juicio']>) {
    const sube = Math.min(1, j.c / 0.45);
    const k = Math.min(1, Math.max(0, (j.c - 0.6) / 0.6));
    return sube * (1.7 - 1.3 * j.peso * k * k * (3 - 2 * k)) + Math.sin(j.c * 8) * 0.05 * sube;
  }

  limpiar() {
    super.limpiar();
    const j = this.juicio;
    if (j?.e) this.rescate = { e: j.e, x: j.x, y: j.y, n: 8 };
    this.rescata();
    this.latigo = this.picado = this.nube = this.juicio = null;
    this.plumas = [];
    this.ecos = [];
    this.crateres = [];
    this.brasas.clear();
  }

  get marcador() { return `alas ${this.abiertas} de 6`; }
  get ocupado() { return this.picado !== null || (this.nube !== null && !this.nube.salio) || this.juicio !== null; }
  get enUlti() { return this.juicio !== null; }
  aviso(mio: boolean) {
    const j = this.juicio;
    if (j) return j.e ? (j.c < 1.3 ? 'Pesando tus golpes…'.replace('tus', mio ? 'sus' : 'tus') : j.c < Caido.PESA ? 'Ya hay sentencia' : mio ? 'Al vacío' : '¡Al vacío!') : mio ? 'Buscando al culpable…' : '¡Que no te pille la luz!';
    if (this.bocaAbajo) return mio ? 'Todo boca abajo: tú vas normal' : '¡Boca abajo y con los controles al revés!';
    return !mio && this.abiertas >= 4 && this.abiertas < 6 ? 'Bloquea justo cuando pegue: le atas un ala' : '';
  }
}

/** Sin Sol: rey vampiro. Muerde, el cielo se apaga y con luna de sangre no puede morir. */
export class SinSol extends Truco {
  readonly ayuda: [string, string] = ['soltar a su sombra', 'niebla: atraviesa al rival'];
  static readonly HORAS = ['de día', 'atardece', 'de noche', '¡LUNA DE SANGRE!'];
  static readonly LUNA = 8;
  /** Ulti: cuándo caen los ataúdes, cuánto está encerrado y cuánto le quema luego el sol. */
  static readonly CAEN = [1.6, 2.6];
  static readonly DENTRO = 1.9;
  static readonly VAMPIRO = 6;
  noche = 8;
  /** Segundos que le quedan de luna de sangre. */
  luna = 0;
  garra: { t: number; dir: number; largo: number } | null = null;
  salta: { t: number; dir: number; e: Luchador | null; fallo: boolean } | null = null;
  sombra: { x: number; y: number; t: number; dir: number; e: Luchador | null; c: number } | null = null;
  niebla: { t: number; de: [number, number]; a: [number, number]; pego: Luchador[] } | null = null;
  antorchas: { x: number; y: number; t: number; rota: number }[] = [];
  eterna: { t: number; x: number; y: number; e: Luchador | null; c: number } | null = null;
  vampiros = new Map<Luchador, number>();
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private espera = 3;
  private antes = '';
  private hecho = false;

  empieza() { this.noche = 8; this.luna = 0; this.espera = 3; this.antorchas = []; }
  get fase() { return this.luna > 0 ? 3 : this.noche >= 60 ? 2 : this.noche >= 28 ? 1 : 0; }
  get rapidez() { return [0.94, 1, 1.08, 1.25][this.fase]; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.sombra && !rival.intocable && mismaAltura && dist < 7; }
  aguanta(quita: number) {
    if (this.luna > 0) return Math.max(0, Math.min(quita, this.l.vida - 1));
    return quita * (this.fase === 0 ? 1.12 : 1);
  }
  /** Con la luna de sangre no se muere. */
  revive() {
    if (this.luna <= 0) return false;
    this.l.vida = 1;
    return true;
  }

  private oscurece(n: number) {
    if (this.luna > 0 || this.l.entrena) return;
    const antes = this.fase;
    this.noche = Math.min(100, this.noche + n);
    if (this.noche >= 100) {
      this.luna = SinSol.LUNA;
      this.l.gritar('¡LUNA DE SANGRE!');
      this.suena.push('campanazo', 'grito', 'palomas');
      this.sacude(this.l.x, this.l.y, 0.9);
    } else if (this.fase !== antes) this.suena.push('apagar');
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x, sube = 6) {
    const g = this.pegar(e, dano * [0.86, 1, 1.1, 1.25][this.fase], tipo, origen);
    if (!g.bloqueado) this.oscurece(sube);
    return g;
  }
  private bebe(n: number) { if (!this.l.entrena) this.l.vida = Math.min(100, this.l.vida + n); }
  private para(e: Luchador, dura: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, dura);
    e.vx = 0;
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.sombra) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    this.sombra = { x: l.x, y: apoyo(l.x, l.y), t: 0, dir: l.mira, e: null, c: 0 };
    this.posa('lanza', 0.5);
    this.suena.push('sombra');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const dir = rival.intocable ? lado : Math.sign(rival.x - l.x) || lado;
    const lejos = rival.intocable ? 4 : Math.min(7, Math.abs(rival.x - l.x) + 1.7);
    const x = tope(l.x + dir * lejos);
    this.salta = null;
    this.niebla = { t: 0, de: [l.x, l.y], a: [x, apoyo(x, Math.max(l.y, rival.intocable ? 0 : rival.y) + 0.2)], pego: [] };
    this.suena.push('sopla', 'sombra');
  }

  ulti(rival: Luchador) {
    this.garra = this.salta = this.sombra = this.niebla = null;
    this.eterna = { t: 0, x: rival.x, y: apoyo(rival.x, rival.y), e: null, c: 0 };
    this.l.gritar('Que no amanezca nunca');
    this.suena.push('campanazo', 'alud');
    this.sacude(rival.x, 0, 0.8);
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const s = l.estado;
    if (s !== this.antes || (s !== 'libre' && l.t < PASO * 1.5)) { this.antes = s; this.hecho = false; }
    if ((s === 'punetazo' || s === 'patada') && !this.hecho && l.t >= (s === 'patada' ? 0.04 : ATAQUES[s].inicio)) { this.hecho = true; this.golpear(s); }
    if (this.garra && (this.garra.t += PASO) > 0.3) this.garra = null;
    if (this.luna > 0) {
      this.luna -= PASO;
      if (!l.enSuelo && !this.ocupado) { l.volando = true; if (s !== 'aturdido') l.vy = Math.max(l.vy, -4.5); }
      if (this.luna <= 0) this.amanece(18);
    } else if (l.entrena !== 'muneco') this.noche = Math.max(0, this.noche - 0.7 * PASO);
    this.pasoAntorchas(rival);
    for (const [e, q] of this.vampiros) {
      if (q <= 0 || e.estado === 'ko') { this.vampiros.delete(e); continue; }
      this.vampiros.set(e, q - PASO);
      if (!e.intocable && !e.entrena && !SinSol.aLaSombra(e)) e.vida = Math.max(Math.min(e.vida, 1), e.vida - 2.6 * PASO);
    }
    if (this.salta) this.pasoSalta(this.salta);
    if (this.sombra) this.pasoSombra(this.sombra, rival);
    if (this.niebla) this.pasoNiebla(this.niebla);
    if (this.eterna) this.pasoEterna(this.eterna, rival);
  }
  private amanece(deja: number) {
    this.luna = 0;
    this.noche = deja;
    this.suena.push('hilo', 'apagar');
  }
  /** Debajo de una plataforma el sol no quema. */
  static aLaSombra(e: Luchador) { return PLATAFORMAS.some((p) => p.y > e.y + 1 && Math.abs(e.x - p.x) < p.ancho / 2); }

  /** Trocitos de sol: si el rival los rompe de un golpe, se hace de día. */
  private pasoAntorchas(rival: Luchador) {
    const { l } = this;
    this.antorchas = this.antorchas.filter((a) => {
      a.t += PASO;
      if (a.rota) return (a.rota += PASO) < 0.7;
      const e = a.t < 0.5 ? undefined : l.enemigos.find((q) => (q.estado === 'punetazo' || q.estado === 'patada') && Math.abs(q.y - a.y) < 1.2 && (Math.abs(a.x - q.x) < 0.6 || (Math.abs(a.x - q.x) < 1.7 && Math.sign(a.x - q.x) === q.mira)));
      if (e) {
        a.rota = PASO;
        e.gritar('¡Luz!');
        this.suena.push('cristal', 'campana');
        this.sacude(a.x, a.y, 0.3);
        this.noche = Math.max(0, this.noche - 38);
        if (this.luna > 0) this.amanece(12);
        // La luz le hace daño si está cerca
        if (Math.abs(l.x - a.x) < 3 && !l.intocable && !this.ocupado) { this.para(l, 0.5); this.garra = null; }
        return true;
      }
      return a.t < 11;
    });
    if (this.fase === 0 || this.eterna || l.entrena || (this.espera -= PASO) > 0 || this.antorchas.length >= 2) return;
    this.espera = this.luna > 0 ? 3 : 5;
    // Al otro lado del rival, para que tenga que ir a por ella
    const x = tope(rival.x - Math.sign(l.x - rival.x || 1) * (2.6 + Math.random() * 2.4), 1.2);
    this.antorchas.push({ x, y: apoyo(x, rival.y), t: 0, rota: 0 });
    this.suena.push('fuego');
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    const antes = l.haGolpeado;
    l.haGolpeado = true;
    if (tipo === 'punetazo') {
      const largo = [2.1, 2.3, 2.5, 3][this.fase];
      this.garra = { t: 0, dir: l.mira, largo };
      this.suena.push('rasga');
      if (!antes) for (const e of l.enemigos) { const d = (e.x - l.x) * l.mira; if (!e.intocable && d > -0.4 && d < largo && Math.abs(e.y - l.y) < 1.6) this.dar(e, 8, 'punetazo'); }
      return;
    }
    if (antes || this.ocupado) return;
    this.salta = { t: 0, dir: l.mira, e: null, fallo: false };
    this.suena.push('sopla');
  }

  private pasoSalta(s: NonNullable<SinSol['salta']>) {
    const { l } = this;
    s.t += PASO;
    if (l.estado === 'aturdido') { this.salta = null; return; }
    if (s.e) {
      // Colgado del cuello
      if (s.e.estado === 'ko' || s.t > 0.42) { this.salta = null; return; }
      l.vx = 0;
      if (s.e.estado === 'aturdido') s.e.vx = 0;
      return;
    }
    if (s.t > 0.32) { this.salta = null; return; }
    l.vx = s.dir * 13.5;
    if (s.fallo) return;
    for (const e of l.enemigos) if (this.cerca(e, l.x + s.dir * 0.5, l.y + 0.9, 0.85, 1.2)) {
      const g = this.dar(e, 9.5, 'patada', l.x, 17);
      if (g.bloqueado) { s.fallo = true; return; }
      this.suena.push('noam', 'trago');
      this.bebe(this.luna > 0 ? 7 : 5);
      if (e.estado === 'aturdido') { e.vx = 0; e.aturdimiento += 0.1; s.e = e; s.t = 0; }
      return;
    }
  }

  /** Corre por el suelo hasta sus pies; saltando se la esquiva. */
  private pasoSombra(s: NonNullable<SinSol['sombra']>, rival: Luchador) {
    s.t += PASO;
    if (s.e) {
      const antes = s.c;
      s.c += PASO;
      if (s.e.estado === 'ko' || s.e.tapada > 0) { this.sombra = null; return; }
      this.para(s.e, 0.2);
      [s.x, s.y] = [s.e.x, apoyo(s.e.x, s.e.y)];
      for (const t of [0.3, 0.6, 0.9]) if (antes < t && s.c >= t) { this.dar(s.e, 3.6, 'punetazo', s.x - s.dir * 0.1, 3); this.suena.push('picotazo'); }
      if (s.c > 1) this.sombra = null;
      return;
    }
    if (!rival.intocable && Math.abs(rival.x - s.x) > 0.3) s.dir = Math.sign(rival.x - s.x);
    s.x = tope(s.x + s.dir * (this.fase >= 2 ? 8.5 : 7) * PASO);
    if (!rival.intocable) s.y = apoyo(s.x, Math.max(s.y, rival.y));
    for (const e of this.l.enemigos) if (s.t > 0.15 && !e.intocable && Math.abs(e.x - s.x) < 0.5 && Math.abs(e.y - s.y) < 0.55) {
      s.e = e;
      e.bloqueando = false;
      this.suena.push('susto');
      return;
    }
    if (s.t > 2) this.sombra = null;
  }

  private pasoNiebla(n: NonNullable<SinSol['niebla']>) {
    const { l } = this;
    n.t += PASO;
    const k = Math.min(1, n.t / 0.42);
    l.tapada = Math.max(l.tapada, 0.06);
    l.colocar(n.de[0] + (n.a[0] - n.de[0]) * k, n.de[1] + (n.a[1] - n.de[1]) * k + Math.sin(k * Math.PI) * 0.4 + 0.02);
    for (const e of l.enemigos) if (!n.pego.includes(e) && this.cerca(e, l.x, l.y + 0.9, 0.7, 1.3)) { n.pego.push(e); this.dar(e, 7, 'punetazo', n.de[0], 8); this.bebe(2); }
    if (k < 1) return;
    this.niebla = null;
    l.mira = Math.sign(l.objetivo.x - l.x) || l.mira;
    this.suena.push('palomas');
  }

  private pasoEterna(f: NonNullable<SinSol['eterna']>, rival: Luchador) {
    const { l } = this;
    const K = SinSol;
    const antes = f.t;
    f.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    if (!f.e) {
      const i = K.CAEN.findIndex((t) => f.t < t + PASO);
      if (i < 0) { if (f.t > K.CAEN[1] + 0.6) { this.eterna = null; this.oscurece(40); } return; }
      const cae = K.CAEN[i];
      if (f.t < cae - 0.45) { if (!rival.intocable) { f.x = tope(rival.x, 1.2); f.y = apoyo(rival.x, rival.y); } return; }
      if (antes < cae && f.t >= cae) {
        this.suena.push('portazo', 'aplasta');
        this.sacude(f.x, f.y, 1);
        f.e = l.enemigos.find((q) => !q.intocable && Math.abs(q.x - f.x) < 1.1 && Math.abs(q.y - f.y) < 2.4) ?? null;
      }
      return;
    }
    const { e } = f;
    const c0 = f.c;
    f.c += PASO;
    const pasa = (t: number) => c0 < t && f.c >= t;
    if (e.estado === 'ko') { this.eterna = null; return; }
    if (f.c < K.DENTRO) { this.para(e, 0.3); e.colocar(f.x, f.y + 0.02); }
    for (const t of [0.35, 0.65, 0.95, 1.25, 1.55]) if (pasa(t)) { this.pegar(e, 3.6, 'punetazo', f.x - 0.1); if (e.vida > 0) this.para(e, 0.3); this.suena.push('toctoc', 'noam'); this.sacude(f.x, f.y, 0.35); }
    if (pasa(K.DENTRO) && e.vida > 0) {
      e.bloqueando = false;
      this.pegar(e, 15, 'patada', l.x);
      this.vampiros.set(e, K.VAMPIRO);
      e.gritar('¡El sol quema!');
      this.suena.push('portazo', 'palomas', 'quema');
      this.bebe(12);
    }
    if (f.c > K.DENTRO + 0.6) { this.eterna = null; this.oscurece(100); }
  }

  limpiar() {
    super.limpiar();
    this.garra = this.salta = this.sombra = this.niebla = this.eterna = null;
    this.vampiros.clear();
    this.antorchas = [];
    this.luna = 0;
  }

  get marcador() { return this.luna > 0 ? `luna de sangre ${Math.ceil(this.luna)}` : `${SinSol.HORAS[this.fase]} ${Math.round(this.noche)}%`; }
  get ocupado() { return this.niebla !== null || this.eterna !== null || (this.salta?.e ?? null) !== null; }
  get enUlti() { return this.eterna !== null; }
  aviso(mio: boolean) {
    const f = this.eterna;
    if (f) return f.e ? (mio ? 'Dulces sueños' : '¡Te ha encerrado!') : mio ? 'Buscando dónde cerrar el ataúd…' : '¡Que cae un ataúd! Sal del círculo';
    const q = Math.max(0, ...this.vampiros.values());
    if (q > 0) return mio ? `Le quema el sol: ${Math.ceil(q)}` : `¡Eres un vampiro! Métete debajo de una plataforma: ${Math.ceil(q)}`;
    if (this.luna > 0) return mio ? 'Ahora no puedes morir' : '¡No puede morir! Rompe una antorcha';
    return !mio && this.fase === 2 && this.antorchas.length ? 'Rompe la antorcha para que sea de día' : '';
  }
}

/** Tajo: un demonio con una espada viva. Cuanto más pega, más cosas corta. */
export class Tajo extends Truco {
  readonly ayuda: [string, string] = ['envainar: contesta si te pegan', 'lanzar la espada y aparecer allí'];
  static readonly NIVELES = [20, 42, 68, 100];
  static readonly GRITOS = ['¡CORTA EL CAMPO!', '¡CORTA EL AIRE!', '¡CORTA TU VIDA!', '¡CORTA LA PANTALLA!'];
  static readonly TAJOS = [0.07, 0.2, 0.36];
  static readonly GUARDA = 0.85;
  /** Ulti: cuándo empiezan a salir las líneas, cuándo guarda la espada y cuándo se parte todo. */
  static readonly LINEAS = 0.9;
  static readonly CLIC = 3.5;
  static readonly PARTE = 3.85;
  static readonly HUECO = 1.15;
  /** De 0 a 100: lo que ha comido la espada. */
  filo = 0;
  nivel = 0;
  /** Segundos que le quedan a la pantalla partida. */
  partida = 0;
  combo: { t: number; dir: number; dados: number } | null = null;
  lunas: { x: number; y: number; dir: number; t: number; n: number; r: number }[] = [];
  rajas: { x: number; y: number; an: number; t: number; tic: number }[] = [];
  puas: { x: number; y: number; dir: number; t: number; dio: Luchador[] } | null = null;
  guarda: { t: number; de: Luchador | null; c: number } | null = null;
  tajazo: { t: number; y: number; dir: number } | null = null;
  lanza: { t: number; de: [number, number]; a: [number, number] } | null = null;
  /** La espada, cuando se le ha caído: pelea sola hasta que la recoge. */
  suelta: { x: number; y: number; t: number; an: number; ataca: number; de: [number, number]; a: [number, number]; dio: boolean } | null = null;
  caidas: { p: (typeof PLATAFORMAS)[number]; t: number; dio: Luchador[] }[] = [];
  mil: { t: number; hueco: number; y: number; lineas: { x: number; an: number; t: number }[] } | null = null;
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private aguantado = 0;
  private antes = '';
  private hecho = false;

  /** En el menú: que enseñe la espada. */
  luce = false;
  empieza() { this.filo = this.nivel = this.partida = this.aguantado = 0; this.luce = false; }
  get rapidez() { return this.suelta ? 1.15 : 1; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !this.suelta && mismaAltura && dist < 2.6 && (rival.estado === 'punetazo' || rival.estado === 'patada' || dist < 1.8); }

  aguanta(quita: number, de: Luchador) {
    const g = this.guarda;
    if (g && !g.de && g.t < Tajo.GUARDA) {
      g.de = de;
      g.c = 0;
      this.suena.push('campana', 'bloqueo');
      return 0;
    }
    if (g?.de || quita <= 0) return g?.de ? 0 : quita;
    this.aguantado += quita;
    if (this.aguantado > 24 && !this.suelta && !this.ocupado && !this.l.entrena) this.cae();
    return quita;
  }
  /** Se le escapa de las manos. */
  private cae() {
    const { l } = this;
    this.aguantado = 0;
    this.combo = this.puas = this.guarda = null;
    const x = tope(l.x - l.mira * -2.5);
    this.suelta = { x: l.x, y: l.y + 1.4, t: 0, an: 0, ataca: 0, de: [l.x, l.y + 1.4], a: [x, l.y + 1.6], dio: true };
    this.come(-22);
    l.gritar('¡Vuelve aquí!');
    this.suena.push('clonc', 'grito');
  }
  private come(n: number) {
    if (this.l.entrena) return;
    this.filo = Math.max(0, Math.min(100, this.filo + n));
    // Lo aprendido no se olvida: solo se sube de nivel una vez
    if (this.nivel < 4 && this.filo >= Tajo.NIVELES[this.nivel]) {
      this.l.gritar(Tajo.GRITOS[this.nivel]);
      this.nivel++;
      this.suena.push('rasga', 'campanazo');
      if (this.nivel === 3) for (const e of this.l.enemigos) this.cortaBarra(e);
    }
    if (this.nivel === 4 && this.filo >= 100 && this.partida <= 0) { this.partida = 6; this.filo = 72; this.suena.push('cristal', 'rasga'); this.sacude(this.l.x, this.l.y, 1); }
  }
  private cortaBarra(e: Luchador) {
    if (e.entrena || e.estado === 'ko') return;
    e.vida = Math.max(1, e.vida - 9);
    e.tope = Math.min(e.tope, Math.max(20, Math.round(e.vida)));
    this.suena.push('cristal');
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x, come = 5) {
    const g = this.pegar(e, dano * (1 + this.filo * 0.002), tipo, origen);
    if (!g.bloqueado) this.come(come);
    return g;
  }
  /** Lo que corta un tajo grande además del rival. */
  private cortaCampo(x: number, y: number, alcance: number) {
    if (this.nivel < 1 || this.l.entrena) return;
    const p = PLATAFORMAS.find((q) => q.y > y - 0.3 && q.y < y + 3.3 && Math.abs(q.x - x) < q.ancho / 2 + alcance);
    if (!p) return;
    partirPlataforma(p);
    this.caidas.push({ p, t: 0, dio: [] });
    this.suena.push('cristal', 'aplasta');
    this.sacude(p.x, p.y, 0.6);
  }
  private dejaRaja(x: number, y: number, an: number) {
    if (this.nivel < 2) return;
    if (this.rajas.length > 4) this.rajas.shift();
    this.rajas.push({ x: tope(x), y, an, t: 0, tic: 0.35 });
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.suelta) return false;
    this.l.mira = Math.sign(rival.x - this.l.x) || this.l.mira;
    this.combo = null;
    this.guarda = { t: 0, de: null, c: 0 };
    this.suena.push('clonc');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    if (this.suelta) {
      // Va él a por ella
      const { x, y } = this.suelta;
      l.aparecer(tope(x), Math.max(0, y - 1.4));
      this.recoge();
      return;
    }
    const dir = rival.intocable ? lado : Math.sign(rival.x - l.x) || lado;
    const x = tope(rival.intocable ? l.x + dir * 4 : rival.x + dir * 1.05);
    this.lanza = { t: 0, de: [l.x, l.y], a: [x, rival.intocable ? l.y : rival.y] };
    this.suena.push('sopla', 'gancho');
  }
  private recoge() {
    this.suelta = null;
    this.aguantado = 0;
    this.suena.push('campana', 'clonc');
  }

  ulti(rival: Luchador) {
    this.combo = this.puas = this.guarda = this.lanza = this.suelta = null;
    this.rajas = [];
    const lado = Math.abs(rival.x) > LIMITE - 6 ? -Math.sign(rival.x) : Math.random() < 0.5 ? -1 : 1;
    const hueco = tope(rival.x + lado * (2.8 + Math.random() * 1.6), 1.6);
    const lineas: NonNullable<Tajo['mil']>['lineas'] = [];
    for (let i = -11; i <= 11; i++) {
      const x = rival.x + i * 0.95 + (Math.random() - 0.5) * 0.3;
      const an = (Math.random() - 0.5) * 0.7;
      // Ninguna pasa por el hueco, ni inclinada
      if (Math.abs(x - hueco) > Tajo.HUECO + 0.55 + Math.abs(an) * 1.2) lineas.push({ x, an, t: Tajo.LINEAS + ((i * 7 + 77) % 23) * 0.055 });
    }
    this.mil = { t: 0, hueco, y: apoyo(rival.x, rival.y), lineas };
    this.l.gritar('Mil cortes');
    this.suena.push('apagar', 'campanazo');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    for (const e of l.enemigos) if (e.vida > e.tope) e.vida = e.tope;
    const s = l.estado;
    if (s !== this.antes || (s !== 'libre' && l.t < PASO * 1.5)) { this.antes = s; this.hecho = false; }
    if ((s === 'punetazo' || s === 'patada') && !this.hecho && l.t >= 0.03) { this.hecho = true; this.golpear(s); }
    this.partida = Math.max(0, this.partida - PASO);
    for (const e of l.enemigos) e.frena = this.partida > 0 ? 0.78 : 1;
    this.aguantado = Math.max(0, this.aguantado - 1.6 * PASO);
    this.lunas = this.lunas.filter((q) => (q.t += PASO) < 0.26);
    this.rajas = this.rajas.filter((r) => this.pasoRaja(r));
    this.caidas = this.caidas.filter((c) => this.pasoCaida(c));
    if (this.tajazo && (this.tajazo.t += PASO) > 0.45) this.tajazo = null;
    if (this.combo) this.pasoCombo(this.combo);
    if (this.puas) this.pasoPuas(this.puas);
    if (this.guarda) this.pasoGuarda(this.guarda);
    if (this.lanza) this.pasoLanza(this.lanza);
    if (this.suelta) this.pasoSuelta(this.suelta, rival);
    if (this.mil) this.pasoMil(this.mil);
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    // Sin espada pega con los puños, como cualquiera
    if (this.suelta || this.ocupado) return;
    if (l.haGolpeado) return;
    l.haGolpeado = true;
    if (tipo === 'punetazo') { this.combo = { t: 0, dir: l.mira, dados: 0 }; return; }
    this.puas = { x: l.x, y: apoyo(l.x, l.y), dir: l.mira, t: 0, dio: [] };
    this.suena.push('aplasta', 'rasga');
    this.sacude(l.x, l.y, 0.35);
  }

  private pasoCombo(c: NonNullable<Tajo['combo']>) {
    const { l } = this;
    if (l.estado === 'aturdido' || l.estado === 'poder') { this.combo = null; return; }
    c.t += PASO;
    const n = c.dados;
    if (n < 3 && c.t >= Tajo.TAJOS[n]) {
      c.dados++;
      const alcance = [1.75, 2.05, 2.5][n] + this.filo * 0.007;
      this.lunas.push({ x: l.x, y: l.y + 1.15, dir: c.dir, t: 0, n, r: alcance });
      this.suena.push('sopla');
      l.vx = c.dir * [3, 4, 6][n];
      for (const e of l.enemigos) { const d = (e.x - l.x) * c.dir; if (!e.intocable && d > -0.5 && d < alcance && Math.abs(e.y - l.y) < 1.7) { this.dar(e, [3, 3, 4.6][n], n === 2 ? 'patada' : 'punetazo', l.x, [2.5, 2.5, 4.5][n]); if (n < 2 && e.estado === 'aturdido') { e.vx *= 0.25; e.aturdimiento = Math.max(e.aturdimiento, 0.24); } } }
      if (n === 2) { this.cortaCampo(l.x + c.dir, l.y, 1); this.dejaRaja(l.x + c.dir * alcance * 0.75, l.y + 1.1, -c.dir * 0.5); }
    }
    if (c.t > 0.56) this.combo = null;
  }

  private pasoPuas(p: NonNullable<Tajo['puas']>) {
    p.t += PASO;
    for (let i = 0; i < 5; i++) {
      const sale = 0.1 + i * 0.075;
      if (p.t < sale || p.t > sale + 0.22) continue;
      const x = p.x + p.dir * (0.95 + i * 0.95);
      for (const e of this.l.enemigos) if (!p.dio.includes(e) && !e.intocable && Math.abs(e.x - x) < 0.62 && e.y - p.y < 1.2 && e.y > p.y - 0.5) { p.dio.push(e); this.dar(e, 9.5, 'patada', x - p.dir, 8); if (e.estado === 'aturdido') e.vy = 6.5; }
    }
    if (p.t > 0.85) this.puas = null;
  }

  private pasoGuarda(g: NonNullable<Tajo['guarda']>) {
    const { l } = this;
    g.t += PASO;
    if (l.enSuelo) l.vx = 0;
    if (g.de) {
      // Le han pegado: no se inmuta y contesta
      const antes = g.c;
      g.c += PASO;
      if (l.estado === 'aturdido') l.cambiar('libre');
      l.tapada = Math.max(l.tapada, 0.05);
      if (antes < 0.22 && g.c >= 0.22) {
        const { y } = l;
        l.mira = Math.sign(g.de.x - l.x) || l.mira;
        this.tajazo = { t: 0, y: y + 1.1, dir: l.mira };
        this.suena.push('rasga', 'cristal');
        this.sacude(l.x, y, 0.9);
        for (const e of l.enemigos) if (!e.intocable && Math.abs(e.y - y) < 1.4) { e.bloqueando = false; this.dar(e, 15, 'patada', l.x, 12); }
        this.cortaCampo(l.x, y, 3);
        this.dejaRaja(l.x + l.mira * 2.4, y + 1.1, 1.57);
      }
      if (g.c > 0.55) this.guarda = null;
      return;
    }
    if (g.t < Tajo.GUARDA) return;
    // Nadie ha picado: desenvaina igual, pero corto
    this.guarda = null;
    this.lunas.push({ x: l.x, y: l.y + 1.1, dir: l.mira, t: 0, n: 2, r: 2.6 });
    this.suena.push('rasga');
    for (const e of l.enemigos) if (this.cerca(e, l.x + l.mira * 1.3, l.y + 0.9, 1.5, 1.4)) this.dar(e, 7, 'patada');
  }

  private pasoLanza(z: NonNullable<Tajo['lanza']>) {
    const { l } = this;
    const antes = z.t;
    z.t += PASO;
    l.tapada = Math.max(l.tapada, 0.06);
    if (z.t < 0.26) { l.colocar(...z.de); return; }
    if (antes < 0.26) {
      l.aparecer(...z.a);
      l.mira = Math.sign(z.de[0] - z.a[0]) || l.mira;
      this.suena.push('campana', 'sombra');
      const [a, b] = [Math.min(z.de[0], z.a[0]), Math.max(z.de[0], z.a[0])];
      for (const e of l.enemigos) if (!e.intocable && e.x > a - 0.4 && e.x < b + 0.4 && Math.abs(e.y - z.a[1]) < 1.4) this.dar(e, 7, 'punetazo', z.de[0], 6);
    }
    if (z.t > 0.4) this.lanza = null;
  }

  /** Flota alrededor del rival y se le tira encima; se recoge acercándose. */
  private pasoSuelta(s: NonNullable<Tajo['suelta']>, rival: Luchador) {
    const { l } = this;
    s.t += PASO;
    s.ataca += PASO;
    if (s.t < 0.5) { const k = s.t / 0.5; s.x = s.de[0] + (s.a[0] - s.de[0]) * k; s.y = s.de[1] + (s.a[1] - s.de[1]) * k + Math.sin(k * Math.PI) * 1.4; s.an += 22 * PASO; if (s.t + PASO >= 0.5) s.ataca = 0; return; }
    const CICLO = 1.35;
    if (s.ataca < CICLO - 0.45 || rival.intocable) {
      // Se coloca al otro lado, apuntando
      const lado = Math.sign(s.x - rival.x) || 1;
      s.x += (tope(rival.x + lado * 2.3) - s.x) * 0.07;
      s.y += (rival.y + 1.9 - s.y) * 0.07;
      s.an = Math.atan2(rival.y + 0.9 - s.y, rival.x - s.x) - Math.PI / 2;
      if (rival.intocable) s.ataca = 0;
    } else if (s.ataca < CICLO - 0.22) { s.de = [s.x, s.y]; s.a = [tope(rival.x + Math.sign(rival.x - s.x) * 1.9), Math.max(0.7, rival.y + 0.6)]; s.dio = false; } else if (s.ataca < CICLO) {
      const k = 1 - (CICLO - s.ataca) / 0.22;
      s.x = s.de[0] + (s.a[0] - s.de[0]) * k;
      s.y = s.de[1] + (s.a[1] - s.de[1]) * k;
      if (!s.dio) for (const e of l.enemigos) if (this.cerca(e, s.x, s.y, 0.7, 1.1)) { s.dio = true; this.dar(e, 6, 'punetazo', s.de[0], 4); this.suena.push('rasga'); break; }
    } else s.ataca = 0;
    if (s.t > 1.4 && l.estado !== 'aturdido' && (Math.hypot(l.x - s.x, l.y + 1 - s.y) < 1.35 || s.t > 7.5)) { l.gritar('Ya era hora'); this.recoge(); }
  }

  private pasoRaja(r: Tajo['rajas'][number]) {
    r.t += PASO;
    r.tic -= PASO;
    if (r.tic <= 0) for (const e of this.l.enemigos) if (this.cerca(e, r.x, r.y, 0.45 + Math.abs(Math.sin(r.an)) * 0.45, 1.2)) { r.tic = 0.9; this.pegar(e, 3.6, 'punetazo', r.x); this.suena.push('picotazo'); break; }
    return r.t < 3.2;
  }
  private pasoCaida(c: Tajo['caidas'][number]) {
    c.t += PASO;
    const y = c.p.y - 0.3 - Math.max(0, c.t - 0.15) ** 2 * 14;
    if (c.t > 0.2) for (const e of this.l.enemigos) if (!c.dio.includes(e) && !e.intocable && Math.abs(e.x - c.p.x) < c.p.ancho / 2 && e.y + 1.7 > y && e.y < y && e.y < c.p.y - 0.8) { c.dio.push(e); this.dar(e, 7, 'patada', c.p.x, 3); }
    return y > -2.5;
  }

  private pasoMil(m: NonNullable<Tajo['mil']>) {
    const { l } = this;
    const K = Tajo;
    const antes = m.t;
    m.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    for (const q of m.lineas) if (antes < q.t && m.t >= q.t) this.suena.push('sopla');
    if (antes < K.CLIC && m.t >= K.CLIC) { this.suena.push('llaves', 'campana'); l.gritar('Clic.'); }
    if (antes < K.PARTE && m.t >= K.PARTE) {
      this.suena.push('cristal', 'rasga', 'meteorito');
      this.sacude(m.hueco, m.y, 1.3);
      for (const e of l.enemigos) if (!e.intocable && Math.abs(e.x - m.hueco) > K.HUECO) { e.bloqueando = false; for (let i = 0; i < 4 && e.vida > 0; i++) this.pegar(e, 6, 'punetazo', m.hueco); if (e.vida > 0) { this.pegar(e, 24, 'patada', m.hueco); this.cortaBarra(e); } }
      for (const p of [...PLATAFORMAS]) if (!l.entrena && Math.abs(p.x - m.hueco) < 11) { partirPlataforma(p); this.caidas.push({ p, t: -((p.x * 7) % 3) * 0.05, dio: [...l.enemigos] }); }
    }
    if (m.t > K.PARTE + 0.8) { this.mil = null; l.mira = Math.sign(l.objetivo.x - l.x) || l.mira; }
  }

  limpiar() {
    super.limpiar();
    for (const e of this.l.enemigos) e.frena = 1;
    this.combo = this.puas = this.guarda = this.tajazo = this.lanza = this.suelta = this.mil = null;
    this.lunas = [];
    this.rajas = [];
    this.partida = 0;
  }

  get marcador() { return this.suelta ? '¡sin espada!' : `filo ${Math.round(this.filo)}%`; }
  get ocupado() { return this.lanza !== null || this.mil !== null || this.guarda !== null; }
  get enUlti() { return this.mil !== null; }
  aviso(mio: boolean) {
    const m = this.mil;
    if (m) return m.t > Tajo.CLIC ? 'Clic…' : mio ? 'Cien líneas y un solo hueco' : '¡Busca el hueco donde no hay líneas!';
    if (this.guarda && !this.guarda.de) return mio ? 'Que te pegue… que te pegue…' : '¡No le pegues ahora!';
    if (this.suelta) return mio ? 'Acércate a tu espada para recogerla' : '¡Va sin espada! Pero ella no para';
    return '';
  }
}

/** Bufón: cada pocos golpes, un juego maldito. El que pierde lo paga. */
export class Bufon extends Truco {
  readonly ayuda: [string, string] = ['carta sorpresa', 'salir de una caja detrás'];
  static readonly NOMBRES = ['Escondite inglés', 'La patata caliente', 'Las sillas'];
  /** Escondite: lo que cuenta de espaldas, lo que mira y cuántas veces. */
  static readonly CUENTA = 1.7;
  static readonly MIRA = 1.15;
  static readonly VECES = 3;
  static readonly MECHA = 6;
  static readonly MUSICA = 4.2;
  /** Ulti: cuándo se cierra el telón, cuándo salen los cuchillos, el cañón, la boca y el final. */
  static readonly TELON = 1.75;
  static readonly CUCHILLOS = [2.5, 2.8, 3.1, 3.4, 3.7];
  static readonly CANON = 4.1;
  static readonly PUM = 4.8;
  static readonly BOCA = 5.7;
  static readonly NAM = 6.15;
  static readonly FIN = 7;
  static readonly FOCO = 1.25;
  risa = 40;
  toca = 0;
  brazo: { t: number; dir: number; largo: number; y: number; dio: Luchador[] } | null = null;
  rueda: { t: number; dir: number; dados: number } | null = null;
  carta: { tipo: number; t: number; dir: number; x: number; y: number; hecho: number } | null = null;
  tartas: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  cajas: { t: number; de: [number, number]; a: [number, number]; pego: boolean } | null = null;
  escondite: { t: number; pillados: Luchador[]; vuelta: number } | null = null;
  patata: { t: number; de: Luchador; mecha: number; trampa: boolean; espera: number } | null = null;
  sillas: { t: number; x: number; y: number; antes: number; trampa: number; quien: Luchador | null } | null = null;
  caidas: { e: Luchador; t: number; x: number; y: number; dano: number }[] = [];
  pum: { x: number; y: number; t: number } | null = null;
  funcion: { t: number; x: number; e: Luchador; pillado: boolean; clavados: number } | null = null;
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private antes = '';
  private hecho = false;
  private baraja = 0;

  empieza() { this.risa = 40; this.caidas = []; }
  get sinCampo() { return this.funcion !== null && this.funcion.pillado; }
  get jugando() { return this.escondite !== null || this.patata !== null || this.sillas !== null; }
  /** Escondite: ahora mismo está mirando. */
  get mirando() { const q = this.escondite; return q !== null && q.t % (Bufon.CUENTA + Bufon.MIRA) > Bufon.CUENTA; }
  quiere(rival: Luchador, dist: number, mismaAltura: boolean) { return !this.ocupado && !rival.intocable && mismaAltura && dist < 5; }

  aguanta(quita: number, de: Luchador) {
    const p = this.patata;
    if (p && p.de === de && de !== this.l && p.espera <= 0) this.pasa(this.l);
    return quita;
  }
  private pasa(a: Luchador) {
    const p = this.patata!;
    p.de = a;
    p.espera = 0.45;
    a.gritar('¡La tengo yo!');
    this.suena.push('repele');
  }
  private dar(e: Luchador, dano: number, tipo: TipoAtaque, origen = this.l.x, sube = 9) {
    const g = this.pegar(e, dano, tipo, origen);
    if (g.bloqueado) return g;
    const p = this.patata;
    if (p && p.de === this.l && p.espera <= 0) this.pasa(e);
    if (this.l.entrena !== 'muneco' && !this.jugando) this.risa = Math.min(100, this.risa + sube);
    return g;
  }
  /** Él también puede perder, pero de esto no se muere. */
  private paga(n: number) {
    const { l } = this;
    if (!l.entrena) l.vida = Math.max(1, l.vida - n);
    l.gritar('¡Eso no vale!');
    this.suena.push('susto');
  }

  private empiezaJuego(rival: Luchador) {
    this.risa = 0;
    const { l } = this;
    const i = this.toca++ % 3;
    if (i === 0) this.escondite = { t: 0, pillados: [], vuelta: 0 };
    else if (i === 1) this.patata = { t: 0, de: rival, mecha: Bufon.MECHA, trampa: false, espera: 0.8 };
    else this.sillas = { t: 0, x: tope((l.x + rival.x) / 2, 1.5), y: 0, antes: 0, trampa: Math.random() < 0.55 ? 1.6 : 9, quien: null };
    l.gritar(`¡${Bufon.NOMBRES[i]}!`);
    this.suena.push('campana', 'aplausos');
  }

  poder(rival: Luchador) {
    if (this.ocupado) return false;
    const { l } = this;
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    // De cerca no sale la tarta y de lejos no sale el mazo
    const d = Math.abs(rival.x - l.x);
    let tipo = this.baraja++ % 3;
    if (tipo === 0 && d > 3.4) tipo = 2;
    this.carta = { tipo, t: 0, dir: l.mira, x: l.x, y: l.y, hecho: 0 };
    l.gritar(['¡Mazo!', '¡Globo!', '¡Tarta!'][tipo]);
    this.suena.push('ficha');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const dir = rival.intocable ? lado : Math.sign(rival.x - l.x) || lado;
    this.cajas = { t: 0, de: [l.x, l.y], a: rival.intocable ? [tope(l.x + dir * 4), l.y] : [tope(rival.x + dir * 1.2), rival.y], pego: false };
    this.suena.push('toctoc');
  }

  ulti(rival: Luchador) {
    this.escondite = this.patata = this.sillas = this.carta = this.brazo = this.rueda = this.cajas = null;
    this.funcion = { t: 0, x: rival.x, e: rival, pillado: false, clavados: 0 };
    this.l.gritar('¡Que empiece la función!');
    this.suena.push('aplausos', 'campanazo');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    const s = l.estado;
    if (s !== this.antes || (s !== 'libre' && l.t < PASO * 1.5)) { this.antes = s; this.hecho = false; }
    if ((s === 'punetazo' || s === 'patada') && !this.hecho && l.t >= 0.03) { this.hecho = true; this.golpear(s); }
    if (this.pum && (this.pum.t += PASO) > 0.6) this.pum = null;
    if (this.brazo) this.pasoBrazo(this.brazo);
    if (this.rueda) this.pasoRueda(this.rueda);
    if (this.carta) this.pasoCarta(this.carta, rival);
    if (this.cajas) this.pasoCajas(this.cajas);
    this.tartas = this.tartas.filter((q) => this.pasoTarta(q));
    this.caidas = this.caidas.filter((c) => this.pasoCaida(c));
    if (this.funcion) { this.pasoFuncion(this.funcion); return; }
    if (this.escondite) this.pasoEscondite(this.escondite);
    if (this.patata) this.pasoPatata(this.patata);
    if (this.sillas) this.pasoSillas(this.sillas);
    if (this.risa >= 100 && !this.jugando && !rival.intocable && !this.ocupado) this.empiezaJuego(rival);
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    if (l.haGolpeado || this.ocupado) return;
    l.haGolpeado = true;
    if (tipo === 'punetazo') { this.brazo = { t: 0, dir: l.mira, largo: 0, y: l.y + 1.25, dio: [] }; this.suena.push('repele'); return; }
    this.rueda = { t: 0, dir: l.mira, dados: 0 };
    this.suena.push('voltea', 'sopla');
  }

  private pasoBrazo(b: NonNullable<Bufon['brazo']>) {
    const { l } = this;
    b.t += PASO;
    b.y = l.y + 1.25;
    b.largo = 3.1 * Math.sin(Math.min(1, b.t / 0.36) * Math.PI);
    if (b.t < 0.2) for (const e of l.enemigos) if (!b.dio.includes(e) && !e.intocable) {
      const d = (e.x - l.x) * b.dir;
      if (d > -0.4 && d < b.largo + 0.75 && Math.abs(e.y + 0.9 - b.y) < 1.25) { b.dio.push(e); this.dar(e, 7.8, 'punetazo', l.x, 19); }
    }
    if (b.t > 0.36) this.brazo = null;
  }

  private pasoRueda(r: NonNullable<Bufon['rueda']>) {
    const { l } = this;
    if (l.estado === 'aturdido' || l.estado === 'poder') { this.rueda = null; return; }
    r.t += PASO;
    l.vx = r.dir * 8;
    const toca = [0.08, 0.22, 0.36][r.dados];
    if (toca !== undefined && r.t >= toca) {
      for (const e of l.enemigos) if (this.cerca(e, l.x + r.dir * 0.4, l.y + 0.9, 1.15, 1.3)) { this.dar(e, r.dados === 2 ? 5.4 : 3.4, r.dados === 2 ? 'patada' : 'punetazo', l.x, 9); if (r.dados < 2) e.vx = r.dir * 7; }
      r.dados++;
      this.suena.push('sopla');
    }
    if (r.t > 0.46) { this.rueda = null; l.vx *= 0.3; }
  }

  private pasoCarta(c: NonNullable<Bufon['carta']>, rival: Luchador) {
    const { l } = this;
    const antes = c.t;
    c.t += PASO;
    if (c.tipo === 0) {
      if (l.estado === 'aturdido') { this.carta = null; return; }
      if (l.enSuelo) l.vx = 0;
      if (antes < 0.55 && c.t >= 0.55) {
        const x = l.x + c.dir * 1.7;
        this.suena.push('aplasta', 'campanazo');
        this.sacude(x, l.y, 0.9);
        for (const e of l.enemigos) if (this.cerca(e, x, l.y + 0.7, 1.35, 1.4)) { this.dar(e, 17, 'patada', l.x, 14); if (e.estado === 'aturdido') e.arrugado = Math.max(e.arrugado, 1); }
      }
      if (c.t > 0.95) this.carta = null;
    } else if (c.tipo === 1) {
      // Sube agarrado y va soltando tartas
      if (l.estado === 'aturdido' && c.t > 0.3) { this.suena.push('estalla'); this.carta = null; return; }
      l.vy = Math.max(-1, Math.min(5, (c.y + 3.1 + Math.sin(c.t * 4) * 0.2 - l.y) * 5));
      l.vx = Math.max(-4, Math.min(4, (rival.x - l.x) * 2.5));
      if (c.hecho < 4 && c.t > 0.7 + c.hecho * 0.45) { c.hecho++; this.tartas.push({ x: l.x, y: l.y + 0.2, vx: l.vx * 0.3, vy: -1, t: 0 }); this.suena.push('sopla'); }
      if (c.t > 2.6) { this.suena.push('estalla'); this.carta = null; }
    } else {
      if (antes < 0.22 && c.t >= 0.22) { this.tartas.push({ x: l.x + c.dir * 0.7, y: l.y + 1.4, vx: c.dir * 11, vy: 2.2, t: 0 }); this.suena.push('sopla'); }
      if (c.t > 0.45) this.carta = null;
    }
  }

  private pasoTarta(q: Bufon['tartas'][number]) {
    q.t += PASO;
    q.vy -= 9 * PASO;
    q.x += q.vx * PASO;
    q.y += q.vy * PASO;
    for (const e of this.l.enemigos) if (this.cerca(e, q.x, q.y, 0.65, 1.15)) {
      if (!this.dar(e, 6, 'punetazo', q.x - Math.sign(q.vx), 8).bloqueado) e.ciego = Math.max(e.ciego, 1.6);
      this.suena.push('tomate');
      return false;
    }
    return q.y > 0 && q.t < 2 && Math.abs(q.x) < LIMITE + 1;
  }

  private pasoCajas(c: NonNullable<Bufon['cajas']>) {
    const { l } = this;
    const antes = c.t;
    c.t += PASO;
    if (c.t < 0.42) { l.tapada = Math.max(l.tapada, 0.05); l.colocar(...c.de); l.vx = l.vy = 0; return; }
    if (antes < 0.42) {
      l.aparecer(...c.a);
      l.mira = Math.sign(c.de[0] - c.a[0]) || l.mira;
      if (l.objetivo && !l.objetivo.intocable) l.mira = Math.sign(l.objetivo.x - l.x) || l.mira;
      l.vy = 5;
      this.suena.push('repele', 'jefe');
      for (const e of l.enemigos) if (this.cerca(e, l.x, c.a[1] + 0.9, 1.6, 1.2)) this.dar(e, 6.5, 'punetazo', l.x, 9);
    }
    if (c.t > 0.75) this.cajas = null;
  }

  private pasoEscondite(q: NonNullable<Bufon['escondite']>) {
    const { l } = this;
    const ciclo = Bufon.CUENTA + Bufon.MIRA;
    const antes = q.t % ciclo;
    q.t += PASO;
    const u = q.t % ciclo;
    for (let i = 0; i < 4; i++) if (antes < i * 0.4 && u >= i * 0.4) this.suena.push('toctoc');
    if (antes < Bufon.CUENTA && u >= Bufon.CUENTA) { q.pillados = []; this.suena.push('susto'); }
    // Hay un ratito para frenar
    if (u > Bufon.CUENTA + 0.28) for (const e of [...l.enemigos, l]) {
      if (q.pillados.includes(e) || e.estado === 'ko' || (e !== l && e.intocable) || e.estado === 'aturdido') continue;
      const mueve = Math.abs(e.vx) > 0.7 || (!e.enSuelo && e.vy > 0.5) || ((e.estado === 'punetazo' || e.estado === 'patada') && e.t < 0.25);
      if (!mueve) continue;
      q.pillados.push(e);
      if (e === l) { if (Math.random() < 0.5) this.paga(7); else l.gritar('No me he movido'); } else { this.pegar(e, 16, 'patada', e.x - e.mira); e.gritar('¡Me ha visto!'); }
      this.suena.push('rayo');
      this.sacude(e.x, e.y, 0.5);
    }
    if (q.t >= ciclo * Bufon.VECES) this.escondite = null;
  }

  private pasoPatata(p: NonNullable<Bufon['patata']>) {
    const { l } = this;
    const antes = p.t;
    p.t += PASO;
    p.espera -= PASO;
    if (Math.floor(antes * 2) !== Math.floor(p.t * 2)) this.suena.push('tictac');
    if (p.de.estado === 'ko') { this.patata = null; return; }
    // Si le va a tocar a él, a veces alarga la mecha
    if (p.t > p.mecha - 0.25 && p.de === l && !p.trampa) { p.trampa = true; if (Math.random() < 0.6) { p.mecha += 1.8; l.gritar('Un poquito más de mecha…'); } }
    if (p.t < p.mecha || (p.de !== l && p.de.intocable && p.t < p.mecha + 2)) return;
    this.patata = null;
    this.pum = { x: p.de.x, y: p.de.y + 1, t: 0 };
    this.suena.push('meteorito');
    this.sacude(p.de.x, p.de.y, 1);
    if (p.de === l) this.paga(14); else { p.de.bloqueando = false; this.pegar(p.de, 25, 'patada', p.de.x + p.de.mira); }
  }

  private pasoSillas(s: NonNullable<Bufon['sillas']>) {
    const { l } = this;
    const antes = s.t;
    s.t += PASO;
    if (s.t < Bufon.MUSICA && Math.floor(antes * 4) !== Math.floor(s.t * 4)) this.suena.push('nota');
    if (antes < s.trampa && s.t >= s.trampa) {
      // Se la lleva para su lado
      s.x = tope(s.x + (Math.sign(l.x - s.x) || 1) * 3.2, 1.5);
      l.gritar('Uy, se ha movido');
      this.suena.push('resbala');
    }
    if (antes < Bufon.MUSICA && s.t >= Bufon.MUSICA) {
      const todos = [...l.enemigos, l].filter((e) => e.estado !== 'ko' && (e === l || !e.intocable));
      s.quien = todos.filter((e) => Math.abs(e.x - s.x) < 1.1 && e.y < 1.3).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] ?? null;
      this.suena.push('campanazo');
      for (const e of todos) if (e !== s.quien) { this.caidas.push({ e, t: 0, x: e.x, y: apoyo(e.x, e.y), dano: e === l ? 8 : 22 }); if (e === l) this.brazo = this.rueda = this.carta = null; }
      s.quien?.gritar('¡Sentado!');
      this.suena.push('portazo');
    }
    if (s.t > Bufon.MUSICA + 1.1) this.sillas = null;
  }

  /** Se abre el suelo, cae y vuelve a salir por arriba. */
  private pasoCaida(c: Bufon['caidas'][number]) {
    const { e } = c;
    c.t += PASO;
    if (e.estado === 'ko') return false;
    if (c.t < 0.6) {
      e.tapada = Math.max(e.tapada, 0.05);
      e.colocar(c.x, c.y - Math.max(0, c.t - 0.12) ** 2 * 13, true);
      e.vx = e.vy = 0;
      return true;
    }
    e.tapada = 0;
    e.colocar(c.x, c.y + 3.4);
    e.vy = 0;
    if (e === this.l) this.paga(c.dano); else { e.bloqueando = false; this.pegar(e, c.dano, 'patada', c.x - e.mira); if (e.estado === 'aturdido') { e.vx = 0; e.vy = -4; } }
    return false;
  }

  private pasoFuncion(f: NonNullable<Bufon['funcion']>) {
    const { l } = this;
    const { e } = f;
    const K = Bufon;
    const antes = f.t;
    f.t += PASO;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    const pasa = (q: number) => antes < q && f.t >= q;
    if (e.estado === 'ko') { this.funcion = null; return; }
    if (!f.pillado) {
      // El foco persigue al rival, pero algo más lento que él
      f.x += Math.max(-2.7 * PASO, Math.min(2.7 * PASO, e.x - f.x));
      if (f.t < K.TELON) return;
      if (e.intocable || Math.abs(e.x - f.x) > K.FOCO || e.y > 2.6) {
        // Función suspendida: le tiran tomates
        this.funcion = null;
        l.tapada = 0;
        l.gritar('¡Vuelve aquí, estrella!');
        this.suena.push('tomate', 'aplausos');
        return;
      }
      f.pillado = true;
      f.x = tope(e.x, 6);
      this.suena.push('aplausos', 'portazo');
    }
    const { x } = f;
    const quieto = (a: number, b: number) => { if (e.estado !== 'aturdido') e.cambiar('aturdido'); e.aturdimiento = Math.max(e.aturdimiento, 0.2); e.bloqueando = false; e.colocar(a, b); e.vx = e.vy = 0; };
    l.colocar(x + (f.t < K.CANON ? -4.2 : 4.6), 0.02);
    l.vy = 0;
    l.mira = f.t < K.CANON ? 1 : -1;
    const golpe = (n: number, tipo: TipoAtaque) => { this.pegar(e, n, tipo, e.x - 1); };
    if (f.t < K.CANON) {
      quieto(x, 1.1);
      for (const q of K.CUCHILLOS) if (pasa(q)) { f.clavados++; this.suena.push('picotazo', 'aplausos'); golpe(3.5, 'punetazo'); }
    } else if (f.t < K.PUM) quieto(x - 3.4, 0.9);
    else if (f.t < K.BOCA) {
      if (pasa(K.PUM)) { this.suena.push('meteorito'); this.sacude(x - 3, 1, 1); golpe(9, 'punetazo'); }
      const u = (f.t - K.PUM) / (K.BOCA - K.PUM);
      quieto(x - 2.6 + u * 4.4, 1.6 + Math.sin(u * Math.PI) * 2.6 + (1 - u) * 0.3);
    } else if (f.t < K.FIN - 0.3) {
      const u = Math.min(1, (f.t - K.BOCA) / (K.NAM - K.BOCA));
      quieto(x + 1.8, 1.6 - u * 1.1);
      if (pasa(K.NAM)) { this.suena.push('traga'); this.sacude(x + 1.8, 0, 1.2); golpe(20, 'patada'); }
    }
    if (e.vida <= 0) { this.funcion = null; e.colocar(x, 0.02); return; }
    if (f.t >= K.FIN) { this.funcion = null; e.colocar(x + 1.4, 0.6); e.vx = -3; e.vy = 5; l.colocar(x - 2.4, 0.02); l.mira = 1; l.tapada = 0.1; this.suena.push('eructo', 'aplausos'); }
  }

  limpiar() {
    super.limpiar();
    // Que nadie se quede a medio caer
    for (const c of this.caidas) if (c.e.y < c.y) c.e.colocar(c.x, c.y + 0.02);
    this.caidas = [];
    this.tartas = [];
    this.brazo = this.rueda = this.carta = this.cajas = this.escondite = this.patata = this.sillas = this.pum = this.funcion = null;
  }

  get marcador() { return this.jugando ? '¡jugando!' : `risa ${Math.round(this.risa)}%`; }
  get ocupado() { return this.carta !== null || this.cajas !== null || this.funcion !== null || this.caidas.some((c) => c.e === this.l); }
  get enUlti() { return this.funcion !== null; }
  aviso(mio: boolean) {
    const f = this.funcion;
    if (f) return f.pillado ? '' : mio ? 'Que no se escape del foco…' : '¡Sal del foco antes de que se cierre el telón!';
    if (this.escondite) return this.mirando ? '¡QUIETO! Si te mueves, te ve' : 'Un, dos, tres… al escondite inglés';
    const p = this.patata;
    if (p) return (p.de === this.l) === mio ? '¡Tienes la bomba! Pega al otro para pasársela' : 'La bomba la tiene el otro: ¡que no te dé!';
    if (this.sillas) return this.sillas.t < Bufon.MUSICA ? '¡Ponte en la silla antes de que pare la música!' : '';
    return '';
  }
}

/** Ciro, el dueño del juego: los demás trabajan para él, para el tiempo y no acepta perder. */
export class Ciro extends Truco {
  readonly ayuda: [string, string] = ['PAUSA: solo se mueve Ciro', 'aparecer detrás con una explosión'];
  static readonly PAUSA = 2.6;
  static readonly OVER = 1.9;
  /** Ulti: cuándo empieza la estampida, cuándo acaba, cuándo lo coge la mano, cuándo lo lanza, cuándo cae y el final. */
  static readonly SALEN = 0.9;
  static readonly PASAN = 3.5;
  static readonly COGE = 4.1;
  static readonly LANZA = 5;
  static readonly CAE = 5.9;
  static readonly FIN = 6.5;
  /** Los que llama a pelear: `n` va contando y el dibujado sabe quién es. */
  ayudantes: { n: number; e: Luchador; t: number; lado: number; dio: boolean }[] = [];
  llamados = Math.floor(Math.random() * 36);
  mandoble: { t: number; dir: number; dio: boolean } | null = null;
  pisoton: { t: number; x: number; y: number; dio: boolean } | null = null;
  pausa: { t: number; sitios: { e: Luchador; x: number; y: number }[] } | null = null;
  destellos: { x: number; y: number; t: number }[] = [];
  over: { t: number } | null = null;
  usado = false;
  todos: { t: number; dir: number; x: number; golpes: number; sitios: { e: Luchador; x: number; y: number }[] } | null = null;
  /** Segundos que lleva celebrando; lo apunta el dibujado. */
  gana = 0;
  private antes = '';
  private hecho = false;

  empieza() { this.usado = false; this.over = null; this.ayudantes = []; }
  quiere(rival: Luchador, dist: number) { return !this.ocupado && !this.pausa && !rival.intocable && dist < 5; }
  revive() {
    if (this.usado) return false;
    this.usado = true;
    const { l } = this;
    l.vida = 1;
    l.soltarTodo();
    this.mandoble = this.pisoton = this.pausa = null;
    this.over = { t: 0 };
    l.tapada = 0.1;
    this.suena.push('ko', 'apagar');
    return true;
  }
  aguanta(quita: number) { return this.over ? 0 : quita; }
  private quieto(e: Luchador, x: number, y: number) {
    if (e.estado !== 'aturdido') e.cambiar('aturdido');
    e.aturdimiento = Math.max(e.aturdimiento, 0.15);
    e.bloqueando = false;
    e.colocar(x, y);
    e.vx = e.vy = 0;
  }
  private llama(e: Luchador) {
    if (this.ayudantes.length > 5 || this.l.entrena === 'muneco') return;
    this.ayudantes.push({ n: this.llamados++, e, t: 0, lado: Math.random() < 0.5 ? -1 : 1, dio: false });
    this.suena.push('sopla');
  }

  poder(rival: Luchador) {
    if (this.ocupado || this.pausa || rival.intocable) return false;
    this.pausa = { t: 0, sitios: this.l.enemigos.filter((e) => !e.intocable).map((e) => ({ e, x: e.x, y: e.y })) };
    this.l.gritar('PAUSA');
    this.suena.push('pausa');
    return true;
  }

  salto(rival: Luchador, lado: number) {
    if (this.ocupado) return;
    const { l } = this;
    const estalla = () => {
      this.destellos.push({ x: l.x, y: l.y + 0.9, t: 0 });
      for (const e of l.enemigos) if (this.cerca(e, l.x, l.y + 0.9, 1.9, 1.5)) this.pegar(e, 7, 'patada');
    };
    estalla();
    const detras = Math.sign(rival.x - l.x) || lado;
    if (rival.intocable) l.aparecer(tope(l.x + lado * 4), l.y); else l.aparecer(tope(rival.x + detras * 1.3), rival.y);
    l.mira = Math.sign(rival.x - l.x) || l.mira;
    estalla();
    this.suena.push('sombra', 'estalla');
    this.sacude(l.x, l.y, 0.5);
  }

  ulti(rival: Luchador) {
    this.pausa = this.mandoble = this.pisoton = null;
    this.ayudantes = [];
    const dir = Math.sign(rival.x - this.l.x) || 1;
    this.todos = { t: 0, dir, x: tope(rival.x, 4), golpes: 0, sitios: this.l.enemigos.filter((e) => e.estado !== 'ko').map((e, i) => ({ e, x: tope(rival.x, 4) + i * 0.9 * dir, y: apoyo(tope(rival.x, 4) + i * 0.9 * dir, 0.1) + 0.02 })) };
    this.l.gritar('¡TODOS CONMIGO!');
    this.suena.push('campanazo', 'victoria');
  }

  protected mover(rival: Luchador) {
    const { l } = this;
    // A Ciro no se le roba ni se le copia
    l.robado = [];
    for (const e of l.enemigos) if (e.truco instanceof Azogue && e.truco.cambio) { e.truco.cambio = null; l.gritar('A mí nadie me copia'); }
    const s = l.estado;
    if (s !== this.antes || (s !== 'libre' && l.t < PASO * 1.5)) { this.antes = s; this.hecho = false; }
    if ((s === 'punetazo' || s === 'patada') && !this.hecho && l.t >= 0.03) { this.hecho = true; this.golpear(s); }
    this.destellos = this.destellos.filter((d) => (d.t += PASO) < 0.5);
    this.ayudantes = this.ayudantes.filter((a) => this.pasoAyudante(a));
    if (this.over) this.pasoOver(this.over);
    if (this.mandoble) this.pasoMandoble(this.mandoble);
    if (this.pisoton) this.pasoPisoton(this.pisoton);
    if (this.pausa) {
      const p = this.pausa;
      p.t += PASO;
      for (const q of p.sitios) if (q.e.estado !== 'ko' && !q.e.intocable) this.quieto(q.e, q.x, q.y);
      if (p.t > Ciro.PAUSA) { this.pausa = null; this.suena.push('continuar'); }
    }
    if (this.todos) this.pasoTodos(this.todos, rival);
  }

  private golpear(tipo: 'punetazo' | 'patada') {
    const { l } = this;
    if (l.haGolpeado || this.ocupado) return;
    l.haGolpeado = true;
    if (tipo === 'punetazo') { this.mandoble = { t: 0, dir: l.mira, dio: false }; this.suena.push('sopla'); return; }
    this.pisoton = { t: 0, x: l.x, y: apoyo(l.x, l.y), dio: false };
  }
  private pasoMandoble(m: NonNullable<Ciro['mandoble']>) {
    const { l } = this;
    m.t += PASO;
    if (!m.dio && m.t >= 0.09) {
      m.dio = true;
      for (const e of l.enemigos) {
        const d = (e.x - l.x) * m.dir;
        if (e.intocable || d < -0.5 || d > 2.4 || Math.abs(e.y - l.y) > 1.6) continue;
        this.pegar(e, 8.5, 'punetazo');
        this.llama(e);
        this.suena.push('campana');
      }
    }
    if (m.t > 0.4) this.mandoble = null;
  }
  private pasoPisoton(p: NonNullable<Ciro['pisoton']>) {
    p.t += PASO;
    if (!p.dio && p.t >= 0.16) {
      p.dio = true;
      this.sacude(p.x, p.y, 1.6);
      this.suena.push('aplasta', 'meteorito');
      for (const e of this.l.enemigos) {
        const cerca = Math.abs(e.x - p.x) < 2;
        if (e.intocable || (!cerca && !e.enSuelo) || Math.abs(e.x - p.x) > 11) continue;
        this.pegar(e, cerca ? 11 : 7, 'patada', p.x);
        if (e.estado === 'aturdido') { e.vy = 9; if (cerca) this.llama(e); }
      }
    }
    if (p.t > 0.7) this.pisoton = null;
  }
  private pasoAyudante(a: Ciro['ayudantes'][number]) {
    a.t += PASO;
    if (!a.dio && a.t >= 0.42) {
      a.dio = true;
      if (!a.e.intocable) { this.pegar(a.e, 5, 'punetazo', a.e.x + a.lado); this.suena.push('punetazo'); }
    }
    return a.t < 0.85;
  }
  private pasoOver(o: NonNullable<Ciro['over']>) {
    const { l } = this;
    const antes = o.t;
    o.t += PASO;
    l.tapada = Math.max(l.tapada, 0.1);
    l.vx = 0;
    if (antes < 1.1 && o.t >= 1.1) {
      l.vida = 100;
      l.energia = 100;
      this.destellos.push({ x: l.x, y: l.y + 1, t: 0 });
      l.gritar('Yo digo cuándo se acaba');
      this.suena.push('cristal', 'meteorito', 'victoria');
      this.sacude(l.x, l.y, 1.5);
      for (const e of l.enemigos) if (!e.intocable) this.pegar(e, 14, 'patada');
    }
    if (o.t > Ciro.OVER) { this.over = null; l.tapada = 0; }
  }
  private pasoTodos(f: NonNullable<Ciro['todos']>, _rival: Luchador) {
    const { l } = this;
    const K = Ciro;
    const antes = f.t;
    f.t += PASO;
    const pasa = (q: number) => antes < q && f.t >= q;
    l.tapada = Math.max(l.tapada, 0.12);
    l.vx = 0;
    l.mira = f.dir;
    const vivos = f.sitios.filter((q) => q.e.estado !== 'ko');
    if (!vivos.length && f.t < K.FIN - 0.4) { this.todos = null; return; }
    if (f.t < K.COGE) for (const q of vivos) this.quieto(q.e, q.x, q.y);
    else if (f.t < K.LANZA) { const u = (f.t - K.COGE) / (K.LANZA - K.COGE); for (const q of vivos) this.quieto(q.e, q.x + Math.sin(f.t * 30) * 0.05, q.y + u * u * 2.6); } else if (f.t < K.CAE) { const u = (f.t - K.LANZA) / (K.CAE - K.LANZA); for (const q of vivos) this.quieto(q.e, q.x, q.y + 2.6 + (u < 0.5 ? u * 24 : (1 - u) * 24)); }
    if (f.t > K.SALEN + 0.35 && f.t < K.PASAN && Math.floor(antes * 5) !== Math.floor(f.t * 5)) { f.golpes++; this.suena.push('estalla'); this.sacude(f.x, 0, 0.5); for (const q of vivos) this.pegar(q.e, 2.6, 'punetazo', q.x - f.dir); }
    if (pasa(K.SALEN)) this.suena.push('alud', 'grito');
    if (pasa(K.COGE)) this.suena.push('aplasta', 'gancho');
    if (pasa(K.LANZA)) this.suena.push('sopla', 'volado');
    if (pasa(K.CAE)) {
      this.suena.push('meteorito', 'aplausos');
      this.sacude(f.x, 0, 1.8);
      for (const q of vivos) { q.e.colocar(q.x, q.y); this.destellos.push({ x: q.x, y: q.y + 0.6, t: 0 }); this.pegar(q.e, 30, 'patada', q.x - f.dir); }
    }
    if (f.t >= K.FIN) this.todos = null;
  }

  limpiar() {
    super.limpiar();
    this.mandoble = this.pisoton = this.pausa = this.over = this.todos = null;
    this.ayudantes = [];
    this.destellos = [];
  }

  get marcador() { return this.usado ? '' : 'continuar: 1'; }
  get ocupado() { return this.todos !== null || this.over !== null; }
  get enUlti() { return this.todos !== null; }
  aviso(mio: boolean) { return mio && this.pausa ? '¡Pégale ahora, que no se mueve!' : ''; }
}

export const TRUCOS = { carrete: Carrete, tramoya: Tramoya, polo: Polo, zarza: Zarza, jaque: Jaque, tiriton: Tiriton, remiendo: Remiendo, vidriera: Vidriera, pliegue: Pliegue, cirio: Cirio, azogue: Azogue, calambre: Calambre, antifaz: Antifaz, eclipse: Eclipse, pesadilla: Pesadilla, error: Fallo, bestia: Bestia, jefe: JefeFinal, dragon: Dragonazo, golem: Golem, arana: DonaArana, mimico: Mimico, enterrador: Enterrador, tresmuertes: Tresmuertes, cuervo: ReyCuervo, viboras: MilViboras, kraken: Kraken, caido: Caido, sinsol: SinSol, tajo: Tajo, bufon: Bufon, ciro: Ciro };
export type IdTruco = keyof typeof TRUCOS;
