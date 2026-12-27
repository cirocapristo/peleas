/** Tubos de neón, letreros y rayos: lo de Calambre, su mascota y sus disparos en la arena. */
import * as THREE from 'three';

export interface Luz { dentro: THREE.MeshBasicMaterial; borde: THREE.MeshBasicMaterial; halo: THREE.MeshBasicMaterial; color: THREE.Color; claro: THREE.Color }
const negro = new THREE.MeshBasicMaterial({ color: 0x14101c, side: THREE.BackSide });

export function luzDe(color: number): Luz {
  const c = new THREE.Color(color);
  const claro = c.clone().lerp(new THREE.Color(0xffffff), 0.78);
  return {
    color: c, claro,
    dentro: new THREE.MeshBasicMaterial({ color: claro }),
    borde: new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }),
    halo: new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false }),
  };
}
/** 1, encendido; 0, apagado. */
export function brillo(l: Luz, k: number) {
  l.dentro.color.copy(l.claro).multiplyScalar(0.2 + k * 0.8);
  l.borde.color.copy(l.color).multiplyScalar(0.25 + k * 0.75);
  l.halo.opacity = 0.16 * k;
}
/** Tubo que pasa por esos puntos: blanco por dentro, de color por el borde. */
export function tubo(padre: THREE.Object3D, ps: number[][], l: Luz, r = 0.04, cerrado = false, blando = 0.5, halo = true) {
  const c = new THREE.CatmullRomCurve3(ps.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), cerrado, 'catmullrom', blando);
  const n = Math.max(12, ps.length * 7);
  const g = new THREE.Group();
  const capas: [number, THREE.Material][] = [[0.6, l.dentro], [1.05, l.borde], [1.4, negro]];
  if (halo) capas.push([2.9, l.halo]);
  for (const [k, m] of capas) g.add(new THREE.Mesh(new THREE.TubeGeometry(c, n, r * k, 7, cerrado), m));
  padre.add(g);
  return g;
}

const textos = new Map<string, { t: THREE.CanvasTexture; w: number }>();
function textura(texto: string, color: number) {
  const clave = texto + color;
  let q = textos.get(clave);
  if (!q) {
    const lienzo = document.createElement('canvas');
    const c = lienzo.getContext('2d')!;
    const letra = '900 150px system-ui, sans-serif';
    c.font = letra;
    lienzo.width = Math.ceil(c.measureText(texto).width) + 90;
    lienzo.height = 230;
    c.font = letra;
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const css = `#${color.toString(16).padStart(6, '0')}`;
    const traza = (ancho: number, estilo: string, sombra = 0) => {
      c.lineWidth = ancho;
      c.strokeStyle = estilo;
      c.shadowColor = css;
      c.shadowBlur = sombra;
      c.strokeText(texto, 45, 120);
    };
    traza(38, '#14101c', 0);
    c.fillStyle = '#14101c';
    c.fillText(texto, 45, 120);
    traza(17, css, 26);
    traza(7, '#ffffff');
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    textos.set(clave, q = { t, w: lienzo.width / lienzo.height });
  }
  return q;
}
export function letrero(padre: THREE.Object3D, texto: string, color: number, alto = 1) {
  const { t, w } = textura(texto, color);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(alto * w, alto), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.userData.ancho = alto * w;
  padre.add(m);
  return m;
}

/** Rayo de tramos rotos entre dos puntos; cambia de forma a cada rato. */
export class Rayo {
  readonly g = new THREE.Group();
  private tramos: THREE.Group[];
  constructor(padre: THREE.Object3D, l: Luz, private n = 9, r = 0.05) {
    this.tramos = Array.from({ length: n }, () => tubo(this.g, [[0, 0], [0, 0.5], [0, 1]], l, r, false, 0.5, false));
    this.g.visible = false;
    padre.add(this.g);
  }
  entre(x0: number, y0: number, x1: number, y1: number, t: number, z = 0.35, loco = 0.35) {
    this.g.visible = true;
    const paso = Math.floor(t * 22);
    const punto = (i: number) => {
      const k = i / this.n;
      const tuerce = i % this.n ? Math.sin(paso * 12.9 + i * 78.2) * loco : 0;
      const [dx, dy] = [x1 - x0, y1 - y0];
      const d = Math.hypot(dx, dy) || 1;
      return [x0 + dx * k - (dy / d) * tuerce, y0 + dy * k + (dx / d) * tuerce];
    };
    this.tramos.forEach((s, i) => {
      const [a, b] = [punto(i), punto(i + 1)];
      s.position.set(a[0], a[1], z);
      s.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
      s.scale.y = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.04;
    });
  }
  apaga() { this.g.visible = false; }
}
