/** Sin Sol: capa viva, alas, corona de espinas, ataúd, castillo, antorcha y luna. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { brillo } from './kraken';

const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export interface Vampiro { capa: number; forro: number; oro: number; luna: number; piel: number; ojo: number }

/** Capa abierta por delante que cuelga del origen: negra por fuera y roja por dentro. */
export function capa(padre: THREE.Object3D, p: Vampiro, largo = 1.15) {
  const g = grupo(padre);
  const perfil = Array.from({ length: 10 }, (_, i) => { const k = i / 9; return new THREE.Vector2(0.2 + k * 0.24 + k * k * 0.12, -k * largo); });
  const geo = new THREE.LatheGeometry(perfil, 30, 0.75, Math.PI * 2 - 1.5);
  const base = geo.attributes.position.array.slice() as Float32Array;
  const fuera = pon(g, geo, p.capa);
  fuera.material = (fuera.material as THREE.Material).clone();
  (fuera.material as THREE.Material).side = THREE.DoubleSide;
  const dentro = brillo(g, geo, p.forro);
  dentro.scale.setScalar(0.97);
  return { g, mueve(t: number, corre: number, abre: number) {
    const q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const [x, y, z] = [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]];
      const k = Math.min(1, -y / largo);
      const an = Math.atan2(x, z);
      const onda = Math.sin(an * 5 + t * 3.2 + k * 3) * 0.05 * k + Math.sin(an * 9 - t * 2) * 0.025 * k;
      const r = 1 + onda * 2.2 + abre * k * 0.9;
      // El borde de abajo va en picos
      const pico = k > 0.95 ? Math.abs(Math.sin(an * 5)) * 0.13 : 0;
      q.setXYZ(i, x * r, y + pico + abre * k * k * 0.35 + corre * k * k * 0.3, z * r - corre * k * k * 0.75);
    }
    q.needsUpdate = true;
  } };
}

/** Ala de murciélago hacia +x. */
export function alaMurcielago(padre: THREE.Object3D, p: Vampiro, largo = 1.5) {
  const g = grupo(padre);
  const f = new THREE.Shape();
  f.moveTo(0, 0); f.lineTo(0.45, 0.42); f.lineTo(1.25, 0.3); f.quadraticCurveTo(1.1, -0.1, 1.2, -0.55); f.quadraticCurveTo(0.95, -0.28, 0.78, -0.72); f.quadraticCurveTo(0.6, -0.35, 0.36, -0.75); f.quadraticCurveTo(0.25, -0.35, 0, -0.4);
  const m = pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }), p.capa);
  brillo(m, new THREE.ShapeGeometry(f), p.forro, 0.03, -0.03, 0.04).scale.setScalar(0.88);
  for (const [x, y] of [[1.25, 0.3], [1.2, -0.55], [0.78, -0.72]]) { const d = Math.hypot(x - 0.45, y - 0.42); const h = pon(g, cil(0.018, 0.028, d, 6), p.capa, (x + 0.45) / 2, (y + 0.42) / 2, 0.04); h.rotation.z = Math.atan2(y - 0.42, x - 0.45) - Math.PI / 2; }
  pon(g, cono(0.05, 0.2), p.oro, 0.45, 0.52, 0.02);
  g.scale.setScalar(largo);
  return g;
}

/** Corona de espinas de oro. */
export function espinas(padre: THREE.Object3D, p: Vampiro, r = 0.2) {
  const g = grupo(padre);
  for (const s of [0, 1]) pon(g, new THREE.TorusGeometry(r, r * 0.09, 8, 30).rotateX(Math.PI / 2 + (s ? 0.12 : -0.12)), p.oro);
  for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2; const m = pon(g, cono(r * 0.13, i % 2 ? r * 0.6 : r * 1.05, 6), p.oro, Math.sin(an) * r * 1.04, r * (i % 2 ? 0.25 : 0.45), Math.cos(an) * r * 1.04); m.rotation.set(Math.cos(an) * 0.3, 0, -Math.sin(an) * 0.3); }
  brillo(g, new THREE.OctahedronGeometry(r * 0.22), p.luna, 0, r * 0.12, r * 1.08);
  return g;
}

/** Ataúd de pie, con la base en y = 0. `abre(k)` gira la tapa. */
export function ataudGigante(padre: THREE.Object3D, p: Vampiro) {
  const g = grupo(padre);
  const forma = (e: number) => { const f = new THREE.Shape(); const q = [[-0.62, 0], [0.62, 0], [1.05, 2.3], [0.62, 3.4], [-0.62, 3.4], [-1.05, 2.3]].map(([x, y]) => [x * e, 1.7 + (y - 1.7) * e]); q.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y))); f.closePath(); return f; };
  pon(g, new THREE.ExtrudeGeometry(forma(1), { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.75), 0x2a1c2c);
  brillo(g, new THREE.ShapeGeometry(forma(0.9)), p.forro, 0, 0, -0.57);
  const eje = grupo(g, -1.05, 0, 0.62);
  const tapa = grupo(eje, 1.05);
  pon(tapa, new THREE.ExtrudeGeometry(forma(1.04), { depth: 0.16, bevelEnabled: false }), 0x35212f);
  pon(tapa, new THREE.ExtrudeGeometry(forma(0.82), { depth: 0.06, bevelEnabled: false }).translate(0, 0, 0.16), 0x4a2838);
  pon(tapa, caja(0.14, 1.5, 0.08), p.oro, 0, 1.95, 0.26);
  pon(tapa, caja(0.8, 0.14, 0.08), p.oro, 0, 2.25, 0.26);
  for (const s of [-1, 1]) brillo(tapa, esfera(0.1, 1.5, 0.7, 0.4), p.luna, 0.27 * s, 2.72, 0.26).rotation.z = 0.35 * s;
  return { g, tapa, abre(k: number) { eje.rotation.y = -k * 2.1; } };
}

/** Castillo con ventanas que son ojos. Base en y = 0, 9 de alto. */
export function castillo(padre: THREE.Object3D, p: Vampiro) {
  const g = grupo(padre);
  const ojos: THREE.Mesh[] = [];
  const muro = 0x1a1424;
  for (const [x, ancho, alto] of [[0, 3.4, 6], [-3.1, 2, 4.6], [3.1, 2, 5], [-5.3, 1.7, 3.2], [5.3, 1.7, 3.5], [-1.5, 1, 7.6], [1.6, 1, 8.2]]) {
    brillo(g, caja(ancho, alto, 0.5), muro, x, alto / 2, -Math.abs(x) * 0.02);
    if (ancho < 1.1 || Math.abs(x) > 2) brillo(g, cono(ancho * 0.72, ancho * 1.5, 4), 0x2a1230, x, alto + ancho * 0.72);
    else for (let i = -3; i <= 3; i++) brillo(g, caja(0.3, 0.4, 0.5), muro, i * 0.5, alto + 0.18);
    const filas = Math.floor(alto / 0.95);
    const columnas = Math.max(1, Math.floor(ancho / 0.85));
    for (let f = 0; f < filas; f++) for (let c = 0; c < columnas; c++) for (const s of [-1, 1]) { const m = brillo(g, esfera(0.075, 1.5, 0.75, 0.3), p.luna, x + (c - (columnas - 1) / 2) * 0.8 + s * 0.13, 0.9 + f * 0.92, 0.32); m.rotation.z = s * 0.3; ojos.push(m); }
  }
  return { g, ojos, mira(t: number, k: number) { ojos.forEach((m, i) => { const par = Math.floor(i / 2); m.visible = ((par * 7919) % 53) / 53 < k; m.scale.y = Math.sin(t * 1.3 + par * 2.1) > 0.95 ? 0.1 : 1; }); } };
}

/** Antorcha con un trocito de sol. Mide 1,5. */
export function antorcha(padre: THREE.Object3D) {
  const g = grupo(padre);
  pon(g, cil(0.05, 0.075, 1.05, 10), 0x8a5a34, 0, 0.52);
  pon(g, cil(0.19, 0.09, 0.22, 12), 0xe0b256, 0, 1.08);
  const sol = grupo(g, 0, 1.42);
  brillo(sol, esfera(0.21), 0xfff3b0);
  brillo(sol, esfera(0.42), 0xffc62e, 0, 0, 0, 0.35);
  const rayos = Array.from({ length: 8 }, (_, i) => { const an = (i / 8) * Math.PI * 2; const m = brillo(sol, cono(0.06, 0.2, 4), 0xffb01f, Math.cos(an) * 0.36, Math.sin(an) * 0.36); m.rotation.z = an - Math.PI / 2; return m; });
  return { g, arde(t: number) { sol.rotation.z = t; sol.scale.setScalar(1 + Math.sin(t * 7) * 0.08); rayos.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.35; }); } };
}

/** Luna llena de sangre, de radio 1. */
export function luna(padre: THREE.Object3D, p: Vampiro) {
  const g = grupo(padre);
  brillo(g, new THREE.CircleGeometry(1.35, 50), p.luna, 0, 0, -0.04, 0.25);
  brillo(g, new THREE.CircleGeometry(1.16, 50), p.luna, 0, 0, -0.02, 0.4);
  brillo(g, new THREE.CircleGeometry(1, 50), 0xff5a52);
  for (const [x, y, r] of [[-0.35, 0.3, 0.24], [0.4, 0.1, 0.17], [0.05, -0.45, 0.28], [-0.55, -0.25, 0.12], [0.5, 0.55, 0.1], [0.1, 0.62, 0.13]]) brillo(g, new THREE.CircleGeometry(r, 26), 0xd1303c, x, y, 0.01);
  return g;
}
