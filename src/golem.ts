/** Piedras y trastos: lo que lleva puesto Gólem, lo que lanza y el coloso de su ulti. Mira a +z. */
import * as THREE from 'three';
import { llama } from './llama';
import { esfera, pon } from './monstruo';

export interface Roca { piedra: number; oscura: number; musgo: number; cristal: number; oro: number; madera: number; hierro: number }
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cil = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
const luz = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

/** Pedrusco con cantos: un dodecaedro con los vértices movidos siempre igual. */
export function pedrusco(x: number, y: number, z: number, n = 0) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const q = geo.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [a, b, c] = [q.getX(i), q.getY(i), q.getZ(i)];
    const k = 1 + Math.sin(a * 5.1 + n) * 0.07 + Math.sin(b * 6.3 + n * 2) * 0.07 + Math.sin(c * 5.7 + n * 3) * 0.06;
    q.setXYZ(i, a * k * x, b * k * y, c * k * z);
  }
  geo.computeVertexNormals();
  return geo;
}
export function piedra(padre: THREE.Object3D, p: Roca, x: number, y: number, z: number, px = 0, py = 0, pz = 0, n = 0, musgo = false) {
  const m = pon(padre, pedrusco(x, y, z, n), n % 2 ? p.oscura : p.piedra, px, py, pz);
  if (musgo) for (let i = 0; i < 4; i++) pon(m, esfera(1, x * (0.42 - i * 0.05), y * 0.2, z * (0.42 - i * 0.05)), p.musgo, Math.sin(i * 2.4) * x * 0.42, y * 0.86, Math.cos(i * 2.4) * z * 0.42);
  return m;
}

export const TROZOS = ['Barril', 'Farola', 'Puerta', 'Campana', 'Motor'] as const;
/** Un trasto del campo, centrado en el origen. Los fuegos hay que moverlos con `arde`. */
export function trasto(padre: THREE.Object3D, tipo: number, p: Roca) {
  const g = grupo(padre);
  const fuegos: THREE.Object3D[] = [];
  if (tipo === 0) {
    // Barril tumbado hacia +y
    pon(g, new THREE.LatheGeometry([[0.001, -0.3], [0.21, -0.3], [0.27, -0.12], [0.28, 0], [0.27, 0.12], [0.21, 0.3], [0.001, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 20), p.madera);
    for (const y of [-0.19, 0, 0.19]) pon(g, new THREE.TorusGeometry(y ? 0.253 : 0.283, 0.022, 8, 24).rotateX(Math.PI / 2), p.hierro, 0, y);
    for (let i = 0; i < 8; i++) { const an = i * 0.785; pon(g, cono(0.045, 0.14), p.hierro, Math.sin(an) * 0.3, 0.09 * (i % 2 ? 1 : -1), Math.cos(an) * 0.3).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(an), 0, Math.cos(an))); }
  } else if (tipo === 1) {
    // Farola de 2,4 con la luz arriba
    pon(g, cil(0.13, 0.17, 0.22, 10), p.hierro, 0, -1.1);
    pon(g, cil(0.045, 0.06, 2, 12), p.hierro, 0, -0.1);
    for (const y of [-0.85, 0.55]) pon(g, new THREE.TorusGeometry(0.075, 0.03, 8, 16).rotateX(Math.PI / 2), p.oro, 0, y);
    luz(g, cil(0.15, 0.1, 0.32, 6), 0xfff0a0, 0, 1.02);
    luz(g, esfera(0.42), 0xffe27a, 0, 1.02, 0, 0.22);
    pon(g, cono(0.22, 0.16, 6), p.hierro, 0, 1.26);
    pon(g, cono(0.05, 0.26, 6), p.oro, 0, 1.44);
    for (let i = 0; i < 6; i++) { const an = i * 1.047; pon(g, caja(0.02, 0.33, 0.02), p.hierro, Math.sin(an) * 0.13, 1.02, Math.cos(an) * 0.13); }
  } else if (tipo === 2) {
    pon(g, caja(0.72, 1.25, 0.09), 0xb84a3a);
    for (const y of [-0.33, 0.3]) for (const x of [-0.17, 0.17]) pon(g, caja(0.24, 0.44, 0.03), 0xd4604a, x, y, 0.05);
    for (const y of [-0.54, 0, 0.55]) pon(g, caja(0.76, 0.07, 0.12), p.hierro, 0, y);
    pon(g, esfera(0.055), p.oro, 0.29, -0.02, 0.1);
    pon(g, caja(0.2, 0.07, 0.03), p.oro, 0, 0.05, 0.075);
  } else if (tipo === 3) {
    pon(g, new THREE.LatheGeometry([[0.3, -0.24], [0.33, -0.22], [0.26, -0.08], [0.23, 0.1], [0.16, 0.24], [0.001, 0.28]].map(([x, y]) => new THREE.Vector2(x, y)), 26), p.oro);
    pon(g, new THREE.TorusGeometry(0.315, 0.03, 8, 28).rotateX(Math.PI / 2), 0xb8862a, 0, -0.22);
    pon(g, new THREE.TorusGeometry(0.075, 0.025, 8, 18), p.hierro, 0, 0.33);
    luz(g, caja(0.03, 0.16, 0.02), 0xfff3b8, -0.14, 0.02, 0.19).rotation.x = -0.25;
  } else {
    // Motor con cuatro cilindros y dos escapes
    pon(g, caja(0.5, 0.34, 0.3), p.hierro);
    for (const x of [-0.15, 0.15]) for (const y of [-0.08, 0.1]) pon(g, cil(0.075, 0.075, 0.14, 14).rotateX(Math.PI / 2), 0xd8432e, x, y, 0.17);
    pon(g, cil(0.13, 0.13, 0.07, 18).rotateX(Math.PI / 2), 0x3a3d4a, 0, 0.02, 0.19);
    for (const s of [-1, 1]) {
      pon(g, cil(0.065, 0.045, 0.42, 14).rotateX(-0.9), 0x3a3d4a, 0.19 * s, 0.16, -0.28);
      const f = llama(g, 0xff7a1f, 0.085, 0.19 * s, 0.29, -0.45);
      f.userData.escape = true;
      fuegos.push(f);
    }
  }
  return { g, fuegos };
}

/** Casita con tejado, ventanas encendidas y chimenea. Base en y = 0. */
export function casa(padre: THREE.Object3D, p: Roca, color: number, tejado: number, e = 1) {
  const g = grupo(padre);
  g.scale.setScalar(e);
  pon(g, caja(1, 0.8, 0.8), color, 0, 0.4);
  const f = new THREE.Shape([[-0.62, 0], [0, 0.56], [0.62, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  pon(g, new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), tejado, 0, 0.8);
  pon(g, caja(0.16, 0.4, 0.16), p.oscura, 0.3, 1.2, -0.1);
  for (const x of [-0.28, 0.28]) { luz(g, caja(0.2, 0.22, 0.02), 0xffe27a, x, 0.5, 0.41); pon(g, caja(0.26, 0.04, 0.04), 0xfff3e0, x, 0.37, 0.42); }
  pon(g, caja(0.2, 0.36, 0.03), p.madera, 0, 0.18, 0.41);
  return g;
}

/** Coloso hecho con el campo entero: 5,6 de alto, pies en y = 0, sin brazos (van aparte). */
export function coloso(padre: THREE.Object3D, p: Roca) {
  const g = grupo(padre);
  for (const s of [-1, 1]) {
    piedra(g, p, 0.62, 0.42, 0.8, 0.85 * s, 0.38, 0.15, s > 0 ? 1 : 2);
    piedra(g, p, 0.5, 0.75, 0.5, 0.8 * s, 1.15, 0, s > 0 ? 4 : 3);
  }
  const torso = grupo(g, 0, 1.75, 0);
  piedra(torso, p, 1.15, 0.62, 0.8, 0, 0.1, 0, 2);
  piedra(torso, p, 1.6, 1.05, 0.95, 0, 1.25, -0.05, 6, true);
  piedra(torso, p, 0.8, 0.6, 0.6, -0.75, 1, 0.55, 3);
  piedra(torso, p, 0.7, 0.55, 0.55, 0.85, 1.35, 0.5, 5);
  // Trozos de plataforma, cajas y trastos incrustados
  for (const [x, y, r] of [[-0.3, 0.35, 0.25], [0.55, 0.6, -0.4], [-1, 1.7, 0.7]]) { const t = pon(torso, caja(1.5, 0.2, 0.5), p.madera, x, y, 0.72); t.rotation.z = r; }
  for (const [x, y, z, r] of [[-0.95, 0.5, 0.65, 0.4], [1.15, 0.7, 0.55, -0.3], [0.5, 1.95, 0.5, 0.2]]) { const c = grupo(torso, x, y, z); c.rotation.set(0.2, 0.4, r); pon(c, caja(0.5, 0.5, 0.5), 0xd9a066); pon(c, caja(0.52, 0.1, 0.52), 0xf0d2a0); }
  const puerta = trasto(torso, 2, p).g;
  puerta.position.set(-0.35, 1.75, 0.85);
  puerta.rotation.set(-0.15, 0.1, 0.5);
  const barril = trasto(torso, 0, p).g;
  barril.position.set(0.3, 0.35, 0.95);
  barril.rotation.z = 0.8;
  const corazon = luz(torso, new THREE.OctahedronGeometry(0.42).scale(0.8, 1.2, 0.7), p.cristal, 0.1, 1.2, 0.95);
  const halo = luz(torso, esfera(0.75), p.cristal, 0.1, 1.2, 0.85, 0.25);
  casa(torso, p, 0xffe0b0, 0xd8432e, 1.15).position.set(-1.45, 2, 0.1);
  casa(torso, p, 0xbfe3f5, 0x3a5fa8, 0.95).position.set(1.4, 2.05, 0);
  casa(torso, p, 0xf5c4d2, 0x7a4fa0, 0.6).position.set(0.8, 2.25, -0.3);
  for (const x of [-0.75, 1.95]) { pon(torso, cil(0.07, 0.1, 0.4, 8), p.madera, x, 2.2, 0.4); pon(torso, cono(0.32, 0.75), p.musgo, x, 2.7, 0.4); }
  const farola = trasto(torso, 1, p).g;
  farola.position.set(-0.4, 2.9, -0.4);
  farola.rotation.z = 0.25;
  const cabeza = grupo(torso, 0, 2.55, 0.25);
  piedra(cabeza, p, 0.62, 0.55, 0.55, 0, 0.1, 0, 8, true);
  piedra(cabeza, p, 0.45, 0.2, 0.35, 0, -0.28, 0.22, 1);
  piedra(cabeza, p, 0.6, 0.13, 0.25, 0, 0.27, 0.42, 3);
  for (const s of [-1, 1]) luz(cabeza, caja(0.2, 0.1, 0.05), p.cristal, 0.22 * s, 0.1, 0.56).rotation.z = 0.25 * s;
  return { g, torso, cabeza, corazon, halo };
}

/** Brazo del coloso: piedras en fila desde el hombro hasta el puño. */
export function brazote(padre: THREE.Object3D, p: Roca) {
  const g = grupo(padre);
  const ps = [0, 1, 2, 3, 4].map((i) => piedra(g, p, 0.5 - (i % 2) * 0.1, 0.42, 0.42, 0, 0, 0, i + 1));
  const puno = grupo(g);
  piedra(puno, p, 0.95, 0.75, 0.85, 0, 0, 0, 4, true);
  for (let i = 0; i < 4; i++) piedra(puno, p, 0.26, 0.3, 0.3, (i - 1.5) * 0.45, -0.4, 0.55, i);
  pon(puno, caja(1.9, 0.2, 1), p.madera, 0, 0.55, -0.1).rotation.z = 0.12;
  const entre = (a: number[], b: number[]) => {
    ps.forEach((m, i) => { const k = (i + 0.4) / 5.4; m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.5, a[2] + (b[2] - a[2]) * k); });
    puno.position.set(b[0], b[1], b[2]);
  };
  return { g, puno, entre };
}
