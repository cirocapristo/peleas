/** Dragones de todas las edades: huevo, cría, joven y enorme. Miran a +z con los pies en y = 0. */
import * as THREE from 'three';
import { dibujo, tinta } from './muneco';
import { cuerno, esfera, pon } from './monstruo';

export interface Escamas { piel: number; oro: number; fuego: number; ala: number; vientre: number; ojos: number; hueso: number }
interface Talle { r: number; largo: number; alto: number; cuello: number; paso: number; sube: number; cabeza: number; cola: number; ala: number; pata: number; mono?: boolean }
const TALLES: Record<'cria' | 'joven' | 'enorme', Talle> = {
  cria: { r: 0.26, largo: 0.3, alto: 0.42, cuello: 2, paso: 0.13, sube: 1.1, cabeza: 1.05, cola: 5, ala: 0.3, pata: 0.42, mono: true },
  joven: { r: 0.3, largo: 0.85, alto: 0.86, cuello: 5, paso: 0.19, sube: 0.95, cabeza: 0.85, cola: 9, ala: 0.95, pata: 0.86 },
  enorme: { r: 0.56, largo: 1.5, alto: 1.35, cuello: 6, paso: 0.29, sube: 1.05, cabeza: 1.4, cola: 10, ala: 1.75, pata: 1.35 },
};

const cono = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
const luz = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};

function cabeza(padre: THREE.Object3D, p: Escamas, e: number, mono: boolean) {
  const g = grupo(padre);
  g.scale.setScalar(e);
  pon(g, esfera(1, 0.23, 0.21, 0.26), p.piel);
  pon(g, esfera(1, 0.155, mono ? 0.12 : 0.105, mono ? 0.2 : 0.3), p.piel, 0, -0.02, mono ? 0.22 : 0.33);
  const ojos: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    pon(g, esfera(0.032), p.piel, 0.07 * s, 0.05, mono ? 0.37 : 0.56);
    luz(g, esfera(0.014), p.fuego, 0.075 * s, 0.062, mono ? 0.395 : 0.585);
    const o = grupo(g, 0.145 * s, 0.075, 0.165);
    ojos.push(o);
    if (mono) {
      pon(o, esfera(0.085), 0xfff8ea);
      luz(o, esfera(0.05), p.ojos, 0.015 * s, 0, 0.05);
      luz(o, esfera(0.028), 0x14101c, 0.02 * s, 0, 0.078);
    } else {
      luz(o, esfera(0.062, 0.8, 0.75, 1), p.ojos);
      luz(o, esfera(0.024, 0.6, 1.7, 0.8), 0x14101c, 0.035 * s, 0, 0.03);
      pon(g, new THREE.CapsuleGeometry(0.032, 0.16, 4, 8).rotateX(Math.PI / 2 + 0.35), p.oro, 0.155 * s, 0.155, 0.17).rotation.y = -0.25 * s;
      for (let i = 0; i < 3; i++) pon(g, cono(0.032, 0.17), p.oro, 0.21 * s, 0.03 - i * 0.075, -0.06 - i * 0.01).rotation.set(-1.75, 0, -0.45 * s);
    }
    const c = cuerno(grupo(g, 0.11 * s, 0.15, -0.09), p.hueso, s, mono ? 0.4 : 1.05);
    c.rotation.x = -1.05;
    for (let i = 0; i < (mono ? 2 : 5); i++) pon(g, cono(0.02, 0.07 + (i === 0 ? 0.045 : 0), 7).rotateX(Math.PI), p.hueso, (0.085 + i * 0.012) * s, -0.09, (mono ? 0.34 : 0.55) - i * 0.075);
  }
  const quijada = grupo(g, 0, -0.08, 0.02);
  pon(quijada, esfera(1, 0.135, 0.055, mono ? 0.2 : 0.29), p.piel, 0, -0.045, mono ? 0.18 : 0.28);
  luz(quijada, esfera(1, 0.105, 0.035, mono ? 0.17 : 0.25), 0xb02038, 0, -0.012, mono ? 0.18 : 0.28);
  pon(quijada, esfera(1, 0.05, 0.02, 0.18), 0xff6f8f, 0, 0.012, mono ? 0.2 : 0.3);
  if (!mono) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pon(quijada, cono(0.017, 0.07, 7), p.hueso, 0.085 * s, 0.01, 0.48 - i * 0.09);
  return { g, quijada, ojos };
}

function ala(padre: THREE.Object3D, p: Escamas, s: number, e: number) {
  const g = grupo(padre);
  g.scale.set(e * s, e, e);
  const tela = (ps: number[][], donde: THREE.Object3D) => {
    const f = new THREE.Shape();
    ps.forEach(([x, y, cx, cy], i) => { if (!i) f.moveTo(x, y); else if (cx !== undefined) f.quadraticCurveTo(cx, cy, x, y); else f.lineTo(x, y); });
    const mat = dibujo(p.ala).clone();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(new THREE.ShapeGeometry(f, 8).rotateX(Math.PI / 2), mat);
    m.castShadow = true;
    donde.add(m);
  };
  const hueso = (donde: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, r: number) => {
    const m = pon(donde, new THREE.CylinderGeometry(r * 0.55, r, 1, 9), p.piel, (x0 + x1) / 2, 0, (z0 + z1) / 2);
    m.scale.y = Math.hypot(x1 - x0, z1 - z0);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, 0, z1 - z0).normalize());
  };
  tela([[0, 0.05], [0.9, 0.35], [0.95, -0.85, 0.85, -0.2], [0.45, -0.72, 0.68, -0.62], [0, -0.85, 0.25, -0.6]], g);
  hueso(g, 0, 0.05, 0.9, 0.35, 0.065);
  hueso(g, 0.9, 0.35, 0.45, -0.72, 0.03);
  const punta = grupo(g, 0.9, 0, 0.35);
  tela([[0, 0], [1.25, -0.2], [0.98, -0.72, 1, -0.4], [0.58, -1.15, 0.7, -0.75], [0.05, -1.2, 0.3, -0.9]], punta);
  hueso(punta, 0, 0, 1.25, -0.2, 0.05);
  hueso(punta, 0, 0, 0.98, -0.72, 0.034);
  hueso(punta, 0, 0, 0.58, -1.15, 0.034);
  hueso(punta, 0, 0, 0.05, -1.2, 0.034);
  pon(punta, cono(0.05, 0.24), p.oro, 0.02, 0, 0.12).rotation.x = Math.PI / 2;
  return { g, punta, s };
}

export function dragon(padre: THREE.Object3D, p: Escamas, talla: keyof typeof TALLES) {
  const c = TALLES[talla];
  const { r, largo: L } = c;
  const mono = c.mono === true;
  const g = grupo(padre);
  const cuerpo = grupo(g, 0, c.alto, 0);
  pon(cuerpo, esfera(1, r * 0.95, r * 1.08, r * 1.15), p.piel, 0, 0.03, L * 0.36);
  pon(cuerpo, esfera(1, r * 0.82, r * 0.88, L * 0.42 + r * 0.3), p.piel);
  pon(cuerpo, esfera(1, r * 0.8, r * 0.88, r), p.piel, 0, 0, -L * 0.38);
  // Placas de la barriga, y el fuego que se ve entre ellas
  const brasas: THREE.Mesh[] = [];
  const n = mono ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const z = L * 0.36 + r * 0.75 - k * (L * 0.75 + r * 0.6);
    const y = -r * (0.42 + Math.sin(k * Math.PI) * 0.3) + (i === 0 ? r * 0.35 : 0);
    pon(cuerpo, esfera(1, r * 0.62, r * 0.42, (L * 0.75 + r) / n * 0.5), p.vientre, 0, y - r * 0.12, z);
    if (!mono && i < n - 1) brasas.push(luz(cuerpo, esfera(1, r * 0.66, r * 0.4, 0.03), p.fuego, 0, y - r * 0.1, z - (L * 0.75 + r) / n * 0.48));
  }
  const espinas = mono ? 3 : 6;
  for (let i = 0; i < espinas; i++) pon(cuerpo, cono(r * 0.17, r * (0.55 + Math.sin((i / (espinas - 1)) * Math.PI) * 0.35), 6).scale(0.55, 1, 1), p.oro, 0, r * (0.98 + (i < 2 ? 0.05 : -0.08)), L * 0.5 - (i / (espinas - 1)) * L).rotation.x = -0.45;
  // Escamas sueltas en los costados
  if (!mono) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const an = 0.35 + (i % 3) * 0.42; pon(cuerpo, esfera(1, r * 0.05, r * 0.13, r * 0.17), i % 4 ? p.piel : p.oro, Math.cos(an) * r * 0.88 * s, Math.sin(an) * r * 0.9, L * 0.45 - (i / 13) * L).rotation.z = an * s; }
  // Cuello
  const cuello: THREE.Group[] = [];
  let de: THREE.Object3D = grupo(cuerpo, 0, r * 0.35, L * 0.36 + r * 0.55);
  for (let i = 0; i < c.cuello; i++) {
    const q = grupo(de, 0, 0, i ? c.paso : 0);
    const rr = r * (0.62 - (i / c.cuello) * 0.24);
    pon(q, esfera(1, rr, rr, c.paso * 0.85), p.piel, 0, 0, c.paso * 0.4);
    pon(q, esfera(1, rr * 0.72, rr * 0.7, c.paso * 0.55), p.vientre, 0, -rr * 0.45, c.paso * 0.4);
    if (!mono) pon(q, cono(rr * 0.28, rr * 0.95, 6).scale(0.55, 1, 1), p.oro, 0, rr * 1.1, c.paso * 0.35).rotation.x = -0.6;
    cuello.push(q);
    de = q;
  }
  const testa = cabeza(grupo(de, 0, 0, c.paso + 0.05 * c.cabeza), p, c.cabeza, mono);
  const eje = testa.g.parent!;
  // Cola
  const cola: THREE.Group[] = [];
  de = grupo(cuerpo, 0, 0.02, -L * 0.38 - r * 0.6);
  for (let i = 0; i < c.cola; i++) {
    const q = grupo(de, 0, 0, i ? -c.paso * 1.05 : 0);
    const rr = r * 0.62 * (1 - i / (c.cola + 0.7));
    pon(q, esfera(1, rr, rr, c.paso * 0.9), p.piel, 0, 0, -c.paso * 0.4);
    if (i < c.cola - 1 && (!mono || i % 2)) pon(q, cono(rr * 0.32, rr * 1.1, 6).scale(0.55, 1, 1), p.oro, 0, rr, -c.paso * 0.4).rotation.x = -0.6;
    cola.push(q);
    de = q;
  }
  const flecha = pon(de, cono(r * 0.42, r * 1.1, 4).scale(1, 1, 0.35).rotateX(-Math.PI / 2), p.oro, 0, 0, -c.paso * 1.5);
  flecha.rotation.z = Math.PI / 4;
  // Patas
  const patas = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, d]) => {
    const q = grupo(cuerpo, r * 0.72 * s, -r * 0.1, d > 0 ? L * 0.34 : -L * 0.4);
    const h = c.pata - r * 0.1;
    const gordo = r * (d > 0 ? 0.3 : 0.4);
    pon(q, esfera(1, gordo, h * 0.34, gordo * 1.25), p.piel, 0, -h * 0.2);
    const k = grupo(q, 0, -h * 0.48, 0);
    pon(k, new THREE.CapsuleGeometry(gordo * 0.5, h * 0.3, 5, 10), p.piel, 0, -h * 0.2);
    pon(k, cono(gordo * 0.3, gordo * 1.1, 6), p.oro, 0, -h * 0.04, -gordo * 0.55).rotation.x = -2.2;
    const pie = grupo(k, 0, -h * 0.45, 0);
    pon(pie, esfera(1, gordo * 0.72, gordo * 0.36, gordo), p.piel, 0, 0, gordo * 0.35);
    for (let i = -1; i <= 1; i++) pon(pie, cono(gordo * 0.17, gordo * 0.7, 7), p.hueso, i * gordo * 0.42, -gordo * 0.05, gordo * 1.35).rotation.x = Math.PI / 2 + 0.25;
    return { q, k, d, s };
  });
  const alas = [-1, 1].map((s) => { const x = ala(cuerpo, p, s, c.ala); x.g.position.set(r * 0.5 * s, r * 0.65, L * 0.25); return x; });

  let duerme = 0;
  const color = new THREE.Color();
  /** `v`: lo que corre; `abre`: la boca; `aire`: de 0 a 1, volando; `muerde`: estira el cuello; `azota`: ángulo de la cola. */
  const mueve = (t: number, o: { v?: number; abre?: number; aire?: number; muerde?: number; azota?: number; dormido?: number; zarpa?: number }) => {
    const { v = 0, abre = 0, aire = 0, muerde = 0, azota = 0, zarpa = 0 } = o;
    duerme = o.dormido ?? 0;
    const paso = t * (mono ? 13 : talla === 'joven' ? 12 : 7.5);
    const quieto = 1 - duerme;
    cuerpo.position.y = c.alto * (1 - duerme * 0.62) + (Math.abs(Math.sin(paso)) * 0.09 * v + Math.sin(t * 2.4) * 0.018) * r * 2 + aire * Math.sin(t * 9) * 0.06;
    cuerpo.rotation.x = Math.sin(paso) * 0.06 * v * quieto - zarpa * 0.4;
    patas.forEach(({ q, k, d, s }) => {
      const f = Math.sin(paso + (d > 0 ? 0 : 2.6) + (s > 0 ? 0.6 : 0)) * v * (1 - aire);
      q.rotation.x = f * 0.75 + aire * (d > 0 ? 0.7 : 1) - duerme * (d > 0 ? 1.2 : 1.1) - (d > 0 ? zarpa * (s > 0 ? 1.7 : 1.1) : 0);
      q.rotation.z = duerme * 0.35 * s;
      k.rotation.x = (d > 0 ? -0.1 : 0.12) + Math.max(0, f) * 0.6 + aire * 0.5 + duerme * 1.5;
    });
    const total = c.sube * (1 - duerme * 0.95) - muerde * 0.75;
    cuello.forEach((q, i) => {
      const m = cuello.length;
      // Sube al salir del cuerpo y se va enderezando
      const giro = i === 0 ? -total * 0.95 : (total * 0.82) / (m - 1) * (i > m / 2 ? 1.5 : 0.5);
      q.rotation.set(giro + Math.sin(t * 2.2 - i * 0.6) * 0.035, Math.sin(t * 1.3 - i * 0.4) * 0.04 * quieto + duerme * 0.42, 0);
    });
    eje.rotation.set(0.12 + abre * -0.2 + duerme * 0.15, 0, 0);
    testa.quijada.rotation.x = 0.06 + abre * 0.75 + Math.sin(t * 3) * 0.03;
    testa.ojos.forEach((x) => { x.scale.y = duerme > 0.5 ? 0.12 : Math.sin(t * 1.4) > 0.985 ? 0.12 : 1; });
    cola.forEach((q, i) => {
      q.rotation.y = Math.sin(t * 2.6 - i * 0.55) * 0.11 * quieto + (azota * 2.6) / cola.length + duerme * 0.3;
      q.rotation.x = (i < 2 ? -0.16 : 0.07) * quieto + Math.sin(t * 2 - i * 0.5) * 0.03;
    });
    alas.forEach(({ g: q, punta, s }) => {
      const bate = Math.sin(t * (mono ? 22 : talla === 'joven' ? 13 : 8));
      const abierta = Math.max(aire, 0.28 + muerde * 0.2) * quieto;
      q.rotation.set(0.1, (0.95 * (1 - abierta)) * s, (0.95 - abierta * 0.35 + bate * (0.06 + aire * 0.62)) * s * (quieto * 0.85 + 0.15));
      punta.rotation.set(0, 1.35 * (1 - abierta), -0.25 + Math.sin(t * (mono ? 22 : talla === 'joven' ? 13 : 8) - 0.9) * aire * 0.5);
    });
    brasas.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).color.copy(color.setHex(p.fuego)).multiplyScalar(0.55 + Math.sin(t * 3 - i * 0.7) * 0.25 + abre * 0.6); });
  };
  return { g, cuerpo, testa, eje, mueve };
}

const PERFIL = [[0.001, 0], [0.2, 0.03], [0.36, 0.16], [0.42, 0.38], [0.37, 0.64], [0.23, 0.87], [0.08, 0.975], [0.001, 0.99]];
/** Mitad de cáscara con el borde roto. `arriba`: la de sombrero. */
export function cascara(padre: THREE.Object3D, p: Escamas, arriba: boolean) {
  const g = grupo(padre);
  const geo = new THREE.LatheGeometry((arriba ? PERFIL.filter(([, y]) => y > 0.6) : PERFIL.filter(([, y]) => y < 0.42)).map(([x, y]) => new THREE.Vector2(x, y - (arriba ? 0.64 : 0))), 22);
  const mat = dibujo(p.piel).clone();
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geo, mat);
  m.add(new THREE.Mesh(geo, tinta));
  g.add(m);
  const [r, y] = arriba ? [0.37, 0] : [0.42, 0.38];
  for (let i = 0; i < 11; i++) { const an = i * 0.571; pon(g, cono(0.12, 0.15 + (i % 3) * 0.05, 3).rotateX(arriba ? Math.PI : 0).scale(1, 1, 0.3), i % 3 ? p.piel : p.oro, Math.sin(an) * r, y + (arriba ? -0.05 : 0.05), Math.cos(an) * r).rotation.y = an; }
  return g;
}

/** Huevo con patitas y ojos asomando. */
export function huevo(padre: THREE.Object3D, p: Escamas) {
  const g = grupo(padre);
  const bola = grupo(g, 0, 0.62, 0);
  pon(bola, new THREE.LatheGeometry(PERFIL.map(([x, y]) => new THREE.Vector2(x, y - 0.45)), 30), p.piel);
  const raja = (an: number, ps: number[][]) => ps.slice(1).forEach(([a, y], i) => {
    const punto = (b: number, h: number) => { const k = h / 0.99; const r = Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, k)) ** 0.83) * 0.425 + 0.006; return new THREE.Vector3(Math.sin(an + b) * r, h - 0.45, Math.cos(an + b) * r); };
    const [u, w] = [punto(...ps[i] as [number, number]), punto(a, y)];
    const m = luz(bola, new THREE.CapsuleGeometry(0.014, u.distanceTo(w), 4, 6), p.oro);
    m.position.copy(u).add(w).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.sub(u).normalize());
  });
  for (let k = 0; k < 5; k++) raja(0.75 + k * 1.2, [[0, 0.2], [0.22, 0.32], [0.05, 0.45], [0.28, 0.58], [0.12, 0.7], [0.25, 0.8]]);
  // El agujero, con dos ojos dentro
  const hoyo = luz(bola, new THREE.CircleGeometry(0.21, 9).scale(1.15, 0.72, 1), 0x0c0a12, 0, 0.1, 0.425);
  hoyo.rotation.x = -0.1;
  const ojos = [-1, 1].map((s) => { const o = grupo(bola, 0.095 * s, 0.105, 0.435); luz(o, esfera(0.07, 1, 1, 0.3), 0xfff8ea); luz(o, esfera(0.045, 1, 1, 0.3), p.ojos, 0, 0, 0.012); luz(o, esfera(0.024, 0.7, 1.4, 0.3), 0x14101c, 0, 0, 0.026); return o; });
  const patas = [-1, 1].map((s) => { const q = grupo(g, 0.15 * s, 0.24, 0); pon(q, new THREE.CapsuleGeometry(0.045, 0.12, 5, 10), p.ala, 0, -0.08); pon(q, esfera(1, 0.09, 0.05, 0.13), p.ala, 0, -0.19, 0.05); for (let i = -1; i <= 1; i++) pon(q, cono(0.022, 0.08, 6), p.hueso, i * 0.045, -0.2, 0.19).rotation.x = 1.6; return q; });
  const rabo = grupo(bola, 0, -0.25, -0.33);
  pon(rabo, cono(0.075, 0.36).rotateX(-1.9), p.ala, 0, 0, -0.12);
  /** `rueda`: vueltas que ha dado hecho una bola. */
  const mueve = (t: number, v: number, rueda: number, cabezazo: number) => {
    const f = Math.sin(t * 15) * v;
    patas.forEach((q, i) => { q.rotation.x = f * (i ? 0.9 : -0.9); q.visible = rueda === 0; });
    bola.position.y = (rueda ? 0.5 : 0.62) + Math.abs(f) * 0.07 + Math.sin(t * 3) * 0.012;
    bola.rotation.set(rueda + cabezazo * 1.05, 0, rueda ? 0 : Math.sin(t * 15) * 0.13 * v + (Math.sin(t * 1.7) > 0.9 ? Math.sin(t * 40) * 0.05 : 0));
    ojos.forEach((o) => { o.scale.y = Math.sin(t * 1.9) > 0.97 ? 0.1 : 1; });
    rabo.rotation.y = Math.sin(t * 8) * 0.4;
  };
  return { g, bola, ojos, mueve };
}
