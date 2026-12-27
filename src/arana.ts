/** Doña Araña: patas, paraguas, telas, capullos y su forma de verdad. Mira a +z. */
import * as THREE from 'three';
import { dibujo } from './muneco';
import { esfera, pon } from './monstruo';

export interface Seda { negro: number; morado: number; piel: number; ojos: number; seda: number; oro: number }
const cil = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const cono = (r: number, h: number, n = 10) => new THREE.ConeGeometry(r, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
type P3 = [number, number, number];
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Pata de dos tramos con la rodilla en alto: se le dice de dónde sale y dónde pisa. */
export function pata(padre: THREE.Object3D, p: Seda, r = 0.06) {
  const g = grupo(padre);
  const tramos = [cil(r * 0.8, r, 1), cil(r * 0.85, r * 0.12, 1)].map((geo, i) => pon(g, geo.rotateX(i ? Math.PI : 0), p.negro));
  const rodilla = pon(g, esfera(r * 1.35), p.morado);
  const liga = pon(g, cil(r * 1.12, r * 1.02, 1), p.morado);
  const [a, b, k, d] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  const tiende = (m: THREE.Mesh, de: THREE.Vector3, hasta: THREE.Vector3, corto = 1) => {
    d.subVectors(hasta, de);
    const largo = Math.max(0.01, d.length());
    m.position.copy(de).addScaledVector(d, 0.5);
    m.scale.set(1, largo * corto, 1);
    m.quaternion.setFromUnitVectors(ARRIBA, d.divideScalar(largo));
  };
  return { g, pisa(de: P3, hasta: P3, alto = 0.6) {
    a.set(...de);
    b.set(...hasta);
    k.lerpVectors(a, b, 0.45).y = Math.max(a.y, b.y) + alto;
    tiende(tramos[0], a, k);
    // El segundo tramo acaba en punta: la punta es su lado de arriba
    tiende(tramos[1], k, b);
    tiende(liga, k, b, 0.16);
    liga.position.lerpVectors(k, b, 0.3);
    rodilla.position.copy(k);
  } };
}

/** Paraguas de encaje: el mango en el origen y la punta hacia +y. */
export function paraguas(padre: THREE.Object3D, p: Seda) {
  const g = grupo(padre);
  pon(g, cil(0.018, 0.018, 1.05, 10), p.oro, 0, 0.42);
  pon(g, new THREE.TorusGeometry(0.065, 0.02, 8, 16, Math.PI).rotateZ(Math.PI), p.oro, 0.065, -0.1);
  pon(g, cono(0.03, 0.16, 8), p.oro, 0, 1.02);
  const copa = grupo(g, 0, 0.95, 0);
  for (let i = 0; i < 8; i++) {
    const gajo = new THREE.SphereGeometry(0.72, 5, 8, (i * Math.PI) / 4, Math.PI / 4, 0, 1.25).scale(1, 0.62, 1).translate(0, -0.45, 0);
    const m = pon(copa, gajo, i % 2 ? p.morado : p.negro);
    m.material = (m.material as THREE.Material).clone();
    (m.material as THREE.Material).side = THREE.DoubleSide;
    for (let j = 0; j < 3; j++) { const an = ((i + j / 3) * Math.PI) / 4; pon(copa, esfera(0.045, 1, 0.7, 1), p.seda, Math.cos(an) * 0.69, -0.32, Math.sin(an) * 0.69); }
  }
  return { g, abre(k: number) { copa.scale.set(0.13 + 0.87 * k, 1.9 - 0.9 * k, 0.13 + 0.87 * k); } };
}

/** Telaraña plana: radios y vueltas combadas, todo en una sola malla. */
export function geoTela(R: number, radios: number, vueltas: number, w: number) {
  const v: number[] = [];
  const raya = (a: number[], b: number[], g = w) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / l) * g, (dx / l) * g];
    v.push(a[0] + nx, a[1] + ny, 0, a[0] - nx, a[1] - ny, 0, b[0] + nx, b[1] + ny, 0, b[0] + nx, b[1] + ny, 0, a[0] - nx, a[1] - ny, 0, b[0] - nx, b[1] - ny, 0);
  };
  const an = (i: number) => ((i % radios) / radios) * Math.PI * 2 + Math.sin((i % radios) * 2.3) * 0.12;
  const en = (i: number, r: number) => [Math.cos(an(i)) * r, Math.sin(an(i)) * r];
  for (let i = 0; i < radios; i++) {
    raya([0, 0], en(i, R), w * 1.4);
    for (let j = 1; j <= vueltas; j++) {
      const r = (R * j) / (vueltas + 0.4) * (1 + Math.sin(i * 1.7 + j) * 0.03);
      const [a, b] = [en(i, r), en(i + 1, r)];
      const c = [((a[0] + b[0]) / 2) * 0.88, ((a[1] + b[1]) / 2) * 0.88];
      raya(a, c);
      raya(c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return geo;
}

/** Capullo colgado boca abajo: asoman las botas por arriba y dos ojos por abajo. Centro en el origen. */
export function capullo(padre: THREE.Object3D, p: Seda) {
  const g = grupo(padre);
  pon(g, new THREE.LatheGeometry([[0.001, -0.88], [0.2, -0.84], [0.36, -0.62], [0.43, -0.25], [0.42, 0.15], [0.32, 0.55], [0.17, 0.82], [0.001, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 22), p.seda);
  for (let i = 0; i < 9; i++) {
    const y = -0.68 + i * 0.165;
    const r = 0.445 * Math.sqrt(Math.max(0.1, 1 - (y / 0.98) ** 2));
    const v = pon(g, new THREE.TorusGeometry(r, 0.03, 6, 26).rotateX(Math.PI / 2), 0xd8d0ea, 0, y);
    v.rotation.set(Math.sin(i * 2.1) * 0.25, 0, Math.cos(i * 1.7) * 0.28);
  }
  brillo(g, new THREE.SphereGeometry(1, 20, 14).scale(0.3, 0.11, 0.12), 0x1a1226, 0, -0.42, 0.33);
  const ojos = [-1, 1].map((s) => {
    const o = grupo(g, 0.12 * s, -0.42, 0.42);
    brillo(o, esfera(0.075, 1, 1, 0.5), 0xffffff);
    brillo(o, esfera(0.035, 1, 1, 0.5), 0x14101c, 0, -0.015, 0.035);
    return o;
  });
  const botas = [-1, 1].map((s) => { const b = pon(g, esfera(0.13, 0.9, 0.75, 1.5), 0x444444, 0.13 * s, 0.9, 0.06); b.rotation.z = 0.2 * s; return b; });
  const hilo = brillo(g, cil(0.018, 0.018, 9, 6), p.seda, 0, 5.3);
  let de = '';
  return { g, hilo, viste(id: string, color: number) { if (id !== de) { de = id; botas.forEach((b) => { b.material = dibujo(color); }); } }, mueve(t: number, brio = 1) {
    g.scale.set(1 + Math.sin(t * 19) * 0.05 * brio, 1 + Math.cos(t * 23) * 0.03 * brio, 1 + Math.sin(t * 19) * 0.05 * brio);
    ojos.forEach((o) => { o.scale.y = Math.sin(t * 4) > 0.93 ? 0.1 : 1; });
  } };
}

/** Su forma de verdad: ocho patas, ocho ojos y el moño puesto. Unos 5 de ancho, con los pies en y = 0. */
export function aranaza(padre: THREE.Object3D, p: Seda) {
  const g = grupo(padre);
  const cuerpo = grupo(g, 0, 1.75, 0);
  // Barriga con su reloj de arena y rayas de encaje
  const barriga = grupo(cuerpo, 0, 0.55, -1.15);
  pon(barriga, esfera(1.05, 1, 0.92, 1.15), p.negro);
  for (let i = 0; i < 4; i++) pon(barriga, new THREE.TorusGeometry(1.03 * Math.sqrt(1 - (0.2 + i * 0.2) ** 2 * 0.9), 0.05, 8, 40), p.morado, 0, 0.03, -0.2 - i * 0.24);
  for (const s of [-1, 1]) brillo(barriga, cono(0.2, 0.34, 4).rotateX(s > 0 ? Math.PI : 0), p.ojos, 0, 0.5 + 0.15 * s, 0.98).rotation.x = -0.5;
  pon(cuerpo, esfera(0.62, 1, 0.85, 1.05), p.negro, 0, 0.1, 0.05);
  // Cuello de encaje y collar de perlas
  for (let i = 0; i < 14; i++) { const an = (i / 14) * Math.PI * 2; pon(cuerpo, esfera(0.12, 1, 0.45, 1), p.seda, Math.cos(an) * 0.5, 0.12 + Math.sin(an) * 0.42, 0.5); }
  const cabeza = grupo(cuerpo, 0, 0.12, 0.85);
  pon(cabeza, esfera(0.56, 1, 0.92, 0.85), p.piel);
  pon(cabeza, new THREE.SphereGeometry(0.6, 26, 14, 0, Math.PI * 2, 0, 1.35).scale(1, 0.95, 0.9), p.negro, 0, 0.05, -0.08).rotation.x = -0.42;
  const mono = grupo(cabeza, 0, 0.66, -0.2);
  pon(mono, esfera(0.3, 1, 0.9, 1), p.negro);
  pon(mono, new THREE.TorusGeometry(0.2, 0.05, 8, 22).rotateX(Math.PI / 2), p.morado, 0, -0.18);
  for (const s of [-1, 1]) { const a = grupo(mono); a.rotation.z = 0.75 * s; pon(a, cil(0.02, 0.02, 1, 8), p.oro); pon(a, esfera(0.06), p.oro, 0, 0.5); }
  const ojos = [[0.19, 0.0, 0.13], [0.38, 0.1, 0.085], [0.12, 0.23, 0.075], [0.29, 0.27, 0.06]].flatMap(([x, y, r]) => [-1, 1].map((s) => {
    const o = grupo(cabeza, x * s, y, 0.5 * Math.sqrt(1 - (x / 0.6) ** 2 - (y / 0.62) ** 2));
    brillo(o, esfera(r, 1, 1, 0.55), p.ojos);
    brillo(o, esfera(r * 0.4, 0.6, 1.5, 0.5), 0x1a0410, 0, 0, r * 0.45);
    brillo(o, esfera(r * 0.2), 0xffffff, r * 0.3, r * 0.4, r * 0.5);
    return o;
  }));
  // Boca de oreja a oreja, con labios pintados y dos colmillos que gotean
  const boca = grupo(cabeza, 0, -0.2, 0.44);
  brillo(boca, new THREE.SphereGeometry(1, 22, 14).scale(0.27, 0.1, 0.05), 0x24040f);
  pon(boca, new THREE.TorusGeometry(0.27, 0.03, 8, 26, Math.PI).rotateZ(Math.PI).scale(1, 0.5, 1), p.ojos, 0, 0.02, 0.02);
  const colmillos = [-1, 1].map((s) => {
    const c = grupo(boca, 0.15 * s, 0, 0.05);
    pon(c, cono(0.065, 0.42, 12).rotateX(Math.PI), 0xfff6e0, 0, -0.18).rotation.z = -0.12 * s;
    brillo(c, esfera(0.035, 1, 1.4, 1), 0x8fe36a, 0, -0.42);
    return c;
  });
  const patas = Array.from({ length: 8 }, (_, i) => ({ ...pata(g, p, 0.13), s: i % 2 ? 1 : -1, k: Math.floor(i / 2), i }));
  return { g, cuerpo, cabeza, mueve(t: number, m: { anda?: number; abre?: number; alza?: number; encoge?: number } = {}) {
    const { anda = 0, abre = 0, alza = 0, encoge = 0 } = m;
    cuerpo.position.y = 1.75 + Math.sin(t * 3) * 0.05 + alza * 0.5;
    cuerpo.rotation.x = -alza * 0.45;
    barriga.scale.setScalar(1 + Math.sin(t * 2.4) * 0.03);
    boca.scale.set(1 + abre * 0.25, 1 + abre * 2.4, 1);
    colmillos.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * abre * 0.5; c.scale.y = 1 / (1 + abre * 1.2); });
    ojos.forEach((o, i) => { o.scale.y = Math.sin(t * 1.3 + i * 0.7) > 0.985 ? 0.1 : 1; });
    patas.forEach(({ pisa, s, k, i }) => {
      const f = t * 11 + (i % 4 < 2 ? 0 : Math.PI) + k * 0.6;
      const paso = Math.max(0, Math.sin(f)) * 0.45 * anda;
      const de: P3 = [0.42 * s, cuerpo.position.y + 0.05, 0.4 - k * 0.27];
      const ancho = ([1.75, 2.45, 2.5, 1.9][k] + Math.cos(f) * 0.25 * anda) * (1 - encoge * 0.65);
      const z = [1.5, 0.55, -0.6, -1.6][k] * (1 - encoge * 0.5);
      // Las dos de delante se levantan para atacar
      const sube = k === 0 ? alza : 0;
      pisa(de, [ancho * s * (1 - sube * 0.35), paso + sube * 3 + encoge * 0.7, z + sube * 0.7], 0.95 - sube * 0.4 + encoge * 0.4);
    });
  } };
}
