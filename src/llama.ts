/** Fuego de dibujos: lo comparten el cuerpo de Cirio, sus efectos y sus disparos en la arena. */
import * as THREE from 'three';

const PERFIL = [[0, 0], [0.62, 0.12], [0.95, 0.5], [0.9, 0.85], [0.6, 1.35], [0.28, 1.85], [0, 2.4]].map(([x, y]) => new THREE.Vector2(x, y));
const luz = (color: number, o: number) => new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1 });

/** Llama de radio r con la base en y = 0. Se mueve con `arde`. */
export function llama(padre: THREE.Object3D, color: number, r: number, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const geo = new THREE.LatheGeometry(PERFIL, 14).scale(r, r, r);
  const fuera = new THREE.Mesh(geo, luz(color, 0.62));
  const media = new THREE.Mesh(geo, luz(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45).getHex(), 0.9));
  media.scale.set(0.68, 0.72, 0.68);
  const dentro = new THREE.Mesh(geo, luz(0xffffff, 1));
  dentro.scale.set(0.36, 0.42, 0.36);
  g.add(dentro, media, fuera);
  g.userData.fase = Math.random() * 9;
  padre.add(g);
  return g;
}
export function arde(g: THREE.Object3D, t: number, e = 1) {
  const f = g.userData.fase as number;
  g.scale.set(e * (1 + Math.sin(t * 17 + f) * 0.07), e * (1 + Math.sin(t * 11 + f * 2) * 0.12 + Math.sin(t * 23 + f) * 0.06), e * (1 + Math.cos(t * 15 + f) * 0.07));
  g.rotation.z = Math.sin(t * 6 + f) * 0.09;
}

/** Caballo de fuego mirando a +x, con los cascos en y = 0. */
export function caballo(padre: THREE.Object3D, color: number) {
  const g = new THREE.Group();
  padre.add(g);
  const claro = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.6).getHex();
  const cuerpo = (geo: THREE.BufferGeometry, x: number, y: number, donde: THREE.Object3D = g, giro = 0) => {
    const c = new THREE.Group();
    c.position.set(x, y, 0);
    c.rotation.z = giro;
    const fuera = new THREE.Mesh(geo, luz(color, 0.6));
    const dentro = new THREE.Mesh(geo, luz(claro, 1));
    dentro.scale.setScalar(0.76);
    c.add(dentro, fuera);
    donde.add(c);
    return c;
  };
  const bola = (x: number, y: number, z: number) => new THREE.SphereGeometry(1, 20, 14).scale(x, y, z);
  cuerpo(bola(0.95, 0.46, 0.4), 0, 1.35);
  cuerpo(bola(0.5, 0.52, 0.42), 0.6, 1.42);
  cuerpo(bola(0.5, 0.5, 0.42), -0.6, 1.4);
  cuerpo(bola(0.3, 0.72, 0.24), 1.05, 1.95, g, -0.55);
  cuerpo(bola(0.46, 0.21, 0.2), 1.6, 2.38, g, -0.5);
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 8), luz(claro, 1));
    o.position.set(1.33, 2.72, 0.1 * s);
    const ojo = new THREE.Mesh(bola(0.075, 0.055, 0.04), luz(0x14101c, 1));
    ojo.position.set(1.62, 2.44, 0.19 * s);
    g.add(o, ojo);
  }
  const patas = [[0.72, 0.13], [0.55, -0.13], [-0.62, 0.13], [-0.8, -0.13]].map(([x, z]) => {
    const p = new THREE.Group();
    p.position.set(x, 1.15, z);
    g.add(p);
    cuerpo(bola(0.17, 0.42, 0.15), 0, -0.28, p);
    const r = new THREE.Group();
    r.position.y = -0.58;
    p.add(r);
    cuerpo(bola(0.11, 0.36, 0.1), 0, -0.26, r);
    return { p, r };
  });
  // Crin y cola: llamas echadas hacia atrás
  const pelo = [[1.25, 2.55, 0.24], [1.02, 2.4, 0.26], [0.82, 2.15, 0.27], [0.62, 1.9, 0.25], [-1.0, 1.6, 0.3], [-1.18, 1.45, 0.26], [-1.05, 1.3, 0.22]].map(([x, y, r]) => {
    const eje = new THREE.Group();
    eje.position.set(x, y, 0);
    eje.rotation.z = 1.05;
    g.add(eje);
    return llama(eje, color, r);
  });
  const anima = (t: number) => {
    patas.forEach(({ p, r }, i) => {
      const f = t * 15 + [0, 0.7, 3.3, 4][i];
      p.rotation.z = Math.sin(f) * 0.85;
      r.rotation.z = -0.35 - Math.max(0, Math.cos(f)) * 1.1;
    });
    pelo.forEach((l) => arde(l, t, 1));
  };
  return { g, anima };
}
