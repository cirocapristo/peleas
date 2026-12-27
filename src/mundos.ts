/** Enterrador de Mundos: su llave, la cerradura, las puertas y los cuatro mundos. Mira a +z. */
import * as THREE from 'three';
import { espadon } from './jefe';
import { esfera, pon } from './monstruo';
import { noche } from './noche';

export interface Metal { hierro: number; claro: number; oscuro: number; luz: number; oro: number; borde: number; cielo: number }
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cil = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const cono = (r: number, h: number, n = 10) => new THREE.ConeGeometry(r, h, n);
const aro = (r: number, g: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, g, 10, 30, arco);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export const brillo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
/** Ventana a las estrellas que se ve por los dos lados. */
export const estrellas = (color: number, borde: number) => { const m = noche(color, borde); m.side = THREE.DoubleSide; return m; };
export const COLOR_MUNDO = [0x7a8cff, 0x8fe0b0, 0xff4a4a, 0xd98cff];

/** Dibujo de cada mundo: planeta, reloj de arena, espada y flechas cruzadas. Mide 0,4. */
export function simbolo(padre: THREE.Object3D, que: number) {
  const g = grupo(padre);
  const c = COLOR_MUNDO[que];
  if (que === 0) {
    brillo(g, esfera(0.11), c);
    brillo(g, new THREE.TorusGeometry(0.19, 0.018, 8, 30).rotateX(1.25), 0xffffff).rotation.z = 0.35;
  } else if (que === 1) {
    for (const s of [-1, 1]) { brillo(g, cono(0.11, 0.17, 14).rotateX(s > 0 ? Math.PI : 0), c, 0, 0.085 * s); brillo(g, caja(0.27, 0.035, 0.08), 0xffffff, 0, 0.185 * s); }
  } else if (que === 2) {
    brillo(g, new THREE.ConeGeometry(0.05, 0.3, 4), c, 0, 0.08);
    brillo(g, caja(0.2, 0.035, 0.04), 0xffffff, 0, -0.08);
    brillo(g, caja(0.035, 0.12, 0.035), 0xffffff, 0, -0.15);
  } else for (const s of [-1, 1]) {
    brillo(g, caja(0.24, 0.045, 0.03), s > 0 ? c : 0xffffff, 0, 0.075 * s);
    brillo(g, cono(0.075, 0.12, 3).rotateZ((-Math.PI / 2) * s), s > 0 ? c : 0xffffff, 0.15 * s, 0.075 * s);
  }
  return g;
}

/** Llave gigante: se coge por el origen y los dientes quedan hacia +y. Mide 1,9. */
export function llave(padre: THREE.Object3D, p: Metal) {
  const g = grupo(padre);
  pon(g, cil(0.05, 0.06, 1.75, 14), p.claro, 0, 0.62);
  for (const [y, r] of [[-0.18, 0.09], [0.16, 0.085], [1.42, 0.08]]) pon(g, cil(r, r, 0.07, 16), p.oro, 0, y);
  // Ojo de la llave, en trébol, con una estrella dentro
  for (const [x, y] of [[0, -0.66], [-0.17, -0.42], [0.17, -0.42]]) pon(g, aro(0.13, 0.042), p.oro, x, y);
  brillo(g, new THREE.OctahedronGeometry(0.08).scale(1, 1.3, 0.5), p.luz, 0, -0.48);
  // Dientes como almenas, hacia un lado
  const f = new THREE.Shape([[0, 0], [0.46, 0], [0.46, 0.13], [0.32, 0.13], [0.32, 0.22], [0.5, 0.22], [0.5, 0.37], [0.24, 0.37], [0.24, 0.46], [0.42, 0.46], [0.42, 0.58], [0, 0.58]].map(([x, y]) => new THREE.Vector2(x, y)));
  pon(g, new THREE.ExtrudeGeometry(f, { depth: 0.09, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).translate(0.03, 0.86, -0.045), p.claro);
  for (const z of [-0.066, 0.066]) brillo(g, caja(0.2, 0.03, 0.006), p.luz, 0.18, 1.08, z);
  pon(g, cono(0.075, 0.2), p.claro, 0, 1.56);
  return g;
}

const agujero = (r: number) => {
  const f = new THREE.Shape();
  f.absarc(0, 0, r, -0.95, Math.PI + 0.95, false);
  f.lineTo(-r * 0.78, -r * 2.1);
  f.lineTo(r * 0.78, -r * 2.1);
  return new THREE.ShapeGeometry(f, 26);
};
/** La cerradura encendida que lleva por cabeza. */
export function cerradura(padre: THREE.Object3D, p: Metal, r = 0.1) {
  const g = grupo(padre);
  const chapa = new THREE.Shape([[0, 2.5], [1.2, 1.9], [1.7, 0.6], [1.45, -1.3], [0.75, -2.6], [0, -3], [-0.75, -2.6], [-1.45, -1.3], [-1.7, 0.6], [-1.2, 1.9]].map(([x, y]) => new THREE.Vector2(x * r, y * r)));
  pon(g, new THREE.ExtrudeGeometry(chapa, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.025), p.claro);
  for (const [x, y] of [[0, 2.05], [1.3, 0.6], [-1.3, 0.6], [0, -2.6]]) pon(g, esfera(r * 0.17), p.oro, x * r, y * r, 0.045);
  const luces = [0.045, -0.045].map((z) => brillo(g, agujero(r), p.luz, 0, r * 0.4, z));
  const halos = [0.055, -0.055].map((z) => brillo(g, agujero(r * 1.35), p.luz, 0, r * 0.45, z, 0.3));
  return { g, late(t: number, vivo = true) {
    luces.forEach((m) => (m.material as THREE.MeshBasicMaterial).color.setHex(vivo ? p.luz : 0x20243a));
    halos.forEach((m) => { m.visible = vivo; m.scale.setScalar(1 + Math.sin(t * 5) * 0.12); });
  } };
}

/** Puerta con arco, hoja con bisagras y algo brillando detrás. Base en y = 0. */
export function puerta(padre: THREE.Object3D, p: Metal, w: number, h: number, color: number) {
  const g = grupo(padre);
  const marco = new THREE.Shape();
  marco.moveTo(-w / 2 - 0.16 * w, 0);
  marco.lineTo(-w / 2 - 0.16 * w, h - w / 2);
  marco.absarc(0, h - w / 2, w * 0.66, Math.PI, 0, true);
  marco.lineTo(w * 0.66, 0);
  const hueco = (e = 1) => { const f = new THREE.Shape(); f.moveTo((-w / 2) * e, 0); f.lineTo((-w / 2) * e, h - w / 2); f.absarc(0, h - w / 2, (w / 2) * e, Math.PI, 0, true); f.lineTo((w / 2) * e, 0); return f; };
  marco.holes.push(hueco());
  pon(g, new THREE.ExtrudeGeometry(marco, { depth: 0.2 * w, bevelEnabled: false }).translate(0, 0, -0.1 * w), p.oscuro);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pon(g, esfera(0.045 * w), p.oro, 0.58 * w * s, ((i + 0.4) / 4) * (h - w / 2), 0.11 * w);
  pon(g, new THREE.OctahedronGeometry(0.1 * w), color, 0, h + 0.16 * w, 0.05);
  // Lo de dentro
  const dentro = new THREE.Mesh(new THREE.ShapeGeometry(hueco(), 20), estrellas(new THREE.Color(color).multiplyScalar(0.35).getHex(), color));
  dentro.position.z = -0.03 * w;
  g.add(dentro);
  const resplandor = brillo(g, new THREE.ShapeGeometry(hueco(1), 20), color, 0, 0, 0.02, 0.35);
  const hoja = grupo(g, -w / 2, 0, 0.05 * w);
  pon(hoja, new THREE.ExtrudeGeometry(hueco(0.98), { depth: 0.08 * w, bevelEnabled: false }).translate(w / 2, 0, 0), p.hierro);
  for (const y of [0.18, 0.62]) pon(hoja, caja(w * 0.7, 0.06 * h, 0.03 * w), p.oro, w * 0.4, h * y, 0.1 * w);
  pon(hoja, aro(0.09 * w, 0.025 * w), p.oro, w * 0.82, h * 0.42, 0.13 * w);
  return { g, resplandor, abre(k: number) { hoja.rotation.y = -k * 2; resplandor.visible = k > 0.05; } };
}

/** Candado para cerrarle el poder a alguien. */
export function candado(padre: THREE.Object3D, p: Metal) {
  const g = grupo(padre);
  pon(g, caja(0.42, 0.34, 0.16), p.oro, 0, 0);
  pon(g, new THREE.TorusGeometry(0.13, 0.035, 8, 20, Math.PI), p.claro, 0, 0.17);
  brillo(g, agujero(0.05), 0x14101c, 0, 0.03, 0.09);
  return g;
}

/** Un mundo entero detrás de los luchadores. `ancho` es el del campo. */
export function mundo(padre: THREE.Object3D, que: number, p: Metal, ancho: number) {
  const g = grupo(padre);
  const color = COLOR_MUNDO[que];
  const fondos = [0x10143c, 0x1d4a45, 0x3a0a14, 0x35184f];
  const n = Math.round(ancho / 4.5);
  const cosas = Array.from({ length: n }, (_, i) => { const c = grupo(g, ((i + 0.5) / n - 0.5) * ancho, 0, -1.9 - (i % 3) * 0.12); return c; });
  const mueve: ((t: number) => void)[] = [];
  if (que === 0) {
    // Islas y rocas flotando, y planetas al fondo
    cosas.forEach((c, i) => {
      pon(c, new THREE.IcosahedronGeometry(0.55 + (i % 3) * 0.2, 1).scale(1.3, 0.7, 0.8), i % 2 ? 0x5a629a : 0x7a84c8);
      if (i % 2) { pon(c, esfera(0.5, 1.25, 0.22, 0.7), 0x7fe0c8, 0, 0.45); pon(c, cil(0.05, 0.07, 0.5, 8), 0x8a5a7a, 0.1, 0.75); pon(c, esfera(0.28), 0xff8ad0, 0.1, 1.1); }
      mueve.push((t) => { c.position.y = 2.2 + (i * 1.7) % 4 + Math.sin(t * 0.9 + i) * 0.35; c.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.2; });
    });
    for (const [x, y, r, k] of [[-8, 7, 1.5, 0xff9a6a], [6, 6.2, 1.05, 0x6ad8ff]]) { pon(g, esfera(r), k, x, y, -2.1).scale.z = 0.2; pon(g, new THREE.TorusGeometry(r * 1.6, r * 0.1, 8, 50).rotateX(1.25).scale(1, 1, 0.3), 0xfff0c8, x, y, -2.05).rotation.z = 0.3; }
  } else if (que === 1) {
    // Relojes torcidos que se derriten y péndulos que van muy despacio
    cosas.forEach((c, i) => {
      const r = 0.75 + (i % 3) * 0.28;
      pon(c, cil(r, r, 0.12, 40).rotateX(Math.PI / 2), 0xf4ead0);
      pon(c, aro(r, 0.09), p.oro);
      for (let j = 0; j < 12; j++) brillo(c, caja(0.04, 0.13, 0.02), 0x2a2434, Math.sin(j * 0.5236) * r * 0.8, Math.cos(j * 0.5236) * r * 0.8, 0.08).rotation.z = -j * 0.5236;
      const manos = [0.75, 0.5].map((l) => brillo(c, caja(0.06, r * l, 0.02).translate(0, r * l * 0.45, 0), 0x2a2434, 0, 0, 0.1));
      for (let j = 0; j < 3; j++) pon(c, esfera(0.12, 1, 2.6 - j * 0.6, 0.6), 0xf4ead0, (j - 1) * r * 0.5, -r - 0.12);
      c.rotation.z = (i % 2 ? 1 : -1) * 0.2;
      mueve.push((t) => { c.position.y = 2.6 + (i * 1.9) % 3.6 + Math.sin(t * 0.3 + i) * 0.1; manos[0].rotation.z = -t * 0.25 - i; manos[1].rotation.z = -t * 0.05 - i * 2; });
    });
  } else if (que === 2) {
    // Cementerio de espadas bajo una luna roja
    brillo(g, new THREE.CircleGeometry(2.6, 50), 0xff5a3a, 0, 6.6, -2.3);
    brillo(g, new THREE.CircleGeometry(3.1, 50), 0xff3a2a, 0, 6.6, -2.35, 0.3);
    cosas.forEach((c, i) => {
      for (let j = 0; j < 3; j++) { const e = espadon(c, p.claro, p.oro, color); e.rotation.set(Math.PI, 0, Math.sin(i * 3 + j * 2) * 0.3); e.position.set((j - 1) * 1.3, 1.5 + (j % 2) * 0.35, j * 0.1); e.scale.setScalar(1.1 + (j % 2) * 0.35); }
      pon(c, cono(1.7, 0.8, 7), 0x5a1a24, 0, 0.1, -0.1).scale.z = 0.3;
    });
  } else {
    // Un pueblo colgado del cielo, con su luna abajo
    cosas.forEach((c, i) => {
      const alto = 1.3 + (i % 3) * 0.5;
      const k = [0xf2c14e, 0x6ad8c8, 0xff8a8a][i % 3];
      pon(c, caja(1.5, alto, 0.4), k, 0, -alto / 2);
      pon(c, cono(1.25, 0.95, 4).rotateY(Math.PI / 4).rotateX(Math.PI).scale(1, 1, 0.3), 0x7a2f7a, 0, -alto - 0.47);
      for (const x of [-0.4, 0.4]) brillo(c, caja(0.32, 0.36, 0.02), 0xfff0a0, x, -alto * 0.55, 0.22);
      pon(c, cil(0.1, 0.14, 1, 8), 0x7a4f34, 1.6, -0.5);
      pon(c, esfera(0.55, 1, 1.1, 0.6), 0x6fc95a, 1.6, -1.3);
      mueve.push((t) => { c.position.y = 8.3 + Math.sin(t * 1.3 + i) * 0.12; });
    });
    pon(g, caja(ancho + 10, 1.4, 0.8), 0x4f9a5a, 0, 9, -2);
    brillo(g, new THREE.CircleGeometry(0.9, 40), 0xfff3c8, -4, 1.7, -2.3);
  }
  return { g, fondo: estrellas(fondos[que], color), suelo: color, mueve: (t: number) => mueve.forEach((f) => f(t)) };
}
