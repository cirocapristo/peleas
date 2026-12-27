/** Las caras de Antifaz: tigre, demonio, cuervo y calavera. Miran a +z y miden medio metro de alto. */
import * as THREE from 'three';
import { dibujo, tinta } from './muneco';

const mats = new Map<string, THREE.Material>();
const pinta = (color: number) => {
  const k = `p${color}`;
  if (!mats.has(k)) mats.set(k, dibujo(color));
  return mats.get(k)!;
};
const brillo = (color: number) => {
  const k = `b${color}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color }));
  return mats.get(k)!;
};
const pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, borde = true) => {
  const m = new THREE.Mesh(geo, pinta(color));
  m.position.set(x, y, z);
  if (borde) m.add(new THREE.Mesh(geo, tinta));
  padre.add(m);
  return m;
};
const luz = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) => {
  const m = new THREE.Mesh(geo, brillo(color));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
const bola = (r: number, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 26, 18).scale(x, y, z);
const cono = (r: number, h: number, n = 14) => new THREE.ConeGeometry(r, h, n);
const NEGRO = 0x15101f;

export function mascara(padre: THREE.Object3D, cual: number, color: number, e = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(e);
  padre.add(g);
  const claro = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.7).getHex();
  const cada = (f: (s: number) => void) => [-1, 1].forEach(f);
  if (cual === 0) {
    // Tigre
    pon(g, bola(0.27, 1.05, 1, 0.55), color);
    cada((s) => {
      pon(g, cono(0.1, 0.18), color, 0.2 * s, 0.26, -0.02).rotation.z = -0.45 * s;
      pon(g, bola(0.085, 1.15, 0.85, 0.7), claro, 0.07 * s, -0.09, 0.13);
      pon(g, cono(0.024, 0.1).rotateX(Math.PI), 0xffffff, 0.075 * s, -0.19, 0.14);
      const o = luz(g, bola(0.052, 1.35, 0.75, 0.4), 0xffe23f, 0.115 * s, 0.055, 0.142);
      o.rotation.z = 0.4 * s;
      luz(g, bola(0.018, 0.7, 1.8, 0.6), NEGRO, 0.115 * s, 0.055, 0.162);
      for (let i = 0; i < 3; i++) pon(g, cono(0.022, 0.15), NEGRO, (0.225 - i * 0.012) * s, 0.09 - i * 0.085, 0.085, false).rotation.z = (1.35 + i * 0.12) * s;
    });
    for (let i = -1; i <= 1; i++) pon(g, cono(0.022, 0.13).rotateX(Math.PI), NEGRO, i * 0.06, 0.19, 0.105, false).rotation.set(-0.5, 0, i * 0.2);
    pon(g, bola(0.038, 1.3, 0.8, 0.8), NEGRO, 0, -0.03, 0.185, false);
  } else if (cual === 1) {
    // Demonio
    pon(g, bola(0.27, 1, 1.12, 0.55), color);
    cada((s) => {
      const cuerno = new THREE.CatmullRomCurve3([[0.13, 0.2, 0.05], [0.27, 0.31, 0.06], [0.3, 0.47, 0.04], [0.2, 0.6, 0]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
      const geo = new THREE.TubeGeometry(cuerno, 14, 0.055, 10);
      const p = geo.attributes.position;
      const c = new THREE.Vector3();
      // Se afina hacia la punta
      for (let i = 0; i < p.count; i++) {
        const k = Math.floor(i / 11) / 14;
        cuerno.getPointAt(k, c);
        const f = 1 - k * 0.92;
        p.setXYZ(i, c.x + (p.getX(i) - c.x) * f, c.y + (p.getY(i) - c.y) * f, c.z + (p.getZ(i) - c.z) * f);
      }
      pon(g, geo, 0xffd24a);
      pon(g, bola(0.1, 1.25, 0.42, 0.6), NEGRO, 0.105 * s, 0.125, 0.135, false).rotation.z = 0.5 * s;
      luz(g, bola(0.05, 1.3, 0.75, 0.4), 0xffe14a, 0.105 * s, 0.045, 0.15).rotation.z = 0.35 * s;
      luz(g, bola(0.018), NEGRO, 0.1 * s, 0.045, 0.172);
      pon(g, cono(0.035, 0.17), 0xfff6e0, 0.1 * s, -0.13, 0.15);
      pon(g, bola(0.05, 1, 0.8, 0.8), color, 0.15 * s, -0.05, 0.13, false);
    });
    pon(g, bola(0.06, 1.1, 0.9, 1), color, 0, -0.04, 0.165);
    luz(g, bola(0.11, 1.25, 0.42, 0.35), NEGRO, 0, -0.175, 0.125);
    for (let i = -1; i <= 1; i++) pon(g, new THREE.BoxGeometry(0.045, 0.045, 0.03), 0xfff6e0, i * 0.055, -0.155, 0.16, false);
  } else if (cual === 2) {
    // Cuervo
    pon(g, bola(0.25, 0.98, 1.05, 0.58), color);
    pon(g, cono(0.105, 0.5, 4).rotateX(Math.PI / 2 + 0.28).scale(0.8, 1, 1), 0x2a2540, 0, -0.08, 0.3);
    cada((s) => {
      luz(g, bola(0.075, 1, 1, 0.4), NEGRO, 0.11 * s, 0.05, 0.128);
      luz(g, bola(0.045, 1, 1, 0.5), 0x9ff6ff, 0.11 * s, 0.05, 0.145);
      luz(g, bola(0.017), NEGRO, 0.108 * s, 0.05, 0.168);
      for (let i = 0; i < 3; i++) pon(g, bola(0.055, 0.6, 2.7 - i * 0.4, 0.4), i % 2 ? 0x2a2540 : color, (0.17 + i * 0.05) * s, 0.23 - i * 0.1, -0.05).rotation.z = -(0.45 + i * 0.4) * s;
    });
    pon(g, bola(0.055, 0.7, 3, 0.4), 0x2a2540, 0, 0.33, -0.04);
  } else if (cual === 3) {
    // Calavera
    pon(g, bola(0.26, 1.02, 0.98, 0.6), color, 0, 0.04);
    pon(g, new THREE.CapsuleGeometry(0.1, 0.09, 6, 14).rotateZ(Math.PI / 2).scale(1, 0.95, 0.8), color, 0, -0.17, 0.05);
    cada((s) => {
      luz(g, bola(0.088, 1, 1.05, 0.4), NEGRO, 0.105 * s, 0.035, 0.137).rotation.z = 0.3 * s;
      luz(g, bola(0.028), 0x8affd2, 0.105 * s, 0.035, 0.172);
    });
    luz(g, cono(0.032, 0.07, 3), NEGRO, 0, -0.075, 0.16);
    for (let i = -2; i <= 2; i++) luz(g, new THREE.BoxGeometry(0.011, 0.085, 0.01), NEGRO, i * 0.042, -0.18, 0.148 - Math.abs(i) * 0.006);
    luz(g, new THREE.BoxGeometry(0.21, 0.011, 0.01), NEGRO, 0, -0.18, 0.145);
    pon(g, new THREE.BoxGeometry(0.012, 0.16, 0.01), NEGRO, 0.07, 0.21, 0.125, false).rotation.set(-0.5, 0, 0.5);
  } else {
    // La cara robada: la piel y los ojos del rival, con cara de susto
    pon(g, bola(0.26, 1, 1.08, 0.5), color);
    cada((s) => { pon(g, bola(0.065, 1, 1.2, 0.5), 0xffffff, 0.1 * s, 0.05, 0.115, false); luz(g, bola(0.025), NEGRO, 0.1 * s, 0.05, 0.15); });
    luz(g, bola(0.05, 1, 1.4, 0.4), NEGRO, 0, -0.12, 0.125);
  }
  return g;
}
