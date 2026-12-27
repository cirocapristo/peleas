/** Cosas de jefe final: espadón, corona, trono, esbirros. Las usan el cuerpo, los efectos, la arena y la mascota. */
import * as THREE from 'three';
import { llama } from './llama';
import { esfera, pon } from './monstruo';

const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

/** Espadón con el puño en el origen y la hoja hacia +y (mide 1,9). */
export function espadon(padre: THREE.Object3D, hoja: number, oro: number, grieta: number) {
  const g = grupo(padre);
  const f = new THREE.Shape([[-0.13, 0], [-0.17, 0.5], [-0.12, 0.62], [-0.18, 0.95], [-0.15, 1.45], [0, 1.78], [0.15, 1.45], [0.18, 1.02], [0.12, 0.72], [0.17, 0.5], [0.13, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0.14, -0.025), hoja);
  for (const z of [-0.052, 0.052]) [[0, 0.35, 0.2], [0.03, 0.62, -0.25], [-0.02, 0.9, 0.22], [0.02, 1.2, -0.16], [0, 1.47, 0.08]].forEach(([x, y, r]) => { brillo(g, caja(0.035, 0.31, 0.012), grieta, x, y + 0.1, z).rotation.z = r; });
  pon(g, caja(0.62, 0.1, 0.13), oro, 0, 0.1);
  for (const s of [-1, 1]) pon(g, cono(0.07, 0.24), oro, 0.33 * s, 0.17).rotation.z = -0.5 * s;
  pon(g, esfera(0.08), grieta, 0, 0.1, 0.06);
  pon(g, new THREE.CylinderGeometry(0.035, 0.04, 0.34, 10), 0x4a2f26, 0, -0.1);
  pon(g, esfera(0.065), oro, 0, -0.29);
  return g;
}

/** Corona de radio r; el fuego sale de dentro. */
export function corona(padre: THREE.Object3D, oro: number, joya: number, fuego: number, r = 0.22) {
  const g = grupo(padre);
  const banda = pon(g, new THREE.CylinderGeometry(r * 1.06, r * 0.98, r * 0.45, 26, 1, true), oro);
  banda.material = (banda.material as THREE.Material).clone();
  (banda.material as THREE.Material).side = THREE.DoubleSide;
  for (let i = 0; i < 7; i++) {
    const an = (i / 7) * Math.PI * 2;
    pon(g, cono(r * 0.2, r * (i % 2 ? 0.7 : 1), 6), oro, Math.sin(an) * r, r * 0.55, Math.cos(an) * r).rotation.set(Math.cos(an) * 0.2, 0, -Math.sin(an) * 0.2);
    pon(g, esfera(r * 0.11), joya, Math.sin(an) * r * 1.05, 0, Math.cos(an) * r * 1.05);
  }
  const fuegos = [[0, 0, 1], [0.45, 0.2, 0.62], [-0.45, -0.1, 0.62], [0, -0.45, 0.6]].map(([x, z, e]) => llama(g, fuego, r * 0.52 * e, x * r, 0, z * r));
  return { g, fuegos };
}

/** Trono con la base en y = 0 y el asiento a 0,62. */
export function trono(padre: THREE.Object3D, piedra: number, oro: number, tela: number, hueso: number) {
  const g = grupo(padre);
  pon(g, caja(1.35, 0.55, 1), piedra, 0, 0.27, 0);
  pon(g, caja(0.95, 0.12, 0.85), tela, 0, 0.58, 0.05);
  pon(g, caja(1.2, 2.1, 0.22), piedra, 0, 1.5, -0.45);
  pon(g, caja(0.85, 1.5, 0.08), tela, 0, 1.45, -0.32);
  for (const s of [-1, 1]) {
    pon(g, caja(0.2, 0.5, 0.9), piedra, 0.62 * s, 0.8, 0.02);
    // Calaveras en los brazos y pinchos en el respaldo
    pon(g, esfera(0.15, 1, 1, 1.1), hueso, 0.62 * s, 1.13, 0.4);
    for (const k of [-1, 1]) brillo(g, esfera(0.035), 0x14101c, 0.62 * s + 0.055 * k, 1.14, 0.55);
    pon(g, cono(0.11, 0.75), oro, 0.52 * s, 2.85, -0.45);
    pon(g, cono(0.09, 0.5), oro, 0.75 * s, 2.3, -0.45).rotation.z = -0.8 * s;
  }
  pon(g, cono(0.15, 1.1), oro, 0, 3, -0.45);
  pon(g, esfera(0.17), 0xff3a24, 0, 2.38, -0.32);
  return g;
}

/** Esbirro: esqueletito con casco y espada. Mira a +z; mide 1,35. */
export function esqueleto(padre: THREE.Object3D, hueso: number, hierro: number, ojo: number) {
  const g = grupo(padre);
  const cuerpo = grupo(g, 0, 0.55, 0);
  pon(cuerpo, new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), hueso, 0, 0.18);
  for (let i = 0; i < 3; i++) pon(cuerpo, new THREE.TorusGeometry(0.15 - i * 0.02, 0.028, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 0.75), hueso, 0, 0.34 - i * 0.09, 0);
  pon(cuerpo, esfera(0.12, 1.1, 0.55, 0.8), hueso);
  const testa = grupo(cuerpo, 0, 0.6, 0);
  pon(testa, esfera(0.2, 1, 0.95, 1), hueso);
  pon(testa, caja(0.2, 0.1, 0.16), hueso, 0, -0.17, 0.07);
  for (const s of [-1, 1]) {
    brillo(testa, esfera(0.058), 0x14101c, 0.078 * s, 0, 0.165);
    brillo(testa, esfera(0.025), ojo, 0.078 * s, 0, 0.215);
    pon(testa, cono(0.045, 0.26), 0xe8dcc4, 0.24 * s, 0.16, 0).rotation.z = -0.75 * s;
  }
  for (let i = -1; i <= 1; i++) brillo(testa, caja(0.012, 0.07, 0.01), 0x14101c, i * 0.05, -0.17, 0.155);
  pon(testa, new THREE.SphereGeometry(0.225, 22, 12, 0, Math.PI * 2, 0, 1.45), hierro, 0, 0.03);
  const patas = [-1, 1].map((s) => { const q = grupo(cuerpo, 0.085 * s, -0.04, 0); pon(q, new THREE.CapsuleGeometry(0.034, 0.36, 4, 8), hueso, 0, -0.23); pon(q, esfera(0.065, 0.9, 0.6, 1.6), hueso, 0, -0.47, 0.04); return q; });
  const brazos = [-1, 1].map((s) => { const q = grupo(cuerpo, 0.18 * s, 0.38, 0); pon(q, new THREE.CapsuleGeometry(0.032, 0.32, 4, 8), hueso, 0, -0.18); pon(q, esfera(0.055), hueso, 0, -0.38); return q; });
  const hoja = grupo(brazos[1], 0, -0.38, 0.05);
  hoja.rotation.x = Math.PI / 2 - 0.2;
  pon(hoja, caja(0.075, 0.55, 0.03), hierro, 0, 0.34);
  pon(hoja, caja(0.22, 0.05, 0.06), 0xd9a441, 0, 0.06);
  const mueve = (t: number, corre: boolean, pega: number) => {
    const f = Math.sin(t * 14) * (corre ? 1 : 0.08);
    patas.forEach((q, i) => { q.rotation.x = f * (i ? 0.9 : -0.9); });
    brazos[0].rotation.x = f * 0.8;
    brazos[1].rotation.x = -1 - (pega > 0 ? Math.sin((1 - pega) * Math.PI) * 1.6 - 0.5 : f * 0.2);
    cuerpo.position.y = 0.55 + Math.abs(f) * 0.05;
    testa.rotation.z = Math.sin(t * 9) * 0.12;
  };
  return { g, mueve };
}
