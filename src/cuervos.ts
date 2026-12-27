/** Rey Cuervo: cuervos sueltos, bandadas, plumas, corona, cetro y lo que roban. Miran a +x; el rey, a +z. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';

const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
const cap = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 5, 12);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
export interface Plumas { pluma: number; punta: number; pico: number; ojo: number }

/** Ala abierta hacia +z, con sus dedos de pluma. */
const alaGeo = (() => {
  const f = new THREE.Shape([[0.2, 0], [0.26, 0.35], [0.12, 0.72], [0.02, 0.98], [-0.03, 0.74], [-0.13, 0.86], [-0.14, 0.6], [-0.26, 0.66], [-0.22, 0.4], [-0.34, 0.38], [-0.24, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }).rotateX(Math.PI / 2);
})();

/** Cuervo entero: mide 1 de pico a cola. `vuela(t)` bate las alas; `posado()` las recoge. */
export function cuervo(padre: THREE.Object3D, p: Plumas, e = 1) {
  const g = grupo(padre);
  g.scale.setScalar(e);
  pon(g, esfera(0.2, 1.45, 0.9, 0.85), p.pluma);
  pon(g, esfera(0.15, 1.05, 1, 0.95), p.pluma, 0.3, 0.13);
  pon(g, cono(0.075, 0.3).rotateZ(-Math.PI / 2), p.pico, 0.54, 0.1);
  for (const s of [-1, 0, 1]) pon(g, cap(0.045, 0.24).scale(1, 1, 0.5).rotateZ(Math.PI / 2), s ? p.pluma : p.punta, -0.4, 0.03, s * 0.07).rotation.y = -s * 0.35;
  for (const s of [-1, 1]) { brillo(g, esfera(0.042), p.ojo, 0.37, 0.18, 0.1 * s); brillo(g, esfera(0.018), 0x14101c, 0.4, 0.185, 0.125 * s); pon(g, cap(0.014, 0.12), p.pico, -0.02, -0.22, 0.07 * s); }
  const alas = [-1, 1].map((s) => { const a = grupo(g, 0.02, 0.08, 0.08 * s); pon(a, s > 0 ? alaGeo : alaGeo.clone().scale(1, 1, -1).scale(1, -1, 1).rotateX(0), p.pluma).scale.set(1, 1, 1); return a; });
  return {
    g,
    vuela(t: number) { alas.forEach((a, i) => { a.rotation.x = (i ? -1 : 1) * (Math.sin(t) * 0.85 + 0.15); a.scale.set(1, 1, 1); }); },
    posado() { alas.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * 1.35; a.scale.set(1, 1, 0.55); }); },
  };
}

/** Muchos cuervos a la vez, simples: silueta y ojos. */
export function bandada(padre: THREE.Object3D, p: Plumas, n: number) {
  const cuerpo = esfera(0.17, 1.7, 0.85, 0.85);
  const negro = new THREE.MeshBasicMaterial({ color: p.pluma, side: THREE.DoubleSide });
  const pico = new THREE.MeshBasicMaterial({ color: p.pico });
  const rojo = new THREE.MeshBasicMaterial({ color: p.ojo });
  const mallas = [
    new THREE.InstancedMesh(cuerpo, negro, n),
    new THREE.InstancedMesh(alaGeo, negro, n),
    new THREE.InstancedMesh(alaGeo, negro, n),
    new THREE.InstancedMesh(cono(0.06, 0.24, 6).rotateZ(-Math.PI / 2).translate(0.38, 0.03, 0), pico, n),
    new THREE.InstancedMesh(esfera(0.04, 1, 1, 4.4).translate(0.2, 0.08, 0), rojo, n),
  ];
  const g = grupo(padre);
  mallas.forEach((m) => { m.frustumCulled = false; g.add(m); });
  const eje = new THREE.Object3D();
  const ala = new THREE.Object3D();
  eje.add(ala);
  return {
    g,
    pon(i: number, x: number, y: number, z: number, giro: number, inclina: number, bate: number, e: number) {
      eje.position.set(x, y, z);
      eje.rotation.set(0, giro, inclina);
      eje.scale.setScalar(Math.max(0.0001, e));
      eje.updateMatrix();
      for (const k of [0, 3, 4]) mallas[k].setMatrixAt(i, eje.matrix);
      for (const s of [1, -1]) {
        ala.rotation.x = -s * Math.sin(bate) * 0.9;
        ala.scale.z = s;
        eje.updateMatrixWorld(true);
        mallas[s > 0 ? 1 : 2].setMatrixAt(i, ala.matrixWorld);
      }
    },
    listo() { mallas.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); },
  };
}

/** Corona de picos, torcida, con un nido dentro. */
export function coronaNido(padre: THREE.Object3D, oro: number, rama: number, joya: number, r = 0.2) {
  const g = grupo(padre);
  const banda = pon(g, new THREE.CylinderGeometry(r * 1.08, r, r * 0.42, 24, 1, true), oro);
  banda.material = (banda.material as THREE.Material).clone();
  (banda.material as THREE.Material).side = THREE.DoubleSide;
  for (let i = 0; i < 7; i++) {
    const an = (i / 7) * Math.PI * 2;
    const c = pon(g, cono(r * 0.2, r * (i % 2 ? 1.1 : 1.7), 5), oro, Math.sin(an) * r * 1.04, r * 0.7, Math.cos(an) * r * 1.04);
    c.rotation.set(Math.cos(an) * 0.25, 0, -Math.sin(an) * 0.25);
    brillo(g, esfera(r * 0.12), joya, Math.sin(an) * r * 1.08, 0, Math.cos(an) * r * 1.08);
  }
  for (let i = 0; i < 9; i++) pon(g, cap(r * 0.045, r * 1.5), rama, Math.sin(i * 2.4) * r * 0.45, r * 0.32, Math.cos(i * 2.4) * r * 0.45).rotation.set(1.4 + Math.sin(i) * 0.3, i * 1.3, 0);
  return g;
}

/** Cetro con una cabeza de cuervo arriba; se coge por el origen. */
export function cetro(padre: THREE.Object3D, palo: number, oro: number, p: Plumas) {
  const g = grupo(padre);
  pon(g, new THREE.CylinderGeometry(0.03, 0.022, 1.45, 10), palo, 0, 0.2);
  for (const y of [-0.45, 0.1, 0.85]) pon(g, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12), oro, 0, y);
  pon(g, esfera(0.13), p.pluma, 0, 1.03);
  pon(g, cono(0.075, 0.36).rotateX(Math.PI / 2 + 0.25), p.pico, 0, 1, 0.24);
  for (const s of [-1, 1]) { brillo(g, esfera(0.034), p.ojo, 0.1 * s, 1.07, 0.06); pon(g, cono(0.04, 0.2), p.pluma, 0.04 * s, 1.18, -0.06).rotation.x = -0.6; }
  return g;
}

/** Lo robado: 0 salto, 1 patada, 2 poder, 3 guardia, 4 puño. */
export function botin(padre: THREE.Object3D, que: number, color: number) {
  const g = grupo(padre);
  if (que === 0) { for (let i = 0; i < 4; i++) pon(g, new THREE.TorusGeometry(0.12, 0.025, 6, 18).rotateX(Math.PI / 2 + 0.15), 0xc8d0e4, 0, -0.14 + i * 0.075); brillo(g, cono(0.14, 0.18, 4), 0x7dff9a, 0, 0.24); }
  else if (que === 1) { pon(g, new THREE.CylinderGeometry(0.09, 0.1, 0.24, 14), color, -0.05, 0.08); pon(g, esfera(0.12, 1.55, 0.7, 0.9), color, 0.03, -0.08); pon(g, esfera(0.12, 1.65, 0.22, 1), 0xfff3e0, 0.03, -0.155); }
  else if (que === 2) { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2; const r = i % 2 ? 0.1 : 0.22; f[i ? 'lineTo' : 'moveTo'](Math.sin(an) * r, Math.cos(an) * r); } pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035), 0xffd23f); }
  else if (que === 3) { const f = new THREE.Shape([[-0.17, 0.18], [0.17, 0.18], [0.16, -0.05], [0, -0.23], [-0.16, -0.05]].map(([x, y]) => new THREE.Vector2(x, y))); pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: false }).translate(0, 0, -0.03), 0x59a8ff); brillo(g, new THREE.BoxGeometry(0.05, 0.28, 0.01), 0xffffff, 0, 0, 0.04); }
  else { pon(g, esfera(0.15, 1, 0.95, 0.9), color, 0, 0.02); for (let i = 0; i < 4; i++) pon(g, cap(0.036, 0.05), color, 0.1, 0.11 - i * 0.065, 0.06).rotation.x = 1.4; pon(g, new THREE.CylinderGeometry(0.085, 0.1, 0.09, 14).rotateZ(Math.PI / 2), 0xffffff, -0.17, 0.02); }
  return g;
}
