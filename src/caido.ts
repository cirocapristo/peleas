/** Caído: alas, halo partido, cara, balanza, cráteres y trono. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { brillo } from './kraken';

const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export interface Angel { ala: number; punta: number; oro: number; fuego: number; cara: number; armadura: number }

/** Pluma que cuelga del origen hacia -y. */
export function pluma(padre: THREE.Object3D, p: Angel, largo: number, ancho = 0.075) {
  const g = grupo(padre);
  pon(g, esfera(ancho, 1, largo / ancho / 2, 0.22), p.ala, 0, -largo / 2);
  brillo(g, esfera(ancho * 0.62, 1, largo / ancho / 3.4, 0.25), p.punta, 0, -largo * 0.68, ancho * 0.1);
  return g;
}

/** Ala que se abre hacia +x. `abre(k)`: 0 plegada y colgando, 1 extendida. Con `cadena`, los eslabones que la atan. */
export function ala(padre: THREE.Object3D, p: Angel, largo = 1, cadena = false) {
  const g = grupo(padre);
  const hombro = grupo(g);
  pon(hombro, new THREE.CapsuleGeometry(0.06 * largo, 0.42 * largo, 4, 12).rotateZ(Math.PI / 2), p.ala, 0.24 * largo);
  const punta = grupo(hombro, 0.48 * largo);
  pon(punta, new THREE.CapsuleGeometry(0.05 * largo, 0.38 * largo, 4, 12).rotateZ(Math.PI / 2), p.ala, 0.2 * largo);
  const dentro = Array.from({ length: 4 }, (_, i) => { const s = grupo(hombro, (0.08 + i * 0.13) * largo, 0, -0.02 * i); pluma(s, p, (0.5 + i * 0.08) * largo, 0.085 * largo); return s; });
  const fuera = Array.from({ length: 6 }, (_, i) => { const s = grupo(punta, (0.05 + i * 0.075) * largo, 0, -0.02 * i - 0.08); pluma(s, p, (0.82 + i * 0.05 - (i > 4 ? 0.1 : 0)) * largo, 0.08 * largo); return s; });
  const atada = grupo(g);
  if (cadena) for (let i = 0; i < 3; i++) { const m = pon(atada, new THREE.TorusGeometry(0.17 * largo, 0.032, 8, 20).scale(1.15, 1, 1.1).rotateX(Math.PI / 2), 0x9aa3b8, 0.1 * largo, -(0.2 + i * 0.24) * largo); m.rotation.z = i % 2 ? 0.25 : -0.25; }
  return { g, atada, abre(k: number, bate = 0) {
    hombro.rotation.z = -1.35 + k * 1.95 + bate * 0.32;
    punta.rotation.z = -0.25 + k * -0.15 + bate * 0.35;
    dentro.forEach((s, i) => { s.rotation.z = (1 - k) * 1.25 + k * (-0.5 + i * 0.12) - bate * 0.1; });
    fuera.forEach((s, i) => { s.rotation.z = (1 - k) * 1.5 + k * (-0.1 + i * 0.26) - bate * 0.15; });
    atada.visible = cadena && k < 0.35;
  } };
}

/** Halo partido: un arco torcido y el trozo que se le ha soltado. */
export function halo(padre: THREE.Object3D, p: Angel, r = 0.3) {
  const g = grupo(padre);
  brillo(g, new THREE.TorusGeometry(r, r * 0.12, 8, 34, 4.7).rotateX(Math.PI / 2), p.oro);
  const trozo = grupo(g);
  brillo(trozo, new THREE.TorusGeometry(r, r * 0.12, 8, 12, 0.95).rotateX(Math.PI / 2).rotateY(1.2), p.oro);
  return { g, trozo };
}

/** Cara de porcelana: preciosa, rajada y llorando negro. Tres ojos. */
export function cara(padre: THREE.Object3D, p: Angel, r = 0.27) {
  const g = grupo(padre);
  pon(g, esfera(r, 0.92, 1.15, 0.9), p.cara);
  const ojos = [-1, 1].map((s) => {
    const o = grupo(g, 0.38 * r * s, 0.12 * r, r * 0.84);
    brillo(o, esfera(r * 0.23, 1.15, 0.8, 0.35), 0x14101c);
    brillo(o, esfera(r * 0.12, 1, 1.2, 0.5), p.fuego, 0, 0, r * 0.06);
    brillo(g, esfera(r * 0.06, 1, 6, 0.5), 0x14101c, 0.4 * r * s, -0.42 * r, r * 0.78);
    return o;
  });
  const tercero = grupo(g, 0, r * 0.68, r * 0.7);
  tercero.rotation.x = -0.5;
  brillo(tercero, esfera(r * 0.2, 0.7, 1.3, 0.3), 0x14101c);
  brillo(tercero, esfera(r * 0.1, 0.9, 1.5, 0.5), p.fuego, 0, 0, r * 0.05);
  brillo(g, esfera(r * 0.14, 1.3, 0.3, 0.3), 0x7a2036, 0, -0.55 * r, r * 0.76);
  // Rajas con luz dentro
  for (const [x, y, a, l] of [[0.5, 0.62, 0.7, 0.5], [0.66, 0.3, -0.4, 0.4], [-0.52, -0.42, 0.9, 0.42], [-0.3, 0.75, -0.6, 0.3]]) { const m = brillo(g, new THREE.BoxGeometry(r * 0.05, r * l, r * 0.06), p.fuego, x * r, y * r, r * Math.sqrt(Math.max(0.05, 1 - x * x - y * y * 0.75)) * 0.92); m.rotation.z = a; }
  return { g, ojos, tercero };
}

/** Balanza gigante con el fiel en el origen; `pesa(k)` de -1 a 1 baja el plato derecho. */
export function balanza(padre: THREE.Object3D, p: Angel) {
  const g = grupo(padre);
  const L = 2.7;
  const brazo = grupo(g);
  pon(brazo, new THREE.CapsuleGeometry(0.11, L * 2, 6, 14).rotateZ(Math.PI / 2), p.oro);
  pon(g, new THREE.OctahedronGeometry(0.42).scale(1, 1.4, 0.6), p.oro);
  brillo(g, esfera(0.2, 1.3, 0.8, 0.5), p.fuego, 0, 0, 0.26);
  pon(g, cil(0.07, 0.07, 6), p.oro, 0, 3.3);
  const platos = [-1, 1].map((s) => {
    const q = grupo(g);
    for (const k of [-1, 0, 1]) { const c = pon(q, cil(0.025, 0.025, 2.5, 6), 0x9aa3b8, k * 0.48, -1.2, k ? 0 : 0.5); c.rotation.z = k * 0.4; if (!k) c.rotation.x = -0.4; }
    pon(q, new THREE.SphereGeometry(1.15, 32, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(1, 0.75, 0.8), p.oro, 0, -1.95);
    pon(q, new THREE.TorusGeometry(1.08, 0.06, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 0.8), p.oro, 0, -2.3);
    return { q, s };
  });
  return { g, platos: platos.map((x) => x.q), pesa(k: number) { brazo.rotation.z = -k * 0.42; platos.forEach(({ q, s }) => { q.position.set(Math.cos(k * 0.42) * L * s, -Math.sin(k * 0.42) * L * s, 0); }); } };
}

/** Cráter con rocas y llamas de radio 1. */
export function crater(padre: THREE.Object3D, p: Angel) {
  const g = grupo(padre);
  brillo(g, new THREE.CircleGeometry(0.95, 30).rotateX(-Math.PI / 2), 0x1a0c14, 0, 0.03);
  brillo(g, new THREE.CircleGeometry(0.6, 24).rotateX(-Math.PI / 2), p.fuego, 0, 0.04);
  for (let i = 0; i < 11; i++) { const an = (i / 11) * Math.PI * 2; const m = pon(g, new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.05), 0x4a4152, Math.sin(an) * 1.02, 0.06, Math.cos(an) * 0.8); m.rotation.set(i, i * 2, 0); }
  const llamas = Array.from({ length: 9 }, (_, i) => { const m = brillo(g, cono(0.17, 0.85).translate(0, 0.42, 0), i % 2 ? p.fuego : 0xffb52e, Math.sin(i * 2.4) * 0.62, 0, Math.cos(i * 2.4) * 0.42, 0.92); return m; });
  return { g, arde(t: number, k: number) { llamas.forEach((m, i) => { m.scale.set(1, Math.max(0.01, k * (0.7 + Math.sin(t * 13 + i * 2) * 0.35)), 1); m.rotation.z = Math.sin(t * 9 + i) * 0.15; }); } };
}

/** Arpa pequeña de oro, para quien sube al cielo. */
export function arpa(padre: THREE.Object3D, p: Angel) {
  const g = grupo(padre);
  pon(g, new THREE.TorusGeometry(0.2, 0.028, 8, 22, 3.6).rotateZ(1.3), p.oro);
  pon(g, new THREE.CapsuleGeometry(0.028, 0.34, 4, 8), p.oro, 0.13, 0.02).rotation.z = 0.35;
  for (let i = 0; i < 5; i++) brillo(g, cil(0.006, 0.006, 0.3 - i * 0.035, 4), 0xffffff, 0.08 - i * 0.055, 0.02);
  return g;
}
