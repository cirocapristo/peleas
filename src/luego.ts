import * as THREE from 'three';
import { SUENA_PLAZO, DURA_PLAZO, VENCE_NOTA, type Luchador } from './combate';
import { dibujo, tinta } from './muneco';

const NOTAS = [0xffe14d, 0xffd23f, 0xfff08a];

/** Papelito adhesivo de lado 1, algo levantado por abajo. */
const formaNota = () => {
  const g = new THREE.PlaneGeometry(1, 1, 1, 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.5 - p.getY(i);
    p.setZ(i, k * k * 0.32);
  }
  g.computeVertexNormals();
  return g;
};

export interface Reloj { grupo: THREE.Group; horas: THREE.Object3D; minutos: THREE.Object3D; martillo: THREE.Object3D }

/** Despertador de campanas de radio 0,4 y centro en el origen, mirando a +z. */
export function hacerDespertador(color: number): Reloj {
  const grupo = new THREE.Group();
  const pon = (padre: THREE.Object3D, g: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0, borde = true) => {
    const m = new THREE.Mesh(g, dibujo(c));
    m.position.set(x, y, z);
    m.castShadow = borde;
    if (borde) m.add(new THREE.Mesh(g, tinta));
    padre.add(m);
    return m;
  };
  const oscuro = 0x2c2a3a;
  pon(grupo, new THREE.CylinderGeometry(0.4, 0.4, 0.22, 36).rotateX(Math.PI / 2), color);
  // Esfera por los dos lados: también se ve cuando lo lleva a la espalda
  for (const s of [-1, 1]) {
    pon(grupo, new THREE.CylinderGeometry(0.335, 0.335, 0.02, 36).rotateX(Math.PI / 2), 0xfffaf0, 0, 0, 0.11 * s, false);
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2;
      const largo = i % 3 ? 0.035 : 0.07;
      pon(grupo, new THREE.BoxGeometry(i % 3 ? 0.014 : 0.026, largo, 0.012), oscuro, Math.sin(an) * 0.285, Math.cos(an) * 0.285, 0.122 * s, false).rotation.z = -an;
    }
  }
  const aguja = (largo: number, grueso: number, c: number) => {
    const g = new THREE.Group();
    grupo.add(g);
    for (const s of [-1, 1]) pon(g, new THREE.BoxGeometry(grueso, largo, 0.012), c, 0, largo / 2 - 0.03, 0.135 * s, false);
    return g;
  };
  const horas = aguja(0.19, 0.042, oscuro);
  const minutos = aguja(0.28, 0.026, 0xe8455a);
  for (const s of [-1, 1]) {
    const campana = new THREE.Group();
    campana.position.set(0.21 * s, 0.37, 0);
    campana.rotation.z = -0.5 * s;
    grupo.add(campana);
    pon(campana, new THREE.SphereGeometry(0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2c14e, 0, 0.05);
    pon(campana, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), oscuro);
    pon(campana, new THREE.SphereGeometry(0.03, 10, 8), oscuro, 0, 0.225);
    pon(grupo, new THREE.CylinderGeometry(0.035, 0.022, 0.18, 10), oscuro, 0.24 * s, -0.4).rotation.z = 0.5 * s;
  }
  const martillo = new THREE.Group();
  martillo.position.y = 0.38;
  grupo.add(martillo);
  pon(martillo, new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), oscuro, 0, 0.1);
  pon(martillo, new THREE.SphereGeometry(0.045, 12, 10), oscuro, 0, 0.2);
  return { grupo, horas, minutos, martillo };
}

/** Lo que Luego va dejando para después: notas pendientes, la bola, el despertador y los rivales parados. */
export class Pendientes {
  private grupo = new THREE.Group();
  private notas: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  private pegadas: THREE.Mesh[] = [];
  private bola = new THREE.Group();
  private relojes: Reloj[];
  private rojo = new THREE.Color(0xff3b3b);
  private amarillo = new THREE.Color(0xffe14d);

  constructor(escena: THREE.Scene, readonly color: number) {
    const forma = formaNota();
    const papel = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 });
    const raya = new THREE.MeshBasicMaterial({ color: 0x6a5a20 });
    const linea = new THREE.BoxGeometry(0.6, 0.05, 0.02);
    const nota = (m: THREE.MeshStandardMaterial) => {
      const n = new THREE.Mesh(forma, m);
      n.castShadow = true;
      for (const y of [0.22, 0.02, -0.18]) {
        const r = new THREE.Mesh(linea, raya);
        r.position.set(y < 0 ? -0.12 : 0, y, 0.04 + (0.5 - y) ** 2 * 0.3);
        r.scale.x = y < 0 ? 0.6 : 1;
        n.add(r);
      }
      this.grupo.add(n);
      return n;
    };
    for (let i = 0; i < 12; i++) this.notas.push(nota(papel(0xffe14d)));
    for (let i = 0; i < 16; i++) this.pegadas.push(nota(papel(NOTAS[i % 3])));
    const arrugas = NOTAS.map(papel);
    for (let i = 0; i < 26; i++) {
      const y = 1 - (i / 25) * 2;
      const r = Math.sqrt(1 - y * y);
      const m = new THREE.Mesh(forma, arrugas[i % 3]);
      const d = new THREE.Vector3(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
      m.position.copy(d).multiplyScalar(0.27);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
      m.rotateZ(i);
      m.scale.setScalar(0.27);
      this.bola.add(m);
    }
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), arrugas[1]);
    nucleo.add(new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 12), tinta));
    nucleo.castShadow = true;
    this.bola.add(nucleo);
    this.grupo.add(this.bola);
    this.relojes = [0, 1].map(() => hacerDespertador(color));
    for (const r of this.relojes) this.grupo.add(r.grupo);
    escena.add(this.grupo);
    this.esconder();
  }

  /** Al cambiar de skin se hace otro. */
  quitar() {
    this.grupo.removeFromParent();
  }

  esconder() {
    this.grupo.visible = false;
  }

  dibujar(l: Luchador, celebra: boolean) {
    this.grupo.visible = true;
    const t = performance.now() / 1000;
    // Notas pendientes: dan vueltas sobre él y se ponen rojas cuando están a punto de vencer
    this.notas.forEach((m, i) => {
      const q = l.notas[i];
      m.visible = q !== undefined;
      if (!q) return;
      const k = Math.min(1, q.t / VENCE_NOTA);
      const an = t * 1.3 + (i / Math.max(1, Math.min(12, l.notas.length))) * Math.PI * 2;
      const nervio = k > 0.7 ? Math.sin(t * 45 + i) * 0.035 : 0;
      m.position.set(l.x + Math.cos(an) * 0.85 + nervio, l.y + 1.95 + Math.sin(t * 2.5 + i) * 0.08 - k * 0.35, Math.sin(an) * 0.6 + 0.1);
      m.rotation.set(-0.1, Math.cos(an) * 0.6, Math.sin(t * 2 + i) * 0.2 + nervio * 3);
      m.scale.setScalar((0.2 + Math.min(14, q.quita) * 0.013) * Math.min(1, 0.3 + q.t * 7));
      m.material.color.copy(this.amarillo).lerp(this.rojo, k * k);
      m.material.emissive.copy(m.material.color);
    });
    const b = l.bolota;
    this.bola.visible = b !== null;
    if (b) {
      this.bola.position.set(b.x, b.y, 0.2);
      this.bola.rotation.set(t * 3, 0, -b.dir * t * 14);
      this.bola.scale.setScalar(0.75 + b.dano * 0.032);
    }

    for (const r of this.relojes) r.grupo.visible = false;
    for (const m of this.pegadas) m.visible = false;
    const p = l.plazo;
    if (p?.fase === 'suena') {
      const k = Math.min(1, p.t / SUENA_PLAZO);
      this.poner(this.relojes[0], l.x, l.y + 3 + k * 0.5, 0.8, 0.6 + k * 1.9, true, t * 9);
    } else if (p) {
      let n = 0;
      p.deudas.forEach(({ e, n: golpes }, i) => {
        const queda = DURA_PLAZO - p.t;
        this.poner(this.relojes[i], e.x, e.y + 2.75, 0.3, 1.15, queda < 0.7, (p.t / DURA_PLAZO) * Math.PI * 2);
        // Una nota pegada por cada golpe que se ha llevado
        for (let k = 0; k < Math.min(p.deudas.length > 1 ? 8 : 16, golpes); k++) {
          const m = this.pegadas[n++];
          m.visible = true;
          m.position.set(e.x + Math.sin(k * 2.4) * 0.3, e.y + 0.45 + ((k * 0.37) % 1.25), 0.42);
          m.rotation.set(0, Math.sin(k * 2.4) * 0.5, Math.sin(k * 5) * 0.4);
          m.scale.setScalar(0.27);
        }
      });
    } else if (l.tumbado > 0 || celebra) {
      this.poner(this.relojes[0], l.x, l.y + (celebra ? 0.55 : 0.42), 0, 1.12, false, t * 0.6);
    }
  }

  private poner(r: Reloj, x: number, y: number, z: number, escala: number, suena: boolean, hora: number) {
    const tiembla = suena ? Math.sin(performance.now() / 11) : 0;
    r.grupo.visible = true;
    r.grupo.position.set(x + tiembla * 0.05, y, z);
    r.grupo.rotation.set(0, 0, tiembla * 0.09);
    r.grupo.scale.setScalar(escala);
    r.minutos.rotation.z = -hora;
    r.horas.rotation.z = -hora / 12 - 1.2;
    r.martillo.rotation.z = tiembla * 0.6;
  }
}
