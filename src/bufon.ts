/** Bufón: caja sorpresa, bomba con cara, silla, cabezota, ruleta, cañón, boca y público. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { brillo } from './kraken';

const cono = (r: number, h: number, n = 14) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 22) => new THREE.CylinderGeometry(a, b, h, n);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const aro = (r: number, g: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, g, 8, 30, arco);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
const giro = (o: THREE.Object3D, x: number, y: number, z: number) => { o.rotation.set(x, y, z); return o; };
export interface Payasada { a: number; b: number; cara: number; luz: number; oro: number; rojo: number; diente: number }

/** Sonrisa de media luna llena de dientes, plana, de radio r. */
export function sonrisa(padre: THREE.Object3D, p: Payasada, r = 1, n = 9) {
  const g = grupo(padre);
  const f = new THREE.Shape();
  f.absarc(0, 0, r, Math.PI * 1.04, Math.PI * 1.96, false);
  f.absarc(0, r * 0.52, r * 1.13, Math.PI * 1.82, Math.PI * 1.18, true);
  brillo(g, new THREE.ShapeGeometry(f, 30), 0x1a0612);
  for (let i = 0; i < n; i++) {
    const an = Math.PI * (1.12 + (0.76 * i) / (n - 1));
    for (const s of [0, 1]) giro(brillo(g, cono(r * 0.085, r * 0.2, 4), p.diente, Math.cos(an) * r * (s ? 0.92 : 0.96), Math.sin(an) * r * (s ? 0.9 : 0.66) + (s ? 0 : r * 0.06), 0.01), 0, 0, s ? 0 : Math.PI);
  }
  return g;
}

/** Gorro de tres puntas con cascabeles, para una cabeza de radio 1. */
export function gorro(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, new THREE.SphereGeometry(1.06, 26, 14, 0, Math.PI * 2, 0, 1.25), p.a, 0, 0, 0);
  pon(g, aro(1.02, 0.12).rotateX(Math.PI / 2), p.oro, 0, 0.32);
  const puntas = [-1, 0, 1].map((s) => {
    let q: THREE.Object3D = giro(grupo(g, s * 0.62, s ? 0.75 : 0.95, s ? 0 : -0.1), s ? 0 : -0.35, 0, -s * 0.75);
    const ns: THREE.Object3D[] = [];
    for (let i = 0; i < 4; i++) { const n = grupo(q, 0, i ? 0.42 : 0); pon(n, cil(0.36 - i * 0.09, 0.45 - i * 0.09, 0.5), i % 2 ? p.oro : s ? p.b : p.a, 0, 0.2); ns.push(n); q = n; }
    pon(grupo(q, 0, 0.55), esfera(0.17), p.luz);
    return { ns, s };
  });
  return { g, mueve(t: number, k = 1) { puntas.forEach(({ ns, s }, i) => ns.forEach((n, j) => { if (j) { n.rotation.z = -s * 0.42 + Math.sin(t * 4 - j * 0.8 + i * 2) * 0.12 * k; n.rotation.x = s ? 0 : -0.35 + Math.sin(t * 3 - j) * 0.12 * k; } })); } };
}

/** Caja sorpresa de 1 de lado, con el suelo en y = 0. `abre` de 0 a 1. */
export function cajaSorpresa(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, caja(0.92, 0.86, 0.92), p.a, 0, 0.45);
  for (const [x, z, r] of [[0, 0.47, 0], [0.47, 0, Math.PI / 2], [-0.47, 0, -Math.PI / 2], [0, -0.47, Math.PI]]) { const c = giro(grupo(g, x, 0.45, z), 0, r, 0); brillo(c, new THREE.CircleGeometry(0.27, 4), p.oro); brillo(c, new THREE.CircleGeometry(0.17, 4), p.rojo, 0, 0, 0.01); }
  for (const y of [0.05, 0.86]) pon(g, caja(1, 0.09, 1), p.oro, 0, y);
  const tapa = grupo(g, 0, 0.9, -0.48);
  pon(tapa, caja(1.02, 0.1, 1.02), p.b, 0, 0.05, 0.48);
  const palo = grupo(g, 0.5, 0.45);
  pon(palo, cil(0.035, 0.035, 0.2).rotateZ(Math.PI / 2), 0xb8bccb, 0.08);
  pon(palo, caja(0.05, 0.28, 0.05), 0xb8bccb, 0.17, 0.12);
  pon(palo, esfera(0.07), p.rojo, 0.2, 0.27);
  return { g, abre(k: number, t = 0) { tapa.rotation.x = -k * 2; palo.rotation.x = t * 7; } };
}

/** Bomba negra con cara, de 0,42 de radio. `k` de 0 a 1: lo cerca que está de estallar. */
export function bomba(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  const cuerpo = pon(g, esfera(0.42), 0x262032);
  pon(g, cil(0.13, 0.15, 0.14), p.oro, 0, 0.42);
  for (let i = 0; i < 4; i++) pon(g, esfera(0.045), 0xe8d8b0, 0.03 * i * i * 0.5, 0.52 + i * 0.055);
  const chispa = grupo(g, 0.14, 0.76);
  for (const [r, c] of [[0.13, 0xff7a1f], [0.075, 0xfff0a0]] as const) brillo(chispa, new THREE.OctahedronGeometry(r), c);
  const ojos = [-1, 1].map((s) => { const o = grupo(g, 0.14 * s, 0.08, 0.37); brillo(o, esfera(0.1, 0.9, 1.25, 0.4), 0xffffff); brillo(o, esfera(0.04), 0x120a14, 0, 0, 0.04); return o; });
  const s = sonrisa(g, p, 0.2, 5);
  s.position.set(0, -0.02, 0.43);
  return { g, late(t: number, k: number) { const f = Math.sin(t * (6 + k * 26)); g.scale.setScalar(1 + k * 0.25 + f * 0.05 * (1 + k)); chispa.rotation.z = t * 15; chispa.scale.setScalar(1 + f * 0.3); ojos.forEach((o) => o.scale.setScalar(1 + k * 0.5)); void cuerpo; } };
}

/** Silla de feria con respaldo, el asiento a 0,55. */
export function silla(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  for (const x of [-1, 1]) for (const z of [-1, 1]) giro(pon(g, cil(0.045, 0.035, 0.52), p.oro, 0.31 * x, 0.26, 0.24 * z), z * 0.08, 0, -x * 0.08);
  pon(g, caja(0.78, 0.09, 0.64), p.a, 0, 0.53);
  pon(g, caja(0.66, 0.08, 0.54), p.rojo, 0, 0.6);
  for (const x of [-1, 1]) { pon(g, cil(0.045, 0.045, 0.95), p.oro, 0.34 * x, 1.02, -0.27); pon(g, esfera(0.08), p.luz, 0.34 * x, 1.53, -0.27); }
  pon(g, caja(0.66, 0.5, 0.07), p.a, 0, 1.12, -0.27);
  const s = sonrisa(g, p, 0.24, 7);
  s.position.set(0, 1.2, -0.21);
  for (const x of [-1, 1]) brillo(g, esfera(0.045, 0.8, 1.4, 0.4), p.luz, 0.12 * x, 1.24, -0.22);
  return g;
}

/** Guante de boxeo enorme que mira a +x. */
export function guante(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, esfera(0.34, 1.1, 1, 0.95), p.rojo, 0.16);
  pon(g, esfera(0.16, 1.25, 0.8, 1), p.rojo, 0.14, 0.24, 0.18);
  pon(g, cil(0.24, 0.27, 0.2).rotateZ(Math.PI / 2), p.diente, -0.2);
  brillo(g, esfera(0.08, 1.4, 0.7, 0.4), 0xffffff, 0.24, 0.17, 0.27);
  return g;
}

/** Mazo de feria con el mango hacia +y, mide 2,3. */
export function mazo(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, cil(0.06, 0.07, 1.8), p.oro, 0, 0.85);
  const c = grupo(g, 0, 1.85);
  pon(c, cil(0.46, 0.46, 1.15).rotateZ(Math.PI / 2), p.a);
  for (const s of [-1, 1]) { pon(c, cil(0.52, 0.52, 0.16).rotateZ(Math.PI / 2), p.oro, 0.5 * s); pon(c, cil(0.4, 0.4, 0.08).rotateZ(Math.PI / 2), p.rojo, 0.6 * s); }
  const f = sonrisa(c, p, 0.3, 7);
  f.position.set(0, 0.06, 0.48);
  for (const s of [-1, 1]) brillo(c, esfera(0.06, 0.8, 1.3, 0.4), p.luz, 0.14 * s, 0.17, 0.44);
  return g;
}

export function tarta(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, cil(0.36, 0.26, 0.14), 0xd99a4e);
  for (let i = 0; i < 7; i++) pon(g, esfera(0.12), 0xfff6ea, Math.cos(i * 0.9) * 0.23, 0.11, Math.sin(i * 0.9) * 0.23);
  pon(g, esfera(0.2, 1, 0.8, 1), 0xfff6ea, 0, 0.17);
  pon(g, esfera(0.09), p.rojo, 0, 0.36);
  return g;
}

export function globo(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, esfera(0.55, 1, 1.15, 1), p.rojo, 0, 1.25);
  pon(g, cono(0.09, 0.13), p.rojo, 0, 0.6);
  brillo(g, cil(0.012, 0.012, 0.62, 5), 0xffffff, 0, 0.28);
  brillo(g, esfera(0.12, 0.8, 1.4, 0.4), 0xffffff, -0.2, 1.5, 0.45, 0.8);
  const s = sonrisa(g, p, 0.3, 7);
  s.position.set(0, 1.25, 0.56);
  for (const x of [-1, 1]) brillo(g, esfera(0.05, 0.8, 1.6, 0.4), 0x1a0612, 0.14 * x, 1.36, 0.53);
  return g;
}

/** Cabeza gigante de muñeca, de radio 1. Con `mira` abre los ojos, y son focos. */
export function cabezota(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, esfera(1, 0.95, 1.05, 0.92), p.cara);
  const pelo = gorro(g, p);
  pelo.g.position.y = 0.16;
  for (const s of [-1, 1]) brillo(g, esfera(0.17, 1, 0.8, 0.3), p.rojo, 0.56 * s, -0.17, 0.72, 0.75);
  const s0 = sonrisa(g, p, 0.52, 11);
  s0.position.set(0, -0.12, 0.93);
  pon(g, esfera(0.13), p.rojo, 0, -0.06, 0.94);
  const ojos = [-1, 1].map((s) => { const o = grupo(g, 0.36 * s, 0.2, 0.82); o.rotation.y = 0.3 * s; brillo(o, esfera(0.21, 1, 1.15, 0.35), 0x1a0612); brillo(o, esfera(0.15, 1, 1.15, 0.4), p.luz, 0, 0, 0.03); brillo(o, esfera(0.05), 0x1a0612, 0, 0, 0.08); return o; });
  const focos = [-1, 1].map((s) => { const m = brillo(g, cil(0.16, 1.25, 4.5).translate(0, -2.25, 0), p.luz, 0.36 * s, 0.2, 0.95, 0.16); m.rotation.set(-1, 0, 0.18 * s); return m; });
  return { g, pon(t: number, gira: number, mira: boolean) { g.rotation.set(0, gira, Math.sin(t * 2) * 0.05); pelo.mueve(t); ojos.forEach((o) => { o.scale.y = mira ? 1.15 : 0.12; }); focos.forEach((m) => { m.visible = mira; }); } };
}

/** Rueda de los cuchillos, de radio 1,7 y con el centro en el origen. */
export function ruleta(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  for (let i = 0; i < 10; i++) { const m = pon(g, new THREE.CylinderGeometry(1.65, 1.65, 0.16, 6, 1, false, (i * Math.PI) / 5, Math.PI / 5).rotateX(Math.PI / 2), i % 2 ? p.diente : i % 4 ? p.a : p.rojo); m.castShadow = false; }
  pon(g, aro(1.68, 0.12), p.oro);
  for (let i = 0; i < 12; i++) brillo(g, esfera(0.075), p.luz, Math.cos(i * 0.5236) * 1.68, Math.sin(i * 0.5236) * 1.68, 0.13);
  return g;
}

export function cuchillo(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, cono(0.09, 0.55, 4).rotateX(Math.PI), 0xdfe6f2, 0, 0.27);
  pon(g, caja(0.24, 0.05, 0.08), p.oro, 0, 0.56);
  pon(g, cil(0.045, 0.04, 0.24), p.rojo, 0, 0.7);
  return g;
}

/** Cañón de circo; el tubo sale hacia +x y gira con `tubo.rotation.z`. */
export function canon(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  const tubo = grupo(g, 0, 0.75);
  pon(tubo, cil(0.5, 0.62, 1.9).rotateZ(-Math.PI / 2), p.a, 0.5);
  for (const x of [-0.35, 0.4, 1.45]) pon(tubo, aro(x > 1 ? 0.52 : 0.6, 0.09).rotateY(Math.PI / 2), p.oro, x);
  pon(tubo, esfera(0.6), p.b, -0.45);
  for (const z of [-0.62, 0.62]) { pon(g, aro(0.52, 0.1), p.rojo, 0, 0.6, z); for (let i = 0; i < 4; i++) pon(g, caja(1, 0.08, 0.06), p.diente, 0, 0.6, z).rotation.z = i * 0.785; }
  return { g, tubo };
}

/** Media cara del Bufón gigante que sale del suelo con la boca abierta hacia arriba. `abre` de 0 a 1. */
export function fauceBufon(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  pon(g, esfera(1.9, 1.15, 0.75, 0.8), p.cara, 0, -0.35, -1.2);
  brillo(g, new THREE.CircleGeometry(1.55, 34).rotateX(-Math.PI / 2 + 0.55).scale(1.1, 1, 1), 0x1a0612, 0, 0.55, 0.1);
  const abajo = grupo(g, 0, 0.1, 0.55);
  pon(abajo, aro(1.75, 0.26, Math.PI).rotateX(Math.PI / 2 + 0.2), p.rojo, 0, 0, -0.55);
  for (let i = 0; i < 9; i++) { const an = (Math.PI * (i + 0.5)) / 9; pon(abajo, cono(0.2, 0.65, 6), p.diente, Math.cos(an) * 1.6, 0.3, Math.sin(an) * 1.6 - 0.65); }
  const arriba = grupo(g, 0, 0.6, -1.1);
  pon(arriba, esfera(1.9, 1.12, 1, 0.75), p.cara, 0, 1.25, -0.35);
  pon(arriba, aro(1.72, 0.24, Math.PI).rotateX(Math.PI / 2 - 0.1), p.rojo, 0, 0.2, 0.2);
  for (let i = 0; i < 9; i++) { const an = (Math.PI * (i + 0.5)) / 9; pon(arriba, cono(0.2, 0.7, 6).rotateX(Math.PI), p.diente, Math.cos(an) * 1.6, -0.15, Math.sin(an) * 1.6 + 0.1); }
  for (const s of [-1, 1]) { const o = giro(grupo(arriba, 0.75 * s, 1.55, 0.98), 0, 0, 0.3 * s); brillo(o, esfera(0.42, 1.1, 0.9, 0.3), 0x1a0612); brillo(o, esfera(0.3, 1.1, 0.8, 0.35), p.luz, 0, 0, 0.04); brillo(o, esfera(0.09, 0.6, 2.2, 0.5), 0x1a0612, 0, 0, 0.12); }
  pon(arriba, esfera(0.34), p.rojo, 0, 1.05, 1.15);
  const h = gorro(arriba, p);
  h.g.position.set(0, 1.9, -0.4);
  h.g.scale.setScalar(1.8);
  return { g, abre(k: number, t: number) { arriba.rotation.x = -k * 0.55; arriba.position.y = 0.45 + k * 1; h.mueve(t); } };
}

/** El circo de pesadilla: pista, telón de fondo y sonrisas en la oscuridad. */
export function circo(padre: THREE.Object3D, p: Payasada) {
  const g = grupo(padre);
  brillo(g, new THREE.PlaneGeometry(90, 44), 0x0d0714, 0, 8, -9);
  for (let i = 0; i < 18; i++) brillo(g, new THREE.CircleGeometry(24, 3, (i * Math.PI) / 9, Math.PI / 18), i % 2 ? 0x1c0c2a : 0x260c22, 0, 3, -8.9);
  brillo(g, new THREE.PlaneGeometry(90, 26).rotateX(-Math.PI / 2), 0x150b1e, 0, -0.03, 0);
  pon(g, cil(7.6, 7.8, 0.12, 50), 0xc9975a, 0, -0.07, 0).castShadow = false;
  for (let i = 0; i < 26; i++) { const an = Math.PI + (i / 25) * Math.PI; const m = pon(g, caja(1, 0.42, 0.34), i % 2 ? p.rojo : p.diente, Math.cos(an) * 7.7, 0.2, Math.sin(an) * 5.4); m.rotation.y = -an - Math.PI / 2; }
  const caras = Array.from({ length: 64 }, (_, i) => { const f = Math.floor(i / 16); const c = grupo(g, ((i % 16) - 7.5) * 1.35 + (f % 2) * 0.6, 1.7 + f * 1.15, -6 - f * 0.7); const s = sonrisa(c, p, 0.34, 5); for (const x of [-1, 1]) brillo(c, esfera(0.055, 1, 1.5, 0.4), i % 5 ? p.luz : p.rojo, 0.16 * x, 0.14); void s; return c; });
  return { g, mueve(t: number, risa = 1) { caras.forEach((c, i) => { c.position.y = 1.7 + Math.floor(i / 16) * 1.15 + Math.abs(Math.sin(t * (3 + risa * 5) + i * 1.7)) * 0.14 * (1 + risa); c.rotation.z = Math.sin(t * 2 + i) * 0.18; c.scale.y = 1; }); } };
}
