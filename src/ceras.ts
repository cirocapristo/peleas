import * as THREE from 'three';
import { ATAQUES, type Luchador } from './combate';

/** Lienzo con textura de cera: cada trazo se repasa varias veces, temblando un poco. */
function lienzo(ancho: number, alto: number, pinta: (trazo: (color: string, grosor: number, camino: [number, number][], relleno?: string) => void) => void) {
  const el = document.createElement('canvas');
  el.width = ancho;
  el.height = alto;
  const c = el.getContext('2d')!;
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647 - 0.5;
  c.lineJoin = c.lineCap = 'round';
  pinta((color, grosor, camino, relleno) => {
    if (relleno) {
      c.save();
      c.beginPath();
      camino.forEach(([x, y]) => c.lineTo(x, y));
      c.closePath();
      c.clip();
      c.globalAlpha = 0.8;
      c.fillStyle = relleno;
      c.fill();
      // Rayajos de colorear deprisa
      c.globalAlpha = 0.35;
      c.strokeStyle = '#ffffff';
      c.lineWidth = 5;
      for (let d = -alto; d < ancho; d += 19) {
        c.beginPath();
        c.moveTo(d + azar() * 12, alto);
        c.lineTo(d + alto + azar() * 12, 0);
        c.stroke();
      }
      c.restore();
    }
    c.strokeStyle = color;
    for (let n = 0; n < 4; n++) {
      c.globalAlpha = 0.6;
      c.lineWidth = grosor * (0.6 + azar() * 0.4);
      c.beginPath();
      camino.forEach(([x, y]) => c.lineTo(x + azar() * grosor * 0.8, y + azar() * grosor * 0.8));
      if (relleno) c.closePath();
      c.stroke();
    }
    c.globalAlpha = 1;
  });
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const arco = (x: number, y: number, r: number, desde = 0, hasta = Math.PI * 2): [number, number][] =>
  Array.from({ length: 22 }, (_, i) => {
    const an = desde + ((hasta - desde) * i) / 21;
    return [x + Math.cos(an) * r, y + Math.sin(an) * r];
  });

/** Lo que Novale dibuja con ceras y se hace real: rayo del dedo, puño, lava, escudo y la zapatilla de su madre. */
export class Ceras {
  private grupo = new THREE.Group();
  private rayo: THREE.Mesh;
  private estrella: THREE.Mesh;
  private puno: THREE.Mesh;
  private aro: THREE.Mesh;
  private lava: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private burbujas: THREE.Mesh[] = [];
  private zapatilla = new THREE.Group();
  private sombra: THREE.Mesh;

  constructor(escena: THREE.Scene) {
    const hoja = (mapa: THREE.Texture, w: number, h: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mapa, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      this.grupo.add(m);
      return m;
    };
    this.rayo = hoja(lienzo(512, 64, (t) => {
      const zig = (y: number): [number, number][] => Array.from({ length: 18 }, (_, i) => [10 + i * 29, y + (i % 2 ? 9 : -9)]);
      t('#ff3b5c', 17, zig(32));
      t('#ffe14d', 8, zig(32));
    }), 1, 0.3);
    this.estrella = hoja(lienzo(256, 256, (t) => {
      t('#ff3b5c', 13, Array.from({ length: 16 }, (_, i) => {
        const r = i % 2 ? 52 : 112;
        return [128 + Math.cos((i * Math.PI) / 8) * r, 128 + Math.sin((i * Math.PI) / 8) * r];
      }), '#ffe14d');
    }), 1, 1);
    this.puno = hoja(lienzo(512, 512, (t) => {
      // Manga, mano y cuatro nudillos mirando a la derecha
      t('#1f4fd0', 15, [[20, 200], [130, 185], [130, 345], [20, 330]], '#4f8dff');
      t('#c23b1e', 17, [[130, 170], [200, 110], [390, 95], [455, 130], [470, 390], [400, 425], [210, 415], [130, 350]], '#ff9a4d');
      for (const y of [178, 252, 326]) t('#c23b1e', 13, [[330, y], [400, y + 5], [466, y - 2]]);
      t('#c23b1e', 14, [[190, 215], [285, 200], [335, 235], [320, 285], [235, 300], [190, 290]], '#ffb06a');
    }), 2.5, 2.5);
    this.aro = hoja(lienzo(256, 256, (t) => {
      t('#2f7bff', 13, arco(128, 128, 108));
      t('#9fd4ff', 7, arco(128, 128, 90, 3.5, 5));
    }), 2.6, 2.6);
    const magma = lienzo(512, 512, (t) => {
      t('#ff5a1f', 6, [[-20, -20], [532, -20], [532, 532], [-20, 532]], '#ff5a1f');
      for (let i = 0; i < 9; i++) t(i % 2 ? '#ffd23f' : '#ff9a2a', 17, Array.from({ length: 17 }, (_, k) => [k * 32, 28 + i * 57 + Math.sin((k * Math.PI) / 4 + i * 2) * 17]));
      for (let i = 0; i < 6; i++) t('#c9260f', 8, arco(60 + ((i * 163) % 400), 60 + ((i * 211) % 400), 17 + (i % 3) * 8));
    });
    magma.wrapS = magma.wrapT = THREE.RepeatWrapping;
    this.lava = new THREE.Mesh(new THREE.PlaneGeometry(1, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: magma, transparent: true }));
    this.lava.position.y = 0.035;
    this.grupo.add(this.lava);
    const caliente = new THREE.MeshBasicMaterial({ color: 0xffb02e });
    for (let i = 0; i < 16; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), caliente);
      this.burbujas.push(b);
      this.grupo.add(b);
    }

    // Zapatilla de andar por casa: suela, empeine de cuadros y borreguillo
    const mat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: color, emissiveIntensity: 0.55 }) /* se ve aunque se apague todo */;
    const suma = (g: THREE.BufferGeometry, color: number, x: number, y: number, sx: number, sy: number, sz: number) => {
      const m = new THREE.Mesh(g, mat(color));
      m.position.set(x, y, 0);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      this.zapatilla.add(m);
    };
    const bola = new THREE.SphereGeometry(1, 28, 20);
    suma(bola, 0x7a3f22, 0, 0, 1.5, 0.17, 0.62);
    suma(bola, 0xf3dfc0, 0, 0.12, 1.42, 0.12, 0.57);
    suma(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xb8324f, 0.62, 0.08, 0.84, 0.66, 0.6);
    suma(new THREE.TorusGeometry(1, 0.17, 10, 26).rotateY(Math.PI / 2), 0xfff3df, 0.12, 0.2, 0.75, 0.46, 0.47);
    suma(bola, 0xfff3df, 0.75, 0.75, 0.21, 0.21, 0.21);
    for (const z of [-0.3, 0, 0.3]) {
      const raya = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 6, 22, Math.PI), mat(0xffc2a0));
      raya.position.set(0.62, 0.08, z);
      raya.scale.set(1.2 - Math.abs(z) * 0.6, 0.98 - Math.abs(z) * 0.45, 1);
      this.zapatilla.add(raya);
    }
    this.zapatilla.scale.setScalar(1.25);
    this.grupo.add(this.zapatilla);
    this.sombra = new THREE.Mesh(new THREE.CircleGeometry(1.3, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.sombra.position.y = 0.05;
    this.grupo.add(this.sombra);
    escena.add(this.grupo);
    this.esconder();
  }

  esconder() {
    this.grupo.visible = false;
  }

  dibujar(l: Luchador, limite: number) {
    this.grupo.visible = true;
    const ahora = performance.now() / 1000;
    const tiro = l.tiro;
    this.rayo.visible = this.estrella.visible = tiro !== null;
    if (tiro) {
      const x0 = l.x + l.mira * 0.65;
      const y0 = l.y + 1.12;
      const largo = Math.max(0.3, Math.hypot(tiro.x - x0, tiro.y - y0));
      this.rayo.position.set((x0 + tiro.x) / 2, (y0 + tiro.y) / 2, 0.35);
      this.rayo.rotation.z = Math.atan2(tiro.y - y0, tiro.x - x0);
      this.rayo.scale.set(largo, 1 - tiro.t * 3, 1);
      this.estrella.position.set(tiro.x, tiro.y, 0.45);
      this.estrella.rotation.z = Math.floor(ahora * 12) * 0.6;
      this.estrella.scale.setScalar(0.9 + tiro.t * 3);
    }
    const at = ATAQUES.patada;
    const k = l.estado === 'patada' ? Math.min(1, l.t / (at.inicio - 0.02)) : 0;
    this.puno.visible = k > 0;
    if (k > 0) {
      const sale = k < 1 ? k * 0.45 : 1;
      this.puno.position.set(l.x + l.mira * (0.9 + (k < 1 ? 0 : 1.35)), l.y + 1.15, 0.4);
      this.puno.scale.set(l.mira * sale, sale, 1);
      this.puno.rotation.z = Math.sin(Math.floor(ahora * 12)) * 0.05;
    }
    const protegido = l.grito?.texto === '¡Tenía escudo!' ? l.grito.t : 9;
    this.aro.visible = protegido < 0.5;
    this.aro.position.set(l.x, l.y + 0.8, 0.5);
    this.aro.scale.setScalar(0.8 + protegido * 0.5);

    this.lava.visible = l.lava !== null;
    if (l.lava) {
      const t = l.lava.t;
      const entra = Math.min(1, t / 0.35);
      this.lava.scale.x = limite * 2 * entra;
      this.lava.material.map!.repeat.set((limite * entra) / 2.4, 2);
      this.lava.material.map!.offset.set(Math.sin(t * 0.9) * 0.12, t * 0.09);
      this.lava.material.opacity = Math.min(1, Math.max(0, (l.lava.dura - t) / 0.4));
    }
    this.burbujas.forEach((b, i) => {
      b.visible = l.lava !== null && l.lava.t > 0.3;
      const f = (ahora * 0.9 + i * 0.37) % 1;
      b.position.set((((i * 0.618) % 1) - 0.5) * limite * 1.9, -0.05 + f * 0.24, ((i * 0.37) % 1) * 5 - 2.5);
      b.scale.setScalar(Math.sin(f * Math.PI) * (0.7 + (i % 3) * 0.4));
    });

    const z = l.zapatilla;
    this.zapatilla.visible = this.sombra.visible = z !== null && z.fase === 'vuela';
    if (z) {
      this.zapatilla.position.set(z.x, z.y, 0.1);
      this.zapatilla.rotation.set(0.25, 0, Math.atan2(z.vy, z.vx) * 0.25 + z.t * 4 * -Math.sign(z.vx || 1));
      this.sombra.position.x = z.x;
      this.sombra.scale.setScalar(Math.max(0.2, 1.2 - z.y * 0.12));
    }
  }
}
