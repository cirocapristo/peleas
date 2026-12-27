/** Mímico: el cofre con dientes, sus disfraces, la habitación de dentro y el campo que se vuelve boca. Mira a +z. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dibujo, tinta } from './muneco';
import { esfera, pon } from './monstruo';

export interface Arca { madera: number; oscura: number; pata: number; ojo: number; lengua: number; oro: number; encia: number; diente: number; hierro: number }
const caja = (x: number, y: number, z: number, r = 0.025) => new RoundedBoxGeometry(x, y, z, 2, r);
const cil = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

/** Ojo de rendija: mira a +z. */
export function ojazo(padre: THREE.Object3D, r: number, color: number, x = 0, y = 0, z = 0) {
  const g = grupo(padre, x, y, z);
  brillo(g, esfera(r, 1, 1, 0.55), color);
  brillo(g, esfera(r * 1.12, 1, 1, 0.45), 0x1a0b12, 0, 0, -r * 0.12);
  const pupila = grupo(g, 0, 0, r * 0.42);
  brillo(pupila, esfera(r * 0.55, 0.38, 1.35, 0.4), 0x14080c);
  brillo(pupila, esfera(r * 0.14), 0xffffff, r * 0.22, r * 0.34, r * 0.18);
  return { g, pupila };
}

/** Lengua de bolas aplastadas: `tiende` la pone de un punto a otro. */
export function lengua(padre: THREE.Object3D, color: number, n: number, r: number) {
  const g = grupo(padre);
  const trozos = Array.from({ length: n }, (_, i) => pon(g, esfera(r * (1 - (i / n) * 0.35), 1.25, 0.6, 1), color));
  const punta = pon(g, esfera(r * 1.25, 1.2, 0.7, 1.1), color);
  return { g, punta, tiende(a: number[], b: number[], comba = 0, onda = 0) {
    const giro = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const en = (k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * comba + Math.sin(k * 9 + onda) * 0.07 * k, a[2] + (b[2] - a[2]) * k];
    const paso = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n;
    trozos.forEach((m, i) => { const [x, y, z] = en(i / n); m.position.set(x, y, z); m.rotation.z = giro; m.scale.x = Math.max(0.7, paso / (r * 1.1)); });
    const [x, y, z] = en(1);
    punta.position.set(x, y, z);
    punta.rotation.z = giro;
  } };
}

/** El cofre: base con dientes, tapa con dientes, el ojo dentro y la lengua fuera. `solo` es sin patas ni brazos. */
export function cofre(padre: THREE.Object3D, p: Arca, solo = false) {
  const g = grupo(padre);
  const cuerpo = grupo(g);
  pon(cuerpo, caja(1.15, 0.52, 0.8), p.madera, 0, 0.27);
  for (const y of [0.17, 0.35]) pon(cuerpo, caja(1.16, 0.016, 0.81, 0.005), p.oscura, 0, y);
  for (const s of [-1, 1]) {
    pon(cuerpo, caja(0.13, 0.545, 0.83), p.oro, 0.4 * s, 0.27);
    for (const y of [0.1, 0.42]) pon(cuerpo, esfera(0.026), p.hierro, 0.4 * s, y, 0.42);
    pon(cuerpo, new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), p.hierro, 0.6 * s, 0.33);
  }
  brillo(cuerpo, new THREE.BoxGeometry(1.03, 0.02, 0.68), p.encia, 0, 0.53);
  // Lo que se tragó: monedas y una perla
  const oro = grupo(cuerpo);
  for (let i = 0; i < 9; i++) pon(oro, cil(0.075, 0.075, 0.022, 14), p.oro, -0.4 + (i % 5) * 0.2, 0.55 + (i % 3) * 0.02, -0.12 + (i % 4) * 0.1).rotation.set(i, 0, i * 0.7);
  const tapa = grupo(cuerpo, 0, 0.53, -0.4);
  const curva = new THREE.CylinderGeometry(0.4, 0.4, 1.15, 26, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.85, 1);
  pon(tapa, curva, p.madera, 0, 0.03, 0.4);
  for (const s of [-1, 1]) pon(tapa, new THREE.CylinderGeometry(0.42, 0.42, 0.13, 26, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.86, 1), p.oro, 0.4 * s, 0.03, 0.4);
  pon(tapa, caja(1.16, 0.06, 0.82), p.oscura, 0, 0.03, 0.4);
  brillo(tapa, new THREE.BoxGeometry(1.03, 0.02, 0.68), p.encia, 0, -0.005, 0.4);
  const cierre = grupo(tapa, 0, 0, 0.82);
  pon(cierre, caja(0.2, 0.26, 0.05), p.oro, 0, 0);
  brillo(cierre, new THREE.CircleGeometry(0.03, 14), 0x14080c, 0, 0.02, 0.028);
  brillo(cierre, new THREE.PlaneGeometry(0.022, 0.08), 0x14080c, 0, -0.03, 0.028);
  // Dientes desiguales, delante y a los lados
  const abajo = grupo(cuerpo, 0, 0.52, 0);
  const arriba = grupo(tapa, 0, 0, 0.4);
  for (let i = 0; i < 8; i++) {
    const x = -0.49 + i * 0.14;
    const h = [0.26, 0.13, 0.17, 0.12, 0.15, 0.13, 0.17, 0.26][i];
    pon(arriba, cono(0.062, h).rotateX(Math.PI), p.diente, x, -h / 2, 0.36).rotation.z = Math.sin(i * 5) * 0.12;
    if (i < 7) pon(abajo, cono(0.058, h * 0.85), p.diente, x + 0.07, h * 0.42, 0.34).rotation.z = Math.sin(i * 3) * 0.12;
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    pon(arriba, cono(0.055, 0.15).rotateX(Math.PI), p.diente, 0.53 * s, -0.07, 0.18 - i * 0.18);
    pon(abajo, cono(0.05, 0.13), p.diente, 0.51 * s, 0.06, 0.09 - i * 0.18);
  }
  const ojo = ojazo(cuerpo, 0.19, p.ojo, 0, 0.72, -0.02);
  const larga = lengua(cuerpo, p.lengua, 7, 0.11);
  // Patas de garra y brazos flacos
  const patas = solo ? [] : [[-0.4, 0.26], [0.4, 0.26], [-0.4, -0.26], [0.4, -0.26]].map(([x, z]) => {
    const a = grupo(g, x, 0.36, z);
    pon(a, new THREE.CapsuleGeometry(0.075, 0.16, 6, 12), p.pata, 0, -0.13);
    pon(a, esfera(0.12, 1, 0.6, 1.25), p.pata, 0, -0.3, 0.05);
    for (const s of [-1, 0, 1]) pon(a, cono(0.032, 0.1, 7).rotateX(Math.PI / 2), p.diente, s * 0.065, -0.32, 0.2);
    return a;
  });
  const brazos = solo ? [] : [-1, 1].map((s) => {
    const a = grupo(cuerpo, 0.56 * s, 0.56, 0.02);
    pon(a, new THREE.CapsuleGeometry(0.048, 0.32, 6, 12), p.pata, 0, -0.2);
    const codo = grupo(a, 0, -0.4, 0);
    pon(codo, esfera(0.062), p.pata);
    pon(codo, new THREE.CapsuleGeometry(0.042, 0.28, 6, 12), p.pata, 0, -0.18);
    const mano = grupo(codo, 0, -0.37, 0);
    pon(mano, esfera(0.085, 1, 0.9, 0.8), p.pata);
    for (let i = -1; i <= 1; i++) pon(mano, cono(0.03, 0.17, 7).rotateX(Math.PI), p.diente, i * 0.055, -0.13, 0.02).rotation.z = i * 0.25;
    return { a, codo, s };
  });
  return { g, cuerpo, tapa, brazos, patas, ojo, mueve(t: number, m: { abre?: number; saca?: number; anda?: number; mete?: number; mira?: number; guino?: boolean } = {}) {
    // `mete` guarda patas y brazos: con 1 es un cofre cualquiera
    const { abre = 0.4, saca = 0, anda = 0, mete = solo ? 1 : 0, mira = 0, guino = false } = m;
    tapa.rotation.x = -abre;
    cuerpo.position.y = 0.36 * (1 - mete) + Math.abs(Math.sin(t * 11)) * 0.07 * anda;
    cuerpo.rotation.z = Math.sin(t * 11) * 0.06 * anda;
    const ve = Math.min(1, Math.max(0, (abre - 0.12) * 4));
    ojo.g.visible = ve > 0.02;
    ojo.g.scale.set(1, guino || Math.sin(t * 1.7) > 0.985 ? 0.08 : ve, 1);
    ojo.g.position.y = 0.6 + Math.min(0.2, abre * 0.22);
    ojo.g.position.z = Math.min(0.12, abre * 0.15);
    ojo.pupila.position.x = Math.max(-0.06, Math.min(0.06, mira * 0.06)) + Math.sin(t * 0.9) * 0.02;
    oro.visible = abre > 0.15;
    arriba.visible = abajo.visible = abre > 0.05;
    larga.g.visible = saca > 0.05;
    if (saca > 0.05) larga.tiende([0.12, 0.56, 0.2], [0.2 + Math.sin(t * 3) * 0.06, 0.56 - 0.42 * saca, 0.42 + 0.16 * saca], 0.12, t * 6);
    patas.forEach((a, i) => { a.visible = mete < 0.9; a.scale.setScalar(Math.max(0.01, 1 - mete)); a.rotation.x = Math.sin(t * 11 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.75 * anda; });
    brazos.forEach(({ a }) => { a.visible = mete < 0.9; a.scale.setScalar(Math.max(0.01, 1 - mete)); });
  } };
}

/** Lo mismo que hay tirado por el campo, con los pies en y = 0: caja, barril y cubo. */
export function imitacion(padre: THREE.Object3D, tipo: number) {
  const g = grupo(padre);
  const alto = [0.33, 0.45, 0.23][tipo];
  const parte = (geo: THREE.BufferGeometry, c: number, y = 0) => { const m = new THREE.Mesh(geo, dibujo(c)); m.position.y = alto + y; m.castShadow = m.receiveShadow = true; g.add(m); };
  if (tipo === 0) {
    parte(new RoundedBoxGeometry(0.72, 0.66, 0.7, 2, 0.02), 0xc49a63);
    parte(new RoundedBoxGeometry(0.14, 0.675, 0.715, 1, 0.01), 0xe6cf9c);
  } else if (tipo === 1) {
    parte(new THREE.LatheGeometry([[0, -0.45], [0.28, -0.45], [0.34, 0], [0.28, 0.45], [0, 0.45]].map(([a, b]) => new THREE.Vector2(a, b)), 24), 0x8a5a34);
    for (const y of [-0.27, 0.27]) parte(cil(0.325, 0.325, 0.06, 24), 0x59606c, y);
  } else {
    parte(cil(0.25, 0.19, 0.46, 20), 0x4f8fb0);
    parte(new THREE.TorusGeometry(0.25, 0.022, 8, 24).rotateX(Math.PI / 2), 0xd5dae2, 0.23);
  }
  // Una rendija con dos ojos que se abre de vez en cuando
  const ojos = grupo(g, 0, alto + 0.08, [0.37, 0.35, 0.26][tipo]);
  brillo(ojos, new THREE.PlaneGeometry(0.34, 0.1), 0x14080c);
  for (const s of [-1, 1]) brillo(ojos, new THREE.CircleGeometry(0.036, 14), 0xffd23f, 0.08 * s, 0, 0.006);
  return { g, ojos };
}

const mat4 = new THREE.Matrix4();
/** Fila de dientes de lado a lado, con las puntas hacia arriba (o hacia abajo). */
export function dentadura(padre: THREE.Object3D, p: Arca, n: number, ancho: number, r: number, alto: number, abajo = false) {
  const g = grupo(padre);
  const geo = cono(r, alto, 10).translate(0, alto / 2, 0);
  if (abajo) geo.rotateX(Math.PI);
  const dos = [new THREE.InstancedMesh(geo, dibujo(p.diente), n), new THREE.InstancedMesh(geo, tinta, n)];
  const encias = new THREE.InstancedMesh(esfera(r * 1.15, 1, 0.55, 1), dibujo(p.lengua), n);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * ancho;
    const e = 0.75 + Math.abs(Math.sin(i * 2.3)) * 0.5;
    mat4.makeScale(1, e, 1).setPosition(x, 0, 0);
    dos.forEach((m) => m.setMatrixAt(i, mat4));
    encias.setMatrixAt(i, mat4.makeTranslation(x, 0, 0));
  }
  for (const m of [...dos, encias]) { m.frustumCulled = false; g.add(m); }
  return g;
}

/** La boca gigante del fondo: labios, dientes arriba y abajo y dos ojos encima. Centro en el origen. */
export function bocaza(padre: THREE.Object3D, p: Arca) {
  const g = grupo(padre);
  const labios = grupo(g);
  brillo(labios, new THREE.CircleGeometry(1, 60).scale(9.5, 3.4, 1), 0x1c0610);
  brillo(labios, new THREE.CircleGeometry(1, 50).scale(5.2, 1.7, 1), p.encia, 0, -1.2, 0.02);
  pon(labios, new THREE.TorusGeometry(1, 0.055, 12, 70).scale(9.6, 3.5, 7), p.lengua);
  for (let i = 0; i < 17; i++) {
    const x = -8 + i;
    const y = 3.4 * Math.sqrt(1 - (x / 9.5) ** 2);
    const h = 1 + Math.abs(Math.sin(i * 1.9)) * 0.7;
    pon(labios, cono(0.42, h, 10).rotateX(Math.PI), p.diente, x, y - h / 2 + 0.1, 0.25);
    pon(labios, cono(0.4, h * 0.8, 10), p.diente, x + 0.4, -y + h * 0.4 - 0.05, 0.25);
  }
  const ojos = [-1, 1].map((s) => {
    const o = ojazo(g, 1.35, p.ojo, 4.6 * s, 5.1, 0);
    // Párpados de tablas de madera con remaches de oro
    const ceja = pon(o.g, caja(3.1, 0.55, 0.5, 0.06), p.madera, 0, 1.25, 0.6);
    ceja.rotation.z = -0.28 * s;
    for (const x of [-1.2, 1.2]) pon(ceja, esfera(0.13), p.oro, x, 0, 0.27);
    return o;
  });
  return { g, labios, ojos };
}

/** Lo que hay dentro del cofre: oscuridad, montañas de oro, ojos en lo negro y muelas arriba y abajo. */
export function tripas(padre: THREE.Object3D, p: Arca) {
  const g = grupo(padre);
  brillo(g, new THREE.PlaneGeometry(90, 60), 0x160611, 0, 0, -6);
  brillo(g, new THREE.CircleGeometry(9, 48), 0x4a1024, 0, 2.5, -5.9);
  brillo(g, new THREE.CircleGeometry(6, 48), 0x7a1c34, 0, 2.5, -5.8);
  // Costillas de tablones
  for (let i = -5; i <= 5; i++) { const c = pon(g, new THREE.TorusGeometry(7.5, 0.28, 10, 40, Math.PI), i % 2 ? p.madera : p.oscura, i * 2.6, 0, -4.8); c.rotation.y = Math.PI / 2 - i * 0.05; c.scale.set(0.5, 1, 1); }
  const ojos = Array.from({ length: 14 }, (_, i) => ojazo(g, 0.2 + (i % 3) * 0.09, i % 4 ? p.ojo : 0xff5a3a, -9 + ((i * 5.3) % 18), 3.4 + ((i * 2.7) % 4.6), -4.4 + (i % 3) * 0.4));
  // Montañas de tesoros
  const [monedas, borde] = [new THREE.InstancedMesh(cil(0.2, 0.2, 0.05, 14), dibujo(p.oro), 170), new THREE.InstancedMesh(cil(0.2, 0.2, 0.05, 14), tinta, 170)];
  const giro = new THREE.Quaternion();
  for (let i = 0; i < 170; i++) {
    const cx = [-7, -3.4, 3.6, 7.4, 0][i % 5];
    const an = i * 2.4;
    const r = Math.sqrt((i % 34) / 34) * 2.4;
    mat4.compose(new THREE.Vector3(cx + Math.cos(an) * r, 0.05 + (2.4 - r) * 0.72, -2.6 + Math.sin(an) * r * 0.5), giro.setFromEuler(new THREE.Euler(Math.sin(i) * 0.9, 0, Math.cos(i * 1.7) * 0.9)), new THREE.Vector3(1, 1, 1));
    monedas.setMatrixAt(i, mat4);
    borde.setMatrixAt(i, mat4);
  }
  for (const m of [monedas, borde]) { m.frustumCulled = false; g.add(m); }
  for (const x of [-7, -3.4, 3.6, 7.4, 0]) pon(g, cono(2.2, 1.6, 20), p.oro, x, 0.7, -2.7);
  const gemas = [0x3fe0ff, 0xff4f8a, 0x6fe36a, 0xb06aff];
  for (let i = 0; i < 12; i++) brillo(g, new THREE.OctahedronGeometry(0.2 + (i % 3) * 0.06), gemas[i % 4], -8 + i * 1.45, 0.6 + ((i * 1.3) % 1.4), -1.5).rotation.set(i, i, 0);
  pon(g, caja(40, 0.8, 6, 0.1), p.encia, 0, -0.45, -1);
  // Muelas de arriba y de abajo
  const abajo = dentadura(g, p, 9, 9, 0.44, 1.1);
  const arriba = dentadura(g, p, 9, 9, 0.44, 1.2, true);
  return { g, mueve(t: number, cierra: number) {
    abajo.position.set(0, -0.1 + cierra * 0.35, 0.5);
    arriba.position.set(0, 4.9 - cierra * 2.6, 0.5);
    ojos.forEach((o, i) => { o.g.scale.y = Math.sin(t * 1.6 + i * 1.3) > 0.93 ? 0.08 : 1; o.pupila.position.x = Math.sin(t * 0.8 + i) * 0.04; });
  } };
}
