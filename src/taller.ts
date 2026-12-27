/** Taller de cuerpos: cada personaje del 13 al 100, sus objetos y su mascota se describen con listas de piezas. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Luchador } from './combate';
import { dibujo, tinta } from './muneco';
import type { Animar, Taller } from './trajes';

/*
 * Una pieza: «zona forma color x y z medidas… extras». En objetos y mascotas no lleva zona.
 * Zonas: C cabeza, T torso, K cadera; H hombros, D antebrazos, P muslos y R espinillas (los dos lados; con + o - solo uno). Un 2 delante la repite en espejo.
 * Formas: b bola rx ry rz · x caja an al fo · t tubo r1 r2 al · k cono r al · a aro r grosor arco° · d disco r fondo · h media bola r · c cápsula r al · e ojo r · s sonrisa r · z dientes n ancho · p pirámide r al · g gema r
 * En los campos, además: ~p pasa deprisa, ~u pasea, ~h flota despacio, ~o gira despacio, ~q da la vuelta a su sitio con radio q.
 * Colores: del 1 al 9, los del personaje (cambian con la skin); #rgb, fijo.
 * Extras: r, i, y y un número giran en z, x, y; * brilla; - sin borde; ~g ~v ~f ~m ~l ~a: gira, da vueltas, flota, se menea, late, muerde.
 */
interface Viva { g: THREE.Object3D; modo: string; x: number; y: number; z: number; rx: number; rz: number; n: number; radio: number }
interface Ojo { g: THREE.Object3D; pupila: THREE.Object3D }
export interface Vivas { mueven: Viva[]; ojos: Ojo[] }

const GR = Math.PI / 180;
/** Vale corto (#f80) y largo (#ff8800). */
export const deHex = (c: string) => new THREE.Color(c).getHex();
const num = (s: string | undefined, si = 0) => (s === undefined || s === '' ? si : Number(s));

export class Montador {
  readonly vivas: Vivas = { mueven: [], ojos: [] };
  private mats = new Map<string, THREE.Material>();
  constructor(private colores: number[]) {}

  private color(c: string) {
    if (c[0] === '#') return deHex(c);
    return this.colores[Number(c) - 1] ?? 0xff00ff;
  }

  private mat(color: number, luz: boolean) {
    const k = `${color}${luz}`;
    let m = this.mats.get(k);
    if (!m) {
      m = luz ? new THREE.MeshBasicMaterial({ color }) : dibujo(color).clone();
      m.side = THREE.DoubleSide;
      this.mats.set(k, m);
    }
    return m;
  }

  private malla(padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, luz: boolean, borde: boolean) {
    const m = new THREE.Mesh(geo, this.mat(color, luz));
    m.castShadow = borde && !luz;
    if (borde) m.add(new THREE.Mesh(geo, tinta));
    padre.add(m);
    return m;
  }

  /** `t`: ya sin la zona. */
  pieza(padre: THREE.Object3D, t: string[], s = 1) {
    const [forma, tono, ...resto] = t;
    const color = this.color(tono);
    const n: number[] = [];
    const extras: string[] = [];
    for (const x of resto) (/^-?[\d.]+$/.test(x) ? n.push(Number(x)) : extras.push(x));
    const [x = 0, y = 0, z = 0, a = 0.1, b, c] = n;
    const g = new THREE.Group();
    g.position.set(x * s, y, z);
    padre.add(g);
    const luz = extras.includes('*');
    const fino = extras.includes('-');
    const pon = (geo: THREE.BufferGeometry, col = color, borde = !fino, l = luz) => this.malla(g, geo, col, l, borde);
    if (forma === 'b') pon(new THREE.SphereGeometry(1, 22, 16).scale(a, b ?? a, c ?? b ?? a));
    else if (forma === 'x') pon(new RoundedBoxGeometry(a, b ?? a, c ?? a, 2, Math.min(a, b ?? a, c ?? a) * 0.18));
    else if (forma === 't') pon(new THREE.CylinderGeometry(a, b ?? a, c ?? a, 24));
    else if (forma === 'k') pon(new THREE.ConeGeometry(a, b ?? a * 2, 16));
    else if (forma === 'p') pon(new THREE.ConeGeometry(a, b ?? a, 4));
    else if (forma === 'a') pon(new THREE.TorusGeometry(a, b ?? a * 0.25, 9, 28, (c ?? 360) * GR));
    else if (forma === 'd') pon(new THREE.CylinderGeometry(a, a, b ?? 0.05, 28).rotateX(Math.PI / 2));
    else if (forma === 'h') pon(new THREE.SphereGeometry(a, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, b ?? 1, c ?? 1));
    else if (forma === 'c') pon(new THREE.CapsuleGeometry(a, b ?? a * 2, 5, 14));
    else if (forma === 'g') pon(new THREE.OctahedronGeometry(a, 0));
    else if (forma === 's') pon(new THREE.TorusGeometry(a, b ?? 0.016, 7, 18, Math.PI).rotateZ(Math.PI), color, false);
    else if (forma === 'z') for (let i = 0; i < a; i++) { const m = pon(new THREE.ConeGeometry((b ?? 0.3) / a / 2, ((b ?? 0.3) / a) * 1.5, 4), color, false); m.position.x = ((i + 0.5) / a - 0.5) * (b ?? 0.3); m.rotation.z = c ? 0 : Math.PI; }
    else if (forma === 'e') {
      pon(new THREE.SphereGeometry(a, 20, 14).scale(1, 1.1, 0.65), 0xffffff, true, false);
      const p = new THREE.Group();
      g.add(p);
      const iris = this.malla(p, new THREE.SphereGeometry(a * 0.58, 14, 10).scale(1, 1.1, 0.5), color, false, false);
      iris.position.z = a * 0.48;
      const negro = this.malla(p, new THREE.SphereGeometry(a * 0.36, 12, 10).scale(1, 1.1, 0.5), 0x14101c, true, false);
      negro.position.z = a * 0.64;
      const brillo = this.malla(p, new THREE.SphereGeometry(a * 0.15, 8, 6), 0xffffff, true, false);
      brillo.position.set(a * 0.18, a * 0.24, a * 0.8);
      this.vivas.ojos.push({ g, pupila: p });
    }
    for (const e of extras) {
      const v = num(e.slice(1)) * GR;
      if (e[0] === 'r') g.rotation.z = v * s;
      else if (e[0] === 'i') g.rotation.x = v;
      else if (e[0] === 'y') g.rotation.y = v * s;
      else if (e[0] === '~') this.vivas.mueven.push({ g, modo: e[1], x: x * s, y, z, rx: 0, rz: 0, n: this.vivas.mueven.length, radio: num(extras.find((q) => q[0] === 'q')?.slice(1)) });
    }
    for (const v of this.vivas.mueven) if (v.g === g) { v.rx = g.rotation.x; v.rz = g.rotation.z; }
    return g;
  }

  lista(padre: THREE.Object3D, piezas: string[]) {
    for (const p of piezas) {
      const t = p.split(' ');
      if (t[0] === '2') { this.pieza(padre, t.slice(1), 1); this.pieza(padre, t.slice(1), -1); } else this.pieza(padre, t);
    }
  }

  animar(t: number, dt: number, prisa = 1, cierra = false) {
    for (const v of this.vivas.mueven) {
      const f = t * prisa + v.n * 0.7;
      if (v.modo === 'g') v.g.rotation.z -= dt * 2.4 * prisa;
      else if (v.modo === 'v') v.g.rotation.y += dt * 2.4 * prisa;
      else if (v.modo === 'f') v.g.position.y = v.y + Math.sin(f * 2.8) * 0.035;
      else if (v.modo === 'm') v.g.rotation.z = v.rz + Math.sin(f * 4) * 0.2;
      else if (v.modo === 'l') v.g.scale.setScalar(1 + Math.sin(f * 6) * 0.1);
      else if (v.modo === 'h') v.g.position.y = v.y + Math.sin(t * 0.9 + Math.round(v.z)) * 0.3;
      else if (v.modo === 'o') v.g.rotation.z -= dt * 0.25;
      else if (v.modo === 'q') { const a = -t * 0.25 + (v.n * Math.PI) / 4; v.g.position.set(v.x + Math.cos(a) * v.radio, v.y + Math.sin(a) * v.radio, v.z); }
      else if (v.modo === 'p' || v.modo === 'u') {
        // Lo lejano pasa más despacio y tiene más camino por recorrer
        const borde = 34 - v.z * 0.9;
        const vel = v.modo === 'u' ? 1.1 : 190 / (8 - v.z);
        v.g.position.x = ((((v.x - t * vel + borde) % (borde * 2)) + borde * 2) % (borde * 2)) - borde;
        if (v.modo === 'u') v.g.position.y = v.y + Math.sin(t * 1.1 + Math.round(v.z)) * 0.25;
      } else if (v.modo === 'a') v.g.rotation.x = v.rx - Math.max(0, Math.sin(f * 5)) * (prisa > 1 ? 0.7 : 0.22);
    }
    this.vivas.ojos.forEach(({ g, pupila }, i) => {
      g.scale.y = cierra || (t + (i >> 1) * 0.31) % 3.3 < 0.12 ? 0.12 : 1;
      pupila.position.set(Math.sin(t * 1.2 + (i >> 1)) * 0.012, Math.cos(t * 1.6) * 0.008, 0);
    });
  }

  liberar() { this.mats.forEach((m) => m.dispose()); }
}

/** Brazos y piernas ya hechos: «tipo color colorDeLaPunta». */
export const MIEMBROS: Record<string, (c: string, p: string) => string[]> = {
  tubo: (c, p) => [`H c ${c} 0 -.13 0 .062 .2`, `D c ${c} 0 -.1 0 .058 .16`, `D b ${p} 0 -.28 0 .12`, `D c ${p} -.09 -.24 .05 .035 .05 r50`],
  palo: (c, p) => [`H t ${c} 0 -.14 0 .03 .03 .28`, `D t ${c} 0 -.12 0 .03 .03 .26`, `D t ${p} 0 -.2 0 .075 .055 .06`, `D b ${p} 0 -.29 0 .115`, `D c ${p} -.09 -.25 .05 .034 .05 r50`],
  muelle: (c, p) => [...[0, 1, 2, 3, 4].map((i) => `H a ${c} 0 ${-0.03 - i * 0.052} 0 .055 .018 i90`), ...[0, 1, 2, 3].map((i) => `D a ${c} 0 ${-0.02 - i * 0.052} 0 .055 .018 i90`), `D b ${p} 0 -.31 0 .14`],
  flota: (_c, p) => [`D b ${p} 0 -.24 0 .14 .13 .13 ~f`, `D c ${p} -.12 -.2 .05 .038 .06 r50 ~f`],
  pinza: (c, p) => [`H b ${c} 0 -.02 0 .08`, `H c ${c} 0 -.14 0 .05 .16`, `D c ${c} 0 -.1 0 .05 .14`, `D a ${p} 0 -.32 0 .13 .05 260 r140`],
  ala: (c, p) => [`H b ${c} .04 -.14 0 .13 .2 .05`, `D b ${c} .02 -.12 0 .11 .2 .045`, `D b ${p} -.05 -.26 0 .05 .14 .04 r12`, `D b ${p} .05 -.27 0 .05 .14 .04 r-12`],
  tentaculo: (c, p) => [`H b ${c} 0 -.06 0 .1 .13 .1`, `H b ${c} 0 -.2 0 .085 .12 .085`, `D b ${c} 0 -.08 0 .075 .12 .075`, `D b ${c} 0 -.21 .02 .062 .1 .062`, `D b ${c} 0 -.31 .05 .05 .08 .05`, `D b ${p} 0 -.08 .06 .03 - `, `D b ${p} 0 -.2 .07 .026 -`, `H b ${p} 0 -.18 .08 .032 -`],
  zarpa: (c, p) => [`H c ${c} 0 -.12 0 .085 .16`, `D c ${c} 0 -.09 0 .08 .13`, `D b ${c} 0 -.27 0 .135`, `D k ${p} -.07 -.4 .03 .024 .09 i180`, `D k ${p} 0 -.41 .04 .024 .09 i180`, `D k ${p} .07 -.4 .03 .024 .09 i180`],
  hueso: (c, p) => [`H t ${c} 0 -.14 0 .028 .028 .24`, `H b ${c} .025 -.02 0 .045`, `H b ${c} -.025 -.02 0 .045`, `D t ${c} 0 -.12 0 .026 .026 .22`, `D b ${c} 0 0 0 .05`, `D b ${p} 0 -.26 0 .07 .06 .05`, ...[-1, 0, 1].map((i) => `D c ${p} ${i * 0.045} -.33 0 .018 .06`)],
  rama: (c, p) => [`H t ${c} 0 -.14 0 .04 .032 .28`, `D t ${c} 0 -.12 0 .032 .024 .26`, `D t ${c} -.05 -.28 0 .016 .01 .13 r-35`, `D t ${c} .05 -.28 0 .016 .01 .13 r35`, `D b ${p} .06 -.1 0 .06 .025 .04 r30`],
  bola: (c, p) => [`H b ${c} 0 -.06 0 .095`, `H b ${c} 0 -.2 0 .09`, `D b ${c} 0 -.08 0 .085`, `D b ${c} 0 -.2 0 .08`, `D b ${p} 0 -.33 0 .125`],
  cadena: (c, p) => [`H a ${c} 0 -.05 0 .05 .02`, `H a ${c} 0 -.14 0 .05 .02 y90`, `H a ${c} 0 -.23 0 .05 .02`, `D a ${c} 0 -.05 0 .05 .02 y90`, `D a ${c} 0 -.14 0 .05 .02`, `D b ${p} 0 -.29 0 .13`],
  nada: () => [],
};
export const PATAS: Record<string, (c: string, p: string) => string[]> = {
  palo: (c, p) => [`P t ${c} 0 -.17 0 .034 .034 .34`, `R t ${c} 0 -.16 0 .034 .034 .32`, `R b ${p} 0 -.35 .06 .1 .07 .16`],
  bota: (c, p) => [`P c ${c} 0 -.15 0 .085 .18`, `R c ${c} 0 -.12 0 .075 .14`, `R t ${p} 0 -.22 0 .1 .1 .14`, `R b ${p} 0 -.34 .05 .11 .08 .17`],
  muelle: (c, p) => [...[0, 1, 2, 3, 4].map((i) => `P a ${c} 0 ${-0.04 - i * 0.065} 0 .065 .02 i90`), ...[0, 1, 2, 3].map((i) => `R a ${c} 0 ${-0.03 - i * 0.065} 0 .065 .02 i90`), `R b ${p} 0 -.34 .05 .11 .08 .16`],
  flota: (_c, p) => [`R b ${p} 0 -.31 .05 .12 .09 .17 ~f`],
  garra: (c, p) => [`P c ${c} 0 -.13 0 .09 .12`, `R t ${p} 0 -.15 0 .025 .025 .32`, ...[-28, 0, 28].map((a) => `R c ${p} ${Math.sin(a * GR) * 0.09} -.36 ${0.09} .022 .12 i90 y${a}`)],
  rueda: (c, p) => [`P t ${c} 0 -.17 0 .04 .04 .34`, `R t ${c} 0 -.1 0 .04 .04 .2`, `R a ${p} 0 -.27 0 .1 .045 y90 `, `R b #ccc 0 -.27 0 .05`],
  tentaculo: (c, p) => [`P b ${c} 0 -.08 0 .1 .14 .1`, `P b ${c} 0 -.24 0 .085 .14 .085`, `R b ${c} 0 -.08 0 .075 .14 .075`, `R b ${c} 0 -.24 .02 .065 .12 .065`, `R b ${c} 0 -.35 .09 .055 .05 .13`, `P b ${p} 0 -.2 .08 .03 -`, `R b ${p} 0 -.1 .07 .028 -`],
  zarpa: (c, p) => [`P c ${c} 0 -.14 0 .11 .16`, `R c ${c} 0 -.12 0 .09 .14`, `R b ${c} 0 -.33 .05 .13 .08 .18`, ...[-1, 0, 1].map((i) => `R k ${p} ${i * 0.07} -.35 .22 .024 .08 i90`)],
  hueso: (c, p) => [`P t ${c} 0 -.17 0 .03 .03 .3`, `P b ${c} 0 -.33 0 .055`, `R t ${c} 0 -.16 0 .028 .028 .28`, `R x ${p} 0 -.35 .06 .12 .06 .24`],
  raiz: (c, p) => [`P c ${c} 0 -.14 0 .07 .18`, `R c ${c} 0 -.12 0 .058 .16`, ...[0, 90, 180, 270].map((a) => `R k ${p} ${Math.sin(a * GR) * 0.1} -.35 ${Math.cos(a * GR) * 0.1 + 0.03} .045 .18 i90 y${a}`)],
  bola: (c, p) => [`P b ${c} 0 -.07 0 .1`, `P b ${c} 0 -.23 0 .095`, `R b ${c} 0 -.05 0 .09`, `R b ${c} 0 -.19 0 .085`, `R b ${p} 0 -.34 .05 .12 .08 .16`],
  pata: (c, p) => [`P t ${c} 0 -.17 0 .06 .045 .34`, `R t ${c} 0 -.17 0 .045 .03 .34`, `R b ${p} 0 -.35 0 .045`],
  nada: () => [],
};

const ZONAS: Record<string, string> = { C: 'cabeza', T: 'torso', K: 'cadera', H: 'hombro', D: 'codo', P: 'pierna', R: 'rodilla' };

export function vestirDe(miembros: string, cuerpo: string[], { a, p, raiz }: Taller): Animar {
  for (const g of Object.values(p)) for (const x of g.children.filter((h) => h instanceof THREE.Mesh)) g.remove(x);
  const m = new Montador(a.tinte!);
  const [b, bc, bp, q, qc, qp] = miembros.split(' ');
  for (const linea of [...MIEMBROS[b](bc, bp), ...PATAS[q](qc, qp), ...cuerpo]) {
    let t = linea.trim().split(/\s+/);
    const dos = t[0] === '2';
    if (dos) t = t.slice(1);
    const [z, lado] = [t[0][0], t[0][1]];
    const que = ZONAS[z];
    const suya = (l: 'D' | 'I') => p[(que + l) as keyof typeof p];
    if ('HDPR'.includes(z)) {
      if (lado !== '+') m.pieza(suya('D'), t.slice(1), -1);
      if (lado !== '-') m.pieza(suya('I'), t.slice(1), 1);
    } else {
      m.pieza(p[que as 'torso'], t.slice(1), 1);
      if (dos) m.pieza(p[que as 'torso'], t.slice(1), -1);
    }
  }
  // Los brazos salen de los costados: más anchos, más separados
  let ancho = 0;
  for (const l of cuerpo) { const t = l.split(' '); if (t[0] === 'T' && Math.abs(num(t[3])) < 0.05 && num(t[4]) > 0 && num(t[4]) < 0.6) ancho = Math.max(ancho, t[1] === 'x' ? num(t[6]) / 2 : 'bthcd'.includes(t[1]) ? num(t[6]) : 0); }
  if (ancho > 0.3) { p.hombroD.position.x = -ancho - 0.05; p.hombroI.position.x = ancho + 0.05; }
  void raiz;
  return (l: Luchador, t: number, dt: number, celebra: boolean) => {
    const pega = l.estado === 'punetazo' || l.estado === 'patada' || l.truco?.gesto || celebra;
    m.animar(t, dt, pega ? 2.6 : 1, l.estado === 'ko' || l.estado === 'aturdido');
  };
}

/** Un objeto suelto con los colores del personaje. */
export function objeto(piezas: string[], colores: number[]) {
  const m = new Montador(colores);
  const g = new THREE.Group();
  m.lista(g, piezas);
  return { g, m };
}
