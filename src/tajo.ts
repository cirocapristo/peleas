/** Tajo: la espada viva, su ojo, los cortes y la media máscara. Mira a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { brillo } from './kraken';

const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const cil = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export interface Acero { hoja: number; filo: number; oro: number; piel: number; cuerno: number }

const forma = () => new THREE.Shape([[-0.1, 0], [-0.13, 0.35], [-0.21, 0.42], [-0.15, 0.6], [-0.18, 1.05], [-0.27, 1.14], [-0.17, 1.3], [-0.1, 1.7], [0.16, 2.05], [0.2, 1.5], [0.17, 0.9], [0.15, 0.4], [0.12, 0]].map(([x, y]) => new THREE.Vector2(x, y)));

/** Espada con el puño en el origen y la hoja hacia +y: mide 2,1. El ojo mira con `mira` y parpadea con `abre`. */
export function espada(padre: THREE.Object3D, p: Acero) {
  const g = grupo(padre);
  const hoja = grupo(g, 0, 0.1);
  pon(hoja, new THREE.ExtrudeGeometry(forma(), { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).translate(0, 0, -0.025), p.hoja);
  // El filo encendido, por el lado liso
  const luz = grupo(hoja);
  [[0.135, 0.2, 0.42, 0.04], [0.16, 0.65, 0.52, 0.04], [0.185, 1.2, 0.62, 0.05], [0.185, 1.76, 0.56, -0.06]].forEach(([x, y, l, r]) => { brillo(luz, caja(0.045, l, 0.085), p.filo, x, y, 0).rotation.z = r * -1; });
  for (const z of [-0.045, 0.045]) for (const [x, y, r, l] of [[-0.02, 0.9, 0.5, 0.2], [-0.05, 1.08, -0.6, 0.16], [0.02, 1.4, 0.4, 0.22], [-0.04, 0.22, -0.4, 0.14]]) brillo(hoja, caja(0.022, l, 0.01), p.filo, x, y, z).rotation.z = r;
  // El ojo, por las dos caras
  const ojos = [-1, 1].map((s) => {
    const o = grupo(hoja, 0, 0.6, 0.045 * s);
    o.scale.z = s;
    pon(o, esfera(0.125, 0.95, 1.35, 0.35), p.hoja);
    const bola = grupo(o);
    brillo(bola, esfera(0.1, 0.85, 1.3, 0.4), 0xfff0d0, 0, 0, 0.018);
    const iris = grupo(bola);
    brillo(iris, esfera(0.055, 1, 1.15, 0.4), p.filo, 0, 0, 0.045);
    brillo(iris, esfera(0.03, 0.5, 1.7, 0.4), 0x120a14, 0, 0, 0.06);
    return { bola, iris };
  });
  pon(g, new THREE.TorusGeometry(0.17, 0.045, 8, 22).rotateX(Math.PI / 2).scale(1.25, 1, 0.7), p.oro, 0, 0.08);
  for (const s of [-1, 1]) pon(g, cono(0.045, 0.2), p.oro, 0.24 * s, 0.14).rotation.z = -0.7 * s;
  pon(g, cil(0.04, 0.045, 0.42, 10), 0x7a1c28, 0, -0.14);
  for (let i = 0; i < 4; i++) pon(g, new THREE.TorusGeometry(0.045, 0.012, 6, 12).rotateX(Math.PI / 2 + 0.4), 0xf2e6d0, 0, -0.02 - i * 0.085, 0, );
  pon(g, esfera(0.06), p.oro, 0, -0.37);
  return { g, hoja, mira(x: number, y: number, abre = 1) { ojos.forEach((o) => { o.iris.position.set(x * 0.03, y * 0.045, 0); o.bola.scale.y = Math.max(0.05, abre); }); }, crece(k: number) { hoja.scale.set(1 + k * 0.35, 1 + k * 0.5, 1); luz.scale.set(1 + k * 0.15, 1, 1 + k * 1.2); } };
}

/** Media luna de un tajo de radio 1, abierta hacia +x. */
export function mediaLuna(padre: THREE.Object3D, p: Acero) {
  const g = grupo(padre);
  const f = (r: number, grosor: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, -1.35, 1.35, false); s.absarc(-grosor, 0, r * 0.93, 1.25, -1.25, true); return new THREE.ShapeGeometry(s, 30); };
  const a = brillo(g, f(1, 0.24), p.filo, 0, 0, 0, 0.75);
  const b = brillo(g, f(0.98, 0.12), 0xffffff, 0.01, 0, 0.02, 0.95);
  return { g, opaco(o: number) { for (const [m, k] of [[a, 0.75], [b, 0.95]] as const) (m.material as THREE.MeshBasicMaterial).opacity = o * k; } };
}

/** Corte que se queda en el aire: 1,7 de largo, a lo largo de +y. */
export function raja(padre: THREE.Object3D, p: Acero) {
  const g = grupo(padre);
  const f = (a: number, l: number) => new THREE.ShapeGeometry(new THREE.Shape([[0, -l], [a, 0], [0, l], [-a, 0]].map(([x, y]) => new THREE.Vector2(x, y))));
  brillo(g, f(0.13, 0.98), p.filo, 0, 0, 0, 0.55);
  brillo(g, f(0.065, 0.86), 0x0c0610, 0, 0, 0.01);
  return g;
}

/** Media máscara de demonio, rota por un lado. */
export function mascaraRota(padre: THREE.Object3D, p: Acero, r = 0.21) {
  const g = grupo(padre);
  pon(g, new THREE.SphereGeometry(r * 1.08, 20, 14, Math.PI * 0.5, Math.PI * 0.62, 1.05, 1.35), p.cuerno);
  for (const [x, y, a] of [[0.35, -0.5, 0.2], [0.68, -0.42, 0.5]]) pon(g, cono(r * 0.1, r * 0.42, 6), 0xffffff, x * r, y * r, r * 0.86).rotation.z = -a;
  brillo(g, caja(r * 0.9, r * 0.07, r * 0.05), p.filo, r * 0.45, -r * 0.62, r * 0.93).rotation.z = 0.12;
  return g;
}
