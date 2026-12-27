/** Lo que se ve de los trucos de los personajes 24 al 30. */
import * as THREE from 'three';
import type { Luchador } from './combate';
import { hacerDespertador } from './luego';
import { apoyo, LIMITE, PLATAFORMAS, TABLERO } from './combate';
import { Muneco, dibujo, raices, tinta } from './muneco';
import { cabezaDragon, doble, estrella, hoja, olas, pico, pon as papel, tramoDragon } from './papel';
import { PERSONAJES } from './personajes';
import { figurita } from './trajes';
import { VistaMezcla } from './mezcla-vista';
import { arde, caballo, llama } from './llama';
import { crearMetal, metal } from './metal';
import { letrero, luzDe, Rayo, tubo } from './neon';
import { mascara } from './mascaras';
import { agujero } from './agujero';
import { bocaza, cofre, dentadura, lengua, ojazo, tripas } from './mimico';
import { caraza, petrificar, vibora } from './viboras';
import { bandada, botin, cuervo as pajaro } from './cuervos';
import { ataud, brazoSuelto, brillo as luzMuerta, hueso, lapida, muerto } from './muertos';
import { candado, mundo, puerta, simbolo, COLOR_MUNDO } from './mundos';
import { ancla, fauces, mar, ojazoMar, tentaculo } from './kraken';
import { ala as alaAngel, arpa, balanza, crater, pluma } from './caido';
import { antorcha, ataudGigante, castillo, luna } from './vampiro';
import { espada as espadaViva, mediaLuna, raja } from './tajo';
import { fauceBufon, bomba, cabezota, cajaSorpresa, canon, circo, cuchillo, globo, guante, mazo, ruleta, silla, sonrisa, tarta } from './bufon';
import { finDelJuego, manaza, mandoDorado, tronoReal } from './ciro';
import { realezaDe, payasoDe, aceroDe, angelDe, arca, bichoDe, metalDe, plumasDe, vampiroDe } from './trajes';
import { aranaza, capullo as envoltorio, geoTela, pata, type Seda } from './arana';
import { brazote, casa, coloso, piedra, trasto } from './golem';
import { cascara, dragon as crearDragon } from './dragon';
import { espadon, esqueleto, trono } from './jefe';
import { cabeza, cadena, peluda, zarpa } from './monstruo';
import { cruce, cubos, lamina, plano, ventana } from './cubos';
import { geoLuna, murcielago, noche, ojo, pesadilla as bicho, relojNoche } from './noche';
import { Antifaz, Azogue, Bestia, Calambre, Carrete, Cirio, DonaArana, Dragonazo, Eclipse, Enterrador, Fallo, Golem, Ciro, Bufon, Tajo, SinSol, Caido, Kraken, MilViboras, ReyCuervo, Tresmuertes, JefeFinal, Mimico, Pesadilla, Jaque, Pliegue, Polo, Remiendo, Tiriton, Tramoya, Vidriera, Zarza, type IdTruco } from './trucos';

type Dibujar = (l: Luchador, t: number, ganando: number) => void;

class Taller {
  readonly grupo = new THREE.Group();
  private mats = new Map<number, THREE.Material>();

  pon(padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, borde = true) {
    let m = this.mats.get(color);
    if (!m) this.mats.set(color, m = dibujo(color));
    const malla = new THREE.Mesh(geo, m);
    malla.position.set(x, y, z);
    malla.castShadow = borde;
    if (borde) malla.add(new THREE.Mesh(geo, tinta));
    padre.add(malla);
    return malla;
  }

  luz(padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, opacity = 1, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    padre.add(m);
    return m;
  }

  grupoEn(padre: THREE.Object3D = this.grupo) {
    const g = new THREE.Group();
    padre.add(g);
    return g;
  }

  varios<T>(n: number, f: (i: number) => T) { return Array.from({ length: n }, (_, i) => f(i)); }
}

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const bola = (r: number, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 22, 16).scale(x, y, z);
const cil = (a: number, b: number, h: number, n = 26) => new THREE.CylinderGeometry(a, b, h, n);
const disco = (r: number, h: number, n = 30) => cil(r, r, h, n).rotateX(Math.PI / 2);
const cono = (r: number, h: number, n = 12) => new THREE.ConeGeometry(r, h, n);
const aro = (r: number, g: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, g, 10, 34, arco);
const torno = (ps: [number, number][]) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 26);
const opaco = (m: THREE.Mesh, o: number) => { (m.material as THREE.MeshBasicMaterial).opacity = o; };
const salta = (k: number) => (k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2); // crece pasándose un poco

function carrete(q: Taller, l: Luchador): Dibujar {
  // Foto viva: el rival encogido dentro del marco, y cada golpe la sacude
  const foto = q.grupoEn();
  q.pon(foto, caja(1.15, 1.4, 0.05), 0xfffdf5);
  q.luz(foto, caja(0.95, 1.0, 0.02), 0x59c8d8, 1, 0, 0.12, 0.03);
  q.luz(foto, bola(0.3, 1, 1, 0.05), 0xffe98a, 1, 0.22, 0.35, 0.035);
  let dentro: ReturnType<typeof figurita> | null = null;
  let de = '';
  const mira = q.grupoEn();
  const visor = q.grupoEn();
  for (const [g, w, h, grueso, color] of [[mira, 0.75, 1.15, 0.05, 0xffe14d], [visor, 1.4, 1.35, 0.08, 0xffffff]] as const) {
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      q.luz(g, caja(0.4, grueso, 0.02), color, 1, x * (w - 0.2), y * h);
      q.luz(g, caja(grueso, 0.4, 0.02), color, 1, x * w, y * (h - 0.2));
    }
  }
  const punto = q.luz(visor, bola(0.09, 1, 1, 0.2), 0xff2f3f, 1, 1.15, 1.1);
  const flash = q.luz(q.grupo, new THREE.PlaneGeometry(40, 24), 0xffffff, 0.5);
  const album = q.varios(6, (i) => {
    const g = q.grupoEn();
    q.pon(g, caja(0.62, 0.74, 0.03), 0xfffdf5);
    q.luz(g, caja(0.5, 0.5, 0.01), [0xff8ac4, 0x59c8d8, 0xffd23f, 0x8fe36a, 0xb79aff, 0xff9a5a][i], 1, 0, 0.06, 0.02);
    return g;
  });
  // Cartón de ella misma, con su peana
  const carton = q.grupoEn();
  const yo = q.grupoEn(carton);
  q.pon(yo, caja(0.9, 0.6, 0.05), l.ficha.aspecto.torso, 0, 1.45);
  q.pon(yo, disco(0.22, 0.06), l.ficha.aspecto.traje!.claro, 0, 1.45, 0.03);
  q.pon(yo, disco(0.12, 0.07), 0x2f9fe0, 0, 1.45, 0.04, false);
  q.pon(yo, caja(0.42, 0.75, 0.05), 0x2a2634, 0, 0.8);
  for (const s of [-1, 1]) q.pon(yo, caja(0.1, 0.5, 0.05), l.ficha.aspecto.torso, 0.14 * s, 0.25).rotation.z = 0.16 * s;
  q.pon(carton, caja(0.8, 0.06, 0.4), 0x8a6a4a, 0, 0.03);
  const estallido = q.luz(carton, bola(1.6, 1, 1, 0.1), 0xfffbe0, 0.6, 0, 1, 0.2);
  let sacude = 0;
  let golpes = 0;
  return (m, t, ganando) => {
    const tr = m.truco as Carrete;
    const f = tr.foto;
    foto.visible = mira.visible = f !== null;
    if (f) {
      if (de !== f.e.ficha.id + f.e.ficha.aspecto.torso) {
        dentro?.g.removeFromParent();
        dentro = figurita(f.e.ficha);
        dentro.g.scale.set(0.85, 0.85, 0.3);
        dentro.g.position.set(-0.05, -0.37, 0.1);
        foto.add(dentro.g);
        de = f.e.ficha.id + f.e.ficha.aspecto.torso;
      }
      if (f.golpes !== golpes) sacude = 1;
      golpes = f.golpes;
      sacude *= 0.9;
      const k = Math.min(1, f.t * 5);
      foto.position.set(m.x + m.mira * 1.15, m.y + 1.2 + Math.sin(t * 3) * 0.04, 0.15);
      foto.rotation.set(0, -m.mira * 0.25, Math.sin(t * 60) * sacude * 0.35 + Math.sin(t * 2) * 0.05);
      foto.scale.setScalar(salta(k) * (1 + sacude * 0.15));
      dentro!.brazos.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (0.5 + Math.abs(Math.sin(t * 9)) * 2); });
      mira.position.set(f.e.x, f.e.y + 0.95, 0.6);
      mira.scale.setScalar(1 + sacude * 0.3 + Math.sin(t * 6) * 0.03);
    }
    const c = tr.carton;
    carton.visible = c !== null;
    if (c) {
      carton.position.set(c.x, c.y, 0);
      yo.rotation.set(c.t > 0.45 ? -Math.min(1.5, (c.t - 0.45) * 5) : 0, c.mira * 0.2, 0);
      estallido.visible = c.t > 0.38 && c.t < 0.56;
      estallido.scale.setScalar(0.5 + (c.t - 0.38) * 5);
    }
    const a = tr.album;
    visor.visible = a !== null;
    if (a) {
      visor.position.set(a.x, a.y, 0.8);
      visor.scale.setScalar(a.flash > 0 ? 0.8 : 1.05 + Math.sin(t * 8) * 0.03);
      punto.visible = Math.sin(t * 14) > 0;
    }
    const luz = Math.max(a?.flash ?? 0, ganando >= 0 && ganando % 1.6 > 0.72 && ganando % 1.6 < 0.82 ? 0.2 : 0);
    flash.visible = luz > 0;
    flash.position.set(m.x, m.y + 2, 1.6);
    opaco(flash, luz * 0.9);
    album.forEach((g, i) => {
      g.visible = a !== null ? i < a.n : ganando > i * 0.35;
      const an = i * 1.047 + t * 0.9;
      const [x, y] = [m.x, m.y];
      if (a) g.position.set(x + Math.cos(an) * 1.5, y + 2.4 + Math.sin(an) * 0.5, 0.3 + Math.sin(an) * 0.4);
      else g.position.set(x - 1.7 + i * 0.68, y + 2.5 + Math.sin(t * 2 + i) * 0.1, -0.5);
      g.rotation.z = Math.sin(i * 7 + t) * 0.2;
    });
  };
}

function tramoya(q: Taller): Dibujar {
  // Cruz de marionetista y cinco hilos que bajan del cielo
  const cruces = q.varios(2, () => {
    const g = q.grupoEn();
    q.pon(g, caja(1.7, 0.13, 0.16), 0x9a6238);
    q.pon(g, caja(0.16, 0.13, 1), 0x9a6238);
    for (const x of [-0.8, 0, 0.8]) q.pon(g, bola(0.1), 0xf2c14e, x, 0);
    const manaza = q.grupoEn(g);
    manaza.position.y = 0.22;
    q.pon(manaza, bola(0.34, 1.1, 0.7, 0.8), 0xf4ecff, 0, 0.12);
    q.pon(manaza, cil(0.24, 0.32, 0.4), 0xe0457a, 0, 0.45);
    for (let i = 0; i < 4; i++) q.pon(manaza, new THREE.CapsuleGeometry(0.09, 0.22, 4, 10), 0xf4ecff, -0.28 + i * 0.19, -0.08, 0.2);
    const hilos = q.varios(5, () => q.luz(g, cil(0.014, 0.014, 1, 6), 0xffffff));
    return { g, hilos };
  });
  const puntos = [[-0.42, 1.25], [-0.2, 0.2], [0, 1.95], [0.2, 0.2], [0.42, 1.25]];
  const tiron = q.varios(3, () => q.luz(q.grupo, cil(0.022, 0.022, 1, 6), 0xffe9a0));
  // Focos y rosas al ganar
  const foco = q.luz(q.grupo, cono(1.5, 7, 30), 0xfff3b0, 0.18);
  const rosas = q.varios(9, () => {
    const g = q.grupoEn();
    q.pon(g, bola(0.1), 0xe8344e);
    q.pon(g, cil(0.014, 0.014, 0.32, 6), 0x2f8f4a, 0, -0.2);
    return g;
  });
  return (m, t, ganando) => {
    const tr = m.truco as Tramoya;
    const quienes = tr.hilos ? [tr.hilos.e] : tr.mengua ? tr.mengua.quienes.filter((e) => e.estado !== 'ko') : [];
    cruces.forEach(({ g, hilos }, i) => {
      const e = quienes[i];
      g.visible = e !== undefined;
      if (!e) return;
      const baila = tr.hilos ? Math.sin(t * 16) : Math.sin(t * 3) * 0.3;
      const chico = e.encogido > 0 ? 0.55 : 1;
      const alto = 3.1 * (chico < 1 ? 0.8 : 1);
      g.position.set(e.x + baila * 0.12, e.y + alto + Math.abs(baila) * 0.12, 0.1);
      g.rotation.set(0.15, 0, baila * 0.22);
      hilos.forEach((h, k) => {
        const [x, y] = puntos[k];
        const de = (k - 2) * 0.38;
        const a = x * chico;
        const largo = alto - y * chico;
        h.position.set((de + a) / 2, -largo / 2, 0);
        h.scale.y = Math.hypot(largo, a - de);
        h.rotation.z = -Math.atan2(a - de, -largo) + Math.PI;
      });
    });
    tiron.forEach((h, i) => {
      const p = tr.tirones[i];
      h.visible = p !== undefined;
      if (!p) return;
      const dx = p.e.x - m.x;
      const dy = p.e.y - m.y;
      h.position.set(m.x + dx / 2, m.y + 1.2 + dy / 2, 0.3);
      h.scale.y = Math.max(0.1, Math.hypot(dx, dy));
      h.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    });
    foco.visible = ganando >= 0;
    foco.position.set(m.x, m.y + 3.4, 0);
    rosas.forEach((g, i) => {
      const f = ganando - i * 0.22;
      g.visible = f > 0;
      const k = Math.min(1, f / 0.7);
      g.position.set(m.x - 2 + ((i * 1.7) % 4), m.y + 0.1 + (1 - k) * 4 + Math.sin(k * Math.PI) * 0.8, 0.7 + (i % 3) * 0.25);
      g.rotation.z = 1.4 + (1 - k) * 9;
    });
  };
}

/** Un trasto metálico cualquiera. */
function chatarra(q: Taller, padre: THREE.Object3D, tipo: number) {
  const g = q.grupoEn(padre);
  if (tipo === 0) {
    q.pon(g, aro(0.24, 0.1), 0xb9c2d0);
    for (let i = 0; i < 6; i++) q.pon(g, caja(0.13, 0.13, 0.15), 0xb9c2d0, Math.cos(i * 1.047) * 0.34, Math.sin(i * 1.047) * 0.34).rotation.z = i * 1.047;
  } else if (tipo === 1) {
    q.pon(g, disco(0.36, 0.06), 0x3a3f4c); // sartén
    q.pon(g, disco(0.3, 0.07), 0x22252e, 0, 0, 0.01, false);
    q.pon(g, caja(0.45, 0.09, 0.06), 0x8a5a34, 0.55);
  } else if (tipo === 2) {
    q.pon(g, cil(0.2, 0.2, 0.46), 0xe8344e);
    for (const y of [-0.22, 0.22]) q.pon(g, cil(0.21, 0.21, 0.04), 0xe6ebf2, 0, y);
    q.pon(g, cil(0.205, 0.205, 0.16), 0xfff3df, 0, 0, 0, false);
  } else if (tipo === 3) {
    q.pon(g, caja(0.75, 0.13, 0.08), 0x8a92a6); // llave inglesa
    for (const s of [-1, 1]) q.pon(g, aro(0.13, 0.055, 4.4).rotateZ(s > 0 ? 0.95 : 4.1), 0x8a92a6, 0.42 * s);
  } else if (tipo === 4) {
    q.pon(g, cil(0.17, 0.24, 0.4), 0x3f8fe0); // cubo
    q.pon(g, aro(0.24, 0.02, Math.PI), 0xe6ebf2, 0, 0.18);
  } else {
    q.pon(g, caja(0.34, 0.5, 0.2), 0xf2b632); // tostadora de pie
    for (const x of [-0.07, 0.07]) q.pon(g, caja(0.05, 0.02, 0.21), 0x22252e, x, 0.25, 0, false);
  }
  return g;
}

function polo(q: Taller): Dibujar {
  const piezas = q.varios(4, (i) => chatarra(q, q.grupo, i));
  const ondas = q.varios(3, (i) => q.luz(q.grupo, aro(1, 0.05), [0xe8344e, 0xffffff, 0x2f6fe0][i], 0.8));
  // Bolón: un núcleo erizado de trastos
  const bolon = q.grupoEn();
  q.pon(bolon, bola(0.85), 0x5a6074);
  for (let i = 0; i < 26; i++) {
    const y = 1 - (i / 25) * 2;
    const r = Math.sqrt(1 - y * y);
    const g = chatarra(q, bolon, i % 6);
    const d = new THREE.Vector3(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
    g.position.copy(d).multiplyScalar(0.92);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    g.scale.setScalar(0.85);
  }
  const lineas = q.varios(6, (i) => q.luz(q.grupo, aro(1, 0.025, 1.9), i % 2 ? 0xe8344e : 0x2f6fe0, 0.7));
  return (m, t, ganando) => {
    const tr = m.truco as Polo;
    piezas.forEach((g, i) => {
      const p = tr.piezas.find((x) => x.n === i);
      g.visible = p !== undefined || ganando >= 0;
      if (p) g.position.set(p.x, p.y, 0.25);
      else g.position.set(m.x + Math.cos(t * 3 + i * 1.57) * 1.3, m.y + 1.2 + Math.sin(t * 2 + i) * 0.5, Math.sin(t * 3 + i * 1.57) * 0.9);
      g.rotation.set(t * 4, t * 3 + i, t * 7);
    });
    ondas.forEach((g, i) => {
      const o = tr.onda;
      g.visible = o !== null;
      if (!o) return;
      g.position.set(o.x, o.y + 0.6, 0.3);
      g.scale.setScalar(Math.max(0.1, o.t * 8 - i * 0.35));
      opaco(g, Math.max(0, 1 - o.t / 0.4));
    });
    const b = tr.bola;
    bolon.visible = b !== null;
    if (b) {
      bolon.position.set(b.x, b.y, 0);
      bolon.rotation.set(0.2, 0, b.fase === 'junta' ? t * 5 : -b.dir * b.t * 9);
      bolon.scale.setScalar(b.fase === 'junta' ? 0.15 + salta(Math.min(1, b.t / Polo.JUNTA)) * 0.85 : 1);
    }
    // Líneas de campo mientras atrae
    lineas.forEach((g, i) => {
      g.visible = b?.fase === 'junta' || tr.piezas.some((p) => p.t < 0);
      const f = 1 - ((t * 1.4 + i / 6) % 1);
      g.position.set(m.x, m.y + 1.3, 0.2);
      g.scale.setScalar(0.5 + f * 3);
      g.rotation.z = i % 2 ? 0.6 : Math.PI + 0.6;
      opaco(g, (1 - f) * 0.8);
    });
  };
}

function zarza(q: Taller, l: Luchador): Dibujar {
  const { claro } = l.ficha.aspecto.traje!;
  const { piel, pelo } = l.ficha.aspecto;
  const hoja = (padre: THREE.Object3D, x: number, y: number, giro: number, r = 0.2) => {
    const m = q.pon(padre, bola(r, 1.3, 0.35, 0.6), pelo, x, y);
    m.rotation.z = giro;
    return m;
  };
  const plantas = q.varios(3, (i) => {
    const g = q.grupoEn();
    q.pon(g, bola(0.3, 1, 0.35, 0.8), 0x6a4630, 0, 0.03);
    const cuello = q.grupoEn(g);
    for (let k = 0; k < 5; k++) q.pon(cuello, bola(0.075), pelo, Math.sin(k * 0.9) * 0.07, 0.1 + k * 0.14);
    hoja(cuello, -0.24, 0.24, -0.5);
    hoja(cuello, 0.24, 0.32, 0.5);
    const c = q.grupoEn(cuello);
    c.position.y = 0.95;
    const media = (s: number) => {
      const j = q.grupoEn(c);
      q.pon(j, new THREE.SphereGeometry(0.3, 22, 10, 0, Math.PI * 2, s > 0 ? 0 : Math.PI / 2, Math.PI / 2).scale(1.15, 0.8, 0.9), i % 2 ? claro : piel);
      q.pon(j, cil(0.285, 0.285, 0.012).scale(1.15, 1, 0.9), 0xb02350, 0, s * 0.004, 0, false);
      for (let k = 0; k < 7; k++) q.pon(j, cono(0.035, 0.13, 7).rotateX(s > 0 ? Math.PI : 0), 0xfffbea, Math.cos(-0.5 + k * 0.7) * 0.31, -s * 0.05, Math.sin(-0.5 + k * 0.7) * 0.25);
      return j;
    };
    const [arriba, abajo] = [media(1), media(-1)];
    for (const z of [-0.12, 0.12]) q.pon(arriba, bola(0.07), 0xffffff, 0.02, 0.23, z).add(new THREE.Mesh(bola(0.04), new THREE.MeshBasicMaterial({ color: 0x14101c })).translateX(0.045).translateZ(0.02));
    return { g, cuello, c, arriba, abajo };
  });
  // Liana que sube de golpe
  const liana = q.grupoEn();
  const nudos = q.varios(12, (i) => {
    const g = q.grupoEn(liana);
    q.pon(g, new THREE.CapsuleGeometry(0.085 - i * 0.003, 0.24, 5, 10), pelo);
    if (i % 2) hoja(g, i % 4 === 1 ? 0.22 : -0.22, 0.04, i % 4 === 1 ? 0.4 : -0.4, 0.17);
    else q.pon(g, cono(0.03, 0.12, 7), 0xf3e6c8, 0.1, 0).rotation.z = -1.4;
    return g;
  });
  const flor = q.grupoEn(liana);
  for (let i = 0; i < 6; i++) q.pon(flor, bola(0.12, 1, 0.5, 0.5), claro, Math.cos(i * 1.047) * 0.16, Math.sin(i * 1.047) * 0.16).rotation.z = i * 1.047;
  q.pon(flor, bola(0.09), 0xffd23f, 0, 0, 0.05);
  // Raíces con pinchos y su aviso
  const raices = q.varios(8, (i) => {
    const g = q.grupoEn();
    const aviso = q.luz(g, new THREE.RingGeometry(0.62, 0.8, 30).rotateX(-Math.PI / 2), 0xff5fa2, 0.9, 0, 0.05, 0.1);
    const punta = q.grupoEn(g);
    for (let k = 0; k < 7; k++) {
      const m = q.pon(punta, bola(0.26 - k * 0.032, 1, 1.15, 1), 0x7a4a2a, Math.sin(k * 0.9 + i) * 0.11, k * 0.31);
      if (k < 6) q.pon(m, cono(0.05, 0.2, 7), 0xf3e6c8, k % 2 ? 0.25 : -0.25, 0).rotation.z = k % 2 ? -1.3 : 1.3;
    }
    q.pon(punta, cono(0.09, 0.4, 10), 0xf3e6c8, Math.sin(6.3 + i) * 0.1, 2.2);
    return { g, aviso, punta };
  });
  const prado = q.varios(16, (i) => {
    const g = q.grupoEn();
    q.pon(g, cil(0.02, 0.02, 0.35, 6), pelo, 0, 0.17);
    for (let k = 0; k < 5; k++) q.pon(g, bola(0.07, 1, 1, 0.5), [claro, 0xffd23f, 0x59d8ff, 0xffffff][i % 4], Math.cos(k * 1.257) * 0.08, 0.38 + Math.sin(k * 1.257) * 0.08);
    q.pon(g, bola(0.05), 0xff9a3a, 0, 0.38, 0.04);
    return g;
  });
  return (m, t, ganando) => {
    const tr = m.truco as Zarza;
    plantas.forEach(({ g, cuello, c, arriba, abajo }, i) => {
      const p = tr.plantas[i];
      g.visible = p !== undefined;
      if (!p) return;
      const e = m.objetivo;
      const lado = Math.sign(e.x - p.x) || 1;
      const muerde = p.muerde > 0.8 ? 1 : 0;
      g.position.set(p.x, p.y, 0.15);
      g.scale.setScalar(salta(Math.min(1, p.t * 2.5)) * Math.min(1, (8 - p.t) * 3));
      cuello.rotation.z = Math.sin(t * 2.4 + i) * 0.14 - lado * muerde * 0.75;
      c.rotation.y = lado > 0 ? -0.35 : Math.PI + 0.35;
      const boca = muerde ? 0.05 : 0.3 + Math.sin(t * 6 + i) * 0.2;
      arriba.rotation.z = boca;
      abajo.rotation.z = -boca * 0.8;
    });
    const v = tr.liana;
    liana.visible = v !== null;
    if (v) {
      const k = Math.min(1, v.t / 0.22) * Math.min(1, (1 - v.t) * 4);
      liana.position.set(v.x, v.y, -0.15);
      nudos.forEach((g, i) => { g.position.set(Math.sin(i * 0.8 + t * 3) * 0.17, 0.1 + i * 0.32 * k, Math.cos(i * 0.8) * 0.1); g.rotation.z = Math.cos(i * 0.8) * 0.3; });
      flor.position.set(0, 0.2 + 12 * 0.32 * k, 0);
    }
    const s = tr.selva;
    raices.forEach(({ g, aviso, punta }, i) => {
      const r = s?.raices[i];
      g.visible = r !== undefined;
      if (!r) return;
      g.position.set(r.x, r.y, 0);
      aviso.visible = r.t < Zarza.AVISO;
      aviso.scale.setScalar(1.5 - r.t);
      const k = Math.max(0, r.t - Zarza.AVISO);
      punta.visible = k > 0;
      punta.position.y = -2.4 + salta(Math.min(1, k / 0.12)) * 2.2 - Math.max(0, k - 0.4) * 9;
      punta.rotation.y = r.x;
    });
    prado.forEach((g, i) => {
      const f = s ? s.t - i * 0.07 : ganando - i * 0.09;
      g.visible = f > 0;
      g.position.set(m.x + (i % 2 ? 1 : -1) * (0.4 + i * 0.27), m.y, -0.6 + (i % 3) * 0.5);
      g.scale.setScalar(salta(Math.min(1, Math.max(0, f) * 3)));
      g.rotation.z = Math.sin(t * 3 + i) * 0.2;
    });
  };
}

function jaque(q: Taller, l: Luchador): Dibujar {
  const { claro, oscuro } = l.ficha.aspecto.traje!;
  const oro = 0xd9a227;
  const base: [number, number][] = [[0, 0], [0.42, 0], [0.42, 0.1], [0.34, 0.16], [0.3, 0.22]];
  // Caballo: perfil recortado con grosor
  const caballo = q.grupoEn();
  q.pon(caballo, torno([...base, [0, 0.22]]), oscuro);
  q.pon(caballo, aro(0.36, 0.03).rotateX(Math.PI / 2), oro, 0, 0.17);
  const perfil = new THREE.Shape();
  perfil.moveTo(-0.3, 0);
  perfil.lineTo(0.27, 0);
  perfil.quadraticCurveTo(0.26, 0.28, 0.06, 0.45);
  perfil.lineTo(0.34, 0.42);
  perfil.quadraticCurveTo(0.56, 0.42, 0.55, 0.56);
  perfil.quadraticCurveTo(0.5, 0.68, 0.3, 0.8);
  perfil.lineTo(0.12, 0.96);
  perfil.lineTo(0.05, 1.14);
  perfil.lineTo(-0.05, 0.98);
  perfil.quadraticCurveTo(-0.46, 0.78, -0.3, 0);
  q.pon(caballo, new THREE.ExtrudeGeometry(perfil, { depth: 0.24, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }).translate(0, 0.22, -0.12), oscuro);
  for (const z of [-0.18, 0.18]) q.luz(caballo, bola(0.055), 0xff2f4a, 1, 0.13, 1.0, z);
  for (let i = 0; i < 5; i++) q.pon(caballo, bola(0.09), claro, -0.1 - Math.sin(i * 0.6) * 0.2, 1.2 - i * 0.19);
  const marca = q.luz(q.grupo, new THREE.RingGeometry(0.95, 1.2, 4).rotateX(-Math.PI / 2), 0xff2f4a, 0.8);
  // Peones y la reina
  const pieza = (reina: boolean, color: number) => {
    const g = q.grupoEn();
    if (reina) {
      q.pon(g, torno([[0, 0], [0.55, 0], [0.55, 0.14], [0.4, 0.22], [0.25, 0.7], [0.2, 1.3], [0.34, 1.4], [0.22, 1.48], [0.36, 1.85], [0, 1.8]]), color);
      for (let i = 0; i < 8; i++) q.pon(g, bola(0.07), oro, Math.cos(i * 0.785) * 0.34, 1.9, Math.sin(i * 0.785) * 0.34);
      q.pon(g, bola(0.12), oro, 0, 2);
    } else {
      q.pon(g, torno([...base, [0.17, 0.5], [0.13, 0.66], [0.24, 0.7], [0.14, 0.77], [0, 0.77]]), color);
      q.pon(g, bola(0.23), color, 0, 0.94);
    }
    const alto = reina ? 1.62 : 0.97;
    // Ojos enfadados y piernecitas
    for (const s of [-1, 1]) {
      const o = q.pon(g, bola(0.065, 0.6, 1, 1), 0xffffff, reina ? 0.27 : 0.2, alto, 0.085 * s, false);
      q.pon(o, bola(0.035), 0x14101c, 0.025, 0, 0, false);
      q.pon(g, caja(0.03, 0.03, 0.12), color === claro ? oscuro : claro, reina ? 0.3 : 0.225, alto + 0.08, 0.085 * s, false).rotation.x = -0.5 * s;
    }
    const patas = [-1, 1].map((s) => q.pon(g, bola(0.11, 1.4, 0.7, 0.9), color === claro ? oscuro : claro, 0.05, 0, 0.17 * s));
    return { g, patas };
  };
  const peones = q.varios(7, (i) => pieza(false, i % 2 ? oscuro : claro));
  const reina = pieza(true, l.ficha.aspecto.torso === oscuro ? claro : oscuro);
  // Enroque: dos casillas que se iluminan y se cruzan
  const casillas = [claro, oscuro].map((c) => {
    const g = q.grupoEn();
    q.luz(g, caja(1.3, 0.05, 1.3), c === oscuro ? 0x5a3f8a : 0xfff3c0, 0.95);
    q.luz(g, cil(0.65, 0.65, 3, 4).rotateY(Math.PI / 4), c === oscuro ? 0x7a5cff : 0xfff3c0, 0.3, 0, 1.5);
    return g;
  });
  const suelo = q.varios(16, (i) => q.luz(q.grupo, caja(0.9, 0.03, 0.9), i % 2 ? claro : oscuro, 0.85));
  return (m, t, ganando) => {
    const tr = m.truco as Jaque;
    const c = tr.caballo;
    caballo.visible = marca.visible = c !== null;
    if (c) {
      const k = Math.min(1, c.t / Jaque.SALTO);
      const dir = Math.sign(c.ax - c.x0) || 1;
      caballo.position.set(c.x, c.y + (k < 1 ? 0 : 0), 0.1);
      caballo.rotation.set(0, dir > 0 ? -0.35 : Math.PI + 0.35, (0.5 - k) * 1.3);
      const chafa = k >= 1 ? Math.max(0, 0.15 - (c.t - Jaque.SALTO)) * 2 : 0;
      caballo.scale.set(1.35 + chafa, 1.35 - chafa * 1.6, 1.35);
      marca.position.set(c.ax, c.ay + 0.05, 0.1);
      marca.rotation.y = t * 3;
      marca.scale.setScalar(1.6 - k * 0.6);
    }
    let n = 0;
    for (const { g } of peones) g.visible = false;
    reina.g.visible = false;
    const pinta = (f: ReturnType<typeof pieza>, x: number, y: number, z: number, dir: number, fase: number) => {
      f.g.visible = true;
      const paso = t * 22 + fase;
      f.g.position.set(x, y + 0.08 + Math.abs(Math.sin(paso)) * 0.16, z);
      f.g.rotation.set(0, dir > 0 ? -0.4 : Math.PI + 0.4, Math.sin(paso) * 0.13 - 0.12);
      f.patas.forEach((p, i) => { p.position.x = 0.05 + Math.sin(paso + i * Math.PI) * 0.22; });
    };
    for (const f of tr.peones?.fila ?? []) pinta(f.reina ? reina : peones[n++ % 7], f.x, f.y, 0.1, f.dir, f.x);
    if (ganando >= 0) peones.slice(0, 6).forEach((f, i) => pinta(f, m.x + (i < 3 ? -1 : 1) * (1 + (i % 3) * 0.75), m.y, -0.2, i < 3 ? 1 : -1, i));
    const q2 = tr.enroque;
    casillas.forEach((g, i) => {
      g.visible = q2 !== null;
      if (!q2) return;
      const [x, y] = i ? q2.b : q2.a;
      g.position.set(x, y + 0.03, 0);
      g.scale.set(1, Math.max(0.05, 1 - q2.t / 0.45), 1);
      g.rotation.y = q2.t * 5;
    });
    suelo.forEach((g, i) => {
      g.visible = tr.peones !== null || ganando >= 0;
      g.position.set(m.x + (i - 7.5) * 0.92, m.y + 0.03, -0.9);
      g.scale.setScalar(Math.min(1, Math.max(0.01, ((tr.peones?.t ?? ganando) - Math.abs(i - 7.5) * 0.05) * 5)));
    });
  };
}

function tiriton(q: Taller): Dibujar {
  const nieve = q.grupoEn();
  q.pon(nieve, bola(0.95), 0xf4f9ff);
  for (let i = 0; i < 14; i++) {
    const y = 1 - (i / 13) * 2;
    const r = Math.sqrt(1 - y * y);
    q.pon(nieve, bola(0.2 + (i % 3) * 0.05), i % 2 ? 0xffffff : 0xdcecfa, Math.cos(i * 2.4) * r * 0.86, y * 0.86, Math.sin(i * 2.4) * r * 0.86);
  }
  // Lo que ha ido arrollando: una zanahoria, un esquí y una bota
  q.pon(nieve, cono(0.12, 0.6), 0xff8a2a, 0.75, 0.6, 0.35).rotation.z = -0.9;
  q.pon(nieve, caja(0.2, 1.5, 0.05), 0xe8344e, -0.6, 0.55, 0.55).rotation.z = 0.7;
  q.pon(nieve, caja(0.28, 0.24, 0.5), 0x7a4a34, -0.1, -0.95, 0.2);
  const copo = (padre: THREE.Object3D, r: number, color = 0xffffff) => {
    const g = q.grupoEn(padre);
    for (let i = 0; i < 3; i++) q.luz(g, caja(r * 2, r * 0.24, 0.03), color).rotation.z = i * 1.047;
    for (let i = 0; i < 6; i++) q.luz(g, caja(r * 0.5, r * 0.18, 0.03), color, 1, Math.cos(i * 1.047) * r * 0.75, Math.sin(i * 1.047) * r * 0.75).rotation.z = i * 1.047 + 1.57;
    return g;
  };
  const marcas = q.varios(8, () => copo(q.grupo, 0.13, 0xbfeaff));
  const soplo = q.varios(14, (i) => copo(q.grupo, 0.12 + (i % 3) * 0.05));
  const cubitos = q.varios(2, () => {
    const g = q.grupoEn();
    const hielo = new THREE.Mesh(caja(1.25, 2.15, 1.05), new THREE.MeshStandardMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.42, roughness: 0.05, emissive: 0x4fb0e8, emissiveIntensity: 0.35, depthWrite: false }));
    hielo.position.y = 1.05;
    g.add(hielo);
    for (const [x, y, a, h] of [[-0.35, 1.5, 0.35, 0.6], [-0.2, 1.35, 0.35, 0.35], [0.4, 0.5, 0.35, 0.4]]) q.luz(g, caja(0.06, h, 0.02), 0xffffff, 0.8, x, y, 0.54).rotation.z = -a;
    for (let i = 0; i < 6; i++) q.pon(g, cono(0.09, 0.3 + (i % 2) * 0.12, 7).rotateX(Math.PI), 0xdff4ff, -0.5 + i * 0.2, 0.05 + (i % 2) * 0.03, 0.45);
    return g;
  });
  // Alud: una ola de nieve con cosas dentro
  const alud = q.grupoEn();
  const trozos = q.varios(54, (i) => {
    const m = q.pon(alud, bola(0.42 + (i % 5) * 0.13), i % 3 ? 0xffffff : 0xd3e8fa, 0, 0, 0, i % 2 === 0);
    return m;
  });
  const pinos = q.varios(4, () => {
    const g = q.grupoEn(alud);
    q.pon(g, cil(0.09, 0.12, 0.4), 0x7a4a34, 0, 0.1);
    for (let k = 0; k < 3; k++) q.pon(g, cono(0.52 - k * 0.12, 0.62, 10), 0x2f8f5a, 0, 0.5 + k * 0.36);
    return g;
  });
  const senal = q.grupoEn(alud);
  q.pon(senal, cil(0.05, 0.05, 1.5, 8), 0x8a92a6);
  q.pon(senal, disco(0.5, 0.06, 3), 0xffd23f, 0, 0.9);
  q.pon(senal, caja(0.08, 0.3, 0.08), 0x14101c, 0, 0.95, 0.03, false);
  q.pon(senal, bola(0.05), 0x14101c, 0, 0.7, 0.05, false);
  const nevada = q.varios(24, () => copo(q.grupo, 0.09));
  return (m, t, ganando) => {
    const tr = m.truco as Tiriton;
    const p = tr.piezas[0];
    nieve.visible = p !== undefined;
    if (p) {
      nieve.position.set(p.x, p.y, 0.1);
      nieve.scale.setScalar(p.r);
      nieve.rotation.z = -Math.sign(p.vx) * p.t * 9;
    }
    let n = 0;
    for (const [e, f] of tr.frio) for (let i = 0; i < f.n && n < 8; i++) {
      const g = marcas[n++];
      g.visible = true;
      g.position.set(e.x - (f.n - 1) * 0.16 + i * 0.32, e.y + 2.25, 0.4);
      g.rotation.z = t * 2 + i;
      g.scale.setScalar(1 + Math.sin(t * 9 + i) * 0.12);
    }
    for (; n < 8; n++) marcas[n].visible = false;
    soplo.forEach((g, i) => {
      const s = tr.soplo;
      g.visible = s !== null;
      if (!s) return;
      const an = (i / 14) * Math.PI * 2;
      const r = 0.3 + s.t * 6;
      g.position.set(s.x + Math.cos(an) * r, s.y + 0.35 + Math.abs(Math.sin(i * 2.1)) * 0.6, Math.sin(an) * r * 0.5 + 0.2);
      g.rotation.z = t * 8 + i;
    });
    cubitos.forEach((g, i) => {
      const h = tr.hielos[i];
      g.visible = h !== undefined;
      if (!h) return;
      const nervio = h.dura - h.t < 0.35 ? Math.sin(t * 70) * 0.03 : 0;
      g.position.set(h.e.x + nervio, h.e.y - 0.03, 0);
      g.scale.setScalar(salta(Math.min(1, h.t * 8)));
    });
    const a = tr.alud;
    alud.visible = a !== null && a.t > Tiriton.AVISO * 0.7;
    if (a) {
      alud.position.set(a.x, 0, 0);
      trozos.forEach((g, i) => {
        // Cresta delante, cola detrás; cada bola rueda por dentro
        const f = (i / 54 + t * 0.9) % 1;
        const atras = f * 6.5;
        const alto = Math.max(0.3, 2.5 * Math.exp(-atras * 0.33)) * (0.25 + ((i * 0.37) % 1) * 0.75);
        g.position.set(-a.dir * (atras - 0.7), alto, -0.7 + ((i * 0.61) % 1) * 1.7);
      });
      pinos.forEach((g, i) => { g.position.set(-a.dir * (0.8 + i * 1.2), 1.3 + Math.sin(t * 7 + i * 2) * 0.5 - i * 0.2, 0.3); g.rotation.z = t * 5 * -a.dir + i; });
      senal.position.set(-a.dir * 0.2, 2.2 + Math.sin(t * 9) * 0.2, 0.7);
      senal.rotation.z = Math.sin(t * 8) * 0.6;
    }
    nevada.forEach((g, i) => {
      g.visible = ganando >= 0 || (a !== null && a.t < Tiriton.AVISO);
      const f = (t * 0.45 + i / 24) % 1;
      g.position.set(m.x - 4 + ((i * 2.37) % 8), m.y + 5.5 - f * 5.5, -0.8 + (i % 4) * 0.5);
      g.rotation.z = t * 2 + i;
    });
  };
}

function remiendo(q: Taller): Dibujar {
  // Cosas prestadas: campana, timón, despertador, guante de boxeo, tetera y puerta
  const cosas = q.varios(6, (i) => {
    const g = q.grupoEn();
    if (i === 0) {
      q.pon(g, torno([[0.4, -0.35], [0.42, -0.28], [0.3, -0.1], [0.24, 0.25], [0, 0.36]]), 0xd9a227);
      q.pon(g, bola(0.09), 0x8a5a1a, 0, -0.38);
    } else if (i === 1) {
      q.pon(g, aro(0.32, 0.05), 0x8a5a34);
      for (let k = 0; k < 4; k++) q.pon(g, new THREE.CapsuleGeometry(0.03, 0.86, 4, 8), 0xb9793f).rotation.z = k * 0.785;
    } else if (i === 2) {
      const r = hacerDespertador(0xff7a2f);
      r.minutos.rotation.z = 0.8;
      g.add(r.grupo);
    } else if (i === 3) {
      q.pon(g, bola(0.33, 1.1, 1, 0.9), 0xe8344e);
      q.pon(g, bola(0.14), 0xe8344e, 0.08, 0.26, 0.12);
      q.pon(g, cil(0.2, 0.24, 0.2).rotateZ(Math.PI / 2), 0xffffff, -0.38);
    } else if (i === 4) {
      q.pon(g, bola(0.32, 1, 0.85, 1), 0x7fc8b8);
      q.pon(g, cono(0.09, 0.38), 0x7fc8b8, 0.4, 0.08).rotation.z = -0.9;
      q.pon(g, aro(0.16, 0.035), 0x7fc8b8, -0.36, 0.02);
      q.pon(g, bola(0.07), 0xe0457a, 0, 0.3);
    } else {
      q.pon(g, caja(0.55, 0.85, 0.08), 0x9a3a2a);
      for (const y of [-0.2, 0.2]) q.pon(g, caja(0.36, 0.28, 0.09), 0xb8553f, 0, y);
      q.pon(g, bola(0.05), 0xf2c14e, 0.2, 0, 0.07);
    }
    return g;
  });
  const tiras = q.varios(12, (i) => q.pon(q.grupo, new THREE.TorusGeometry(0.42 + (i % 4) * 0.2, 0.075, 6, 26, 2.4).rotateX(Math.PI / 2), [0xe0457a, 0xf2b632, 0x35b8c9, 0x8fd14f, 0x7a5cff, 0xff7a3a][i % 6]));
  // La estampida: los demás, repetidos hasta ser veintinueve
  const amigos = PERSONAJES.filter((p) => p.id !== 'remiendo').sort(() => Math.random() - 0.5);
  const tropa = Array.from({ length: 29 }, (_, i) => amigos[i % amigos.length]).map((p) => {
    const f = figurita(p);
    f.g.scale.setScalar(1.25 * (p.aspecto.tamano ?? 1));
    q.grupo.add(f.g);
    return f;
  });
  const polvo = q.varios(12, () => q.luz(q.grupo, bola(0.4), 0xe8dccb, 0.5));
  return (m, t, ganando) => {
    const tr = m.truco as Remiendo;
    for (const g of cosas) g.visible = false;
    for (const p of tr.piezas) if (p.t >= 0) {
      const g = cosas[p.n];
      g.visible = true;
      g.position.set(p.x, p.y, 0.25);
      g.rotation.set(0.3, 0.4, -Math.sign(p.vx) * t * 9);
      g.scale.setScalar(1.15);
    }
    tiras.forEach((g, i) => {
      g.visible = tr.tornado !== null;
      g.position.set(m.x + Math.sin(t * 20 + i) * 0.08, m.y + 0.15 + i * 0.16, 0);
      g.rotation.set(Math.sin(i * 3) * 0.2, t * -26 + i * 1.7, 0);
      g.scale.setScalar(0.65 + i * 0.05);
    });
    const v = tr.tropa;
    const punta = tr.cabeza;
    tropa.forEach((f, i) => {
      const corre = v !== null;
      f.g.visible = corre || ganando > 0.2 + i * 0.03;
      if (!f.g.visible) return;
      const paso = t * (corre ? 17 : 8) + i * 1.9;
      if (v) {
        const x = punta - v.dir * ((i * Remiendo.LARGO) / 29 + 0.4);
        f.g.visible = Math.abs(x) < LIMITE + 3;
        f.g.position.set(x, Math.abs(Math.sin(paso)) * 0.35, -0.8 + (i % 4) * 0.55);
        f.g.rotation.set(0, v.dir * 1.15, 0);
      } else {
        const fila = i % 2;
        f.g.position.set(m.x + (i - 14) * 0.42, m.y + Math.abs(Math.sin(paso)) * 0.45, -1.3 - fila * 0.7);
        f.g.rotation.set(0, 0, Math.sin(paso) * 0.12);
      }
      f.patas.forEach((p, k) => { p.rotation.x = Math.sin(paso + k * Math.PI) * (corre ? 1 : 0.3); });
      f.brazos.forEach((b, k) => { b.rotation.x = corre ? -Math.sin(paso + k * Math.PI) * 1.1 : 0; b.rotation.z = corre ? 0 : (k ? 1 : -1) * (2.5 + Math.sin(paso) * 0.4); });
    });
    polvo.forEach((g, i) => {
      g.visible = v !== null && v.t > 0.8;
      if (!v) return;
      const f = (t * 2 + i / 12) % 1;
      g.position.set(punta - v.dir * (i * 1.4 + f), 0.2 + f * 0.7, 0.9);
      g.scale.setScalar(0.4 + f);
      opaco(g, 0.45 * (1 - f));
    });
  };
}

/** Una Vidriera de un palmo: mismos cristales, mismos plomos. */
function vidrierita(q: Taller, tinte: number[]) {
  const g = q.grupoEn();
  const cristal = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x: number, y: number, z = 0) => {
    const m = q.luz(padre, geo, color, 1, x, y, z);
    m.add(new THREE.Mesh(geo, tinta));
    return m;
  };
  cristal(g, new THREE.OctahedronGeometry(0.2).scale(0.9, 1.35, 0.6), tinte[1], 0, 0.52);
  cristal(g, cono(0.24, 0.34, 6), tinte[4], 0, 0.32);
  cristal(g, new THREE.IcosahedronGeometry(0.17, 0), 0xdff4ff, 0, 0.88);
  for (let i = 0; i < 5; i++) {
    const a = (i / 4 - 0.5) * 2.6;
    cristal(g, new THREE.OctahedronGeometry(0.06).scale(0.8, 2.1, 0.5), tinte[i], Math.sin(a) * 0.27, 0.92 + Math.cos(a) * 0.27, -0.03).rotation.z = -a;
  }
  for (const s of [-1, 1]) q.luz(g, bola(0.032, 1, 1.3, 0.6), 0x14101c, 1, 0.065 * s, 0.88, 0.15);
  const [patas, brazos] = [0.12, 0.2].map((x, k) => [-1, 1].map((s) => {
    const p = q.grupoEn(g);
    p.position.set(x * s, k ? 0.62 : 0.26, 0);
    cristal(p, new THREE.OctahedronGeometry(0.065).scale(0.8, k ? 2.4 : 2.1, 0.8), tinte[k ? 0 : 3], 0, -0.13);
    return p;
  }));
  return { g, patas, brazos };
}

function vidriera(q: Taller, l: Luchador): Dibujar {
  const tinte = l.ficha.aspecto.tinte!;
  const RAYOS = [0xff3b4a, 0x4fb4ff, 0xffd42e];
  const trozo = (i: number) => (i % 3 ? new THREE.TetrahedronGeometry(0.13 + (i % 4) * 0.03) : new THREE.OctahedronGeometry(0.12 + (i % 3) * 0.03)).scale(1, 1.4, 0.45);
  const trozos = q.varios(46, (i) => {
    const m = q.luz(q.grupo, trozo(i), tinte[i % 6]);
    m.add(new THREE.Mesh(m.geometry, tinta));
    return m;
  });
  const luces = q.varios(6, (i) => q.luz(q.grupo, new THREE.CircleGeometry(0.3 + (i % 3) * 0.08, 5).rotateX(-Math.PI / 2), tinte[i], 0.5));
  const rayo = q.grupoEn();
  const capas = [[0.42, 0.35], [0.24, 0.7], [0.09, 1]].map(([r, o]) => q.luz(rayo, cil(r, r, 1, 16).rotateZ(Math.PI / 2).translate(0.5, 0, 0), 0xffffff, o));
  const foco = q.luz(q.grupo, new THREE.OctahedronGeometry(0.4), 0xffffff, 0.85);
  const chispas = q.varios(14, (i) => q.luz(rayo, new THREE.OctahedronGeometry(0.09 + (i % 3) * 0.04), 0xffffff));
  const arcos = q.varios(4, () => {
    const g = q.grupoEn();
    [0, 1, 2, 3, 4].forEach((i) => q.luz(g, new THREE.RingGeometry(0.72 + i * 0.09, 0.83 + i * 0.09, 28, 1, -1.15, 2.3), tinte[i], 0.85));
    return g;
  });
  const peques = q.varios(Vidriera.PEQUES, (i) => vidrierita(q, tinte.map((_, k) => tinte[(k + i) % 6])));
  // Al ganar: el sol la atraviesa y dibuja a su lado una vidriera con su cara
  const sol = q.grupoEn();
  const haz = q.luz(sol, new THREE.CylinderGeometry(0.28, 0.75, 7, 28, 1, true).translate(0, 3.5, 0), 0xfff0b0, 0.3, 0, 1.2, 0);
  const abanico = tinte.map((c, i) => q.luz(sol, new THREE.PlaneGeometry(1, 0.16 + (i % 2) * 0.05).translate(0.5, 0, 0), c, 0.5));
  const roseton = q.grupoEn(sol);
  const petalos = q.varios(24, (i) => {
    const fuera = i >= 12;
    const a = (i % 12) * (Math.PI / 6);
    return q.luz(roseton, new THREE.RingGeometry(fuera ? 1.52 : 0.98, fuera ? 2.1 : 1.46, 5, 1, a + 0.03, Math.PI / 6 - 0.06), tinte[(i + (fuera ? 2 : 0)) % 6], 0.9, 0, 0, 0.012);
  });
  q.luz(roseton, new THREE.CircleGeometry(2.18, 40), 0x1a1626);
  q.luz(roseton, new THREE.CircleGeometry(0.93, 32), 0x2f7bf0, 1, 0, 0, 0.014);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.9;
    q.luz(roseton, new THREE.CircleGeometry(0.17, 3).scale(0.6, 1.6, 1).rotateZ(-a), tinte[(i + 2) % 6], 1, Math.sin(a) * 0.66, 0.02 + Math.cos(a) * 0.66, 0.02);
  }
  q.luz(roseton, new THREE.CircleGeometry(0.48, 8).scale(0.88, 1.05, 1), 0xdff4ff, 1, 0, -0.06, 0.022);
  for (const s of [-1, 1]) q.luz(roseton, new THREE.CircleGeometry(0.1, 16).scale(1, 0.62, 1).rotateZ(0.25 * s), 0x14101c, 1, 0.18 * s, 0, 0.03);
  q.luz(roseton, new THREE.RingGeometry(0.13, 0.17, 16, 1, Math.PI + 0.4, Math.PI - 0.8), 0xf0304e, 1, 0, -0.16, 0.03);

  return (m, t, ganando) => {
    const tr = m.truco as Vidriera;
    const r = tr.rayo;
    const tira = r !== null && r.t >= Vidriera.CARGA;
    foco.visible = r !== null;
    rayo.visible = tira;
    if (r) {
      const k = Math.min(1, r.t / Vidriera.CARGA);
      foco.position.set(r.x + r.dir * 0.45, r.y, 0.35);
      foco.scale.setScalar(tira ? Math.max(0.05, 1.5 - (r.t - Vidriera.CARGA) * 2.6) : k * 0.9 + Math.sin(t * 50) * 0.1);
      foco.rotation.set(t * 9, t * 7, 0);
      (foco.material as THREE.MeshBasicMaterial).color.setHex(RAYOS[r.color]);
      const f = Math.max(0, 1 - (r.t - Vidriera.CARGA) / 0.53);
      rayo.position.set(r.x + r.dir * 0.45, r.y, 0.3);
      rayo.scale.x = r.dir;
      capas.forEach((c, i) => {
        c.scale.set(Vidriera.LARGO, f * (1 + Math.sin(t * 60 + i) * 0.1), f);
        (c.material as THREE.MeshBasicMaterial).color.setHex(i === 2 ? 0xffffff : RAYOS[r.color]);
      });
      chispas.forEach((c, i) => {
        c.position.set(((i * 0.93 + t * 14) % Vidriera.LARGO), Math.sin(t * 13 + i * 2.1) * 0.55, Math.cos(t * 13 + i * 2.1) * 0.3);
        c.rotation.set(t * 8 + i, t * 6, 0);
        c.scale.setScalar(f);
        (c.material as THREE.MeshBasicMaterial).color.setHex(i % 2 ? RAYOS[r.color] : 0xffffff);
      });
    }
    arcos.forEach((g, i) => {
      const a = tr.arcos[i];
      g.visible = a !== undefined;
      if (!a) return;
      const f = 1 - a.t / 0.95;
      g.position.set(a.x - a.dir * 0.6, a.y, 0.25);
      g.scale.set(a.dir * salta(Math.min(1, a.t * 7)), 1.25 * salta(Math.min(1, a.t * 7)), 1);
      g.children.forEach((c) => opaco(c as THREE.Mesh, 0.85 * f));
    });
    // Trozos: al romperse vuelan de un sitio a otro; con las grietas, van a por quien pegó
    const { roto, mil, vuelta } = tr;
    trozos.forEach((g, i) => {
      const a = i * 2.399;
      const alto = ((i * 0.618) % 1) * 2;
      let e = 1;
      if (mil && mil.t < Vidriera.MENTIRA + 0.3) {
        // Se desparrama por el suelo y, de los trozos, salen las pequeñas
        const k = Math.min(1, mil.t * 2.2);
        const lejos = 0.4 + (i % 7) * 0.42;
        g.position.set(mil.x + Math.cos(a) * lejos * k, m.y + Math.max(0.08, alto * (1 - k * k) + Math.sin(k * Math.PI) * 0.8), Math.sin(a) * 0.9 * k + 0.1);
        e = mil.t > Vidriera.MENTIRA ? 1 - (mil.t - Vidriera.MENTIRA) / 0.3 : 1;
      } else if (mil && mil.t > Vidriera.JUNTA) {
        const k = Math.min(1, (mil.t - Vidriera.JUNTA) / 0.6);
        g.position.set(mil.x + Math.cos(a + k * 5) * 2.4 * (1 - k), mil.y + alto, Math.sin(a + k * 5) * 1.4 * (1 - k));
      } else if (roto) {
        const k = Math.max(0, Math.min(1, roto.t / 0.36 * 1.35 - (i % 10) * 0.035));
        const abre = Math.sin(k * Math.PI);
        g.position.set(roto.de[0] + (roto.a[0] - roto.de[0]) * k, roto.de[1] + (roto.a[1] - roto.de[1]) * k + alto + Math.sin(a) * abre * 0.8, Math.cos(a) * abre * 0.9);
      } else if (vuelta && i < 30) {
        g.position.set(vuelta.x + Math.cos(a + t * 9) * 0.55, vuelta.y + Math.sin(a * 1.7 + t * 9) * 0.65, 0.3 + Math.sin(a) * 0.3);
        e = 1.15;
      } else e = 0;
      g.visible = e > 0.01;
      g.scale.setScalar(Math.max(0.01, e));
      g.rotation.set(t * 7 + i, t * 5 + i * 2, i);
    });
    // Los colores que pinta en el suelo al andar
    luces.forEach((g, i) => {
      g.visible = m.enSuelo && !tr.deshecha && ganando < 0;
      const a = i * 1.047 + t * 0.7;
      g.position.set(m.x + Math.cos(a) * 0.75, m.y + 0.03 + i * 0.002, 0.15 + Math.sin(a) * 0.5);
      g.rotation.y = a;
      opaco(g, 0.42 + Math.sin(t * 3 + i) * 0.12);
    });
    peques.forEach((f, i) => {
      const p = mil?.peques[i];
      f.g.visible = p !== undefined && p.t > 0;
      if (!p || !mil) return;
      const corre = Math.abs(p.vx) > 0.5;
      const paso = t * 19 + i * 1.7;
      const k = salta(Math.min(1, p.t * 5)) * Math.max(0.05, 1 - Math.max(0, mil.t - Vidriera.JUNTA - 0.25) * 3);
      f.g.scale.setScalar(1.15 * k);
      f.g.position.set(p.x, p.y + (corre && p.fuera <= 0 ? Math.abs(Math.sin(paso)) * 0.1 : 0), 0.15 + ((i % 3) - 1) * 0.4);
      f.g.rotation.set(0, p.mira * 0.85, p.fuera > 0 ? t * 16 : 0);
      f.patas.forEach((c, n) => { c.rotation.x = corre ? Math.sin(paso + n * Math.PI) : 0; });
      const golpe = Math.max(0, p.espera - 0.72) * 4;
      f.brazos.forEach((c, n) => { c.rotation.x = n ? -1.2 - golpe : -0.7 + Math.sin(paso) * 0.4; });
    });
    sol.visible = ganando > 0.25;
    if (sol.visible) {
      const k = ganando - 0.25;
      sol.position.set(m.x, m.y, 0);
      // Siempre hacia el centro del campo, que es donde hay sitio
      const lado = m.x > 0 ? -1 : 1;
      const abre = Math.min(1, k * 3);
      haz.scale.set(abre, 1, abre);
      haz.rotation.z = lado * 0.6;
      opaco(haz, 0.28 + Math.sin(t * 2.5) * 0.05);
      roseton.position.set(lado * 2.7, 2, -0.9);
      abanico.forEach((g, i) => {
        // De su pecho al rosetón, un rayo de cada color
        const y = (i - 2.5) * 0.52;
        g.position.set(0, 1.3, -0.35);
        g.rotation.z = Math.atan2(0.7 + y, lado * 2.6);
        g.scale.x = Math.hypot(2.6, 0.7 + y) * Math.max(0.01, Math.min(1, (k - 0.15) * 4));
        opaco(g, 0.42 + Math.sin(t * 4 + i) * 0.12);
      });
      roseton.scale.setScalar(0.82 * salta(Math.max(0.01, Math.min(1, (k - 0.25) * 2))));
      petalos.forEach((p, i) => { p.visible = k > 0.5 + i * 0.03; opaco(p, 0.8 + Math.sin(t * 3 + i * 0.9) * 0.2); });
    }
  };
}

function pliegue(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const h = { blanco: a.torso, rojo: a.pelo, oro: a.traje!.claro, tinta: a.traje!.oscuro };
  // Grulla mirando a +x
  const grulla = q.grupoEn();
  papel(grulla, new THREE.OctahedronGeometry(0.34).scale(1.5, 0.75, 0.7), h.blanco);
  papel(grulla, hoja([[0.3, 0], [0.62, 0.72], [0.74, 0.7], [0.55, 0.05]], 0.05), h.blanco, 0, 0, -0.02);
  papel(grulla, hoja([[0.6, 0.62], [0.68, 0.8], [1.02, 0.6]], 0.05), h.rojo, 0, 0, -0.02);
  papel(grulla, hoja([[-0.3, 0], [-1.05, 0.62], [-0.55, -0.08]], 0.04), h.rojo, 0, 0, -0.02);
  const alas = [-1, 1].map((s) => {
    const g = q.grupoEn(grulla);
    g.position.set(0, 0.1, 0.08 * s);
    const ala = q.grupoEn(g);
    ala.rotation.x = (Math.PI / 2) * s;
    papel(ala, hoja([[0.36, 0], [-0.05, 1.45], [-0.42, 0]]), h.blanco);
    papel(ala, hoja([[-0.12, 0], [-0.1, 1.5], [-0.62, 0.35], [-0.42, 0]]), h.rojo, 0, 0, 0.02);
    for (const y of [0.25, 0.5]) olas(ala, h.oro, -0.3, y, 0.04, 0.08);
    return g;
  });
  const ninja = q.grupoEn();
  estrella(ninja, h, 1.05);
  const estela = q.luz(ninja, new THREE.RingGeometry(0.6, 1.08, 34), 0xffffff, 0.3, 0, 0, -0.06);
  // El campo doblado en acordeón entre los dos
  const TRAMOS = 12;
  const fuelle = q.varios(TRAMOS, (i) => {
    const g = q.grupoEn();
    papel(g, new THREE.BoxGeometry(1, 3.6, 0.03).translate(0, 1.8, 0), i % 2 ? h.rojo : h.blanco);
    if (i % 2) for (let k = 0; k < 5; k++) for (const x of [-0.24, 0.24]) olas(g, h.oro, x + (k % 2 ? 0.12 : -0.12), 0.4 + k * 0.65, 0.03, 0.19);
    return g;
  });
  const tajo = q.grupoEn();
  q.luz(tajo, new THREE.RingGeometry(1.15, 1.5, 30, 1, -1.2, 2.4), 0xffffff, 0.95);
  q.luz(tajo, new THREE.RingGeometry(1.02, 1.15, 30, 1, -1, 2), h.rojo, 0.95);
  // Dragón
  const N = 17;
  const dragon = q.grupoEn();
  const cabeza = cabezaDragon(dragon, h);
  const cuerpo = q.varios(N, (i) => tramoDragon(dragon, h, i, N));
  const pliego = q.grupoEn();
  doble(pliego, [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]], h, 0, 0, 0, 1.05);
  for (const giro of [Math.PI / 4, -Math.PI / 4, 0, Math.PI / 2]) q.luz(pliego, caja(giro % 1.57 ? 3 : 2.2, 0.02, 0.01), 0xb9b0a0, 1, 0, 0, 0.035).rotation.z = giro;
  const bolita = q.grupoEn();
  papel(bolita, (() => {
    const g = new THREE.IcosahedronGeometry(0.62, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // El mismo vértice sale en varias caras: el bulto depende solo de dónde está
      const k = 0.86 + 0.16 * Math.sin(p.getX(i) * 13 + p.getY(i) * 17 + p.getZ(i) * 11);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  })(), h.blanco);
  for (let i = 0; i < 6; i++) papel(bolita, new THREE.TetrahedronGeometry(0.2), h.rojo, Math.sin(i * 2.4) * 0.48, Math.cos(i * 1.7) * 0.45, Math.cos(i * 2.4) * 0.45).rotation.set(i, i * 2, 0);
  // Al ganar: un cuadradito que se abre en flor
  const cuadrado = q.grupoEn();
  doble(cuadrado, [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]], h);
  const flor = q.grupoEn();
  const petalos = [[12, 2.5, 0.62], [10, 1.85, 0.55], [8, 1.25, 0.45]].flatMap(([n, largo, ancho], capa) => q.varios(n, (i) => {
    const eje = q.grupoEn(flor);
    eje.rotation.z = (i / n) * Math.PI * 2 + capa * 0.2;
    eje.position.z = capa * 0.12;
    const g = q.grupoEn(eje);
    for (const s of [-1, 1]) papel(g, hoja([[0, 0.1], [ancho * 0.72 * s, largo * 0.62], [0, largo]]), (i + capa) % 2 ? (s > 0 ? h.blanco : 0xe9e0d0) : (s > 0 ? h.rojo : new THREE.Color(h.rojo).multiplyScalar(0.8).getHex())).rotation.y = -0.35 * s;
    if ((i + capa) % 2 === 0) olas(g, h.oro, 0, largo * 0.6, 0.12, 0.13);
    return { g, capa };
  }));
  papel(flor, pico(0.5, 0.5, 0.1).rotateX(Math.PI / 2), h.oro, 0, 0, 0.3);
  let mira = 1;

  return (m, t, ganando) => {
    const tr = m.truco as Pliegue;
    const f = ganando < 0 ? tr.forma : '';
    grulla.visible = f === 'grulla';
    if (grulla.visible) {
      if (Math.abs(m.vx) > 0.5) mira = Math.sign(m.vx);
      const cae = tr.picado !== null;
      grulla.position.set(m.x, m.y + 0.95, 0.1);
      grulla.rotation.set(0.25, mira > 0 ? -0.35 : Math.PI + 0.35, cae ? -1 : Math.sin(t * 3) * 0.08);
      alas.forEach((g, i) => { g.rotation.x = (i ? -1 : 1) * (cae ? -1.15 : -0.15 + Math.sin(t * 9) * 0.6); });
    }
    ninja.visible = f === 'estrella';
    if (ninja.visible) {
      ninja.position.set(m.x, m.y + 0.95, 0.15);
      ninja.rotation.set(0, m.mira * 0.3, -m.mira * t * 32);
      opaco(estela, 0.22 + Math.sin(t * 40) * 0.08);
    }
    const d = tr.doblez;
    const ancho = d ? Math.abs(d.e.x - m.x) : 0;
    fuelle.forEach((g, i) => {
      g.visible = d !== null && ganando < 0;
      if (!d) return;
      // Se levanta del suelo y se cierra; cada tramo se inclina lo justo para caber
      const sube = salta(Math.min(1, d.t / 0.24));
      const largo = d.ancho / TRAMOS;
      const cabe = Math.min(1, ancho / d.ancho) * (1 - 0.12 * Math.min(1, d.t * 4));
      const an = Math.acos(Math.max(0.03, cabe));
      const s = i % 2 ? 1 : -1;
      g.position.set(m.x + d.dir * (i + 0.5) * largo * cabe, Math.min(m.y, d.y), -0.75);
      g.rotation.set(0, an * s, 0);
      g.scale.set(largo, Math.max(0.01, sube) * (1 + Math.abs(m.y - d.y) * 0.25), 1);
    });
    tajo.visible = tr.corte !== null;
    if (tr.corte) {
      const k = tr.corte.t / 0.35;
      tajo.position.set(tr.corte.x - tr.corte.dir * 0.9, tr.corte.y, 0.4);
      tajo.scale.set(tr.corte.dir * (0.8 + k * 0.4), 0.8 + k * 0.4, 1);
      tajo.rotation.z = (0.9 - k * 1.6) * tr.corte.dir;
      tajo.children.forEach((c) => opaco(c as THREE.Mesh, 0.95 * (1 - k)));
    }
    const g = tr.dragon;
    dragon.visible = g !== null;
    pliego.visible = g !== null && g.fase === 'abre' && g.t < 0.6;
    bolita.visible = g !== null && (g.fase === 'bola' || g.fase === 'lanza');
    if (g) {
      if (g.fase === 'abre') {
        const k = g.t / 0.6;
        pliego.position.set(g.x, g.y + 0.2, 0.2);
        pliego.rotation.set(k * 5, k * 7, k * 2);
        pliego.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, k) * Math.PI) * 1.2));
      }
      const nace = g.fase === 'abre' ? Math.max(0.01, Math.min(1, (g.t - 0.25) * 2.2)) : 1;
      const punto = (i: number) => g.rastro[Math.min(g.rastro.length - 1, i)] ?? g;
      const poner = (o: THREE.Object3D, i: number, e: number) => {
        const [p, antes] = [punto(i), punto(i + 2)];
        const [dx, dy] = [p.x - antes.x, p.y - antes.y];
        o.position.set(p.x, p.y + Math.sin(t * 9 - i * 0.25) * 0.1, p.z + 0.1);
        const an = Math.hypot(dx, dy) > 0.01 ? Math.atan2(dy, dx) : g.a;
        o.rotation.set(0, 0, an);
        o.scale.set(e, Math.cos(an) < 0 ? -e : e, e);
      };
      poner(cabeza.g, 0, 1.25 * nace);
      cabeza.boca.rotation.z = -0.25 - Math.max(0, Math.sin(t * 10)) * 0.3;
      cuerpo.forEach((c, i) => poner(c, 3 + i * 2, 1.2 * nace));
      if (bolita.visible) {
        bolita.position.set(g.px, g.py + 0.95, 0.1);
        const k = g.fase === 'bola' ? Math.min(1, g.t * 3) : 1;
        bolita.scale.setScalar(1.75 - 0.75 * k + (g.fase === 'bola' ? Math.sin(t * 45) * 0.07 : 0));
        bolita.rotation.set(t * 5, 0, g.fase === 'lanza' ? -Math.sign(g.vx) * g.t * 16 : Math.sin(t * 30) * 0.3);
      }
    }
    cuadrado.visible = ganando > 0.35 && ganando < 1.15;
    if (cuadrado.visible) {
      cuadrado.position.set(m.x, m.y + 1.1, 0.2);
      cuadrado.rotation.set(0, 0, ganando * 5);
      cuadrado.scale.setScalar(1 + Math.max(0, ganando - 0.9) * Math.sin(t * 60) * 0.8);
    }
    flor.visible = ganando > 1.1;
    if (flor.visible) {
      const k = salta(Math.min(1, (ganando - 1.1) * 2));
      flor.position.set(m.x, m.y + 1.45, -0.75);
      flor.rotation.z = Math.sin(t * 0.8) * 0.12;
      flor.scale.setScalar(Math.max(0.01, k));
      petalos.forEach(({ g: p, capa }) => { p.rotation.x = 1.3 * (1 - k) + 0.1 + capa * 0.16 + Math.sin(t * 2 + capa) * 0.05; });
    }
  };
}

function cirio(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [cera, oro, fuego] = [a.torso, a.traje!.claro, a.pelo];
  const gota = (g: THREE.Object3D, r: number, y: number, n: number, largo: number) => {
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + 0.4;
      const h = largo * (0.4 + ((i * 0.618) % 1));
      q.pon(g, new THREE.CapsuleGeometry(r * 0.22, h, 4, 8), cera, Math.sin(an) * r * 0.95, y - h / 2, Math.cos(an) * r * 0.95);
    }
  };
  const vela = (padre: THREE.Object3D, r: number, h: number) => {
    const g = q.grupoEn(padre);
    q.pon(g, cil(r, r * 1.1, h, 18), cera, 0, h / 2);
    gota(g, r, h, 6, h * 0.45);
    q.pon(g, bola(r * 1.7, 1, 0.2, 1), cera, 0, 0.03);
    q.luz(g, cil(0.014, 0.014, 0.1, 6), 0x14101c, 1, 0, h + 0.04);
    return { g, fuego: llama(g, fuego, r * 0.85, 0, h + 0.05) };
  };
  const pequenas = q.varios(6, () => {
    const v = vela(q.grupo, 0.16, 0.42);
    const halo = q.luz(v.g, new THREE.CircleGeometry(0.75, 28).rotateX(-Math.PI / 2), fuego, 0.25, 0, 0.02, 0);
    const humo = q.varios(3, (i) => q.luz(v.g, bola(0.09 + i * 0.03), 0xb8bdd0, 0.5));
    return { ...v, halo, humo };
  });
  const fila = q.varios(Cirio.FILA, (i) => vela(q.grupo, 0.2, 0.75 + (i % 3) * 0.28));
  const huellas = q.varios(12, () => ({ f: llama(q.grupo, fuego, 0.13), t: 9, x: 0, y: 0 }));
  let ultima = 0;
  let cual = 0;
  const estelas = q.varios(4, () => {
    const g = q.grupoEn();
    [[0.75, 1.02, 0.55], [0.85, 0.97, 1]].forEach(([r1, r2, o], i) => q.luz(g, new THREE.RingGeometry(r1, r2, 30, 1, -1.15, 2.3), i ? 0xffffff : fuego, o));
    const f = q.varios(6, (i) => { const an = -1 + i * 0.4; return llama(g, fuego, 0.13, Math.cos(an) * 0.9, Math.sin(an) * 0.9, 0); });
    return { g, f };
  });
  const chorro = q.varios(24, (i) => q.pon(q.grupo, bola(0.17 + (i % 4) * 0.035), i % 5 ? cera : a.pantalon));
  // Cera ya fría encima del rival: se le ve la forma, y chorrea
  const estatuas = q.varios(3, () => {
    const g = q.grupoEn();
    q.pon(g, torno([[0.62, 0], [0.55, 0.12], [0.42, 0.5], [0.5, 0.95], [0.47, 1.25], [0.33, 1.42], [0.36, 1.65], [0.28, 1.92], [0, 2.03]]), cera);
    gota(g, 0.45, 1.3, 9, 0.5);
    gota(g, 0.34, 1.85, 7, 0.3);
    for (const s of [-1, 1]) q.pon(g, bola(0.055, 1, 1.3, 0.5), 0x3a2f2a, 0.12 * s, 1.68, 0.33, false);
    q.pon(g, bola(0.075, 1, 1.35, 0.5), 0x3a2f2a, 0, 1.5, 0.33, false);
    return g;
  });
  const trozos = q.varios(14, (i) => q.pon(q.grupo, new THREE.TetrahedronGeometry(0.13 + (i % 3) * 0.05), cera));
  const antes = new Map<Luchador, [number, number]>();
  let rotura = { t: 9, x: 0, y: 0 };
  const volutas = q.varios(16, (i) => q.luz(q.grupo, bola(0.17 + (i % 4) * 0.06), i % 3 ? 0x8d93b0 : 0x5a5f7d, 0.6));
  // Ulti
  const noche = q.luz(q.grupo, new THREE.PlaneGeometry(90, 50), 0x050a22, 0.5);
  const mil = q.varios(34, (i) => vela(q.grupo, 0.11 + (i % 3) * 0.025, 0.4 + (i % 4) * 0.1));
  const corcel = caballo(q.grupo, fuego);
  const rastro = q.varios(9, () => llama(q.grupo, fuego, 0.32));
  // Al ganar: espada clavada y corona de fuego
  const clavada = q.grupoEn();
  q.pon(clavada, cil(0.07, 0.03, 1.05, 4), cera, 0, 0.5);
  q.pon(clavada, caja(0.42, 0.06, 0.08), oro, 0, 1.06);
  q.pon(clavada, cil(0.035, 0.035, 0.24), 0x2a2233, 0, 1.2);
  q.pon(clavada, bola(0.06), oro, 0, 1.35);
  const filo = q.varios(3, (i) => llama(clavada, fuego, 0.13, 0, 0.1 + i * 0.27));
  const corona = q.grupoEn();
  q.luz(corona, aro(0.62, 0.06).rotateX(Math.PI / 2), oro);
  const puntas = q.varios(11, (i) => {
    const an = (i / 11) * Math.PI * 2;
    return llama(corona, i % 2 ? fuego : 0xff9a2e, i % 2 ? 0.27 : 0.2, Math.sin(an) * 0.62, 0, Math.cos(an) * 0.62);
  });

  return (m, t, ganando) => {
    const tr = m.truco as Cirio;
    pequenas.forEach(({ g, fuego: f, halo, humo }, i) => {
      const v = tr.velas[i];
      g.visible = v !== undefined;
      if (!v) return;
      g.position.set(v.x, v.y, 0.55);
      g.scale.setScalar(salta(Math.min(1, v.t * 4)) * (v.apagada > 0.6 ? Math.max(0.01, 1 - (v.apagada - 0.6) / 0.3) : 1));
      f.visible = halo.visible = v.apagada < 0;
      arde(f, t);
      opaco(halo, 0.2 + Math.sin(t * 7 + i) * 0.05);
      humo.forEach((h, k) => {
        h.visible = v.apagada >= 0;
        h.position.set(Math.sin(t * 5 + k * 2) * 0.08, 0.6 + k * 0.2 + v.apagada, 0);
        opaco(h, Math.max(0, 0.6 - v.apagada * 0.7));
      });
    });
    const f = tr.fila;
    fila.forEach(({ g, fuego: ll }, i) => {
      const nace = f ? f.t - i * 0.07 : -1;
      const x = f ? f.x + f.dir * i * Cirio.PASO_FILA : 0;
      g.visible = f !== null && nace > 0 && Math.abs(x) < LIMITE;
      if (!f || !g.visible) return;
      g.position.set(x, f.y, 0.05);
      g.scale.set(1, Math.max(0.01, salta(Math.min(1, nace * 9)) * Math.min(1, (1.1 - f.t) * 5)), 1);
      arde(ll, t, 1 + Math.max(0, 0.3 - nace) * 5);
    });
    // Huellas de fuego
    if (m.enSuelo && Math.abs(m.vx) > 1 && Math.abs(m.x - ultima) > 0.55 && !tr.carga) {
      ultima = m.x;
      Object.assign(huellas[cual = (cual + 1) % huellas.length], { t: 0, x: m.x, y: m.y });
    }
    huellas.forEach((h, i) => {
      h.t += 1 / 60;
      h.f.visible = h.t < 1.1;
      h.f.position.set(h.x, h.y, i % 2 ? 0.14 : -0.1);
      arde(h.f, t, Math.max(0.01, 1 - h.t / 1.1));
    });
    estelas.forEach(({ g, f: fs }, i) => {
      const e = tr.estelas[i];
      g.visible = e !== undefined;
      if (!e) return;
      const k = 1 - e.t / 0.7;
      g.position.set(e.x - e.dir * 0.6, e.y, 0.3);
      g.scale.set(e.dir * salta(Math.min(1, e.t * 10)), salta(Math.min(1, e.t * 10)), 1);
      opaco(g.children[0] as THREE.Mesh, 0.55 * k);
      opaco(g.children[1] as THREE.Mesh, k);
      (g.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.transparent = true;
      fs.forEach((x) => arde(x, t, 0.3 + k));
    });
    const c = tr.chorro;
    chorro.forEach((g, i) => {
      g.visible = c !== null && c.t > Cirio.PREPARA;
      if (!c || !g.visible) return;
      const k = ((i / chorro.length) + t * 1.7) % 1;
      const queda = Math.min(1, (0.85 - c.t) * 5);
      g.position.set(c.x + c.dir * (0.6 + k * c.largo), c.y + Math.sin(k * 9 + t * 12) * 0.09 - k * k * 0.25, 0.2 + Math.sin(i * 2.4) * 0.12);
      g.scale.set((1.5 + k) * queda, (0.8 + k * 0.7) * queda, queda);
    });
    for (const [e, [x, y]] of antes) if (!tr.estatuas.some((s) => s.e === e)) {
      antes.delete(e);
      rotura = { t: 0, x, y };
    }
    estatuas.forEach((g, i) => {
      const s = tr.estatuas[i];
      g.visible = s !== undefined;
      if (!s) return;
      antes.set(s.e, [s.e.x, s.e.y]);
      const k = salta(Math.min(1, (2.2 - s.queda) * 6));
      g.position.set(s.e.x + (s.queda < 0.6 ? Math.sin(t * 60) * 0.03 : 0), s.e.y, 0.05);
      g.rotation.y = -m.mira * 0.4;
      g.scale.set(1.12, 1.12 * Math.max(0.05, k), 1.12);
    });
    rotura.t += 1 / 60;
    trozos.forEach((g, i) => {
      g.visible = rotura.t < 0.7;
      const an = i * 2.4;
      g.position.set(rotura.x + Math.cos(an) * rotura.t * 5, rotura.y + 1 + ((i % 5) - 1) * rotura.t * 2.4 - rotura.t * rotura.t * 8, 0.3 + Math.sin(an) * rotura.t * 2);
      g.rotation.set(t * 9 + i, t * 7, 0);
      g.scale.setScalar(Math.max(0.01, 1 - rotura.t));
    });
    const h = tr.humo;
    volutas.forEach((g, i) => {
      g.visible = h !== null;
      if (!h) return;
      const k = h.cae ? 1 : Math.max(0, Math.min(1, (h.t / 0.32) * 1.5 - i * 0.035));
      g.position.set(h.de[0] + (h.a[0] - h.de[0]) * k + Math.sin(i * 2 + t * 8) * 0.22, h.de[1] + 0.2 + (i / 16) * 1.5 * (1 - k) + (h.a[1] + 0.8 - h.de[1]) * k + Math.sin(k * Math.PI) * 0.6, 0.15 + Math.cos(i * 2) * 0.2);
      opaco(g, h.cae ? Math.max(0, 0.5 - h.t * 1.5) : 0.6);
    });
    // Mil velas: se hace de noche, se encienden, las sopla y sale el caballo
    const u = tr.carga;
    noche.visible = u !== null;
    if (u) {
      noche.position.set(m.x, 6, -2.4);
      opaco(noche, u.fase === 'noche' ? Math.min(0.82, u.t * 2) : u.fase === 'sopla' ? 0.82 : 0.6);
    }
    mil.forEach(({ g, fuego: ll }, i) => {
      g.visible = u !== null && u.fase !== 'galopa';
      if (!u || !g.visible) return;
      const nace = u.fase === 'noche' ? Math.min(1, Math.max(0, u.t * 3 - i * 0.05)) : 1;
      const an = i * 2.399;
      const [x, y] = [m.x + Math.cos(an) * (1.4 + Math.sqrt(i) * 1.05), m.y + 2.6 + Math.sin(an) * (0.6 + Math.sqrt(i) * 0.42)];
      const k = u.fase === 'sopla' ? Math.min(1, u.t / Cirio.SOPLA) ** 2 : 0;
      g.position.set(x, y + Math.sin(t * 2 + i) * 0.12, -1.2 + (i % 3) * 0.3);
      g.scale.setScalar(Math.max(0.01, nace * (1 - k * 0.7)));
      // La llama se suelta de la vela y vuela hacia él
      ll.position.set(((m.x - x) * k) / Math.max(0.3, 1 - k * 0.7), 0.6 + ((m.y + 0.6 - y) * k) / Math.max(0.3, 1 - k * 0.7), 0);
      arde(ll, t, 1 + k * 2.2);
    });
    corcel.g.visible = u?.fase === 'galopa';
    rastro.forEach((g, i) => {
      g.visible = corcel.g.visible;
      if (!u) return;
      g.position.set(u.x - u.dir * (1.3 + i * 0.5), u.y + 0.2 + Math.abs(Math.sin(i * 2 + t * 9)) * 0.9, 0);
      arde(g, t, Math.max(0.05, 1.25 - i * 0.12));
      g.rotation.z = u.dir * 1.1;
    });
    if (u && corcel.g.visible) {
      const e = salta(Math.min(1, u.t * 6));
      corcel.g.position.set(u.x, u.y + Math.abs(Math.sin(t * 15)) * 0.14, 0.02);
      corcel.g.scale.set(u.dir * e * 1.1, e * 1.1, e * 1.1);
      corcel.anima(t);
    }
    clavada.visible = corona.visible = ganando >= 0;
    if (ganando >= 0) {
      const k = salta(Math.min(1, ganando * 4));
      clavada.position.set(m.x - 0.85, m.y - 0.12 + (1 - k) * 1.5, 0.45);
      filo.forEach((x) => arde(x, t));
      const z = salta(Math.max(0, Math.min(1, (ganando - 0.5) * 1.6)));
      corona.visible = ganando > 0.5;
      corona.position.set(m.x, m.y + 2.5 + Math.sin(t * 2) * 0.05, 0);
      corona.rotation.set(0.22, t * 1.4, 0);
      corona.scale.setScalar(Math.max(0.01, z * 1.15));
      puntas.forEach((x) => arde(x, t));
    }
  };
}

function azogue(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [plata, noche] = [metal(a.torso), metal(a.pantalon)];
  const echa = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, mat: THREE.Material = plata) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, tinta));
    padre.add(m);
    return m;
  };
  // Copias del rival: una igualita y otra de plata
  const copias = new Map<string, { ficha: Luchador['ficha']; m: Muneco }>();
  const copia = (de: Luchador, dePlata: boolean) => {
    const clave = `${l.enemigos.indexOf(de)}${dePlata}`;
    let c = copias.get(clave);
    if (c && c.ficha !== de.ficha) { c.m.raiz.removeFromParent(); c.m.liberar(); c = undefined; }
    if (!c) {
      copias.set(clave, c = { ficha: de.ficha, m: new Muneco(de.ficha.formas?.[0] ?? de.ficha) });
      if (dePlata) {
        const suya = crearMetal(a.torso);
        c.m.raiz.traverse((x) => { if (x instanceof THREE.Mesh && x.material !== tinta) x.material = suya; });
      }
      c.m.raiz.visible = false;
      q.grupo.add(c.m.raiz);
    }
    return c.m;
  };
  const LIMPIO = { vx: 0, vy: 0, enSuelo: true, estado: 'libre', t: 0, bloqueando: false, sellado: 0, alReves: 0, transparente: 0, humo: 0, arrugado: 0, dobleces: 0, encogido: 0, eco: null, cinta: null, patadas: [], rebobina: null };
  const mueve = (m: Muneco, de: Luchador, como: Partial<Luchador>) => {
    m.actualizar(Object.assign(Object.create(de), LIMPIO, como) as Luchador, 1 / 60);
    m.raiz.visible = true;
  };
  const charco = q.grupoEn();
  echa(charco, bola(0.75, 1, 0.09, 0.6), 0, 0.04);
  const bultos = q.varios(5, (i) => echa(charco, bola(0.2 - i * 0.02, 1.3, 0.75, 1), 0, 0.05, 0, i % 2 ? noche : plata));
  const salpica = q.varios(6, (i) => echa(charco, bola(0.045 + (i % 3) * 0.015)));
  const pinchos = q.varios(2, () => {
    const g = q.grupoEn();
    echa(g, bola(0.95, 1, 0.05, 0.5), 0, 0.03);
    const ps = q.varios(9, (i) => {
      const eje = q.grupoEn(g);
      const k = i - 4;
      eje.position.set(k * 0.2, 0, Math.sin(i * 2.4) * 0.22);
      eje.rotation.z = -k * 0.11;
      const alto = 1.75 - Math.abs(k) * 0.24 + (i % 2) * 0.2;
      echa(eje, cono(0.11, alto, 14), 0, alto / 2, 0, i % 3 === 1 ? noche : plata);
      return eje;
    });
    return { g, ps };
  });
  /** Espejo de cuerpo entero con marco de gotas. */
  const hacerEspejo = (ancho: number) => {
    const g = q.grupoEn();
    echa(g, disco(1, 0.09, 40).scale(ancho, 1.25, 1), 0, 1.3, 0, noche);
    echa(g, disco(0.88, 0.1, 40).scale(ancho, 1.27, 1), 0, 1.3, 0.02);
    q.luz(g, new THREE.PlaneGeometry(0.16, 1.9), 0xffffff, 0.4, -0.25 * ancho, 1.35, 0.085).rotation.z = -0.35;
    q.luz(g, new THREE.PlaneGeometry(0.06, 1.6), 0xffffff, 0.4, 0, 1.3, 0.085).rotation.z = -0.35;
    for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; echa(g, bola(0.09 + (i % 2) * 0.04), Math.sin(an) * ancho, 1.3 + Math.cos(an) * 1.25, 0, i % 2 ? plata : noche); }
    echa(g, bola(0.55, 1, 0.14, 0.7), 0, 0.04);
    return g;
  };
  const espejo = hacerEspejo(0.72);
  const grande = hacerEspejo(0.85);
  const rajas = q.varios(9, (i) => {
    const m = q.luz(grande, caja(0.03, 1.05, 0.01), 0x14101c, 1, 0, 1.3, 0.1);
    m.geometry.translate(0, 0.5, 0);
    m.rotation.z = i * 0.7 + Math.sin(i * 5) * 0.2;
    return m;
  });
  const trozos = q.varios(26, (i) => echa(q.grupo, new THREE.TetrahedronGeometry(0.1 + (i % 4) * 0.045).scale(1, 1.5, 0.4), 0, 0, 0, i % 3 ? plata : noche));
  let rotura = { t: 9, x: 0, y: 0 };
  const lluvia = q.varios(38, (i) => echa(q.grupo, new THREE.SphereGeometry(0.075 + (i % 4) * 0.025, 12, 10).scale(0.75, 1.7, 0.75), 0, 0, 0, i % 4 ? plata : noche));
  const golpe = q.varios(9, (i) => q.luz(q.grupo, new THREE.OctahedronGeometry(0.2 - i * 0.014), i % 2 ? 0xffffff : 0xb9c4ff));
  // Las dos vidas, cruzándose
  const vidas = [0x6cff8a, 0xff4a5a].map((c) => q.varios(8, (i) => q.luz(q.grupo, bola(0.2 - i * 0.02), c, 1 - i * 0.1)));
  let antes = 0;
  let calienta = false;

  return (m, t, ganando) => {
    const tr = m.truco as Azogue;
    // Se preparan antes de empezar a pelear, para que no dé un tirón a mitad
    if (!calienta) { calienta = true; copia(m.objetivo, false); copia(m.objetivo, true); }
    for (const { m: c } of copias.values()) c.raiz.visible = false;
    const f = ganando < 0 ? tr.forma : '';
    charco.visible = f === 'charco';
    if (charco.visible) {
      charco.position.set(m.x, m.y, 0.1);
      const v = m.vx * 0.09;
      charco.scale.set(1 + Math.abs(v) * 0.7, 1, 1);
      bultos.forEach((b, i) => { b.position.set(Math.sin(t * 5 + i * 1.3) * 0.36 - v * i * 0.25, 0.05 + Math.sin(t * 9 + i * 2) * 0.05, Math.cos(t * 4 + i * 2) * 0.16); });
      salpica.forEach((b, i) => { const k = (t * 2.2 + i / 6) % 1; b.position.set(Math.sin(i * 2.4) * (0.3 + k * 0.6) - v * k, Math.sin(k * Math.PI) * 0.45, Math.cos(i * 2.4) * 0.3); });
    }
    pinchos.forEach(({ g, ps }, i) => {
      const p = tr.pinchos[i];
      g.visible = p !== undefined;
      if (!p) return;
      g.position.set(p.x, p.y, 0.1);
      const sale = p.t < Azogue.BROTA ? 0.06 + Math.sin(t * 50) * 0.02 : salta(Math.min(1, (p.t - Azogue.BROTA) * 12)) * Math.min(1, (0.75 - p.t) * 7);
      ps.forEach((x, k) => x.scale.set(1, Math.max(0.01, sale * (1 + Math.sin(k * 3) * 0.1)), 1));
    });
    const e = tr.espejo;
    espejo.visible = e !== null && e.roto < 0.05;
    if (e) {
      if (e.roto && rotura.t > 0.6) rotura = { t: 0, x: e.x, y: e.y };
      const k = salta(Math.min(1, e.t * 6)) * Math.min(1, Math.max(0.01, (Azogue.DURA_ESPEJO + 0.2 - e.t) * 6));
      espejo.position.set(e.x, e.y, 0.35);
      espejo.rotation.y = e.dir * 0.75;
      espejo.scale.set(1, Math.max(0.01, k), 1);
    }
    const r = tr.reflejo;
    if (r) mueve(copia(r.e, true), r.e, { x: r.x, y: r.y, mira: r.dir, vx: r.pego ? 0 : r.dir * 7, estado: r.pego && r.t < 1.85 ? 'patada' : 'libre', t: r.pego ? 0.24 : 0 });
    const v = tr.devuelve;
    golpe.forEach((g, i) => {
      g.visible = v !== null;
      if (!v) return;
      g.position.set(v.x + (tr.espejo ? (tr.espejo.x - v.x) * i * 0.09 : 0), v.y + Math.sin(t * 30 + i) * 0.12, 0.4);
      g.rotation.set(t * 12 + i, t * 9, 0);
    });
    const w = tr.gotas;
    lluvia.forEach((g, i) => {
      g.visible = w !== null;
      if (!w) return;
      // Sube en chorro, cruza y cae en fila
      const f1 = (i / lluvia.length);
      const k = Math.min(1, Math.max(0, w.t / 0.5 * 1.45 - f1 * 0.45));
      const x = w.de[0] + (w.a[0] - w.de[0]) * Math.min(1, k * (0.55 + f1 * 0.45) + k * k * (0.45 - f1 * 0.45));
      g.position.set(x + Math.sin(i * 2.4) * 0.25, w.de[1] + (w.a[1] - w.de[1]) * k + 0.4 + Math.sin(k * Math.PI) * (2 + (i % 5) * 0.25), 0.1 + Math.cos(i * 2.4) * 0.35);
      g.scale.setScalar(1 + (i % 3) * 0.2);
    });
    // Ulti: se vuelve el rival, se miran al espejo, se rompe y las vidas se cruzan
    const c = tr.cambio;
    if (c && f === 'copia') mueve(copia(c.e, false), c.e, { x: m.x, y: m.y, mira: m.mira, vx: c.fase === 'agarra' ? m.mira * 7 : 0, truco: c.e.truco } as Partial<Luchador>);
    else if (c && c.fase === 'copia') {
      const metalica = copia(c.e, true);
      mueve(metalica, c.e, { x: m.x, y: m.y, mira: m.mira });
      metalica.raiz.scale.multiplyScalar(Math.max(0.01, c.t / 0.45));
    }
    grande.visible = c?.fase === 'mira';
    if (c && grande.visible) {
      const k = salta(Math.min(1, c.t * 4));
      grande.position.set(c.x, c.y, -0.75);
      grande.scale.set(1.5 * k, 1.3 * k, 1);
      const raja = Math.max(0, (c.t - 0.75) / (Azogue.MIRA - 0.75));
      rajas.forEach((g, i) => { g.scale.y = Math.max(0.001, Math.min(1, raja * 2 - i * 0.1)); });
      grande.position.x += raja > 0 ? Math.sin(t * 70) * 0.03 : 0;
    }
    if (c?.fase === 'rompe' && c.t < antes) rotura = { t: 0, x: c.x, y: c.y };
    antes = c?.fase === 'rompe' ? c.t : 9;
    vidas.forEach((bolas, n) => bolas.forEach((g, i) => {
      g.visible = c?.fase === 'rompe';
      if (!c) return;
      const k = Math.max(0, Math.min(1, c.t / 0.45 - i * 0.04));
      const s = m.mira * (n ? -1 : 1);
      g.position.set(c.x + s * (0.95 - 1.9 * k), c.y + 1.1 + Math.sin(k * Math.PI) * (n ? 1.5 : 0.6), 0.6);
    }));
    // Al ganar: estatua de plata del que ha perdido, y la rompe de un toque
    if (ganando >= 0.2 && ganando < 1.7) {
      const de = m.enemigos[0];
      const g = copia(de, true);
      mueve(g, de, { x: m.x + 1.15, y: m.y, mira: -1 });
      const k = salta(Math.min(1, (ganando - 0.2) * 2));
      g.raiz.scale.y *= Math.max(0.01, k);
      if (ganando > 1.35) g.raiz.position.x += Math.sin(t * 70) * 0.03;
    }
    if (ganando >= 1.7 && rotura.t > 0.9 && ganando < 1.8) rotura = { t: 0, x: m.x + 1.15, y: m.y };
    rotura.t += 1 / 60;
    trozos.forEach((g, i) => {
      g.visible = rotura.t < 0.9;
      const an = i * 2.4;
      const k = rotura.t;
      g.position.set(rotura.x + Math.cos(an) * (0.3 + k * (2.5 + (i % 4))), Math.max(rotura.y + 0.05, rotura.y + 0.3 + ((i * 0.618) % 1) * 2 + (i % 3) * k * 2.5 - k * k * 7), 0.2 + Math.sin(an) * k * 1.8);
      g.rotation.set(t * 8 + i, t * 6, i);
      g.scale.setScalar(Math.max(0.01, 1.2 - k));
    });
  };
}

function calambre(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [AZUL, ROSA, ORO] = [a.torso, a.pelo, a.traje!.claro];
  const [azul, rosa, oro] = [luzDe(AZUL), luzDe(ROSA), luzDe(ORO)];
  // Puño de cartel de feria
  const puno = q.grupoEn();
  q.luz(puno, caja(0.95, 0.9, 0.02), a.piel, 0.55, 0.1, 0, -0.02);
  tubo(puno, [[-0.4, 0.3], [-0.1, 0.42], [0.35, 0.44], [0.56, 0.3], [0.52, 0.12], [0.58, 0], [0.52, -0.14], [0.54, -0.3], [0.3, -0.43], [-0.1, -0.4], [-0.4, -0.28]], rosa, 0.055, true);
  for (const y of [0.2, 0, -0.2]) tubo(puno, [[0.05, y], [0.3, y + 0.02], [0.52, y]], rosa, 0.04, false, 0.5, false);
  tubo(puno, [[-0.12, 0.3], [0.1, 0.12], [0.02, -0.16], [-0.18, -0.05]], oro, 0.045);
  for (let i = 0; i < 3; i++) tubo(puno, [[-0.6, 0.28 - i * 0.28], [-0.95 - (i % 2) * 0.2, 0.28 - i * 0.28]], azul, 0.045);
  // Silueta de la patada
  const siluetas = q.varios(3, () => {
    const g = q.grupoEn();
    const cara = q.varios(9, (i) => [Math.sin(i * 0.698) * 0.24 - 0.18, 1.62 + Math.cos(i * 0.698) * 0.26]);
    tubo(g, cara, azul, 0.045, true);
    tubo(g, [[-0.05, 1.32], [-0.32, 1.28], [-0.3, 0.86], [0, 0.84], [0.12, 1.2]], azul, 0.045, true);
    tubo(g, [[0, 0.95], [0.5, 1.12], [1.05, 1.32], [1.12, 1.18], [0.5, 0.9], [0.02, 0.82]], rosa, 0.045, true);
    tubo(g, [[-0.22, 0.86], [-0.2, 0.45], [-0.32, 0.03], [-0.08, 0.03], [-0.05, 0.84]], rosa, 0.045, true);
    tubo(g, [[-0.28, 1.24], [-0.62, 1.05], [-0.5, 0.82]], oro, 0.045);
    return g;
  });
  const rotulos = q.varios(3, () => Calambre.PALABRAS.map((p, i) => letrero(q.grupo, p, [ORO, AZUL, ROSA][i], 1.15)));
  const muro = q.grupoEn();
  q.luz(muro, caja(0.3, 3.2, 1.6), a.piel, 0.4, 0, 1.6);
  for (let i = 0; i < 4; i++) tubo(muro, [[0, 0.05, -0.75 + i * 0.5], [0, 1.6, -0.75 + i * 0.5], [0, 3.15, -0.75 + i * 0.5]], i % 2 ? rosa : azul, 0.06);
  for (const y of [0.1, 1.1, 2.1, 3.1]) tubo(muro, [[0, y, -0.75], [0, y, 0], [0, y, 0.75]], azul, 0.05, false, 0.5, false);
  const chispa = new Rayo(q.grupo, oro, 8, 0.035);
  const caidos = q.varios(3, () => [new Rayo(q.grupo, oro, 11, 0.09), new Rayo(q.grupo, azul, 11, 0.045)]);
  const marca = q.luz(q.grupo, new THREE.RingGeometry(0.7, 0.95, 34).rotateX(-Math.PI / 2), ROSA, 0.8);
  const bums = q.varios(4, () => {
    const g = q.grupoEn();
    const estrella = q.varios(16, (i) => { const an = (i / 16) * Math.PI * 2; const r = i % 2 ? 0.62 : 1.2; return [Math.sin(an) * r, Math.cos(an) * r]; });
    tubo(g, estrella, oro, 0.07, true, 0.02);
    tubo(g, estrella.map(([x, y]) => [x * 0.6, y * 0.6]), rosa, 0.06, true, 0.02);
    return g;
  });
  // Viaje por el cable
  const hilo = q.pon(q.grupo, caja(1, 0.045, 0.045), a.traje!.oscuro);
  const corriente = new Rayo(q.grupo, azul, 7, 0.06);
  const bombilla = q.luz(q.grupo, bola(0.24), 0xffffff);
  bombilla.add(new THREE.Mesh(bola(0.42), azul.halo));
  // R-O-T-O sobre la cabeza
  const roto = q.varios(4, (i) => [letrero(q.grupo, 'ROTO'[i], 0x5a5270, 0.42), letrero(q.grupo, 'ROTO'[i], i % 2 ? ORO : ROSA, 0.42)]);
  const aura = q.varios(3, (i) => new Rayo(q.grupo, [azul, rosa, oro][i], 5, 0.03));
  // Ulti: se va la luz y baja el cartel
  const noche = q.luz(q.grupo, new THREE.PlaneGeometry(90, 50), 0x06040f, 0.5);
  const cartel = q.grupoEn();
  q.pon(cartel, caja(6.4, 2.9, 0.16), a.traje!.oscuro, 0, 0, -0.14);
  tubo(cartel, [[-3.1, -1.35], [-3.1, 1.35], [3.1, 1.35], [3.1, -1.35]], azul, 0.07, true, 0.06);
  letrero(cartel, 'PROHIBIDO', ROSA, 1.15).position.set(0.75, 0.62, 0.05);
  const normas = (['SALTAR', 'PEGAR', 'PARARSE'] as const).map((n) => {
    const m = letrero(cartel, n, ORO, 1.35);
    m.position.set(0.75, -0.55, 0.05);
    return { n, m };
  });
  const senal = q.grupoEn(cartel);
  senal.position.set(-2.35, 0, 0.05);
  tubo(senal, q.varios(14, (i) => [Math.sin(i * 0.4488) * 0.55, Math.cos(i * 0.4488) * 0.55]), rosa, 0.075, true);
  tubo(senal, [[-0.37, 0.37], [0, 0], [0.37, -0.37]], rosa, 0.075);
  for (const s of [-1, 1]) q.pon(cartel, cil(0.04, 0.04, 9), a.traje!.oscuro, 2.4 * s, 5.9, -0.14);
  // Al ganar: su nombre con bombillas
  const fama = q.grupoEn();
  const nombre = letrero(fama, l.ficha.nombre.toUpperCase(), ROSA, 1.7);
  const [w, h] = [nombre.userData.ancho / 2 + 0.25, 1.05];
  q.pon(fama, caja(w * 2, h * 2, 0.16), a.traje!.oscuro, 0, 0, -0.16);
  tubo(fama, [[-w, -h], [-w, h], [w, h], [w, -h]], azul, 0.07, true, 0.06);
  const bombillas = q.varios(30, (i) => {
    const vuelta = (i / 30) * (4 * w + 4 * h);
    const [x, y] = vuelta < 2 * w ? [-w + vuelta, h] : vuelta < 2 * w + 2 * h ? [w, h - (vuelta - 2 * w)] : vuelta < 4 * w + 2 * h ? [w - (vuelta - 2 * w - 2 * h), -h] : [-w, -h + (vuelta - 4 * w - 2 * h)];
    return q.luz(fama, bola(0.11), ORO, 1, x * 1.05, y * 1.14, 0.05);
  });
  const flecha = q.grupoEn(fama);
  tubo(flecha, [[-0.45, 0.5], [0.45, 0.5], [0.45, 0], [0.85, 0], [0, -0.75], [-0.85, 0], [-0.45, 0]], oro, 0.075, true, 0.02);
  flecha.position.set(0, -h - 0.95, 0);
  flecha.scale.setScalar(0.62);

  return (m, t, ganando) => {
    const tr = m.truco as Calambre;
    puno.visible = m.estado === 'punetazo' && ganando < 0;
    if (puno.visible) {
      const k = salta(Math.min(1, m.t * 9));
      puno.position.set(m.x + m.mira * (0.7 + k * 0.75), m.y + 1.25, 0.35);
      puno.scale.set(m.mira * k, k, 1);
    }
    siluetas.forEach((g, i) => {
      const s = tr.siluetas[i];
      g.visible = s !== undefined && (s.t < 1.9 || Math.sin(t * 60) > 0);
      if (!s) return;
      g.position.set(s.x, s.y, 0.1);
      g.scale.set(s.mira * 1.08, 1.08, 1);
    });
    muro.visible = marca.visible = false;
    chispa.apaga();
    rotulos.forEach((trio, i) => {
      const p = tr.palabras[i];
      trio.forEach((r, k) => { r.visible = p !== undefined && p.tipo === k; });
      if (!p) return;
      const r = trio[p.tipo];
      const listo = p.t >= Calambre.ESCRIBE;
      const k = Math.min(1, p.t / Calambre.ESCRIBE);
      const alto = p.tipo === 0 ? 1.1 : p.tipo === 1 ? 2 : 2.7;
      r.position.set(p.x, p.y + alto, 0.6);
      r.scale.setScalar(listo && p.tipo === 1 ? 0.72 : listo ? 1 + (p.t - Calambre.ESCRIBE) * 4 : 0.6 + 0.4 * k);
      opaco(r, listo && p.tipo !== 1 ? Math.max(0, 1 - (p.t - Calambre.ESCRIBE) * 3) : k < 1 && Math.sin(t * 60) < -0.3 ? 0.35 : 1);
      if (!listo) chispa.entre(m.x + m.mira * 0.3, m.y + 1.9, p.x + Math.sin(t * 30) * 0.6, p.y + alto, t, 0.5);
      if (p.tipo === 2 && !listo) { marca.visible = true; marca.position.set(p.x, p.y + 0.04, 0); marca.scale.setScalar(1.3 - k * 0.3); }
      if (p.tipo === 1 && listo) {
        muro.visible = p.t < Calambre.ESCRIBE + Calambre.DURA_MURO - 0.6 || Math.sin(t * 50) > 0;
        muro.position.set(p.x, p.y, 0);
        muro.rotation.y = 0.35;
        muro.scale.y = salta(Math.min(1, (p.t - Calambre.ESCRIBE) * 6));
      }
    });
    caidos.forEach((dos, i) => {
      const r = tr.rayos[i];
      if (!r || r.t > 0.32) return dos.forEach((x) => x.apaga());
      dos.forEach((x, k) => x.entre(r.x + (k ? 0.5 : -0.3), r.y + 9, r.x, r.y + 0.1, t + k, 0.45, 0.5));
    });
    bums.forEach((g, i) => {
      const b = tr.bums[i];
      g.visible = b !== undefined;
      if (!b) return;
      g.position.set(b.x, b.y, 0.55);
      g.rotation.z = b.t * 2;
      g.scale.setScalar(Math.max(0.01, salta(Math.min(1, b.t * 8)) * (1.35 + b.t) * (b.t > 0.3 ? (0.45 - b.t) / 0.15 : 1)));
    });
    const c = tr.cable;
    hilo.visible = bombilla.visible = c !== null;
    if (c) {
      const [dx, dy] = [c.a[0] - c.de[0], c.a[1] - c.de[1]];
      const k = Math.min(1, c.t / Calambre.VIAJE);
      hilo.position.set(c.de[0] + dx / 2, c.de[1] + dy / 2 + 1, 0.2);
      hilo.rotation.z = Math.atan2(dy, dx);
      hilo.scale.x = Math.hypot(dx, dy);
      const [x, y] = [c.de[0] + dx * k, c.de[1] + dy * k + 1];
      bombilla.position.set(x, y, 0.3);
      bombilla.scale.setScalar(1 + Math.sin(t * 60) * 0.2);
      corriente.entre(c.de[0] + dx * Math.max(0, k - 0.5), c.de[1] + dy * Math.max(0, k - 0.5) + 1, x, y, t, 0.3, 0.28);
    } else corriente.apaga();
    const cuenta = tr.roto > 0 ? 4 : tr.letras;
    roto.forEach(([apagada, viva], i) => {
      const ver = ganando < 0 && m.estado !== 'ko' && !c;
      viva.visible = ver && i < cuenta;
      apagada.visible = ver && i >= cuenta;
      const salto = tr.roto > 0 ? Math.abs(Math.sin(t * 9 + i)) * 0.16 : 0;
      for (const x of [apagada, viva]) { x.position.set(m.x + (i - 1.5) * 0.31, m.y + 2.85 + salto, 1.1); x.scale.setScalar(tr.roto > 0 ? 1.2 : 1); }
    });
    aura.forEach((r, i) => {
      if (tr.roto <= 0 || c || ganando >= 0) return r.apaga();
      const an = Math.floor(t * 12 + i * 3) * 2.4;
      r.entre(m.x + Math.cos(an) * 0.35, m.y + 1 + Math.sin(an) * 0.6, m.x + Math.cos(an) * 1.05, m.y + 1 + Math.sin(an) * 1.25, t + i, 0.4, 0.2);
    });
    const u = tr.cartel;
    noche.visible = cartel.visible = u !== null;
    if (u) {
      const fin = Calambre.AVISA + Calambre.DURA_CARTEL - u.t;
      const k = salta(Math.min(1, u.t * 2)) * Math.min(1, Math.max(0, fin * 4));
      noche.position.set(m.x, 6, -2.6);
      opaco(noche, (u.t < Calambre.AVISA ? 0.85 : 0.58) * Math.min(1, u.t * 5) * Math.min(1, Math.max(0, fin * 3)));
      const medio = (m.x + m.objetivo.x) / 2;
      cartel.position.set(medio, Math.min(m.y, m.objetivo.y) + 3.75 + (1 - k) * 6, -1.7);
      cartel.rotation.z = Math.sin(t * 1.7) * 0.02;
      cartel.scale.setScalar(0.66);
      normas.forEach(({ n, m: x }) => { x.visible = u.norma === n && (u.t > Calambre.AVISA || Math.sin(t * 45) > -0.2); });
    }
    fama.visible = ganando > 0.2;
    if (fama.visible) {
      const k = salta(Math.min(1, (ganando - 0.2) * 2));
      fama.position.set(m.x, m.y + 3.5, -0.9);
      fama.scale.set(k * 0.6, Math.max(0.01, k * 0.6), 0.6);
      bombillas.forEach((b, i) => (b.material as THREE.MeshBasicMaterial).color.setHex((i + Math.floor(t * 6)) % 3 ? ORO : 0xffffff));
      flecha.position.y = -h - 0.8 - Math.abs(Math.sin(t * 5)) * 0.2;
    }
  };
}

function antifaz(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const caras = a.tinte!;
  const { claro, oscuro } = a.traje!;
  // Humo de cada cambio de cara
  const nube = q.varios(18, (i) => q.luz(q.grupo, bola(0.24 + (i % 4) * 0.06), i % 3 ? a.torso : claro, 0.7));
  const plumas = q.varios(10, () => {
    const g = q.grupoEn();
    q.pon(g, bola(0.34, 1, 0.2, 0.08), caras[2]);
    q.pon(g, cono(0.045, 0.2, 8).rotateZ(-Math.PI / 2), 0xe8f0ff, 0.38);
    return g;
  });
  // Zarpazo, garrotazo y mordisco, cada uno con su dibujo
  const zarpazo = q.varios(2, () => { const g = q.grupoEn(); q.varios(4, (i) => q.luz(g, new THREE.RingGeometry(0.75 + i * 0.17, 0.83 + i * 0.17, 24, 1, -0.95, 1.9), i % 2 ? 0xffe9a0 : caras[0], 0.95)); return g; });
  const garrotazo = q.varios(2, () => { const g = q.grupoEn(); q.luz(g, new THREE.RingGeometry(0.8, 1, 34).rotateX(-Math.PI / 2 + 0.35), caras[1], 0.9); q.varios(8, (i) => { const an = i * 0.785; q.luz(g, cono(0.09, 0.5, 6), i % 2 ? 0xffd24a : caras[1], 1, Math.sin(an) * 0.95, 0.2, Math.cos(an) * 0.4).rotation.z = -Math.sin(an) * 0.8; }); return g; });
  const mordisco = q.varios(2, () => { const g = q.grupoEn(); mascara(g, 3, caras[3], 2.6); q.luz(g, bola(0.85, 1, 1, 0.3), 0x8affd2, 0.28); return g; });
  // La capa que deja en el sitio
  const capa = q.grupoEn();
  q.pon(capa, torno([[0.46, 0], [0.4, 0.3], [0.33, 0.8], [0.29, 1.2], [0.17, 1.42], [0.24, 1.6], [0.2, 1.85], [0.001, 2.05]]), claro);
  q.luz(capa, bola(0.16, 1, 1.2, 0.5), 0x0c0814, 1, 0, 1.68, 0.17);
  for (let i = 0; i < 9; i++) { const an = i * 0.698; q.pon(capa, cono(0.1, 0.3, 8).rotateX(Math.PI), oscuro, Math.sin(an) * 0.42, 0.02, Math.cos(an) * 0.42); }
  const signo = q.varios(3, (i) => q.luz(capa, bola(0.05), 0xffffff, 1, (i - 1) * 0.13, 1.68, 0.27));
  // Trozos de la máscara rota
  const media = caras.map((c, i) => [-1, 1].map(() => mascara(q.grupo, i, c, 1.15)));
  // Mano de humo que arranca la cara
  const mano = q.grupoEn();
  q.pon(mano, bola(0.32, 1, 1, 0.6), oscuro);
  const dedos = q.varios(5, (i) => {
    const eje = q.grupoEn(mano);
    eje.rotation.z = i ? -1.0 + (i - 1) * 0.42 - 0.6 : 1.1;
    const d = q.pon(eje, new THREE.ConeGeometry(0.09, 0.62, 10), oscuro, 0, 0.5);
    d.add(q.luz(d, cono(0.03, 0.16, 8), claro, 1, 0, 0.28, 0.02));
    return eje;
  });
  const brazo = q.varios(14, (i) => q.luz(q.grupo, bola(0.2 - i * 0.004), i % 3 ? a.torso : claro, 0.85));
  // Borrón en la cara de quien se ha quedado sin ella
  const borron = q.varios(3, () => {
    const g = q.grupoEn();
    q.pon(g, bola(0.36, 1, 1.05, 0.95), 0x0f0a1a);
    q.varios(3, (i) => q.luz(g, aro(0.11 + i * 0.075, 0.014, 4.6), 0x8a76c0, 1, 0, 0, 0.35 - i * 0.028));
    return g;
  });
  // Los cuatro guerreros
  const guerreros = caras.map((color, i) => {
    const g = q.grupoEn();
    q.pon(g, torno([[0.02, 0], [0.16, 0.2], [0.2, 0.55], [0.3, 0.95], [0.27, 1.2], [0.1, 1.36], [0.001, 1.4]]), a.torso);
    q.pon(g, bola(0.22), a.torso, 0, 1.55);
    const m = mascara(g, i, color, 1.15);
    m.position.set(0, 1.58, 0.17);
    const brazos = [-1, 1].map((s) => {
      const eje = q.grupoEn(g);
      eje.position.set(0.3 * s, 1.15, 0);
      q.pon(eje, new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), a.torso, 0, -0.27);
      if (i === 0) q.varios(3, (n) => { q.pon(eje, cono(0.035, 0.32, 8).rotateX(Math.PI), 0xffe9b0, (n - 1) * 0.07, -0.68, 0); });
      if (i === 1 && s > 0) q.pon(eje, cil(0.17, 0.05, 0.9, 12).rotateX(Math.PI), 0x4a3040, 0, -0.95);
      if (i === 3) q.pon(eje, bola(0.1), caras[3], 0, -0.58);
      return eje;
    });
    if (i === 2) for (const s of [-1, 1]) for (let n = 0; n < 4; n++) { const eje = q.grupoEn(g); eje.position.set(0.1 * s, 1.15, -0.16); eje.rotation.z = -s * (0.7 + n * 0.32); q.pon(eje, bola(0.42 - n * 0.04, 0.16, 1, 0.07), n % 2 ? oscuro : color, 0, 0.42); }
    g.scale.setScalar(i === 1 ? 1.35 : 1.05);
    return { g, brazos };
  });
  let trofeo: THREE.Group | null = null;
  let robo = { x: 0, y: 0 };

  return (m, t, ganando) => {
    const tr = m.truco as Antifaz;
    nube.forEach((g, i) => {
      const k = tr.cambio / 0.6;
      g.visible = k < 1;
      const an = i * 2.4;
      g.position.set(m.x + Math.cos(an) * (0.3 + k * 1.7), m.y + 0.9 + Math.sin(an) * (0.4 + k * 1.1), 0.35 + Math.sin(i) * 0.3);
      g.scale.setScalar(1 + k);
      opaco(g, 0.8 * (1 - k));
    });
    plumas.forEach((g, i) => {
      const p = tr.piezas[i];
      g.visible = p !== undefined;
      if (!p) return;
      g.position.set(p.x, p.y, 0.2);
      g.rotation.set(t * 14 + i, 0, Math.atan2(p.vy, p.vx));
    });
    const dibuja = (gs: THREE.Object3D[], tipos: number[]) => {
      const zs = tr.zarpas.filter((z) => tipos.includes(z.cara));
      gs.forEach((g, i) => {
        const z = zs[i];
        g.visible = z !== undefined;
        if (!z) return;
        const k = z.t / 0.28;
        const grande = z.cara > 3 ? 1.35 : 1;
        if (z.cara % 4 === 1) { g.position.set(z.cara > 3 ? m.x : z.x + z.dir * 0.3, z.y - 1.05, 0.3); g.scale.setScalar(grande * (0.6 + k * 1.6)); } else if (z.cara % 4 === 0) {
          g.position.set(z.x - z.dir * 0.7, z.y, 0.4);
          g.scale.set(z.dir * grande, grande, 1);
          g.rotation.z = z.dir * (0.8 - k * 1.6);
        } else { g.position.set(z.x, z.y + 0.1, 0.4); g.rotation.y = z.dir * 0.6; g.scale.setScalar(grande * (0.55 + k * 0.6)); }
      });
    };
    dibuja(zarpazo, [0, 4]);
    dibuja(garrotazo, [1, 5]);
    dibuja(mordisco, [3, 7]);
    const c = tr.capa;
    capa.visible = c !== null && ganando < 0;
    if (c) {
      const cae = c.caza > 0 ? 1 - c.caza / 0.5 : c.t > 3.2 ? (3.5 - c.t) / 0.3 : 1;
      capa.position.set(c.x, c.y, 0);
      capa.rotation.set(0, c.mira * 0.5, Math.sin(t * 3) * 0.03);
      capa.scale.set(1 + (1 - cae) * 0.5, Math.max(0.03, cae), 1 + (1 - cae) * 0.5);
      signo.forEach((s, i) => { s.visible = Math.floor(t * 3) % 4 > i; });
    }
    const r = tr.rotura;
    media.forEach((dos, i) => dos.forEach((g, n) => {
      g.visible = r !== null && r.cara === i;
      if (!r) return;
      const s = n ? 1 : -1;
      g.position.set(r.x + s * (0.1 + r.t * 1.6), Math.max(0.1, r.y + 0.3 + r.t * 3 - r.t * r.t * 8), 0.6);
      g.rotation.set(r.t * 5, 0, -s * r.t * 6);
      g.scale.set(0.6, 1.15, 1.15);
    }));
    const u = tr.robo;
    const coge = u?.fase === 'mano';
    mano.visible = coge === true;
    if (u && coge) {
      robo = { x: u.x, y: u.y };
      mano.position.set(u.x, u.y, 0.45);
      mano.rotation.z = Math.atan2(u.e.y + 1.5 - u.y, u.e.x - u.x);
      mano.scale.setScalar(1.25 + Math.sin(t * 20) * 0.06);
      dedos.forEach((d, i) => { d.scale.y = 1 + Math.sin(t * 16 + i) * 0.15; });
    }
    brazo.forEach((g, i) => {
      g.visible = coge === true;
      const k = i / brazo.length;
      g.position.set(m.x + (robo.x - m.x) * k, m.y + 1.2 + (robo.y - m.y - 1.2) * k + Math.sin(t * 12 + i * 0.7) * 0.13, 0.35);
    });
    const ciegos = m.enemigos.filter((e) => e.sinCara);
    borron.forEach((g, i) => {
      const e = ciegos[i];
      g.visible = e !== undefined && ganando < 0 && e.arrugado <= 0;
      if (!e) return;
      const s = (e.ficha.aspecto.tamano ?? 1) * (e.encogido > 0 ? 0.55 : 1);
      g.position.set(e.x + e.mira * 0.06, e.y + 1.68 * s, 0.06);
      g.rotation.set(0, e.mira * 0.7, 0);
      g.scale.setScalar(s);
      g.children.forEach((x, n) => { if (n) x.rotation.z = t * (n % 2 ? 3 : -4); });
    });
    guerreros.forEach(({ g, brazos }, i) => {
      const w = u?.fase === 'guerreros' ? u.guerreros[i] : undefined;
      g.visible = w !== undefined && w.fuera <= 0.75;
      if (!w || !u) return;
      const k = salta(Math.min(1, w.t * 3)) * Math.min(1, (Antifaz.DURA_GUERREROS - u.t) * 3);
      g.position.set(w.x, w.y + 0.1 + Math.sin(t * 6 + i) * 0.07, 0.2 + ((i % 2) - 0.5) * 0.6);
      g.rotation.set(0, w.mira * 0.75, w.fuera > 0 ? t * 13 : -w.mira * 0.12);
      g.scale.setScalar(Math.max(0.01, k * (i === 1 ? 1.35 : 1.05)));
      const espera = [0.75, 1.5, 1, 1.1][i];
      const pega = Math.max(0, 1 - (espera - w.espera) * 4) * (w.espera > 0 && w.t > 0.8 ? 1 : 0);
      brazos.forEach((b, n) => { b.rotation.x = -1 - pega * 1.7 + Math.sin(t * 9 + n * 3) * 0.25; });
    });
    // Al ganar, guarda la cara del que ha perdido
    if (ganando >= 0 && ganando < 1.2) {
      trofeo ??= mascara(q.grupo, 9, (tr.robada ?? m.enemigos[0]).ficha.aspecto.piel, 1.2);
      const k = Math.min(1, ganando / 1.1);
      trofeo.visible = true;
      trofeo.position.set(m.x + m.mira * 1.3 * (1 - k), m.y + 1.9 - k * 0.8, 0.6);
      trofeo.rotation.set(0, 0, k * 6);
      trofeo.scale.setScalar(Math.max(0.01, 1.3 * (1 - k * k)));
    } else if (trofeo) { trofeo.removeFromParent(); trofeo = null; }
  };
}

function eclipse(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const { claro: oro, oscuro } = a.traje!;
  const fuego = a.pelo;
  // Puñetazo: dos agujeros y el guantelete saliendo por el segundo
  const bocas = q.varios(2, () => agujero(q.grupo, fuego, 0.7));
  const guante = q.grupoEn();
  q.pon(guante, caja(0.34, 0.32, 0.32), oscuro);
  q.pon(guante, caja(0.1, 0.35, 0.35), oro, -0.14);
  for (let i = 0; i < 4; i++) q.pon(guante, caja(0.12, 0.075, 0.34), a.torso, 0.2, 0.12 - i * 0.08);
  q.pon(guante, cil(0.13, 0.17, 0.5, 16).rotateZ(Math.PI / 2), a.torso, -0.42);
  // Patada de media luna
  const media = q.grupoEn();
  const lunas = [fuego, oro, 0xfff2c8].map((c, i) => q.luz(media, new THREE.RingGeometry(1.5 + i * 0.16, 2.35 - i * 0.2, 40, 1, -1.1 + i * 0.12, 2.2 - i * 0.24), c, 0.85, 0, 0, i * 0.01));
  const lenguas = q.varios(7, (i) => { const g = llama(media, i % 2 ? fuego : oro, 0.16); g.position.set(Math.cos(-1 + i * 0.33) * 2.2, Math.sin(-1 + i * 0.33) * 2.2, 0.1); return g; });
  // Tragar: estelas que caen al pecho
  const estelas = q.varios(26, (i) => q.luz(q.grupo, caja(1, 0.05, 0.05), i % 3 ? fuego : oro, 0.85));
  // Cañonazo con todo dentro
  const bala = q.grupoEn();
  const bolaNegra = agujero(bala, fuego, 1.5);
  const trastos = q.varios(9, (i) => (i % 3 === 0 ? q.pon(bala, caja(0.34, 0.34, 0.34), 0xc49a63) : i % 3 === 1 ? q.pon(bala, cil(0.16, 0.16, 0.4, 16), 0x8a5a34) : q.pon(bala, new THREE.IcosahedronGeometry(0.19, 0), 0x7a7488)));
  const cola = q.varios(8, (i) => { const g = llama(bala, i % 2 ? fuego : oro, 0.3 - i * 0.02); g.position.x = -0.5 - i * 0.28; return g; });
  // Agujeros del suelo y del techo
  const pozos = q.varios(4, () => {
    const g = q.grupoEn();
    q.luz(g, new THREE.CircleGeometry(0.62, 34), 0x050208, 1);
    const r = q.varios(3, (i) => q.luz(g, new THREE.RingGeometry(0.6 + i * 0.12, 0.7 + i * 0.12, 34, 1, i * 2, 5 - i), i % 2 ? oro : fuego, 0.9 - i * 0.22, 0, 0, 0.01));
    return { g, r };
  });
  const devuelve = agujero(q.grupo, fuego, 1);
  // Eclipse total
  const noche = q.luz(q.grupo, new THREE.PlaneGeometry(90, 50), 0x08030c, 0.5);
  const sol = agujero(q.grupo, fuego, 1.5, 0, true);
  const grande = agujero(q.grupo, fuego, 1);
  const COLORES = [0x8a7a6a, 0x6a5f74, 0xb09a7a, 0x59606c, oscuro];
  const trozos = q.varios(34, (i) => q.pon(q.grupo, i % 4 ? new THREE.DodecahedronGeometry(0.2 + (i % 5) * 0.075, 0) : caja(0.9, 0.22, 0.5), COLORES[i % 5]));
  const onda = q.varios(3, (i) => q.luz(q.grupo, new THREE.RingGeometry(0.82, 1, 60), [0xffffff, oro, fuego][i], 0.9));
  const fogonazo = q.luz(q.grupo, bola(1), 0xfff6dc, 0.9);
  const rayos = q.varios(14, (i) => { const g = q.grupoEn(); g.rotation.z = i * 0.449; q.luz(g, cono(0.17, 1, 6).translate(0, 0.9, 0), i % 2 ? oro : 0xffffff, 0.85); return g; });

  return (m, t, ganando) => {
    const tr = m.truco as Eclipse;
    const pu = ganando < 0 ? tr.puno : null;
    bocas.forEach((b) => { b.visible = pu !== null; });
    guante.visible = pu !== null && pu.t > 0.03;
    if (pu) {
      const k = Math.sin(Math.min(1, pu.t / 0.38) * Math.PI);
      bocas[0].position.set(pu.x0, pu.y0, 0.45);
      bocas[1].position.set(pu.x1 + pu.dir * 0.35, pu.y1, 0.35);
      bocas.forEach((b, i) => b.scale.setScalar(0.05 + k * (i ? 0.95 : 0.75)));
      // Sale mirando hacia quien pega: le da en la nuca
      guante.position.set(pu.x1 + pu.dir * (0.45 - k * 0.6), pu.y1, 0.4);
      guante.scale.set(-pu.dir * (0.4 + k * 0.9), 0.4 + k * 0.9, 0.4 + k * 0.9);
    }
    const ar = tr.arco;
    media.visible = ar !== null;
    if (ar) {
      const k = ar.t / 0.32;
      media.position.set(ar.x, ar.y + 0.1, 0.45);
      media.scale.set(ar.dir * (0.75 + k * 0.35), 0.75 + k * 0.35, 1);
      media.rotation.z = ar.dir * (-0.9 + k * 1.5);
      lunas.forEach((x) => opaco(x, 0.9 * (1 - k * k)));
      lenguas.forEach((g) => arde(g, t, 1.2 - k));
    }
    const aspira = tr.boca !== null;
    estelas.forEach((x, i) => {
      x.visible = aspira;
      if (!aspira) return;
      const k = 1 - ((t * 1.9 + i / 26) % 1);
      const an = (i % 13) * 0.17 - 1.05 + (1 - k) * 0.9;
      const lado = i % 2 ? 1 : -1;
      const d = 0.4 + k * 5;
      x.position.set(m.x + m.mira * 0.3 + lado * Math.cos(an) * d, m.y + 1.2 + Math.sin(an) * d * 0.55, 0.3);
      x.rotation.z = Math.atan2(Math.sin(an) * 0.55, lado * Math.cos(an));
      x.scale.set(0.2 + k * 0.7, 0.4 + k, 1);
    });
    const b = tr.bala;
    bala.visible = b !== null;
    if (b) {
      bala.position.set(b.x, b.y, 0.3);
      bala.scale.set(b.dir * (0.7 + b.r * 0.5), 0.7 + b.r * 0.5, 1);
      bolaNegra.scale.setScalar(1.25);
      trastos.forEach((x, i) => { const an = t * 11 + i * 0.7; x.position.set(Math.cos(an) * (0.55 + (i % 3) * 0.17), Math.sin(an) * (0.5 + (i % 3) * 0.15), Math.sin(an * 0.7 + i) * 0.4); x.rotation.set(t * 7 + i, t * 9, 0); });
      cola.forEach((g, i) => { arde(g, t, 1); g.rotation.z = Math.PI / 2 + Math.sin(t * 9 + i) * 0.15; });
    }
    pozos.forEach(({ g, r }, i) => {
      const p = tr.portales[i];
      g.visible = p !== undefined && ganando < 0;
      if (!p) return;
      const k = salta(Math.min(1, p.trampa ? p.t * 5 : 1)) * Math.min(1, (Eclipse.PORTAL - p.t) * 4);
      g.position.set(p.x, p.y + (p.trampa ? 0.05 : 0), 0.15);
      g.rotation.x = p.trampa ? -Math.PI / 2 + 0.18 : p.y > 8 ? 1.2 : 0;
      g.scale.setScalar(Math.max(0.01, k));
      r.forEach((x, n) => { x.rotation.z = -t * (3 + n * 1.5); });
    });
    const d = tr.vuelta;
    devuelve.visible = d !== null;
    if (d) {
      const k = Math.min(1, d.t / 0.22);
      devuelve.position.set(m.x + (d.e.x - m.x) * k, m.y + 1.2 + (d.e.y - m.y) * k, 0.6);
      devuelve.scale.setScalar(1.4);
    }
    const c = tr.colapso;
    noche.visible = sol.visible = grande.visible = c !== null;
    const k = c ? Math.max(0, (c.t - Eclipse.INTRO) / (Eclipse.TRAGA - Eclipse.INTRO)) : 0;
    if (c) {
      const intro = Math.min(1, c.t / Eclipse.INTRO);
      noche.position.set(c.x, 6, -2.7);
      opaco(noche, 0.8 * intro);
      // El sol baja, se tapa y se vuelve el agujero
      sol.visible = k === 0;
      sol.position.set(c.x, c.y + (1 - intro) * 2.5, -1.6);
      sol.scale.setScalar(1.2 + intro);
      grande.visible = k > 0;
      grande.position.set(c.x, c.y, -0.7);
      grande.scale.setScalar(2.2 + salta(Math.min(1, k * 2.5)) * 1.9 + k * 0.9 + Math.sin(t * 20) * 0.06 - Math.max(0, k - 0.93) * 60);
      if (grande.scale.x < 0.1) grande.scale.setScalar(0.1);
    }
    trozos.forEach((x, i) => {
      const s = ((i * 0.618) % 1) * 0.55;
      const u = (k - s) / 0.42;
      x.visible = c !== null && k > 0 && u > 0 && u < 1;
      if (!c || !x.visible) return;
      // Se arrancan del suelo y caen en espiral
      const x0 = (((i * 0.37) % 1) * 2 - 1) * 9;
      const an = Math.atan2(-c.y, x0) + u * u * 4.5;
      const r = Math.hypot(x0, c.y) * (1 - u * u);
      x.position.set(c.x + Math.cos(an) * r, Math.max(0.1, c.y + Math.sin(an) * r), -0.3 + (i % 3) * 0.25);
      x.rotation.set(t * 3 + i, t * 2, i);
      x.scale.setScalar(Math.min(1, u * 6) * (1.25 - u));
    });
    const n = tr.nova;
    fogonazo.visible = n !== null && n.t < 0.6;
    onda.forEach((x) => { x.visible = n !== null; });
    rayos.forEach((x) => { x.visible = n !== null; });
    if (n) {
      const chica = n.chica ? 0.4 : 1;
      const u = n.t / 0.9;
      fogonazo.position.set(n.x, n.y, -0.2);
      fogonazo.scale.setScalar(chica * (0.5 + u * 4.2));
      opaco(fogonazo, Math.max(0, 0.95 - n.t * 1.6));
      onda.forEach((x, i) => { x.position.set(n.x, n.y, 0.3 + i * 0.02); x.scale.setScalar(chica * (0.6 + u * (9 - i * 2))); opaco(x, 0.9 * (1 - u)); });
      rayos.forEach((g, i) => { g.position.set(n.x, n.y, 0.25); g.scale.setScalar(chica * (1 + u * 4) * (i % 2 ? 1 : 0.7)); opaco(g.children[0] as THREE.Mesh, 0.85 * (1 - u)); });
    }
  };
}

function pesadilla(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const { claro: luna, oscuro } = a.traje!;
  const violeta = a.pelo;
  const cielo = noche(a.torso, violeta);
  const manaza = (padre: THREE.Object3D, e: number) => {
    const g = q.grupoEn(padre);
    g.scale.setScalar(e);
    q.pon(g, bola(0.2, 1, 1, 0.55), violeta);
    for (let i = 0; i < 4; i++) q.pon(g, cono(0.055, 0.42, 8).rotateZ(-Math.PI / 2), violeta, 0.32, (i - 1.5) * 0.1).rotation.z = (i - 1.5) * 0.17;
    q.pon(g, cono(0.05, 0.28, 8).rotateZ(-Math.PI / 2), violeta, 0.12, 0.22).rotation.z = 0.9;
    return g;
  };
  // Mano de la capa que se estira
  const mano = manaza(q.grupo, 1.25);
  const brazo = q.varios(18, (i) => q.pon(q.grupo, bola(0.17 - i * 0.003), i % 2 ? a.pantalon : a.piel));
  // Guadaña de sombra
  const corte = q.grupoEn();
  const filos = q.varios(3, (i) => q.luz(corte, geoLuna([2.5, 2.42, 2.5][i], [1.75, 1.95, 1.2][i]).scale(1, 1, 0.02), [luna, oscuro, violeta][i], [0.95, 0.95, 0.35][i], i === 1 ? 0.1 : 0, 0, i * 0.02));
  const bichos = q.varios(3, (i) => bicho(q.grupo, i, [a.pantalon, violeta, a.piel][i], a.ojos!));
  const charco = q.luz(q.grupo, new THREE.CircleGeometry(1.3, 36).rotateX(-Math.PI / 2), 0x0a0616, 0.8);
  const nubes = q.varios(10, (i) => q.luz(q.grupo, bola(0.22 + (i % 3) * 0.08), i % 2 ? a.piel : violeta, 0.6));
  const capullo = q.varios(2, () => { const g = q.grupoEn(); q.luz(g, bola(0.55, 0.85, 1.6, 0.8), 0xf4f0ff, 0.55, 0, 0.95); q.varios(6, (i) => { q.pon(g, aro(0.46 - Math.abs(i - 2.5) * 0.05, 0.03).rotateX(Math.PI / 2 + (i % 2 ? 0.25 : -0.25)), 0xffffff, 0, 0.35 + i * 0.24); }); return g; });
  const bandada = q.varios(16, (i) => murcielago(q.grupo, i % 3 ? a.pantalon : a.piel, a.ojos!, 0.75 + (i % 3) * 0.2));
  // Zzz de letras gordas
  const zetas = q.varios(6, () => { const g = q.grupoEn(); q.pon(g, caja(0.3, 0.075, 0.06), 0xffffff, 0, 0.14); q.pon(g, caja(0.3, 0.075, 0.06), 0xffffff, 0, -0.14); q.pon(g, caja(0.35, 0.075, 0.055), 0xffffff).rotation.z = 0.85; return g; });
  // El pasillo de las puertas
  const fondo = q.luz(q.grupo, new THREE.PlaneGeometry(90, 50), 0x07040f, 0.5);
  const pasillo = q.grupoEn();
  const pared = q.pon(pasillo, caja(60, 7, 0.1), 0x2a1c44, 0, 3.4, -2.1, false);
  pared.renderOrder = 1;
  q.pon(pasillo, caja(60, 0.35, 0.16), oscuro, 0, 0.17, -2.0, false);
  const suelo = q.varios(26, (i) => q.pon(pasillo, caja(1.2, 0.06, 5.4), i % 2 ? 0x1a1130 : 0x5a3f8c, 0, 0.02, 0.6, false));
  const puertas = Pesadilla.PUERTAS.map((_, n) => {
    const e = n === 5 ? 1.75 : 1.15;
    const g = q.grupoEn(pasillo);
    q.pon(g, caja(1.5 * e, 2.7 * e, 0.12), 0x120a22, 0, 1.35 * e, -1.95);
    q.luz(g, caja(1.25 * e, 2.4 * e, 0.02), n === 5 ? a.ojos! : 0x050209, n === 5 ? 0.5 : 1, 0, 1.25 * e, -1.87);
    const hoja = q.grupoEn(g);
    hoja.position.set(-0.62 * e, 0, -1.82);
    q.pon(hoja, caja(1.24 * e, 2.4 * e, 0.09), [0x8a3b52, 0x3b6a8a, 0x7a6a2e, 0x5a3b8a, 0x3b8a5c, 0x5a1020][n], 0.62 * e, 1.22 * e);
    for (const y of [0.65, 1.7]) q.pon(hoja, caja(0.8 * e, 0.75 * e, 0.05), 0x2a1838, 0.62 * e, y * e, 0.05);
    q.pon(hoja, bola(0.075 * e), luna, 1.08 * e, 1.15 * e, 0.09);
    const sale = n === 5 ? null : bicho(g, n % 3, [a.pantalon, violeta, a.piel][n % 3], a.ojos!);
    return { g, hoja, sale };
  });
  // Él, gigante, en la última puerta
  const gigante = q.grupoEn();
  const cuerpo = new THREE.Mesh(torno([[1.7, -3], [1.5, -1.2], [1.25, 0], [1.3, 0.8], [0.9, 1.7], [0.3, 2.15], [0.001, 2.2]]), cielo);
  cuerpo.add(new THREE.Mesh(cuerpo.geometry, tinta));
  gigante.add(cuerpo);
  const ojazo = ojo(gigante, 0.85, a.ojos!, new THREE.MeshBasicMaterial({ color: a.pantalon }), luna);
  ojazo.g.position.set(0, 0.55, 0.75);
  for (let i = 0; i < 9; i++) q.pon(gigante, cono(0.1, 0.42, 6).rotateX(Math.PI), 0xffffff, (i - 4) * 0.2, -0.75 + Math.abs(i - 4) * 0.06, 1.05 - Math.abs(i - 4) * 0.06);
  for (let i = 0; i < 5; i++) q.luz(gigante, geoLuna(0.42), luna, 1, (i - 2) * 0.55, 2.3 - Math.abs(i - 2) * 0.24, 0.3).rotation.z = Math.PI / 2 - (i - 2) * 0.3;
  const manos = [-1, 1].map((s) => { const g = manaza(gigante, 3.4); g.position.set(2.3 * s, -0.4, 1.1); return { g, s }; });
  // «Era un sueño»: todo violeta y un reloj hacia atrás
  const velo = q.luz(q.grupo, new THREE.PlaneGeometry(90, 50), violeta, 0.3);
  const esfera = q.grupoEn();
  q.luz(esfera, new THREE.RingGeometry(2.1, 2.3, 60), luna, 0.9);
  q.varios(12, (i) => { const g = q.grupoEn(esfera); g.rotation.z = i * 0.5236; q.luz(g, caja(0.08, 0.3, 0.02), luna, 0.9, 0, 1.85); });
  const agujas = [1.7, 1.15].map((largo) => { const g = q.grupoEn(esfera); q.luz(g, caja(0.1, largo, 0.02), 0xffffff, 0.95, 0, largo / 2); return g; });
  // Camitas para cuando gana, y la luz que se apaga
  const camas = q.varios(2, () => {
    const g = q.grupoEn();
    for (const x of [-1.15, 1.15]) for (const z of [-0.45, 0.6]) q.pon(g, cil(0.07, 0.05, 0.45, 12), 0x5a3548, x, 0.22, z);
    q.pon(g, caja(2.5, 0.2, 1.25), 0x7d4a5e, 0, 0.45, 0.08);
    q.pon(g, caja(2.4, 0.17, 1.15), 0xf6eef6, 0, 0.62, 0.08);
    q.pon(g, caja(0.14, 1.25, 1.35), 0x7d4a5e, -1.28, 0.75, 0.08);
    q.pon(g, caja(0.5, 0.2, 0.8), 0xffffff, -0.95, 0.76, 0.05);
    const manta = q.grupoEn(g);
    manta.position.set(1.22, 0, 0);
    q.pon(manta, caja(1.5, 0.62, 1.2), violeta, -0.75, 0.93, 0.12);
    q.pon(manta, caja(0.16, 0.65, 1.23), luna, -1.46, 0.93, 0.12);
    for (let i = 0; i < 4; i++) q.luz(manta, geoLuna(0.13), luna, 1, -0.25 - (i % 2) * 0.6, 0.78 + Math.floor(i / 2) * 0.27, 0.73);
    return { g, manta };
  });
  const tapa = q.luz(q.grupo, new THREE.PlaneGeometry(90, 60), 0x03010a, 0.5);
  (tapa.material as THREE.Material).depthTest = false;
  tapa.renderOrder = 20;
  const brillo = q.grupoEn();
  const pupila = [q.luz(brillo, new THREE.CircleGeometry(0.2, 34).scale(1.25, 1, 1), a.ojos!), q.luz(brillo, new THREE.CircleGeometry(0.15, 30).scale(0.4, 1.1, 1), 0x120a1e)];
  pupila.forEach((x, i) => { (x.material as THREE.Material).transparent = true; (x.material as THREE.Material).depthTest = false; x.renderOrder = 21 + i; });

  return (m, t, ganando) => {
    relojNoche.value = t;
    const tr = m.truco as Pesadilla;
    const mn = tr.mano;
    mano.visible = mn !== null;
    const ox = m.x - m.mira * 0.2;
    const oy = m.y + 1.5;
    const k = mn ? Math.sin(Math.min(1, mn.t / 0.34) * Math.PI) : 0;
    if (mn) {
      mano.position.set(ox + (mn.x - ox) * k, oy + (mn.y - oy) * k, 0.45);
      mano.rotation.z = Math.atan2(mn.y - oy, Math.abs(mn.x - ox)) * m.mira;
      mano.scale.set(1.25 * m.mira, 1.25, 1.25);
    }
    brazo.forEach((g, i) => {
      g.visible = mn !== null;
      const u = (i / brazo.length) * k;
      if (mn) g.position.set(ox + (mn.x - ox) * u, oy + (mn.y - oy) * u + Math.sin((i / brazo.length) * Math.PI) * 0.35 * (1 - k * 0.6), 0.2 + (i / 18) * 0.2);
    });
    const co = tr.corte;
    corte.visible = co !== null;
    if (co) {
      const u = co.t / 0.32;
      corte.position.set(co.x, co.y, 0.4);
      corte.rotation.set(-0.45, 0, 0);
      corte.scale.set(-co.dir * (0.85 + u * 0.2), 0.85 + u * 0.2, 1);
      corte.rotateZ(co.dir * (1.5 - u * 3.6));
      filos.forEach((x) => opaco(x, 0.9 * (1 - u * u)));
    }
    const s = tr.susto;
    bichos.forEach((b, i) => {
      b.g.visible = s !== null && s.tipo === i;
      if (!s || s.tipo !== i) return;
      const fin = Pesadilla.DURA[i] - s.t;
      const sale = salta(Math.min(1, s.t / (Pesadilla.SALE * (i === 1 ? 1.12 : 0.85)))) * Math.min(1, fin * 6);
      b.g.position.set(s.x, s.y, i === 0 ? -0.05 : 0.05);
      b.g.rotation.y = i === 1 ? (s.dir > 0 ? 0.25 : Math.PI - 0.25) : 0;
      if (i === 1) { b.g.scale.set(1.1, 1.1, 1.1); b.g.rotation.y = 0; b.g.scale.x *= s.dir; }
      b.mueve(sale, t);
    });
    charco.visible = s !== null && s.tipo !== 2;
    if (s) { charco.position.set(s.x, s.y + 0.03, 0); charco.scale.setScalar(Math.min(1, s.t * 5)); }
    nubes.forEach((g, i) => {
      const u = s ? s.t / 0.7 : 1;
      g.visible = u < 1;
      if (!s) return;
      const an = i * 0.628;
      g.position.set(s.x + Math.cos(an) * (0.6 + u * 1.2), s.y + (s.tipo === 2 ? 4 : 0.2) + u * 0.9, Math.sin(an) * 0.6);
      opaco(g, 0.65 * (1 - u));
    });
    const presas = s && s.tipo === 2 && s.t > Pesadilla.SALE ? s.presas : [];
    capullo.forEach((g, i) => {
      const e = presas[i] ?? m.enemigos.filter((x) => x.enredado > 0 && x.estado === 'aturdido')[i];
      g.visible = e !== undefined && ganando < 0;
      if (e) g.position.set(e.x, e.y, 0.05);
    });
    const v = tr.bandada;
    const reb = tr.rebobina;
    bandada.forEach(({ g, aletea }, i) => {
      const suelto = reb !== null;
      g.visible = v !== null || (suelto && i < 10);
      if (!g.visible) return;
      aletea(t + i * 0.13);
      if (v) {
        const u = Math.min(1, Math.max(0, (v.t / Pesadilla.VIAJE) * 1.35 - (i % 8) * 0.045));
        g.position.set(v.de[0] + (v.a[0] - v.de[0]) * u + Math.sin(i * 9) * 0.35, v.de[1] + (v.a[1] - v.de[1]) * u + 1.1 + Math.sin(i * 5 + t * 14) * 0.65, 0.3 + Math.cos(i * 3) * 0.5);
      } else g.position.set(m.x + Math.cos(t * 6 + i * 0.63) * 1.5, m.y + 1.2 + Math.sin(t * 6 + i * 0.63) * 1.2, 0.5);
    });
    // Zzz de los dormidos, y de los que van cayendo
    const roncan: { x: number; y: number }[] = ganando > 0.3 ? m.enemigos.filter((e) => e.estado === 'ko').map((_, i) => { const [x, y] = Pesadilla.camita(m, i); return { x: x - 0.9, y: y - 0.5 }; }) : [...tr.dormidos.keys()];
    zetas.forEach((g, i) => {
      const e = roncan[Math.floor(i / 3)];
      g.visible = e !== undefined;
      if (!e) return;
      const u = (t * 0.7 + (i % 3) / 3) % 1;
      g.position.set(e.x + 0.25 + u * 0.6 + Math.sin(u * 9) * 0.1, e.y + 1.95 + u * 1.1, 0.6);
      g.scale.setScalar((0.5 + u) * Math.min(1, (1 - u) * 4));
      g.rotation.z = Math.sin(u * 7) * 0.25;
    });
    const c = tr.pasillo;
    fondo.visible = c !== null;
    pasillo.visible = c !== null && c.t > Pesadilla.INTRO * 0.75;
    gigante.visible = false;
    if (c) {
      fondo.position.set(c.x, 6, -2.8);
      opaco(fondo, Math.min(0.93, c.t * 1.3));
      pasillo.position.set(c.x, c.y, 0);
      suelo.forEach((x, i) => { x.position.x = (((i * 1.2 - c.dir * c.t * 7) % 31.2) + 31.2) % 31.2 - 15.6; });
      puertas.forEach(({ g, hoja, sale }, n) => {
        const falta = Pesadilla.PUERTAS[n] - c.t;
        const x = c.dir * falta * (n === 5 ? 5 : 7);
        g.visible = Math.abs(x) < 15;
        g.position.x = n === 5 ? c.dir * Math.max(1.2, Math.abs(x)) : x;
        const abre = Math.min(1, Math.max(0, 0.5 - falta) * 3.2);
        hoja.rotation.y = -abre * 1.9;
        if (!sale) return;
        // Sale de la puerta hacia quien corre
        const u = Math.min(1, Math.max(0, 0.36 - falta) * 4) * Math.min(1, Math.max(0, falta + 0.5) * 5);
        sale.g.visible = u > 0;
        sale.g.position.set(-x * 0.55 * u, 0, -1.6 + u * 1.5);
        sale.g.scale.set((n % 3 === 1 ? -c.dir : 1) * (0.25 + u * 0.7), 0.25 + u * 0.7, 0.25 + u * 0.7);
        sale.mueve(n % 3 === 2 ? 1 : u, t);
      });
      const g5 = c.t - (Pesadilla.PUERTAS[5] - 0.65);
      if (g5 > 0) {
        gigante.visible = true;
        const u = salta(Math.min(1, g5 * 2.4));
        gigante.position.set(c.x + c.dir * (3.4 - u * 0.9), c.y + 2.2 + u * 0.4, -1.5 + u * 0.9);
        gigante.scale.setScalar(0.2 + u * 1.05);
        gigante.rotation.y = -c.dir * 0.3;
        ojazo.abre(Math.min(1, g5 * 4));
        manos.forEach(({ g, s: lado }) => { g.rotation.z = lado > 0 ? Math.PI + 0.5 - g5 : -0.5 + g5; g.position.x = lado * (2.4 - Math.max(0, g5 - 0.4) * 5); });
      }
    }
    velo.visible = esfera.visible = reb !== null;
    if (reb) {
      const u = reb.t / Pesadilla.REBOBINA;
      velo.position.set(m.x, 6, 1.8);
      opaco(velo, 0.42 * Math.sin(Math.min(1, u) * Math.PI) + (Math.sin(t * 60) > 0.6 ? 0.08 : 0));
      esfera.position.set(m.x, m.y + 2, -1.2);
      esfera.scale.setScalar(0.8 + 0.4 * salta(Math.min(1, u * 3)));
      agujas[0].rotation.z = u * 19;
      agujas[1].rotation.z = u * 5;
    }
    const gana = ganando > 0;
    const caidos = gana ? m.enemigos.filter((e) => e.estado === 'ko').length : 0;
    camas.forEach(({ g, manta }, i) => {
      g.visible = i < caidos;
      if (!g.visible) return;
      const [x, y] = Pesadilla.camita(m, i);
      g.position.set(x, y, 0);
      g.scale.setScalar(salta(Math.min(1, ganando * 5)));
      // Lo arropa: la manta sube desde los pies
      manta.scale.x = 0.12 + 0.88 * Math.min(1, Math.max(0, ganando - 0.35) * 2.5);
    });
    const apaga = Math.min(1, Math.max(0, ganando - 1.05) * 4);
    tapa.visible = brillo.visible = gana && apaga > 0;
    if (tapa.visible) {
      tapa.position.set(m.x, 5, 3);
      opaco(tapa, apaga * 0.93);
      // El ojo, donde tiene la cabeza
      brillo.position.set(m.x, m.y + 1.2 + Math.sin(t * 2.1) * 0.05, 0.4);
      brillo.scale.set(1.9, Math.sin(t * 2.6) > 0.95 ? 0.19 : 1.9, 1);
    }
  };
}

function roto(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const colores = a.tinte!;
  const { oscuro } = a.traje!;
  const AZUL = 0x1f5fe0;
  // Siluetas que se quedan atrás
  const rastro: { x: number; y: number; mira: number; t: number }[] = [];
  const siluetas = q.varios(3, (i) => {
    const g = q.grupoEn();
    for (const [x, y, w, h] of [[0, 1.72, 0.46, 0.46], [0, 1.15, 0.48, 0.6], [-0.3, 1.15, 0.14, 0.55], [0.32, 1.25, 0.14, 0.5], [-0.14, 0.42, 0.18, 0.84], [0.15, 0.42, 0.18, 0.84]]) q.luz(g, new THREE.PlaneGeometry(w, h), colores[i], 0.4, x, y, -0.3 - i * 0.03);
    return g;
  });
  // Triple puñetazo repetido
  const punos = q.varios(3, (i) => { const g = q.grupoEn(); q.pon(g, caja(0.4, 0.36, 0.34), i ? colores[i - 1] : oscuro); q.pon(g, caja(0.5, 0.2, 0.2), i ? colores[i - 1] : a.torso, -0.42); for (let k = 0; k < 3; k++) q.pon(g, caja(0.1, 0.09, 0.36), 0xffffff, 0.2, 0.12 - k * 0.12); return g; });
  // Patada estirada
  const barras = q.varios(9, (i) => q.luz(q.grupo, new THREE.PlaneGeometry(1, 0.16), i % 3 === 1 ? oscuro : colores[i % 5], 0.95));
  // Botones cruzados encima del rival
  const NOMBRES: Record<string, string> = { punetazo: 'PUÑO', patada: 'PATADA', saltar: 'SALTO', bajar: 'ABAJO', bloquear: 'ESCUDO', poder: 'PODER' };
  const cruces = q.varios(2, () => Fallo.PARES.map(([de, x]) => cruce(q.grupo, NOMBRES[de], NOMBRES[x])));
  // Rueda de carga
  const ruedas = q.varios(2, () => { const g = q.grupoEn(); return { g, ps: q.varios(10, (i) => { const m = q.luz(g, bola(0.075), 0xffffff, 0.99, Math.sin(i * 0.628) * 0.36, Math.cos(i * 0.628) * 0.36); m.add(new THREE.Mesh(m.geometry, tinta)); return m; }) }; });
  // Copias: él mismo, repetido
  let clones: Muneco[] | null = null;
  const LIMPIO = { vx: 0, vy: 0, enSuelo: true, estado: 'libre', t: 0, bloqueando: false, tapada: 0, enredado: 0, encogido: 0, dobleces: 0, arrugado: 0, humo: 0 };
  // Borrar: recuadro, papelera y bola
  const recuadro = q.grupoEn();
  const lados = q.varios(28, (i) => { const u = (i % 7) / 6 - 0.5; const v = i < 14 ? [u * 1.7, i < 7 ? 1.2 : -1.2] : [i < 21 ? 0.85 : -0.85, u * 2.4]; return q.luz(recuadro, new THREE.PlaneGeometry(i < 14 ? 0.18 : 0.06, i < 14 ? 0.06 : 0.24), AZUL, 1, v[0], v[1]); });
  for (const x of [-0.85, 0.85]) for (const y of [-1.2, 1.2]) q.pon(recuadro, caja(0.17, 0.17, 0.05), 0xffffff, x, y);
  q.luz(recuadro, new THREE.PlaneGeometry(1.7, 2.4), 0x7fb0ff, 0.28);
  const papelera = q.grupoEn();
  q.pon(papelera, torno([[0.001, 0], [0.48, 0], [0.62, 1.15], [0.68, 1.2], [0.62, 1.22], [0.001, 1.2]]), 0x9aa3b8);
  for (let i = 0; i < 9; i++) { const an = i * 0.698; q.pon(papelera, cil(0.028, 0.022, 1.05, 8), 0x5a6276, Math.sin(an) * 0.56, 0.6, Math.cos(an) * 0.56).rotation.set(Math.cos(an) * 0.12, 0, -Math.sin(an) * 0.12); }
  const tapa = q.grupoEn(papelera);
  q.pon(tapa, cil(0.68, 0.7, 0.12, 28), 0xc3cad9, 0, 0.06);
  q.pon(tapa, aro(0.14, 0.04, Math.PI), 0x5a6276, 0, 0.12);
  const pelota = cubos(q.grupo, 44, [], 0.24);
  // Cartelitos de ERROR
  const errores = q.varios(4, (i) => ventana(q.grupo, 'Error', 'Ese golpe\nno cuenta', ['Vale'], colores[i % 5], 0.8));
  // Salir por un lado y entrar por el otro
  const estela = cubos(q.grupo, 40, colores, 0.22);
  // Pantalla azul
  const azul = q.luz(q.grupo, new THREE.PlaneGeometry(120, 70), AZUL, 1);
  const texto = (pct: string) => lamina(1500, 800, (c) => {
    c.fillStyle = '#fff';
    c.textBaseline = 'middle';
    c.font = '900 210px system-ui, sans-serif';
    c.fillText(': (', 60, 170);
    c.font = '800 56px system-ui, sans-serif';
    c.fillText('El juego ha tenido un Error y no puede seguir.', 60, 360);
    c.font = '700 50px system-ui, sans-serif';
    c.fillText('No apagues nada. Bueno, da igual.', 60, 450);
    c.font = '900 84px system-ui, sans-serif';
    c.fillText(pct, 60, 700);
    c.lineWidth = 8;
    c.strokeStyle = '#fff';
    c.strokeRect(60, 560, 1380, 60);
  });
  const avisos = ['Reparando…', '99 %', '100 %'].map((x) => plano(q.grupo, texto(x), 9.6, 5.12));
  const barra = q.luz(q.grupo, new THREE.PlaneGeometry(1, 0.28).translate(0.5, 0, 0), 0xffffff, 0.98);
  // Al ganar
  const pregunta = ventana(q.grupo, 'Error', '¿Borrar al rival?', ['SÍ', 'NO'], AZUL, 1.7);
  const flecha = q.grupoEn();
  const f = new THREE.Shape([[0, 0], [0, -0.62], [0.15, -0.48], [0.26, -0.72], [0.37, -0.67], [0.27, -0.44], [0.46, -0.43]].map(([x, y]) => new THREE.Vector2(x, y)));
  q.pon(flecha, new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }), 0xffffff);
  const polvo = cubos(q.grupo, 120, [], 0.13);
  const pinta = (c: ReturnType<typeof cubos>, n: number, de: Luchador['ficha']['aspecto'], n0 = 0) => { const k = new THREE.Color(); const cs = [de.piel, de.torso, de.pantalon, de.pelo, de.botas, de.torso]; for (let i = 0; i < n; i++) c.m.setColorAt(n0 + i, k.setHex(cs[i % 6])); c.m.instanceColor!.needsUpdate = true; };
  let pintado: unknown = null;

  return (m, t, ganando) => {
    const tr = m.truco as Fallo;
    const jugando = ganando < 0 && m.estado !== 'ko';
    const ult = rastro[0];
    if (!ult || t - ult.t > 0.085) { rastro.unshift({ x: m.x, y: m.y, mira: m.mira, t }); rastro.length = Math.min(rastro.length, 7); }
    siluetas.forEach((g, i) => {
      const r = rastro[(i + 1) * 2];
      g.visible = jugando && !tr.fuera && r !== undefined && Math.hypot(r.x - m.x, r.y - m.y) > 0.35;
      if (r) { g.position.set(r.x, r.y, 0); g.scale.x = r.mira; }
    });
    const g3 = jugando ? tr.triple : null;
    punos.forEach((g, i) => {
      g.visible = g3 !== null && g3.t >= i * 0.085;
      if (!g3) return;
      g.position.set(g3.x - g3.dir * (0.35 + (i % 2) * 0.12) + Math.sin(t * 60 + i) * 0.04, g3.y + (i - 1) * 0.2, 0.45 + i * 0.06);
      g.scale.set(g3.dir * 1.15, 1.15, 1.15);
    });
    const es = tr.estiron;
    barras.forEach((x, i) => {
      x.visible = es !== null;
      if (!es) return;
      const k = Math.sin(Math.min(1, es.t / 0.34) * Math.PI);
      const largo = (3.3 - Math.abs(i - 4) * 0.22) * k * (0.8 + 0.2 * Math.sin(Math.floor(t * 30) + i * 3));
      x.scale.x = Math.max(0.01, largo);
      x.position.set(es.x + es.dir * (0.2 + largo / 2), es.y + (i - 4) * 0.11, 0.4 + (i % 2) * 0.02);
    });
    cruces.forEach((todas, i) => {
      const e = m.enemigos[i];
      const ver = e && jugando && e.estado !== 'ko' && e.arrugado <= 0 && !tr.azul;
      todas.forEach((x, k) => {
        const n = ver ? e.botones.findIndex((b) => b.de === Fallo.PARES[k][0]) : -1;
        x.visible = n >= 0 && (e.botones[n].queda > 0.7 || Math.sin(t * 40) > 0);
        if (n >= 0) x.position.set(e.x + Math.sin(t * 50 + k) * 0.015, e.y + 2.55 + n * 0.37, 0.7);
      });
    });
    ruedas.forEach(({ g, ps }, i) => {
      const e = m.enemigos[i];
      g.visible = e !== undefined && e.lag > 0 && jugando && e.estado !== 'ko';
      if (!g.visible) return;
      g.position.set(e.x - e.mira * 0.95, e.y + 1.9, 0.6);
      ps.forEach((x, k) => { const v = ((k / 10 + Math.floor(t * 10) / 10) % 1); x.scale.setScalar(0.45 + v * 0.75); });
    });
    const c = tr.copias;
    if (c && !clones) clones = q.varios(3, () => { const k = new Muneco(l.ficha); q.grupo.add(k.raiz); return k; });
    clones?.forEach((k, i) => {
      const g = c?.q[i];
      k.raiz.visible = false;
      if (!c || !g || !jugando) return;
      const pega = g.pega > 0;
      k.actualizar(Object.assign(Object.create(m), LIMPIO, { x: g.x, y: g.y, mira: g.mira, vx: pega ? 0 : g.mira * 5, enSuelo: g.vy === 0, estado: pega ? 'punetazo' : 'libre', t: pega ? 0.28 - g.pega : 0 }) as Luchador, 1 / 60);
      k.raiz.visible = !tr.fuera && (c.t > 0.35 && c.t < Fallo.COPIAS - 0.6 || Math.sin(t * 55 + i) > 0);
      k.raiz.position.z = -0.25 - i * 0.12;
    });
    const b = tr.borrado;
    recuadro.visible = b !== null && !b.dentro;
    papelera.visible = b !== null && b.t > 0.45;
    if (b) {
      const k = salta(Math.min(1, b.t * 5));
      recuadro.position.set(b.x, b.e.y + 1.05, 0.7);
      recuadro.scale.set(k, k, 1);
      lados.forEach((x, i) => { x.visible = (i + Math.floor(t * 12)) % 3 > 0; });
      if (pintado !== b) { pinta(pelota, 44, b.e.ficha.aspecto); pintado = b; }
      const s = salta(Math.min(1, (b.t - 0.45) * 7));
      papelera.position.set(b.x, b.y, 0.15);
      papelera.scale.set(s, s * (1 + Math.sin(b.t * 30) * 0.06), s);
      const abierta = b.t < 0.72 || b.t > 1.2 ? 1 : 0;
      tapa.position.set(-0.6 * abierta, 1.2 + abierta * 0.35, 0);
      tapa.rotation.z = abierta * 1;
    }
    const vuela = b !== null && b.dentro && b.t > 1.22;
    pelota.m.visible = vuela;
    if (b && vuela) {
      for (let i = 0; i < 44; i++) {
        const h = 1 - ((i + 0.5) / 44) * 2;
        const w = Math.sqrt(1 - h * h);
        const an = i * 2.4 + t * 13;
        pelota.pon(i, b.e.x + Math.cos(an) * w * 0.42, b.e.y + 0.6 + h * 0.42, 0.2 + Math.sin(an) * w * 0.42, 1, i + t * 5);
      }
      pelota.listo();
    }
    errores.forEach((x, i) => {
      const k = tr.escudo - i * 0.06;
      x.visible = jugando && k > 0 && tr.escudo < 1.1;
      x.position.set(m.x + 0.1 + i * 0.16, m.y + 2.5 - i * 0.15, 0.7 + i * 0.03);
      x.scale.setScalar(salta(Math.min(1, Math.max(0.01, k * 8))));
    });
    const s = tr.fuera;
    estela.m.visible = s !== null;
    if (s) {
      const mitad = Fallo.SALIDA * 0.42;
      const sale = s.t < mitad;
      const k = sale ? s.t / mitad : (s.t - mitad) / (Fallo.SALIDA - mitad);
      for (let i = 0; i < 40; i++) {
        const u = Math.max(0, k - (i % 10) * 0.03);
        const [dx, dy] = [((i % 4) - 1.5) * 0.22, (Math.floor(i / 4) % 8) * 0.22];
        if (sale) estela.pon(i, s.x + dx + s.lado * u * u * 14, s.y + 0.2 + dy + Math.sin(i) * u, 0.2, 1, u * 4);
        else estela.pon(i, s.cae[0] + dx - s.lado * (1 - u) * 11, s.cae[1] + 0.2 + dy + (1 - u * u) * 5, 0.2, 1, (1 - u) * 5);
      }
      estela.listo();
    }
    const z = tr.azul;
    const ya = z !== null && z.t > Fallo.CUELGA;
    azul.visible = barra.visible = ya;
    avisos.forEach((x) => { x.visible = false; });
    if (z && ya) {
      const cx = (m.x + m.objetivo.x) / 2;
      const y = Math.min(m.y, m.objetivo.y) + 2.75;
      azul.position.set(cx, 4, -2.6);
      const k = (z.t - Fallo.CUELGA) / (Fallo.AZUL - Fallo.CUELGA);
      // Corre hasta el 99 % y se queda ahí, claro
      const lleno = k < 0.35 ? k / 0.35 * 0.99 : k < 0.94 ? 0.99 : 1;
      const cual = k < 0.35 ? 0 : k < 0.94 ? 1 : 2;
      avisos[cual].visible = true;
      avisos[cual].position.set(cx, y, -2.4);
      barra.position.set(cx - 4.8 + 9.6 * (68 / 1500), y + 2.56 - 5.12 * (590 / 800), -2.38);
      barra.scale.x = 9.6 * (1364 / 1500) * lleno;
    }
    const gana = ganando > 0.1;
    pregunta.visible = flecha.visible = gana && ganando < 1.35;
    if (gana) {
      const k = salta(Math.min(1, (ganando - 0.1) * 6));
      const y = m.y + 3.15;
      pregunta.position.set(m.x + 0.4, y, 0.8);
      pregunta.scale.setScalar(Math.max(0.01, k));
      const u = Math.min(1, Math.max(0, ganando - 0.35) * 2.4);
      flecha.position.set(m.x + 2.6 - u * 2.75, y - 1.3 + u * 0.8, 0.95);
      flecha.scale.setScalar(ganando > 0.8 && ganando < 0.92 ? 0.8 : 1.05);
    }
    // El rival se deshace en cubitos
    const k = (ganando - 0.9) / 1.1;
    const va = ganando > 0.9 && k < 1 && tr.restos.length > 0;
    polvo.m.visible = va;
    if (va) {
      if (pintado !== tr.restos) { tr.restos.forEach((_, n) => pinta(polvo, 60, m.enemigos.filter((e) => e.estado === 'ko')[n]?.ficha.aspecto ?? a, n * 60)); pintado = tr.restos; }
      for (let i = 0; i < 120; i++) {
        const r = tr.restos[Math.floor(i / 60)];
        if (!r) { polvo.pon(i, 0, -50, 0, 0.001); continue; }
        const u = Math.max(0, k * 1.4 - (i % 12) * 0.034);
        polvo.pon(i, r[0] + ((i * 0.618) % 1 - 0.5) * 1.7 + Math.sin(i) * u, r[1] + 0.15 + ((i * 0.37) % 1) * 0.5 + u * u * 3.2, ((i * 0.77) % 1 - 0.5) * 0.7, Math.max(0.001, 1.2 - u * 1.1), u * 6 + i);
      }
      polvo.listo();
    }
  };
}

function bestia(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [pelo, punta, hueso, carne] = a.tinte!;
  const pinta = { pelo, punta, ojos: a.ojos!, hueso, carne };
  // Cadenazo y zarpazo de remate
  const latigo = cadena(q.grupo, 14, 0.09);
  const bolon = q.pon(q.grupo, new THREE.IcosahedronGeometry(0.2, 1), 0x6d7588);
  for (let i = 0; i < 8; i++) { const h = 1 - ((i + 0.5) / 8) * 2; const w = Math.sqrt(1 - h * h); const d = new THREE.Vector3(Math.cos(i * 2.4) * w, h, Math.sin(i * 2.4) * w); q.pon(bolon, cono(0.05, 0.16, 7), 0xc9d0de, d.x * 0.22, d.y * 0.22, d.z * 0.22).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
  const tajos = (n: number) => q.varios(n, () => { const g = q.grupoEn(); q.varios(4, (i) => { const m = q.luz(g, bola(0.62, 1, 0.075, 0.05), i % 2 ? 0xffffff : a.ojos!, 0.95, 0, (i - 1.5) * 0.24); m.rotation.z = (i - 1.5) * 0.06; return m; }); return g; });
  const [zarpazo] = tajos(1);
  // Garras que van saliendo del suelo
  const garras = q.varios(7, (i) => { const g = q.grupoEn(); for (let k = 0; k < 3; k++) { const c = q.pon(g, cono(0.13, 1.15 - k * 0.12, 9).translate(0, 0.45, 0), hueso, (k - 1) * 0.27, 0, (k - 1) * 0.16); c.rotation.z = -0.3 - k * 0.06; } peluda(g, pinta, [0.42, 0.16, 0.3], 16, 0.2, 0, 0, 0); void i; return g; });
  const terrones = q.varios(12, (i) => q.pon(q.grupo, new THREE.DodecahedronGeometry(0.1 + (i % 3) * 0.04, 0), 0x6a5648));
  // Rugido: ondas
  const ondas = q.varios(5, (i) => q.luz(q.grupo, aro(1, 0.055), i % 2 ? 0xffffff : a.ojos!, 0.9));
  // Trozos de cadena que saltan
  const rotos = q.varios(10, () => q.pon(q.grupo, aro(0.1, 0.03).scale(1.4, 1, 1), 0xc9d0de));
  const tiron = cadena(q.grupo, 20, 0.1);
  const garfio = q.pon(q.grupo, new THREE.TorusGeometry(0.2, 0.06, 9, 22, 3.9), 0xc9d0de);
  // Hora de comer
  const noche = q.luz(q.grupo, new THREE.PlaneGeometry(120, 70), 0x05040a, 0.9);
  const suelo = q.luz(q.grupo, new THREE.CircleGeometry(4.6, 50).rotateX(-Math.PI / 2), 0x2c2740, 1);
  const suelo2 = q.luz(q.grupo, new THREE.CircleGeometry(2.6, 50).rotateX(-Math.PI / 2), 0x4a4368, 1);
  const miradas = q.varios(4, (n) => { const g = q.grupoEn(); for (const s of [-1, 1]) for (const [x, y, r] of [[0.24, 0, 0.13], [0.42, 0.2, 0.08]]) { const o = q.luz(g, bola(r, 1.35, 0.75, 0.4), a.ojos!, 0.99, x * s, y); o.rotation.z = 0.4 * s; q.luz(g, bola(r * 0.42, 0.5, 1.5, 0.4), 0x05040a, 0.99, x * s, y, r * 0.35); } void n; return g; });
  const asalto = q.grupoEn();
  const brazo = zarpa(asalto, pinta, 2);
  const cara = cabeza(asalto, pinta);
  cara.g.scale.setScalar(1.7);
  cara.g.position.set(-1.1, 0.3, -0.5);
  cara.g.rotation.y = Math.PI / 2 - 0.4;
  const [desgarro] = tajos(1);
  // Boca gigante: dos medias fauces que suben y se cierran
  const fauces = q.grupoEn();
  const medias = [-1, 1].map((s) => {
    const eje = q.grupoEn(fauces);
    eje.position.set(0.25 * s, -0.5, 0);
    const media = q.pon(eje, new THREE.SphereGeometry(1.75, 26, 18, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0.55, 2).scale(0.85, 1.35, 0.8), pelo, 0, 1.5);
    media.material = (media.material as THREE.Material).clone();
    (media.material as THREE.Material).side = THREE.DoubleSide;
    q.luz(eje, new THREE.SphereGeometry(1.66, 26, 18, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0.6, 1.95).scale(0.85, 1.35, 0.8), carne, 1, 0, 1.5);
    for (let i = 0; i < 9; i++) { const an = -Math.PI / 2 + (i / 8) * Math.PI; const d = q.pon(eje, cono(0.17, i % 2 ? 0.5 : 0.78, 9).translate(0, 0.2, 0), hueso, Math.cos(an) * 0.78 * s, 3.45, Math.sin(an) * 0.74); d.rotation.set(-Math.sin(an) * 0.35, 0, Math.cos(an) * 0.4 * s); }
    for (let i = 0; i < 3; i++) { q.luz(eje, bola(0.2 - i * 0.03, 1, 0.8, 0.5), a.ojos!, 1, (0.6 + i * 0.36) * s, 2.6 - i * 0.42, 1.12 - i * 0.2); q.luz(eje, bola(0.075, 0.5, 1.5, 0.5), 0x05040a, 1, (0.6 + i * 0.36) * s, 2.6 - i * 0.42, 1.22 - i * 0.2); }
    // Encía y dientes por el borde de delante, para que se vean al cerrarse
    const borde = Array.from({ length: 14 }, (_, i) => { const an = 0.55 + (i / 13) * 1.9; return new THREE.Vector3(0, 1.5 + Math.cos(an) * 2.36, Math.sin(an) * 1.4); });
    q.pon(eje, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde), 30, 0.13, 9), carne);
    borde.forEach((v, i) => { if (i % 2 === (s > 0 ? 1 : 0)) q.pon(eje, cono(0.13, 0.55, 9).rotateZ(s * Math.PI / 2).translate(-0.24 * s, 0, 0), hueso, 0, v.y, v.z + 0.06); });
    return { eje, s };
  });
  peluda(fauces, pinta, [1.9, 0.5, 1], 46, 0.6, 0, -0.1, 0);
  // Babas
  const babas = q.varios(14, (i) => q.luz(q.grupo, bola(0.1 + (i % 3) * 0.035, 1, 1.5, 0.8), 0x9df5c8, 0.75));

  return (m, t, ganando) => {
    const tr = m.truco as Bestia;
    const jugando = ganando < 0 && m.estado !== 'ko';
    const la = jugando ? tr.latigo : null;
    const libre = tr.suelta > 0;
    latigo.g.visible = bolon.visible = la !== null && !libre;
    zarpazo.visible = la !== null && la.t > (libre ? 0 : 0.15);
    if (la) {
      const k = Math.sin(Math.min(1, la.t / 0.3) * Math.PI);
      const [x0, y0] = [m.x + m.mira * 0.35, m.y + 1.2];
      const [x1, y1] = [x0 + (la.x - x0) * k, y0 + (1 - k) * 0.9 * (la.t < 0.15 ? 1 : -1)];
      latigo.entre(x0, y0, x1, y1, 0.35, 0.25 * (1 - k));
      bolon.position.set(x1, y1, 0.35);
      bolon.rotation.z = t * 15;
      const u = Math.min(1, Math.max(0, la.t - (libre ? 0 : 0.15)) / 0.25);
      zarpazo.position.set(la.x, la.y, 0.6);
      zarpazo.rotation.z = -la.dir * 0.75;
      zarpazo.scale.set((0.3 + u * 1.1) * la.dir, 1.1, 1);
      zarpazo.children.forEach((x) => opaco(x as THREE.Mesh, 0.95 * (1 - u * u)));
    }
    const g = tr.garras;
    garras.forEach((x, i) => {
      const lejos = g ? 0.35 + i * 1.6 : 0;
      const ido = g ? Math.max(0, g.t - 0.18) * 15 : 0;
      const u = g ? (ido - lejos) / 2.4 : -1;
      x.visible = u > 0 && u < 1.6;
      if (!g || !x.visible) return;
      const x0 = g.x - g.dir * ido;
      x.position.set(x0 + g.dir * lejos, g.y - 1.1 + Math.sin(Math.min(1, u / 1.6) * Math.PI) * 1.15, 0.1);
      x.scale.set(g.dir * (0.8 + i * 0.05), 0.8 + i * 0.07, 1);
    });
    terrones.forEach((x, i) => {
      x.visible = g !== null && g.t > 0.15;
      if (!g) return;
      const u = (g.t * 3 + i / 12) % 1;
      x.position.set(g.x - g.dir * (i % 4) * 0.35 + Math.sin(i * 3) * u * 0.8, g.y + Math.sin(u * Math.PI) * (0.7 + (i % 3) * 0.4), 0.4);
      x.rotation.set(t * 9 + i, t * 7, 0);
    });
    const ru = tr.rugido;
    ondas.forEach((x, i) => {
      const u = ru ? ru.t / 0.7 * 1.5 - i * 0.12 : -1;
      x.visible = ru !== null && u > 0 && u < 1;
      if (!ru || !x.visible) return;
      const cono = ru.dir !== 0;
      x.position.set(ru.x + ru.dir * u * 5.8, ru.y, cono ? 0.3 : 0.4);
      x.rotation.y = cono ? 1.1 * ru.dir : 0;
      x.scale.setScalar(cono ? 0.35 + u * 1.7 : 0.4 + u * 3.6);
      opaco(x, 0.9 * (1 - u));
    });
    rotos.forEach((x, i) => {
      const u = tr.rota;
      x.visible = u < 0.9 && jugando;
      const an = i * 0.63;
      x.position.set(m.x + Math.cos(an) * u * 4, Math.max(0.08, m.y + 1.3 + Math.sin(an) * u * 3 + u * 2.5 - u * u * 9), 0.5);
      x.rotation.set(t * 14 + i, t * 11, 0);
    });
    const c = tr.gancho;
    tiron.g.visible = garfio.visible = c !== null;
    if (c) {
      const k = Math.min(1, c.t / 0.14);
      const [x, y] = [c.de[0] + (c.a[0] - c.de[0]) * k, c.de[1] + 1.2 + (c.a[1] - c.de[1]) * k];
      tiron.entre(m.x, m.y + 1.2, x, y, 0.35, 0);
      garfio.position.set(x, y, 0.4);
      garfio.rotation.z = (m.mira > 0 ? -2 : 1.2);
    }
    const n = tr.noche;
    const negra = n !== null && n.t > 0.8;
    noche.visible = n !== null;
    suelo.visible = suelo2.visible = negra;
    if (n) {
      noche.position.set(n.x, 4, -3);
      opaco(noche, negra ? 1 : n.t / 0.8);
      suelo.position.set(n.x, n.y < 0.3 ? 0 : n.y, 0);
      suelo2.position.set(n.x, suelo.position.y + 0.01, 0);
    }
    // Los ojos dan vueltas, cada vez más cerca
    miradas.forEach((g4, i) => {
      g4.visible = negra && n!.t < Bestia.TRAGA - 0.35;
      if (!n || !g4.visible) return;
      const r = 5.2 - (n.t - 0.8) * 1.05;
      const an = t * 1.9 + i * 1.571;
      g4.position.set(n.x + Math.cos(an) * r, n.y + 1.6 + Math.sin(an * 1.7 + i) * 0.7, -1.2 + Math.sin(an) * 0.9);
      g4.scale.set(1.1, Math.sin(t * 3 + i * 2) > 0.93 ? 0.1 : 1.1, 1);
    });
    const i5 = n ? Bestia.ATAQUES.findIndex((x) => n.t > x - 0.16 && n.t < x + 0.2) : -1;
    asalto.visible = i5 >= 0;
    desgarro.visible = false;
    if (n && i5 >= 0) {
      const u = (n.t - Bestia.ATAQUES[i5] + 0.16) / 0.36;
      const lado = i5 % 2 ? -1 : 1;
      asalto.position.set(n.x + lado * (5 - Math.sin(u * Math.PI) * 2.9), n.y + 1.5, 0.3);
      asalto.scale.x = -lado;
      brazo.g.rotation.z = 2.3 - u * 2.2;
      cara.boca(Math.sin(u * Math.PI));
      if (u > 0.4) {
        desgarro.visible = true;
        desgarro.position.set(n.x, n.y + 1.1, 0.8);
        desgarro.rotation.z = lado * 0.7;
        desgarro.scale.set(1.5 * lado, 1.5, 1);
        desgarro.children.forEach((x) => opaco(x as THREE.Mesh, 1 - (u - 0.4) * 1.6));
      }
    }
    const bo = n ? n.t - (Bestia.TRAGA - 0.4) : -1;
    fauces.visible = bo > 0;
    if (n && fauces.visible) {
      const sube = salta(Math.min(1, bo * 3));
      const cierra = Math.min(1, Math.max(0, bo - 0.3) * 8) * (n.t > Bestia.ESCUPE - 0.12 ? 0 : 1);
      const mastica = n.dentro ? Math.abs(Math.sin(t * 11)) * 0.13 : 0;
      fauces.position.set(n.x, (n.dentro ? n.y : n.y) - 3.4 + sube * 3.2, 0);
      fauces.scale.set(0.85 + mastica * 0.4, 0.85 - mastica * 0.5, 0.85);
      medias.forEach(({ eje, s }) => { eje.rotation.z = -s * (0.75 * (1 - cierra) + mastica); });
    }
    const [mojado] = [...tr.babas.entries()];
    babas.forEach((x, i) => {
      x.visible = mojado !== undefined && ganando < 0;
      if (!mojado) return;
      const [e, queda] = mojado;
      const u = (t * 0.9 + i * 0.37) % 1;
      x.position.set(e.x + Math.sin(i * 2.4) * 0.34, e.y + Math.max(0.05, 1.85 - (i % 5) * 0.25 - u * 0.75), 0.32 + Math.cos(i * 2.4) * 0.12);
      x.scale.setScalar(Math.min(1, queda) * (1 - u * 0.4));
    });
  };
}

function jefe(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [grieta, fuego, oro, hueso] = a.tinte!;
  const { claro } = a.traje!;
  const lava = 0xff5a14;
  // Tajo en media luna
  const tajo = q.grupoEn();
  const hojas = [q.luz(tajo, new THREE.RingGeometry(1.35, 2.75, 30, 1, -0.95, 2.1), grieta, 0.7), q.luz(tajo, new THREE.RingGeometry(2.05, 2.6, 30, 1, -0.85, 1.9), 0xffffff, 0.9, 0, 0, 0.01)];
  const punos = q.varios(4, () => q.luz(q.grupo, new THREE.RingGeometry(0.25, 0.42, 26), 0xffffff, 0.9));
  // Onda del pisotón: rocas a los dos lados
  const rocas = q.varios(12, (i) => q.pon(q.grupo, new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.08, 0), i % 2 ? 0x4a4656 : 0x5d586c));
  const rojos = q.varios(2, () => q.luz(q.grupo, new THREE.CylinderGeometry(0.5, 0.9, 0.5, 20, 1, true), grieta, 0.6));
  const llamas = q.varios(10, () => llama(q.grupo, fuego, 0.34));
  // Marcas rojas en el suelo
  const marca = (ancho: number) => { const g = q.grupoEn(); const m = [q.luz(g, new THREE.CircleGeometry(ancho, 30).rotateX(-Math.PI / 2), 0xff1a1a, 0.4), q.luz(g, new THREE.RingGeometry(ancho * 0.86, ancho, 34).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01), q.luz(g, new THREE.PlaneGeometry(ancho * 1.5, 7), 0xff1a1a, 0.13, 0, 3.5)]; return { g, m }; };
  const marcas = q.varios(11, () => marca(0.8));
  const espadas = q.varios(11, () => { const g = espadon(q.grupo, claro, oro, grieta); g.rotation.x = Math.PI; g.scale.setScalar(1.35); return g; });
  // Rayo
  const aviso = q.luz(q.grupo, new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), 0xff1a1a, 0.35);
  const rayos = [[0.78, grieta, 0.55], [0.55, fuego, 0.8], [0.3, 0xffffff, 0.99]].map(([r, c, o]) => q.luz(q.grupo, new THREE.CylinderGeometry(r, r, 1, 22, 1, true).rotateZ(Math.PI / 2).translate(0.5, 0, 0), c, o));
  const carga = agujero(q.grupo, grieta, 0.7);
  // Esbirros
  const esbirros = q.varios(3, () => esqueleto(q.grupo, hueso, claro, grieta));
  const hoyos = q.varios(3, () => q.luz(q.grupo, new THREE.CircleGeometry(0.6, 26).rotateX(-Math.PI / 2), 0x120a18, 0.95));
  // Humo, y la espada cayendo
  const humo = q.varios(18, (i) => q.luz(q.grupo, bola(0.3 + (i % 4) * 0.07), i % 3 ? 0x1a1524 : grieta, 0.85));
  const caida = espadon(q.grupo, claro, oro, grieta);
  caida.rotation.x = Math.PI;
  caida.scale.setScalar(1.7);
  // Cambio de fase: columna de fuego y anillos
  const columna = [[1.05, grieta, 0.35], [0.65, fuego, 0.5]].map(([r, c, o]) => q.luz(q.grupo, new THREE.CylinderGeometry(r * 0.7, r, 9, 24, 1, true), c, o));
  const anillos = q.varios(3, () => q.luz(q.grupo, aro(1, 0.09).rotateX(Math.PI / 2), fuego, 0.9));

  // El castillo
  const sala = q.grupoEn();
  q.luz(sala, new THREE.PlaneGeometry(120, 40), 0x1c1322, 1, 0, 14, -5.2);
  q.pon(sala, caja(90, 0.5, 6), 0x4a4256, 0, -0.27, -0.9);
  q.pon(sala, caja(90, 0.06, 1.5), 0x9a1f2c, 0, 0, -0.2);
  for (const z of [-0.98, 0.58]) q.pon(sala, caja(90, 0.07, 0.09), oro, 0, 0, z);
  const foso = q.luz(sala, new THREE.PlaneGeometry(90, 9), lava, 1, 0, -4.9, 2.2);
  const antorchas: THREE.Object3D[] = [];
  for (let i = -5; i <= 5; i++) {
    const x = i * 6;
    q.pon(sala, cil(0.55, 0.62, 13, 18), 0x5a5168, x, 6.4, -4);
    for (const y of [0.35, 3.6]) q.pon(sala, aro(0.63, 0.13).rotateX(Math.PI / 2), 0x766b88, x, y, -4);
    q.pon(sala, cil(0.2, 0.1, 0.35, 12), oro, x, 2.7, -3.2);
    antorchas.push(llama(sala, fuego, 0.26, x, 2.85, -3.2));
    // Ventanal encendido y estandarte
    const v = new THREE.Shape([[-0.8, 0], [-0.8, 2.6], [-0.5, 3.4], [0, 3.9], [0.5, 3.4], [0.8, 2.6], [0.8, 0]].map(([u, w]) => new THREE.Vector2(u, w)));
    q.luz(sala, new THREE.ShapeGeometry(v), i % 2 ? 0x8a1a2a : 0xc4431f, 1, x + 3, 2.4, -5.1);
    q.pon(sala, caja(0.09, 3.9, 0.08), 0x2c2236, x + 3, 4.3, -5.05);
    q.pon(sala, caja(1.7, 0.09, 0.08), 0x2c2236, x + 3, 4.6, -5.05);
  }
  const silla = q.grupoEn(sala);
  q.pon(silla, caja(3.4, 0.5, 2.2), 0x5a5168, 0, 0.25);
  q.pon(silla, caja(2.4, 0.5, 1.7), 0x6b617c, 0, 0.72, -0.1);
  trono(silla, 0x2f2a3c, oro, 0x9a1f2c, hueso).position.set(0, 0.97, -0.25);
  // Las plataformas del campo, de piedra: siguen estando ahí
  const losas = q.varios(14, () => { const g = q.grupoEn(sala); q.pon(g, caja(1, 0.34, 1.7), 0x6b617c, 0, -0.17); return g; });
  const pinchos = q.varios(4, () => { const g = q.grupoEn(); for (let i = 0; i < 7; i++) q.pon(g, cono(0.17, 1.5 - Math.abs(i - 3) * 0.17, 8).translate(0, 0.6, 0), i % 2 ? claro : 0x8d88a2, (i - 3) * 0.27, 0, ((i * 2) % 3 - 1) * 0.28); return g; });
  const lamparas = q.varios(4, () => {
    const g = q.grupoEn();
    q.pon(g, cil(0.035, 0.035, 9, 8), 0x8d88a2, 0, 5.2);
    q.pon(g, bola(0.24), oro, 0, 0.75);
    q.pon(g, aro(0.95, 0.08).rotateX(Math.PI / 2), oro, 0, 0.35);
    for (let i = 0; i < 8; i++) { const an = i * 0.785; const [x, z] = [Math.sin(an) * 0.95, Math.cos(an) * 0.95]; q.pon(g, cil(0.07, 0.07, 0.24, 10), 0xfff0d0, x, 0.52, z); llama(g, fuego, 0.085, x, 0.64, z); if (i % 2) q.pon(g, cil(0.03, 0.03, 0.95, 6), oro, x / 2, 0.52, z / 2).rotation.set(Math.PI / 2 - 0.35 * Math.cos(an), an, 0, 'YXZ'); }
    return g;
  });
  const chorros = q.varios(4, () => { const g = q.grupoEn(); q.luz(g, cil(0.42, 0.8, 3.2, 20), lava, 0.85, 0, 1.6); q.luz(g, cil(0.2, 0.4, 3.4, 16), 0xffe06a, 1, 0, 1.7); for (let i = 0; i < 8; i++) q.luz(g, bola(0.17 + (i % 3) * 0.05), i % 2 ? lava : 0xffb02a, 1, Math.sin(i * 2.4) * 0.7, 2.4 + (i % 4) * 0.35, Math.cos(i * 2.4) * 0.5); return g; });
  const peligrosas = q.varios(5, () => marca(1));
  // La marea de lava
  const marea = q.grupoEn();
  const olas = [0, 1, 2].map((k) => q.luz(marea, new THREE.PlaneGeometry(90, 2.2, 180, 1).translate(0, -1.1, 0), [0xc42a0a, lava, 0xffb02a][k], 1, 0, 0.12 - k * 0.12, -0.8 + k * 1.1));
  const burbujas = q.varios(16, (i) => q.luz(marea, bola(0.13 + (i % 4) * 0.05), i % 2 ? 0xffe06a : 0xff8a2a, 1));

  // Al ganar
  const sillon = trono(q.grupo, 0x2f2a3c, oro, 0x9a1f2c, hueso);
  const fin = plano(q.grupo, lamina(1024, 300, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 165px system-ui, sans-serif';
    c.lineWidth = 34;
    c.lineJoin = 'round';
    c.strokeStyle = '#14101c';
    c.strokeText('GAME OVER', 512, 155, 980);
    c.fillStyle = '#ff2a24';
    c.fillText('GAME OVER', 512, 155, 980);
  }), 4.6, 1.35);

  return (m, t, ganando) => {
    const tr = m.truco as JefeFinal;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const g = vivo ? tr.tajo : null;
    const e = tr.fase === 3 ? 1.35 : 1;
    tajo.visible = g !== null && tr.fase < 3 && g.t < 0.3;
    if (g) {
      const k = g.t / 0.3;
      tajo.position.set(m.x + g.dir * 0.1, g.y, 0.5);
      tajo.scale.set(g.dir * (0.8 + k * 0.3), 0.8 + k * 0.3, 1);
      tajo.rotation.z = (0.7 - k * 1.1) * g.dir;
      opaco(hojas[0], 0.75 * (1 - k * k));
      opaco(hojas[1], 0.95 * (1 - k * k));
    }
    punos.forEach((x, i) => {
      const u = g && tr.fase === 3 ? (g.t - i * 0.1) / 0.2 : -1;
      x.visible = u >= 0 && u < 1;
      if (!g || !x.visible) return;
      x.position.set(m.x + g.dir * (1.9 + (i % 2) * 0.6), m.y + 1.3 + (i > 1 ? 0.6 : 0) + (i % 2) * 0.25, 0.6);
      x.scale.setScalar(1 + u * 1.7);
      opaco(x, 0.95 * (1 - u));
    });
    const o = vivo ? tr.onda : null;
    rocas.forEach((x, i) => {
      x.visible = o !== null;
      if (!o) return;
      const s = i % 2 ? 1 : -1;
      const r = o.t * 13 - Math.floor(i / 2) * 0.42;
      if (r < 0.2) { x.visible = false; return; }
      x.position.set(o.x + s * r, o.y + 0.5 - Math.floor(i / 2) * 0.12, 0.2 + (i % 3) * 0.2);
      x.rotation.set(i + t * 6, i * 2, 0);
      x.scale.setScalar(e * (1.1 - Math.floor(i / 2) * 0.12));
    });
    rojos.forEach((x, i) => { x.visible = o !== null; if (o) { x.position.set(o.x + (i ? 1 : -1) * o.t * 13, o.y + 0.25, 0.2); x.scale.setScalar(e); } });
    llamas.forEach((x, i) => {
      const f = vivo ? tr.llamas[i] : undefined;
      x.visible = f !== undefined;
      if (!f) return;
      x.position.set(f.x, f.y, 0.1);
      arde(x, t + i, Math.min(1, f.t * 5, (3 - f.t) * 2));
    });
    marcas.forEach(({ g: x, m: ms }, i) => {
      const s = vivo ? tr.espadas[i] : undefined;
      x.visible = s !== undefined && s.t > 0 && s.t < JefeFinal.MARCA;
      espadas[i].visible = s !== undefined && s.t > 0.45;
      if (!s) return;
      x.position.set(s.x, s.y + 0.03, 0);
      opaco(ms[0], 0.25 + Math.abs(Math.sin(t * 16)) * 0.35);
      const u = Math.min(1, Math.max(0, (s.t - 0.45) / 0.25));
      espadas[i].position.set(s.x, s.y + 2.05 + (1 - u) * 9 - Math.max(0, s.t - 1.05) * 8, 0.1);
      espadas[i].rotation.z = u === 1 ? Math.sin(s.t * 60) * 0.05 * Math.max(0, 1.1 - s.t) : 0;
    });
    const r = vivo ? tr.rayo : null;
    const dispara = r !== null && r.t > JefeFinal.MARCA;
    aviso.visible = r !== null && !dispara;
    carga.visible = r !== null;
    rayos.forEach((x) => { x.visible = dispara; });
    if (r) {
      const y = r.y + 1.05;
      aviso.position.set(r.x + r.dir * 0.4, y, 0.2);
      aviso.scale.set(r.dir * 45, 1.55, 1);
      opaco(aviso, 0.18 + Math.abs(Math.sin(t * 16)) * 0.25);
      carga.position.set(r.x + r.dir * 0.6, y, 0.4);
      carga.scale.setScalar(dispara ? 1.3 : 0.2 + r.t * 1.2);
      const k = dispara ? Math.sin(Math.min(1, (r.t - JefeFinal.MARCA) / 0.45) * Math.PI) ** 0.4 : 0;
      rayos.forEach((x, i) => { x.position.set(r.x + r.dir * 0.6, y, 0.3); x.scale.set(r.dir * 45, k * (1 + Math.sin(t * 60 + i) * 0.08), k); });
    }
    const c = vivo ? tr.esbirros : null;
    esbirros.forEach(({ g: x, mueve }, i) => {
      const s = c?.q[i];
      x.visible = s !== undefined;
      hoyos[i].visible = s !== undefined && c!.t < 0.7;
      if (!s || !c) return;
      const sale = Math.min(1, c.t / 0.5);
      const acaba = Math.min(1, (JefeFinal.ESBIRROS - c.t) * 2.5);
      x.position.set(s.x, s.y - (1 - sale) * 1.4, 0.15 - i * 0.18);
      x.rotation.set(0, s.mira * 1.15, (1 - acaba) * 1.5);
      x.scale.setScalar(1.12 * Math.max(0.05, acaba));
      mueve(t + i, s.pega <= 0 && sale === 1, s.pega / 0.3);
      hoyos[i].position.set(s.x, s.y + 0.03, 0.1);
      hoyos[i].scale.setScalar(Math.max(0.01, Math.min(1, c.t * 6) * Math.min(1, (0.7 - c.t) * 6)));
    });
    const h = vivo ? tr.humo : null;
    humo.forEach((x, i) => {
      x.visible = h !== null;
      if (!h) return;
      const llega = i % 2 === 1;
      const u = llega ? Math.max(0, h.t - 0.2) / 0.3 : h.t / 0.5;
      const [px, py] = llega ? h.a : h.de;
      x.position.set(px + Math.sin(i * 2.4) * (0.3 + u * 0.9), py + (llega ? 3.6 : 0.3) + (i % 6) * 0.3 + u * 0.4, 0.3 + Math.cos(i * 2.4) * 0.4);
      x.scale.setScalar(Math.max(0.01, 1.3 * Math.sin(Math.min(1, u) * Math.PI)));
    });
    caida.visible = h !== null && h.t > 0.32;
    if (h) caida.position.set(h.a[0], h.a[1] + 2.4 + Math.max(0, (0.5 - h.t) / 0.18) * 2.6, 0.35);
    const w = vivo ? tr.cambio : null;
    columna.forEach((x, i) => {
      x.visible = w !== null && w.t > 0.55;
      if (!w) return;
      const k = Math.sin(Math.min(1, Math.max(0, (w.t - 0.55) / 0.95)) * Math.PI);
      x.position.set(m.x, m.y + 4.4, -0.1);
      x.scale.set(Math.max(0.01, k * (1.5 + Math.sin(t * 40 + i) * 0.1)), 1, Math.max(0.01, k * 1.5));
    });
    anillos.forEach((x, i) => {
      const u = w ? (w.t - 0.65 - i * 0.13) / 0.55 : -1;
      x.visible = u > 0 && u < 1;
      if (!x.visible) return;
      x.position.set(m.x, m.y + 0.3 + i * 0.7, 0);
      x.scale.setScalar(0.5 + u * 4.5);
      opaco(x, 0.6 * (1 - u));
    });

    const z = vivo ? tr.castillo : null;
    const dentro = z !== null && z.t > 0.7;
    sala.visible = dentro;
    if (z && dentro) {
      foso.position.z = 2.2;
      antorchas.forEach((x, i) => arde(x, t + i, 1.1));
      silla.position.set(z.x, 0, -2.3);
      losas.forEach((x, i) => { const s = PLATAFORMAS[i]; x.visible = s !== undefined; if (s) { x.position.set(s.x, s.y, 0); x.scale.x = s.ancho; } });
    }
    // Se entra y se sale con un fogonazo
    [pinchos, lamparas, chorros].forEach((todos, tipo) => todos.forEach((x, i) => {
      const s = z?.peligros.filter((y) => y.tipo === tipo)[i];
      x.visible = s !== undefined && (tipo === 1 ? s.t > 0.2 : s.t > 0.52);
      if (!s) return;
      const u = Math.min(1, Math.max(0, (s.t - 0.52) / 0.09)) * Math.min(1, Math.max(0, (1.15 - s.t) / 0.2));
      if (tipo === 1) x.position.set(s.x, s.y + Math.max(0, 1 - ((s.t - 0.2) / 0.4) ** 2) * 7, 0);
      else x.position.set(s.x, s.y + (tipo ? 0 : -1.5 + u * 1.5), 0.1);
      if (tipo === 1) x.rotation.z = s.t > 0.6 ? 0.25 : 0;
      if (tipo === 2) x.scale.set(1 + Math.sin(t * 40) * 0.08, Math.max(0.01, u), 1);
    }));
    peligrosas.forEach(({ g: x, m: ms }, i) => {
      const s = z?.peligros[i];
      x.visible = s !== undefined && s.t < 0.6;
      if (!s) return;
      x.position.set(s.x, s.y + 0.05, 0.1);
      opaco(ms[0], 0.3 + Math.abs(Math.sin(t * 18)) * 0.35);
    });
    marea.visible = z !== null && z.t > JefeFinal.LAVA - 1.1;
    if (z && marea.visible) {
      const u = z.t - JefeFinal.LAVA;
      const alto = u < 0 ? -0.35 + (u + 1.1) * 0.25 : Math.sin(Math.min(1, u / 0.95) * Math.PI) ** 0.6 * 1.25;
      marea.position.y = alto;
      olas.forEach((x, k) => {
        const p = x.geometry.attributes.position;
        for (let i = 0; i <= 180; i++) p.setY(i, Math.sin(i * 0.55 + t * (5 + k) + k * 2) * 0.13);
        p.needsUpdate = true;
      });
      burbujas.forEach((x, i) => { const v = (t * 1.3 + i * 0.27) % 1; x.position.set(z.x + (i - 8) * 1.3 + Math.sin(i * 5), 0.1 + Math.sin(v * Math.PI) * (0.4 + (i % 3) * 0.35), (i % 3) * 0.6); });
    }
    const gana = ganando > 0;
    sillon.visible = gana;
    fin.visible = ganando > 0.35;
    if (gana) {
      const k = salta(Math.min(1, ganando * 4));
      sillon.position.set(m.x, m.y - 0.02, -0.2);
      sillon.scale.setScalar(Math.max(0.01, k));
      const u = Math.min(1, (ganando - 0.35) * 5);
      fin.position.set(m.x + 0.2, m.y + 4.15 + (1 - u) * 2, 0.9);
      fin.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    }
  };
}

function dragon(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [oro, fuego, ala, vientre] = a.tinte!;
  const e = { piel: a.piel, oro, fuego, ala, vientre, ojos: a.ojos!, hueso: a.traje!.claro };
  const HIELO = 0x9fe6ff;
  const TRUENO = 0xffe23f;
  // Mordiscos y zarpazos
  const arcos = q.varios(3, () => q.luz(q.grupo, bola(0.75, 1, 0.08, 0.05), 0xffffff, 0.95));
  const estela = q.luz(q.grupo, new THREE.TorusGeometry(1, 0.13, 8, 40, 4.4).rotateX(Math.PI / 2), oro, 0.7);
  const polvo = q.varios(8, (i) => q.luz(q.grupo, bola(0.16 + (i % 3) * 0.06), 0xe8dcc8, 0.8));
  // Aliento: bolas de fuego, copos o chispas que se abren en abanico
  const GEOS = [bola(0.3), new THREE.OctahedronGeometry(0.26), new THREE.TetrahedronGeometry(0.24), bola(0.28)];
  const soplos = GEOS.map((geo, tipo) => q.varios(26, (i) => q.luz(q.grupo, geo, [[fuego, 0xffd23f, 0xff4a1a], [HIELO, 0xffffff, 0x6fc4ff], [TRUENO, 0xffffff, 0xffb02a], [0xb8b2c4, 0x8f889e, 0xd9d4e2]][tipo][i % 3], 0.88)));
  const llamas = q.varios(16, () => llama(q.grupo, fuego, 0.36));
  const rayos = q.varios(3, () => new Rayo(q.grupo, luzDe(TRUENO), 9, 0.07));
  const bloques = q.varios(2, () => {
    const g = q.grupoEn();
    q.luz(g, caja(1.35, 2.25, 1.1), HIELO, 0.5, 0, 1.1);
    for (const s of [-1, 1]) { q.luz(g, caja(0.07, 2.25, 0.07), 0xffffff, 0.95, 0.67 * s, 1.1, 0.55); q.luz(g, caja(1.35, 0.07, 0.07), 0xffffff, 0.95, 0, 1.1 + 1.1 * s, 0.55); }
    for (let i = 0; i < 6; i++) q.pon(g, cono(0.14, 0.5 + (i % 3) * 0.2, 5), HIELO, (i - 2.5) * 0.28, 0.2, 0.55).rotation.z = (2.5 - i) * 0.14;
    q.luz(g, caja(0.1, 0.9, 0.02), 0xffffff, 0.8, -0.35, 1.5, 0.57).rotation.z = -0.4;
    return g;
  });
  // Al crecer salen volando la cáscara o la piel vieja
  const trozos = q.varios(12, (i) => { const g = q.grupoEn(); if (i < 2) cascara(g, e, i === 0); else { q.pon(g, new THREE.TetrahedronGeometry(0.2 + (i % 3) * 0.05).scale(1, 1, 0.35), i % 3 ? a.piel : oro); } return g; });
  const anillos = q.varios(3, () => q.luz(q.grupo, aro(1, 0.08).rotateX(Math.PI / 2), oro, 0.9));
  const nido = q.varios(9, () => llama(q.grupo, fuego, 0.2));
  // Noche de fuego
  const cielo = q.luz(q.grupo, new THREE.PlaneGeometry(140, 60), 0x0c0a1e, 1);
  const estrellas = q.varios(40, (i) => q.luz(q.grupo, new THREE.CircleGeometry(0.03 + (i % 4) * 0.018, 8), 0xffffff, 0.9));
  const luna = q.luz(q.grupo, new THREE.CircleGeometry(2.5, 60), 0xfff1c4, 1);
  const halo = q.luz(q.grupo, new THREE.CircleGeometry(3.3, 60), 0xffe9a8, 0.25);
  for (const [x, y, r] of [[-0.9, 0.7, 0.42], [0.8, 1.1, 0.3], [0.4, -1.1, 0.5], [-1.2, -0.8, 0.25]]) q.luz(luna, new THREE.CircleGeometry(r, 24), 0xe8d49a, 1, x, y, 0.01);
  const negro = new THREE.MeshBasicMaterial({ color: 0x07050f, side: THREE.DoubleSide });
  const sombraG = q.grupoEn();
  const sombra = crearDragon(sombraG, e, 'enorme');
  sombra.g.traverse((x) => { if (x instanceof THREE.Mesh) { x.material = negro; x.castShadow = false; } });
  const volador = q.grupoEn();
  const grande = crearDragon(volador, e, 'enorme');
  
  const chorro = q.varios(3, (i) => q.luz(q.grupo, new THREE.CylinderGeometry(0.25 - i * 0.06, 1.15 - i * 0.32, 1, 22, 1, true).translate(0, -0.5, 0), [0xff4a1a, fuego, 0xffe9a0][i], [0.6, 0.8, 1][i]));
  const muro = q.varios(18, () => llama(q.grupo, fuego, 0.6));
  const diana = q.grupoEn();
  const dianas = [q.luz(diana, new THREE.CircleGeometry(2.3, 40).rotateX(-Math.PI / 2), 0xff1a1a, 0.4), q.luz(diana, new THREE.RingGeometry(2.1, 2.3, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01)];
  // Montaña de oro
  const tesoro = q.grupoEn();
  q.pon(tesoro, bola(1, 2.5, 0.62, 1.3), oro);
  for (let i = 0; i < 90; i++) { const an = i * 2.4; const r = Math.sqrt((i + 1) / 90); q.pon(tesoro, cil(0.14, 0.14, 0.045, 14), i % 5 ? 0xffd23f : 0xf0a92a, Math.cos(an) * r * 2.6, Math.sqrt(Math.max(0, 1 - r * r * 0.92)) * 0.62, Math.sin(an) * r * 1.4).rotation.set(Math.sin(i * 3) * 0.7, 0, Math.cos(i * 5) * 0.7); }
  [[-1.5, 0.62, 0.7, 0xff3a5e], [1.6, 0.55, 0.75, 0x2fd0ff], [0.5, 0.5, 1.2, 0x5dff9a]].forEach(([x, y, z, c]) => { q.pon(tesoro, new THREE.OctahedronGeometry(0.22), c, x, y, z).rotation.z = 0.4; });
  q.pon(tesoro, torno([[0.001, 0], [0.16, 0.02], [0.05, 0.1], [0.05, 0.25], [0.2, 0.36], [0.22, 0.6], [0.2, 0.6], [0.001, 0.4]]), 0xffc93a, -2, 0.3, 0.85).rotation.z = 0.5;
  const humos = q.varios(6, () => q.luz(q.grupo, bola(0.13), 0xd9d4e2, 0.8));

  return (m, t, ganando) => {
    const tr = m.truco as Dragonazo;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const T = tr.talla - 1;
    const alto = [0.75, 0.85, 1.55, 2.45][T];
    const morro = [0.5, 0.75, 1.5, 2.5][T];
    const b = vivo ? tr.boca : null;
    arcos.forEach((x, i) => {
      const doble = tr.talla === 3;
      const u = b ? (b.t - (doble && i ? 0.14 : 0)) / 0.24 : -1;
      x.visible = b !== null && u > 0 && u < 1 && (tr.talla > 1);
      if (!b || !x.visible) return;
      x.position.set(b.x - b.dir * 0.1, b.y + (doble ? (i - 1) * 0.25 : (i - 1) * 0.5 * (1 - u)), 0.6);
      x.rotation.z = doble ? (b.t > 0.14 ? 0.8 : -0.8) * b.dir : (i - 1) * 0.35;
      x.scale.setScalar([0.5, 0.7, 1, 1.6][T] * (0.6 + u * 0.6));
      opaco(x, 0.95 * (1 - u * u));
    });
    const c = vivo ? tr.cola : null;
    estela.visible = c !== null;
    if (c) { const k = c.t / 0.4; estela.position.set(m.x, m.y + [0, 0.45, 0.85, 1.25][T], 0); estela.scale.setScalar([1, 1.3, 2.3, 3.4][T]); estela.rotation.y = -k * Math.PI * 2 * m.mira; opaco(estela, 0.7 * Math.sin(k * Math.PI)); }
    const ro = vivo ? tr.rueda : null;
    polvo.forEach((x, i) => {
      x.visible = ro !== null;
      if (!ro) return;
      const u = (t * 4 + i / 8) % 1;
      x.position.set(m.x - ro.dir * (0.4 + u * 1.5), m.y + 0.15 + u * 0.5 + (i % 3) * 0.1, 0.2);
      x.scale.setScalar(1.2 - u);
    });
    const s = vivo ? tr.aliento : null;
    soplos.forEach((ps, tipo) => ps.forEach((x, i) => {
      const u = s && s.tipo === tipo ? (s.t - 0.08) * 2.6 - (i / 26) * 1.15 : -1;
      x.visible = u > 0 && u < 1;
      if (!s || !x.visible) return;
      const largo = [4, 4.6, 6, 8][T] - morro;
      const abre = Math.sin(i * 7.3) * 0.75 * u;
      x.position.set(m.x + s.dir * (morro + u * largo), m.y + alto - u * (alto - 0.95) + abre, 0.35 + Math.cos(i * 4.1) * 0.5 * u);
      x.scale.setScalar((0.45 + u * 1.7) * (tipo === 2 ? 0.75 : 1) * (tr.talla === 4 ? 1.35 : 1));
      x.rotation.set(t * 9 + i, t * 7, 0);
      opaco(x, 0.92 * (1 - u ** 3));
    }));
    llamas.forEach((x, i) => { const f = vivo ? tr.llamas[i] : undefined; x.visible = f !== undefined; if (f) { x.position.set(f.x, f.y, 0.1); arde(x, t + i, Math.max(0.01, Math.min(1, f.t * 5, (2.6 - f.t) * 2))); } });
    rayos.forEach((x, i) => {
      const r = vivo ? tr.rayos : null;
      x.g.visible = false;
      if (r && r.ps[i + 1]) x.entre(i ? r.ps[i][0] : m.x + m.mira * morro, i ? r.ps[i][1] : m.y + alto, r.ps[i + 1][0], r.ps[i + 1][1], t);
    });
    bloques.forEach((x, i) => {
      const [de, queda] = [...tr.hielos.entries()][i] ?? [];
      x.visible = de !== undefined && queda !== undefined && ganando < 0;
      if (!de || !x.visible) return;
      x.position.set(de.x + (queda! < 0.35 ? Math.sin(t * 90) * 0.05 : 0), de.y, 0);
    });
    const w = vivo ? tr.cambio : null;
    trozos.forEach((x, i) => {
      const cascaron = i < 2;
      x.visible = w !== null && (!cascaron || w.de === 1);
      if (!w) return;
      const an = i * 0.55 + 0.1;
      const lado = i % 2 ? 1 : -1;
      x.position.set(m.x + lado * (0.3 + w.t * (cascaron ? 3.2 : 2.5 + Math.sin(an * 5))), Math.max(m.y + 0.1, m.y + 0.8 + w.t * (4.5 + (i % 4)) - w.t * w.t * 7.5), 0.4 + Math.sin(i) * 0.5);
      x.rotation.set(t * 8 + i, 0, t * 6 * lado);
      x.scale.setScalar(1 + T * 0.35);
    });
    anillos.forEach((x, i) => { const u = w ? w.t / 0.6 - i * 0.2 : -1; x.visible = u > 0 && u < 1; if (x.visible) { x.position.set(m.x, m.y + 0.4 + i * 0.5, 0); x.scale.setScalar(0.4 + u * (2.4 + T)); opaco(x, 0.8 * (1 - u)); } });
    nido.forEach((x, i) => { x.visible = w !== null && tr.talla === 1; if (w) { const an = i * 0.7; x.position.set(m.x + Math.cos(an) * 0.7, m.y, Math.sin(an) * 0.5); arde(x, t + i, Math.min(1, (Dragonazo.CRECE - w.t) * 4)); } });

    const z = vivo ? tr.noche : null;
    const oscuro = z !== null && z.t > 0.35;
    cielo.visible = luna.visible = halo.visible = oscuro;
    estrellas.forEach((x, i) => { x.visible = oscuro; if (z) { x.position.set(z.x + ((i * 37) % 41) - 20, 2.5 + ((i * 53) % 83) / 9, -3.35); opaco(x, 0.6 + Math.sin(t * 3 + i) * 0.35); } });
    const f = tr.frente();
    if (z) {
      const k = Math.min(1, (z.t - 0.35) * 3);
      cielo.position.set(z.x, 12, -3.5);
      luna.position.set(z.x, 4.9, -3.3);
      halo.position.set(z.x, 4.9, -3.32);
      luna.scale.setScalar(Math.max(0.01, k));
      halo.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(t * 3) * 0.04)));
    }
    // La sombra cruza por delante de la luna
    sombraG.visible = oscuro && z!.t < Dragonazo.PASADAS[0];
    if (z && sombraG.visible) {
      const u = (z.t - 0.35) / (Dragonazo.PASADAS[0] - 0.35);
      sombraG.position.set(z.x + (u - 0.5) * 9, 3.9 + Math.sin(u * Math.PI) * 0.6, -3);
      sombraG.rotation.set(0, Math.PI / 2 - 0.5, 0);
      sombraG.scale.setScalar(0.72);
      sombra.mueve(t, { aire: 1 });
      negro.color.setHex(0x07050f);
    }
    const cae = z !== null && z.t > Dragonazo.APUNTA + 0.3;
    volador.visible = f !== null || cae;
    chorro.forEach((x) => { x.visible = f !== null; });
    if (f && z) {
      const piso = z.caeY;
      volador.position.set(f.x - f.dir * 1.2, piso + 2.1, -0.9);
      volador.rotation.set(0, f.dir * 1.2, 0);
      grande.mueve(t, { aire: 1, abre: 1, muerde: 0.9 });
      chorro.forEach((x, i) => { x.position.set(f.x + f.dir * 1.3, piso + 3.35, 0.1 + i * 0.05); x.scale.set(0.95 + Math.sin(t * 50 + i) * 0.1, 3.5, 1); x.rotation.z = -f.dir * 0.38; });
    } else if (cae && z) {
      const u = Math.min(1, (z.t - Dragonazo.APUNTA - 0.3) / (Dragonazo.CAE - Dragonazo.APUNTA - 0.3));
      volador.position.set(z.caeX, z.caeY + (1 - u * u) * 9, 0);
      volador.rotation.set(0.9 * (1 - u), m.mira * 0.8, 0);
      grande.mueve(t, { aire: 1, abre: 1 });
    }
    // Lo que va dejando ardiendo
    muro.forEach((x, i) => {
      const lugar = z ? z.x + (i - 8.5) * 1.25 : 0;
      let k = 0;
      if (z) Dragonazo.PASADAS.forEach((p, n) => { const dir = n % 2 ? -1 : 1; const cuando = p + (((lugar - z.x) * dir) / 11 + 1) / 2 * Dragonazo.PASA; const d = z.t - cuando; if (d > 0 && d < 1) k = Math.max(k, Math.min(1, d * 9) * (1 - d * d)); });
      x.visible = k > 0.02;
      if (!x.visible) return;
      x.position.set(lugar, apoyo(lugar, z!.caeY + 0.3), 0.2 + (i % 3) * 0.25);
      arde(x, t + i, k * 1.15);
    });
    diana.visible = z !== null && z.t > Dragonazo.APUNTA;
    if (z) { diana.position.set(z.caeX, z.caeY + 0.04, 0.1); opaco(dianas[0], 0.25 + Math.abs(Math.sin(t * 18)) * 0.35); }

    tesoro.visible = ganando > 0;
    if (ganando > 0) { tesoro.position.set(m.x, m.y - 0.12, -0.1); tesoro.scale.setScalar(Math.max(0.01, salta(Math.min(1, ganando * 3)))); }
    humos.forEach((x, i) => {
      const u = (ganando * 0.7 + i / 6) % 1;
      x.visible = ganando > 0.7;
      x.position.set(m.x + m.mira * (morro * 0.75 + u * 0.7), m.y + 0.95 + u * 1.5, 0.7 + (i % 2) * 0.15);
      x.scale.setScalar(0.5 + u * 1.5);
      opaco(x, 0.75 * (1 - u));
    });
  };
}

function golem(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [cristal, musgo, oro, madera] = a.tinte!;
  const roca = { piedra: a.torso, oscura: a.pantalon, musgo, cristal, oro, madera, hierro: a.traje!.oscuro };
  // Trastos sueltos: para lanzar, para que se caigan y para que vengan
  const sueltos = () => q.varios(5, (i) => trasto(q.grupo, i, roca));
  const [lanzados, caidos, vienen] = [sueltos(), sueltos(), sueltos()];
  const cabeza = q.grupoEn();
  piedra(cabeza, roca, 0.28, 0.25, 0.26, 0, 0, 0, 8, true);
  for (const s of [-1, 1]) q.luz(cabeza, bola(0.055), a.ojos!, 1, 0.1 * s, 0.02, 0.25);
  // Golpes
  const lanza = q.grupoEn();
  trasto(lanza, 1, roca).g.rotation.z = -Math.PI / 2;
  const estrella = q.varios(7, (i) => { const m = q.luz(q.grupo, bola(0.4, 1, 0.13, 0.1), i % 2 ? 0xffffff : 0xffe27a, 0.95); m.rotation.z = i * 0.9; return m; });
  const ondas = q.varios(4, (i) => q.luz(q.grupo, aro(1, 0.07), i % 2 ? 0xffffff : oro, 0.9));
  // Columna de piedra
  const columna = q.grupoEn();
  for (let i = 0; i < 5; i++) piedra(columna, roca, 0.6 - i * 0.075, 0.42, 0.55 - i * 0.07, Math.sin(i * 2) * 0.08, 0.3 + i * 0.5, 0, i + 1, i === 4);
  for (const s of [-1, 1]) piedra(columna, roca, 0.28, 0.55, 0.28, 0.6 * s, 0.35, 0.15, 3);
  const cascotes = q.varios(16, (i) => piedra(q.grupo, roca, 0.15 + (i % 3) * 0.05, 0.14, 0.15 + (i % 2) * 0.05, 0, 0, 0, i));
  const fuegos = q.varios(6, (i) => q.luz(q.grupo, bola(0.6 + (i % 3) * 0.2), [0xff7a1f, 0xffd23f, 0xff4a1a][i % 3], 0.85));
  const rayo = new Rayo(q.grupo, luzDe(0xffe27a), 9, 0.08);
  const marca = q.grupoEn();
  const rojos = [q.luz(marca, new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), 0xff1a1a, 0.4), q.luz(marca, new THREE.RingGeometry(0.9, 1, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01)];
  // El coloso
  const grande = coloso(q.grupo, roca);
  const brazos = [-1, 1].map((s) => ({ ...brazote(q.grupo, roca), s }));
  // Lo que se lleva volando: plataformas, cajas, casas y trastos
  const botin = q.varios(16, (i) => {
    const g = q.grupoEn();
    if (i % 4 === 0) { q.pon(g, caja(2.6, 0.24, 0.9), madera); q.pon(g, caja(2.6, 0.08, 0.92), musgo, 0, 0.14); }
    else if (i % 4 === 1) { q.pon(g, caja(0.65, 0.65, 0.65), 0xd9a066); q.pon(g, caja(0.67, 0.12, 0.67), 0xf0d2a0); }
    else if (i % 4 === 2) casa(g, roca, [0xffe0b0, 0xbfe3f5, 0xf5c4d2, 0xd8f0c0][(i / 4) | 0], [0xd8432e, 0x3a5fa8, 0x7a4fa0, 0x3f8f5a][(i / 4) | 0], 0.9);
    else trasto(g, (i / 4) | 0, roca);
    return g;
  });
  const polvo = q.varios(14, (i) => q.luz(q.grupo, bola(0.4 + (i % 3) * 0.15), 0xd8d0c4, 0.7));
  let ultimo = 9;
  let [cx, cy] = [0, 0];

  return (m, t, ganando) => {
    const tr = m.truco as Golem;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const e = 0.82 + tr.trozos * 0.085;
    // Un trozo nuevo llega volando
    vienen.forEach(({ g }, i) => {
      const u = tr.nuevo / 0.24;
      g.visible = vivo && i === tr.trozos - 1 && u < 1 && !tr.todo;
      if (!g.visible) return;
      g.position.set(m.x + (1 - u) * (i % 2 ? 5 : -5), m.y + 1.3 + (1 - u) * 3, 0.3 + (1 - u) * 2);
      g.rotation.set(t * 14, t * 9, 0);
    });
    caidos.forEach(({ g }, i) => {
      const c = tr.caidos.find((x) => x.tipo === i);
      const suelto = ganando > 0.15 && i < tr.trozos;
      g.visible = (vivo && c !== undefined) || suelto;
      if (suelto) {
        // Al ganar se le caen todos alrededor
        const u = Math.min(1, (ganando - 0.15 - i * 0.05) * 2.2);
        const x = [-1.5, 1.7, -2.4, 1.05, 2.5][i];
        const alto = [0.27, 0.16, 0.06, 0.24, 0.17][i];
        g.position.set(m.x + x * Math.max(0, u), m.y + alto + Math.sin(Math.max(0, u) * Math.PI) * 1.3, i % 2 ? 0.75 : 0.25);
        g.rotation.set(i === 2 ? -Math.PI / 2 : 0, 0, i === 1 ? Math.PI / 2 : i === 0 ? 1.57 : 0);
      } else if (c) {
        const bote = Math.abs(Math.cos(c.t * 5)) * Math.max(0, 1 - c.t * 0.8);
        g.position.set(c.x + c.dir * c.t * 2.6, apoyo(c.x, c.y) + 0.3 + bote * 1.2, 0.4);
        g.rotation.set(0, 0, -c.dir * c.t * 8);
        g.scale.setScalar(Math.min(1, (1.6 - c.t) * 4));
      } 
      if (suelto) g.scale.setScalar(1);
    });

    const g = vivo ? tr.golpe : null;
    lanza.visible = g !== null && g.tipo === 2;
    if (g) { const k = Math.sin(Math.min(1, g.t / 0.3) * Math.PI); lanza.position.set(m.x + g.dir * (0.9 + k * 1.9), g.y + 0.1, 0.35); lanza.scale.set(g.dir * 1.2, 1.2, 1.2); }
    estrella.forEach((x, i) => {
      const u = g && g.tipo !== 2 ? g.t / 0.26 : -1;
      x.visible = u >= 0 && u < 1;
      if (!g || !x.visible) return;
      const cx0 = g.tipo === 5 ? m.x + g.dir * 1.1 : g.x;
      const an = i * 0.9;
      x.position.set(cx0 + Math.cos(an) * u * 0.9, g.y + Math.sin(an) * u * 0.9, 0.6);
      x.scale.setScalar(0.5 + u * 0.6);
      opaco(x, 0.95 * (1 - u));
    });
    const c = vivo ? tr.columna : null;
    columna.visible = c !== null && c.t > 0.1;
    if (c) { const k = Math.min(1, Math.max(0, c.t - 0.12) / 0.1) * Math.min(1, Math.max(0, 0.85 - c.t) / 0.25); columna.position.set(c.x, c.y - 2.7 + k * 2.7, 0); }

    const L = vivo ? tr.lanzado : null;
    const golpea = L !== null && L.roto > 0;
    lanzados.forEach(({ g: x, fuegos: fs }, i) => {
      x.visible = L !== null && L.tipo === i && (!golpea || i === 1 || i === 2);
      if (!L || !x.visible) return;
      x.scale.setScalar(i === 1 ? 1.5 : i === 3 ? 1.6 : 1.35);
      if (i === 0) { x.position.set(L.x, L.y, 0.3); x.rotation.set(0, 0, -L.dir * t * 14); }
      if (i === 1) { const k = golpea ? 0 : Math.max(0, 1 - L.t / 0.45); x.position.set(L.x, L.y + 1.75 + k * 9, 0.1); x.rotation.set(0, 0, Math.PI + (golpea ? Math.sin(L.roto * 60) * 0.06 * (0.5 - L.roto) : 0)); }
      if (i === 2) { const k = golpea ? 0 : Math.max(0, 1 - (L.t / 0.55) ** 2); x.position.set(L.x, L.y + 0.12 + k * 7, 0.2); x.rotation.set(-Math.PI / 2 + k * 0.6, 0, 0); x.scale.setScalar(2.3); }
      if (i === 3) { x.position.set(m.x, m.y + 2.6 * e + 0.3, 0.3); x.rotation.set(0, 0, Math.sin(L.t * 30) * 0.5); }
      if (i === 4) { x.position.set(L.x, L.y + Math.sin(t * 50) * 0.04, 0.3); x.rotation.set(0, L.dir * Math.PI / 2, 0); fs.forEach((f, j) => { arde(f, t + j, 3.2); f.rotation.x = -1.4; }); }
    });
    cabeza.visible = L !== null && L.tipo < 0;
    if (L) { cabeza.position.set(L.x, L.y, 0.3); cabeza.rotation.set(0, L.dir * 0.7, -L.dir * t * 16); }
    rayo.g.visible = false;
    if (L && L.tipo === 1 && golpea && L.roto < 0.3) rayo.entre(L.x, L.y + 9, L.x, L.y, t, 0.5, 0.5);
    fuegos.forEach((x, i) => {
      const u = golpea && (L!.tipo === 0 || L!.tipo === 4) ? L!.roto / 0.5 : -1;
      x.visible = u >= 0 && u < 1;
      if (!L || !x.visible) return;
      const an = i * 1.05;
      x.position.set(L.x + Math.cos(an) * u * 1.3, L.y + 0.5 + Math.sin(an) * u * 1.1, 0.5);
      x.scale.setScalar(0.5 + u * 1.3);
      opaco(x, 0.9 * (1 - u * u));
    });
    const toca = golpea && L!.tipo === 3 ? L!.roto / 0.5 : tr.campana < 0.45 && vivo ? tr.campana / 0.45 : -1;
    ondas.forEach((x, i) => {
      const u = toca * 1.4 - i * 0.13;
      x.visible = toca >= 0 && u > 0 && u < 1;
      if (!x.visible) return;
      x.position.set(m.x, m.y + 1.6 * e, 0.5);
      x.scale.setScalar(0.3 + u * (golpea ? 4.6 : 1.7));
      opaco(x, 0.9 * (1 - u));
    });

    const z = vivo ? tr.todo : null;
    const r = vivo ? tr.rodando : null;
    // Piedras: rodando, montándose o saltando al caer el coloso
    if (z) { ultimo = 0; [cx, cy] = z.blanco; } else ultimo += 1 / 60;
    cascotes.forEach((x, i) => {
      const u = ultimo / 0.9;
      x.visible = r !== null || (vivo && !z && u < 1) || (z !== null && z.n > 0 && z.t - Golem.PUNOS[z.n - 1] < 0.5);
      if (r) {
        const k = r.t / Golem.RUEDA;
        x.position.set(m.x - Math.sign(r.a[0] - r.de[0]) * (i % 8) * 0.17 * (1 - k * 0.6), m.y + 0.18 + (i % 3) * 0.16 + Math.abs(Math.sin(t * 16 + i)) * 0.25 + (k > 0.74 ? (i % 8) * 0.15 : 0), (i % 4 - 1.5) * 0.18);
        x.rotation.set(0, 0, -t * 18 - i);
        x.scale.setScalar(1.15);
      } else if (x.visible) {
        const w = z ? (z.t - Golem.PUNOS[z.n - 1]) / 0.9 : u;
        const an = i * 0.393;
        const f = z ? 0.6 : 1;
        x.position.set(cx + Math.cos(an) * w * 5 * f, Math.max(0.12, cy + 0.3 + (Math.abs(Math.sin(i * 2.7)) * 6 + 2) * f * w - 9 * w * w * f), Math.sin(an * 2) * 0.8 + 0.3);
        x.rotation.set(t * 9 + i, t * 7, 0);
        x.scale.setScalar(Math.max(0.01, (z ? 1 : 2) * (1 - w * w)));
      }
    });
    botin.forEach((x, i) => {
      const u = z ? (z.t - 0.15 - (i % 8) * 0.1) / 0.75 : -1;
      x.visible = z !== null && u > 0 && u < 1;
      if (!z || !x.visible) return;
      const an = i * 2.4;
      const d = (1 - u) ** 1.3;
      x.position.set(z.x + Math.cos(an + u * 3) * d * 9, 2.2 + Math.sin(an * 1.3) * 1.5 * d + d * 1.8, -1.6 + Math.sin(an + u * 3) * d * 2.5);
      x.rotation.set(t * 5 + i, t * 4, i);
      x.scale.setScalar(0.6 + d * 0.6);
    });
    polvo.forEach((x, i) => {
      x.visible = z !== null && z.t < Golem.MONTA + 0.4;
      if (!z) return;
      const u = (t * 1.6 + i / 14) % 1;
      x.position.set(z.x + Math.cos(i * 2.4) * (0.6 + u * 2.6), 0.2 + u * 0.9, -1 + Math.sin(i * 2.4) * 1.2);
      x.scale.setScalar(0.5 + u);
      opaco(x, 0.6 * (1 - u));
    });
    const vista = z !== null && z.t > 0.55;
    grande.g.visible = vista;
    brazos.forEach(({ g: x }) => { x.visible = vista; });
    marca.visible = false;
    if (z && vista) {
      const crece = Math.min(1, (z.t - 0.55) / (Golem.MONTA - 0.65));
      const cae = Math.max(0, z.t - Golem.SALTA) / (Golem.CAE - Golem.SALTA);
      const lado = Math.sign(z.blanco[0] - z.x) || 1;
      // Salta y se deja caer de barriga
      const px = z.x + (z.blanco[0] - z.x) * Math.min(1, cae * 1.3);
      const py = (cae > 0 ? Math.sin(Math.min(1, cae ** 0.8) * Math.PI) * 3.4 : 0) + (cae > 0 ? z.blanco[1] * cae : 0) - (1 - crece) * 1.2;
      const pz = -1.9 + cae * 1.5;
      const k0 = salta(crece);
      grande.g.position.set(px, py, pz);
      grande.g.rotation.set(cae * 0.9, lado * 0.4 * (1 - cae), Math.sin(t * 2) * 0.02);
      grande.g.scale.setScalar(Math.max(0.05, 0.92 * k0));
      grande.torso.rotation.set(Math.sin(t * 2.2) * 0.02, 0, 0);
      grande.cabeza.rotation.set(0.25, lado * 0.25, Math.sin(t * 1.5) * 0.05);
      grande.halo.scale.setScalar(1 + Math.sin(t * 8) * 0.18);
      const n = z.n;
      brazos.forEach(({ entre, s, puno }) => {
        const hombro = [px + s * 1.5 * k0, py + 3.3 * k0, pz + 0.3];
        const reposo = [px + s * 2.2, py + 1.3 + Math.sin(t * 2 + s) * 0.1, pz + 0.8];
        // Pega cada vez con uno
        let meta = reposo;
        if (n < 3 && (n % 2 ? 1 : -1) * lado === -s) {
          const falta = Golem.PUNOS[n] - z.t;
          if (falta < 0.75) { const sube = Math.min(1, (0.75 - falta) / 0.35); const baja = falta < 0.14 ? 1 - falta / 0.14 : 0; meta = [px + (z.blanco[0] - px) * sube, 1.3 + sube * 3.4 - baja * (4 - z.blanco[1]), pz + (0.1 - pz) * sube]; }
        }
        if (n > 0 && n <= 3 && z.t - Golem.PUNOS[n - 1] < 0.3 && ((n - 1) % 2 ? 1 : -1) * lado === -s) { const w = Math.max(0, z.t - Golem.PUNOS[n - 1] - 0.12) / 0.18; meta = [cx + (reposo[0] - cx) * w, cy + 0.7 + (reposo[1] - cy - 0.7) * w, 0.1 + (reposo[2] - 0.1) * w]; }
        if (cae > 0) meta = [px + s * 2.8, py + 3.6, pz + 1];
        entre(hombro, meta);
        puno.scale.setScalar(Math.max(0.05, k0));
      });
      const falta = (n < 3 ? Golem.PUNOS[n] : Golem.CAE) - z.t;
      marca.visible = falta < Golem.AVISO && falta > 0;
      marca.position.set(z.blanco[0], z.blanco[1] + 0.04, 0.1);
      marca.scale.setScalar(n < 3 ? 1.35 : 2.7);
      opaco(rojos[0], 0.25 + Math.abs(Math.sin(t * 18)) * 0.35);
    }
    if (L && !golpea && (L.tipo === 1 || L.tipo === 2)) { marca.visible = true; marca.position.set(L.a[0], L.a[1] + 0.04, 0.1); marca.scale.setScalar(1); }
  };
}

function arana(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [rojo, seda, oro] = a.tinte!;
  const s: Seda = { negro: a.torso, morado: a.traje!.claro, piel: a.piel, ojos: rojo, seda, oro };
  // Su sombra de verdad: barriga, cabeza y ocho patas que se mueven solas
  const sombra = q.grupoEn();
  const matSombra = new THREE.MeshBasicMaterial({ color: 0x0c0616, transparent: true, opacity: 0.5 });
  let capa = 0;
  const mancha = (geo: THREE.BufferGeometry, padre: THREE.Object3D = sombra, x = 0, z = 0) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), matSombra); m.position.set(x, -0.0015 * capa, z); m.renderOrder = capa++; padre.add(m); return m; };
  mancha(new THREE.CircleGeometry(0.42, 28).scale(1.25, 0.8, 1), sombra, -0.4);
  mancha(new THREE.CircleGeometry(0.25, 24), sombra, 0.18);
  mancha(new THREE.CircleGeometry(0.1, 16), sombra, 0.44);
  const dedos = q.varios(8, (i) => {
    const k = i % 2 ? 1 : -1;
    const g = q.grupoEn(sombra);
    g.position.set(0.3 - Math.floor(i / 2) * 0.13, 0, 0.1 * k);
    mancha(new THREE.PlaneGeometry(0.07, 0.62).translate(0, 0.31, 0), g);
    const pie = q.grupoEn(g);
    pie.position.z = -0.6;
    mancha(new THREE.PlaneGeometry(0.05, 0.6).translate(0, 0.3, 0), pie);
    return { g, pie, k, f: Math.floor(i / 2) };
  });
  // Hilos tendidos, con gotas de rocío
  const hilos = q.varios(DonaArana.HILOS, () => {
    const g = q.grupoEn();
    const hebra = q.luz(g, cil(0.022, 0.022, 1, 6).rotateZ(Math.PI / 2).translate(0.5, 0, 0), seda);
    const halo = q.luz(g, new THREE.PlaneGeometry(1, 0.16).translate(0.5, 0, 0), a.traje!.claro, 0.28);
    const gotas = q.varios(14, () => q.luz(g, bola(0.045, 1, 1.25, 1), 0xdff4ff));
    const nudos = q.varios(2, () => q.luz(g, geoTela(0.6, 8, 3, 0.014), seda));
    return { g, hebra, halo, gotas, nudos };
  });
  // Golpes
  const larga = pata(q.grupo, s, 0.09);
  const chispa = q.varios(6, (i) => { const m = q.luz(q.grupo, bola(0.34, 1, 0.12, 0.1), i % 2 ? 0xffffff : rojo, 0.95); m.rotation.z = i * 1.05; return m; });
  const arcos = q.varios(2, (i) => q.luz(q.grupo, new THREE.RingGeometry(2.2, 2.75, 44, 1, 0, Math.PI).rotateX(-1.25), i ? seda : a.traje!.claro, 0.6));
  const cuerda = q.luz(q.grupo, cil(0.03, 0.03, 1, 6), seda);
  const colgando = q.luz(q.grupo, cil(0.02, 0.02, 12, 6), seda);
  // Vueltas de seda alrededor de quien ya lleva alguna
  const vendas = q.varios(4, () => q.varios(6, (i) => { const m = q.pon(q.grupo, aro(0.36, 0.032).rotateX(Math.PI / 2), i % 2 ? seda : 0xd8d0ea); m.rotation.set(Math.sin(i * 2) * 0.3, 0, Math.cos(i * 2.4) * 0.3); return m; }));
  const preso = envoltorio(q.grupo, s);
  const jirones = q.varios(12, (i) => q.luz(q.grupo, new THREE.PlaneGeometry(0.4, 0.09), i % 3 ? seda : a.traje!.claro, 0.95));
  const marca = q.grupoEn();
  const roja = q.luz(marca, new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), 0xff1a1a, 0.4);
  q.luz(marca, new THREE.RingGeometry(0.9, 1, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01);
  // La cena
  const noche = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x07030d, 0.5);
  const tela = q.luz(q.grupo, geoTela(26, 26, 17, 0.035), seda, 0.8);
  const brillos = q.varios(30, (i) => q.luz(q.grupo, bola(0.05 + (i % 3) * 0.02), i % 4 ? 0xdff4ff : rojo));
  const ojazos = q.varios(8, (i) => { const g = q.grupoEn(); q.luz(g, bola(i < 2 ? 0.34 : 0.22, 1, 1, 0.3), rojo); q.luz(g, bola(0.1, 0.5, 1.6, 0.3), 0x1a0410, 1, 0, 0, 0.1); return g; });
  const fiera = aranaza(q.grupo, s);
  // Silla de hilo para el té
  const silla = q.grupoEn();
  q.luz(silla, geoTela(0.62, 12, 6, 0.02), seda, 1, 0, 1.25, -0.42);
  const asiento = q.luz(silla, geoTela(0.5, 12, 5, 0.022), seda, 1, 0, 0.52, -0.05);
  asiento.rotation.x = -Math.PI / 2;
  q.pon(silla, aro(0.62, 0.035), seda, 0, 1.25, -0.42);
  q.pon(silla, aro(0.5, 0.035).rotateX(Math.PI / 2), seda, 0, 0.52, -0.05);
  for (const x of [-1, 1]) for (const z of [-1, 1]) q.pon(silla, cil(0.025, 0.04, 0.54, 8), seda, 0.36 * x, 0.26, -0.05 + 0.33 * z);
  let mira = 1;
  let roto = { t: 9, x: 0, y: 0 };
  let delante = -1.1;

  return (m, t, ganando) => {
    const tr = m.truco as DonaArana;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const { cena: z, techo: c, golpe: g } = tr;
    mira += ((m.mira || 1) - mira) * 0.2;
    // En el techo solo se ve la sombra, cada vez más grande
    const alto = c ? Math.max(0, 1 - Math.max(0, c.t - DonaArana.ACECHA) * 4) : 0;
    const suelo = apoyo(m.x, m.y + 0.1);
    sombra.visible = !tr.forma && (!z || z.fase === 'luces');
    sombra.position.set(m.x, (c ? c.y : suelo) + 0.035, 0.12);
    const crece = c && c.t > DonaArana.SUBE ? 1.5 + 0.35 * (1 - alto) : z ? 1 + z.f * 1.4 : 1.05 - Math.min(0.35, (m.y - suelo) * 0.1);
    sombra.scale.set(crece * (mira < 0 ? -1 : 1), 1, crece);
    dedos.forEach(({ g: x, pie, k, f }) => {
      const anda = Math.sin(t * (2 + Math.abs(m.vx) * 3) + f * 1.7 + (k > 0 ? 0 : 1.6)) * (0.1 + Math.min(0.22, Math.abs(m.vx) * 0.05));
      // El plano apunta a -z: los de k > 0 se dan la vuelta hacia la cámara
      x.rotation.y = (k > 0 ? Math.PI : 0) + (k > 0 ? 1 : -1) * (0.75 - f * 0.5) + anda;
      pie.rotation.y = (k > 0 ? -1 : 1) * (f < 2 ? 0.7 : -0.7);
    });

    hilos.forEach(({ g: x, hebra, halo, gotas, nudos }, i) => {
      const h = vivo ? tr.hilos[i] : undefined;
      x.visible = h !== undefined;
      if (!h) return;
      const [x0, x1] = DonaArana.tramo(h);
      const [y0, y1] = [DonaArana.alto(h, x0), DonaArana.alto(h, x1)];
      const largo = Math.hypot(x1 - x0, y1 - y0);
      x.position.set(x0, y0 + Math.sin(t * 70) * 0.07 * h.vibra, 0.05 - i * 0.04);
      x.rotation.z = Math.atan2(y1 - y0, x1 - x0);
      hebra.scale.x = halo.scale.x = Math.max(0.01, largo);
      (halo.material as THREE.MeshBasicMaterial).color.setHex(h.vibra > 0.05 ? rojo : a.traje!.claro);
      opaco(halo, 0.22 + h.vibra * 0.6);
      gotas.forEach((o, j) => { o.position.set(((j + 0.5 + Math.sin(j * 3.1 + i) * 0.3) / 14) * largo, -0.045 + Math.sin(t * 60 + j) * 0.12 * h.vibra, 0.02); });
      nudos[0].position.set(0, 0, 0);
      nudos[1].position.set(largo, 0, 0);
    });

    larga.g.visible = vivo && g?.tipo === 'pata';
    if (g && larga.g.visible) {
      const k = Math.sin(Math.min(1, g.t / 0.32) * Math.PI);
      const de = [m.x - g.dir * 0.25, m.y + 1.45];
      larga.pisa([de[0], de[1], -0.1], [de[0] + (g.x - de[0]) * k, de[1] + (g.y - de[1]) * k, 0.3], 0.4 + 0.9 * k);
    }
    chispa.forEach((x, i) => {
      const u = vivo && g && g.tipo !== 'barrido' ? (g.t - (g.tipo === 'pata' ? 0.1 : 0.03)) / 0.22 : -1;
      x.visible = u >= 0 && u < 1;
      if (!g || !x.visible) return;
      x.position.set(g.x + Math.cos(i * 1.05) * u * 0.7, g.y + Math.sin(i * 1.05) * u * 0.7, 0.6);
      x.scale.setScalar(0.5 + u * 0.6);
      opaco(x, 0.95 * (1 - u));
    });
    arcos.forEach((x, i) => {
      const u = vivo && g?.tipo === 'barrido' ? g.t / 0.32 : -1;
      x.visible = u >= 0 && u < 1;
      x.position.set(m.x, m.y + 0.4, 0);
      x.rotation.y = Math.PI + (i ? -1 : 1) * u * 1.4;
      x.scale.setScalar(0.6 + u * 0.5);
      opaco(x, 0.7 * (1 - u));
    });
    const tira = vivo ? tr.tiron : null;
    cuerda.visible = tira !== null;
    if (tira) {
      const [dx, dy] = [tira.e.x - m.x, tira.e.y - m.y];
      cuerda.position.set(m.x + dx / 2, m.y + 1.2 + dy / 2, 0.3);
      cuerda.scale.y = Math.max(0.1, Math.hypot(dx, dy));
      cuerda.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    }
    const cuelga = z?.fase === 'luces' && z.f > 0.6 ? z.f : c && c.t < DonaArana.SUBE ? 1 : 0;
    colgando.visible = vivo && cuelga > 0;
    colgando.position.set(m.x, m.y + 8, -0.05);
    vendas.forEach((fila, i) => {
      const e = l.enemigos[i];
      const n = vivo && e && e.estado !== 'ko' && e.arrugado <= 0 && !z ? tr.vueltas.get(e) ?? 0 : 0;
      fila.forEach((x, j) => {
        x.visible = j < n * 3;
        if (e) x.position.set(e.x, e.y + 0.5 + j * 0.13, 0);
        if (e) x.scale.setScalar(1.05 + (j % 2) * 0.08);
      });
    });
    // Capullo: colgado, en la boca de la araña o de invitado al té
    const comida = vivo && z?.fase === 'come' && !z.mordio && z.f > 0.3 ? z.e : null;
    const colgado = vivo ? tr.presa : null;
    const te = ganando > 0.45 ? l.enemigos[0] : null;
    const quien = colgado?.e ?? comida ?? te;
    preso.g.visible = quien != null;
    preso.hilo.visible = comida === null;
    if (quien) {
      preso.viste(quien.ficha.id, quien.ficha.aspecto.botas);
      preso.mueve(t, te ? 0.6 : 1);
      const lado = m.x > LIMITE - 3 ? -1 : 1;
      if (te) { const k = salta(Math.min(1, (ganando - 0.45) * 2.5)); preso.g.position.set(m.x + lado * 1.75, m.y + 1.35 + (1 - k) * 5, 0.3); }
      else preso.g.position.set(quien.x, quien.y + 0.95, comida ? 2.75 : 0.1);
      preso.g.rotation.set(0, Math.sin(t * 1.7) * 0.4, Math.sin(t * 5) * (te ? 0.07 : 0.14));
      if (colgado) preso.g.scale.multiplyScalar(salta(Math.min(1, colgado.t / 0.2)));
      roto = { t: 0, x: quien.x, y: quien.y + 0.95 };
    } else roto.t += 1 / 60;
    jirones.forEach((x, i) => {
      const u = roto.t / 0.55;
      x.visible = vivo && u > 0 && u < 1;
      if (!x.visible) return;
      const an = i * 0.52;
      x.position.set(roto.x + Math.cos(an) * u * 1.7, roto.y + Math.sin(an) * u * 1.4 - u * u, 0.5);
      x.rotation.set(t * 8 + i, t * 6, an);
      opaco(x, 0.95 * (1 - u));
    });

    // Luces fuera, telaraña y a cenar
    const cenando = vivo && z !== null;
    noche.visible = tela.visible = cenando;
    brillos.forEach((x) => { x.visible = cenando; });
    ojazos.forEach((x) => { x.visible = false; });
    fiera.g.visible = cenando && z.fase !== 'luces';
    if (cenando) {
      const k = Math.min(1, z.t / 0.35);
      noche.position.set(z.x, 6, -2.5);
      opaco(noche, 0.78 * k);
      const abre = Math.min(1, Math.max(0, z.t - 0.45) / 0.95);
      tela.position.set(Math.max(-6, Math.min(6, z.x * 0.3)), 3.4, -2.2);
      tela.scale.setScalar(Math.max(0.01, 1 - (1 - abre) ** 3));
      tela.rotation.z = Math.sin(t * 1.5) * 0.01;
      brillos.forEach((x, i) => {
        const r = (2 + (i * 1.37) % 12) * abre;
        x.position.set(tela.position.x + Math.cos(i * 2.4) * r, 3.4 + Math.sin(i * 2.4) * r * 0.6, -2.1);
        x.scale.setScalar(0.6 + Math.abs(Math.sin(t * 3 + i)) * 0.9);
      });
      // Ocho ojos en la oscuridad, justo antes de bajar
      if (z.fase === 'luces' && z.f > 0.85) ojazos.forEach((x, i) => {
        x.visible = z.f > 0.85 + i * 0.05;
        const lado = i % 2 ? 1 : -1;
        const f = Math.floor(i / 2);
        x.position.set(m.x + lado * [0.5, 1.05, 0.35, 0.85][f], 4 + [0, 0.3, 0.75, 0.95][f], -1.6);
        x.scale.set(1, Math.sin(t * 9) > 0.96 ? 0.1 : 1, 1);
      });
      if (fiera.g.visible) {
        const baja = z.fase === 'baja' ? (1 - Math.min(1, z.f / 0.6)) ** 2 : 0;
        const u = z.fase === 'ataca' ? Math.min(1, z.f / DonaArana.AVISO) : 0;
        const salto = u > 0.65 ? (u - 0.65) / 0.35 : 0;
        const [bx, by] = z.blanco;
        fiera.g.position.set(z.x + (bx - z.x) * salto, z.y + (by - z.y) * salto + baja * 9 + Math.sin(salto * Math.PI) * 1.2, delante += ((z.fase === 'come' ? 0.7 : -1.1) - delante) * 0.2);
        const hacia = z.fase === 'caza' || z.fase === 'ataca' ? Math.max(-1, Math.min(1, (z.e ?? l.enemigos[0])?.x - z.x)) * 0.55 : 0;
        fiera.g.rotation.y += (hacia - fiera.g.rotation.y) * 0.15;
        fiera.g.scale.setScalar(1.12);
        const muerde = z.fase === 'come' ? (z.mordio ? 0 : Math.max(0, z.f - 0.6) * 2) : z.fase === 'ataca' ? u : 0.12;
        fiera.mueve(t, { anda: z.fase === 'caza' ? 1 : 0.1, abre: Math.min(1, muerde), alza: z.fase === 'ataca' ? Math.min(1, u * 2) * (1 - salto) : z.fase === 'come' && !z.mordio ? 0.45 + Math.sin(t * 24) * 0.12 : 0, encoge: baja > 0 ? Math.min(1, baja * 3) : 0 });
        fiera.cabeza.position.z = 0.85 + (z.mordio ? Math.max(0, 0.3 - (z.f - DonaArana.MUERDE)) * 3 : 0);
        colgando.visible = z.fase === 'baja';
        colgando.position.set(z.x, fiera.g.position.y + 9, -1.4);
      }
    }
    marca.visible = false;
    if (cenando && z.fase === 'ataca') { marca.visible = true; marca.position.set(z.blanco[0], z.blanco[1] + 0.05, 0.1); marca.scale.setScalar(1.6); }
    if (vivo && c && c.t > DonaArana.ACECHA - 0.2) { marca.visible = true; marca.position.set(c.x, c.y + 0.02, 0.1); marca.scale.setScalar(1.35); }
    opaco(roja, 0.2 + Math.abs(Math.sin(t * 18)) * 0.35);

    silla.visible = ganando >= 0;
    if (silla.visible) { silla.position.set(m.x, m.y, 0); silla.scale.setScalar(1.17 * salta(Math.min(1, Math.max(0.01, ganando * 4)))); }
  };
}

function mimico(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const p = arca(a);
  const e = a.tamano ?? 1;
  const falsos = q.varios(Mimico.COFRES, () => { const c = cofre(q.grupo, p, true); c.g.scale.setScalar(e); return c; });
  const larga = lengua(q.grupo, p.lengua, 14, 0.13);
  const humo = q.varios(10, (i) => q.luz(q.grupo, bola(0.3 + (i % 3) * 0.08), i % 3 ? 0xf0e6d8 : p.oro, 0.8));
  const estrella = q.varios(8, (i) => { const m = q.luz(q.grupo, bola(0.42, 1, 0.12, 0.1), i % 2 ? 0xffffff : p.ojo, 0.95); m.rotation.z = i * 0.785; return m; });
  const aire = q.varios(14, (i) => q.luz(q.grupo, caja(0.7, 0.035, 0.035), i % 3 ? 0xffffff : p.lengua, 0.7));
  const cuarto = tripas(q.grupo, p);
  // El campo entero
  const oscuro = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x14040c, 0.5);
  const fondo = bocaza(q.grupo, p);
  const suelo = q.luz(q.grupo, new THREE.PlaneGeometry(LIMITE * 2 + 6, 5).rotateX(-Math.PI / 2), p.lengua, 0.9);
  const largo = LIMITE * 2 + 4;
  const filas = [1.35, -1.15].map((z, i) => { const g = dentadura(q.grupo, p, Math.round(largo / 0.95), largo, 0.4, 1.25); g.position.set(i * 0.45, 0, z); return g; });
  const repisas = PLATAFORMAS.map((s) => {
    const g = q.grupoEn();
    g.position.set(s.x, s.y, 0);
    const n = Math.max(2, Math.round(s.ancho / 1.3));
    const ojos = q.varios(n, (i) => ojazo(g, 0.19, p.ojo, ((i + 0.5) / n - 0.5) * s.ancho, -0.14, 0.85));
    const d = dentadura(g, p, Math.round(s.ancho / 0.45), s.ancho, 0.19, 0.55);
    d.position.z = 0.7;
    return { ojos, d };
  });
  const gigante = lengua(q.grupo, p.lengua, 24, 0.55);
  const marca = q.grupoEn();
  const roja = q.luz(marca, new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), 0xff1a1a, 0.4);
  q.luz(marca, new THREE.RingGeometry(0.9, 1, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01);
  // El zapato de quien se ha comido
  const zapato = q.grupoEn();
  const suela = [q.pon(zapato, bola(0.2, 0.85, 0.7, 1.45), p.madera), q.pon(zapato, cil(0.13, 0.15, 0.2, 16), p.madera, 0, 0.13, -0.12)];
  q.pon(zapato, bola(0.2, 0.9, 0.2, 1.5), 0xffffff, 0, -0.12);
  const baba = q.varios(5, (i) => q.luz(zapato, bola(0.05 + (i % 2) * 0.03), 0x9ff06a, 0.85, Math.sin(i * 2) * 0.2, 0.1 - i * 0.05, Math.cos(i * 2) * 0.2));
  let nube = { t: 9, x: 0, y: 0 };
  let era = false;
  let anterior = '';

  return (m, t, ganando) => {
    const tr = m.truco as Mimico;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const { golpe: g, trago: b, campo: z, cambio: c } = tr;
    const dentro = vivo && b !== null && b.dentro && m.enemigos.length === 1;
    falsos.forEach((f, i) => {
      const o = tr.cofres[i];
      f.g.visible = o !== undefined && ganando < 0 && !z && !dentro;
      if (!f.g.visible) return;
      const salto = o.muerde ? Math.sin(Math.min(1, o.muerde / 0.4) * Math.PI) : 0;
      f.g.position.set(o.x, o.y + salto * 0.45, 0);
      f.g.scale.setScalar(e * salta(Math.min(1, Math.max(0.05, o.t * 4))) * (o.muerde > 0.4 ? Math.max(0.05, 1 - (o.muerde - 0.4) * 5) : 1));
      // Se abre un poquito para mirar, muy de vez en cuando
      f.mueve(t, { abre: o.muerde ? (o.muerde < 0.12 ? 1.8 : Math.max(0, 1.4 - o.muerde * 6)) : (t * 0.35 + i * 0.4) % 1.7 > 1.55 ? 0.2 : 0 });
      f.g.rotation.y = 0.25;
    });
    // Nubecilla al disfrazarse, al descubrirse y al cambiar de sitio
    const es = tr.disfraz !== null;
    if (vivo && es !== era) nube = { t: 0, x: m.x, y: m.y + 0.5 };
    era = es;
    const modo = c ? (c.t < Mimico.CAMBIA ? 'va' : 'cae') : '';
    if (modo !== anterior && c) nube = { t: 0, x: modo === 'va' ? c.de[0] : c.a[0], y: (modo === 'va' ? c.de[1] : c.a[1] + 2.2) + 0.5 };
    anterior = modo;
    nube.t += 1 / 60;
    humo.forEach((x, i) => {
      const u = nube.t / 0.4;
      x.visible = vivo && u < 1 && !dentro;
      x.position.set(nube.x + Math.cos(i * 0.63) * (0.3 + u * 0.8), nube.y + Math.sin(i * 0.63) * (0.2 + u * 0.6), 0.5);
      x.scale.setScalar(1.2 - u);
      opaco(x, 0.8 * (1 - u));
    });
    const tira = vivo && g?.tipo === 'lengua';
    larga.g.visible = tira;
    if (tira) {
      const k = g.t < 0.1 ? g.t / 0.1 : Math.max(0, 1 - (g.t - 0.13) / 0.17);
      const de = [m.x + g.dir * 0.35, m.y + 1.08, 0.25];
      larga.tiende(de, [de[0] + (g.x - de[0]) * Math.min(1, k), de[1] + (g.y - de[1]) * Math.min(1, k), 0.35], 0.18, t * 25);
    }
    // Bocados: suyo, de un cofre o al cerrar la tapa
    const falso = tr.cofres.find((o) => o.muerde > 0.1 && o.muerde < 0.35);
    const chasca = tr.bocado < 0.4 && tr.bocado > 0.12 ? [tr.bocado - 0.12, m.x + m.mira * 0.8, m.y + 1] : g?.tipo === 'clac' && g.t > 0.26 ? [g.t - 0.26, g.x + g.dir * 0.4, g.y + 0.9] : falso ? [falso.muerde - 0.1, falso.x, falso.y + 0.9] : null;
    estrella.forEach((x, i) => {
      const u = chasca && vivo ? chasca[0] / 0.24 : 2;
      x.visible = u < 1;
      if (!chasca || !x.visible) return;
      x.position.set(chasca[1] + Math.cos(i * 0.785) * (0.3 + u), chasca[2] + Math.sin(i * 0.785) * (0.3 + u), 0.8);
      x.scale.setScalar(0.6 + u * 0.7);
      opaco(x, 0.95 * (1 - u));
    });
    aire.forEach((x, i) => {
      x.visible = vivo && b !== null && !b.dentro;
      if (!b || !x.visible) return;
      const u = (t * 3 + i / 14) % 1;
      x.position.set(m.x + b.dir * (0.5 + (1 - u) * 4.6), m.y + 1 + Math.sin(i * 2.4) * (1 - u) * 1.3, 0.4);
      x.rotation.z = -Math.sin(i * 2.4) * 0.3 * -b.dir;
    });
    cuarto.g.visible = dentro;
    if (dentro) {
      cuarto.g.position.set(b.x, b.y, 0);
      // Las muelas bajan justo cuando toca
      const falta = Math.min(...Mimico.MASTICA.map((x) => Math.abs(b.t - x)));
      cuarto.mueve(t, Math.max(0, 1 - falta / 0.2));
    }

    const todo = vivo && z !== null && z.t > 1.1;
    oscuro.visible = fondo.g.visible = suelo.visible = todo;
    filas.forEach((x) => { x.visible = todo; });
    repisas.forEach(({ ojos, d }) => { d.visible = todo; ojos.forEach((o) => { o.g.visible = todo; }); });
    gigante.g.visible = marca.visible = false;
    if (todo) {
      const k = Math.min(1, (z.t - 1.1) / 0.6);
      const mira = l.enemigos[0];
      oscuro.position.set(0, 6, -3.2);
      opaco(oscuro, 0.72 * k);
      suelo.position.set(0, 0.03, 0);
      opaco(suelo, 0.9 * k);
      // Los dientes asoman, se levantan al avisar y se cierran de golpe
      const falta = z.n < 3 ? Mimico.BOCADOS[z.n] - z.t : 9;
      const hace = z.n > 0 ? z.t - Mimico.BOCADOS[z.n - 1] : 9;
      const aviso = falta < Mimico.AVISO ? 1 - falta / Mimico.AVISO : 0;
      const cierra = hace < 0.3 ? 1 - hace / 0.3 : 0;
      const alto = (0.28 + aviso * 0.3 + Math.sin(t * 45) * 0.05 * aviso + cierra * 1.1) * k;
      filas.forEach((x) => { x.scale.set(1, alto, 1); });
      const cerca = Math.max(-LIMITE + 9, Math.min(LIMITE - 9, mira.x));
      fondo.g.position.x += (cerca - fondo.g.position.x) * 0.06;
      fondo.g.position.y = 3.1;
      fondo.g.position.z = -3;
      fondo.g.scale.setScalar(0.9 * salta(k));
      fondo.labios.scale.y = Math.max(0.12, (0.75 + aviso * 0.45 + Math.sin(t * 2) * 0.05) * (1 - cierra * 0.85));
      fondo.ojos.forEach(({ g: o, pupila }, i) => {
        o.scale.y = Math.sin(t * 1.4 + i * 0.1) > 0.985 ? 0.08 : 1;
        pupila.position.x = Math.max(-0.5, Math.min(0.5, (mira.x - fondo.g.position.x - (i ? 4.6 : -4.6)) * 0.08));
        pupila.position.y = -0.35;
      });
      repisas.forEach(({ ojos, d }, j) => {
        d.scale.y = alto * 0.95;
        ojos.forEach((o, i) => { o.g.scale.y = Math.sin(t * 1.9 + i + j) > 0.96 ? 0.08 : k; o.pupila.position.x = Math.max(-0.07, Math.min(0.07, (mira.x - PLATAFORMAS[j].x) * 0.03)); });
      });
      const u = z.t - Mimico.LENGUA;
      if (z.n >= 3 && u > -0.5 && !z.escupio) {
        const [x, y] = z.blanco;
        marca.visible = u < 0;
        marca.position.set(x, y + 0.06, 0.2);
        marca.scale.setScalar(1.5);
        opaco(roja, 0.25 + Math.abs(Math.sin(t * 18)) * 0.35);
        gigante.g.visible = true;
        const sale = Math.min(1, (u + 0.5) / 0.5);
        const vuelve = z.e ? Math.max(0, u / (Mimico.FIN - Mimico.LENGUA) - 0.45) / 0.55 : Math.min(1, Math.max(0, u - 0.1) * 4);
        const raiz = [fondo.g.position.x, 2.6, -2.7];
        const sube = z.e && u > 0 ? Math.min(1, (u / (Mimico.FIN - Mimico.LENGUA)) * 2.4) * 1.8 : 0;
        const meta = [x, y + (u < 0 ? 0.6 + (1 - sale) * 4 : 0.7 + sube), 0.4];
        const w = (u < 0 ? sale : 1) * (1 - vuelve);
        gigante.tiende(raiz, raiz.map((r, i) => r + (meta[i] - r) * w), 2.4 * w, t * 8);
      }
    }
    if (z && z.t <= 1.1) fondo.g.position.x = 0;

    zapato.visible = ganando > 0.12;
    if (zapato.visible) {
      const u = Math.min(1, (ganando - 0.12) / 0.55);
      const color = m.enemigos[0].ficha.aspecto.botas;
      if (zapato.userData.color !== color) { zapato.userData.color = color; suela.forEach((x) => { x.material = dibujo(color); }); }
      const lado = m.x > LIMITE - 3 ? -1 : 1;
      zapato.position.set(m.x + lado * (0.2 + u * 1.7), m.y + 0.9 * (1 - u) + 0.16 + Math.sin(u * Math.PI) * 1.5, 0.7);
      zapato.rotation.set(0, 0.9 * lado, (1 - u) * 7);
      baba.forEach((x, i) => { x.scale.y = 1 + Math.sin(t * 4 + i) * 0.3; });
    }
  };
}

function enterrador(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const p = metalDe(a);
  // Los mundos: un disco de cielo que crece desde la puerta, el suelo teñido y lo que hay dentro
  const cielos = [0, 1, 2, 3].map((i) => {
    const w = mundo(q.grupo, i, p, LIMITE * 2 + 8);
    const disco_ = new THREE.Mesh(new THREE.CircleGeometry(1, 64), w.fondo);
    q.grupo.add(disco_);
    const suelo = q.luz(q.grupo, new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), w.suelo, 0.35);
    return { ...w, disco: disco_, suelo };
  });
  const canto = q.varios(3, (i) => q.luz(q.grupo, new THREE.RingGeometry(0.965, 1, 70), COLOR_MUNDO[i], 0.95));
  const grande = [0, 1, 2, 3].map((i) => puerta(q.grupo, p, 1.7, 3.1, COLOR_MUNDO[i]));
  const letreros = [0, 1, 2, 3].map((i) => { const g = simbolo(grande[i].g, i); g.position.set(0, 3.75, 0.1); g.scale.setScalar(1.9); return g; });
  const chicas = q.varios(2, () => puerta(q.grupo, p, 0.95, 2.1, p.luz));
  // Tajo
  const tajo = q.grupoEn();
  const hojas = [q.luz(tajo, new THREE.RingGeometry(1.3, 2.7, 32, 1, -0.95, 2.1), a.tinte![2], 0.65), q.luz(tajo, new THREE.RingGeometry(2, 2.55, 32, 1, -0.85, 1.9), 0xffffff, 0.9, 0, 0, 0.01)];
  // Trampilla: agujero con estrellas y dos hojas
  const trampa = q.grupoEn();
  const hoyo = q.luz(trampa, new THREE.PlaneGeometry(1.9, 1.5).rotateX(-Math.PI / 2), 0x0a0820, 1, 0, 0.03);
  q.varios(12, (i) => q.luz(trampa, bola(0.03), 0xfff3c8, 1, Math.sin(i * 2.4) * 0.8, 0.045, Math.cos(i * 3.1) * 0.6));
  const tapas = [-1, 1].map((s) => { const g = q.grupoEn(trampa); g.position.set(0.95 * s, 0.04, 0); q.pon(g, caja(0.95, 0.07, 1.5), p.hierro, -0.475 * s); q.pon(g, caja(0.7, 0.09, 0.12), p.oro, -0.45 * s, 0, 0.4); return { g, s }; });
  const arriba = q.luz(q.grupo, new THREE.RingGeometry(0.55, 0.8, 40).rotateX(-Math.PI / 2 + 0.35), p.luz, 0.9);
  const espadas = q.varios(10, () => { const g = espadon(q.grupo, p.claro, p.oro, 0xff4a4a); g.rotation.x = Math.PI; g.scale.setScalar(1.25); return g; });
  const marcas = q.varios(10, () => { const g = q.grupoEn(); q.luz(g, new THREE.CircleGeometry(0.7, 30).rotateX(-Math.PI / 2), 0xff1a1a, 0.35); q.luz(g, new THREE.RingGeometry(0.6, 0.7, 34).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01); return g; });
  const candados = q.varios(4, () => candado(q.grupo, p));
  const viento = q.varios(14, (i) => q.luz(q.grupo, caja(0.9, 0.05, 0.05), i % 2 ? 0xffffff : p.luz, 0.8));
  // Fin del mundo: dos hojas enormes con media cerradura cada una
  const hojaza = (s: number) => {
    const g = q.grupoEn();
    const f = new THREE.Shape();
    f.moveTo(1, 0);
    f.lineTo(24, 0);
    f.lineTo(24, 15);
    f.lineTo(0, 15);
    f.lineTo(0, 3.35);
    f.absarc(0, 2.15, 1.2, Math.PI / 2, -0.75, true);
    f.lineTo(1.3, 0);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.6, bevelEnabled: false });
    if (s < 0) { geo.scale(-1, 1, 1); const ix = geo.attributes.position; const n = ix.count; for (let i = 0; i < n; i += 3) for (const at of [ix, geo.attributes.normal]) { const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]; at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)); at.setXYZ(i + 1, x, y, z); } geo.computeVertexNormals(); }
    q.pon(g, geo, p.hierro);
    for (const y of [4.6, 8.4]) q.pon(g, caja(20, 0.55, 0.2), p.oro, 11.5 * s, y, 0.65);
    for (let i = 0; i < 6; i++) q.pon(g, bola(0.22), p.claro, (3 + i * 3) * s, 4.6, 0.8);
    for (let i = 0; i < 10; i++) { const m = q.luz(g, bola(0.07), 0xfff3c8, 1, (1.8 + (i * 2.3) % 9) * s, 0.8 + (i * 1.7) % 3.2, 0.64); m.scale.z = 0.3; }
    return g;
  };
  const alas = [hojaza(-1), hojaza(1)];
  const hueco = q.grupoEn();
  const luzSuelo = q.luz(hueco, new THREE.CircleGeometry(Enterrador.HUECO, 40).rotateX(-Math.PI / 2), 0x7fffb0, 0.5);
  q.luz(hueco, new THREE.RingGeometry(Enterrador.HUECO * 0.9, Enterrador.HUECO, 44).rotateX(-Math.PI / 2), 0xffffff, 0.95, 0, 0.01);
  const haz = q.luz(hueco, cil(0.9, 1.25, 4.4, 30).translate(0, 2.2, 0), 0x7fffb0, 0.25);
  const flecha = q.luz(hueco, cono(0.35, 0.7, 4).rotateX(Math.PI), 0xffffff, 1, 0, 3.4);
  // Al ganar: la puertecita con el rival dentro
  const carcel = puerta(q.grupo, p, 0.75, 1.25, a.tinte![2]);
  let preso: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as Enterrador;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const { golpe: g, abre: b, trampa: c, paso_: d, fin: f } = tr;
    relojNoche.value = t;
    // Con tres a la vez, el cielo es el del primero y se mezclan las cosas de todos
    cielos.forEach((w, i) => {
      const u = vivo ? tr.mundos.find((x) => x.que === i) : undefined;
      const k = u ? Math.min(1, u.t / 0.55, (u.dura - u.t) / 0.4) : 0;
      const manda = u !== undefined && (tr.mundos.length === 1 || i === 0);
      w.g.visible = u !== undefined && k > 0.25;
      w.disco.visible = w.suelo.visible = manda;
      if (!u) return;
      const r = Math.max(0.01, k * k * 48);
      w.disco.position.set(u.x, 1.6, -2.75);
      w.disco.scale.setScalar(r);
      w.suelo.position.set(u.x, 0.022, 0);
      w.suelo.scale.set(r, 1, Math.min(r, 6));
      w.g.scale.setScalar(Math.min(1, Math.max(0.01, (k - 0.25) / 0.75)));
      w.mueve(t);
    });
    canto.forEach((x, i) => {
      const u = vivo ? tr.mundos[i] : undefined;
      x.visible = u !== undefined && u.t < 0.55;
      if (!u) return;
      (x.material as THREE.MeshBasicMaterial).color.setHex(COLOR_MUNDO[u.que]);
      x.position.set(u.x, 1.6, 0.8);
      x.scale.setScalar(0.5 + (u.t / 0.55) ** 2 * 20);
      opaco(x, 0.95 * (1 - u.t / 0.55));
    });
    // Puertas de los mundos
    grande.forEach((x, i) => {
      const tres = vivo && f !== null && f.t < Enterrador.TRES + 0.7 && i < 3;
      const una = vivo && b !== null && b.que === i;
      x.g.visible = tres || una;
      letreros[i].rotation.y = Math.sin(t * 3) * 0.4;
      if (una) {
        const e = salta(Math.min(1, b.t / 0.2)) * Math.min(1, Math.max(0.01, (1.15 - b.t) * 5));
        x.g.position.set(b.x, b.y, -0.75);
        x.g.scale.setScalar(Math.max(0.01, e));
        x.abre(Math.min(1, Math.max(0, b.t - Enterrador.ABRE) / 0.14));
      } else if (tres) {
        const e = salta(Math.min(1, Math.max(0.01, f.t * 2.5 - i * 0.45))) * Math.min(1, Math.max(0.01, (Enterrador.TRES + 0.7 - f.t) * 4));
        x.g.position.set(Math.max(4 - LIMITE, Math.min(LIMITE - 4, f.x)) + (i - 1) * 3.6, 0, -1.4);
        x.g.scale.setScalar(Math.max(0.01, e * 1.35));
        x.abre(Math.min(1, Math.max(0, f.t - Enterrador.TRES + 0.1) / 0.15));
      }
    });
    viento.forEach((x, i) => {
      const u = vivo && b && b.hecho ? (b.t - Enterrador.ABRE) / 0.4 - (i % 4) * 0.08 : -1;
      x.visible = u > 0 && u < 1;
      if (!b || !x.visible) return;
      x.position.set(b.x + b.dir * (0.4 + u * 4.5), b.y + 0.35 + (i % 7) * 0.38, 0.5);
      opaco(x, 0.8 * (1 - u));
    });
    // Las puertecitas del doble salto
    chicas.forEach((x, i) => {
      const u = d ? (i ? d.t - 0.1 : d.t) : -1;
      const dura = i ? 0.55 : 0.3;
      x.g.visible = vivo && u > 0 && u < dura;
      if (!d || !x.g.visible) return;
      const [px, py] = i ? d.a : d.de;
      x.g.position.set(px, py, -0.45);
      x.g.scale.setScalar(Math.max(0.01, Math.min(1, u / 0.07, (dura - u) / 0.12)));
      x.abre(i ? Math.min(1, Math.max(0, d.t - Enterrador.SALE + 0.06) / 0.08) : Math.max(0, 1 - u / 0.2));
    });
    tajo.visible = vivo && g !== null && g.t < 0.24;
    if (g) {
      const u = g.t / 0.24;
      tajo.position.set(m.x, m.y + 1.05, 0.5);
      tajo.scale.set(g.dir, 1, 1);
      tajo.rotation.z = (1.1 - 2 * u) * g.dir;
      (hojas[0].material as THREE.MeshBasicMaterial).color.setHex(g.n >= 2 ? p.oro : a.tinte![2]);
      hojas.forEach((x) => opaco(x, 0.9 * (1 - u * u)));
    }
    // Trampilla y agujero del cielo
    trampa.visible = vivo && c !== null && c.t > 0.06;
    arriba.visible = false;
    if (c) {
      trampa.position.set(c.x, c.y, 0.1);
      const abre = Math.min(1, Math.max(0, c.t - Enterrador.TRAMPA) / 0.09) * (c.e ? Math.max(0, Math.min(1, (Enterrador.HUNDE + 0.12 - c.t) / 0.12)) : Math.max(0, Math.min(1, (0.68 - c.t) / 0.12)));
      hoyo.visible = abre > 0.02;
      tapas.forEach(({ g: x, s }) => { x.rotation.z = abre * 1.9 * -s; });
      if (trampa.visible && c.e && c.t > Enterrador.HUNDE - 0.1 && !c.pego) { arriba.visible = true; arriba.position.set(c.x, c.y + 5.6, 0); arriba.scale.setScalar(1.3 + Math.sin(t * 20) * 0.08); }
    }
    espadas.forEach((x, i) => {
      const s = vivo ? tr.espadas[i] : undefined;
      x.visible = s !== undefined;
      marcas[i].visible = s !== undefined && !s.pego;
      if (!s) return;
      const k = Math.min(1, s.t / Enterrador.CAE_ESPADA);
      x.position.set(s.x, s.y + 1.75 + (1 - k * k) * 9 - (s.t > 0.9 ? (s.t - 0.9) * 8 : 0), 0.15);
      x.rotation.z = s.pego ? Math.sin(s.t * 70) * 0.07 * Math.max(0, 0.8 - s.t) : 0;
      marcas[i].position.set(s.x, s.y + 0.04, 0.1);
      marcas[i].scale.setScalar(1.3 - k * 0.4);
    });
    candados.forEach((x, i) => {
      const s = vivo ? tr.candados[i] : undefined;
      x.visible = s !== undefined && s.e.arrugado <= 0;
      if (!s) return;
      x.position.set(s.e.x, s.e.y + 0.95, 0.55);
      x.scale.setScalar(1.15 * salta(Math.min(1, Math.max(0.05, (4 - s.t) * 5))) * Math.min(1, s.t * 5));
      x.rotation.z = Math.sin(t * 6) * 0.12;
    });
    // El mundo se cierra
    const w = vivo && f && f.t > Enterrador.CLAVA ? f : null;
    alas.forEach((x) => { x.visible = w !== null; });
    hueco.visible = w !== null && !w.cerro;
    if (w) {
      const k = Math.min(1, (w.t - Enterrador.CLAVA) / (Enterrador.CIERRA - Enterrador.CLAVA));
      const fuera = Math.max(0, w.t - Enterrador.CIERRA - 0.35) / 0.35;
      // Despacio al principio; el portazo, al final
      const sep = k < 0.86 ? 15 - 7.5 * (k / 0.86) : 7.5 * (1 - ((k - 0.86) / 0.14) ** 2);
      alas.forEach((x, i) => { x.position.set(w.hueco + (i ? 1 : -1) * (sep + fuera * 20) + Math.sin(t * 60) * 0.03 * k, 0, 1.15); });
      hueco.position.set(w.hueco, 0.05, 0);
      opaco(luzSuelo, 0.35 + Math.abs(Math.sin(t * 10)) * 0.4);
      opaco(haz, 0.18 + Math.sin(t * 10) * 0.07);
      flecha.position.y = 3.3 + Math.sin(t * 9) * 0.25;
    }
    // Lo encierra, echa la llave y se lo cuelga del cinturón
    const gana = ganando > 0.1;
    carcel.g.visible = gana && ganando < 2.6;
    if (gana) {
      const e = m.enemigos[0];
      if (quien !== e.ficha.id) { preso?.g.removeFromParent(); preso = figurita(e.ficha); quien = e.ficha.id; preso.g.scale.setScalar(0.8); carcel.g.add(preso.g); }
      const lado = -1; // el de la mano de la llave
      const guarda = Math.min(1, Math.max(0, ganando - 1.55) / 0.4);
      const nace = salta(Math.min(1, (ganando - 0.1) * 5));
      carcel.g.position.set(m.x + lado * 1.75 * (1 - guarda), m.y + 0.95 * guarda + Math.sin(guarda * Math.PI) * 0.8, 0.55);
      carcel.g.scale.setScalar(Math.max(0.01, nace * 1.3 * (1 - guarda * 0.88)));
      carcel.g.rotation.set(0, guarda * 6, ganando < 1.3 ? Math.sin(t * 34) * 0.05 : 0);
      carcel.abre(Math.max(0, 1 - Math.max(0, ganando - 0.95) / 0.16) * 0.95);
      preso!.g.position.set(Math.sin(t * 17) * 0.06, Math.abs(Math.sin(t * 13)) * 0.12, 0.05);
      preso!.g.visible = ganando < 1.12;
    }
  };
}

function tresmuertes(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [verde, marfil, espectro, oro] = a.tinte!;
  const { claro: rojo, oscuro } = a.traje!;
  const cuerpo = { hueso: marfil, zombi: verde, ropa: a.torso, fantasma: espectro, ojo: a.ojos!, sombrero: oscuro, cinta: rojo };
  const [piedra, letra] = [0x8d93a8, 0x3a3f55];
  const balas = q.varios(10, () => { const g = q.grupoEn(); q.pon(g, new THREE.CapsuleGeometry(0.075, 0.16, 4, 10).rotateZ(Math.PI / 2), oro); q.luz(g, cono(0.07, 0.95).rotateZ(Math.PI / 2), 0xfff0b0, 0.6, -0.55); return g; });
  const voladores = q.varios(3, () => hueso(q.grupo, marfil, 0.36, 0.07));
  const pinchos = q.varios(12, (i) => { const g = q.grupoEn(); q.pon(g, cono(0.17, 1.15, 7), marfil, 0, 0.5); q.pon(g, cono(0.1, 0.7, 7), marfil, 0.2, 0.28).rotation.z = -0.4; g.rotation.y = i; return g; });
  const brazo = brazoSuelto(q.grupo, verde, a.torso, marfil);
  const torbellino = q.varios(16, (i) => hueso(q.grupo, marfil, 0.2 + (i % 3) * 0.07, 0.05));
  const cara = q.grupoEn();
  const testa = muerto(cara, 1, cuerpo);
  testa.g.scale.setScalar(0.75);
  const anillos = q.varios(3, () => q.luz(q.grupo, aro(1.4, 0.05).rotateX(Math.PI / 2), 0xffffff, 0.6));
  const zarpa = q.varios(3, () => q.luz(q.grupo, new THREE.RingGeometry(0.95, 1.1, 24, 1, -0.9, 1.9), 0xffffff, 0.9));
  // Metido dentro: ojos y manos de fantasma asoman por el rival
  const poseido = q.grupoEn();
  const dueno = muerto(poseido, 2, cuerpo);
  const cajon = ataud(q.grupo, 0x5c3a2c, oro, 0x7a2433);
  const polvo = q.varios(12, (i) => q.luz(q.grupo, bola(0.16 + (i % 4) * 0.05), i % 3 ? 0xb8a088 : 0x8a7868, 0.7));
  // Resurrección
  const suya = lapida(q.grupo, piedra, letra, 0);
  const montones = q.varios(4, () => { const g = q.grupoEn(); q.pon(g, bola(0.62, 1.2, 0.34, 0.8), 0x5a4238); for (let i = 0; i < 5; i++) q.pon(g, bola(0.12), 0x6e5244, Math.sin(i * 2.4) * 0.6, 0.12, Math.cos(i * 2.4) * 0.4); return g; });
  const rayo = q.luz(q.grupo, cil(0.35, 1.1, 9, 24).translate(0, 4.5, 0), espectro, 0.35);
  const almas = q.varios(8, () => q.luz(q.grupo, bola(0.1, 1, 1.7, 1), espectro, 0.8));
  // Ulti: atardecer rojo, tres tumbas y tres muertos
  const cielo = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x4a0a18, 0.62);
  const sol = q.luz(q.grupo, new THREE.CircleGeometry(4.2, 60), 0xff5a2a, 0.95);
  const rayas = q.varios(4, (i) => q.luz(q.grupo, new THREE.PlaneGeometry(9, 0.16 + i * 0.09), 0x4a0a18, 1));
  const cactus = q.varios(5, (i) => { const g = q.grupoEn(); for (const [x, y, h] of [[0, 1.2, 2.4], [-0.55, 1.5, 0.8], [0.55, 1.8, 0.9]]) q.luz(g, new THREE.CapsuleGeometry(0.2, h, 5, 10), 0x1c0a16, 1, x, y); q.luz(g, caja(1.1, 0.2, 0.2), 0x1c0a16, 1, 0, 1.15); g.scale.setScalar(1 + (i % 3) * 0.4); return g; });
  const tumbas = q.varios(3, (i) => lapida(q.grupo, piedra, letra, 1 + (i % 2)));
  const muertos = [0, 1, 2].map((i) => muerto(q.grupo, i, cuerpo));
  const manos = q.varios(6, () => { const g = q.grupoEn(); q.pon(g, new THREE.CapsuleGeometry(0.1, 0.7, 5, 10), verde, 0, 0.35); q.pon(g, bola(0.15), verde, 0, 0.85); for (let i = -1; i <= 1; i++) q.pon(g, new THREE.CapsuleGeometry(0.035, 0.18, 4, 8), verde, i * 0.1, 1.03, 0.05).rotation.x = 0.5; return g; });
  const marca = () => { const g = q.grupoEn(); q.luz(g, new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), 0xff1a1a, 0.35); q.luz(g, new THREE.RingGeometry(0.87, 1, 34).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01); return g; };
  const marcas = q.varios(4, marca);
  const lanzados = q.varios(3, () => hueso(q.grupo, marfil, 0.55, 0.11));
  const franja = q.luz(q.grupo, new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), 0xff1a1a, 0.4);
  const tiro = [[0.42, 0xffa02a, 0.55], [0.18, 0xffffff, 1]].map(([r, c, o]) => q.luz(q.grupo, cil(r, r, 1, 20).rotateZ(Math.PI / 2).translate(0.5, 0, 0), c, o));
  // Al ganar: tres lápidas suyas, tachadas, y una nueva para el rival
  const cementerio = q.varios(4, (i) => lapida(q.grupo, i < 3 ? piedra : 0xb8bdd0, letra, i < 3 ? 2 : 0));
  let difunto: ReturnType<typeof figurita> | null = null;
  let quien = '';
  const aureola = luzMuerta(q.grupo, new THREE.TorusGeometry(0.2, 0.03, 8, 26).rotateX(1.3), 0xffe98a);

  return (m, t, ganando) => {
    const tr = m.truco as Tresmuertes;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const T = Tresmuertes;
    balas.forEach((g, i) => {
      const b = vivo ? tr.piezas[i] : undefined;
      g.visible = b !== undefined;
      if (!b) return;
      g.position.set(b.x, b.y, 0.25);
      g.rotation.z = Math.atan2(b.vy, b.vx);
      g.scale.setScalar([1.15, 1, 1.9][b.n]);
    });
    voladores.forEach((g, i) => { const h = vivo ? tr.huesos[i] : undefined; g.visible = h !== undefined; if (h) { g.position.set(h.x, h.y, 0.25); g.rotation.z = t * 26 * -h.dir; } });
    pinchos.forEach((g, i) => { const h = vivo ? tr.pinchos[i] : undefined; g.visible = h !== undefined && h.t > 0; if (h && g.visible) { g.position.set(h.x, h.y, 0); g.scale.setScalar(Math.max(0.01, Math.min(1, h.t / 0.09, (0.6 - h.t) / 0.15))); } });
    const b = vivo ? tr.brazo : null;
    brazo.g.visible = b !== null;
    if (b) {
      brazo.g.position.set(b.x, b.y + (b.e ? 0.35 : Math.abs(Math.sin(t * 14)) * 0.1), b.e ? 0.45 : 0.2);
      brazo.g.scale.set(1.5 * b.dir, 1.5, 1.5);
      brazo.g.rotation.z = b.e ? 1.1 * b.dir + Math.sin(t * 30) * 0.1 : 0;
      brazo.dedos.forEach((d, i) => { d.rotation.z = Math.sin(t * 18 + i * 1.2) * 0.5; });
    }
    const r = vivo ? tr.remolino : null;
    torbellino.forEach((g, i) => {
      g.visible = r !== null;
      if (!r) return;
      const an = t * 13 + i * 2.4;
      const e = Math.min(1, r.t * 5);
      const w = (0.7 + (i % 4) * 0.33) * e;
      g.position.set(m.x + Math.cos(an) * w, m.y + 0.2 + ((i * 0.37) % 2.1), Math.sin(an) * w * 0.6);
      g.rotation.set(an, i, t * 15 + i);
    });
    cara.visible = r !== null;
    if (r) { cara.position.set(m.x, m.y + 0.35 + Math.sin(t * 14) * 0.1, 0); cara.rotation.y = t * 11; testa.brazos.forEach((x, i) => { x.rotation.z = (i ? 1 : -1) * 1.7; }); }
    anillos.forEach((g, i) => { g.visible = r !== null; if (r) { const k = (t * 1.8 + i / 3) % 1; g.position.set(m.x, m.y + k * 2.2, 0); g.scale.set(0.7 + k * 0.55, 1, 0.5); opaco(g, 0.6 * (1 - k)); } });
    zarpa.forEach((g, i) => {
      const z = vivo ? tr.garra : null;
      g.visible = z !== null && z.t < 0.2;
      if (!z) return;
      (g.material as THREE.MeshBasicMaterial).color.setHex(tr.forma === 1 ? verde : espectro);
      g.position.set(m.x + z.dir * 0.65, m.y + 0.85 + i * 0.26, 0.55);
      g.scale.set(z.dir * (1 + z.t * 2), 1, 1);
      g.rotation.z = (0.9 - z.t * 9) * z.dir;
      opaco(g, 0.95 * (1 - z.t / 0.2));
    });
    const d = vivo ? tr.dentro : null;
    poseido.visible = d !== null && d.t > 0.2;
    if (d) {
      poseido.position.set(d.e.x + Math.sin(t * 19) * 0.05, d.e.y + 0.25 + Math.sin(t * 5) * 0.1, 0.12);
      poseido.scale.setScalar(1.12);
      poseido.rotation.y = d.e.perdido * 0.7;
      dueno.brazos.forEach((x, i) => { x.rotation.x = -1.8 + Math.sin(t * 15 + i * 2) * 0.9; });
    }
    // Ataúd
    const c = vivo ? tr.caja_ : null;
    cajon.g.visible = c !== null;
    polvo.forEach((g) => { g.visible = false; });
    if (c) {
      const cae = Math.min(1, Math.max(0, c.t - 0.12) / (T.CAE - 0.12));
      cajon.g.position.set(c.x, c.y + (1 - cae * cae) * 8, 0);
      cajon.g.rotation.z = c.t < T.CAE ? Math.sin(t * 30) * 0.06 : 0;
      cajon.g.scale.setScalar(1.05 * Math.max(0.01, Math.min(1, (1.1 - c.t) * 6)));
      cajon.abre(Math.min(1, Math.max(0, c.t - T.ABRE + 0.05) / 0.12));
      if (c.t > T.CAE) polvo.forEach((g, i) => { const k = (c.t - T.CAE) / 0.5; g.visible = k < 1; const s = i % 2 ? 1 : -1; g.position.set(c.x + s * (0.5 + k * (1.2 + (i % 4) * 0.4)), c.y + 0.2 + Math.sin(k * 3) * 0.4 * (i % 3), 0.4); opaco(g, 0.7 * (1 - k)); });
    }
    // Se levanta de su tumba
    const z = vivo ? tr.tumba : null;
    suya.visible = montones[0].visible = rayo.visible = z !== null;
    almas.forEach((g, i) => { g.visible = z !== null; if (z) { const k = (z.t * 1.4 + i / 8) % 1; g.position.set(z.x + Math.sin(i * 2.4 + t * 3) * 0.9, z.y + k * 3.4, Math.cos(i * 2.4) * 0.5); g.scale.setScalar(Math.sin(k * Math.PI) * 1.2); } });
    if (z) {
      const e = salta(Math.min(1, z.t * 5)) * Math.min(1, Math.max(0.01, (T.LEVANTA - z.t) * 7));
      suya.position.set(z.x - 0.1, z.y - 0.05, -0.7);
      suya.scale.setScalar(Math.max(0.01, e * 1.5));
      montones[0].position.set(z.x, z.y, 0);
      montones[0].scale.setScalar(Math.max(0.01, e));
      rayo.position.set(z.x, z.y, -0.3);
      opaco(rayo, 0.4 * Math.max(0, Math.sin(Math.min(1, z.t / T.LEVANTA) * Math.PI)));
      (rayo.material as THREE.MeshBasicMaterial).color.setHex([0, verde, marfil, espectro][tr.forma]);
    }
    // Última hora
    const h = vivo ? tr.hora : null;
    const alfa = h ? Math.min(1, h.t * 2.5, (T.DISPARO + 0.8 - h.t) * 4) : 0;
    cielo.visible = sol.visible = h !== null;
    [...rayas, ...cactus].forEach((g) => { g.visible = h !== null; });
    [...tumbas, ...manos, ...marcas, ...lanzados, ...tiro, franja].forEach((g) => { g.visible = false; });
    muertos.forEach((g) => { g.g.visible = false; });
    montones.slice(1).forEach((g) => { g.visible = false; });
    if (h) {
      opaco(cielo, 0.68 * alfa);
      cielo.position.set(m.x, 6, -3);
      const cx = Math.max(6 - LIMITE, Math.min(LIMITE - 6, (m.x + m.enemigos[0].x) / 2));
      sol.position.set(cx, 3.6 + (1 - alfa) * 5, -2.95);
      opaco(sol, 0.95 * alfa);
      rayas.forEach((g, i) => { g.position.set(cx, 2.8 - i * 0.75 + (1 - alfa) * 5, -2.93); opaco(g, alfa); });
      cactus.forEach((g, i) => { g.position.set(((i + 0.5) / 5 - 0.5) * LIMITE * 2.1, -0.1 - (1 - alfa) * 4, -2.85); });
      const sitio = (i: number) => Math.max(1 - LIMITE, Math.min(LIMITE - 1, cx + (i - 1) * 4.2 + 1));
      tumbas.forEach((g, i) => { g.visible = true; g.position.set(sitio(i), -1.6 * (1 - Math.min(1, Math.max(0, h.t * 2.2 - i * 0.35))), -1.5); g.scale.setScalar(1.35 * Math.max(0.01, alfa)); montones[i + 1].visible = true; montones[i + 1].position.set(sitio(i), 0, -1.1); montones[i + 1].scale.setScalar(Math.max(0.01, alfa)); });
      const sube = Math.min(1, Math.max(0, h.t - 0.9) / 0.4) * Math.min(1, Math.max(0, (T.DISPARO + 0.6 - h.t) * 3));
      muertos.forEach((g, i) => { g.g.visible = sube > 0; g.g.position.set(sitio(i), -2 * (1 - sube) + (i === 2 ? 0.35 + Math.sin(t * 3) * 0.12 : 0), -1); g.g.rotation.y = Math.sign(m.enemigos[0].x - sitio(i)) * 0.8; g.g.rotation.z = i === 0 ? Math.sin(t * 3) * 0.07 : 0; });
      // Manos
      if (h.t > T.MANOS - 0.55 && h.t < T.MANOS + 0.9) {
        if (h.t < T.MANOS) { marcas[3].visible = true; marcas[3].position.set(h.x, h.y + 0.04, 0.1); marcas[3].scale.setScalar(1.25); }
        else { muertos[0].g.position.y = -5; manos.forEach((g, i) => { g.visible = true; const u = Math.min(1, (h.t - T.MANOS) / 0.09, (T.MANOS + 0.9 - h.t) / 0.2); g.position.set(h.x + (i - 2.5) * 0.4, h.y - 1.2 * (1 - u), i % 2 ? 0.5 : -0.2); g.rotation.z = -(i - 2.5) * -0.16 + Math.sin(t * 20 + i) * 0.12; }); }
      }
      // Huesos
      T.HUESOS.forEach((ht, i) => {
        const p = h.blancos[i];
        if (!p || h.t > ht + 0.12) return;
        const u = Math.min(1, Math.max(0, 1 - (ht - h.t) / 0.6));
        marcas[i].visible = lanzados[i].visible = true;
        marcas[i].position.set(p[0], p[1] + 0.04, 0.1);
        marcas[i].scale.setScalar(0.95);
        lanzados[i].position.set(sitio(1) + (p[0] - sitio(1)) * u, 1.5 + (p[1] - 1.2) * u + Math.sin(u * Math.PI) * 3, -1 + u * 1.2);
        lanzados[i].rotation.z = t * 20;
        muertos[1].brazos[1].rotation.x = -2.8 + u * 1.8;
      });
      // Pasada del fantasma
      if (h.t > T.PASADA - 0.5 && h.t < T.PASADA + 0.55) {
        franja.visible = h.t < T.PASADA;
        franja.position.set(-LIMITE, h.y + 0.7, 0.3);
        franja.scale.set(LIMITE * 2, 1.2, 1);
        opaco(franja, 0.25 + Math.abs(Math.sin(t * 18)) * 0.25);
        const u = Math.max(0, h.t - T.PASADA) / 0.55;
        muertos[2].g.position.set(h.x * (LIMITE + 1 - u * (LIMITE * 2 + 2)), h.y + 0.2, 0.4);
        muertos[2].g.rotation.set(0, -h.x * 1.3, h.x * 0.8);
        muertos[2].g.scale.setScalar(1.4);
      } else muertos[2].g.scale.setScalar(1);
      // La bala
      if (h.tiro && h.t > T.DISPARO - 0.9) {
        const largo = LIMITE * 2 + 6;
        const u = h.t - T.DISPARO;
        if (u < 0) { franja.visible = true; franja.position.set(m.x + h.tiro.dir, h.tiro.y, 0.3); franja.scale.set(largo * h.tiro.dir, 0.07 + Math.max(0, 0.3 + u) * 1.2, 1); opaco(franja, 0.55 + Math.sin(t * 40) * 0.3); }
        else if (u < 0.32) tiro.forEach((g, i) => { g.visible = true; g.position.set(m.x + h.tiro!.dir * 0.9, h.tiro!.y, 0.3); const e = Math.max(0.02, 1 - u / 0.32); g.scale.set(largo * h.tiro!.dir, e * 1.6, e * 1.6); opaco(g, i ? 1 : 0.6); });
      }
    }
    // Al ganar
    const gana = ganando > 0.05;
    const lado = m.x > LIMITE - 3.5 ? -1 : 1;
    cementerio.forEach((g, i) => {
      const k = Math.min(1, Math.max(0, ganando - 0.05 - i * 0.16) * 5);
      g.visible = gana && k > 0;
      g.position.set(m.x + (i === 0 ? 0.62 : lado * (i < 3 ? -1.05 - i * 0.7 : 2.1)), m.y - 1.4 * (1 - k), i === 0 ? -0.15 : i < 3 ? -0.7 : 0.2);
      g.scale.setScalar(i === 0 ? 1.05 : 1.25);
      g.rotation.z = [0.05, -0.09, 0.07, 0][i];
    });
    aureola.visible = gana && ganando > 0.8;
    if (gana) {
      const e = m.enemigos[0];
      if (quien !== e.ficha.id) { difunto?.g.removeFromParent(); difunto = figurita(e.ficha); quien = e.ficha.id; difunto.g.scale.setScalar(0.9); q.grupo.add(difunto.g); difunto.g.traverse((x) => { if (x instanceof THREE.Mesh && x.material instanceof THREE.MeshLambertMaterial) { x.material.transparent = true; x.material.opacity = 0.72; x.material.emissive.setHex(espectro).multiplyScalar(0.35); } }); }
      const u = Math.max(0, ganando - 0.75);
      const x = m.x + lado * 2.1;
      difunto!.g.visible = u > 0;
      difunto!.g.position.set(x + Math.sin(t * 3) * 0.12, m.y + 0.5 + Math.min(1.1, u * 1.1), 0.45);
      difunto!.g.rotation.y = Math.sin(t * 2) * 0.4;
      difunto!.brazos.forEach((y, i) => { y.rotation.z = (i ? 1 : -1) * (1.3 + Math.sin(t * 9) * 0.35); });
      aureola.position.set(difunto!.g.position.x, difunto!.g.position.y + 1.2, 0.45);
    } else if (difunto) difunto.g.visible = false;
  };
}

function cuervo(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const pl = plumasDe(a);
  const vino = a.tinte![3];
  const ladrones = q.varios(3, () => pajaro(q.grupo, pl, 1.25));
  // Un cuervo por cosa robada, con ella en las garras
  const color = l.enemigos[0]?.ficha.aspecto.torso ?? 0xffffff;
  const colgados = [0, 1, 2, 3, 4].map((i) => { const b = pajaro(q.grupo, pl, 1.05); const o = botin(b.g, i, color); o.position.set(0, -0.45, 0); o.scale.setScalar(1.15); const h = q.luz(b.g, new THREE.CircleGeometry(0.36, 26), 0xffffff, 0.35, 0, -0.45, -0.12); return { ...b, o, h }; });
  const libres = [0, 1, 2, 3, 4].map((i) => { const g = botin(q.grupo, i, color); g.scale.setScalar(1.3); return g; });
  const nube = bandada(q.grupo, pl, 26);
  const plumas = q.varios(16, (i) => q.luz(q.grupo, new THREE.ConeGeometry(0.05, 0.3, 4).scale(1, 1, 0.3), i % 3 ? pl.pluma : pl.punta, 0.95));
  let revuelo = { t: 9, x: 0, y: 0 };
  let iba = 0;
  // Picotazo y capa
  const tajo = q.grupoEn();
  const hojas = [q.luz(tajo, new THREE.RingGeometry(1.2, 2.5, 30, 1, -0.6, 1.2), pl.punta, 0.65), q.luz(tajo, new THREE.RingGeometry(1.95, 2.35, 30, 1, -0.5, 1), 0xffffff, 0.9, 0, 0, 0.01)];
  const puno = botin(q.grupo, 4, color);
  const bota = botin(q.grupo, 1, color);
  const corro = q.varios(2, (i) => q.luz(q.grupo, new THREE.TorusGeometry(1.9 + i * 0.3, 0.07, 8, 50).rotateX(Math.PI / 2), i ? pl.punta : 0xffffff, 0.7));
  // Ulti: noche con luna y mil ojos
  const oscuro = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x070614, 0.72);
  const luna = q.grupoEn();
  q.luz(luna, new THREE.CircleGeometry(3.3, 60), 0xf4e6c0);
  q.luz(luna, new THREE.RingGeometry(3.3, 4.1, 60), 0xf4e6c0, 0.16);
  for (const [x, y, r] of [[-1.2, 0.9, 0.55], [1, -0.8, 0.75], [0.9, 1.5, 0.3]]) q.luz(luna, new THREE.CircleGeometry(r, 30), 0xdcc79a, 1, x, y, 0.01);
  const rama = q.grupoEn();
  for (const s of [-1, 1]) { q.luz(rama, new THREE.CylinderGeometry(0.1, 0.28, 9, 8).rotateZ(Math.PI / 2 - 0.12 * s), 0x05040c, 1, 6.5 * s, 0); for (let i = 0; i < 4; i++) q.luz(rama, new THREE.CylinderGeometry(0.03, 0.08, 1.6, 6), 0x05040c, 1, (4 + i * 1.6) * s, 0.7).rotation.z = 0.6 * s * (i % 2 ? 1 : -1); }
  const cielo = bandada(q.grupo, pl, 60);
  const picos = q.varios(9, () => pajaro(q.grupo, pl, 1.15));
  const bocados = q.varios(9, () => q.luz(q.grupo, bola(0.13), 0xff4a5e));
  const grande = pajaro(q.grupo, { ...pl, pluma: 0x0c0b1a }, 5.2);
  const garras = q.varios(6, (i) => { const g = q.grupoEn(); q.pon(g, new THREE.CapsuleGeometry(0.1, 0.7, 5, 10), pl.pico, 0, 0.45); q.pon(g, cono(0.12, 0.5).rotateX(Math.PI), 0x1c1424, 0, -0.1); g.rotation.z = (i % 3 - 1) * 0.55; return g; });
  const marca = q.grupoEn();
  q.luz(marca, new THREE.CircleGeometry(1.5, 34).rotateX(-Math.PI / 2), 0xff1a1a, 0.35);
  q.luz(marca, new THREE.RingGeometry(1.35, 1.5, 40).rotateX(-Math.PI / 2), 0xff1a1a, 0.95, 0, 0.01);
  // Al ganar: trono de cuervos, y al rival se lo llevan volando
  const asiento = q.varios(9, (i) => { const b = pajaro(q.grupo, pl, 0.95 + (i % 3) * 0.12); b.posado(); return b; });
  const alfombra = q.luz(q.grupo, new THREE.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), vino, 0.9);
  const mozos = q.varios(4, () => pajaro(q.grupo, pl, 0.9));
  let volado: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as ReyCuervo;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const R = ReyCuervo;
    ladrones.forEach((b, i) => {
      const c = vivo ? tr.ladrones[i] : undefined;
      b.g.visible = c !== undefined && c.t > 0;
      if (!c) return;
      b.g.position.set(c.x, c.y, 0.3);
      b.g.scale.set(1.25, 1.25, 1.25);
      b.g.rotation.y = c.dir > 0 ? 0 : Math.PI;
      b.vuela(t * 24 + i);
    });
    colgados.forEach((b, i) => {
      const c = vivo ? tr.botines.find((x) => x.que === i) : undefined;
      b.g.visible = c !== undefined;
      if (!c) return;
      const avisa = c.t > R.TIENE - 1.2 && Math.sin(t * 24) > 0;
      b.g.position.set(c.x, c.y, 0.55);
      b.g.rotation.y = Math.sin(c.t * 1.9 + tr.botines.indexOf(c) * 2.1) > 0 ? Math.PI - 0.4 : 0.4;
      b.o.rotation.y = -b.g.rotation.y;
      b.h.rotation.y = -b.g.rotation.y;
      b.o.visible = !avisa;
      b.vuela(t * 17 + i);
    });
    libres.forEach((g, i) => { const c = vivo ? tr.sueltos.find((x) => x.que === i) : undefined; g.visible = c !== undefined; if (c) { g.position.set(c.x, c.y, 0.7); g.rotation.y = t * 9; g.scale.setScalar(1.3 * (1 - c.t * 1.2)); } });
    if (tr.sueltos.length > iba) { const s = tr.sueltos[tr.sueltos.length - 1]; revuelo = { t: 0, x: s.x, y: s.y }; }
    iba = tr.sueltos.length;
    revuelo.t += 1 / 60;
    // Deshecho en bandada
    const c = vivo ? tr.bandada : null;
    nube.g.visible = c !== null;
    if (c) {
      const k = c.t / R.VUELA;
      const junta = Math.sin(k * Math.PI);
      const dir = Math.sign(c.a[0] - c.de[0]) || 1;
      for (let i = 0; i < 26; i++) {
        const an = i * 2.4 + t * 5;
        const r = (0.25 + (i % 6) * 0.16) * (0.35 + junta);
        nube.pon(i, m.x + Math.cos(an) * r - dir * (i % 5) * 0.22 * junta, m.y + 0.95 + Math.sin(an) * r, Math.sin(i * 1.7) * 0.6, dir > 0 ? 0 : Math.PI, Math.cos(k * Math.PI) * 0.5, t * 30 + i, 0.85 + (i % 3) * 0.2);
      }
      nube.listo();
    }
    plumas.forEach((g, i) => {
      const k = revuelo.t / 0.8;
      g.visible = vivo && k < 1;
      const an = i * 2.4;
      g.position.set(revuelo.x + Math.cos(an) * k * 1.5, revuelo.y + Math.sin(an) * k + k * 0.5 - k * k * 1.6, 0.6);
      g.rotation.set(t * 4 + i, 0, an + Math.sin(t * 8 + i));
      opaco(g, 1 - k);
    });
    const z = vivo ? tr.tajo : null;
    tajo.visible = z !== null && z.t < 0.22;
    puno.visible = z !== null && z.gordo && z.t < 0.28;
    if (z) {
      const u = z.t / 0.22;
      tajo.position.set(m.x + z.dir * (u * 0.4 - 0.2), m.y + 1.15, 0.5);
      tajo.scale.set(z.dir * (z.gordo ? 1.4 : 1), 1, 1);
      tajo.rotation.z = (0.8 - 1.4 * u) * z.dir;
      hojas.forEach((x) => opaco(x, 0.9 * (1 - u * u)));
      puno.position.set(m.x + z.dir * (0.8 + Math.min(1, z.t / 0.1) * 2.6), m.y + 1.2, 0.5);
      puno.scale.set(4.2 * z.dir, 4.2, 4.2);
    }
    const w = vivo ? tr.capa : null;
    corro.forEach((g, i) => { g.visible = w !== null; if (w) { const k = w.t / 0.45; g.position.set(m.x, m.y + 0.6 + i * 0.5, 0); g.scale.set(0.45 + k * 0.7, 1, 0.3 + k * 0.4); opaco(g, 0.75 * (1 - k)); } });
    bota.visible = w !== null && w.bota;
    if (w) { const k = Math.min(1, w.t / 0.16); bota.position.set(m.x + w.dir * (1 + k * 2.8), m.y + 0.9 + (1 - k) * 1.8, 0.5); bota.scale.set(5 * w.dir, 5, 5); bota.rotation.z = (1 - k) * w.dir; }
    // Festín
    const f = vivo ? tr.festin : null;
    const fin = f ? (f.e ? R.SUELTA + 0.6 : R.GARRA + 0.8) : 0;
    const alfa = f ? Math.min(1, f.t * 2.2, (fin - f.t) * 4) : 0;
    oscuro.visible = luna.visible = rama.visible = cielo.g.visible = f !== null;
    grande.g.visible = marca.visible = false;
    garras.forEach((g) => { g.visible = false; });
    picos.forEach((b) => { b.g.visible = false; });
    bocados.forEach((g) => { g.visible = false; });
    if (f) {
      const cx = Math.max(6 - LIMITE, Math.min(LIMITE - 6, (m.x + m.enemigos[0].x) / 2));
      oscuro.position.set(cx, 6, -3);
      opaco(oscuro, 0.78 * alfa);
      luna.position.set(cx + 1.5, 5 + (1 - alfa) * 7, -2.95);
      rama.position.set(cx, 5.6 + (1 - alfa) * 5, -2.7);
      for (let i = 0; i < 60; i++) {
        // Unos esperan posados y otros dan vueltas a la luna
        if (i < 22) cielo.pon(i, cx + (i < 11 ? -1 : 1) * (2.6 + (i % 11) * 0.75), 5.95 + (1 - alfa) * 5 + Math.sin(i * 3.1) * 0.25, -2.4, i % 2 ? 0.5 : Math.PI - 0.5, 0, Math.sin(t * 2 + i) > 0.9 ? t * 30 : 1.5, 0.85);
        else { const an = t * (1.1 + (i % 4) * 0.12) + i * 0.33; cielo.pon(i, cx + Math.cos(an) * (5.5 + (i % 7) * 0.8), 4.6 + Math.sin(an) * (1.6 + (i % 5) * 0.4), -1.9 + Math.sin(i) * 0.3, Math.sin(an) > 0 ? Math.PI : 0, Math.sin(an * 2) * 0.2, t * 20 + i, alfa * (0.6 + (i % 4) * 0.12)); }
      }
      cielo.listo();
      f.picos.forEach((p, i) => {
        if (!p) return;
        const T = R.PICA(i);
        const b = picos[i];
        const huye = p.estado === 2 ? f.t - T + 0.25 : 0;
        b.g.visible = f.t < T + 0.55;
        b.g.position.set(p.x + p.lado * huye * 7, p.y + huye * 7, 0.45);
        b.g.rotation.set(0, (p.estado === 0 ? -p.lado : p.estado === 1 ? Math.sign(m.x - p.x) || 1 : p.lado) > 0 ? 0 : Math.PI, p.estado === 0 ? -0.6 : 0.4);
        b.vuela(t * 26 + i);
        bocados[i].visible = p.estado === 1 && b.g.visible;
        bocados[i].position.set(p.x, p.y - 0.25, 0.6);
      });
      if (f.t > R.GARRA - 0.95) {
        const u = Math.min(1, Math.max(0, f.t - R.GARRA + 0.5) / 0.5);
        const e = f.e;
        const sube = e && !f.solto ? e.y - f.y : f.solto || f.t > R.GARRA + 0.1 ? (f.t - (f.solto ? R.SUELTA : R.GARRA)) * 14 : 0;
        const y = f.y + 3 + (1 - u * u) * 8 + sube;
        grande.g.visible = true;
        grande.g.position.set(f.x - 0.9, y, -1);
        grande.g.rotation.z = -0.12;
        grande.vuela(t * 9);
        marca.visible = f.t < R.GARRA;
        marca.position.set(f.x, f.y + 0.05, 0);
        garras.forEach((g, i) => { g.visible = true; g.position.set(f.x + ((i % 3) - 1) * 0.55, y - 2.1, i < 3 ? 0.55 : -0.45); });
      }
    }
    // Trono
    const gana = ganando > 0.05;
    alfombra.visible = gana;
    alfombra.position.set(m.x, m.y + 0.03, 0);
    alfombra.scale.set(1, 1, 0.55);
    asiento.forEach((b, i) => {
      const k = Math.min(1, Math.max(0, ganando - i * 0.035) * 4);
      b.g.visible = gana;
      const [x, y, z] = [[-0.42, 0.2, -0.1], [0.42, 0.2, -0.1], [0, 0.22, -0.35], [-0.62, 0.62, -0.3], [0.62, 0.62, -0.3], [-0.5, 1.15, -0.6], [0.5, 1.15, -0.6], [-0.42, 1.75, -0.65], [0.42, 1.75, -0.65]][i];
      const s = x < 0 ? -1 : 1;
      b.g.position.set(m.x + x + (1 - k) * s * 6, m.y + y + (1 - k) * 4, z);
      b.g.rotation.y = (s > 0 ? 0 : Math.PI) - 0.7 * s;
      if (k < 1 || Math.sin(t * 1.4 + i * 1.9) > 0.88) b.vuela(t * 25 + i); else b.posado();
    });
    const lado = m.x > LIMITE - 3.5 ? -1 : 1;
    mozos.forEach((b) => { b.g.visible = gana; });
    if (volado) volado.g.visible = gana;
    if (gana) {
      const e = m.enemigos[0];
      if (quien !== e.ficha.id) { volado?.g.removeFromParent(); volado = figurita(e.ficha); quien = e.ficha.id; q.grupo.add(volado.g); }
      const x = m.x + lado * (2 + Math.sin(t * 1.4) * 0.2);
      const y = m.y + 0.3 + Math.min(1.9, ganando * 0.95) + Math.sin(t * 6) * 0.07;
      volado!.g.position.set(x, y, 0.4);
      volado!.g.scale.setScalar(1.15);
      volado!.g.rotation.z = Math.sin(t * 5) * 0.15;
      volado!.patas.forEach((g, i) => { g.rotation.x = Math.sin(t * 16 + i * 3) * 0.9; });
      volado!.brazos.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * 2.6; });
      mozos.forEach((b, i) => { b.g.position.set(x + (i - 1.5) * 0.42, y + 1.25 + (i % 2) * 0.22, 0.4 + (i % 2 ? 0.2 : -0.2)); b.g.rotation.y = i < 2 ? Math.PI : 0; b.vuela(t * 21 + i * 1.4); });
    }
  };
}

function viboras(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const [escama, vientre, oro] = a.tinte!;
  const ojo = a.ojos!;
  const [roca, roca2] = [0xa7abba, 0x868b9e];
  // Copias en piedra: la que está cuajando, las que se quedan y las que andan
  const copias = new Map<number, THREE.Group>();
  let molde: THREE.Group | null = null;
  let deQuien: Luchador | null = null;
  const copia = (id: number, e: Luchador) => {
    let g = copias.get(id);
    if (!g) { const r = raices.get(e); g = r ? petrificar(r) : new THREE.Group(); copias.set(id, g); q.grupo.add(g); }
    return g;
  };
  const marchan = q.varios(4, () => ({ g: q.grupoEn(), id: -1 }));
  const peanas = q.varios(4, () => q.pon(q.grupo, cil(0.62, 0.7, 0.14, 8), roca2));
  const ojillos = q.varios(4, () => { const g = q.grupoEn(); for (const s of [-1, 1]) q.luz(g, bola(0.055), ojo, 1, 0.1 * s, 0, 0.28); return g; });
  // Cuánto lleva mirándola: ojo que se llena, y piedra que sube por las piernas
  const visor = q.varios(2, () => {
    const g = q.grupoEn();
    q.luz(g, new THREE.CircleGeometry(0.3, 30).scale(1.25, 0.75, 1), 0x14201c, 0.9);
    const lleno = q.luz(g, new THREE.CircleGeometry(0.25, 30).scale(1.25, 0.75, 1), ojo, 0.99, 0, 0, 0.01);
    q.luz(g, new THREE.CircleGeometry(0.16, 20).scale(0.35, 1, 1), 0x14101c, 0.98, 0, 0, 0.02);
    const costra = q.varios(12, (i) => q.pon(q.grupo, new THREE.DodecahedronGeometry(0.13 + (i % 3) * 0.035, 0), i % 2 ? roca : roca2));
    return { g, lleno, costra };
  });
  const hilos = q.varios(14, () => q.luz(q.grupo, bola(0.055), ojo, 0.8));
  const cascotes = q.varios(28, (i) => q.pon(q.grupo, new THREE.DodecahedronGeometry(0.12 + (i % 4) * 0.05, 0), i % 2 ? roca : roca2));
  const polvo = q.varios(8, () => q.luz(q.grupo, bola(0.3), 0xc9ccd8, 0.5));
  // Mordisco, coletazo, destello y muda
  const boca = q.varios(5, (i) => vibora(q.grupo, i % 2 ? escama : a.tinte![3], vientre, ojo, 6, 0.08, 0.3));
  const barrido = [0, 1].map((i) => q.luz(q.grupo, new THREE.RingGeometry(1.5 + i * 0.7, 2.8, 50, 1, 0, 4.4).rotateX(-Math.PI / 2), i ? 0xffffff : escama, 0.7));
  const haces = [-1, 1].map((s) => q.luz(q.grupo, new THREE.ConeGeometry(1.7, 7.5, 26, 1, true).rotateZ(Math.PI / 2).translate(3.75, 0, 0), s > 0 ? 0xffffff : ojo, 0.35));
  const ondas = q.varios(3, () => q.luz(q.grupo, new THREE.RingGeometry(0.86, 1, 50), ojo, 0.9));
  const piel = q.grupoEn();
  const pelleja = new THREE.MeshBasicMaterial({ color: vientre, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  for (const [r, x, y] of [[0.2, 0, 1.72], [0.2, 0, 1.3], [0.16, 0, 1], [0.2, 0.03, 0.7], [0.22, 0, 0.42], [0.26, 0.1, 0.18], [0.2, 0.45, 0.14], [0.14, 0.8, 0.1]]) { const m = new THREE.Mesh(bola(r, 1, 1.25, 0.9), pelleja); m.position.set(x, y, 0); piel.add(m); }
  const jirones = q.varios(12, () => q.luz(q.grupo, new THREE.PlaneGeometry(0.3, 0.18), vientre, 0.85));
  // Ulti
  const gris = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x4a5563, 0.72);
  const cara = caraza(q.grupo, a.piel, escama, vientre, ojo);
  const fogonazo = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), ojo, 0.4);
  const columnas = q.varios(8, (i) => { const g = q.grupoEn(); const h = 2.4 + (i * 1.7) % 2.6; q.pon(g, cil(0.42, 0.48, h, 12), roca, 0, h / 2); q.pon(g, caja(1.2, 0.25, 0.7), roca2, 0, 0.12); if (i % 3) q.pon(g, caja(1.25, 0.3, 0.7), roca2, 0, h + 0.1); else q.pon(g, cil(0.2, 0.42, 0.5, 6), roca, 0.08, h + 0.2).rotation.z = 0.3; return g; });
  // Al ganar: la estatua del rival en su pedestal, con una paloma encima
  const pedestal = q.grupoEn();
  q.pon(pedestal, caja(1.5, 0.18, 1), roca2, 0, 0.09);
  q.pon(pedestal, caja(1.2, 0.42, 0.8), roca, 0, 0.38);
  q.pon(pedestal, caja(0.6, 0.18, 0.02), oro, 0, 0.4, 0.42);
  const paloma = q.grupoEn();
  q.pon(paloma, bola(0.13, 1.4, 0.95, 0.9), 0xe6e9f4);
  q.pon(paloma, bola(0.085), 0xe6e9f4, 0.17, 0.13);
  q.pon(paloma, cono(0.03, 0.09).rotateZ(-Math.PI / 2), 0xffa24a, 0.27, 0.12);
  q.pon(paloma, caja(0.2, 0.04, 0.12), 0xb9bfd4, -0.22, 0.02);
  for (const s of [-1, 1]) q.luz(paloma, bola(0.018), 0x14101c, 1, 0.21, 0.16, 0.07 * s);

  return (m, t, ganando) => {
    const tr = m.truco as MilViboras;
    const V = MilViboras;
    const vivo = ganando < 0 && m.estado !== 'ko';
    const e0 = m.enemigos[0];
    const r0 = raices.get(e0);
    if (r0 && (deQuien !== e0 || !molde) && e0.estado === 'libre' && r0.visible && ganando < 0) { molde?.removeFromParent(); molde = petrificar(r0); deQuien = e0; q.grupo.add(molde); marchan.forEach((s) => { s.id = -1; }); }
    if (molde) molde.visible = false;
    copias.forEach((g) => { g.visible = false; });
    peanas.forEach((g) => { g.visible = false; });
    ojillos.forEach((g) => { g.visible = false; });
    if (vivo) {
      for (const p of tr.piedras) {
        const g = copia(p.id, p.e);
        g.visible = true;
        const tiembla = p.t > V.DURA_PIEDRA - 0.45 ? Math.sin(t * 65) * 0.04 : 0;
        g.position.set(p.e.x + tiembla, p.e.y, 0);
        g.scale.setScalar(1 + Math.max(0, 0.15 - p.t) * 0.8);
      }
      tr.estatuas.forEach((s, i) => { const g = copia(s.id, e0); g.visible = peanas[i].visible = true; const atras = -0.85 * Math.min(1, s.t * 3); g.position.set(s.x, s.y + 0.12, atras); g.scale.setScalar(1); peanas[i].position.set(s.x, s.y + 0.06, atras); });
      tr.soldados.forEach((s, i) => {
        if (s.t < 0 || !marchan[i]) return;
        let g = s.id ? copias.get(s.id) : undefined;
        if (!g) { const w = marchan[i]; if (w.id !== 0 && molde) { w.g.clear(); molde.visible = true; w.g.add(...molde.children.map((x) => { const y = x.clone(); y.matrixAutoUpdate = false; return y; })); molde.visible = false; w.id = 0; } g = w.g; }
        g.visible = ojillos[i].visible = true;
        // Anda a saltitos, tiesa, y para pegar se echa encima
        const pega = Math.max(0, s.pega - 0.65) / 0.3;
        const sale = Math.min(1, s.t * 3);
        g.position.set(s.x, s.y - 1.8 * (s.id ? 0 : 1 - sale) + Math.abs(Math.sin(t * 9 + i)) * 0.1, 0.1 + i * 0.05);
        g.rotation.z = Math.sin(t * 9 + i) * 0.09 - s.dir * pega * 0.6;
        g.scale.setScalar(1);
        ojillos[i].position.set(s.x + s.dir * 0.05, g.position.y + 1.68, 0.15);
        ojillos[i].rotation.y = s.dir * 0.7;
      });
      // Las copias que ya no se usan, fuera
      for (const [id, g] of copias) if (!g.visible && !tr.piedras.some((p) => p.id === id)) { g.removeFromParent(); copias.delete(id); }
    } else if (ganando < 0 && copias.size) { copias.forEach((g) => g.removeFromParent()); copias.clear(); }
    marchan.forEach((w, i) => { const s = vivo ? tr.soldados[i] : undefined; w.g.visible = s !== undefined && s.t >= 0 && !(s.id && copias.has(s.id)); });
    visor.forEach(({ g, lleno, costra }, n) => {
      const e = vivo ? m.enemigos[n] : undefined;
      const k = e ? tr.medidor(e) / 100 : 0;
      const ver = k > 0.04 && e !== undefined && e.arrugado <= 0;
      g.visible = ver;
      if (e && ver) {
        g.position.set(e.x, e.y + 2.75, 0.5);
        g.scale.setScalar(1 + (tr.mirando.has(e) ? Math.sin(t * 14) * 0.08 : 0) + k * 0.35);
        lleno.scale.set(1, Math.max(0.05, k), 1);
        (lleno.material as THREE.MeshBasicMaterial).color.setHex(k > 0.65 ? 0xff4a3a : ojo);
      }
      costra.forEach((x, i) => {
        x.visible = ver && k * 12 > i;
        if (!e || !x.visible) return;
        const an = i * 2.4;
        x.position.set(e.x + Math.cos(an) * (0.24 - i * 0.006), e.y + 0.08 + i * 0.095, 0.12 + Math.sin(an) * 0.24);
        x.rotation.set(i, i * 2, 0);
      });
    });
    const presa = vivo ? m.enemigos.find((e) => tr.mirando.has(e)) : undefined;
    hilos.forEach((g, i) => {
      g.visible = presa !== undefined;
      if (!presa) return;
      const k = (t * 1.1 + i / 14) % 1;
      g.position.set(m.x + (presa.x - m.x) * k, m.y + 1.95 + (presa.y - m.y - 0.2) * k + Math.sin(k * 14 + t * 8) * 0.13, 0.35);
      g.scale.setScalar(0.5 + k);
    });
    cascotes.forEach((g, i) => {
      const c = vivo ? tr.cascotes[Math.floor(i / 14)] : undefined;
      g.visible = c !== undefined;
      if (!c) return;
      const an = i * 2.4;
      const h = 0.4 + ((i % 7) / 7) * 1.4;
      g.position.set(c.x + Math.cos(an) * c.t * (3 + (i % 3)), Math.max(c.y + 0.08, c.y + h + c.t * (3 + (i % 4)) - c.t * c.t * 13), 0.2 + Math.sin(an) * c.t * 2);
      g.rotation.set(t * 8 + i, t * 6, 0);
      g.scale.setScalar(1.25 * Math.min(1, (0.8 - c.t) * 5));
    });
    polvo.forEach((g, i) => { const c = vivo ? tr.cascotes[Math.floor(i / 4)] : undefined; g.visible = c !== undefined; if (c) { g.position.set(c.x + (i % 4 - 1.5) * (0.4 + c.t), c.y + 0.6 + (i % 3) * 0.4 + c.t, 0.5); g.scale.setScalar(1 + c.t * 2); opaco(g, 0.5 * (1 - c.t / 0.8)); } });
    const b = vivo ? tr.mordisco : null;
    boca.forEach((v, i) => {
      v.g.visible = b !== null;
      if (!b) return;
      const u = Math.sin(Math.min(1, b.t / 0.3) * Math.PI);
      v.g.position.set(m.x + b.dir * 0.25, m.y + 1.95, 0.3);
      v.g.rotation.set(0, 0, -b.dir * (1.35 + (i - 2) * 0.17));
      v.g.scale.set(1.1 * b.dir, Math.max(0.05, u * 1.25), 1.1);
      v.testa.rotation.y = 0;
      v.mueve(t * 3 + i * 2, 0, 0.12, 1);
      v.testa.rotation.x = -1.57;
    });
    const c = vivo ? tr.cola : null;
    barrido.forEach((g, i) => { g.visible = c !== null; if (c) { g.position.set(m.x, m.y + 0.25 + i * 0.06, 0); g.rotation.y = t * 16 * c.dir; g.scale.set(1, 1, 0.5); opaco(g, 0.75 * (1 - c.t / 0.42)); } });
    const d = vivo ? tr.destello : null;
    haces.forEach((g, i) => {
      g.visible = d !== null && d.hecho && d.t < V.DESTELLO + 0.32;
      if (!d) return;
      const u = (d.t - V.DESTELLO) / 0.32;
      g.position.set(m.x + m.mira * 0.2, m.y + 1.95, 0.3);
      g.scale.set(m.mira * Math.min(1, u * 5), (i ? 0.5 : 1) * (1 - u * 0.5), 0.4);
      opaco(g, (i ? 0.7 : 0.42) * (1 - u));
    });
    ondas.forEach((g, i) => { const u = d ? (d.hecho ? -1 : 1 - d.t / V.DESTELLO - i * 0.15) : -1; g.visible = u > 0; if (g.visible) { g.position.set(m.x + m.mira * 0.1, m.y + 1.95, 0.6); g.scale.setScalar(0.1 + u * 1.7); opaco(g, 0.9 * (1 - u)); } });
    const w = vivo ? tr.muda : null;
    piel.visible = w !== null && !w.pego;
    if (w) { piel.position.set(w.x, w.y, 0); piel.scale.setScalar(1.05 + (w.t > V.REVIENTA - 0.25 ? Math.sin(t * 50) * 0.08 : 0)); piel.scale.x *= -w.mira; }
    jirones.forEach((g, i) => { const u = w && w.pego ? (w.t - V.REVIENTA) / 0.4 : -1; g.visible = u >= 0 && u < 1; if (w && g.visible) { const an = i * 2.4; g.position.set(w.x + Math.cos(an) * u * 1.9, w.y + 1 + Math.sin(an) * u * 1.5, 0.4); g.rotation.set(t * 9 + i, t * 7, i); opaco(g, 1 - u); } });
    // Jardín de piedra
    const j = vivo ? tr.jardin : null;
    const alfa = j ? Math.min(1, j.t * 2, (6.3 - j.t) * 3) : 0;
    gris.visible = cara.g.visible = j !== null;
    fogonazo.visible = false;
    columnas.forEach((g, i) => { g.visible = j !== null; if (j) g.position.set(((i + 0.5) / 8 - 0.5) * LIMITE * 2.2, -5 * (1 - Math.min(1, Math.max(0, j.t * 1.8 - (i % 4) * 0.2)) * alfa), -2.1); });
    if (j) {
      const cx = Math.max(5 - LIMITE, Math.min(LIMITE - 5, (m.x + e0.x) / 2));
      gris.position.set(cx, 6, -3.1);
      opaco(gris, 0.8 * alfa);
      cara.g.position.set(cx, 3.3 - (1 - alfa) * 9, -2.9);
      cara.g.scale.set(0.74, 0.74, 0.4);
      let k = 0;
      V.ABRE.forEach((x) => {
        if (j.t > x - 0.6 && j.t < x) k = 0.16 + Math.sin(t * 45) * 0.05; // avisa: tiemblan los párpados
        else if (j.t >= x && j.t < x + V.ABIERTOS) { k = 1.15; fogonazo.visible = true; fogonazo.position.set(cx, 5, -1.2); opaco(fogonazo, 0.42 * (1 - (j.t - x) / V.ABIERTOS)); }
      });
      cara.mueve(t, k);
    }
    // Al ganar
    const gana = ganando > 0.05;
    pedestal.visible = gana;
    paloma.visible = gana && ganando > 0.7;
    if (gana) {
      const lado = -1; // el del brazo que apoya
      const x = m.x + lado * 1.35;
      const u = salta(Math.min(1, ganando * 2.6));
      pedestal.position.set(x, m.y - 0.7 * (1 - u), -0.25);
      if (molde) { molde.visible = true; molde.position.set(x, m.y + 0.6 - 2.6 * (1 - u), -0.25); molde.scale.setScalar(0.95); }
      const v = Math.min(1, Math.max(0, ganando - 0.7) / 0.5);
      paloma.position.set(x + (1 - v) * -4, m.y + 2.72 + (1 - v) * 2 + (v >= 1 ? Math.max(0, Math.sin(t * 7)) * 0.04 : Math.sin(t * 30) * 0.1), -0.2);
      paloma.rotation.z = v >= 1 && Math.sin(t * 3) > 0.5 ? -0.35 : 0;
    }
  };
}

function kraken(q: Taller, l: Luchador): Dibujar {
  const a = l.ficha.aspecto;
  const b = bichoDe(a);
  const agua = a.tinte![3];
  const espuma = 0xe4f8ff;
  const oceano = mar(q.grupo, agua, espuma, LIMITE * 2 + 26);
  const latigo = tentaculo(q.grupo, b, 14, 0.17, 0.1);
  const olas = q.varios(6, () => {
    const g = q.grupoEn();
    const f = new THREE.Shape();
    f.moveTo(-0.95, 0); f.quadraticCurveTo(-0.3, 0.15, -0.05, 1.05); f.quadraticCurveTo(0.35, 1.45, 0.62, 0.92); f.quadraticCurveTo(0.2, 1, 0.42, 0); f.lineTo(-0.95, 0);
    const m = q.pon(g, new THREE.ExtrudeGeometry(f, { depth: 1.5, bevelEnabled: false }).translate(0, 0, -0.75), agua);
    m.castShadow = false;
    for (let i = 0; i < 6; i++) q.luz(g, bola(0.2 + (i % 3) * 0.05), espuma, 1, 0.38 + (i % 2) * 0.16, 1.16 - (i % 3) * 0.08, -0.7 + i * 0.29);
    return g;
  });
  const hierro = ancla(q.grupo, b);
  const cadena = q.varios(22, (i) => { const m = q.pon(q.grupo, new THREE.TorusGeometry(0.085, 0.027, 6, 14).scale(1.4, 1, 1), 0x9aa3b8); m.rotation.x = i % 2 ? Math.PI / 2 : 0; return m; });
  // Alcantarillas y chorro
  const tapas = q.varios(2, () => { const g = q.grupoEn(); q.luz(g, new THREE.CircleGeometry(0.72, 34).rotateX(-Math.PI / 2), 0x0a1020, 1, 0, 0.02); q.pon(g, aro(0.74, 0.07).rotateX(Math.PI / 2), 0x5c6478, 0, 0.03); const t = q.grupoEn(g); q.pon(t, cil(0.68, 0.68, 0.08, 30), 0x7a8296); for (let i = -2; i <= 2; i++) q.luz(t, caja(1 - Math.abs(i) * 0.2, 0.02, 0.07), 0x3a4152, 1, 0, 0.05, i * 0.2); return { g, t }; });
  const chorro = [[0.75, agua, 0.7], [0.45, espuma, 0.85]].map(([r, c, o]) => q.luz(q.grupo, cil(r * 0.8, r, 1, 26).translate(0, 0.5, 0), c, o));
  const gotas = q.varios(24, (i) => q.luz(q.grupo, bola(0.09 + (i % 4) * 0.035), i % 3 ? agua : espuma, 0.95));
  // Lo que agarra las piernas
  const marca = (r: number) => { const g = q.grupoEn(); const m = [q.luz(g, new THREE.CircleGeometry(r, 34).rotateX(-Math.PI / 2), 0xff1a1a, 0.45), q.luz(g, new THREE.RingGeometry(r * 0.86, r, 38).rotateX(-Math.PI / 2), 0xff1a1a, 0.98, 0, 0.01)]; m.forEach((x) => { x.renderOrder = 12; (x.material as THREE.MeshBasicMaterial).depthTest = false; }); return g; };
  const marcas = q.varios(6, () => marca(0.95));
  const marcaGorda = marca(2.1);
  const presas = q.varios(6, () => tentaculo(q.grupo, b, 9, 0.12, 0.16));
  const bocanadas = q.varios(8, () => q.luz(q.grupo, bola(0.07), espuma, 0.9));
  // El fondo del mar: todo negro menos el farol del rival
  const negro = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x020a18, 0.86);
  const velo = [[2.3, 90, 0.9], [1.9, 2.3, 0.6], [1.6, 1.9, 0.3]].map(([r0, r1, o]) => { const m = q.luz(q.grupo, new THREE.RingGeometry(r0, r1, 70), 0x020a18, o); m.renderOrder = 10; (m.material as THREE.MeshBasicMaterial).depthTest = false; return m; });
  const farol = q.luz(q.grupo, new THREE.CircleGeometry(2.1, 50), 0xffe9a0, 0.22);
  const sombras = q.varios(4, (i) => { const g = q.grupoEn(); const m = [q.luz(g, bola(1.5, 2.1, 0.7, 0.1), 0x123a58), q.luz(g, new THREE.ConeGeometry(0.9, 1.9, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.1), 0x123a58, 1, -3.6), q.luz(g, bola(0.13), i % 2 ? 0xff5a4a : b.ojo, 1, 2.1, 0.25, 0.2)]; m.forEach((x) => { x.renderOrder = 11; }); g.scale.setScalar(0.7 + i * 0.22); return g; });
  const mazas = q.varios(5, () => tentaculo(q.grupo, b, 15, 0.34, 0.42));
  // Se dibujan después de lo oscuro, para que se vean enteros
  const encima = (g: THREE.Object3D) => g.traverse((y) => { if (y instanceof THREE.Mesh) { const mt = (y.material as THREE.Material).clone(); mt.transparent = true; mt.depthWrite = true; y.material = mt; y.renderOrder = 11; } });
  mazas.forEach((g) => encima(g.g));
  const ojo = ojazoMar(q.grupo, 3.1, b);
  encima(ojo.g);
  const boca = fauces(q.grupo, b);
  encima(boca.g);
  // Al ganar: pecera por cabeza, con el rival nadando
  const pecera = q.grupoEn();
  q.luz(pecera, new THREE.SphereGeometry(0.44, 30, 20), 0x8adfff, 0.3).renderOrder = 4;
  q.luz(pecera, new THREE.SphereGeometry(0.42, 30, 14, 0, Math.PI * 2, 1.15), agua, 0.4).renderOrder = 3;
  q.pon(pecera, aro(0.3, 0.035).rotateX(Math.PI / 2), b.oro, 0, 0.34);
  for (let i = 0; i < 9; i++) q.luz(pecera, bola(0.06), [0xffd23f, 0xff8ab0, 0x7fe0c8][i % 3], 1, Math.sin(i * 2.4) * 0.17, -0.34, Math.cos(i * 2.4) * 0.17);
  const alga = q.pon(pecera, new THREE.CapsuleGeometry(0.02, 0.3, 4, 8), 0x3fae6a, 0.17, -0.18, -0.08, false);
  let nadador: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as Kraken;
    const K = Kraken;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    const e0 = m.enemigos[0];
    if (!vivo) tr.alto *= 0.95;
    oceano.sube(tr.alto, t, m.x);
    // Tentáculo que sale por la manga
    const x = vivo ? tr.latigo : null;
    latigo.g.visible = x !== null;
    if (x) {
      const u = Math.sin(Math.min(1, x.t / 0.3) * Math.PI * 0.92);
      latigo.g.position.set(m.x + x.dir * 0.55, m.y + 1.3, 0.3);
      latigo.g.rotation.set(0, 0, -x.dir * 1.57);
      latigo.g.scale.set(1, Math.max(0.05, u * (x.largo - 0.4) / 1.4), 1);
      latigo.mueve(t * 5, 0, 0.09, (1 - u) * 0.12 * x.dir);
    }
    olas.forEach((g, i) => { const o = vivo ? tr.olas[i] : undefined; g.visible = o !== undefined; if (o) { const e = Math.min(1, o.t * 9, (0.62 - o.t) * 7); g.position.set(o.x, o.y - 0.1, 0); g.scale.set(o.dir * 1.15, Math.max(0.02, e) * 1.1, 1); } });
    const n = vivo ? tr.ancla_ : null;
    hierro.visible = n !== null;
    if (n) { hierro.position.set(n.x - n.dir * 0.9, n.y, 0.3); hierro.scale.set(n.dir * 1.15, 1.15, 1.15); hierro.rotation.z = n.e || n.vuelve ? 0 : Math.sin(t * 20) * 0.08; }
    cadena.forEach((g, i) => { const largo = n ? Math.abs(n.x - n.dir * 0.9 - m.x) : 0; g.visible = n !== null && i * 0.2 < largo; if (n) g.position.set(m.x + n.dir * (0.2 + i * 0.2), m.y + 1.15 + Math.sin(i * 0.6 + t * 12) * 0.04, 0.3); });
    const c = vivo ? tr.chorro : null;
    tapas.forEach(({ g, t: tapa }, i) => {
      g.visible = c !== null && (i ? c.t > 0.18 : c.t < 0.5);
      if (!c || !g.visible) return;
      g.position.set(i ? c.x : c.de[0], i ? c.y : c.de[1], 0);
      const abre = i ? (c.t > K.SALE ? 1 : Math.abs(Math.sin(t * 40)) * 0.08) : Math.min(1, c.t * 8) * (c.t > 0.3 ? Math.max(0, 1 - (c.t - 0.3) * 8) : 1);
      tapa.position.set(abre * 1.1, i && c.t > K.SALE ? Math.max(0, Math.sin((c.t - K.SALE) * 5)) * 3 : 0.05, 0);
      tapa.rotation.z = i && c.t > K.SALE ? t * 12 : 0;
    });
    chorro.forEach((g, i) => { const u = c && c.pego ? (c.t - K.SALE) / 0.5 : -1; g.visible = u >= 0 && u < 1; if (c && g.visible) { g.position.set(c.x, c.y, 0.05 * i); g.scale.set(1 + Math.sin(t * 40) * 0.07, 4.6 * Math.sin(Math.min(1, u * 1.6 + 0.2) * Math.PI * 0.5) * (1 - u * u), 1); } });
    gotas.forEach((g, i) => { const u = c && c.pego ? (c.t - K.SALE) / 0.55 : -1; g.visible = u >= 0 && u < 1; if (c && g.visible) { const an = i * 2.4; g.position.set(c.x + Math.cos(an) * u * 2.2, c.y + 2.6 + (i % 5) * 0.5 * u - u * u * 4, 0.4 + Math.sin(an) * u); } });
    // Presas de las piernas (las marcas las comparten con la ulti)
    const f = vivo ? tr.fondo : null;
    marcas.forEach((g, i) => {
      const p = vivo && !f ? tr.presas[i] : undefined;
      const z = f ? f.golpes[i] : undefined;
      g.visible = (p !== undefined && p.t < 0.6) || (z !== undefined && f !== null && f.t < K.CAEN[i]);
      if (p) { g.position.set(p.x, p.y + 0.05, 0.1); g.scale.setScalar(0.85); }
      if (z) { g.position.set(z[0], z[1] + 0.05, 0.1); g.scale.setScalar(1); }
    });
    presas.forEach((g, i) => {
      const p = vivo ? tr.presas[Math.floor(i / 3)] : undefined;
      g.g.visible = p !== undefined && p.t > 0.5;
      if (!p || !g.g.visible) return;
      const k = i % 3;
      const u = Math.min(1, (p.t - 0.5) * 9, ((p.e ? 1.45 : 0.95) - p.t) * 6);
      const [px, py] = p.e ? [p.e.x, p.e.y] : [p.x, p.y];
      g.g.position.set(px + (k - 1) * 0.45, py - 0.2 - (1 - u) * 1.4, k === 1 ? 0.5 : 0.1);
      g.g.rotation.y = k === 1 ? Math.PI : (k - 1) * -1.57;
      g.mueve(t * 3 + i, p.e ? 0.42 : 0.1, 0.1);
    });
    const ahoga = vivo && tr.fuera > 0;
    bocanadas.forEach((g, i) => { g.visible = ahoga && e0.estado !== 'ko'; const k = (t * 0.9 + i / 8) % 1; g.position.set(e0.x + Math.sin(i * 2.4 + t * 3) * 0.2, e0.y + 1.7 + k * 1.8, 0.4); g.scale.setScalar(((tr.aire.get(e0) ?? 4) < 0 ? 1.9 : 1) * (0.6 + k)); });
    // Ulti
    const fin = f ? (f.e ? K.ESCUPE + 0.5 : K.BOCA + 0.8) : 0;
    const alfa = f ? Math.min(1, f.t * 1.8, (fin - f.t) * 3) : 0;
    negro.visible = farol.visible = f !== null;
    velo.forEach((g) => { g.visible = f !== null; });
    sombras.forEach((g) => { g.visible = f !== null && f.t < K.OJO; });
    ojo.g.visible = f !== null && f.t > K.OJO && f.t < K.BOCA;
    boca.g.visible = f !== null && f.t > K.BOCA - 0.45;
    marcaGorda.visible = f !== null && f.t > K.BOCA - 0.75 && f.t < K.BOCA;
    mazas.forEach((g) => { g.g.visible = false; });
    if (f) {
      const traga = f.e !== null;
      negro.position.set(e0.x, 5, -3);
      opaco(negro, 0.9 * alfa);
      const luz = (f.t > K.OJO ? 1.45 : 1) * (traga ? 1.7 : 1) * (1 + Math.sin(t * 9) * 0.02) * (1 + (1 - alfa) * 6);
      velo.forEach((g, i) => { g.position.set(e0.x, e0.y + 1, 1.9); g.scale.setScalar(luz); opaco(g, [0.9, 0.6, 0.3][i] * alfa); });
      farol.position.set(e0.x, e0.y + 1, -1.6);
      farol.scale.setScalar(luz);
      sombras.forEach((g, i) => {
        // Pasan por delante de lo negro: se ven a medias
        const dir = i % 2 ? 1 : -1;
        const k = ((t * (0.13 + i * 0.03) + i * 0.27) % 1) * 2 - 1;
        g.position.set(e0.x + dir * k * 15, e0.y + 4.6 + i * 1.3 + Math.sin(t + i) * 0.4, -2.2);
        g.scale.x = Math.abs(g.scale.y) * dir;
        g.traverse((y) => { if (y instanceof THREE.Mesh) { const mt = y.material as THREE.MeshBasicMaterial; mt.transparent = true; mt.opacity = 0.75 * alfa; } });
      });
      K.CAEN.forEach((at, i) => {
        const z = f.golpes[i];
        if (!z || f.t < at - 0.28 || f.t > at + 0.55) return;
        // Se levanta detrás y cae de golpe
        const u = Math.min(1, Math.max(0, (f.t - at + 0.28) / 0.28));
        const vuelve = Math.max(0, f.t - at - 0.25) / 0.3;
        const s = i % 2 ? 1 : -1;
        const g = mazas[i];
        g.g.visible = true;
        g.g.position.set(z[0] + s * 5.2, z[1] + 0.32 - vuelve * 3, 0.5);
        g.g.rotation.z = s * (1.45 * u * u + 0.1);
        g.mueve(t * 2, 0, 0.03, s * (1 - u) * -0.06);
      });
      if (ojo.g.visible) {
        const u = f.t - K.OJO;
        ojo.g.position.set(Math.max(5 - LIMITE, Math.min(LIMITE - 5, e0.x + (e0.x > 0 ? -1 : 1) * 5.2)), 4.4, 1.7);
        ojo.g.scale.set(1, 1, 0.25);
        ojo.abre(Math.min(1, u * 3) * Math.min(1, (K.BOCA - f.t) * 6) * (Math.abs(u - 0.8) < 0.05 ? 0.1 : 1));
        ojo.mira(Math.sign(e0.x - ojo.g.position.x) * 0.9, -0.75);
      }
      marcaGorda.position.set(f.x, f.y + 0.05, 0.1);
      if (boca.g.visible) {
        const u = Math.min(1, Math.max(0, f.t - K.BOCA + 0.45) / 0.45);
        const baja = Math.max(0, f.t - (traga ? K.ESCUPE : K.BOCA + 0.35)) / 0.45;
        boca.g.position.set(f.x + (traga && f.t < K.ESCUPE ? Math.sin(t * 40) * 0.05 : 0), f.y - 1.2 + u * u * 2.6 - baja * 5, -0.1);
        boca.cierra(f.t < K.BOCA ? 0 : f.t < K.ESCUPE || !traga ? Math.min(1, (f.t - K.BOCA) * 12) : Math.max(0, 1 - (f.t - K.ESCUPE) * 9));
      }
    }
    // Pecera
    const gana = ganando > 0.5;
    pecera.visible = gana;
    if (gana) {
      if (quien !== e0.ficha.id) { nadador?.g.removeFromParent(); nadador = figurita(e0.ficha); quien = e0.ficha.id; nadador.g.scale.setScalar(0.42); pecera.add(nadador.g); }
      const e = salta(Math.min(1, (ganando - 0.5) * 5));
      pecera.position.set(m.x, m.y + 2.02, 0.02);
      pecera.scale.setScalar(Math.max(0.01, e));
      pecera.rotation.z = Math.sin(t * 3) * 0.04;
      const an = t * 2.6;
      nadador!.g.position.set(Math.cos(an) * 0.17, -0.14 + Math.sin(t * 4) * 0.05, Math.sin(an) * 0.13);
      nadador!.g.rotation.set(0.5, -an, 0);
      nadador!.brazos.forEach((g, i) => { g.rotation.x = t * 9 + i * Math.PI; });
      nadador!.patas.forEach((g, i) => { g.rotation.x = Math.sin(t * 15 + i * 3) * 0.6; });
      alga.rotation.z = Math.sin(t * 2.4) * 0.25;
    }
  };
}

function caido(q: Taller, l: Luchador): Dibujar {
  const b = angelDe(l.ficha.aspecto);
  const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
  // Cadena con una bola de pinchos; la segunda es la de la sombra
  const latigos = q.varios(2, (n) => {
    const es = q.varios(17, (i) => { const g = new THREE.TorusGeometry(0.075, 0.026, 6, 14).scale(1.4, 1, 1); const m = n ? q.luz(q.grupo, g, 0x1a1026, 0.75) : q.pon(q.grupo, g, 0x9aa3b8); m.rotation.x = i % 2 ? Math.PI / 2 : 0; return m; });
    const bolon = q.grupoEn();
    if (n) q.luz(bolon, bola(0.17), 0x1a1026, 0.75); else { q.pon(bolon, bola(0.16), 0x5c6478); for (const [x, y, r] of [[0, 0.2, 0], [0.2, 0, -1.57], [0, -0.2, 3.14], [-0.2, 0, 1.57]]) q.pon(bolon, cono(0.06, 0.14), 0x9aa3b8, x, y).rotation.z = r; q.luz(bolon, bola(0.07), b.fuego, 1, 0, 0, 0.13); }
    return { es, bolon };
  });
  const azota = ({ es, bolon }: (typeof latigos)[number], x: number, y: number, dir: number, t: number, ver: boolean) => {
    const u = Math.sin(Math.min(1, t / 0.28) * Math.PI * 0.95);
    const largo = 2.3 * u;
    const alto = (k: number) => y + 1.25 + Math.sin(k * 5 - t * 22) * 0.28 * (1 - u) * k;
    es.forEach((m, i) => { const k = i / 16; m.visible = ver; m.position.set(x + dir * (0.45 + largo * k), alto(k), 0.32); });
    bolon.visible = ver;
    bolon.position.set(x + dir * (0.6 + largo), alto(1), 0.32);
    bolon.rotation.z = -t * 20 * dir;
  };
  const cuchillas = q.varios(20, () => { const g = q.grupoEn(); pluma(g, b, 0.95, 0.1); return g; });
  const avisos = q.varios(20, () => q.luz(q.grupo, new THREE.RingGeometry(0.22, 0.34, 26).rotateX(-Math.PI / 2), b.fuego, 0.9));
  const hoyos = q.varios(3, () => crater(q.grupo, b));
  const sueltas = q.varios(26, (i) => { const g = q.grupoEn(); pluma(g, b, 0.36 + (i % 3) * 0.1, 0.06); return g; });
  const eslabones = q.varios(12, () => q.pon(q.grupo, new THREE.TorusGeometry(0.09, 0.03, 6, 14).scale(1.4, 1, 1), 0x9aa3b8));
  // La sombra que repite los golpes
  const sombras = q.varios(3, () => { const g = q.grupoEn(); const c = 0x1a1026; q.luz(g, new THREE.CapsuleGeometry(0.26, 0.75, 6, 16), c, 0.7, 0, 0.85); q.luz(g, bola(0.24), c, 0.7, 0, 1.65); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) q.luz(g, bola(0.13, 1, 4.2 - i * 0.6, 0.3), c, 0.6, s * (0.35 + i * 0.2), 1.45 + i * 0.12, -0.12).rotation.z = s * (0.5 + i * 0.25); q.luz(g, bola(0.05), b.fuego, 1, 0.09 * s, 1.67, 0.24); } return g; });
  const llamas = q.varios(7, (i) => q.luz(q.grupo, cono(0.13, 0.5).translate(0, 0.25, 0), i % 2 ? b.fuego : 0xffb52e, 0.9));
  // Un sol negro en el cielo mientras está todo boca abajo
  const sol = q.grupoEn();
  q.luz(sol, new THREE.CircleGeometry(1.7, 50), 0x0c0814);
  for (const [r, g] of [[1.75, 0.07], [2.2, 0.035]]) q.luz(sol, aro(r, g), b.fuego);
  for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2; q.luz(sol, cono(0.11, i % 2 ? 1.1 : 0.6, 4), i % 2 ? b.oro : b.fuego, 1, Math.cos(an) * 2.65, Math.sin(an) * 2.65).rotation.z = an - Math.PI / 2; }
  q.luz(sol, bola(0.75, 1.2, 0.6, 0.1), 0xfff4d8, 1, 0, 0, 0.05); q.luz(sol, bola(0.36, 0.5, 1.1, 0.1), b.fuego, 1, 0, 0, 0.12); q.luz(sol, bola(0.2, 0.4, 1.4, 0.1), 0x0c0814, 1, 0, 0, 0.18);
  // El Juicio
  const oscuro = q.luz(q.grupo, new THREE.PlaneGeometry(120, 60), 0x1a0a1e, 0.7);
  const rayo = [[1.15, 0.22], [0.75, 0.3], [0.3, 0.55]].map(([r, o], i) => q.luz(q.grupo, cil(r, r, 16).translate(0, 8, 0), i ? 0xfff6d8 : b.oro, o));
  const diana = q.luz(q.grupo, new THREE.RingGeometry(0.95, 1.15, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95);
  const peso = balanza(q.grupo, b);
  const pecado = q.grupoEn(peso.platos[0]);
  // En el otro plato, puños: los golpes que ha dado
  const punos = q.varios(7, (i) => { const g = q.grupoEn(pecado); q.pon(g, bola(0.27, 1.1, 0.95, 0.9), 0xe0433a); q.pon(g, bola(0.11, 1, 1.4, 1), 0xe0433a, 0.18, 0.1, 0.12); q.pon(g, cil(0.17, 0.17, 0.14), 0xffffff, -0.3).rotation.z = 1.57; g.position.set([-0.45, 0.45, 0, -0.25, 0.28, 0, 0.05][i], -2.2 + [0, 0, 0.05, 0.42, 0.42, 0.8, 0.45][i], (i % 3) * 0.12); return g; });
  const foso = q.grupoEn();
  q.luz(foso, new THREE.CircleGeometry(1.7, 44).rotateX(-Math.PI / 2), 0x0c0410, 1, 0, 0.03);
  q.luz(foso, new THREE.RingGeometry(1.45, 1.75, 44).rotateX(-Math.PI / 2), b.fuego, 1, 0, 0.04);
  const lenguas = q.varios(14, (i) => q.luz(foso, cono(0.18, 1.1).translate(0, 0.55, 0), i % 2 ? b.fuego : 0xffb52e, 0.85, Math.sin(i * 0.449) * 1.6, 0, Math.cos(i * 0.449) * 1.15));
  // Trono de alas y el rival camino del cielo
  const trono = q.grupoEn();
  q.pon(trono, caja(0.9, 0.55, 0.7), 0x3a3346, 0, 0.27, -0.12);
  q.pon(trono, caja(1.05, 0.09, 0.8), b.oro, 0, 0.56, -0.12);
  q.pon(trono, caja(1.5, 0.12, 1.1), b.oro, 0, 0.05, -0.1);
  q.pon(trono, caja(0.85, 1.5, 0.14), 0x3a3346, 0, 1.2, -0.45);
  const respaldo = q.varios(6, (i) => { const g = q.grupoEn(trono); const s = i % 2 ? 1 : -1; g.position.set(0.35 * s, 0.75 + Math.floor(i / 2) * 0.55, -0.6); g.scale.x = s; g.rotation.z = s * (-0.4 + Math.floor(i / 2) * 0.45); return alaAngel(g, b, 1.35); });
  const subida = q.grupoEn();
  const luzCielo = q.luz(q.grupo, cil(0.7, 0.95, 14).translate(0, 7, 0), 0xfff6d0, 0.35);
  const aureola = q.luz(subida, aro(0.2, 0.03).rotateX(Math.PI / 2), 0xffe27a, 1, 0, 1.3);
  const lira = arpa(subida, b);
  lira.position.set(0.2, 0.55, 0.28);
  const blancas = [-1, 1].map((s) => { const g = q.grupoEn(subida); g.position.set(0.1 * s, 0.6, -0.14); g.scale.x = s; const w = alaAngel(g, { ...b, ala: 0xffffff, punta: 0xffeec0 }, 0.42); return w; });
  let alma: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as Caido;
    const K = Caido;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    const e0 = m.enemigos[0];
    azota(latigos[0], m.x, m.y, tr.latigo?.dir ?? 1, tr.latigo?.t ?? 0, vivo && tr.latigo !== null);
    const golpe = vivo ? tr.ecos.find((x) => x.tipo === 'punetazo' && x.t > 0.22 && x.t < 0.52) : undefined;
    azota(latigos[1], golpe?.x ?? 0, golpe?.y ?? 0, golpe?.dir ?? 1, golpe ? golpe.t - 0.22 : 0, golpe !== undefined);
    sombras.forEach((g, i) => {
      const x = vivo ? tr.ecos[i] : undefined;
      g.visible = x !== undefined;
      if (!x) return;
      const k = Math.min(1, x.t * 8, (0.6 - x.t) * 6);
      const alto = x.tipo === 'patada' ? Math.max(0, 1 - x.t / 0.32) * 3 : 0;
      g.position.set(x.x, x.y + alto, -0.25);
      g.scale.setScalar(Math.max(0.01, k) * 1.1);
      g.rotation.z = -x.dir * 0.18;
    });
    cuchillas.forEach((g, i) => {
      const p = vivo ? tr.plumas[i] : undefined;
      g.visible = p !== undefined && p.t > 0.4;
      avisos[i].visible = p !== undefined && p.t < 0.75;
      if (!p) return;
      const k = Math.min(1, Math.max(0, (p.t - 0.4) / 0.35));
      g.position.set(p.x, p.y + 0.85 + (1 - k) * 8, 0.1);
      g.rotation.set(0, k < 1 ? t * 12 : 0.4, p.pego ? Math.sin(p.t * 45) * 0.12 * Math.max(0, 1.1 - p.t) : 0);
      g.scale.setScalar(Math.min(1, Math.max(0.01, (1.3 - p.t) * 6)));
      avisos[i].position.set(p.x, p.y + 0.04, 0.1);
      avisos[i].scale.setScalar(1.5 - Math.min(1, p.t / 0.75) * 0.7);
    });
    hoyos.forEach((h, i) => { const c = vivo ? tr.crateres[i] : undefined; h.g.visible = c !== undefined; if (c) { const k = Math.min(1, c.t * 10, (3 - c.t) * 3); h.g.position.set(c.x, c.y, 0); h.g.scale.setScalar(Math.max(0.01, k)); h.arde(t, 1 + Math.max(0, 0.35 - c.t) * 5); } });
    const n = vivo ? tr.nube : null;
    sueltas.forEach((g, i) => {
      g.visible = n !== null && (i % 2 === 0 || n.salio);
      if (!n || !g.visible) return;
      const [x, y] = i % 2 ? [n.x, n.y] : n.de;
      const u = Math.max(0, n.t - (i % 2 ? 0.3 : 0));
      const an = i * 2.4;
      const r = 0.35 + (1 - Math.exp(-u * 6)) * (0.8 + (i % 4) * 0.25);
      g.position.set(x + Math.cos(an) * r, y + 1 + Math.sin(an) * r * 0.9 - u * u * 1.3, 0.3 + Math.sin(i) * 0.3);
      g.rotation.set(t * 3 + i, t * 2, an + t * 2);
      g.scale.setScalar(Math.max(0.01, Math.min(1, (0.95 - n.t) * 4)));
    });
    // Revientan los eslabones al soltarse un ala
    const rompe = vivo && tr.desde < 0.8;
    eslabones.forEach((g, i) => { g.visible = rompe; if (!rompe) return; const an = i * 0.524; const u = tr.desde; g.position.set(m.x + Math.cos(an) * (0.4 + u * 4), m.y + 1.4 + Math.sin(an) * (0.4 + u * 4) - u * u * 6, 0.4); g.rotation.set(t * 9 + i, t * 7, i); });
    const quema = vivo && (tr.brasas.get(e0) ?? 0) > 0 && e0.estado !== 'ko';
    llamas.forEach((g, i) => { g.visible = quema; if (quema) { g.position.set(e0.x + Math.sin(i * 2.4) * 0.35, e0.y + 0.15 + (i % 4) * 0.38, 0.3 + Math.cos(i * 2.4) * 0.15); g.scale.set(1, 0.7 + Math.sin(t * 14 + i * 2) * 0.35, 1); } });
    sol.visible = vivo && tr.bocaAbajo && !tr.juicio;
    if (sol.visible) { sol.position.set((m.x + e0.x) / 2, 3.1, -3.2); sol.children.forEach((g, i) => { if (i > 2 && i < 19) g.scale.y = 1 + Math.sin(t * 4 + i) * 0.2; }); }
    // El Juicio
    const j = vivo ? tr.juicio : null;
    oscuro.visible = j !== null;
    const i = j && !j.e ? K.RAYOS.findIndex((x) => j.t < x + 0.25) : -1;
    const queda = j && i >= 0 ? K.RAYOS[i] - j.t : 9;
    const apunta = i >= 0 && queda < 0.42;
    rayo.forEach((g, k) => { g.visible = j !== null && (j.e !== null ? j.c < K.PESA : i >= 0); if (j && g.visible) { g.position.set(j.x, j.y, -0.1); const r = j.e ? 1.1 : queda < 0 ? 1.4 : apunta ? 0.55 : 0.22; g.scale.set(r, 1, r); opaco(g, [0.22, 0.3, 0.55][k] * (j.e || queda < 0 ? 1 : 0.6)); } });
    diana.visible = apunta && queda > 0;
    peso.g.visible = j !== null && j.e !== null && j.c < K.CAE;
    foso.visible = j !== null && j.e !== null && j.c > K.PESA - 0.1 && j.c < K.SUELO;
    if (j) {
      opaco(oscuro, 0.72 * Math.min(1, j.t * 2.5));
      oscuro.position.set(j.x, 5, -3);
      diana.position.set(j.x, j.y + 0.05, 0.1);
      if (peso.g.visible) {
        const alto = tr.plato(j);
        const baja = 1 - Math.min(1, j.c / 0.4);
        const vete = Math.max(0, j.c - K.PESA) * 9;
        // Se coloca para que el plato de la derecha quede justo bajo sus pies
        const giro = Math.min(1, Math.max(0, (j.c - 0.6) / 0.6)) * j.peso * 0.8 - 0.4 * (1 - j.peso);
        peso.pesa(giro);
        const d = peso.platos[1].position;
        // El otro plato, hacia el centro del campo
        const lado = j.x < 0 ? -1 : 1;
        peso.g.scale.x = lado;
        peso.g.position.set(j.x - d.x * lado, j.y + alto + 2.42 - d.y + baja * 7 + vete, 0);
        punos.forEach((g, k) => { g.visible = k < Math.ceil(j.peso * 7); g.rotation.set(0, 0.4, Math.sin(k * 3) * 0.6); });
      }
      if (foso.visible) { foso.position.set(j.x, j.y, 0.1); foso.scale.setScalar(Math.max(0.01, Math.min(1, (j.c - K.PESA + 0.1) * 8, (K.SUELO - j.c) * 7))); lenguas.forEach((g, k) => { g.scale.y = 0.8 + Math.sin(t * 13 + k * 2) * 0.4; }); }
    }
    // Trono
    const gana = ganando >= 0;
    trono.visible = gana;
    subida.visible = luzCielo.visible = gana && ganando > 0.45;
    if (gana) {
      const e = salta(Math.min(1, ganando * 3));
      trono.position.set(m.x, m.y, -0.15);
      trono.scale.setScalar(Math.max(0.01, e));
      respaldo.forEach((w, k) => w.abre(Math.min(1, Math.max(0, ganando * 2.2 - 0.2 - k * 0.12)), Math.sin(t * 1.6 + k) * 0.15));
      if (quien !== e0.ficha.id) { alma?.g.removeFromParent(); alma = figurita(e0.ficha); quien = e0.ficha.id; subida.add(alma.g); }
      const x = m.x + (m.x > 0 ? -1 : 1) * 2.4;
      const u = Math.max(0, ganando - 0.45);
      subida.position.set(x + Math.sin(t * 1.4) * 0.12, m.y + 0.1 + (u * 0.55) % 4.5, 0.2);
      subida.rotation.z = Math.sin(t * 1.4) * 0.08;
      luzCielo.position.set(x, m.y, -0.2);
      aureola.position.y = 1.28 + Math.sin(t * 3) * 0.03;
      blancas.forEach((w) => w.abre(1, Math.sin(t * 14)));
      alma!.brazos.forEach((g, k) => { g.rotation.x = -1.2 + Math.sin(t * 8 + k * 2) * 0.25; });
    }
  };
}

function sinsol(q: Taller, l: Luchador): Dibujar {
  const b = vampiroDe(l.ficha.aspecto);
  const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
  // Cuatro velos de cielo, del atardecer a la luna de sangre
  const cielos = ([[0xff7a2a, 0.3], [0x141a4a, 0.62], [0x4a0618, 0.66]] as const).map(([c, o]) => { const m = q.luz(q.grupo, new THREE.PlaneGeometry(130, 60), c, o); return { m, o, k: 0 }; });
  const lunaza = luna(q.grupo, b);
  let sale = 0;
  const estrellas = q.varios(26, (i) => q.luz(q.grupo, bola(0.035 + (i % 3) * 0.02), 0xfff4d0, 0.95));
  // La capa hecha garra
  const garra = q.grupoEn();
  const dedos = q.varios(4, (i) => { const g = q.grupoEn(garra); q.pon(g, cil(0.07, 0.16, 1, 10).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), b.capa); q.pon(g, cono(0.075, 0.34).rotateZ(-Math.PI / 2), b.forro, 1.14); g.position.y = (i - 1.5) * 0.17; return g; });
  // Su sombra: una mancha con ojos, brazos y garras
  const mancha = q.grupoEn();
  const piso = q.luz(mancha, new THREE.CircleGeometry(0.62, 34).rotateX(-Math.PI / 2).scale(1.25, 1, 0.6), 0x0c0714, 0.88, 0, 0.03);
  const pie = q.grupoEn(mancha);
  q.luz(pie, bola(0.34, 1, 1.5, 0.5), 0x0c0714, 0.92, 0, 0.42);
  for (const s of [-1, 1]) { q.luz(pie, cono(0.09, 0.32, 4), 0x0c0714, 0.92, 0.17 * s, 0.98).rotation.z = -0.3 * s; q.luz(pie, bola(0.07, 1.5, 0.65, 0.4), b.ojo, 1, 0.12 * s, 0.58, 0.18).rotation.z = 0.35 * s; }
  q.luz(pie, bola(0.12, 1.4, 0.35, 0.3), b.ojo, 1, 0, 0.36, 0.17);
  const brazos = [-1, 1].map((s) => { const g = q.grupoEn(mancha); g.position.x = 0.35 * s; q.luz(g, cil(0.06, 0.12, 1.1, 10).translate(0, 0.55, 0), 0x0c0714, 0.92); for (let i = -1; i <= 1; i++) q.luz(g, cono(0.05, 0.3), 0x0c0714, 0.92, i * 0.09, 1.2).rotation.z = -i * 0.4; return g; });
  // La sombra de andar por casa, que hace lo que quiere
  const propia = q.grupoEn();
  q.luz(propia, new THREE.CircleGeometry(0.5, 30).rotateX(-Math.PI / 2).scale(1.5, 1, 0.5), 0x0c0714, 0.55, 0, 0.02);
  for (const s of [-1, 1]) q.luz(propia, bola(0.05, 1.5, 0.3, 0.7), b.ojo, 1, 0.12 * s, 0.04, 0.05);
  const humos = q.varios(6, () => q.luz(q.grupo, bola(0.12), 0xcfc8da, 0.55));
  const nieblas = q.varios(22, (i) => q.luz(q.grupo, bola(0.2 + (i % 4) * 0.07), i % 3 ? b.forro : 0x3a0a1c, 0.55));
  const murcis = q.varios(7, () => { const g = q.grupoEn(); const f = new THREE.Shape(); f.moveTo(0, 0.06); f.lineTo(0.22, 0.16); f.lineTo(0.4, 0.02); f.quadraticCurveTo(0.26, 0.02, 0.2, -0.08); f.quadraticCurveTo(0.1, 0, 0, -0.08); const as = [-1, 1].map((s) => { const m = q.luz(g, new THREE.ShapeGeometry(f), 0x120a1a); m.scale.x = s; return m; }); return { g, as }; });
  const luces = q.varios(3, () => antorcha(q.grupo));
  const chispas = q.varios(12, () => q.luz(q.grupo, bola(0.09), 0xffd23f, 0.95));
  const gotas = q.varios(6, () => q.luz(q.grupo, bola(0.06), b.luna, 0.95));
  // Ulti
  const casa = castillo(q.grupo, b);
  const diana = q.luz(q.grupo, new THREE.RingGeometry(0.95, 1.2, 44).rotateX(-Math.PI / 2), 0xff1a1a, 0.95);
  const caja0 = ataudGigante(q.grupo, b);
  // El sol que quema al recién convertido
  const foco = [[0.95, 0.2], [0.55, 0.35]].map(([r, o]) => q.luz(q.grupo, cil(r * 0.8, r, 12).translate(0, 6, 0), 0xffe27a, o));
  const llamas = q.varios(7, (i) => q.luz(q.grupo, cono(0.13, 0.5).translate(0, 0.25, 0), i % 2 ? 0xff7a1f : 0xffd23f, 0.9));
  const colmillos = q.grupoEn();
  for (const s of [-1, 1]) q.luz(colmillos, cono(0.035, 0.13).rotateX(Math.PI), 0xffffff, 1, 0.05 * s, 0);
  // Trono, zumo de tomate y el rival colgado como un murciélago
  const trono = q.grupoEn();
  q.pon(trono, caja(1, 0.55, 0.75), 0x241a2e, 0, 0.27, -0.1);
  q.pon(trono, caja(0.86, 0.12, 0.7), b.forro, 0, 0.58, -0.08);
  q.pon(trono, caja(1.05, 2.1, 0.16), 0x241a2e, 0, 1.3, -0.5);
  q.pon(trono, caja(0.78, 1.5, 0.05), b.forro, 0, 1.35, -0.4);
  for (const s of [-1, 0, 1]) q.pon(trono, cono(0.13, s ? 0.55 : 0.85, 4), b.oro, 0.4 * s, 2.6 + (s ? 0 : 0.14), -0.5);
  for (const s of [-1, 1]) { q.pon(trono, caja(0.14, 0.14, 0.75), b.oro, 0.52 * s, 0.98, -0.08); q.pon(trono, bola(0.11), b.oro, 0.52 * s, 1, 0.3); }
  const vaso = q.grupoEn();
  const zumo = q.luz(vaso, cil(0.085, 0.065, 0.2).translate(0, 0.1, 0), 0xe0332a);
  q.luz(vaso, cil(0.1, 0.075, 0.27).translate(0, 0.13, 0), 0xdff4ff, 0.35);
  q.pon(vaso, cil(0.014, 0.014, 0.4, 6), 0xffffff, 0.03, 0.27, 0, false).rotation.z = -0.2;
  q.pon(vaso, bola(0.05), 0xe0332a, -0.09, 0.27, 0, false);
  const percha = q.grupoEn();
  q.pon(percha, cil(0.05, 0.05, 1.5, 10).rotateZ(Math.PI / 2), 0x5a3a2a, 0, 2.55);
  for (const s of [-1, 1]) q.pon(percha, cil(0.05, 0.07, 2.55, 10), 0x5a3a2a, 0.72 * s, 1.27);
  const colgado = q.grupoEn(percha);
  colgado.position.y = 2.5;
  const alitas = [-1, 1].map((s) => { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.34, 0.1); f.lineTo(0.3, -0.42); f.quadraticCurveTo(0.2, -0.3, 0.13, -0.5); f.quadraticCurveTo(0.08, -0.35, 0, -0.45); const g = q.grupoEn(colgado); g.position.set(0.1 * s, -0.25, 0.22); g.scale.x = s; const m = q.luz(g, new THREE.ShapeGeometry(f), b.capa); m.position.z = 0.02; return g; });
  let nene: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as SinSol;
    const K = SinSol;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    const e0 = m.enemigos[0];
    const f = vivo ? tr.eterna : null;
    const fase = f ? 2 : vivo ? tr.fase : 0;
    const cx = (m.x + e0.x) / 2;
    cielos.forEach((c, i) => { c.k += ((fase === i + 1 ? 1 : 0) - c.k) * 0.05; c.m.visible = c.k > 0.01; opaco(c.m, c.o * c.k); c.m.position.set(cx, 6, -3.4 + i * 0.03); });
    estrellas.forEach((g, i) => { g.visible = cielos[1].k + cielos[2].k > 0.5; g.position.set(cx + ((i * 3.7) % 24) - 12, 3.2 + ((i * 2.3) % 7), -3.25); g.scale.setScalar(0.6 + Math.abs(Math.sin(t * 2 + i)) * 0.7); });
    sale += ((fase === 3 ? 1 : 0) - sale) * 0.05;
    lunaza.visible = sale > 0.02;
    lunaza.position.set(cx, -2 + sale * 6.2, -3.2);
    lunaza.scale.setScalar(2.1 + Math.sin(t * 2) * 0.05);
    const x = vivo ? tr.garra : null;
    garra.visible = x !== null;
    if (x) {
      const u = Math.sin(Math.min(1, x.t / 0.26) * Math.PI * 0.92);
      garra.position.set(m.x + x.dir * 0.3, m.y + 1.25, 0.3);
      garra.scale.set(x.dir, 1, 1);
      dedos.forEach((g, i) => { g.scale.x = Math.max(0.05, u * (x.largo - 0.5)); g.rotation.z = (i - 1.5) * 0.13 * (1.3 - u) + (0.5 - Math.min(1, x.t / 0.2)) * 0.5; });
    }
    const s = vivo ? tr.sombra : null;
    mancha.visible = s !== null;
    if (s) {
      const sube = s.e ? Math.min(1, s.c * 8, (1 - s.c) * 6) : 0;
      mancha.position.set(s.x, s.y, s.e ? 0.35 : 0.15);
      piso.scale.set(1 + Math.sin(t * 14) * 0.12, 1, 1 + sube * 0.5);
      pie.scale.set(1, s.e ? 0.55 : 0.75 + Math.sin(t * 16) * 0.1, 1);
      pie.rotation.z = s.e ? 0 : -s.dir * 0.4;
      pie.position.z = s.e ? 0.45 : 0;
      brazos.forEach((g, i) => { const d = i ? 1 : -1; g.scale.y = s.e ? Math.max(0.05, sube) : 0.55; g.rotation.z = s.e ? d * (0.12 + Math.sin(t * 20) * 0.08) : -s.dir * 1.15 + Math.sin(t * 14 + i * 3) * 0.3; });
    }
    propia.visible = vivo && !s && m.enSuelo && !tr.ocupado;
    if (propia.visible) { propia.position.set(m.x - m.mira * 0.55 + Math.sin(t * 1.7) * 0.35, apoyo(m.x, m.y + 0.1), -0.3 + Math.sin(t * 1.1) * 0.15); propia.scale.x = 1 + Math.sin(t * 2.3) * 0.25; }
    humos.forEach((g, i) => { g.visible = vivo && fase === 0 && !f; const k = (t * 0.7 + i / 6) % 1; g.position.set(m.x + Math.sin(i * 2.4 + t) * 0.3, m.y + 1.3 + k * 1.5, 0.1); g.scale.setScalar(0.5 + k); opaco(g, 0.5 * (1 - k)); });
    const n = vivo ? tr.niebla : null;
    nieblas.forEach((g, i) => { g.visible = n !== null; if (!n) return; const atras = (i / 22) * 1.6 * Math.sign(n.a[0] - n.de[0]); g.position.set(m.x - atras + Math.sin(i * 2.4 + t * 9) * 0.25, m.y + 0.3 + ((i * 0.37) % 1.6) + Math.sin(t * 8 + i) * 0.12, 0.25 + Math.cos(i * 2.4) * 0.3); g.scale.setScalar(1.3 - (i / 22) * 0.7); });
    const vuelan = vivo && (n !== null || fase === 3 || f !== null);
    murcis.forEach(({ g, as }, i) => { g.visible = vuelan; if (!vuelan) return; const an = t * (1.2 + (i % 3) * 0.3) + i * 0.9; const r = f ? 4 : n ? 0.9 : 2; g.position.set(m.x + Math.cos(an) * r, m.y + (f ? 3.5 : 1.5) + Math.sin(an * 1.3) * r * 0.5, Math.sin(an) * 0.8 - (f ? 1 : 0)); as.forEach((a, k) => { a.rotation.y = (k ? 1 : -1) * Math.sin(t * 20 + i) * 0.9; }); });
    luces.forEach((h, i) => { const a = vivo ? tr.antorchas[i] : undefined; h.g.visible = a !== undefined && !a.rota; if (a) { h.g.position.set(a.x, a.y, -0.25); h.g.scale.setScalar(salta(Math.min(1, a.t * 3)) * Math.min(1, (11 - a.t) * 2) + 0.01); h.arde(t); } });
    const rota = vivo ? tr.antorchas.find((a) => a.rota) : undefined;
    chispas.forEach((g, i) => { g.visible = rota !== undefined; if (rota) { const an = i * 0.524; g.position.set(rota.x + Math.cos(an) * rota.rota * 4, rota.y + 1.4 + Math.sin(an) * rota.rota * 4, 0.3); g.scale.setScalar(1.6 - rota.rota * 2); } });
    const bebe = vivo && tr.salta?.e ? tr.salta : null;
    gotas.forEach((g, i) => { g.visible = bebe !== null; if (bebe) { const k = (bebe.t * 4 + i / 6) % 1; g.position.set(e0.x + (m.x - e0.x) * k, m.y + 1.5 + Math.sin(k * Math.PI) * 0.3, 0.45); } });
    // Noche eterna
    casa.g.visible = f !== null;
    diana.visible = false;
    caja0.g.visible = false;
    if (f) {
      const fin = f.e ? f.t - f.c + K.CAEN[0] * 0 + K.DENTRO + 0.6 : K.CAEN[1] + 0.6;
      const sube = Math.min(1, f.t / 1.1, (fin - f.t) * 3);
      casa.g.position.set(cx, -9 + 9 * (1 - (1 - Math.max(0, sube)) ** 3) + (sube < 1 ? Math.sin(t * 50) * 0.05 : 0), -2.8);
      casa.mira(t, Math.max(0, f.t - 0.6) * 1.1);
      const i = f.e ? -1 : K.CAEN.findIndex((c) => f.t < c + 0.4);
      const queda = i >= 0 ? K.CAEN[i] - f.t : 9;
      diana.visible = !f.e && queda > 0 && queda < 0.45;
      diana.position.set(f.x, f.y + 0.05, 0.1);
      const cae = f.e ? 0 : Math.max(0, queda);
      caja0.g.visible = f.e !== null || (queda < 0.45 && queda > -0.4);
      if (caja0.g.visible) {
        const golpe = f.e && f.c < K.DENTRO ? Math.max(0, Math.sin(f.c * 21)) * 0.07 : 0;
        const vete = f.e ? Math.max(0, f.c - K.DENTRO - 0.25) * 12 : Math.max(0, -queda - 0.15) * 12;
        caja0.g.position.set(f.x + (golpe ? Math.sin(t * 60) * 0.05 : 0), f.y + (cae / 0.45) ** 2 * 9 - vete * 0.9, 0);
        caja0.g.rotation.z = golpe * Math.sign(Math.sin(t * 9));
        caja0.g.scale.setScalar(1.02 + golpe);
        caja0.abre(f.e ? (f.c < 0.14 ? 1 - f.c / 0.14 : f.c > K.DENTRO ? Math.min(1, (f.c - K.DENTRO) * 9) : golpe * 0.6) : 1);
      }
    }
    const q0 = vivo ? tr.vampiros.get(e0) ?? 0 : 0;
    const arde = q0 > 0 && e0.estado !== 'ko' && !K.aLaSombra(e0);
    foco.forEach((g) => { g.visible = arde; g.position.set(e0.x, e0.y - 0.1, -0.15); });
    llamas.forEach((g, i) => { g.visible = arde; if (arde) { g.position.set(e0.x + Math.sin(i * 2.4) * 0.35, e0.y + 0.2 + (i % 4) * 0.42, 0.3 + Math.cos(i * 2.4) * 0.15); g.scale.set(1, 0.7 + Math.sin(t * 14 + i * 2) * 0.35, 1); } });
    colmillos.visible = q0 > 0 && e0.estado !== 'ko';
    colmillos.position.set(e0.x + e0.mira * 0.25, e0.y + 1.42 * (e0.ficha.aspecto.tamano ?? 1), 0.32);
    // Victoria
    const gana = ganando >= 0;
    trono.visible = gana;
    vaso.visible = percha.visible = gana && ganando > 0.4;
    if (gana) {
      trono.position.set(m.x, m.y, -0.12);
      trono.scale.setScalar(Math.max(0.01, salta(Math.min(1, ganando * 3))));
      if (quien !== e0.ficha.id) { nene?.g.removeFromParent(); nene = figurita(e0.ficha); quien = e0.ficha.id; colgado.add(nene.g); nene.g.rotation.z = Math.PI; }
      percha.position.set(m.x + (m.x > 0 ? -1 : 1) * 2, m.y, -0.1);
      percha.scale.setScalar(Math.max(0.01, salta(Math.min(1, Math.max(0, ganando - 0.4) * 4))));
      colgado.rotation.z = Math.sin(t * 2.2) * 0.2;
      nene!.brazos.forEach((g) => { g.rotation.x = -0.4; });
      alitas.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * (0.5 + Math.max(0, Math.sin(t * 3)) * 0.4); });
      vaso.position.set(m.x + 0.02, m.y + 1.2, 0.62);
      zumo.scale.y = Math.max(0.1, 1 - ((ganando * 0.18) % 1));
    }
  };
}

function tajo(q: Taller, l: Luchador): Dibujar {
  const b = aceroDe(l.ficha.aspecto);
  const lunas = q.varios(4, () => mediaLuna(q.grupo, b));
  const rajas = q.varios(5, () => raja(q.grupo, b));
  const hojas = q.varios(5, () => { const g = q.grupoEn(); const e = espadaViva(g, b); e.g.position.y = -0.35; e.g.scale.setScalar(0.82); q.luz(g, new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2).scale(1.2, 1, 0.6), b.filo, 0.7, 0, 0.03); return { g, e }; });
  const linea = [[0.3, b.filo, 0.55], [0.1, 0xffffff, 1]].map(([h, c, o]) => q.luz(q.grupo, caja(1, h, 0.02), c, o));
  const viva = espadaViva(q.grupo, b);
  const estela = q.varios(6, () => q.luz(q.grupo, bola(0.13, 0.5, 1.6, 0.4), b.filo, 0.5));
  const chispas = q.varios(8, () => q.luz(q.grupo, bola(0.045), 0xffd27a, 0.95));
  const madera = dibujo(0x8a7a71).clone();
  const cortes = q.varios(6, () => { const g = q.grupoEn(); for (const s of [-1, 1]) { const x = q.grupoEn(g); const tabla = q.pon(x, caja(1, 0.3, 2.2), 0x8a7a70); tabla.material = madera; q.luz(x, caja(0.06, 0.34, 2.24), b.filo, 1, -s * 0.5); } return g; });
  // Al ganar: el rival en dos trozos, que discuten
  const trozos = q.grupoEn();
  const mitades = q.varios(2, () => q.grupoEn(trozos));
  const lineas = q.varios(2, () => q.luz(trozos, new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2), b.filo));
  const globos = q.varios(2, (i) => { const g = q.grupoEn(trozos); q.luz(g, bola(0.2, 1.3, 0.9, 0.1), 0xffffff); for (let k = -1; k <= 1; k++) q.luz(g, k === 0 ? cil(0.02, 0.035, 0.18, 6) : aro(0.045, 0.014), i ? 0xe0332a : 0x3a4ad0, 1, k * 0.12, 0, 0.04); return g; });
  let par: ReturnType<typeof figurita>[] = [];
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as Tajo;
    const K = Tajo;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    const e0 = m.enemigos[0];
    lunas.forEach((h, i) => { const c = vivo ? tr.lunas[i] : undefined; h.g.visible = c !== undefined; if (!c) return; const u = c.t / 0.26; h.g.position.set(c.x + c.dir * u * 0.25, c.y, 0.35 + i * 0.03); const r = c.r * (0.75 + Math.min(1, u * 3) * 0.25); h.g.scale.set(c.dir * r, r * (c.n === 2 ? 0.95 : 0.7), 1); h.g.rotation.z = c.dir * [-0.35, 0.4, -0.1][c.n] * (1 - u * 0.5); h.opaco(1 - u * u); });
    rajas.forEach((g, i) => { const r = vivo ? tr.rajas[i] : undefined; g.visible = r !== undefined; if (r) { const k = Math.min(1, r.t * 9, (3.2 - r.t) * 3); g.position.set(r.x, r.y, 0.2); g.rotation.z = r.an; g.scale.set(Math.max(0.01, k) * (1 + Math.sin(t * 17 + i) * 0.18), Math.max(0.01, k), 1); } });
    const p = vivo ? tr.puas : null;
    hojas.forEach(({ g, e }, i) => { const u = p ? p.t - 0.1 - i * 0.075 : -1; g.visible = p !== null && u > -0.06; if (!p || !g.visible) return; const k = u < 0 ? 0 : Math.min(1, u * 14, (0.55 - u) * 7); g.position.set(p.x + p.dir * (0.95 + i * 0.95), p.y, 0.05); g.scale.setScalar(0.75 + i * 0.09); e.g.position.y = -2 + Math.max(0, k) * 1.75; e.g.visible = k > 0; e.g.rotation.z = -p.dir * 0.22; e.mira(Math.sin(t * 9 + i), 0.5); });
    const z = vivo ? tr.tajazo : null;
    linea.forEach((g, i) => { g.visible = z !== null; if (z) { const u = z.t / 0.45; g.position.set(0, z.y, 0.45 + i * 0.02); g.scale.set(Math.min(1, z.t * 14) * LIMITE * 2.6, Math.max(0.01, 1 - u) * 1.6, 1); } });
    // La espada por su cuenta: suelta, o lanzada
    const s = vivo ? tr.suelta : null;
    const y = vivo && tr.lanza && tr.lanza.t < 0.26 ? tr.lanza : null;
    viva.g.visible = s !== null || y !== null;
    viva.crece(tr.filo / 100);
    if (s) { viva.g.position.set(s.x - Math.sin(-s.an) * -0.9 * 0, s.y, 0.3); viva.g.rotation.set(0, 0, s.an + (s.ataca < 0.9 ? Math.sin(t * 5) * 0.12 : 0)); viva.mira(0, 1, Math.sin(t * 3) > 0.95 ? 0.1 : 1.15); }
    if (y) { const u = y.t / 0.26; viva.g.position.set(y.de[0] + (y.a[0] - y.de[0]) * u, y.de[1] + (y.a[1] - y.de[1]) * u + 1.2, 0.3); viva.g.rotation.set(0, 0, -t * 40 * Math.sign(y.a[0] - y.de[0])); }
    estela.forEach((g, i) => { const corre = s && s.ataca > 1.13; g.visible = y !== null || !!corre; if (!g.visible) return; const [x0, y0] = y ? [y.de[0], y.de[1] + 1.2] : s!.de; const k = i / 6; g.position.set(x0 + (viva.g.position.x - x0) * k, y0 + (viva.g.position.y - y0) * k, 0.2); g.scale.setScalar(0.5 + k); g.rotation.z = viva.g.rotation.z; });
    const arrastra = vivo && m.enSuelo && m.estado === 'libre' && Math.abs(m.vx) > 2 && !s && !tr.ocupado && !tr.combo;
    chispas.forEach((g, i) => { g.visible = arrastra; if (arrastra) { const k = (t * 3 + i / 8) % 1; g.position.set(m.x - Math.sign(m.vx) * (1.7 + k * 0.9), m.y + 0.06 + Math.sin(k * Math.PI) * (0.2 + (i % 3) * 0.12), 0.2); g.scale.setScalar(1.3 - k); } });
    madera.color.setHex(TABLERO);
    cortes.forEach((g, i) => { const c = tr.caidas[i]; g.visible = c !== undefined && ganando < 0; if (!c || !g.visible) return; const u = Math.max(0, c.t - 0.15); g.children.forEach((x, k) => { const d = k ? 1 : -1; x.position.set(c.p.x + d * (c.p.ancho / 4 + u * 0.7), c.p.y - 0.15 - u * u * 14, -0.2); x.rotation.z = -d * u * 1.1; x.children.forEach((h, n) => { h.scale.x = n ? 1 : c.p.ancho / 2; if (n) h.position.x = -d * c.p.ancho / 4; }); }); });
    void K;
    const gana = ganando > 0.25;
    trozos.visible = gana;
    if (gana) {
      if (quien !== e0.ficha.id) {
        mitades.forEach((g, i) => { par[i]?.g.removeFromParent(); par[i] = figurita(e0.ficha); g.add(par[i].g); });
        quien = e0.ficha.id;
        // Arriba uno sin piernas; abajo, unas piernas sin nadie
        par[0].patas.forEach((x) => { x.visible = false; });
        par[1].g.children.forEach((x) => { x.visible = par[1].patas.includes(x as THREE.Group); });
      }
      const u = Math.min(1, (ganando - 0.25) * 2.2);
      const lado = m.x > 0 ? -1 : 1;
      trozos.position.set(m.x + lado * 2.1, m.y, 0.2);
      mitades[0].position.set(-0.55 * u, -0.38 * u + Math.abs(Math.sin(t * 7)) * 0.05, 0);
      mitades[1].position.set(0.55 * u, Math.max(0, Math.sin(t * 9)) * 0.1, 0);
      mitades.forEach((g) => { g.scale.setScalar(1.45); });
      mitades[0].rotation.set(0, 0.9 * u, Math.sin(t * 6) * 0.08);
      mitades[1].rotation.set(0, -0.9 * u, Math.sin(t * 8) * 0.08);
      par[0].brazos.forEach((x, i) => { x.rotation.x = -1.7 + Math.sin(t * 13 + i * 2) * 0.7; });
      par[1].patas.forEach((x, i) => { x.rotation.x = Math.max(-1, Math.sin(t * 9 + i * 3)) * 0.8; });
      lineas[0].position.set(-0.55 * u, 0.02, 0); lineas[1].position.set(0.55 * u, 0.4 + mitades[1].position.y, 0);
      globos.forEach((g, i) => { g.visible = u >= 1 && Math.floor(t * 1.6) % 2 === i; g.position.set(i ? 0.7 : -0.7, i ? 1 : 1.75, 0.1); g.rotation.z = Math.sin(t * 14) * 0.1; });
    }
  };
}

function bufon(q: Taller, l: Luchador): Dibujar {
  const b = payasoDe(l.ficha.aspecto);
  // Su sombra, que lo lleva encima y también sonríe
  const sombra = q.grupoEn();
  q.luz(sombra, new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2).scale(1.3, 1, 0.62), 0x120a1c, 0.8, 0, 0.025);
  for (const s of [-1, 1]) q.luz(sombra, bola(0.05, 1.4, 0.3, 0.8), b.luz, 1, 0.17 * s, 0.035, 0.05);
  const mueca = sonrisa(sombra, b, 0.24, 7);
  mueca.rotation.x = -Math.PI / 2;
  mueca.position.set(0, 0.04, 0.12);
  const muelle = q.varios(16, (i) => q.pon(q.grupo, aro(0.13, 0.03).rotateY(Math.PI / 2 - 0.2), i % 2 ? b.oro : 0xc6cad8, 0, 0, 0, false));
  const puno = guante(q.grupo, b);
  const martillo = mazo(q.grupo, b);
  const globito = globo(q.grupo, b);
  const pasteles = q.varios(6, () => tarta(q.grupo, b));
  const cajitas = q.varios(2, () => cajaSorpresa(q.grupo, b));
  const cuchillas = q.varios(2, () => q.luz(q.grupo, aro(0.95, 0.05, Math.PI * 1.1), 0xffffff, 0.75));
  // Los juegos
  const cabeza = cabezota(q.grupo, b);
  const velo = q.luz(q.grupo, new THREE.PlaneGeometry(130, 60), 0x1a0626, 0.45);
  let sale = 0;
  let gira = Math.PI;
  const bum = bomba(q.grupo, b);
  const bola0 = q.varios(3, (i) => q.luz(q.grupo, bola(1), [0xff5a1f, 0xffb52e, 0xfff4c0][i], 0.8 - i * 0.1));
  const asiento = silla(q.grupo, b);
  const halo = q.luz(q.grupo, new THREE.RingGeometry(1, 1.15, 40).rotateX(-Math.PI / 2), b.luz, 0.9);
  const notas = q.varios(6, (i) => { const g = q.grupoEn(); q.luz(g, bola(0.09, 1.2, 0.8, 0.5), i % 2 ? b.luz : b.oro); q.luz(g, caja(0.03, 0.34, 0.03), i % 2 ? b.luz : b.oro, 1, 0.09, 0.17); return g; });
  const trampas = q.varios(4, () => { const g = q.grupoEn(); q.luz(g, new THREE.PlaneGeometry(1.7, 1.5).rotateX(-Math.PI / 2), 0x08040c, 1, 0, 0.035); for (const s of [-1, 1]) q.pon(g, caja(0.08, 0.85, 1.5), 0x8a5a34, 0.9 * s, 0.35).rotation.z = -0.35 * s; return g; });
  // La Función
  const foco = [q.luz(q.grupo, cil(0.25, 1.25, 12).translate(0, 6, 0), 0xfff2b0, 0.2), q.luz(q.grupo, new THREE.CircleGeometry(1.25, 36).rotateX(-Math.PI / 2), 0xfff2b0, 0.55)];
  const telon = [-1, 1].map((s) => { const g = q.grupoEn(); for (let i = 0; i < 12; i++) q.luz(g, cil(0.75, 0.75, 22, 12), i % 2 ? 0x8a1030 : b.rojo, 1, s * (0.7 + i * 1.15), 5); q.luz(g, caja(0.2, 22, 0.3), b.oro, 1, s * 0.12, 5, 0.75); return g; });
  const pista = circo(q.grupo, b);
  const rueda = ruleta(q.grupo, b);
  const clavos = q.varios(5, () => cuchillo(q.grupo, b));
  const tubo = canon(q.grupo, b);
  const boca = fauceBufon(q.grupo, b);
  const humo = q.varios(6, () => q.luz(q.grupo, bola(0.4), 0xe8e0f0, 0.7));
  // Al ganar: el rival con un muelle
  const premio = cajaSorpresa(q.grupo, b);
  const resorte = q.varios(9, (i) => q.pon(premio.g, aro(0.2, 0.035).rotateX(Math.PI / 2 + 0.15), i % 2 ? b.oro : 0xc6cad8, 0, 0, 0, false));
  const asoma = q.grupoEn(premio.g);
  let nene: ReturnType<typeof figurita> | null = null;
  let quien = '';

  return (m, t, ganando) => {
    const tr = m.truco as Bufon;
    const K = Bufon;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    const e0 = m.enemigos[0];
    const f = vivo ? tr.funcion : null;
    const dentro = f !== null && f.pillado;
    sombra.visible = m.estado !== 'ko' && m.enSuelo && !tr.cajas && !(f && !dentro);
    sombra.position.set(m.x, m.y, 0.1);
    sombra.scale.setScalar(1 + Math.sin(t * 5) * 0.06);

    const br = vivo ? tr.brazo : null;
    puno.visible = br !== null;
    muelle.forEach((g, i) => { g.visible = br !== null; if (br) { const k = (i + 1) / 17; g.position.set(m.x + br.dir * (0.35 + k * br.largo), br.y + Math.sin(k * 9 + t * 40) * 0.07 * (1 - k), 0.12); } });
    if (br) { puno.position.set(m.x + br.dir * (0.45 + br.largo), br.y, 0.12); puno.scale.set(br.dir * (0.85 + br.largo * 0.16), 0.85 + br.largo * 0.16, 0.85 + br.largo * 0.16); }
    cuchillas.forEach((g, i) => { g.visible = vivo && tr.rueda !== null; if (g.visible) { g.position.set(m.x, m.y + 0.95, 0.35); g.rotation.z = -tr.rueda!.dir * (tr.rueda!.t * 27 + i * Math.PI); } });

    const c = vivo ? tr.carta : null;
    martillo.visible = c?.tipo === 0;
    if (c && martillo.visible) { const u = c.t < 0.42 ? 0.45 : 0.45 - Math.min(1, (c.t - 0.42) / 0.13) * 1.95; martillo.position.set(m.x + c.dir * 0.25, m.y + (c.t < 0.42 ? 1.5 : 0.75), 0.25); martillo.rotation.set(0, 0, c.dir * u); martillo.scale.setScalar(salta(Math.min(1, c.t * 5)) * (c.t > 0.8 ? (0.95 - c.t) / 0.15 : 1)); }
    globito.visible = c?.tipo === 1;
    if (globito.visible) { globito.position.set(m.x, m.y + 2.15, 0); globito.rotation.z = Math.sin(t * 3) * 0.12; globito.scale.setScalar(Math.min(1, c!.t * 4)); }
    pasteles.forEach((g, i) => { const x = vivo ? tr.tartas[i] : undefined; g.visible = x !== undefined; if (x) { g.position.set(x.x, x.y, 0.2); g.rotation.z = Math.abs(x.vx) > 5 ? -Math.sign(x.vx) * 1.2 : Math.PI; } });
    const z = vivo ? tr.cajas : null;
    cajitas.forEach((g, i) => { g.g.visible = z !== null && (i === 0 ? z.t < 0.5 : z.t > 0.2); if (!z || !g.g.visible) return; const [x, y] = i ? z.a : z.de; const u = i ? z.t - 0.2 : z.t; g.g.position.set(x, y, 0.1); g.g.scale.set(1.25, 1.25 * salta(Math.min(1, u * 8)) * (i ? Math.min(1, (0.75 - z.t) * 8) : Math.min(1, (0.5 - z.t) * 12)), 1.25); g.abre(i ? (z.t > 0.4 ? 1 : 0) : z.t < 0.18 ? 1 : 0, t); });

    // Escondite inglés
    const s = vivo ? tr.escondite : null;
    const cx = (m.x + e0.x) / 2;
    sale += ((s ? 1 : 0) - sale) * 0.09;
    cabeza.g.visible = sale > 0.02;
    velo.visible = sale > 0.02;
    opaco(velo, sale * (tr.mirando ? 0.62 : 0.35));
    velo.position.set(cx, 6, -3.6);
    gira += ((tr.mirando ? 0 : Math.PI) - gira) * 0.35;
    cabeza.pon(t, gira, tr.mirando && s !== null);
    cabeza.g.position.set(cx, -2.6 + sale * 4.75, -2.6);
    cabeza.g.scale.setScalar(1.2);
    // Patata caliente
    const p = vivo ? tr.patata : null;
    bum.g.visible = p !== null;
    if (p) { const k = Math.min(1, p.t / p.mecha); bum.late(t, k); const u = 1 - Math.min(1, Math.max(0, p.espera) / 0.45); bum.g.position.set(bum.g.position.x + (p.de.x - bum.g.position.x) * (p.t < 0.05 ? 1 : 0.3), p.de.y + 2.55 + Math.sin(u * Math.PI) * 0.4, 0.2); }
    bola0.forEach((g, i) => { const x = vivo ? tr.pum : null; g.visible = x !== null; if (x) { const u = x.t / 0.6; g.position.set(x.x, x.y, 0.3 + i * 0.1); g.scale.setScalar(Math.max(0.01, (0.6 + Math.sqrt(u) * 1.7) * (1 - i * 0.24))); opaco(g, (1 - u) * 0.85); } });
    // Las sillas
    const h = vivo ? tr.sillas : null;
    asiento.visible = halo.visible = h !== null;
    if (h) { asiento.position.x += (h.x - asiento.position.x) * (h.t < 0.05 ? 1 : 0.16); asiento.position.y = h.t < 0.4 ? (0.4 - h.t) * 12 : 0; asiento.position.z = -0.35; asiento.rotation.z = Math.sin(t * 12) * 0.06; asiento.scale.setScalar(1.2 * Math.min(1, (K.MUSICA + 1.1 - h.t) * 5)); halo.position.set(h.x, 0.04, 0); halo.scale.setScalar(1 + Math.sin(t * 8) * 0.08); }
    notas.forEach((g, i) => { g.visible = h !== null && h.t < K.MUSICA; if (h) { const u = (t * 0.6 + i / 6) % 1; g.position.set(h.x + Math.sin(i * 2.4 + t) * 1.1, 1.4 + u * 1.9, 0); g.scale.setScalar(Math.sin(u * Math.PI) * 1.1); g.rotation.z = Math.sin(t * 5 + i) * 0.4; } });
    trampas.forEach((g, i) => { const x = vivo ? tr.caidas[i] : undefined; g.visible = x !== undefined; if (x) { g.position.set(x.x, x.y, 0); g.scale.x = Math.min(1, x.t * 9); } });

    // La Función
    foco.forEach((g) => { g.visible = f !== null && !dentro; if (f) g.position.set(f.x, 0.05, 0); });
    const cierra = f ? (f.t < K.TELON ? Math.max(0, (f.t - 0.9) / (K.TELON - 0.9)) : Math.max(0, 1 - (f.t - K.TELON - 0.15) / 0.55)) : 0;
    telon.forEach((g, i) => { g.visible = f !== null && cierra > 0; if (f) g.position.set(f.x + (i ? 1 : -1) * (1 - cierra * cierra) * 13, 0, 2.6); });
    pista.g.visible = dentro;
    rueda.visible = dentro && f!.t < K.CANON;
    tubo.g.visible = dentro && f!.t >= K.CANON;
    boca.g.visible = dentro && f!.t >= K.PUM;
    clavos.forEach((g, i) => { g.visible = false; if (!f || !dentro || f.t >= K.CANON) return; const llega = K.CUCHILLOS[i]; const u = Math.min(1, (f.t - llega + 0.22) / 0.22); if (u <= 0) return; g.visible = true; const an = i * 1.257 + 0.6; const [x, y] = [f.x + Math.cos(an) * 1.05, 2 + Math.sin(an) * 1.05]; g.position.set(f.x - 3.9 + (x - f.x + 3.9) * u, 1.5 + (y - 1.5) * u, 0.55); g.rotation.set(0, 0, u < 1 ? Math.PI / 2 : Math.PI / 2 + Math.sin(t * 50) * 0.04); });
    humo.forEach((g, i) => { g.visible = dentro && f!.t > K.PUM && f!.t < K.PUM + 0.6; if (g.visible) { const u = (f!.t - K.PUM) / 0.6; g.position.set(f!.x - 2.4 + Math.cos(i * 1.05) * u * 1.3, 1.7 + Math.sin(i * 1.05) * u * 1.3, 0.5); g.scale.setScalar(1 + u); opaco(g, 0.75 * (1 - u)); } });
    if (f && dentro) {
      pista.g.position.set(f.x, 0, 0);
      pista.mueve(t, f.clavados > 0 ? 1 : 0.3);
      rueda.position.set(f.x, 2, -0.55);
      rueda.rotation.z = t * 5;
      tubo.g.position.set(f.x - 3.5, 0, 0.1);
      tubo.tubo.rotation.z = 0.75;
      tubo.tubo.position.x = f.t > K.PUM ? -Math.max(0, 0.35 - (f.t - K.PUM)) : 0;
      const u = Math.min(1, (f.t - K.PUM) * 3);
      boca.g.position.set(f.x + 1.8, -3.4 + salta(u) * 3.4 - Math.max(0, f.t - K.FIN + 0.25) * 10, f.t < K.NAM - 0.06 ? -0.1 : 1.9);
      boca.g.scale.setScalar(0.92);
      boca.abre(f.t < K.NAM ? 1 : Math.abs(Math.sin((f.t - K.NAM) * 14)) * 0.25, t);
    }

    const gana = ganando > 0.3;
    premio.g.visible = gana;
    if (gana) {
      if (quien !== e0.ficha.id) { nene?.g.removeFromParent(); nene = figurita(e0.ficha); nene.g.scale.setScalar(0.95); asoma.add(nene.g); quien = e0.ficha.id; }
      const lado = m.x > 0 ? -1 : 1;
      const u = Math.min(1, (ganando - 0.3) * 2);
      premio.g.position.set(m.x + lado * 2, m.y, 0.2);
      premio.g.scale.setScalar(1.15 * salta(u));
      premio.abre(u, t * 0.4);
      const alto = u < 1 ? 0.2 : 0.6 + Math.sin(t * 6) * 0.3;
      const dobla = Math.sin(t * 4.2) * 0.3;
      resorte.forEach((g, i) => { const k = i / 8; g.position.set(dobla * k * k, 0.7 + k * alto, 0); });
      asoma.position.set(dobla, 0.72 + alto, 0);
      asoma.rotation.z = -dobla;
      nene!.patas.forEach((x) => { x.rotation.x = 0; });
      nene!.brazos.forEach((x, i) => { x.rotation.z = (i ? 1 : -1) * (1.6 + Math.sin(t * 11) * 0.6); });
    }
  };
}

function ciro(q: Taller, l: Luchador): Dibujar {
  const b = realezaDe(l.ficha.aspecto);
  // Los demás, que trabajan para él
  const gente = PERSONAJES.filter((x) => !x.solo).map((x) => { const f = figurita(x); f.g.traverse((y) => { if (y instanceof THREE.Mesh) y.castShadow = false; }); f.g.visible = false; q.grupo.add(f.g);
    // Son muchos: mientras no salen, que no cuesten nada
    const pone = f.g.updateMatrixWorld; f.g.updateMatrixWorld = (x) => { if (f.g.visible) pone.call(f.g, x); };
    return f; });
  const corre = (f: (typeof gente)[number], t: number) => { f.patas.forEach((x, i) => { x.rotation.x = Math.sin(t * 20 + i * Math.PI) * 1.1; }); f.brazos.forEach((x, i) => { x.rotation.set(-Math.sin(t * 20 + i * Math.PI) * 1.1, 0, 0); }); };
  const nubes = q.varios(6, () => q.luz(q.grupo, bola(0.5), 0xffffff, 0.7));
  // El suelo se enciende donde pisa
  const huellas = q.varios(7, () => { const g = q.grupoEn(); q.luz(g, new THREE.RingGeometry(0.3, 0.38, 6).rotateX(-Math.PI / 2), b.luz, 0.8); q.luz(g, new THREE.CircleGeometry(0.28, 6).rotateX(-Math.PI / 2), b.luz, 0.3); return { g, x: 0, y: 0, t: 9 }; });
  let ultima = 0;
  let sigue = 0;
  let antes = 0;
  const tajo0 = [[1, b.oro, 0.7], [0.88, 0xffffff, 0.95]].map(([r, c, o]) => q.luz(q.grupo, new THREE.RingGeometry(r * 0.78, r, 34, 1, -0.9, 2.2), c, o));
  const ondas = q.varios(3, (i) => q.luz(q.grupo, new THREE.RingGeometry(0.86, 1, 50).rotateX(-Math.PI / 2), i === 1 ? 0xffffff : i ? b.oro : b.luz, 0.9));
  const losas = q.varios(12, (i) => q.pon(q.grupo, caja(0.4, 0.4, 0.4), i % 2 ? b.oro : b.forro));
  const flashes = q.varios(3, () => { const g = q.grupoEn(); q.luz(g, bola(1), b.luz, 0.5); q.luz(g, bola(0.6), 0xffffff, 0.9); for (let i = 0; i < 8; i++) { const r = q.grupoEn(g); r.rotation.z = i * 0.785; q.luz(r, new THREE.ConeGeometry(0.09, 1.1, 4), b.oro, 1, 0, 1.4); } return g; });
  // Pausa: velo frío y dos barras sobre cada rival
  const velo = q.luz(q.grupo, new THREE.PlaneGeometry(130, 60), 0x14265a, 0.5);
  const barras = q.varios(2, () => { const g = q.grupoEn(); for (const s of [-1, 1]) { q.pon(g, caja(0.2, 0.75, 0.14), 0xffffff, 0.2 * s); q.luz(g, caja(0.2, 0.75, 0.02), b.luz, 0.5, 0.2 * s, 0, 0.09); } q.luz(g, aro(0.72, 0.035), b.luz, 0.9); return g; });
  // Ulti
  const cielo = q.luz(q.grupo, new THREE.PlaneGeometry(130, 60), 0x0c0a2a, 0.8);
  const rayos = q.varios(12, (i) => { const g = q.grupoEn(); g.rotation.z = (i * Math.PI) / 6; q.luz(g, new THREE.CircleGeometry(26, 3, -0.1, 0.2), i % 2 ? b.oro : b.luz, 0.16); return g; });
  const mano = manaza(q.grupo, b);
  const estela = q.varios(8, () => q.luz(q.grupo, bola(0.3), 0xffffff, 0.7));
  const mandoCielo = mandoDorado(q.grupo, b);
  // No acepta perder
  const cartel = finDelJuego(q.grupo, 'GAME OVER', '#ff3b4e');
  const trono = tronoReal(q.grupo, b);
  const confeti = q.varios(30, (i) => q.luz(q.grupo, caja(0.09, 0.14, 0.01), [b.oro, b.luz, 0xff4a5e, 0x4be06a, 0xffffff][i % 5]));

  return (m, t, ganando) => {
    const tr = m.truco as Ciro;
    const K = Ciro;
    const dt = Math.min(0.05, Math.max(0, t - antes));
    antes = t;
    const vivo = ganando < 0 && m.estado !== 'ko';
    tr.gana = Math.max(0, ganando);
    gente.forEach((f) => { f.g.visible = false; });
    // Huellas
    if (vivo && m.enSuelo && Math.abs(m.x - ultima) > 0.55) { ultima = m.x; Object.assign(huellas[sigue++ % huellas.length], { x: m.x, y: m.y, t: 0 }); }
    huellas.forEach((h) => { h.t += dt; h.g.visible = h.t < 0.9 && ganando < 0; if (h.g.visible) { h.g.position.set(h.x, h.y + 0.03, 0.1); h.g.scale.setScalar((0.6 + Math.min(1, h.t * 6) * 0.6) * (1 - h.t / 0.9)); } });
    const c = vivo ? tr.mandoble : null;
    tajo0.forEach((g, i) => { g.visible = c !== null && c.t > 0.04 && c.t < 0.3; if (c && g.visible) { const u = (c.t - 0.04) / 0.26; g.position.set(m.x + c.dir * 0.2, m.y + 1.1, 0.4 + i * 0.02); g.scale.set(c.dir * 2.1, 1.9, 1); g.rotation.z = c.dir * (0.5 - u * 0.6); opaco(g, (1 - u) * 0.9); } });
    // Ayudantes: salen de una nube, embisten y se van
    nubes.forEach((g) => { g.visible = false; });
    if (vivo) tr.ayudantes.forEach((a, i) => {
      const f = gente[a.n % gente.length];
      const u = Math.min(1, Math.max(0, (a.t - 0.2) / 0.22));
      const sale = Math.max(0, a.t - 0.42);
      const x = a.e.x + a.lado * (2 - u * 1.4 + sale * 5);
      f.g.visible = true;
      f.g.position.set(x, a.e.y + (sale > 0 ? sale * 9 - sale * sale * 14 : 0), 0.45);
      f.g.scale.setScalar(1.35 * salta(Math.min(1, a.t * 6)));
      f.g.rotation.set(0, -a.lado * 1.4, sale * -a.lado * 9);
      corre(f, t);
      const n = nubes[i];
      if (n && a.t < 0.25) { n.visible = true; n.position.set(a.e.x + a.lado * 2, a.e.y + 0.6, 0.6); n.scale.setScalar(0.6 + a.t * 4); opaco(n, 0.8 * (1 - a.t / 0.25)); }
    });
    // Pisotón: el campo pega un salto
    const s = vivo ? tr.pisoton : null;
    const us = s ? Math.max(0, s.t - 0.16) / 0.54 : 0;
    ondas.forEach((g, i) => { g.visible = s !== null && us > 0; if (s) { g.position.set(s.x, s.y + 0.05 + i * 0.02, 0); g.scale.setScalar(0.3 + us * (7 + i * 2.2)); opaco(g, (1 - us) * 0.9); } });
    losas.forEach((g, i) => { const d = (Math.floor(i / 2) + 1) * 0.95 * (i % 2 ? 1 : -1); const u = (us - Math.abs(d) * 0.07) * 2.2; g.visible = s !== null && u > 0 && u < 1; if (s && g.visible) { g.position.set(s.x + d, s.y + Math.sin(u * Math.PI) * 0.95 - 0.1, -0.2 + (i % 3) * 0.25); g.rotation.set(u * 4, i, u * 3); } });
    flashes.forEach((g, i) => { const d = vivo ? tr.destellos[i] : undefined; g.visible = d !== undefined; if (d) { const u = d.t / 0.5; g.position.set(d.x, d.y, 0.4); g.scale.setScalar(0.5 + Math.sqrt(u) * 1.7); g.rotation.z = u; g.children.forEach((x, k) => { const y = k < 2 ? x : x.children[0]; opaco(y as THREE.Mesh, (1 - u) * (k ? 0.95 : 0.5)); }); } });
    // Pausa
    const p = vivo ? tr.pausa : null;
    velo.visible = p !== null;
    if (p) { velo.position.set(m.x, 6, -3.5); opaco(velo, 0.5 * Math.min(1, p.t * 6, (K.PAUSA - p.t) * 5)); }
    barras.forEach((g, i) => { const x = p?.sitios[i]; g.visible = x !== undefined && x.e.estado !== 'ko'; if (x) { g.position.set(x.x, x.y + 2.75, 0.3); g.scale.setScalar(salta(Math.min(1, p!.t * 6)) * (p!.t > K.PAUSA - 0.5 && Math.sin(t * 40) > 0 ? 0.8 : 1)); } });
    // Todos conmigo
    const f = vivo ? tr.todos : null;
    cielo.visible = mandoCielo.visible = f !== null;
    rayos.forEach((g) => { g.visible = f !== null; });
    mano.g.visible = false;
    estela.forEach((g) => { g.visible = false; });
    if (f) {
      const k = Math.min(1, f.t * 2.5, (K.FIN - f.t) * 4);
      cielo.position.set(f.x, 6, -3.6); opaco(cielo, 0.82 * k);
      rayos.forEach((g, i) => { g.position.set(f.x, 4.4, -3.5); g.rotation.z = (i * Math.PI) / 6 + t * 0.25; opaco(g.children[0] as THREE.Mesh, 0.17 * k); });
      mandoCielo.position.set(f.x, 4.7 + Math.sin(t * 2) * 0.12, -3.2);
      mandoCielo.scale.setScalar(Math.max(0.01, k) * 2.3);
      mandoCielo.rotation.set(0, Math.sin(t * 1.5) * 0.35, 0);
      const u = f.t - K.SALEN;
      if (u > 0 && f.t < K.COGE) gente.forEach((g, i) => {
        // Pasan todos a la carrera, en cinco filas
        const x = f.x + f.dir * (-9.5 + u * 8.4 - i * 0.34);
        if (Math.abs(x - f.x) > 11) return;
        g.g.visible = true;
        g.g.position.set(x, Math.abs(Math.sin(t * 11 + i)) * 0.28 + ((i * 7) % 4 === 0 ? 0.7 + Math.sin(t * 6 + i) * 0.3 : 0), -0.9 + (i % 5) * 0.48);
        g.g.scale.setScalar(1.3 + (i % 3) * 0.18);
        g.g.rotation.set(0, f.dir * 1.45, 0);
        corre(g, t + i);
      });
      if (f.t > K.PASAN - 0.2 && f.t < K.LANZA + 0.35) {
        const e = f.sitios[0].e;
        mano.g.visible = true;
        const baja = Math.min(1, (f.t - K.PASAN + 0.2) / (K.COGE - K.PASAN + 0.2));
        const tira = Math.max(0, f.t - K.LANZA) / 0.35;
        mano.g.position.set(f.sitios[0].x + f.sitios.length * 0.2 - 0.2, f.t < K.COGE ? f.sitios[0].y + 1.7 + (1 - baja * baja) * 8 : f.t < K.LANZA ? e.y + 1.7 : 4.3 + tira * 7, 0.1);
        mano.cierra(f.t < K.COGE - 0.12 ? 0 : Math.min(1, (f.t - K.COGE + 0.12) * 7) * (1 - tira));
        mano.g.rotation.z = Math.sin(t * 25) * 0.03;
        const talla = 0.92; mano.g.scale.setScalar(talla);
      }
      if (f.t > K.LANZA && f.t < K.CAE) estela.forEach((g, i) => { g.visible = true; const e = f.sitios[0].e; g.position.set(e.x, e.y + 0.8 + (f.t - K.LANZA < 0.45 ? -1 : 1) * i * 0.55, -0.1); g.scale.setScalar(1.2 - i * 0.12); });
    }
    // Game over… o no
    const o = vivo ? tr.over : null;
    cartel.g.visible = o !== null;
    if (o) { cartel.g.position.set(m.x, m.y + 2.7, 1.2); cartel.g.scale.setScalar(salta(Math.min(1, o.t * 5))); cartel.parte(Math.min(1, Math.max(0, (o.t - 1.1) / 0.7))); }
    // Al ganar: trono y todos de pie aplaudiendo
    const gana = ganando > 0.05;
    trono.visible = gana;
    confeti.forEach((g, i) => { g.visible = gana; if (gana) { const u = (t * 0.35 + i * 0.37) % 1; g.position.set(m.x + (((i * 0.618) % 1) - 0.5) * 7, m.y + 5 - u * 5, -0.8 + (i % 4) * 0.5); g.rotation.set(t * 5 + i, t * 3, i); } });
    if (gana) {
      const u = Math.min(1, ganando * 3);
      trono.position.set(m.x, m.y - (1 - u) * 1.5, -0.35);
      gente.forEach((g, i) => { const lado = i % 2 ? 1 : -1; const n = Math.floor(i / 2); g.g.visible = ganando > 0.2 + n * 0.035; g.g.position.set(m.x + lado * (2 + (n % 6) * 0.72 + (n >= 6 ? 0.2 : 0)), m.y + Math.abs(Math.sin(t * 6 + i * 1.3)) * 0.32 + Math.floor(n / 6) * 0.42, 0.3 - Math.floor(n / 6) * 0.95); g.g.scale.setScalar(1.05); g.g.rotation.set(0, -lado * 0.45, 0); g.brazos.forEach((x, k) => { x.rotation.set(-1.7, 0, (k ? 1 : -1) * (-0.35 + Math.sin(t * 16 + i) * 0.35)); }); g.patas.forEach((x) => { x.rotation.x = 0; }); });
    }
  };
}

const VISTAS: Record<IdTruco, (q: Taller, l: Luchador) => Dibujar> = { carrete, tramoya, polo, zarza, jaque, tiriton, remiendo, vidriera, pliegue, cirio, azogue, calambre, antifaz, eclipse, pesadilla, error: roto, bestia, jefe, dragon, golem, arana, mimico, enterrador, tresmuertes, cuervo, viboras, kraken, caido, sinsol, tajo, bufon, ciro };

export class VistaTruco {
  private taller = new Taller();
  private pinta: Dibujar;
  private mezcla?: VistaMezcla;
  readonly ficha;

  constructor(escena: THREE.Scene, l: Luchador) {
    this.ficha = l.ficha;
    const { montaje, aspecto } = l.ficha;
    if (montaje) {
      const v = (this.mezcla = new VistaMezcla(this.taller.grupo, montaje.objetos, aspecto.tinte!, l.ficha.receta?.luz));
      this.pinta = (q, t, ganando) => v.dibujar(q, t, ganando);
    } else this.pinta = VISTAS[l.ficha.truco!](this.taller, l);
    escena.add(this.taller.grupo);
  }

  /** `ganando`: segundos que lleva celebrando, o −1. */
  dibujar(l: Luchador, ganando: number) {
    this.taller.grupo.visible = true;
    this.pinta(l, performance.now() / 1000, ganando);
  }

  esconder() { this.taller.grupo.visible = false; }

  quitar() {
    this.mezcla?.quitar();
    this.taller.grupo.removeFromParent();
    this.taller.grupo.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
  }
}
