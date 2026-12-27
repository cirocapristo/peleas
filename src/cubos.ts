/** Cubitos y ventanitas: lo de Error, sus efectos y la arena. */
import * as THREE from 'three';
import { dibujo, tinta } from './muneco';

/** Muchos cubos de una sola vez. `pon` coloca uno; al acabar, `listo`. */
export function cubos(padre: THREE.Object3D, n: number, colores: number[], lado: number) {
  const geo = new THREE.BoxGeometry(lado, lado, lado);
  const m = new THREE.InstancedMesh(geo, dibujo(0xffffff), n);
  const borde = new THREE.InstancedMesh(geo, tinta, n);
  borde.instanceMatrix = m.instanceMatrix;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = true;
  m.frustumCulled = borde.frustumCulled = false;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, c.setHex(colores[(i * 7) % colores.length]));
  m.add(borde);
  padre.add(m);
  const eje = new THREE.Object3D();
  const pon = (i: number, x: number, y: number, z: number, e = 1, giro = 0) => {
    eje.position.set(x, y, z);
    eje.rotation.set(giro, giro * 1.3, 0);
    eje.scale.setScalar(Math.max(0.001, e));
    eje.updateMatrix();
    m.setMatrixAt(i, eje.matrix);
  };
  for (let i = 0; i < n; i++) pon(i, 0, -50, 0, 0.001);
  return { m, pon, listo: () => { m.instanceMatrix.needsUpdate = true; } };
}

const LETRA = 'system-ui, sans-serif';
export function lamina(ancho: number, alto: number, pinta: (c: CanvasRenderingContext2D) => void) {
  const l = document.createElement('canvas');
  l.width = ancho;
  l.height = alto;
  pinta(l.getContext('2d')!);
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function plano(padre: THREE.Object3D, t: THREE.Texture, ancho: number, alto: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide }));
  padre.add(m);
  return m;
}

const hechas = new Map<string, THREE.Texture>();
/** Ventanita del juego: título, texto y botones. Mide 2 × 1,25. */
export function ventana(padre: THREE.Object3D, titulo: string, texto: string, botones: string[], color: number, e = 1) {
  const k = `${titulo}|${texto}|${botones}|${color}`;
  let t = hechas.get(k);
  if (!t) hechas.set(k, t = lamina(640, 400, (c) => {
    c.fillStyle = '#14101c';
    c.fillRect(0, 0, 640, 400);
    c.fillStyle = '#f4f0e6';
    c.fillRect(12, 12, 616, 376);
    c.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    c.fillRect(12, 12, 616, 78);
    c.fillStyle = '#e8303a';
    c.fillRect(556, 24, 56, 54);
    c.fillStyle = '#fff';
    c.font = `900 46px ${LETRA}`;
    c.textBaseline = 'middle';
    c.fillText(titulo, 34, 54);
    c.fillText('×', 570, 50);
    c.fillStyle = '#14101c';
    c.textAlign = 'center';
    c.font = `800 48px ${LETRA}`;
    texto.split('\n').forEach((x, i, todos) => c.fillText(x, 320, (botones.length ? 190 : 235) + (i - (todos.length - 1) / 2) * 58));
    botones.forEach((b, i) => {
      const x = 320 + (i - (botones.length - 1) / 2) * 230;
      c.fillStyle = '#14101c';
      c.fillRect(x - 96, 280, 192, 84);
      c.fillStyle = i ? '#cfc8ba' : '#ffd23f';
      c.fillRect(x - 88, 288, 176, 68);
      c.fillStyle = '#14101c';
      c.fillText(b, x, 324);
    });
  }));
  return plano(padre, t, 2 * e, 1.25 * e);
}
/** Dos botones con una flecha: pulsas uno y sale el otro. */
export function cruce(padre: THREE.Object3D, de: string, a: string) {
  const k = `${de}>${a}`;
  let t = hechas.get(k);
  if (!t) hechas.set(k, t = lamina(420, 110, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 40px ${LETRA}`;
    [[de, 95, '#fff6e6'], [a, 325, '#ff5a6a']].forEach(([x, cx, color]) => {
      c.fillStyle = '#14101c';
      c.fillRect((cx as number) - 95, 8, 190, 94);
      c.fillStyle = color as string;
      c.fillRect((cx as number) - 86, 17, 172, 76);
      c.fillStyle = '#14101c';
      c.fillText(x as string, cx as number, 57);
    });
    c.lineWidth = 14;
    c.strokeStyle = '#14101c';
    c.strokeText('→', 210, 52);
    c.fillStyle = '#fff';
    c.fillText('→', 210, 52);
  }));
  return plano(padre, t, 1.26, 0.33);
}
