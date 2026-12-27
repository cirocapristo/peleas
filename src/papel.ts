/** Papel doblado: lo que comparten el cuerpo de Pliegue, sus efectos, su mascota y sus disparos en la arena. */
import * as THREE from 'three';
import { tinta } from './muneco';

export interface Hojas { blanco: number; rojo: number; oro: number; tinta: number }
const mats = new Map<number, THREE.MeshStandardMaterial>();
const papel = (color: number) => {
  let m = mats.get(color);
  if (!m) mats.set(color, m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.16, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  return m;
};

export const pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, borde = true) => {
  const m = new THREE.Mesh(geo, papel(color));
  m.position.set(x, y, z);
  m.castShadow = borde;
  if (borde) m.add(new THREE.Mesh(geo, tinta));
  padre.add(m);
  return m;
};
/** Hoja plana recortada por esos puntos. */
export const hoja = (ps: number[][], grueso = 0.012) => {
  const s = new THREE.Shape(ps.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: grueso, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
};
/** Prisma de cuatro caras con una arista mirando al frente. */
export const pico = (arriba: number, abajo: number, alto: number, fondo = 1) => new THREE.CylinderGeometry(arriba, abajo, alto, 4).scale(1, 1, fondo);
export const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  padre.add(g);
  return g;
};
/** Blanco por delante y, asomando por detrás, el rojo de dentro. */
export function doble(padre: THREE.Object3D, ps: number[][], h: Hojas, x = 0, y = 0, z = 0, asoma = 1.16) {
  const g = grupo(padre, x, y, z);
  const [cx, cy] = [0, 1].map((k) => ps.reduce((n, p) => n + p[k], 0) / ps.length);
  pon(g, hoja(ps), h.blanco, 0, 0, 0.012);
  pon(g, hoja(ps.map(([a, b]) => [cx + (a - cx) * asoma, cy + (b - cy) * asoma])), h.rojo, 0, 0, -0.018);
  return g;
}
/** Dibujo dorado de olas, como el papel japonés. */
export function olas(padre: THREE.Object3D, oro: number, x: number, y: number, z: number, r = 0.05) {
  const g = grupo(padre, x, y, z);
  const m = new THREE.MeshBasicMaterial({ color: oro, side: THREE.DoubleSide });
  for (const k of [1, 0.55]) g.add(new THREE.Mesh(new THREE.RingGeometry(r * k * 0.76, r * k, 14, 1, 0, Math.PI), m));
  return g;
}

/** Estrella ninja de cuatro puntas, cada una con su doblez. */
export function estrella(padre: THREE.Object3D, h: Hojas, r = 1) {
  const g = grupo(padre);
  for (let i = 0; i < 4; i++) {
    const p = grupo(g);
    p.rotation.z = (i * Math.PI) / 2;
    pon(p, hoja([[0, 0], [r * 0.3, r * 0.3], [0, r]], r * 0.05), h.blanco);
    pon(p, hoja([[0, 0], [-r * 0.24, r * 0.24], [0, r]], r * 0.05), h.rojo, 0, 0, -0.01);
    olas(p, h.oro, -r * 0.09, r * 0.36, r * 0.06, r * 0.08);
  }
  pon(g, pico(r * 0.13, r * 0.13, r * 0.14).rotateX(Math.PI / 2), h.oro, 0, 0, r * 0.03);
  return g;
}

/** Cabeza de dragón mirando a +x. Devuelve la mandíbula, para abrirla. */
export function cabezaDragon(padre: THREE.Object3D, h: Hojas) {
  const g = grupo(padre);
  pon(g, new THREE.OctahedronGeometry(0.4).scale(1.05, 0.8, 0.8), h.blanco);
  pon(g, new THREE.ConeGeometry(0.27, 0.85, 4).rotateZ(-Math.PI / 2).scale(1, 0.62, 1), h.blanco, 0.6, 0.06);
  pon(g, new THREE.ConeGeometry(0.1, 0.26, 4), h.rojo, 0.82, 0.2);
  const boca = grupo(g, 0.2, -0.13);
  pon(boca, new THREE.ConeGeometry(0.2, 0.72, 4).rotateZ(-Math.PI / 2).scale(1, 0.4, 1), h.rojo, 0.34, -0.06);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) pon(g, new THREE.ConeGeometry(0.035, 0.12, 4).rotateX(Math.PI), 0xffffff, 0.5 + i * 0.14, -0.1, (0.13 - i * 0.03) * s, false);
    const cuerno = doble(g, [[0, 0], [-0.32, 0.2], [-0.98, 0.72], [-0.42, 0.52], [-0.1, 0.3]], h, -0.02, 0.2, 0.17 * s);
    cuerno.rotation.x = 0.35 * s;
    const melena = doble(g, [[0, 0.12], [-0.62, 0.3], [-0.42, 0.02], [-0.72, -0.18], [-0.3, -0.18], [-0.38, -0.5], [0, -0.16]], h, -0.12, 0, 0.27 * s);
    melena.rotation.y = 0.5 * s;
    const ojo = grupo(g, 0.24, 0.16, 0.25 * s);
    ojo.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.09).scale(1.4, 0.7, 0.6), new THREE.MeshBasicMaterial({ color: h.oro })));
    ojo.rotation.z = -0.35;
    const bigote = pon(g, new THREE.ConeGeometry(0.025, 1.1, 4).rotateZ(Math.PI / 2 - 0.35), h.oro, 0.42, -0.02, 0.22 * s, false);
    bigote.rotation.y = 0.35 * s;
  }
  return { g, boca };
}
/** Un tramo del cuerpo: farolillo de papel con su aleta. */
export function tramoDragon(padre: THREE.Object3D, h: Hojas, i: number, n: number) {
  const g = grupo(padre);
  const r = 0.36 * (1 - (i / n) * 0.62);
  pon(g, new THREE.OctahedronGeometry(r).scale(1.15, 1, 0.9), i % 2 ? h.rojo : h.blanco);
  pon(g, hoja([[-r * 0.9, r * 0.5], [-r * 0.5, r * 1.75], [r * 0.4, r * 0.6]]), i % 2 ? h.blanco : h.rojo);
  if (i % 2) for (const s of [-1, 1]) olas(g, h.oro, 0, -r * 0.1, r * 0.62 * s, r * 0.32);
  if (i === n - 1) doble(g, [[0, 0], [-0.75, 0.5], [-0.5, 0.05], [-0.95, -0.12], [-0.45, -0.2], [-0.6, -0.5]], h);
  return g;
}
