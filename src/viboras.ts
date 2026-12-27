/** Mil Víboras: serpientes del pelo, estatuas de verdad (copias en piedra) y la cara enorme de la ulti. */
import * as THREE from 'three';
import { esfera, pon } from './monstruo';
import { dibujo, tinta } from './muneco';

const cono = (r: number, h: number, n = 9) => new THREE.ConeGeometry(r, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

/** Víbora que sale del origen hacia +y; cada tramo cuelga del anterior. La cabeza mira a +z. */
export function vibora(padre: THREE.Object3D, piel: number, vientre: number, ojo: number, n = 5, r = 0.035, tramo = 0.085) {
  const g = grupo(padre);
  const tramos: THREE.Group[] = [];
  let p: THREE.Object3D = g;
  for (let i = 0; i < n; i++) {
    const s = grupo(p, 0, i ? tramo : 0, 0);
    pon(s, new THREE.CapsuleGeometry(r * (1 - i * 0.06), tramo, 4, 10), i % 2 ? vientre : piel, 0, tramo / 2);
    tramos.push(s);
    p = s;
  }
  const testa = grupo(p, 0, tramo * 1.15, 0);
  pon(testa, esfera(r * 1.5, 1.05, 0.72, 1.5), piel, 0, 0, r * 0.9);
  const boca = grupo(testa, 0, -r * 0.45, 0);
  pon(boca, esfera(r * 1.2, 1, 0.35, 1.5), vientre, 0, -r * 0.2, r * 0.9);
  const lengua = brillo(boca, new THREE.BoxGeometry(r * 0.3, r * 0.1, r * 2), 0xff3a5a, 0, r * 0.1, r * 3);
  for (const s of [-1, 1]) {
    brillo(testa, esfera(r * 0.42), ojo, r * 0.95 * s, r * 0.55, r * 1.5);
    brillo(testa, esfera(r * 0.2, 0.5, 1.5, 1), 0x14101c, r * 1.12 * s, r * 0.6, r * 1.8);
    brillo(boca, cono(r * 0.16, r * 0.8, 6).rotateX(Math.PI), 0xffffff, r * 0.55 * s, r * 0.55, r * 2.1).visible = r > 0.05;
  }
  return {
    g,
    testa,
    mueve(t: number, dobla: number, onda = 0.22, abre = 0) {
      tramos.forEach((s, i) => { s.rotation.set(dobla + Math.sin(t * 2.3 - i * 0.9) * onda * 0.6, 0, Math.sin(t * 3.1 - i * 1.1) * onda); });
      testa.rotation.x = -dobla * 1.6 - abre * 0.35;
      boca.rotation.x = abre * 0.7;
      lengua.visible = Math.sin(t * 7) > 0.2;
      lengua.scale.x = 1 + Math.sin(t * 40) * 0.5;
    },
  };
}

let roca: THREE.Material | undefined;
const hueco = new THREE.MeshBasicMaterial({ color: 0x5c6072, side: THREE.DoubleSide });
/** Copia en piedra de un muñeco, tal como está ahora mismo. Comparte sus geometrías: no hay que liberarlas. */
export function petrificar(raiz: THREE.Object3D) {
  const g = new THREE.Group();
  const piedra = (roca ??= dibujo(0xa7abba));
  raiz.updateMatrixWorld(true);
  const quita = new THREE.Matrix4().makeTranslation(-raiz.position.x, -raiz.position.y, -raiz.position.z);
  const baja = (o: THREE.Object3D) => {
    if (!o.visible) return;
    if (o instanceof THREE.Mesh) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material as THREE.Material;
      const fino = m.transparent && m.opacity < 0.6;
      if (!fino) {
        const mat = m === tinta ? tinta : m instanceof THREE.MeshBasicMaterial ? hueco : piedra;
        let c: THREE.Mesh;
        if (o instanceof THREE.InstancedMesh) { const x = new THREE.InstancedMesh(o.geometry, mat, o.count); x.instanceMatrix.copy(o.instanceMatrix); x.frustumCulled = false; c = x; } else c = new THREE.Mesh(o.geometry, mat);
        c.matrixAutoUpdate = false;
        c.matrix.multiplyMatrices(quita, o.matrixWorld);
        g.add(c);
      }
    }
    o.children.forEach(baja);
  };
  if (raiz.visible) baja(raiz); else { raiz.visible = true; baja(raiz); raiz.visible = false; }
  return g;
}

/** La cara enorme: mide 9 de alto. `abre(0..1)` levanta los párpados. */
export function caraza(padre: THREE.Object3D, piel: number, escama: number, vientre: number, ojo: number) {
  const g = grupo(padre);
  const plano = (pts: number[][], color: number, z: number) => brillo(g, new THREE.ShapeGeometry(new THREE.Shape(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60))), color, 0, 0, z);
  plano([[0, 4], [2.4, 3], [2.9, 0.4], [1.9, -2.6], [0, -4.3], [-1.9, -2.6], [-2.9, 0.4], [-2.4, 3], [0, 4]], piel, 0);
  // Mil víboras alrededor
  const pelo = Array.from({ length: 17 }, (_, i) => {
    const an = -0.2 + (i / 16) * (Math.PI + 0.4);
    const v = vibora(g, i % 3 ? escama : 0x1f4f48, vientre, ojo, 6, 0.27, 0.62);
    v.g.position.set(Math.cos(an) * 2.6, 0.6 + Math.sin(an) * 2.9, -0.15);
    v.g.rotation.z = an - Math.PI / 2;
    v.g.scale.z = 0.25;
    return v;
  });
  plano([[-1.1, -2.35], [0, -2.05], [1.1, -2.35], [0, -3], [-1.1, -2.35]], 0x2a0f24, 0.02);
  for (const s of [-1, 1]) brillo(g, cono(0.13, 0.55, 8).rotateX(Math.PI), 0xffffff, 0.45 * s, -2.42, 0.05);
  for (const s of [-1, 1]) brillo(g, new THREE.CircleGeometry(0.11, 14), 0x2a0f24, 0.22 * s, -1.15, 0.02);
  const ojos = [-1, 1].map((s) => {
    const o = grupo(g, 1.22 * s, 0.55, 0.03);
    o.rotation.z = 0.22 * s;
    brillo(o, new THREE.CircleGeometry(1.02, 40).scale(1, 0.66, 1), 0x14101c);
    const luz = grupo(o);
    brillo(luz, new THREE.CircleGeometry(0.9, 40).scale(1, 0.62, 1), ojo, 0, 0, 0.01);
    brillo(luz, new THREE.CircleGeometry(0.5, 30).scale(0.32, 1.05, 1), 0x14101c, 0, 0, 0.02);
    brillo(luz, new THREE.CircleGeometry(0.1, 14), 0xffffff, -0.24, 0.22, 0.03);
    brillo(o, new THREE.BoxGeometry(2.1, 0.07, 0.01), escama, 0, 0, 0.005);
    return luz;
  });
  return { g, mueve(t: number, k: number) {
    ojos.forEach((o) => { o.scale.y = Math.max(0.01, k); o.visible = k > 0.03; });
    pelo.forEach((v, i) => v.mueve(t * 0.8 + i * 1.7, 0.02, 0.26, k));
  } };
}
