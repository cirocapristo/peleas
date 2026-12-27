/** Tresmuertes: su sombrero, su pistolón, su ataúd y los tres muertos que lleva dentro. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cil = (a: number, b: number, h: number, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const cono = (r: number, h: number, n = 10) => new THREE.ConeGeometry(r, h, n);
const cap = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 5, 12);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

/** Sombrero de ala enorme, con un mordisco y una bala en la cinta. */
export function sombrero(padre: THREE.Object3D, color: number, cinta: number, bala: number) {
  const g = grupo(padre);
  const ala = new THREE.CylinderGeometry(0.47, 0.45, 0.03, 40, 3);
  const q = ala.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, z] = [q.getX(i), q.getZ(i)];
    const r = Math.hypot(x, z);
    q.setY(i, q.getY(i) + (x * x) * 0.75 - z * z * 0.25);
    if (r > 0.3 && x > 0.18 && z > 0.12) { q.setX(i, x * 0.8); q.setZ(i, z * 0.8); }
  }
  ala.computeVertexNormals();
  pon(g, ala, color);
  pon(g, new THREE.LatheGeometry([[0.215, 0], [0.205, 0.12], [0.18, 0.26], [0.11, 0.3], [0.001, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)), 24).scale(1, 1, 0.9), color);
  pon(g, cil(0.222, 0.225, 0.055, 26).scale(1, 1, 0.9), cinta, 0, 0.04);
  for (const x of [-0.06, 0, 0.06]) pon(g, cap(0.014, 0.05), bala, x, 0.045, 0.205);
  return g;
}

/** Pistolón con el puño en el origen y el cañón hacia −y, siguiendo el brazo. */
export function pistolon(padre: THREE.Object3D, metal: number, oro: number, madera: number) {
  const g = grupo(padre);
  pon(g, cap(0.04, 0.14), madera, 0, 0, -0.1).rotation.x = 1.1;
  pon(g, cil(0.085, 0.085, 0.16, 6), metal, 0, -0.1);
  for (let i = 0; i < 6; i++) { const an = (i / 6) * Math.PI * 2; brillo(g, cil(0.016, 0.016, 0.165, 8), 0x1a1420, Math.sin(an) * 0.055, -0.1, Math.cos(an) * 0.055); }
  pon(g, cil(0.05, 0.045, 0.4), metal, 0, -0.36, 0.03);
  pon(g, cil(0.065, 0.065, 0.05), oro, 0, -0.55, 0.03);
  brillo(g, cil(0.035, 0.035, 0.055), 0x1a1420, 0, -0.552, 0.03);
  pon(g, cono(0.03, 0.07), oro, 0, -0.03, 0.08).rotation.x = 0.6;
  return g;
}

/** Hueso tumbado en x; mide 2·l. */
export function hueso(padre: THREE.Object3D, color: number, l = 0.24, r = 0.045) {
  const g = grupo(padre);
  pon(g, cap(r, l * 1.6).rotateZ(Math.PI / 2), color);
  for (const s of [-1, 1]) for (const k of [-1, 1]) pon(g, esfera(r * 1.45), color, l * s, r * 0.95 * k);
  return g;
}

/** Calavera de radio r con ojos encendidos. */
export function calavera(padre: THREE.Object3D, color: number, ojo: number, r = 0.2) {
  const g = grupo(padre);
  pon(g, esfera(r, 1, 1.02, 1), color, 0, r * 0.2);
  pon(g, caja(r * 1.15, r * 0.5, r * 0.8), color, 0, -r * 0.62, r * 0.38);
  const quijada = grupo(g, 0, -r * 0.8, r * 0.1);
  pon(quijada, caja(r * 1.05, r * 0.28, r * 0.85), color, 0, -r * 0.2, r * 0.25);
  for (let i = -2; i <= 2; i++) brillo(g, caja(r * 0.05, r * 0.42, 0.01), 0x2a2030, i * r * 0.2, -r * 0.72, r * 0.8);
  for (const s of [-1, 1]) {
    brillo(g, esfera(r * 0.3, 1, 1.15, 0.5), 0x1c1424, r * 0.4 * s, r * 0.14, r * 0.84);
    brillo(g, esfera(r * 0.12), ojo, r * 0.4 * s, r * 0.12, r * 0.99);
  }
  brillo(g, cono(r * 0.12, r * 0.24, 3), 0x1c1424, 0, -r * 0.2, r * 0.98);
  return { g, quijada };
}

/** Ataúd de pie: base en y = 0, mide 2,1. La tapa se abre. */
export function ataud(padre: THREE.Object3D, madera: number, oro: number, forro: number) {
  const g = grupo(padre);
  const forma = (e: number) => new THREE.Shape([[-0.3, 0], [-0.52, 1.45], [-0.3, 2.1], [0.3, 2.1], [0.52, 1.45], [0.3, 0]].map(([x, y]) => new THREE.Vector2(x * e, (y - 1.05) * e + 1.05)));
  pon(g, new THREE.ExtrudeGeometry(forma(1), { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.3), madera);
  brillo(g, new THREE.ShapeGeometry(forma(0.88)), forro, 0, 0, 0.045);
  const tapa = grupo(g, -0.42, 0, 0.06);
  pon(tapa, new THREE.ExtrudeGeometry(forma(1.02), { depth: 0.07, bevelEnabled: false }).translate(0.42, 0, 0), madera);
  pon(tapa, caja(0.09, 0.95, 0.03), oro, 0.42, 1.3, 0.09);
  pon(tapa, caja(0.5, 0.09, 0.03), oro, 0.42, 1.5, 0.09);
  for (const [x, y] of [[0.17, 0.15], [0.67, 0.15], [0, 1.4], [0.84, 1.4], [0.18, 1.98], [0.66, 1.98]]) pon(tapa, esfera(0.032), oro, x, y, 0.09);
  return { g, abre(k: number) { tapa.rotation.y = -k * 2.1; } };
}

/** Lápida con el pie en y = 0; `rayas`, las muertes tachadas. */
export function lapida(padre: THREE.Object3D, piedra: number, letra: number, rayas = 0) {
  const g = grupo(padre);
  const f = new THREE.Shape();
  f.moveTo(-0.38, 0); f.lineTo(-0.38, 0.72); f.absarc(0, 0.72, 0.38, Math.PI, 0, true); f.lineTo(0.38, 0);
  pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0, -0.08), piedra);
  pon(g, caja(0.98, 0.12, 0.42), piedra, 0, 0.05);
  brillo(g, caja(0.05, 0.3, 0.01), letra, 0, 0.82, 0.108);
  brillo(g, caja(0.2, 0.05, 0.01), letra, 0, 0.88, 0.108);
  for (let i = 0; i < 3; i++) brillo(g, caja(0.4 - i * 0.08, 0.035, 0.01), letra, 0, 0.55 - i * 0.1, 0.108);
  for (let i = 0; i < rayas; i++) brillo(g, caja(0.72, 0.06, 0.01), 0xff3a3a, 0, 0.62, 0.115 + i * 0.002).rotation.z = i ? -0.7 : 0.7;
  return g;
}

export interface Muerto { hueso: number; zombi: number; ropa: number; fantasma: number; ojo: number; sombrero: number; cinta: number }
/** Cuerpo suelto de cada muerte: 0, zombi; 1, esqueleto; 2, fantasma. Pies en y = 0; mide 1,9. */
export function muerto(padre: THREE.Object3D, que: number, p: Muerto) {
  const g = grupo(padre);
  const c = grupo(g, 0, 0.85, 0);
  const brazos = [-1, 1].map((s) => grupo(c, 0.24 * s, 0.5, 0));
  if (que === 0) {
    pon(c, cap(0.19, 0.3), p.ropa, 0, 0.27);
    pon(c, esfera(0.22, 0.95, 1.05, 0.95), p.zombi, 0.03, 0.8);
    for (const s of [-1, 1]) { brillo(c, esfera(0.055), 0xfff6c8, 0.08 * s + 0.03, 0.83, 0.18); brillo(c, esfera(0.022), 0x1c1424, 0.08 * s + 0.03, 0.82, 0.23); pon(g, cap(0.075, 0.55), p.ropa, 0.11 * s, 0.42); }
    brillo(c, caja(0.17, 0.07, 0.02), 0x4a1424, 0.03, 0.68, 0.2);
    brazos.forEach((b) => { pon(b, cap(0.06, 0.42).translate(0, -0.25, 0), p.zombi); b.rotation.x = -1.5; });
  } else if (que === 1) {
    pon(c, cap(0.035, 0.5), p.hueso, 0, 0.25);
    for (let i = 0; i < 4; i++) pon(c, new THREE.TorusGeometry(0.19 - i * 0.022, 0.027, 8, 22).rotateX(Math.PI / 2).scale(1, 1, 0.75), p.hueso, 0, 0.5 - i * 0.095);
    calavera(c, p.hueso, p.ojo, 0.2).g.position.y = 0.82;
    for (const s of [-1, 1]) pon(g, cap(0.035, 0.7), p.hueso, 0.1 * s, 0.42);
    brazos.forEach((b) => { pon(b, cap(0.032, 0.46).translate(0, -0.27, 0), p.hueso); pon(b, esfera(0.06), p.hueso, 0, -0.55); });
  } else {
    brillo(c, new THREE.LatheGeometry([[0.001, 1.02], [0.17, 0.96], [0.23, 0.78], [0.21, 0.6], [0.32, 0.3], [0.28, -0.2], [0.12, -0.6], [0.001, -0.8]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 24), p.fantasma, 0, 0, 0, 0.62);
    for (const s of [-1, 1]) brillo(c, esfera(0.06, 0.9, 1.4, 0.5), 0x14182e, 0.09 * s, 0.8, 0.21);
    brillo(c, esfera(0.06, 1, 1.5, 0.5), 0x14182e, 0, 0.63, 0.21);
    brazos.forEach((b) => { brillo(b, cap(0.06, 0.4).translate(0, -0.25, 0), p.fantasma, 0, 0, 0, 0.7); b.rotation.x = -1.4; });
  }
  const s = sombrero(c, p.sombrero, p.cinta, 0xe8c25a);
  s.position.set(0, 0.94, -0.01);
  s.scale.setScalar(0.85);
  return { g, brazos, cuerpo: c };
}

/** Brazo de zombi que se arrastra con los dedos hacia +x. */
export function brazoSuelto(padre: THREE.Object3D, piel: number, manga: number, h: number) {
  const g = grupo(padre);
  pon(g, cap(0.075, 0.4).rotateZ(Math.PI / 2), piel, -0.12, 0.14);
  pon(g, cil(0.12, 0.13, 0.2).rotateZ(Math.PI / 2), manga, -0.38, 0.14);
  pon(g, cap(0.03, 0.1).rotateZ(Math.PI / 2), h, -0.56, 0.14);
  pon(g, esfera(0.12, 1.1, 0.7, 1.1), piel, 0.2, 0.15);
  const dedos = [-1.5, -0.5, 0.5, 1.5].map((k) => { const d = grupo(g, 0.27, 0.16, k * 0.065); pon(d, cap(0.03, 0.12).rotateZ(1.1), piel, 0.06, -0.03); return d; });
  return { g, dedos };
}
