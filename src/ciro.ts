/** Lo de Ciro: mando dorado, corona, mano gigante, trono y letrero. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { brillo } from './kraken';

const cono = (r: number, h: number, n = 14) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 22) => new THREE.CylinderGeometry(a, b, h, n);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const aro = (r: number, g: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, g, 10, 34, arco);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export interface Realeza { abrigo: number; oro: number; luz: number; forro: number; punta: number; piel: number; pelo: number; aura: number }
export const BOTONES = [0x4be06a, 0xff4a5e, 0x3f9bff, 0xffd23f];

/** Mando de oro, de 1,5 de ancho, plano y de cara a +z. */
export function mandoDorado(padre: THREE.Object3D, p: Realeza) {
  const g = grupo(padre);
  const f = new THREE.Shape();
  f.moveTo(-0.4, 0.32);
  f.quadraticCurveTo(0, 0.4, 0.4, 0.32);
  f.bezierCurveTo(0.72, 0.36, 0.86, -0.1, 0.8, -0.42);
  f.bezierCurveTo(0.76, -0.66, 0.5, -0.56, 0.36, -0.2);
  f.quadraticCurveTo(0, -0.1, -0.36, -0.2);
  f.bezierCurveTo(-0.5, -0.56, -0.76, -0.66, -0.8, -0.42);
  f.bezierCurveTo(-0.86, -0.1, -0.72, 0.36, -0.4, 0.32);
  pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.08), p.oro);
  for (const [w, h] of [[0.28, 0.09], [0.09, 0.28]]) pon(g, caja(w, h, 0.08), 0x221c3a, -0.5, 0.1, 0.16);
  BOTONES.forEach((c, i) => brillo(g, cil(0.06, 0.06, 0.07, 18).rotateX(Math.PI / 2), c, 0.5 + [0, 0.12, -0.12, 0][i], 0.1 + [-0.12, 0, 0, 0.12][i], 0.16));
  for (const s of [-1, 1]) { pon(g, cil(0.12, 0.13, 0.08).rotateX(Math.PI / 2), 0x221c3a, 0.23 * s, -0.09, 0.16); pon(g, esfera(0.09, 1, 1, 0.5), p.abrigo, 0.23 * s, -0.09, 0.22); }
  brillo(g, new THREE.OctahedronGeometry(0.09).scale(1, 1.2, 0.5), p.luz, 0, 0.17, 0.15);
  return g;
}

/** Corona fina de siete puntas con joyas que flota; radio 0,2. */
export function coronaReal(padre: THREE.Object3D, p: Realeza) {
  const g = grupo(padre);
  for (const y of [-0.03, 0.045]) pon(g, aro(0.17, 0.016).rotateX(Math.PI / 2), p.oro, 0, y);
  for (let i = 0; i < 10; i++) {
    const q = grupo(g);
    q.rotation.y = (i * Math.PI) / 5;
    const alto = i === 0 ? 0.24 : i % 2 ? 0.1 : 0.16;
    pon(q, cono(0.036, alto, 4).scale(1, 1, 0.55), p.oro, 0, 0.05 + alto / 2, 0.17);
    pon(q, esfera(0.017), p.oro, 0, 0.055 + alto, 0.17);
    if (i % 2 === 0) brillo(q, new THREE.OctahedronGeometry(i ? 0.026 : 0.042), i ? BOTONES[(i / 2 - 1) % 4] : p.luz, 0, 0.012, 0.187);
  }
  return g;
}

/** Mano enguantada enorme con la palma hacia abajo y la muñeca arriba. `cierra` de 0 a 1. */
export function manaza(padre: THREE.Object3D, p: Realeza) {
  const g = grupo(padre);
  pon(g, esfera(0.85, 1.15, 0.55, 0.9), 0xffffff);
  pon(g, cil(0.75, 0.62, 0.7), p.abrigo, 0, 0.75);
  pon(g, cil(0.92, 0.84, 0.3), p.oro, 0, 1.15);
  brillo(g, new THREE.OctahedronGeometry(0.22), p.luz, 0, 0.75, 0.7);
  pon(g, cil(1.05, 0.85, 7), p.abrigo, 0, 4.7);
  const dedos = [0, 1, 2, 3, 4].map((i) => {
    const an = i === 4 ? Math.PI : -0.75 + i * 0.5;
    const q = grupo(g);
    q.rotation.y = an + Math.PI / 2;
    const a = grupo(q, 0, -0.1, 0.72);
    pon(a, new THREE.CapsuleGeometry(0.22, 0.42, 5, 12), 0xffffff, 0, -0.25);
    const b = grupo(a, 0, -0.55);
    pon(b, new THREE.CapsuleGeometry(0.2, 0.36, 5, 12), 0xffffff, 0, -0.2);
    return [a, b];
  });
  return { g, cierra(k: number) { dedos.forEach(([a, b]) => { a.rotation.x = -0.75 + k * 0.85; b.rotation.x = 0.2 + k * 0.9; }); } };
}

/** Trono de oro y luz, con el asiento a 0,75. */
export function tronoReal(padre: THREE.Object3D, p: Realeza) {
  const g = grupo(padre);
  for (let i = 0; i < 3; i++) pon(g, cil(1.75 - i * 0.3, 1.85 - i * 0.3, 0.12, 36), i % 2 ? p.oro : p.abrigo, 0, 0.06 + i * 0.12);
  pon(g, caja(1.1, 0.4, 0.85), p.abrigo, 0, 0.5, -0.1);
  pon(g, caja(0.95, 0.12, 0.8), p.forro, 0, 0.72, -0.06);
  const r = new THREE.Shape();
  r.moveTo(-0.6, 0); r.lineTo(-0.72, 1.5); r.quadraticCurveTo(-0.35, 1.7, 0, 2.35); r.quadraticCurveTo(0.35, 1.7, 0.72, 1.5); r.lineTo(0.6, 0);
  pon(g, new THREE.ExtrudeGeometry(r, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04 }), p.oro, 0, 0.55, -0.72);
  pon(g, new THREE.ExtrudeGeometry(r, { depth: 0.05, bevelEnabled: false }).scale(0.78, 0.8, 1), p.forro, 0, 0.68, -0.52);
  brillo(g, new THREE.OctahedronGeometry(0.17).scale(1, 1.4, 0.6), p.luz, 0, 2.55, -0.62);
  for (const s of [-1, 1]) { pon(g, caja(0.16, 0.12, 0.85), p.oro, 0.6 * s, 1.02, -0.1); pon(g, cil(0.06, 0.08, 0.36), p.oro, 0.6 * s, 0.82, 0.25); brillo(g, esfera(0.1), BOTONES[s > 0 ? 1 : 2], 0.6 * s, 1.1, 0.33); for (let i = 0; i < 4; i++) brillo(g, cono(0.07, 1 - i * 0.14, 4).scale(1, 1, 0.4), p.luz, (0.85 + i * 0.2) * s, 2 - i * 0.32, -0.8, 0.7).rotation.z = -s * (0.45 + i * 0.22); }
  return g;
}

/** Letrero de dos mitades que se puede partir. */
export function finDelJuego(padre: THREE.Object3D, texto: string, color: string) {
  const g = grupo(padre);
  const l = document.createElement('canvas');
  l.width = 1024;
  l.height = 256;
  const c = l.getContext('2d')!;
  c.font = '900 168px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 34;
  c.strokeStyle = '#140a16';
  c.strokeText(texto, 512, 132, 960);
  c.fillStyle = color;
  c.fillText(texto, 512, 132, 960);
  const m = new THREE.CanvasTexture(l);
  m.colorSpace = THREE.SRGBColorSpace;
  const mitades = [0, 1].map((i) => {
    const geo = new THREE.PlaneGeometry(2.6, 1.3);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 2);
    const x = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: m, transparent: true, depthTest: false }));
    x.renderOrder = 20;
    g.add(x);
    return x;
  });
  return { g, parte(k: number) { mitades.forEach((x, i) => { const s = i ? 1 : -1; x.position.set(s * (1.3 + k * 2.4), -k * k * 2.6, 0); x.rotation.z = -s * k * 1.3; (x.material as THREE.Material).opacity = 1 - k * k; }); } };
}
