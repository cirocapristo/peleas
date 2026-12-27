/** Kraken: tentáculos, casco de buzo, ancla, el bicho de dentro, su boca y el agua. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';

const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
export interface Bicho { piel: number; clara: number; ojo: number; bronce: number; oro: number }

/** Tentáculo que nace en el origen y crece hacia +y, con las ventosas a +z. Mide n · tramo. */
export function tentaculo(padre: THREE.Object3D, p: Bicho, n = 9, r = 0.1, tramo = 0.16) {
  const g = grupo(padre);
  const tramos: THREE.Group[] = [];
  let q: THREE.Object3D = g;
  for (let i = 0; i < n; i++) {
    const s = grupo(q, 0, i ? tramo : 0, 0);
    const ancho = r * (1 - (i / n) * 0.82);
    pon(s, new THREE.CapsuleGeometry(ancho, tramo, 4, 12), p.piel, 0, tramo / 2);
    if (i < n - 1) for (const k of [-1, 1]) brillo(s, esfera(ancho * 0.34, 1, 1, 0.5), p.clara, ancho * 0.36 * k, tramo * (0.5 + k * 0.2), ancho * 0.9);
    tramos.push(s);
    q = s;
  }
  return { g, mueve(t: number, dobla = 0, onda = 0.2, lado = 0) { tramos.forEach((s, i) => { s.rotation.set(dobla * (0.4 + (i / n) * 1.2) + Math.sin(t * 2 - i * 0.7) * onda * 0.6, 0, lado + Math.sin(t * 2.7 - i * 0.8) * onda); }); } };
}

/** Ojo enorme de pupila alargada; `mira(x, y)` mueve la pupila y `abre(k)` los párpados. */
export function ojazoMar(padre: THREE.Object3D, r: number, p: Bicho) {
  const g = grupo(padre);
  brillo(g, esfera(r, 1, 1, 0.5), 0xfff4d8);
  const iris = grupo(g);
  brillo(iris, esfera(r * 0.66, 1, 1, 0.3), p.ojo, 0, 0, r * 0.36);
  brillo(iris, esfera(r * 0.4, 1.35, 0.42, 0.3), 0x0c0f1c, 0, 0, r * 0.5);
  brillo(iris, esfera(r * 0.12), 0xffffff, -r * 0.25, r * 0.27, r * 0.55);
  const parpados = [-1, 1].map((s) => { const k = grupo(g); pon(k, new THREE.SphereGeometry(r * 1.12, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(s > 0 ? 0 : Math.PI).scale(1, 1, 0.72), p.piel); return { k, s }; });
  return { g, mira(x: number, y: number) { iris.position.set(x * r * 0.32, y * r * 0.32, 0); }, abre(k: number) { parpados.forEach((q) => { q.k.rotation.x = -q.s * k * 1.25; }); } };
}

/** Casco de buzo de radio r; dentro, agua negra y el ojo. */
export function casco(padre: THREE.Object3D, p: Bicho, r = 0.3) {
  const g = grupo(padre);
  pon(g, new THREE.SphereGeometry(r, 30, 20, Math.PI / 2 + 0.72, Math.PI * 2 - 1.44).scale(1, 1.05, 1), p.bronce);
  pon(g, esfera(r * 0.9), 0x0a1020);
  pon(g, new THREE.TorusGeometry(r * 0.66, r * 0.13, 10, 34), p.oro, 0, 0, r * 0.76);
  for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2; pon(g, esfera(r * 0.07), p.bronce, Math.cos(an) * r * 0.66, Math.sin(an) * r * 0.66, r * 0.9); }
  for (const s of [-1, 1]) { const v = grupo(g); v.rotation.y = 1.45 * s; pon(v, new THREE.TorusGeometry(r * 0.32, r * 0.085, 8, 24), p.oro, 0, r * 0.06, r * 0.97); brillo(v, new THREE.CircleGeometry(r * 0.3, 24), 0x16324a, 0, r * 0.06, r * 0.99); }
  pon(g, new THREE.TorusGeometry(r * 0.24, r * 0.075, 8, 22), p.oro, 0, r * 1.05, 0).rotation.x = Math.PI / 2;
  pon(g, cil(r * 0.12, r * 0.16, r * 0.35, 12), p.oro, 0, r * 1.12);
  const ojo = ojazoMar(g, r * 0.44, p);
  ojo.g.position.z = r * 0.72;
  return { g, ojo };
}

/** Ancla con la argolla en el origen; las uñas miran a +x. Mide 1,2. */
export function ancla(padre: THREE.Object3D, p: Bicho) {
  const g = grupo(padre);
  pon(g, new THREE.TorusGeometry(0.11, 0.035, 8, 20), p.oro);
  pon(g, cil(0.055, 0.075, 1, 12).rotateZ(Math.PI / 2), p.bronce, 0.6);
  pon(g, cil(0.045, 0.045, 0.62, 10), p.oro, 0.26);
  pon(g, new THREE.TorusGeometry(0.44, 0.07, 10, 26, 2.3).rotateZ(-1.15), p.bronce, 0.66);
  for (const s of [-1, 1]) pon(g, cono(0.12, 0.3, 4), p.bronce, 0.8, 0.46 * s).rotation.z = s > 0 ? 0.75 : Math.PI - 0.75;
  return g;
}

/** El de verdad: pies en y = 0, 2,3 de alto. */
export function pulpo(padre: THREE.Object3D, p: Bicho) {
  const g = grupo(padre);
  const cabeza = grupo(g, 0, 1.15, 0);
  pon(cabeza, esfera(0.52, 1, 1.25, 0.95), p.piel, 0, 0.5, -0.05);
  pon(cabeza, cono(0.42, 0.75, 20), p.piel, 0, 1.2, -0.12).rotation.x = -0.25;
  pon(cabeza, esfera(0.45, 1.05, 0.6, 1), p.piel, 0, 0.02);
  for (const [x, y, z, r] of [[0.32, 0.85, 0.28, 0.09], [-0.36, 0.72, 0.22, 0.12], [0.18, 1.12, 0.22, 0.07], [-0.2, 1.05, 0.28, 0.06], [0.45, 0.45, 0.12, 0.08]]) brillo(cabeza, esfera(r, 1, 1, 0.5), p.clara, x, y, z);
  const ojo = ojazoMar(cabeza, 0.31, p);
  ojo.g.position.set(0, 0.42, 0.42);
  // Pico rodeado de dientes
  brillo(cabeza, esfera(0.2, 1.15, 0.6, 0.4), 0x2a0a20, 0, -0.03, 0.42);
  for (let i = 0; i < 7; i++) brillo(cabeza, cono(0.03, 0.1, 5).rotateX(i % 2 ? 0 : Math.PI), 0xfff6e0, -0.15 + i * 0.05, i % 2 ? -0.09 : 0.03, 0.49);
  const patas = Array.from({ length: 8 }, (_, i) => { const an = (i / 8) * Math.PI * 2 + 0.39; const s = grupo(g, Math.sin(an) * 0.3, 1.05, Math.cos(an) * 0.22); s.rotation.set(Math.cos(an) * 2.2, 0, -Math.sin(an) * 2.2); return { ...tentaculo(s, p, 10, 0.12, 0.15), an }; });
  return { g, cabeza, ojo, mueve(t: number, corre = 0, estira = 0) { patas.forEach((q, i) => q.mueve(t * (1.3 + corre * 2) + i * 1.3, -Math.cos(q.an) * 0.18 * (1 - estira), 0.22 + corre * 0.1, Math.sin(q.an) * 0.16 * (1 - estira))); } };
}

/** Boca redonda que sube desde abajo, vista de lado: radio 2,2 con el borde en y = 0. */
export function fauces(padre: THREE.Object3D, p: Bicho) {
  const g = grupo(padre);
  const labio = pon(g, new THREE.CylinderGeometry(2.2, 1.7, 3.4, 40, 1, true), p.piel, 0, -1.7);
  labio.material = (labio.material as THREE.Material).clone();
  (labio.material as THREE.Material).side = THREE.DoubleSide;
  pon(g, new THREE.TorusGeometry(2.2, 0.28, 12, 44).rotateX(Math.PI / 2), p.piel);
  brillo(g, new THREE.CircleGeometry(2.1, 40).rotateX(-Math.PI / 2), 0x2a0616, 0, -0.35);
  brillo(g, new THREE.CylinderGeometry(2.05, 2.05, 0.7, 40, 1, true), 0x7a1a34, 0, -0.35);
  const dientes = Array.from({ length: 26 }, (_, i) => { const an = (i / 26) * Math.PI * 2; const s = grupo(g, Math.sin(an) * 2.05, 0.1, Math.cos(an) * 2.05); s.rotation.y = an; const d = grupo(s); pon(d, cono(0.19, 0.95 + (i % 3) * 0.2, 7), 0xfff6e0, 0, 0.45); return d; });
  return { g, cierra(k: number) { dientes.forEach((d) => { d.rotation.x = -k * 1.35; }); } };
}

/** El agua: un bloque transparente con olas arriba. `sube(y, t)` la coloca. */
export function mar(padre: THREE.Object3D, color: number, espuma: number, ancho: number) {
  const g = grupo(padre);
  const cuerpo = brillo(g, new THREE.BoxGeometry(ancho, 1, 3.8).translate(0, 0.5, -0.6), color, 0, 0, 0, 0.34);
  const geo = new THREE.PlaneGeometry(ancho, 3.8, 90, 5).rotateX(-Math.PI / 2).translate(0, 0, -0.6);
  const piel = brillo(g, geo, color, 0, 0, 0, 0.5);
  const cresta = brillo(g, new THREE.PlaneGeometry(ancho, 0.12, 90, 1), espuma, 0, 0, 1.31, 0.85);
  const burbujas = Array.from({ length: 26 }, (_, i) => brillo(g, esfera(0.05 + (i % 4) * 0.025), espuma, 0, 0, 0, 0.7));
  cuerpo.renderOrder = 1; piel.renderOrder = 2; cresta.renderOrder = 3;
  const ola = (x: number, z: number, t: number, e: number) => (Math.sin(x * 1.1 + t * 2.4) * 0.07 + Math.sin(x * 2.3 - t * 3.1 + z) * 0.045) * e;
  return { g, sube(y: number, t: number, cx: number) {
    g.visible = y > 0.03;
    if (!g.visible) return;
    const e = Math.min(1, y * 2.5);
    cuerpo.scale.y = Math.max(0.01, y - 0.05);
    const q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, y + ola(q.getX(i), q.getZ(i), t, e));
    q.needsUpdate = true;
    const c = cresta.geometry.attributes.position;
    for (let i = 0; i < c.count; i++) c.setY(i, y + ola(c.getX(i), 1.3, t, e) + (i < c.count / 2 ? 0.05 : -0.05 * e));
    c.needsUpdate = true;
    burbujas.forEach((b, i) => { const k = (t * (0.25 + (i % 5) * 0.06) + i * 0.137) % 1; b.visible = y > 0.5; b.position.set(cx + ((i * 1.73) % 16) - 8 + Math.sin(t * 2 + i) * 0.15, k * Math.min(y, 9), Math.sin(i * 2.3) * 1.6); });
  } };
}
