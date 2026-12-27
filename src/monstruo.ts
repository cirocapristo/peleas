/** La Bestia: pelo erizado, cuatro ojos, cuernos y mucha boca. Mira a +z. La usan el cuerpo, los efectos y la arena. */
import * as THREE from 'three';
import { dibujo, tinta } from './muneco';

export interface Pinta { pelo: number; punta: number; ojos: number; hueso: number; carne: number }
const mats = new Map<number, THREE.Material>();
const mat = (c: number) => { if (!mats.has(c)) mats.set(c, dibujo(c)); return mats.get(c)!; };
const luces = new Map<number, THREE.Material>();
const luz = (c: number) => { if (!luces.has(c)) luces.set(c, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); return luces.get(c)!; };
export const esfera = (r: number, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 24, 16).scale(x, y, z);
const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
export const pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.add(new THREE.Mesh(geo, tinta));
  padre.add(m);
  return m;
};
const brilla = (padre: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => {
  const m = new THREE.Mesh(geo, luz(c));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };

/** Bola peluda: un elipsoide con pinchos de pelo echados hacia atrás. */
export function peluda(padre: THREE.Object3D, p: Pinta, r: [number, number, number], n: number, largo: number, x = 0, y = 0, z = 0) {
  const g = grupo(padre, x, y, z);
  pon(g, esfera(1, ...r), p.pelo);
  const geo = cono(largo * 0.3, largo, 6).translate(0, largo * 0.3, 0);
  const pelos = new THREE.InstancedMesh(geo, dibujo(0xffffff), n);
  const borde = new THREE.InstancedMesh(geo, tinta, n);
  borde.instanceMatrix = pelos.instanceMatrix;
  const eje = new THREE.Object3D();
  const [arriba, hacia, c] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Color()];
  for (let i = 0; i < n; i++) {
    const h = 1 - ((i + 0.5) / n) * 2;
    const w = Math.sqrt(1 - h * h);
    const an = i * 2.39996;
    hacia.set(Math.cos(an) * w, h, Math.sin(an) * w);
    eje.position.set(hacia.x * r[0], hacia.y * r[1], hacia.z * r[2]);
    // El pelo cae hacia atrás y un poco hacia arriba
    hacia.set(hacia.x / r[0], hacia.y / r[1], hacia.z / r[2]).normalize();
    hacia.z -= 0.75;
    hacia.y += 0.15;
    eje.quaternion.setFromUnitVectors(arriba, hacia.normalize());
    eje.scale.setScalar(0.75 + ((i * 7) % 5) * 0.12);
    eje.updateMatrix();
    pelos.setMatrixAt(i, eje.matrix);
    pelos.setColorAt(i, c.setHex(i % 4 ? p.pelo : p.punta));
  }
  pelos.frustumCulled = borde.frustumCulled = false;
  pelos.add(borde);
  g.add(pelos);
  return g;
}

export function cuerno(padre: THREE.Object3D, color: number, s: number, e = 1) {
  const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0.16, 0.12, -0.02], [0.24, 0.3, 0.05], [0.16, 0.46, 0.16]].map(([x, y, z]) => new THREE.Vector3(x * s * e, y * e, z * e)));
  const geo = new THREE.TubeGeometry(c, 14, 0.075 * e, 9);
  const q = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < q.count; i++) {
    const k = Math.floor(i / 10) / 14;
    c.getPointAt(k, v);
    const f = 1 - k * 0.93;
    q.setXYZ(i, v.x + (q.getX(i) - v.x) * f, v.y + (q.getY(i) - v.y) * f, v.z + (q.getZ(i) - v.z) * f);
  }
  return pon(padre, geo, color);
}

/** Cabezón de unos 0,8 de ancho. `boca(k)`: 0 cerrada, 1 abierta del todo. */
export function cabeza(padre: THREE.Object3D, p: Pinta, bozal = false) {
  const g = grupo(padre);
  peluda(g, p, [0.36, 0.32, 0.36], 60, 0.24);
  pon(g, esfera(1, 0.25, 0.17, 0.3), p.pelo, 0, -0.02, 0.33);
  pon(g, esfera(1, 0.1, 0.07, 0.07), 0x15101a, 0, 0.08, 0.61);
  for (const s of [-1, 1]) {
    cuerno(grupo(g, 0.2 * s, 0.2, 0), p.hueso, s, 0.95);
    // Dos ojos grandes y dos pequeños encima
    for (const [x, y, z, r] of [[0.15, 0.13, 0.32, 0.075], [0.25, 0.24, 0.23, 0.048]]) {
      const o = brilla(g, esfera(r, 1.25, 0.8, 0.6), p.ojos, x * s, y, z);
      o.rotation.z = 0.4 * s;
      brilla(g, esfera(r * 0.42, 0.5, 1.4, 0.6), 0x15101a, x * s, y, z + r * 0.5);
      const ceja = pon(g, new THREE.CapsuleGeometry(r * 0.35, r * 2, 4, 8), p.pelo, x * s, y + r * 0.95, z + 0.01);
      ceja.rotation.z = (Math.PI / 2) + 0.45 * s;
    }
    for (let i = 0; i < 5; i++) pon(g, cono(0.032 + (i === 1 ? 0.02 : 0), i === 1 ? 0.2 : 0.11).rotateX(Math.PI), p.hueso, (0.21 - i * i * 0.011) * s, -0.13 - (i === 1 ? 0.04 : 0), 0.3 + i * 0.066);
  }
  const quijada = grupo(g, 0, -0.1, 0.08);
  pon(quijada, esfera(1, 0.22, 0.09, 0.34), p.pelo, 0, -0.08, 0.2);
  brilla(quijada, esfera(1, 0.18, 0.05, 0.28), p.carne, 0, -0.03, 0.21);
  const lengua = pon(quijada, esfera(1, 0.09, 0.03, 0.26), 0xff6f8f, 0, 0.01, 0.28);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pon(quijada, cono(0.03, i ? 0.1 : 0.16), p.hueso, (0.18 - i * i * 0.012) * s, 0.03, 0.46 - i * 0.09);
  const jaula = grupo(g);
  if (bozal) {
    for (const [z, r] of [[0.28, 0.31], [0.47, 0.27], [0.62, 0.17]]) pon(jaula, new THREE.TorusGeometry(r, 0.022, 8, 26), 0x8b93a6, 0, -0.06, z);
    for (let i = 0; i < 6; i++) { const an = i * 1.047 + 0.5; pon(jaula, new THREE.CapsuleGeometry(0.018, 0.36, 4, 8).rotateX(Math.PI / 2 - 0), 0x8b93a6, Math.sin(an) * 0.26, -0.06 + Math.cos(an) * 0.26, 0.46).rotation.set(Math.cos(an) * 0.24, -Math.sin(an) * 0.24, 0); }
  }
  const boca = (k: number) => { quijada.rotation.x = k * 0.85; lengua.rotation.x = -k * 0.25; };
  boca(0.15);
  return { g, boca, jaula, lengua };
}

/** Brazo con zarpa que cuelga hacia -y. */
export function zarpa(padre: THREE.Object3D, p: Pinta, e = 1) {
  const g = grupo(padre);
  g.scale.setScalar(e);
  peluda(g, p, [0.13, 0.3, 0.14], 20, 0.17, 0, -0.22);
  const codo = grupo(g, 0, -0.45, 0);
  peluda(codo, p, [0.12, 0.26, 0.13], 18, 0.15, 0, -0.18);
  const mano = grupo(codo, 0, -0.44, 0);
  pon(mano, esfera(1, 0.17, 0.12, 0.17), p.pelo);
  for (let i = 0; i < 4; i++) pon(mano, cono(0.042, 0.3, 8).rotateX(Math.PI - 0.6), p.hueso, (i - 1.5) * 0.085, -0.12, 0.13);
  return { g, codo, mano };
}

/** La Bestia suelta, a cuatro patas, con los pies en y = 0. Lomo a 1,25. */
export function fiera(padre: THREE.Object3D, p: Pinta) {
  const g = grupo(padre);
  const cuerpo = grupo(g, 0, 1.02, 0);
  peluda(cuerpo, p, [0.46, 0.44, 0.62], 80, 0.34, 0, 0.04, 0.28);
  peluda(cuerpo, p, [0.36, 0.36, 0.55], 60, 0.28, 0, -0.04, -0.48);
  // Barriga pelona, para rascársela
  pon(cuerpo, esfera(1, 0.34, 0.2, 0.78), p.punta, 0, -0.3, -0.12);
  const cuello = grupo(cuerpo, 0, 0.14, 0.82);
  const c = cabeza(cuello, p);
  c.g.scale.setScalar(1.15);
  c.g.position.set(0, 0.02, 0.22);
  // Restos de cadena
  for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2; pon(cuello, new THREE.TorusGeometry(0.085, 0.026, 8, 16), 0x9aa3b8, Math.sin(an) * 0.43, Math.cos(an) * 0.4, -0.08).rotation.set(i % 2 ? 1.2 : 0, i % 2 ? 0.4 : 1.2, -an); }
  const patas = [[0.34, 0.5, 1], [-0.34, 0.5, 1], [0.27, -0.72, 0.95], [-0.27, -0.72, 0.95]].map(([x, z, e]) => { const q = zarpa(cuerpo, p, e as number); q.g.position.set(x, -0.02, z); return q; });
  const cola: THREE.Group[] = [];
  let de: THREE.Object3D = grupo(cuerpo, 0, 0.12, -0.95);
  for (let i = 0; i < 5; i++) { const q = grupo(de, 0, 0, i ? -0.2 : 0); peluda(q, p, [0.1 - i * 0.012, 0.1 - i * 0.012, 0.16], 10, 0.14, 0, 0, -0.1); de = q; cola.push(q); }
  /** `v`, lo que corre de 0 a 1; `muerde`, la boca. */
  const mueve = (t: number, v: number, muerde: number) => {
    const paso = t * (6 + v * 9);
    cuerpo.position.y = 1.02 + Math.abs(Math.sin(paso)) * 0.1 * v + Math.sin(t * 3) * 0.02;
    cuerpo.rotation.x = Math.sin(paso) * 0.09 * v;
    patas.forEach(({ g: q, codo }, i) => {
      const f = Math.sin(paso + (i < 2 ? 0 : 2.4) + (i % 2) * 0.6);
      q.rotation.x = f * 0.85 * v + (i < 2 ? -0.08 : 0.12);
      codo.rotation.x = i < 2 ? -0.12 - Math.max(0, f) * 0.7 * v : -0.2 + Math.max(0, -f) * 0.6 * v;
    });
    cola.forEach((q, i) => { q.rotation.y = Math.sin(t * 6 - i * 0.7) * 0.25; q.rotation.x = 0.16 + Math.sin(t * 3 - i) * 0.05; });
    cuello.rotation.x = -0.05 - muerde * 0.3 + Math.sin(t * 2.4) * 0.04;
    cuello.rotation.y = Math.sin(t * 1.5) * 0.12 * (1 - muerde);
    c.boca(0.18 + Math.sin(t * 5) * 0.06 + muerde * 0.9);
  };
  return { g, cuerpo, cuello, patas, cabeza: c, mueve };
}

/** Eslabones entre dos puntos. */
export function cadena(padre: THREE.Object3D, n: number, r = 0.1) {
  const g = grupo(padre);
  const geo = new THREE.TorusGeometry(r, r * 0.3, 8, 18).scale(1.45, 1, 1);
  const es = Array.from({ length: n }, () => pon(g, geo, 0x9aa3b8));
  return { g, entre: (x0: number, y0: number, x1: number, y1: number, z: number, comba: number) => {
    const an = Math.atan2(y1 - y0, x1 - x0);
    es.forEach((m, i) => { const k = (i + 0.5) / n; m.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * comba, z); m.rotation.set(i % 2 ? 1.45 : 0.1, 0, an, 'ZXY'); });
  } };
}
