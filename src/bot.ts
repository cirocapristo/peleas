import { Mezcla } from './mezcla';
import type { Plataforma } from './mapas';
import { Antifaz, Azogue, Bestia, Calambre, DonaArana, Dragonazo, Eclipse, Enterrador, Fallo, Golem, Ciro, Bufon, Tajo, SinSol, Caido, Kraken, MilViboras, ReyCuervo, Tresmuertes, JefeFinal, Mimico, Pesadilla, Carrete, Cirio, Jaque, Pliegue, Polo, Remiendo, Tiriton, Vidriera, Zarza } from './trucos';
import { type Enjambre, type Lata, type Paquete, type Sabana, ESPERA_PAQUETE, PREPARA_ENTREGA, AVISO_CAMA, LIMITE, PLATAFORMAS, plataformaEn, type Rayo, ALCANCE_GANCHO, ATAQUES, COSTE_PODER, TOQUES, PASO, ordenVacia, type Luchador, type Orden, CAIDA } from './combate';

export type Dificultad = 'facil' | 'normal' | 'dificil' | number;

/** El bot no hace trampas: usa las mismas órdenes que el teclado y tarda en reaccionar. */
const NIVELES = {
  facil: { reaccion: 0.34, bloqueo: 0.25, agresividad: 0.35, pausa: 0.55 },
  normal: { reaccion: 0.17, bloqueo: 0.55, agresividad: 0.6, pausa: 0.28 },
  dificil: { reaccion: 0.08, bloqueo: 0.8, agresividad: 0.85, pausa: 0.12 },
};

/** Del nivel 1 (torpe) al 10 (reacciona casi al instante). */
const porNivel = (nivel: number) => {
  const f = Math.min(1, Math.max(0, (nivel - 1) / 9)) * 0.82;
  return { reaccion: 0.38 - 0.33 * f, bloqueo: 0.18 + 0.7 * f, agresividad: 0.3 + 0.62 * f, pausa: 0.62 - 0.52 * f };
};

export class Bot {
  private pensar = 0;
  private descanso = 0.4;
  private bloquear = 0;
  private mover = 0;
  private vioAtaque = false;
  private vioBurbuja = false;
  private vioEspectro = false;
  private toqueVisto = 0;
  private vioAspira = false;
  private vioPinza = false;
  private aroVisto = '';
  private pasadaVista = -1;
  private lataVista: Lata | null = null;
  /** Puerta que ha decidido probar en la Habitación 13. */
  private miPuerta: number | null = null;
  /** Cuándo saca la mano en el duelo; -1 si ya la ha sacado. */
  private cuando: number | null = null;
  private enjambreVisto: Enjambre | null = null;
  private cauto = false;
  private paqueteVisto: Paquete | null = null;
  private inquieto = false;
  private choqueVisto = -1;
  private sabanaVista: Sabana | null = null;
  private zarpazoVisto = -1;
  private rayoVisto: Rayo | null = null;
  private huir = 0;
  private haciaDonde = 1;

  /** Lo último que pisó cada uno: null es el suelo. */
  private miBase: Plataforma | null = null;
  private suBase: Plataforma | null = null;
  private espera = 0;
  private acecho = 0;
  private vaAlHueco: object | null = null;
  private correDe: object | null = null;
  /** Segundos que va a estar de espaldas a Mil Víboras. */
  private noMira = 0;
  private subida: { a: Plataforma; lado: number } | null = null;

  /** `tranquilo`: para entrenar. Se mueve y salta, pero nunca ataca. */
  constructor(private dificultad: Dificultad, private azar: () => number = Math.random, private tranquilo = false) {}

  private pasear(yo: Luchador, rival: Luchador): Orden {
    const o = ordenVacia();
    this.pensar -= PASO;
    if (this.pensar <= 0) {
      this.pensar = 0.4 + this.azar() * 1.1;
      const dx = rival.x - yo.x;
      this.mover = Math.abs(dx) > 6 ? Math.sign(dx) : Math.floor(this.azar() * 3) - 1;
      o.saltar = this.azar() < 0.3;
      if (this.azar() < 0.25) this.subida = null;
    }
    if (Math.abs(yo.x) > LIMITE - 1.5) this.mover = -Math.sign(yo.x);
    if (this.miBase !== this.suBase && this.espera <= 0) this.navegar(yo, rival, o);
    else o.mover = this.mover;
    return o;
  }

  /** Va a la altura del rival rodeando las plataformas, que no se pueden atravesar. */
  private navegar(yo: Luchador, rival: Luchador, o: Orden) {
    const base = this.miBase?.y ?? 0;
    const meta = this.suBase;
    if (!meta || meta.y < base + 0.3) {
      if (!meta || meta.y < base - 0.3) {
        // Bajar: por el borde que quede más cerca del rival.
        const p = this.miBase!;
        const lado = Math.sign(rival.x - p.x) || 1;
        o.mover = Math.sign(p.x + lado * (p.ancho / 2 + 0.7) - yo.x);
        return;
      }
    }
    if (!this.subida || yo.enSuelo) {
      // Lo más alto que se alcanza de una vez; si la meta queda lejos, se pasa antes por otra.
      const alcanza = (p: Plataforma) => p.y > base + 0.3 && p.y < base + 3.4;
      const cerca = (p: Plataforma) => Math.abs(p.x - meta.x) + Math.abs(p.x - yo.x) * 0.5;
      const a = alcanza(meta) ? meta : PLATAFORMAS.filter(alcanza).sort((p, q) => cerca(p) - cerca(q))[0];
      if (!a) {
        // Mismo nivel pero otra plataforma, o sin ruta: bajar y volver a empezar.
        o.mover = Math.sign(meta.x - yo.x);
        if (this.miBase && Math.abs(yo.x - this.miBase.x) > this.miBase.ancho / 2 - 0.3) o.saltar = yo.enSuelo;
        return;
      }
      const coste = (lado: number) => {
        const x = a.x + lado * (a.ancho / 2 + 0.75);
        const tapado = PLATAFORMAS.some((p) => p !== a && p.y > base + 0.5 && p.y < a.y + 1 && Math.abs(p.x - x) < p.ancho / 2 + 0.4);
        return Math.abs(x - yo.x) + (tapado || Math.abs(x) > LIMITE - 0.4 ? 100 : 0);
      };
      this.subida = { a, lado: coste(-1) < coste(1) ? -1 : 1 };
    }
    const { a, lado } = this.subida;
    // La piedra cae a plomo: para subir, que salga el papel.
    if (yo.ficha.plomo && yo.ficha.poder === 'cambio' && yo.energia >= COSTE_PODER) o.poder = true;
    const fuera = a.x + lado * (a.ancho / 2 + 0.75);
    if (yo.enSuelo) {
      // Desde otra plataforma se salta en su borde, sin caerse.
      const p = this.miBase;
      const desde = p ? Math.max(p.x - p.ancho / 2 + 0.1, Math.min(p.x + p.ancho / 2 - 0.1, fuera)) : fuera;
      if (Math.abs(desde - yo.x) < 0.2) o.saltar = true;
      else o.mover = Math.sign(desde - yo.x);
    } else if (yo.y > a.y - 0.05) o.mover = Math.sign(a.x - yo.x);
    else {
      if (yo.ficha.vuela) o.arriba = true;
      if (Math.abs(fuera - yo.x) > 0.12) o.mover = Math.sign(fuera - yo.x);
      // El brinco de Tembleque lo aleja: solo como último recurso.
      if (yo.vy < (yo.ficha.brinco ? -3 : 2)) {
        o.saltar = true;
        // El trapecio lanza hacia donde se apunta: tiene que ser hacia la plataforma.
        if (yo.ficha.trapecio || yo.ficha.voltereta) o.mover = Math.sign(a.x - yo.x);
      }
    }
  }

  /** Si se ha dado cuenta de que el suelo quema. */
  private vioLava: boolean | null = null;

  /** Lo que viene hacia él: cada cosa se juzga una vez. */
  private vistos = new WeakSet<object>();
  private verTrucos(yo: Luchador, rival: Luchador, o: Orden, bloqueo: number, reaccion: number) {
    const t = rival.truco;
    if (!t) return;
    const nuevo = (q: object, cuando: boolean, t = 1) => {
      if (!cuando || t < reaccion || this.vistos.has(q)) return false;
      this.vistos.add(q);
      return this.azar() < bloqueo;
    };
    const viene = (q: { x: number }, dir: number, lejos: number) => (yo.x - q.x) * dir > -0.3 && Math.abs(yo.x - q.x) < lejos;
    const huye = (x: number) => {
      this.huir = 0.35;
      this.haciaDonde = Math.sign(yo.x - x) || (yo.x > 0 ? -1 : 1);
    };
    // Marcas rojas en el suelo: ahí va a caer algo.
    if (t instanceof Mezcla) {
      for (const z of t.trazos) if (z.tipo === 'marca' && nuevo(z, Math.abs(yo.x - z.x) < z.ancho + 0.3 && Math.abs(yo.y - z.y) < 1.5, z.t)) huye(z.x);
      for (const q of t.fijas) if (!q.inerte && this.bloquear <= 0 && nuevo(q, q.t > 0 && viene(q, Math.sign(q.vx) || 1, 2.4), q.t)) { if (q.y < 1.2) o.saltar = true; else this.bloquear = 0.35; }
      if (t.trazos.some((z) => z.tipo === 'marea') && yo.y < 0.9 && yo.enSuelo && this.azar() < bloqueo * 0.05) o.saltar = true;
    }
    if (t instanceof Carrete && t.album && nuevo(t.album, Math.abs(yo.x - t.album.x) < 1.2)) huye(t.album.x);
    if (t instanceof Carrete && t.album && t.album.flash > 0) this.vistos.delete(t.album);
    if (t instanceof Zarza) for (const r of t.selva?.raices ?? []) if (nuevo(r, r.t < Zarza.AVISO && Math.abs(yo.x - r.x) < 1.1, r.t)) huye(r.x);
    if (t instanceof Jaque) {
      if (t.caballo && nuevo(t.caballo, t.caballo.t > 0.45)) huye(t.caballo.ax);
      for (const q of t.peones?.fila ?? []) if (nuevo(q, viene(q, q.dir, 2.2), q.t)) o.saltar = true;
    }
    if (t instanceof Polo && t.bola?.fase === 'rueda' && nuevo(t.bola.pegados, viene(t.bola, t.bola.dir, 3))) o.saltar = true;
    if (t instanceof Tiriton && t.alud && t.alud.t > Tiriton.AVISO && viene(t.alud, t.alud.dir, 3.5)) {
      if (nuevo(t.alud, true)) o.saltar = true;
      else if (!yo.enSuelo && yo.vy < 3 && this.azar() < bloqueo * 0.3) o.saltar = true;
    }
    if (t instanceof Vidriera) {
      if (t.rayo && nuevo(t.rayo, t.rayo.t < Vidriera.CARGA && viene(t.rayo, t.rayo.dir, Vidriera.LARGO) && Math.abs(yo.y + 0.95 - t.rayo.y) < 1.2, t.rayo.t)) { if (this.azar() < 0.5) o.saltar = true; else this.bloquear = 0.5; }
      // Rodeado de pequeñas, reparte golpes hacia la que tenga más cerca
      const p = t.mil?.peques.find((q) => q.t > 0 && q.fuera <= 0 && Math.abs(q.x - yo.x) < 1.2);
      if (p && yo.estado === 'libre' && this.azar() < bloqueo * 0.12) { yo.mira = Math.sign(p.x - yo.x) || yo.mira; o.punetazo = true; }
    }
    if (t instanceof Pesadilla && t.susto && nuevo(t.susto, t.susto.t < Pesadilla.SALE && Math.abs(t.susto.x - yo.x) < 2, t.susto.t)) huye(t.susto.x);
    if (t instanceof Dragonazo && t.noche && t.noche.t > Dragonazo.APUNTA && nuevo(t.noche, Math.abs(t.noche.caeX - yo.x) < 2.6, t.noche.t - Dragonazo.APUNTA)) huye(t.noche.caeX);
    // Ella, subida a un hilo con el rival debajo, se suelta
    if (yo.truco instanceof DonaArana && yo.truco.sobre && !rival.intocable && yo.y - rival.y > 1.3 && Math.abs(rival.x - yo.x) < 2.5 && this.azar() < 0.2) this.bloquear = Math.max(this.bloquear, 0.05);
    if (t instanceof DonaArana) {
      const c = t.cena;
      if (c?.fase === 'ataca' && nuevo(c.blanco, Math.abs(c.blanco[0] - yo.x) < 2, c.f)) huye(c.blanco[0]);
      if (t.techo && nuevo(t.techo, t.techo.t > DonaArana.ACECHA - 0.15 && Math.abs(t.techo.x - yo.x) < 1.6, t.techo.t - DonaArana.ACECHA + 0.15)) huye(t.techo.x);
    }
    if (t instanceof Enterrador) {
      if (t.trampa && !t.trampa.e && nuevo(t.trampa, Math.abs(t.trampa.x - yo.x) < 1.1, t.trampa.t)) o.saltar = true;
      for (const c of t.espadas) if (!c.pego && nuevo(c, Math.abs(c.x - yo.x) < 1, c.t)) huye(c.x);
      const f = t.fin;
      if (f && f.t > Enterrador.CLAVA && !f.cerro && Math.abs(f.hueco - yo.x) > 0.5) {
        if (nuevo(f, true, f.t - Enterrador.CLAVA)) this.vaAlHueco = f;
        if (this.vaAlHueco === f) { this.huir = 0.1; this.haciaDonde = Math.sign(f.hueco - yo.x); }
      }
    }
    if (t instanceof Tresmuertes) {
      const T = Tresmuertes;
      const h = t.hora;
      if (h) {
        if (h.t > T.MANOS - 0.55 && h.t < T.MANOS && nuevo(h, Math.abs(h.x - yo.x) < 1.4, h.t - T.MANOS + 0.55)) huye(h.x);
        h.blancos.forEach((b, i) => { if (h.t < T.HUESOS[i] && nuevo(b, Math.abs(b[0] - yo.x) < 1.1, h.t - T.HUESOS[i] + 0.6)) huye(b[0]); });
        if (h.t > T.PASADA && h.t < T.PASADA + 0.4 && nuevo(h.blancos, true)) o.saltar = true;
        if (h.tiro && h.t > T.DISPARO - 0.2 && h.t < T.DISPARO && nuevo(h.tiro, true)) o.saltar = true;
      }
      if (t.brazo && !t.brazo.e && nuevo(t.brazo, Math.abs(t.brazo.x - yo.x) < 1.3, t.brazo.t)) o.saltar = true;
      if (t.caja_ && !t.caja_.pego && nuevo(t.caja_, Math.abs(t.caja_.x - yo.x) < 1.3, t.caja_.t)) huye(t.caja_.x);
      for (const q of t.huesos) if (this.bloquear <= 0 && nuevo(q, Math.abs(q.x - yo.x) < 2, q.t)) this.bloquear = 0.35;
    }
    if (t instanceof ReyCuervo) {
      for (const c of t.ladrones) if (this.bloquear <= 0 && nuevo(c, c.t > 0 && Math.abs(c.x - yo.x) < 2.6, c.t)) { if (this.azar() < 0.5) this.bloquear = 0.35; else o.saltar = true; }
      const f = t.festin;
      if (f) {
        for (const p of f.picos) if (p && p.estado === 0 && nuevo(p, Math.abs(p.x - yo.x) < 1.9, 9)) { yo.mira = p.lado; o[yo.robado.includes('punetazo') ? 'patada' : 'punetazo'] = true; }
        if (f.t > ReyCuervo.GARRA - 0.5 && f.t < ReyCuervo.GARRA && nuevo(f, Math.abs(f.x - yo.x) < 1.8, f.t - ReyCuervo.GARRA + 0.5)) huye(f.x);
      }
      // Que me lo devuelva
      const b = t.botines.find((q) => q.e === yo && Math.abs(q.x - yo.x) < 1.6);
      if (b && yo.estado === 'libre' && this.azar() < bloqueo * 0.09) o[yo.robado.includes('punetazo') ? 'patada' : 'punetazo'] = true;
    }
    if (t instanceof MilViboras) {
      const vuelve = () => { this.huir = 0.3; this.haciaDonde = -(Math.sign(rival.x - yo.x) || 1); };
      if (t.medidor(yo) > 50 && t.mirando.has(yo) && this.azar() < bloqueo * 0.07) vuelve();
      if (t.destello && !t.destello.hecho && nuevo(t.destello, t.mirando.has(yo), t.destello.t)) vuelve();
      const j = t.jardin;
      if (j) MilViboras.ABRE.forEach((a, i) => { if (j.t > a - 0.6 && j.t < a + MilViboras.ABIERTOS && nuevo(j.vistos[i], true, j.t - a + 0.6)) this.noMira = a + MilViboras.ABIERTOS - j.t + 0.05; });
      if ((this.noMira -= PASO) > 0) vuelve();
      if (t.soldados.some((s) => s.t > 0.4 && Math.abs(s.x - yo.x) < 1.4) && yo.estado === 'libre' && this.azar() < bloqueo * 0.07) o.punetazo = true;
      if (t.muda && !t.muda.pego && nuevo(t.muda, Math.abs(t.muda.x - yo.x) < 1.9, t.muda.t)) huye(t.muda.x);
    } else this.noMira = 0;
    if (t instanceof Kraken) {
      for (const p of t.presas) if (!p.e && nuevo(p, Math.abs(p.x - yo.x) < 1, p.t)) huye(p.x);
      for (const w of t.olas) if (nuevo(w, viene(w, w.dir, 2), w.t + 0.1)) o.saltar = true;
      if (t.ancla_ && !t.ancla_.e && !t.ancla_.vuelve && nuevo(t.ancla_, viene(t.ancla_, t.ancla_.dir, 5), t.ancla_.t)) { if (this.azar() < 0.5) o.saltar = true; else this.bloquear = 0.45; }
      if (t.chorro && !t.chorro.pego && t.chorro.t > 0.15 && nuevo(t.chorro, Math.abs(t.chorro.x - yo.x) < 1.2, t.chorro.t - 0.15)) huye(t.chorro.x);
      const f = t.fondo;
      if (f) {
        Kraken.CAEN.forEach((a, i) => { const g = f.golpes[i]; if (g && f.t < a && nuevo(g, Math.abs(g[0] - yo.x) < 1.1, f.t - a + 0.6)) huye(g[0]); });
        if (f.t > Kraken.BOCA - 0.75 && f.t < Kraken.BOCA) { if (nuevo(f, true, f.t - Kraken.BOCA + 0.75)) this.correDe = f; if (this.correDe === f && Math.abs(f.x - yo.x) < 2.3) huye(f.x); }
      }
    }
    if (t instanceof Caido) {
      for (const p of t.plumas) if (!p.pego && nuevo(p, Math.abs(p.x - yo.x) < 0.5, p.t)) huye(p.x);
      for (const c of t.crateres) if (nuevo(c, Math.abs(c.x - yo.x) < 1 && Math.abs(c.y - yo.y) < 0.5, c.t)) huye(c.x);
      if (t.picado && nuevo(t.picado, Math.abs(t.picado.a[0] - yo.x) < 1.5, t.picado.t)) { if (this.azar() < 0.5) this.bloquear = 0.4; else huye(t.picado.a[0]); }
      const j = t.juicio;
      if (j && !j.e) {
        const i = Caido.RAYOS.findIndex((q) => j.t < q);
        const queda = i < 0 ? 9 : Caido.RAYOS[i] - j.t;
        if (queda < 0.42) { if (nuevo(Caido.RAYOS.slice(i), Math.abs(j.x - yo.x) < 1.4 && this.correDe !== j, 0.42 - queda)) this.correDe = j; if (this.correDe === j) huye(j.x); } else if (this.correDe === j) this.correDe = null;
      }
    }
    if (t instanceof SinSol) {
      const s = t.sombra;
      if (s && !s.e && nuevo(s, Math.abs(s.x - yo.x) < 1.5 && Math.abs(s.y - yo.y) < 0.6, s.t)) o.saltar = true;
      if (t.salta && !t.salta.e && nuevo(t.salta, Math.abs(rival.x - yo.x) < 2.6 && Math.abs(rival.y - yo.y) < 1.2, t.salta.t)) this.bloquear = 0.35;
      const f = t.eterna;
      if (f && !f.e) {
        const i = SinSol.CAEN.findIndex((q) => f.t < q);
        const queda = i < 0 ? 9 : SinSol.CAEN[i] - f.t;
        if (queda < 0.45) { if (nuevo(SinSol.CAEN.slice(i), Math.abs(f.x - yo.x) < 1.3 && this.correDe !== f, 0.45 - queda)) this.correDe = f; if (this.correDe === f) huye(f.x); } else if (this.correDe === f) this.correDe = null;
      }
      // A por la luz: si la tiene a mano la rompe, y con luna de sangre va a buscarla
      const a = t.antorchas.filter((q) => !q.rota && Math.abs(q.y - yo.y) < 1).sort((p, q) => Math.abs(p.x - yo.x) - Math.abs(q.x - yo.x))[0];
      if (a && yo.estado === 'libre' && !yo.bloqueando) {
        const d = a.x - yo.x;
        if (Math.abs(d) < 1.4) { if (this.azar() < bloqueo * 0.12) { if (Math.abs(d) > 0.6) yo.mira = Math.sign(d); o[yo.robado.includes('punetazo') ? 'patada' : 'punetazo'] = true; } } else if (t.fase >= 2 && Math.abs(d) < 6 && Math.abs(rival.x - yo.x) > 1.6) o.mover = Math.sign(d);
      }
    }
    if (t instanceof Tajo) {
      if (t.puas && nuevo(t.puas, viene(t.puas, t.puas.dir, 4.6), t.puas.t)) o.saltar = true;
      // Si está envainando, a veces se da cuenta y no pica
      if (t.guarda && !t.guarda.de && nuevo(t.guarda, true, t.guarda.t)) this.descanso = Math.max(this.descanso, 0.8);
      const s = t.suelta;
      if (s && s.ataca > 0.9 && s.ataca < 1.1 && nuevo(s.a, true, s.ataca - 0.9)) this.bloquear = 0.45;
      for (const r of t.rajas) if (nuevo(r, Math.abs(r.x - yo.x) < 0.9 && Math.abs(r.y - yo.y - 0.9) < 1.2, r.t)) huye(r.x);
      const m = t.mil;
      if (m && m.t > 1.9 && m.t < Tajo.PARTE) { if (nuevo(m, true, m.t - 1.9)) this.correDe = m; if (this.correDe === m) o.mover = Math.abs(m.hueco - yo.x) > 0.35 ? Math.sign(m.hueco - yo.x) : 0; }
    }
    if (t instanceof Bufon) {
      for (const q of t.tartas) if (nuevo(q, Math.abs(q.x - yo.x) < 3 && (yo.x - q.x) * q.vx >= -0.5, q.t)) { if (Math.abs(q.vx) > 5) this.bloquear = 0.4; else huye(q.x); }
      const c = t.carta;
      if (c && c.tipo === 0 && nuevo(c, viene(rival, c.dir, 3.2), c.t)) huye(rival.x);
    }
    if (t instanceof Mimico) {
      for (const c of t.cofres) if (!c.muerde && nuevo(c, (c.x - yo.x) * yo.vx > 0 && Math.abs(c.x - yo.x) < 1.7 && Math.abs(c.y - yo.y) < 1, c.t)) o.saltar = true;
      const c = t.campo;
      if (c && c.n < 3 && c.t > Mimico.BOCADOS[c.n] - 0.3 && yo.enSuelo && nuevo(c.vistos[c.n], true, 9)) o.saltar = true;
      if (c && c.n >= 3 && c.t > Mimico.LENGUA - 0.5 && c.t < Mimico.LENGUA && nuevo(c.blanco, Math.abs(c.blanco[0] - yo.x) < 1.8, c.t - Mimico.LENGUA + 0.5)) huye(c.blanco[0]);
    }
    if (t instanceof Golem) {
      const c = t.lanzado;
      if (c && !c.roto && c.tipo >= 0 && c.tipo < 3 && nuevo(c, Math.abs(c.a[0] - yo.x) < 1.6, c.t)) huye(c.a[0]);
      if (c && !c.roto && c.tipo === 4 && nuevo(c, (yo.x - c.x) * c.dir > 0 && Math.abs(yo.x - c.x) < 4, c.t)) o.saltar = true;
      const cae = t.todo ? (t.todo.n < 3 ? Golem.PUNOS[t.todo.n] : Golem.CAE) : 0;
      if (t.todo && t.todo.t > cae - Golem.AVISO && nuevo(t.todo.blanco, Math.abs(t.todo.blanco[0] - yo.x) < 2.8, t.todo.t - cae + Golem.AVISO)) huye(t.todo.blanco[0]);
    }
    if (t instanceof JefeFinal) {
      for (const s of t.espadas) if (!s.pego && s.t > 0 && nuevo(s, Math.abs(s.x - yo.x) < 0.9, s.t)) huye(s.x);
      for (const s of t.castillo?.peligros ?? []) if (!s.pego && nuevo(s, Math.abs(s.x - yo.x) < 1.1, s.t)) huye(s.x);
      if (t.rayo && nuevo(t.rayo, (yo.x - t.rayo.x) * t.rayo.dir > 0 && t.rayo.t > 0.42 && t.rayo.t < 0.8, t.rayo.t)) o.saltar = true;
      if (t.castillo && t.castillo.t > JefeFinal.LAVA - 0.22 && !t.castillo.quemados && nuevo(t.castillo, true, 1)) o.saltar = true;
    }
    if (t instanceof Bestia && t.garras && nuevo(t.garras, (yo.x - t.garras.x) * t.garras.dir > 0 && Math.abs(t.garras.x - yo.x) < 4, t.garras.t)) o.saltar = true;
    if (t instanceof Fallo && t.borrado && !t.borrado.dentro && nuevo(t.borrado, t.borrado.e === yo, t.borrado.t)) huye(t.borrado.x);
    if (t instanceof Eclipse) for (const p of t.portales) if (p.trampa && nuevo(p, Math.abs(p.x - yo.x) < 1.8 && Math.abs(p.y - yo.y) < 1, p.t)) huye(p.x);
    if (t instanceof Antifaz && t.robo) {
      const q = t.robo;
      if (q.fase === 'mano' && q.e === yo && Math.abs(q.x - yo.x) < 5 && this.huir <= 0) huye(q.x);
      const g = q.guerreros.find((k) => k.fuera <= 0 && Math.abs(k.x - yo.x) < 1.2);
      if (g && yo.estado === 'libre' && this.azar() < bloqueo * 0.12) { yo.mira = Math.sign(g.x - yo.x) || yo.mira; o.punetazo = true; }
    }
    if (t instanceof Calambre) for (const p of t.palabras) if (p.tipo !== 1 && nuevo(p, p.t < Calambre.ESCRIBE && Math.abs(p.x - yo.x) < 1.8, p.t)) huye(p.x);
    if (t instanceof Azogue) {
      if (t.reflejo && nuevo(t.reflejo, viene(t.reflejo, t.reflejo.dir, 2.5), t.reflejo.t)) { if (this.azar() < 0.5) o.saltar = true; else this.bloquear = 0.5; }
      for (const p of t.pinchos) if (nuevo(p, p.t < Azogue.BROTA && Math.abs(p.x - yo.x) < 1.1, p.t)) o.saltar = true;
      if (t.cambio?.fase === 'agarra' && Math.abs(t.cambio.x - yo.x) < 5 && this.huir <= 0) {
        huye(t.cambio.x);
        if (this.azar() < bloqueo * 0.3) o.saltar = true;
      }
    }
    if (t instanceof Cirio) {
      if (t.chorro && nuevo(t.chorro, viene(t.chorro, t.chorro.dir, Cirio.LARGO) && Math.abs(yo.y + 0.9 - t.chorro.y) < 1.2, t.chorro.t)) { if (this.azar() < 0.5) o.saltar = true; else this.bloquear = 0.5; }
      if (t.fila && nuevo(t.fila, viene(t.fila, t.fila.dir, 7), t.fila.t)) o.saltar = true;
      const c = t.carga;
      if (c?.fase === 'galopa' && viene(c, c.dir, 4) && this.azar() < bloqueo * 0.15) o.saltar = true;
      // Si pasa junto a una vela, la apaga de un golpe
      if (yo.estado === 'libre' && t.encendidas.some((v) => v.t > 0.5 && Math.abs(v.x - yo.x) < 1.3 && Math.abs(v.y - yo.y) < 1.1) && this.azar() < bloqueo * 0.1) o.punetazo = true;
    }
    if (t instanceof Pliegue) {
      if (t.doblez && t.doblez.e === yo && nuevo(t.doblez, t.doblez.t < Pliegue.PREPARA, t.doblez.t)) o.saltar = true;
      const d = t.dragon;
      if (d?.fase === 'vuela' && Math.abs(d.x - yo.x) < 5) {
        if (this.huir <= 0) huye(d.x);
        if (Math.abs(d.x - yo.x) < 2.2 && this.azar() < bloqueo * 0.08) o.saltar = true;
      }
    }
    if (t instanceof Remiendo && t.tropa && t.tropa.t > 0.8 && Math.abs(yo.x - t.cabeza) < 3 && this.azar() < bloqueo * 0.1) o.saltar = true;
    for (const p of t.piezas) if (this.bloquear <= 0 && nuevo(p, p.t > 0 && Math.hypot(p.x - yo.x, p.y - yo.y - 0.9) < 2.4, p.t)) this.bloquear = 0.35;
  }

  /** Si se acuerda de la norma que ha puesto Calambre; lo vuelve a pensar cada segundo. */
  private haceCaso = { t: 0, si: true };
  /** Si juega bien a esta ronda del juego de Bufón. */
  private juega = { clave: '', si: true };
  private jugar(yo: Luchador, o: Orden): Orden {
    const t = [yo, ...yo.enemigos].map((e) => e.truco).find((q): q is Bufon => q instanceof Bufon && (q.jugando || q.funcion !== null));
    if (!t || yo.estado === 'ko') return o;
    const mio = t === yo.truco;
    const listo = (clave: string, p: number) => { if (this.juega.clave !== clave) this.juega = { clave, si: this.azar() < p }; return this.juega.si; };
    const ve = (x: number, cerca: number) => { o.mover = Math.abs(x - yo.x) > cerca ? Math.sign(x - yo.x) : 0; };
    const f = t.funcion;
    if (f) {
      if (!mio && f.e === yo && !f.pillado && f.t > 0.35 && listo('foco', 0.62)) { this.lado ||= yo.x > f.x ? 1 : -1; if (Math.abs(yo.x) > LIMITE - 1.5) this.lado = -Math.sign(yo.x); o.mover = this.lado; o.bloquear = o.punetazo = o.patada = false; } else this.lado = 0;
      return o;
    }
    const q = t.escondite;
    if (q) {
      const ciclo = Bufon.CUENTA + Bufon.MIRA;
      if (q.t % ciclo > Bufon.CUENTA - 0.12 && listo(`quieto${Math.floor(q.t / ciclo)}`, mio ? 0.8 : 0.62)) return ordenVacia();
    }
    if (t.sillas && t.sillas.t > 0.5 && t.sillas.t < Bufon.MUSICA && listo('silla', mio ? 0.7 : 0.62)) { ve(t.sillas.x, 0.35); if (t.sillas.t > Bufon.MUSICA - 1.2) o.saltar = o.poder = false; }
    if (t.patata && t.patata.de !== yo && t.patata.t > t.patata.mecha - 1.4 && listo('bomba', 0.55)) { o.mover = Math.sign(yo.x - t.patata.de.x) || 1; o.punetazo = o.patada = false; }
    return o;
  }
  private lado = 0;
  decidir(yo: Luchador, rival: Luchador): Orden {
    const o = this.jugar(yo, this.decidirLibre(yo, rival));
    const norma = yo.enemigos.map((e) => (e.truco instanceof Calambre ? e.truco.norma : null)).find(Boolean);
    if (!norma) return o;
    if ((this.haceCaso.t -= PASO) <= 0) this.haceCaso = { t: 1, si: this.azar() < 0.6 };
    if (!this.haceCaso.si) return o;
    if (norma === 'SALTAR') o.saltar = false;
    else if (norma === 'PEGAR') o.punetazo = o.patada = o.poder = o.ulti = false;
    else {
      o.bloquear = false;
      if (!o.mover) o.mover = yo.x > 0 ? -1 : 1;
    }
    return o;
  }

  private decidirLibre(yo: Luchador, rival: Luchador): Orden {
    if (yo.duelo) {
      // Elige al azar y sin mirar lo que saca el otro.
      const o = ordenVacia();
      this.cuando ??= 0.5 + this.azar() * 2;
      if (this.cuando >= 0 && yo.duelo.t >= this.cuando) {
        this.cuando = -1;
        o[(['punetazo', 'patada', 'bloquear'] as const)[Math.floor(this.azar() * 3)]] = true;
      }
      return o;
    }
    this.cuando = null;
    this.espera -= PASO;
    if (yo.enSuelo) this.miBase = plataformaEn(yo.x, yo.y);
    if (rival.enSuelo) {
      const base = plataformaEn(rival.x, rival.y);
      if (base !== this.suBase) this.espera = this.azar() * (this.tranquilo ? 3 : 0.5);
      this.suBase = base;
    }
    if (this.tranquilo) return this.pasear(yo, rival);
    // Al Mímico disfrazado no lo ve nadie: a dar vueltas
    if (rival.truco instanceof Mimico && rival.truco.disfraz && rival.truco.disfraz.t > 0.3) return this.pasear(yo, rival);
    // Y él, de vez en cuando, se queda muy quieto esperando
    if (yo.truco instanceof Mimico) {
      const lejos = Math.abs(rival.x - yo.x);
      if (this.acecho > 0) {
        this.acecho -= PASO;
        if (yo.estado === 'libre' && !rival.intocable && (yo.truco.disfraz ? lejos > 1.6 : lejos > 2.4)) return ordenVacia();
        this.acecho = 0;
      } else if (yo.enSuelo && yo.truco.hambre <= 0 && lejos > 3 && lejos < 9 && this.azar() < 0.012) this.acecho = 1.6 + this.azar() * 1.8;
    }
    if (yo.ciego > 0) {
      // No ve nada: va a tientas y da golpes al aire
      const o = ordenVacia();
      o.mover = Math.sin(yo.ciego * 3.1) > 0 ? 1 : -1;
      o.punetazo = this.azar() < 0.04;
      return o;
    }
    const n = typeof this.dificultad === 'number' ? porNivel(this.dificultad) : NIVELES[this.dificultad];
    const o = ordenVacia();
    this.pensar -= PASO;
    this.descanso -= PASO;
    this.bloquear -= PASO;

    const dx = rival.x - yo.x;
    const dist = Math.abs(dx);
    const hacia = Math.sign(dx) || 1;
    const mismaAltura = Math.abs(rival.y - yo.y) < 1.2;

    // Defensa: cada ataque visto se juzga una sola vez, pasado el tiempo de reacción.
    const atacando = rival.estado === 'punetazo' || rival.estado === 'patada';
    if (!atacando) this.vioAtaque = false;
    else if (!this.vioAtaque && rival.t >= n.reaccion) {
      this.vioAtaque = true;
      if (dist < 2.2 && mismaAltura && this.azar() < n.bloqueo) this.bloquear = 0.3 + this.azar() * 0.25;
    }
    if (yo.marea && rival.y - yo.y > 0.6) o.arriba = true;
    const campanadas = rival.campanadas;
    if (!campanadas) this.toqueVisto = 0;
    else if (campanadas.toque >= this.toqueVisto && TOQUES[campanadas.toque] - campanadas.t < 0.35) {
      this.toqueVisto = campanadas.toque + 1;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    if (yo.ficha.picado && yo.estado === 'libre' && yo.y - rival.y > 1.3 && dist < 1 && !yo.enSuelo) o.bajar = true;
    // Sopa de tormenta: apartarse de los círculos y, si se puede, volcar la olla.
    this.huir -= PASO;
    const rayo = rival.sopa?.rayos.find((q) => Math.abs(q.x - yo.x) < 0.9 && q.t >= n.reaccion);
    if (rayo && rayo !== this.rayoVisto) {
      this.rayoVisto = rayo;
      if (this.azar() < n.bloqueo) {
        this.huir = 0.35;
        this.haciaDonde = Math.sign(yo.x - rayo.x) || (yo.x > 0 ? -1 : 1);
      }
    }
    if (this.huir > 0) {
      o.mover = this.haciaDonde;
      return o;
    }
    if (!rival.aspira) this.vioAspira = false;
    else if (!this.vioAspira && rival.aspira.t >= n.reaccion) {
      this.vioAspira = true;
      if (this.azar() < n.bloqueo) this.bloquear = 0.9;
    }
    if (yo.entrega || yo.hab) return o;
    const hab = rival.hab?.fase === 'busca' ? rival.hab : null;
    if (!hab) this.miPuerta = null;
    else {
      if (hab.t < 0.5 + n.reaccion) return o;
      // Cuanto mejor es, más se fija en por dónde se escapa la luz.
      this.miPuerta ??= this.azar() < 0.2 + n.bloqueo * 0.6 ? hab.suya : Math.floor(this.azar() * 5);
      const falta = hab.puertas[this.miPuerta].x - yo.x;
      if (Math.abs(falta) > 0.8) o.mover = Math.sign(falta);
      else if (Math.sign(falta) !== yo.mira && Math.abs(falta) > 0.3) o.mover = Math.sign(falta);
      else if (yo.estado === 'libre') o.punetazo = true;
      return o;
    }
    // Lo que cae del marcador: apartarse a tiempo.
    const cae = rival.caidos.find((c) => c.queda > 0 && c.queda < CAIDA - n.reaccion && Math.abs(c.x - yo.x) < 1.1);
    if (cae && this.huir <= 0 && this.azar() < n.bloqueo * 0.2) {
      this.huir = 0.3;
      this.haciaDonde = Math.sign(yo.x - cae.x) || 1;
    }
    // El suelo es lava: arriba. Y si ya está arriba, que no baje.
    if (!rival.lava) this.vioLava = null;
    else if (rival.lava.t > n.reaccion) {
      this.vioLava ??= this.azar() < 0.25 + n.bloqueo * 0.6;
      const meta = PLATAFORMAS.filter((p) => p.y < 3.4).sort((p, q) => Math.abs(p.x - yo.x) - Math.abs(q.x - yo.x))[0];
      if (this.vioLava && meta && yo.y < meta.y - 0.1 && !yo.ficha.plomo) {
        const suya = this.suBase;
        this.suBase = meta;
        this.navegar(yo, rival, o);
        this.suBase = suya;
        return o;
      }
      if (this.vioLava && yo.enSuelo && yo.y > 1) this.espera = 0.3;
    }
    // Con el tiempo parado, a pegar todo lo que se pueda.
    if (yo.plazo?.fase === 'parado' && rival.pausado > 0 && mismaAltura && yo.estado === 'libre') {
      if (dist > 1.1) o.mover = hacia;
      else if (this.descanso <= 0) {
        o[this.azar() < 0.4 ? 'patada' : 'punetazo'] = true;
        this.descanso = n.pausa * this.azar();
      }
      return o;
    }
    // Si le va a vencer mucho, una siesta para ganar tiempo.
    if (yo.ficha.aplaza && yo.estado === 'libre' && yo.debe > 14 && !rival.intocable) {
      if (!yo.enSuelo && yo.vy < 2) o.saltar = true;
      else if (yo.enSuelo && this.azar() < n.agresividad * 0.03) o.saltar = true;
    }
    if (rival.bolota && Math.abs(rival.bolota.x - yo.x) < 2 && this.bloquear <= 0 && this.azar() < n.bloqueo * 0.1) this.bloquear = 0.35;
    this.verTrucos(yo, rival, o, n.bloqueo, n.reaccion);
    const zapa = rival.zapatilla;
    if (zapa?.fase === 'vuela' && zapa.espera <= 0 && Math.hypot(zapa.x - yo.x, zapa.y - yo.y - 0.9) < 2.6 && this.bloquear <= 0 && this.azar() < n.bloqueo * 0.15) this.bloquear = 0.4;
    if (yo.ficha.lava && yo.estado === 'libre' && !yo.lava && yo.enfriaLava <= 0 && !rival.intocable && rival.y < 0.5) {
      if (!yo.enSuelo && yo.vy < 3) o.saltar = true;
      else if (yo.enSuelo && this.azar() < n.agresividad * 0.05) o.saltar = true;
    }
    // Le va a caer algo encima: correr antes de que deje de seguirle.
    const encima = rival.trastos.find((c) => c.queda > 0 && c.queda < 0.35 && Math.abs(c.x - yo.x) < 1.5);
    if (encima && this.bloquear <= 0 && this.azar() < n.bloqueo * 0.12) {
      this.huir = 0.35;
      this.haciaDonde = Math.sign(yo.x - encima.x) || 1;
    }
    if (this.bloquear <= 0 && rival.canicas.some((c) => c.t > 0.3 && Math.hypot(c.x - yo.x, c.y - yo.y - 0.9) < 1.8) && this.azar() < n.bloqueo * 0.12) this.bloquear = 0.35;
    if (yo.ficha.canica && yo.estado === 'libre' && this.descanso <= 0 && yo.canicas.length < 2 && !rival.ficha.comilona && !rival.intocable && (dist > 2 || !mismaAltura) && this.azar() < n.agresividad * 0.1) {
      o.patada = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Carrete && yo.truco.foto && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.6 && this.azar() < n.agresividad * 0.2) {
      o[this.azar() < 0.4 ? 'patada' : 'punetazo'] = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Tajo && yo.truco.suelta && yo.truco.suelta.t > 1 && yo.estado === 'libre' && !yo.bloqueando) o.mover = Math.sign(yo.truco.suelta.x - yo.x);
    if (yo.truco instanceof Tajo && !yo.truco.suelta && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.4 && dist < 4.6 && mismaAltura && this.azar() < n.agresividad * 0.12) {
      o[dist > 2.3 || this.azar() < 0.3 ? 'patada' : 'punetazo'] = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Bufon && yo.estado === 'libre' && !yo.truco.ocupado && this.descanso <= 0 && !rival.intocable && dist > 1.4 && dist < 3.7 && mismaAltura && this.azar() < n.agresividad * 0.13) {
      o[this.azar() < 0.35 ? 'patada' : 'punetazo'] = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Ciro && yo.estado === 'libre' && !yo.truco.ocupado && !rival.intocable && mismaAltura && (yo.truco.pausa ? dist > 1.4 || this.descanso <= 0.1 : this.descanso <= 0 && dist > 1.4 && dist < 5 && this.azar() < n.agresividad * 0.12)) {
      if (dist > 2.1 && yo.truco.pausa) o.mover = Math.sign(rival.x - yo.x);
      else { o[dist > 2.2 ? 'patada' : 'punetazo'] = true; this.descanso = n.pausa * (0.6 + this.azar()); }
    }
    if (yo.truco instanceof SinSol && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.4 && dist < 3.6 && mismaAltura && this.azar() < n.agresividad * 0.14) {
      o[dist > 2.1 || this.azar() < 0.4 ? 'patada' : 'punetazo'] = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Caido) {
      if (yo.truco.abiertas && !yo.enSuelo && rival.y > yo.y + 0.4) o.arriba = true;
      if (yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.4 && dist < (yo.enSuelo ? 3.6 : 2.4) && mismaAltura && this.azar() < n.agresividad * 0.13) {
        o[dist > 2.4 || this.azar() < 0.35 ? 'patada' : 'punetazo'] = true;
        this.descanso = n.pausa * (0.8 + this.azar());
      }
    }
    if (yo.truco instanceof Kraken && yo.truco.nivel > 12 && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.4 && dist < 2.2 + yo.truco.nivel * 0.021 && mismaAltura && this.azar() < n.agresividad * 0.16) {
      o.punetazo = true;
      this.descanso = n.pausa * (0.8 + this.azar());
    }
    if (yo.truco instanceof Tresmuertes && (yo.truco.forma === 0 || yo.truco.forma === 2) && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && dist > 1.6 && dist < 5.5 && mismaAltura && this.azar() < n.agresividad * 0.16) {
      o[yo.truco.forma === 2 && dist < 4 && this.azar() < 0.4 ? 'patada' : 'punetazo'] = true;
      this.descanso = n.pausa * (0.9 + this.azar());
    }
    if (yo.ficha.dedo && yo.estado === 'libre' && this.descanso <= 0 && !rival.intocable && (dist > 2.5 || !mismaAltura) && this.azar() < n.agresividad * 0.1) {
      o.punetazo = true;
      this.descanso = n.pausa * (1.2 + this.azar());
    }
    const puerta = yo.puerta;
    if (puerta && puerta.abre === null && Math.abs(rival.x - puerta.x) < 1.3 && Math.abs(rival.y - puerta.y) < 1 && !rival.intocable && (Math.abs(yo.x - puerta.x) > 0.8 || rival.estado === 'patada') && this.azar() < 0.12) o.poder = true;
    // Caracol rodando: saltarlo cuando está a punto de llegar.
    const entrega = rival.entrega;
    if (!entrega) this.pasadaVista = -1;
    else {
      const falta = (yo.x - rival.x) * entrega.dir;
      if (entrega.t > PREPARA_ENTREGA - 0.1 && entrega.pasada > this.pasadaVista && falta > 0 && falta < 3.4 && mismaAltura) {
        this.pasadaVista = entrega.pasada;
        if (this.azar() < n.bloqueo) o.saltar = true;
        else if (this.azar() < n.bloqueo * 0.5) this.bloquear = 0.35;
      }
      if (this.bloquear > 0) o.bloquear = true;
      return o;
    }
    const cinta = yo.cinta;
    // Suelta el eco cuando el rival está a la misma distancia que al grabar.
    if (cinta?.lista && Math.abs(yo.y - rival.y) < 0.8 && Math.abs(Math.abs(yo.x - rival.x) - cinta.dist) < 0.7 && this.azar() < 0.2) o.poder = true;
    if (rival.eco && Math.abs(rival.eco.x - yo.x) < 1.8 && this.azar() < n.bloqueo * 0.06) this.bloquear = 0.3;
    const lata = rival.lata;
    if (lata && lata !== this.lataVista && lata.fase === 'rueda' && lata.t >= n.reaccion && (yo.x - lata.x) * lata.dir > 0 && Math.abs(yo.x - lata.x) < 2.4) {
      this.lataVista = lata;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    const abejas = rival.enjambre;
    if (abejas && abejas !== this.enjambreVisto && abejas.t >= n.reaccion && Math.abs(abejas.x - yo.x) < 1 && yo.estado === 'libre') {
      // Espantarlas de un manotazo; si no le sale, lo vuelve a intentar al rato.
      if (this.azar() < n.bloqueo * 0.06) {
        this.enjambreVisto = abejas;
        o.punetazo = true;
        return o;
      }
    }
    // Al gigante, mejor de lejos.
    const gigante = rival.gigante;
    if (!gigante) this.cauto = false;
    else if (Math.floor(gigante.t * 1.5) > Math.floor((gigante.t - PASO) * 1.5)) this.cauto = this.azar() < n.bloqueo * 0.8;
    if (gigante && this.cauto && dist < 3.2 && this.bloquear <= 0) {
      const acorralado = Math.abs(yo.x) > LIMITE - 1.2 && Math.sign(yo.x) === -hacia;
      o.mover = acorralado ? hacia : -hacia;
      o.saltar = acorralado && dist < 2.4;
      return o;
    }
    const caja = rival.paquete;
    if (caja && caja.fase !== 'abre' && Math.abs(caja.y - yo.y) < 0.9) {
      const lejos = Math.abs(caja.x - yo.x);
      if (caja !== this.paqueteVisto && caja.t >= n.reaccion && (caja.x - yo.x) * yo.mira > 0 && lejos < 1.4 && yo.estado === 'libre') {
        this.paqueteVisto = caja;
        if (this.azar() < n.bloqueo * 0.75) {
          o.punetazo = true;
          return o;
        }
      }
      if (caja.fase === 'espera' && caja.t > ESPERA_PAQUETE - 0.55 && lejos < 1.9 && this.azar() < n.bloqueo * 0.1) {
        this.huir = 0.4;
        this.haciaDonde = Math.sign(yo.x - caja.x) || -hacia;
      }
    }
    const devuelta = yo.paquete;
    if (devuelta?.fase === 'corre' && devuelta.de !== yo && Math.abs(devuelta.x - yo.x) < 2.2 && devuelta !== this.paqueteVisto) {
      this.paqueteVisto = devuelta;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    if (yo.pompon) {
      o.mover = dist > 0.3 ? hacia : 0;
      return o;
    }
    const pompon = rival.pompon;
    if (!pompon) this.choqueVisto = -1;
    else if (pompon.espera <= 0 && dist < 2.4 && rival.vy < 0 && pompon.choques > this.choqueVisto) {
      this.choqueVisto = pompon.choques;
      if (this.azar() < n.bloqueo * 0.6) this.bloquear = 0.35;
    }
    const pinza = rival.tendido;
    if (pinza?.fase !== 'vuela') this.vioPinza = false;
    else if (!this.vioPinza && pinza.t >= n.reaccion && Math.abs(pinza.x - yo.x) < 3) {
      this.vioPinza = true;
      if (this.azar() < n.bloqueo * 0.8) this.bloquear = 0.35;
    }
    const colada = rival.colada;
    const sabana = colada?.sabanas.find((s) => !s.toco && (yo.x - s.x) * colada.dir > 0 && (yo.x - s.x) * colada.dir < 2.2);
    if (sabana && sabana !== this.sabanaVista) {
      this.sabanaVista = sabana;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    // Monstruo bajo el suelo: no hay a quien pegar, solo apartarse y saltar a tiempo.
    const cama = rival.cama;
    if (!cama) this.zarpazoVisto = -1;
    else {
      if (cama.fase === 'avisa' && cama.t > AVISO_CAMA - 0.2 && cama.n > this.zarpazoVisto) {
        this.zarpazoVisto = cama.n;
        if (this.azar() < n.bloqueo) o.saltar = true;
      }
      o.mover = yo.x > LIMITE - 3 ? -1 : yo.x < 3 - LIMITE ? 1 : this.mover;
      return o;
    }
    const espectro = rival.espectro;
    if (espectro?.fase !== 'corre') this.vioEspectro = false;
    else if (!this.vioEspectro && espectro.t >= n.reaccion && Math.abs(espectro.x - yo.x) < 1.6) {
      this.vioEspectro = true;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    const burbuja = rival.burbuja;
    if (burbuja?.fase !== 'vuela') this.vioBurbuja = false;
    else if (!this.vioBurbuja && burbuja.t >= n.reaccion && Math.abs(burbuja.x - yo.x) < 2) {
      this.vioBurbuja = true;
      if (this.azar() < n.bloqueo) this.bloquear = 0.4;
    }
    const aro = rival.aro;
    if (!aro) this.aroVisto = '';
    else if (aro.fase !== this.aroVisto && aro.t >= n.reaccion && (yo.x - aro.x) * aro.dir > 0 && Math.abs(yo.x - aro.x) < 2) {
      this.aroVisto = aro.fase;
      if (this.azar() < n.bloqueo) o.saltar = true;
    }
    // Con el foco encima, quedarse quieto (o bloquear) cuesta un tomate.
    const foco = rival.publico;
    if (!foco) this.inquieto = false;
    else if (Math.floor(foco.t) > Math.floor(foco.t - PASO)) this.inquieto = this.azar() < n.bloqueo;
    if (foco && this.inquieto) this.bloquear = 0;
    if (this.bloquear > 0) {
      o.bloquear = true;
      return o;
    }

    if (this.miBase !== this.suBase && this.espera <= 0 && !mismaAltura) {
      if (yo.ultiLista && this.azar() < 0.02) o.ulti = true;
      if (yo.ficha.poder === 'gancho' && yo.energia >= COSTE_PODER && yo.enSuelo && rival.y - yo.y > 1.2 && this.azar() < 0.03) {
        o.poder = o.arriba = true;
      }
      this.navegar(yo, rival, o);
      return o;
    }

    if (this.pensar <= 0) {
      this.pensar = n.reaccion * (0.7 + this.azar() * 0.6);
      const r = this.azar();
      if (rival.y - yo.y > 1.2 && dist < 3 && (yo.enSuelo || yo.vy < 2)) o.saltar = true;

      if (yo.ultiLista && this.azar() < n.agresividad) o.ulti = true;
      if (yo.truco instanceof Eclipse && !yo.truco.boca && yo.truco.gratis && dist < 7 && mismaAltura && this.azar() < 0.25) o.poder = true;
      if (yo.ficha.poder && yo.energia >= COSTE_PODER && this.azar() < n.agresividad * (yo.cumbre ? 1 : 0.3)) {
        if (yo.ficha.poder === 'onda') o.poder = mismaAltura && dist < 2.6;
        else if (yo.ficha.poder === 'volado') o.poder = !yo.volado && !rival.intocable;
        else if (yo.truco) o.poder = yo.truco.quiere(rival, dist, mismaAltura);
        else if (yo.ficha.poder === 'endosar') o.poder = !yo.bolota && !rival.ficha.comilona && !rival.intocable && mismaAltura && dist < 8 && yo.debe > 9;
        else if (yo.ficha.poder === 'novale') o.poder = yo.danoReciente > 12 && !rival.intocable;
        else if (yo.ficha.poder === 'voltear') o.poder = !rival.intocable;
        else if (yo.ficha.poder === 'pausa') o.poder = mismaAltura && dist < 2.2 && !rival.intocable;
        else if (yo.ficha.poder === 'puerta') { if (!yo.puerta) o.poder = yo.enSuelo && mismaAltura && dist < 3; }
        else if (yo.ficha.poder === 'eco') { if (!yo.cinta) o.poder = mismaAltura && dist < 3; }
        else if (yo.ficha.poder === 'producto') o.poder = yo.producto === 1 ? yo.vida < 90 : mismaAltura && (yo.producto === 0 ? dist > 1.2 && dist < 6 : dist < 3.5);
        else if (yo.ficha.poder === 'cambio') o.poder = this.azar() < (mismaAltura && dist < 1.3 ? 0.5 : 0.12);
        else if (yo.ficha.poder === 'enjambre') o.poder = dist < 6;
        else if (yo.ficha.poder === 'paquete') o.poder = mismaAltura && dist < 3;
        else if (yo.ficha.poder === 'susto') o.poder = mismaAltura && dist < 1.8;
        else if (mismaAltura && dist > 2 && dist < ALCANCE_GANCHO) o.poder = true;
      }

      if (!mismaAltura || dist > ATAQUES.patada.alcance * 0.9) {
        this.mover = r < 0.12 ? 0 : hacia;
        if (r > 0.94 && dist > 2.5) o.saltar = true;
      } else {
        this.mover = r < 0.25 ? -hacia : dist > 1.1 ? hacia : 0;
        if (this.descanso <= 0 && this.azar() < n.agresividad) {
          // Si le están apuntando los golpes, a partir de cierto punto deja de pegar.
          if (rival.factura && rival.factura.deuda > 10 && this.azar() < n.bloqueo) return o;
          const patada = dist > ATAQUES.punetazo.alcance * 0.95 || this.azar() < 0.3;
          // Tirarle canicas a Miga es darle de comer.
          const regalo = yo.ficha.canica && rival.ficha.comilona;
          o.patada = patada && !regalo;
          o.punetazo = !o.patada;
          this.descanso = n.pausa * (0.6 + this.azar());
        }
      }
    }
    o.mover = this.mover;
    if (foco && this.inquieto && o.mover === 0) o.mover = Math.sin(foco.t * 7) > 0 ? 1 : -1;
    // Chocolatinas sueltas: valen para los dos.
    const dulce = (yo.averia ?? rival.averia)?.sueltos.find((s) => s.tipo === 1 && s.t > 0.4 && Math.abs(s.x - yo.x) < 3 && Math.abs(s.y - yo.y) < 1.5);
    if (dulce && yo.vida < 90 && !o.punetazo && !o.patada) o.mover = Math.sign(dulce.x - yo.x);
    const galleta = yo.merienda?.galletas.find((g) => Math.abs(g.x - yo.x) < 2.5 && g.y < 3);
    if (galleta && !o.punetazo && !o.patada) o.mover = Math.sign(galleta.x - yo.x);
    return o;
  }
}
