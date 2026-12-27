import * as THREE from 'three';
import { dibujo, tinta } from './muneco';
import type { Mascota } from './mascotas';
import { dragon } from './dragon';
import { piedra } from './golem';
import { metal } from './metal';
import { cabeza, peluda, pon as ponBestia } from './monstruo';
import { llama } from './llama';
import { luzDe, tubo as neon } from './neon';
import { grupo, hoja, pon } from './papel';
import { deElenco } from './elenco';
import { deHex, Montador } from './taller';

/** Cuerpo de una mascota. Se modela mirando a +x, con los pies (o la barriga, si vuela) en y = 0. */
export class MascotaMuneco {
  readonly grupo = new THREE.Group();
  private cuerpo = new THREE.Group();
  private patas: THREE.Object3D[] = [];
  private alas: THREE.Object3D[] = [];
  private colas: THREE.Object3D[] = [];
  private llama?: THREE.Object3D;
  private gestos?: THREE.Object3D[];
  private formas?: [THREE.Object3D, THREE.Object3D];
  private montador?: Montador;
  private bala: THREE.Mesh;
  private tiempo = Math.random() * 9;
  private giro = 0;
  private materiales = new Map<number, THREE.Material>();

  constructor(private mascota: Mascota) {
    this.grupo.add(this.cuerpo);
    if (MODELOS[mascota.id]) MODELOS[mascota.id](this.piezas());
    else this.montar(mascota.id);
    this.bala = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), new THREE.MeshBasicMaterial({ color: mascota.ficha.color }));
    this.bala.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), tinta));
  }

  /** Las del 13 al 100 salen del taller de piezas. */
  private montar(id: string) {
    const c = deElenco(id)!;
    const [, , , , anda, piezas] = c.mascota;
    const color = deHex(piezas[0].split(' ')[piezas[0][0] === '2' ? 2 : 1]);
    const { patas, alas } = this.piezas();
    if (anda === 'patas') patas(color, CUATRO(0.13, 0.1), 0.13, 0.04);
    else if (anda === 'dos') patas(color, [[0.02, 0.09], [0.02, -0.09]], 0.13, 0.035, 0xffb03a);
    else if (anda === 'vuela') alas(0xffffff, -0.02, 0.36, 0.1, 0.36, 0.2);
    this.montador = new Montador(c.tinte);
    // El espejo de las mascotas es de lado a lado, no de izquierda a derecha
    for (const p of piezas) {
      const t = p.split(' ');
      if (t[0] !== '2') { this.montador.pieza(this.cuerpo, t); continue; }
      const resto = t.slice(1);
      this.montador.pieza(this.cuerpo, resto);
      resto[4] = String(-Number(resto[4]));
      this.montador.pieza(this.cuerpo, resto);
    }
  }

  get objetos() { return [this.grupo, this.bala]; }

  private piezas() {
    const mat = (color: number) => {
      let m = this.materiales.get(color);
      if (!m) this.materiales.set(color, m = dibujo(color));
      return m;
    };
    const pieza = (g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, padre: THREE.Object3D, borde: boolean) => {
      const m = new THREE.Mesh(g, mat(color));
      m.position.set(x, y, z);
      m.castShadow = borde;
      if (borde) m.add(new THREE.Mesh(g, tinta));
      padre.add(m);
      return m;
    };
    const c = this.cuerpo;
    /** Bola estirada: centro y radios. */
    const bola = (color: number, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, padre: THREE.Object3D = c) =>
      pieza(new THREE.SphereGeometry(1, 20, 15).scale(rx, ry, rz), color, x, y, z, padre, rx > 0.03);
    const caja = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, padre: THREE.Object3D = c) =>
      pieza(new THREE.BoxGeometry(w, h, d), color, x, y, z, padre, w > 0.03);
    /** Cono con la punta hacia arriba; `giro` lo tumba hacia +x. */
    const cono = (color: number, x: number, y: number, z: number, r: number, h: number, giro = 0, padre: THREE.Object3D = c) =>
      pieza(new THREE.ConeGeometry(r, h, 14).rotateZ(-giro), color, x, y, z, padre, true);
    const tubo = (color: number, x: number, y: number, z: number, r1: number, r2: number, h: number, padre: THREE.Object3D = c) =>
      pieza(new THREE.CylinderGeometry(r1, r2, h, 20), color, x, y, z, padre, true);
    const aro = (color: number, x: number, y: number, z: number, r: number, g: number, padre: THREE.Object3D = c) =>
      pieza(new THREE.TorusGeometry(r, g, 8, 22), color, x, y, z, padre, true);
    const ambos = (f: (s: number) => void) => [-1, 1].forEach(f);
    /** Dos ojos, uno a cada lado de la cara. */
    const ojos = (x: number, y: number, z: number, r = 0.045, blanco = false) => ambos((s) => {
      if (blanco) bola(0xffffff, x - r * 0.35, y, z * s, r * 1.55, r * 1.7, r * 1.4);
      bola(0x14101c, x + (blanco ? r * 0.75 : 0), y, z * s * (blanco ? 1.12 : 1), r * 0.9, r * 1.15, r * 0.9);
      bola(0xffffff, x + r * (blanco ? 1.35 : 0.6), y + r * 0.5, z * s * 1.16, r * 0.35);
    });
    /** Patas que se balancean desde arriba. */
    const patas = (color: number, sitios: [number, number][], alto: number, grueso: number, pie = color) => sitios.forEach(([x, z]) => {
      const p = new THREE.Group();
      p.position.set(x, alto, z);
      c.add(p);
      tubo(color, 0, -alto / 2, 0, grueso, grueso * 0.85, alto, p);
      bola(pie, grueso * 0.4, -alto + grueso * 0.55, 0, grueso * 1.3, grueso * 0.65, grueso * 1.1, p);
      this.patas.push(p);
    });
    const alas = (color: number, x: number, y: number, z: number, largo: number, ancho: number) => ambos((s) => {
      const a = new THREE.Group();
      a.position.set(x, y, z * s);
      c.add(a);
      bola(color, -ancho * 0.15, 0, (largo / 2) * s, ancho / 2, 0.03, largo / 2, a);
      this.alas.push(a);
    });
    const cola = (x: number, y: number, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      c.add(g);
      this.colas.push(g);
      return g;
    };
    const llama = (x: number, y: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      c.add(g);
      this.llama = g;
      return g;
    };
    /** Una para ir andando y otra para atacar. */
    const dosFormas = (normal: THREE.Object3D, ataque: THREE.Object3D) => { this.formas = [normal, ataque]; ataque.visible = false; };
    return { c, bola, caja, cono, tubo, aro, ambos, ojos, patas, alas, cola, llama, dosFormas, gestos: (gs: THREE.Object3D[]) => { this.gestos = gs; } };
  }

  actualizar(dt: number, celebra: boolean) {
    const m = this.mascota;
    const t = (this.tiempo += dt);
    const rapido = Math.min(1, Math.abs(m.vx) / 3);
    const vuela = m.ficha.vuela;
    const avisa = m.fase === 'avisa';
    const ataca = m.fase === 'ataca';
    this.grupo.visible = m.fuera <= 0;
    const bote = vuela ? Math.sin(t * 3) * 0.09 : celebra ? Math.abs(Math.sin(t * 7)) * 0.4 : Math.abs(Math.sin(t * 11)) * 0.07 * rapido;
    this.grupo.position.set(m.x + (avisa ? Math.sin(t * 60) * 0.035 : 0), m.y + bote, ataca ? 0.1 : m.id === 'eclipse' ? -Math.sin(m.vuelta) * 0.9 : -0.35);
    // Se ladea un poco hacia la cámara para que se le vea la cara
    const meta = m.dir > 0 ? -0.5 : Math.PI + 0.5;
    this.giro += (meta - this.giro) * (1 - Math.exp(-dt * 12));
    this.grupo.rotation.y = this.giro;
    this.cuerpo.rotation.z = avisa ? 0.3 : ataca ? -0.3 : celebra && vuela ? Math.sin(t * 6) * 0.4 : 0;
    if (this.gestos) {
      // Ganando sonríe, igualados se pone nerviosa y perdiendo se enfada
      const d = m.dueno.vida - (m.dueno.objetivo?.vida ?? 100);
      const cual = celebra ? 0 : ataca || d < -25 ? 2 : d < 0 ? 1 : 0;
      this.gestos.forEach((g, i) => { g.visible = i === cual; });
    }
    if (this.formas) {
      this.formas[0].visible = !ataca;
      this.formas[1].visible = ataca;
    }
    const respira = 1 + Math.sin(t * 3.2) * 0.02 + (avisa ? 0.12 : 0);
    this.cuerpo.scale.set(respira, 2 - respira + (avisa ? 0.06 : 0), respira);
    this.patas.forEach((p, i) => { p.rotation.z = Math.sin(t * 16 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.75 * rapido; });
    this.alas.forEach((a, i) => { a.rotation.x = (i % 2 ? -1 : 1) * (0.15 + Math.sin(t * (ataca ? 28 : 13)) * 0.75) * (vuela || celebra || avisa ? 1 : 0.15); });
    this.colas.forEach((g, i) => { g.rotation.y = Math.sin(t * (celebra ? 14 : 5) - i * 0.6) * 0.4; });
    if (this.llama) this.llama.scale.set(ataca || m.id === 'mota' ? 0.85 + Math.sin(t * 40) * 0.2 + rapido * 0.4 : 0.01, 1, 1);
    this.montador?.animar(t, dt, ataca || celebra ? 2.5 : 1);
    const d = m.disparo;
    this.bala.visible = d !== null;
    if (d) {
      this.bala.position.set(d.x, d.y, 0.15);
      this.bala.scale.set(1.35, 0.9 + Math.sin(t * 30) * 0.12, 1);
    }
  }

  esconder() {
    this.grupo.visible = this.bala.visible = false;
  }

  liberar() {
    for (const o of this.objetos) {
      o.removeFromParent();
      o.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
    }
    this.montador?.liberar();
    this.materiales.forEach((m) => m.dispose());
    (this.bala.material as THREE.Material).dispose();
  }
}

type Piezas = ReturnType<MascotaMuneco['piezas']>;
const CUATRO = (x: number, z: number): [number, number][] => [[x, z], [x, -z], [-x, z], [-x, -z]];

const MODELOS: Record<string, (p: Piezas) => void> = {
  mota({ bola, ojos, cono, llama, ambos }) {
    bola(0xd8f2ff, 0.05, 0.28, 0, 0.2, 0.19, 0.19);
    for (const [x, y, z, r] of [[0, 0.42, 0.09, 0.05], [-0.05, 0.2, 0.15, 0.06], [0.05, 0.38, -0.13, 0.05]]) bola(0xa9dcf5, x, y, z, r, r, r * 0.7);
    ojos(0.19, 0.31, 0.085, 0.045);
    bola(0xff9ab0, 0.24, 0.23, 0, 0.02, 0.025, 0.03);
    ambos((s) => bola(0xffb3d0, 0.18, 0.24, 0.12 * s, 0.03, 0.02, 0.02));
    const f = llama(-0.05, 0.28);
    cono(0x5fb8ff, -0.33, 0, 0, 0.17, 0.66, -Math.PI / 2, f);
    cono(0xb58cff, -0.24, 0.07, 0.04, 0.11, 0.56, -Math.PI / 2, f);
    cono(0xffffff, -0.18, 0, 0, 0.1, 0.4, -Math.PI / 2, f);
  },
  punto({ caja, patas }) {
    // Un escarabajo hecho de píxeles, con un trozo mal colocado
    patas(0x14101c, [[0.12, 0.17], [0.12, -0.17], [0, 0.19], [0, -0.19], [-0.12, 0.17], [-0.12, -0.17]], 0.1, 0.022);
    const u = 0.075;
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
      if (Math.abs(i) + Math.abs(k) > 3) continue;
      const h = Math.abs(i) + Math.abs(k) < 2 ? 3 : Math.abs(i) + Math.abs(k) < 3 ? 2 : 1;
      caja(k === 0 ? 0x14101c : (i + k) % 3 === 0 ? 0x2affa0 : 0x1fae72, i * u, 0.12 + (h * u) / 2, k * u, u, h * u, u);
    }
    caja(0xff2a4a, -0.06, 0.4, 0.1, u, u, u);
    caja(0x3a6bff, -0.18, 0.33, -0.12, u, u, u);
    caja(0x14101c, 0.22, 0.2, 0, 0.1, 0.13, 0.2);
    for (const z of [-0.055, 0.055]) { caja(0xffffff, 0.275, 0.22, z, 0.02, 0.055, 0.055); caja(0x14101c, 0.24, 0.34, z, 0.035, 0.14, 0.035); }
  },
  novale({ bola, ojos, patas, cono, cola, ambos, caja }) {
    patas(0x4fb85a, [[0, 0.1], [0, -0.1]], 0.18, 0.07);
    bola(0x5fd06a, 0, 0.36, 0, 0.2, 0.22, 0.18);
    bola(0xffe45a, 0.06, 0.33, 0, 0.16, 0.18, 0.145);
    bola(0x5fd06a, 0.17, 0.66, 0, 0.21, 0.15, 0.16);
    caja(0x2a5f34, 0.27, 0.615, 0, 0.2, 0.014, 0.26);
    ambos((s) => { for (const x of [0.22, 0.29, 0.35]) cono(0xffffff, x, 0.595, 0.115 * s * (x > 0.3 ? 0.7 : 1), 0.016, 0.04, Math.PI); bola(0x5fd06a, 0.2, 0.4, 0.15 * s, 0.07, 0.03, 0.03); });
    ojos(0.23, 0.76, 0.09, 0.045, true);
    [0xff3b5c, 0xff9a2a, 0x2f9bff, 0xff3b5c].forEach((k, i) => cono(k, 0.03 - i * 0.08, 0.77 - i * 0.12, 0, 0.055, 0.13, -0.6));
    let padre = cola(-0.15, 0.28);
    for (let i = 0; i < 4; i++) {
      bola(0x5fd06a, -0.05, 0, 0, 0.09, 0.09 - i * 0.017, 0.09 - i * 0.017, padre);
      const g = cola(-0.09, -0.02);
      padre.add(g);
      padre = g;
    }
  },
  chiripa({ bola, ojos, patas, cono, cola, ambos, aro }) {
    patas(0xc98a5a, CUATRO(0.18, 0.09), 0.32, 0.042, 0xf2c14e);
    bola(0xc98a5a, 0, 0.43, 0, 0.28, 0.17, 0.16);
    const cuello = bola(0xc98a5a, 0.25, 0.6, 0, 0.1, 0.2, 0.09);
    cuello.rotation.z = -0.5;
    bola(0xc98a5a, 0.4, 0.75, 0, 0.17, 0.11, 0.1).rotation.z = -0.35;
    bola(0xf3dcc0, 0.52, 0.69, 0, 0.08, 0.075, 0.08);
    ojos(0.41, 0.8, 0.085, 0.038);
    ambos((s) => cono(0xc98a5a, 0.3, 0.9, 0.06 * s, 0.035, 0.12));
    for (const [x, y] of [[0.33, 0.88], [0.24, 0.84], [0.17, 0.75], [0.12, 0.65], [0.09, 0.56]]) bola(0xf3e6c8, x, y, 0, 0.065, 0.075, 0.05);
    const c = cola(-0.27, 0.5);
    for (let i = 0; i < 4; i++) bola(0xf3e6c8, -0.04 - i * 0.03, -i * 0.075, 0, 0.055, 0.075, 0.05, c);
    // Trébol y herradura
    for (let i = 0; i < 4; i++) bola(0x3fbf5a, 0.3 + Math.cos(i * 1.57 + 0.78) * 0.045, 0.9 + Math.sin(i * 1.57 + 0.78) * 0.045, 0.1, 0.04, 0.04, 0.015);
    aro(0xb9c0cc, 0.02, 0.45, 0.165, 0.06, 0.017);
  },
  luego({ bola, tubo, cola, ambos }) {
    // Perezosa colgada boca abajo de un globo, con la cara hacia delante
    bola(0xa88a68, -0.02, 0.2, 0, 0.27, 0.18, 0.17);
    bola(0xcbb391, 0, 0.13, 0, 0.2, 0.12, 0.14);
    bola(0xa88a68, 0.28, 0.3, 0, 0.16, 0.155, 0.16);
    bola(0xf0dfc0, 0.35, 0.29, 0, 0.11, 0.115, 0.125);
    ambos((s) => {
      bola(0x5a4630, 0.4, 0.31, 0.068 * s, 0.05, 0.034, 0.042);
      bola(0x14101c, 0.44, 0.31, 0.066 * s, 0.021, 0.021, 0.021);
      for (const [x, d] of [[0.16, -0.1], [-0.2, 0.13]]) {
        const brazo = tubo(0x967a5a, x + d / 2, 0.47, 0.06 * s, 0.03, 0.045, 0.42);
        brazo.rotation.set(-0.12 * s, 0, d > 0 ? -0.35 : 0.3);
      }
    });
    bola(0x3a2c22, 0.465, 0.275, 0, 0.026, 0.02, 0.03);
    bola(0x7a4a3a, 0.445, 0.235, 0, 0.014, 0.012, 0.045);
    tubo(0xffffff, -0.01, 0.74, 0, 0.012, 0.012, 0.22);
    bola(0x8a6a4a, -0.01, 0.67, 0, 0.07, 0.035, 0.08);
    const g = cola(-0.01, 0.84);
    bola(0xff7a2f, 0, 0.24, 0, 0.23, 0.27, 0.23, g);
    bola(0xffc49a, 0.09, 0.33, 0.14, 0.05, 0.07, 0.04, g);
    bola(0xff7a2f, 0, -0.035, 0, 0.04, 0.03, 0.04, g);
  },
  carrete({ bola, cono, tubo, aro, cola, patas, ambos }) {
    // Camaleón con ojos de objetivo y la cola enrollada como un carrete
    patas(0x54c2b0, CUATRO(0.15, 0.1), 0.16, 0.04);
    bola(0x54c2b0, 0, 0.3, 0, 0.28, 0.17, 0.14);
    [0xff5f8a, 0xffd23f, 0xb79aff, 0xff5f8a, 0xffd23f].forEach((k, i) => cono(k, -0.2 + i * 0.1, 0.46 - Math.abs(i - 2) * 0.025, 0, 0.05, 0.12));
    bola(0x54c2b0, 0.33, 0.38, 0, 0.17, 0.14, 0.13);
    cono(0x3aa392, 0.24, 0.55, 0, 0.09, 0.2, -0.7);
    ambos((s) => {
      tubo(0x2a2634, 0.36, 0.45, 0.13 * s, 0.075, 0.09, 0.1).rotation.x = Math.PI / 2;
      bola(0x59c8ff, 0.36, 0.45, 0.185 * s, 0.055, 0.055, 0.02);
      bola(0x14101c, 0.37, 0.45, 0.2 * s, 0.025, 0.025, 0.012);
    });
    bola(0xff5f8a, 0.47, 0.32, 0, 0.05, 0.02, 0.05);
    const c = cola(-0.27, 0.3);
    for (const [r, g] of [[0.15, 0.045], [0.08, 0.035]]) aro(0x54c2b0, -0.16, 0.02, 0, r, g, c);
  },
  tramoya({ bola, caja, cono, tubo, alas, ambos, cola, aro }) {
    // Pájaro de reloj de cuco: madera, tornillos y su puertecita a cuestas
    bola(0xc98a4a, 0, 0.2, 0, 0.2, 0.17, 0.15);
    bola(0xe0a868, 0.05, 0.16, 0, 0.15, 0.12, 0.12);
    bola(0xc98a4a, 0.19, 0.4, 0, 0.13);
    cono(0xf2b632, 0.4, 0.39, 0, 0.055, 0.28, Math.PI / 2);
    ambos((s) => { bola(0xffffff, 0.24, 0.44, 0.1 * s, 0.05, 0.055, 0.03); bola(0x14101c, 0.26, 0.44, 0.125 * s, 0.025); tubo(0xf2b632, 0.03, -0.02, 0.06 * s, 0.016, 0.016, 0.14); });
    [-0.35, 0, 0.35].forEach((g) => cono(0xe0457a, 0.16 + g * 0.12, 0.57, 0, 0.04, 0.17, g));
    alas(0x9a6238, -0.02, 0.27, 0.13, 0.34, 0.24);
    const c = cola(-0.18, 0.22);
    ambos((s) => { caja(0xe0457a, -0.13, 0, 0.05 * s, 0.24, 0.03, 0.07, c); });
    tubo(0xffffff, 0, 0.75, 0, 0.007, 0.007, 0.75);
    caja(0x8a5a34, 0, 1.12, 0, 0.42, 0.05, 0.07);
    aro(0xf2c14e, 0, 0.29, 0, 0.17, 0.018).rotation.y = Math.PI / 2;
  },
  polo({ bola, cono, tubo, patas, caja, ambos }) {
    // Erizo con el lomo de tornillos, llaves y tenedores
    patas(0x6a6f7d, CUATRO(0.13, 0.09), 0.1, 0.04);
    bola(0x8a92a6, -0.03, 0.27, 0, 0.27, 0.22, 0.21);
    bola(0xe6cfae, 0.2, 0.22, 0, 0.15, 0.13, 0.14);
    cono(0xe6cfae, 0.35, 0.21, 0, 0.07, 0.18, Math.PI / 2);
    bola(0x14101c, 0.45, 0.22, 0, 0.04);
    ambos((s) => { bola(0xffffff, 0.27, 0.31, 0.075 * s, 0.045, 0.05, 0.03); bola(0x14101c, 0.3, 0.31, 0.085 * s, 0.024); });
    for (let i = 0; i < 17; i++) {
      const an = 0.55 + (i % 6) * 0.43;
      const z = -0.16 + Math.floor(i / 6) * 0.16;
      const [dx, dy] = [Math.cos(an), Math.sin(an)];
      const r = 0.34 - Math.abs(z) * 0.3;
      const eje = tubo(0xc9ced6, -0.04 + dx * r, 0.27 + dy * r * 0.9, z, 0.018, 0.018, 0.2);
      eje.rotation.z = an - Math.PI / 2;
      const k = [0xf2b632, 0xe8344e, 0x2f6fe0][i % 3];
      const cabeza = i % 2 ? caja(k, -0.04 + dx * (r + 0.11), 0.27 + dy * (r + 0.11) * 0.9, z, 0.1, 0.045, 0.1) : tubo(k, -0.04 + dx * (r + 0.11), 0.27 + dy * (r + 0.11) * 0.9, z, 0.06, 0.06, 0.045);
      cabeza.rotation.z = an - Math.PI / 2;
    }
  },
  zarza({ bola, tubo, alas, ambos }) {
    // Mariquita a la que los lunares le miran
    bola(0x22202c, 0.02, 0.17, 0, 0.27, 0.13, 0.21);
    ambos((s) => bola(0xe8344e, -0.03, 0.22, 0.07 * s, 0.27, 0.2, 0.17));
    for (const [x, y, z] of [[-0.18, 0.36, 0.12], [0.05, 0.4, 0.13], [-0.05, 0.27, 0.225]]) ambos((s) => {
      bola(0xffffff, x, y, z * s, 0.055, 0.055, 0.045);
      bola(0x14101c, x + 0.02, y + 0.01, (z + 0.03) * s, 0.028);
    });
    bola(0x22202c, 0.27, 0.22, 0, 0.13, 0.13, 0.14);
    ambos((s) => {
      bola(0xffffff, 0.34, 0.27, 0.075 * s, 0.055, 0.06, 0.04);
      bola(0x14101c, 0.38, 0.27, 0.08 * s, 0.026);
      tubo(0x22202c, 0.32, 0.41, 0.07 * s, 0.012, 0.012, 0.16).rotation.set(0.3 * s, 0, -0.3);
      bola(0xff5fa2, 0.35, 0.49, 0.1 * s, 0.045);
      for (const x of [-0.14, 0.02, 0.17]) tubo(0x22202c, x, 0.04, 0.17 * s, 0.015, 0.015, 0.13);
    });
    alas(0xdff4ff, -0.1, 0.38, 0.08, 0.4, 0.2);
    bola(0x3fa85a, -0.08, 0.45, 0, 0.09, 0.02, 0.05);
  },
  jaque({ bola, caja, tubo, patas, cono, cola, ambos, aro }) {
    // Jirafa de tablero: media blanca y media negra, con peana
    patas(0xfaf6ea, CUATRO(0.15, 0.08), 0.3, 0.035, 0x1c1a26);
    bola(0xfaf6ea, 0, 0.4, 0, 0.24, 0.14, 0.13);
    for (let i = 0; i < 6; i++) caja(i % 2 ? 0x1c1a26 : 0xfaf6ea, 0.17 + i * 0.035, 0.52 + i * 0.12, 0, 0.12, 0.12, 0.12).rotation.z = -0.28;
    ambos((s) => { for (const [x, y] of [[-0.1, 0.44], [0.02, 0.37], [-0.02, 0.49]]) caja(0x1c1a26, x, y, 0.115 * s, 0.075, 0.075, 0.03); });
    bola(0xfaf6ea, 0.42, 1.25, 0, 0.15, 0.09, 0.09);
    bola(0x1c1a26, 0.54, 1.22, 0, 0.06, 0.055, 0.07);
    ambos((s) => {
      bola(0xffffff, 0.4, 1.32, 0.08 * s, 0.045, 0.05, 0.03);
      bola(0x14101c, 0.42, 1.32, 0.1 * s, 0.024);
      tubo(0xd9a227, 0.33, 1.4, 0.04 * s, 0.012, 0.012, 0.13);
      cono(0xfaf6ea, 0.28, 1.31, 0.11 * s, 0.035, 0.11, -1.2);
      bola(0xd0203f, 0.33, 1.48, 0.04 * s, 0.035);
    });
    aro(0xd9a227, 0.24, 0.72, 0, 0.09, 0.022).rotation.x = Math.PI / 2;
    const c = cola(-0.23, 0.46);
    tubo(0x1c1a26, -0.04, -0.08, 0, 0.012, 0.012, 0.18, c);
    bola(0xd9a227, -0.04, -0.18, 0, 0.035, 0.05, 0.035, c);
  },
  tiriton({ bola, ambos, cola, cono, aro, ojos }) {
    // Foca metida en un flotador, con un pez en la nariz
    bola(0xe3edfa, -0.05, 0.19, 0, 0.34, 0.17, 0.18);
    bola(0xe3edfa, 0.2, 0.36, 0, 0.16, 0.2, 0.15);
    bola(0xffffff, 0.3, 0.36, 0, 0.1, 0.075, 0.11);
    bola(0x22202c, 0.4, 0.4, 0, 0.035);
    ojos(0.29, 0.46, 0.085, 0.045);
    const f = aro(0xff7a3a, -0.03, 0.2, 0, 0.21, 0.07);
    f.rotation.y = Math.PI / 2;
    ambos((s) => { bola(0xb7c9de, 0.1, 0.07, 0.2 * s, 0.13, 0.03, 0.08).rotation.y = -0.5 * s; bola(0xff9ab0, 0.29, 0.38, 0.125 * s, 0.03, 0.02, 0.015); });
    const c = cola(-0.36, 0.2);
    ambos((s) => { bola(0xb7c9de, -0.09, 0.03, 0.07 * s, 0.12, 0.03, 0.06, c).rotation.y = 0.5 * s; });
    // El pez en equilibrio
    const p = cola(0.42, 0.52);
    bola(0x59c8ff, 0, 0.03, 0, 0.13, 0.06, 0.035, p);
    cono(0x59c8ff, -0.16, 0.03, 0, 0.06, 0.09, Math.PI / 2, p);
    bola(0xffffff, 0.08, 0.05, 0.03, 0.018, 0.018, 0.01, p);
  },
  remiendo({ bola, caja, patas, cola, ambos, tubo, cono, aro }) {
    // Ratón de retales: orejas de botón, ojo de alfiler y dedal por casco
    patas(0x8a5a34, CUATRO(0.13, 0.08), 0.1, 0.04);
    bola(0x35b8c9, -0.12, 0.23, 0, 0.17, 0.17, 0.16);
    bola(0xf2b632, 0.06, 0.23, 0, 0.17, 0.16, 0.155);
    bola(0xe6c79a, 0.26, 0.3, 0, 0.15, 0.13, 0.13);
    cono(0xe6c79a, 0.4, 0.27, 0, 0.07, 0.16, Math.PI / 2);
    bola(0xe0457a, 0.48, 0.28, 0, 0.035);
    [[0x3a7fd0, 1], [0xe8553a, -1]].forEach(([k, s]) => {
      tubo(k, 0.2, 0.47, 0.11 * s, 0.11, 0.11, 0.035).rotation.x = Math.PI / 2;
      aro(0xffffff, 0.2, 0.47, 0.13 * s, 0.08, 0.01);
      ambos((q) => bola(0x14101c, 0.2 + q * 0.028, 0.47, 0.135 * s, 0.014));
    });
    ambos((s) => { bola(s > 0 ? 0x14101c : 0xffffff, 0.35, 0.35, 0.085 * s, 0.034); caja(0xffffff, 0.43, 0.2, 0.022 * s, 0.02, 0.06, 0.035); });
    tubo(0xc9ced6, 0.27, 0.46, 0, 0.055, 0.075, 0.12);
    for (let i = 0; i < 5; i++) caja(0x2a2030, -0.03, 0.12 + i * 0.055, 0.157 - Math.abs(i - 2) * 0.012, 0.055, 0.012, 0.012).rotation.z = i % 2 ? 0.4 : -0.4;
    let padre = cola(-0.27, 0.22);
    for (let i = 0; i < 6; i++) {
      bola([0xe0457a, 0x8fd14f, 0x7a5cff][i % 3], -0.05, 0, 0, 0.055, 0.03, 0.03, padre);
      const g = cola(-0.09, 0.02);
      padre.add(g);
      padre = g;
    }
  },
  vidriera({ bola, cono, alas, cola, ambos, caja }) {
    // Libélula de cristal: ojos enormes, cuatro alas y cola de arcoíris
    bola(0x8a4fe8, 0.05, 0, 0, 0.15, 0.13, 0.12);
    bola(0x4fd8f0, 0.24, 0.02, 0, 0.12, 0.11, 0.11);
    ambos((s) => {
      bola(0xf0304e, 0.29, 0.07, 0.085 * s, 0.085, 0.095, 0.07);
      bola(0xffffff, 0.335, 0.11, 0.115 * s, 0.024);
      bola(0x14101c, 0.355, 0.06, 0.1 * s, 0.03, 0.04, 0.025);
      caja(0x14101c, 0.08, -0.13, 0.05 * s, 0.015, 0.1, 0.015);
    });
    alas(0xbff2ff, 0.1, 0.12, 0.05, 0.62, 0.17);
    alas(0xffd9f4, -0.07, 0.11, 0.05, 0.52, 0.15);
    let padre = cola(-0.08, 0);
    [0xf0304e, 0xff8a2e, 0xffd23f, 0x25b873, 0x2f7bf0, 0x9a55f2].forEach((color, i) => {
      bola(color, -0.055, 0, 0, 0.07, 0.062 - i * 0.005, 0.062 - i * 0.005, padre);
      if (i === 5) { cono(color, -0.15, 0, 0, 0.045, 0.12, -Math.PI / 2, padre); return; }
      const g = cola(-0.1, 0.005);
      padre.add(g);
      padre = g;
    });
  },
  pliegue({ c, dosFormas, cola }) {
    // Zorro de papel; para atacar se despliega y se vuelve a doblar en avión
    const h = { blanco: 0xfbf7ee, rojo: 0xf0702a, oro: 0xffc93a, tinta: 0x1c1420 };
    const zorro = grupo(c);
    pon(zorro, new THREE.ConeGeometry(0.2, 0.46, 4).rotateZ(0.5), h.rojo, -0.06, 0.24);
    pon(zorro, new THREE.ConeGeometry(0.12, 0.3, 4).rotateZ(0.2), h.blanco, 0.07, 0.17);
    for (const s of [-1, 1]) for (const x of [-0.17, 0.12]) pon(zorro, new THREE.ConeGeometry(0.045, 0.2, 4).rotateX(Math.PI), h.tinta, x, 0.09, 0.09 * s);
    const cabeza = grupo(zorro, 0.13, 0.47);
    pon(cabeza, new THREE.OctahedronGeometry(0.19).scale(0.9, 0.85, 1.15), h.rojo);
    pon(cabeza, new THREE.ConeGeometry(0.12, 0.28, 4).rotateZ(-Math.PI / 2 - 0.15), h.blanco, 0.2, -0.04);
    pon(cabeza, new THREE.OctahedronGeometry(0.035), h.tinta, 0.34, -0.06);
    for (const s of [-1, 1]) {
      pon(cabeza, new THREE.ConeGeometry(0.075, 0.24, 4).scale(0.6, 1, 1).rotateX(0.25 * s), h.rojo, -0.03, 0.2, 0.12 * s);
      pon(cabeza, new THREE.ConeGeometry(0.04, 0.13, 4).scale(0.6, 1, 1).rotateX(0.25 * s), h.blanco, 0.02, 0.18, 0.12 * s, false);
      pon(cabeza, new THREE.OctahedronGeometry(0.035).scale(0.8, 1.2, 0.6), h.tinta, 0.13, 0.045, 0.1 * s, false);
    }
    const rabo = cola(-0.18, 0.2);
    zorro.add(rabo);
    pon(rabo, new THREE.OctahedronGeometry(0.17).scale(1.5, 0.75, 0.75).rotateZ(-0.7), h.rojo, -0.18, 0.14);
    pon(rabo, new THREE.ConeGeometry(0.09, 0.2, 4).rotateZ(0.8), h.blanco, -0.38, 0.32);
    const avion = grupo(c, 0, 0.3);
    for (const s of [-1, 1]) {
      const ala = grupo(avion);
      ala.rotation.x = Math.PI / 2 - 0.22 * s;
      pon(ala, hoja([[0.55, 0], [-0.4, 0.36 * s], [-0.4, 0]]), s > 0 ? h.blanco : h.rojo);
    }
    pon(avion, hoja([[0.55, 0], [-0.4, 0], [-0.4, -0.2]]), h.rojo);
    dosFormas(zorro, avion);
  },
  cirio({ bola, cono, alas, tubo, ambos }) {
    // Polilla dorada y peluda, con antenas de pluma y ojos de enamorada
    bola(0xffe2a0, 0.06, 0.02, 0, 0.17, 0.17, 0.16);
    bola(0xd9962a, -0.16, -0.04, 0, 0.19, 0.12, 0.12);
    bola(0xffe2a0, -0.23, -0.06, 0, 0.05, 0.125, 0.125);
    cono(0xffd23f, -0.37, -0.08, 0, 0.07, 0.16, -Math.PI / 2);
    bola(0xf2b632, 0.2, 0.1, 0, 0.14, 0.135, 0.14);
    ambos((s) => {
      bola(0xffffff, 0.27, 0.13, 0.075 * s, 0.07, 0.085, 0.055);
      // Dos bolitas y una punta: corazones por pupilas
      for (const k of [-1, 1]) bola(0xf0304e, 0.33, 0.155, (0.085 + k * 0.017) * s, 0.02);
      cono(0xf0304e, 0.333, 0.12, 0.085 * s, 0.032, 0.055, Math.PI, undefined);
      const antena = tubo(0x7a4a1c, 0.27, 0.32, 0.08 * s, 0.012, 0.012, 0.26);
      antena.rotation.set(0.35 * s, 0, -0.45);
      for (let i = 0; i < 4; i++) bola(0xffe2a0, 0, -0.06 + i * 0.055, 0, 0.05 - i * 0.006, 0.014, 0.014, antena);
    });
    alas(0xffc62e, 0.04, 0.1, 0.08, 0.56, 0.36);
    alas(0xff8a2e, -0.12, 0.06, 0.08, 0.4, 0.26);
  },
  azogue({ c, cola, ambos, bola }) {
    // Gatito de plata que chorrea: las patas son charquitos
    const plata = metal(0xf0f4ff);
    const pieza = (geo: THREE.BufferGeometry, x: number, y: number, z: number, padre: THREE.Object3D = c) => {
      const m = new THREE.Mesh(geo, plata);
      m.position.set(x, y, z);
      m.add(new THREE.Mesh(geo, tinta));
      padre.add(m);
      return m;
    };
    const b = (r: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 22, 16).scale(x, y, z);
    pieza(b(0.34, 1.15, 0.13, 0.85), -0.02, 0.04, 0);
    pieza(b(0.21, 1.2, 1, 0.9), -0.07, 0.2, 0);
    pieza(b(0.19, 1, 0.92, 1.05), 0.17, 0.4, 0);
    ambos((s) => {
      pieza(new THREE.ConeGeometry(0.07, 0.17, 12).rotateX(0.25 * s), 0.14, 0.58, 0.11 * s);
      bola(0x14101c, 0.32, 0.42, 0.085 * s, 0.035, 0.045, 0.03);
      bola(0xffffff, 0.345, 0.44, 0.1 * s, 0.013);
      pieza(b(0.055, 1, 1.6, 1), 0.1, 0.1, 0.11 * s);
    });
    bola(0xff7fae, 0.36, 0.37, 0, 0.022);
    let padre = cola(-0.27, 0.24);
    for (let i = 0; i < 6; i++) {
      pieza(b(0.06 - i * 0.004, 1.1, 1.1, 1), -0.03, 0.03, 0, padre);
      const g = cola(-0.05, 0.075);
      padre.add(g);
      padre = g;
    }
    pieza(b(0.05, 1, 1.3, 1), -0.02, 0.09, 0, padre);
  },
  calambre({ c, bola, caja, tubo, aro, cola, ambos }) {
    // Serpiente de cable enroscada; la cabeza es un enchufe con las clavijas de colmillos
    for (let i = 0; i < 3; i++) aro(i % 2 ? 0x2f2648 : 0x43366a, -0.06, 0.06 + i * 0.09, 0, 0.22 - i * 0.04, 0.052).geometry.rotateX(Math.PI / 2);
    bola(0x43366a, 0.06, 0.34, 0, 0.055, 0.12, 0.055);
    bola(0x43366a, 0.08, 0.46, 0, 0.055, 0.1, 0.055);
    const cuello = tubo(0x1fb4ff, 0.12, 0.56, 0, 0.07, 0.09, 0.1);
    cuello.rotation.z = -1.2;
    caja(0xfff6e6, 0.24, 0.6, 0, 0.2, 0.2, 0.26);
    bola(0xfff6e6, 0.15, 0.6, 0, 0.1, 0.1, 0.13);
    ambos((s) => {
      caja(0xffc93a, 0.42, 0.57, 0.065 * s, 0.17, 0.035, 0.035);
      bola(0xffffff, 0.28, 0.72, 0.08 * s, 0.065);
      bola(0x14101c, 0.33, 0.73, 0.085 * s, 0.032);
    });
    const luz = luzDe(0xff2f9e);
    neon(c, [[0.17, 0.09, 0.22], [-0.05, 0.13, 0.27], [-0.28, 0.17, 0.08], [-0.2, 0.22, -0.16], [0.04, 0.28, -0.1]], luz, 0.022);
    let padre = cola(-0.25, 0.07);
    for (let i = 0; i < 5; i++) {
      bola(i % 2 ? 0xff2f9e : 0x43366a, -0.04, 0.01, 0, 0.05, 0.036, 0.036, padre);
      const g = cola(-0.07, 0.03);
      padre.add(g);
      padre = g;
    }
    bola(0xffe23f, -0.03, 0.02, 0, 0.055, 0.055, 0.055, padre);
  },
  antifaz({ c, bola, caja, cono, patas, ambos, gestos }) {
    // Mascarita con ocho patas de araña y tres caras: contenta, nerviosa y furiosa
    patas(0x2a2044, [[0.16, 0.19], [0.05, 0.24], [-0.07, 0.24], [-0.17, 0.19], [0.16, -0.19], [0.05, -0.24], [-0.07, -0.24], [-0.17, -0.19]], 0.2, 0.022);
    bola(0x2a2044, -0.06, 0.27, 0, 0.17, 0.14, 0.2);
    const caras = [0xffe08a, 0x9fd8ff, 0xff5a4a].map((color, n) => {
      const g = grupo(c, 0.1, 0.36, 0);
      g.rotation.z = 0.12;
      bola(color, 0, 0, 0, 0.1, 0.22, 0.21, g);
      ambos((s) => {
        bola(0x15101f, 0.085, 0.05, 0.085 * s, 0.03, n === 1 ? 0.07 : n ? 0.032 : 0.05, 0.05, g);
        bola(0xffffff, 0.108, 0.06, 0.09 * s, 0.014, 0.018, 0.018, g);
        if (n === 2) { cono(0xffd24a, -0.01, 0.24, 0.11 * s, 0.04, 0.15, 0, g); caja(0x15101f, 0.09, 0.11, 0.085 * s, 0.032, 0.026, 0.11, g).rotation.x = -0.5 * s; }
        if (n === 1) bola(0x4fb4ff, 0.1, -0.035, 0.115 * s, 0.02, 0.034, 0.02, g);
      });
      // La boca: sonrisa, temblor o dientes
      for (let i = -3; i <= 3; i++) bola(n === 2 && i % 2 ? 0xffffff : 0x15101f, 0.085, -0.1 + (n === 0 ? i * i * 0.0065 : n === 1 ? (i % 2) * 0.014 : -i * i * 0.005), i * 0.026, 0.02, n === 2 ? 0.03 : 0.018, 0.018, g);
      return g;
    });
    gestos(caras);
  },
  eclipse({ c, bola, caja, patas, cola, ambos }) {
    // Perrito de roca con grietas encendidas y la cola de fuego
    const roca = (r: number, x: number, y: number, z: number, e: [number, number, number], color = 0x6a5c78, padre: THREE.Object3D = c) => {
      const geo = new THREE.IcosahedronGeometry(r, 1).scale(...e);
      const m = new THREE.Mesh(geo, dibujo(color));
      m.position.set(x, y, z);
      m.add(new THREE.Mesh(geo, tinta));
      padre.add(m);
      return m;
    };
    const lumbre = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
    const grieta = (x: number, y: number, z: number, giro: number, largo: number) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, largo, 4, 8), lumbre);
      m.position.set(x, y, z);
      m.rotation.set(0.25 * Math.sign(z), 0, giro);
      c.add(m);
    };
    roca(0.21, -0.04, 0.24, 0, [1.25, 0.95, 0.95]);
    roca(0.2, 0.2, 0.45, 0, [1, 0.95, 1.05]);
    roca(0.1, 0.36, 0.39, 0, [1.15, 0.8, 1.05], 0x8a7a98);
    bola(0x14101c, 0.47, 0.42, 0, 0.04, 0.035, 0.045);
    patas(0x584b66, [[0.12, 0.1], [0.12, -0.1], [-0.18, 0.1], [-0.18, -0.1]], 0.15, 0.05);
    ambos((s) => {
      bola(0xffffff, 0.34, 0.52, 0.09 * s, 0.05);
      bola(0x14101c, 0.38, 0.53, 0.095 * s, 0.026);
      roca(0.09, 0.12, 0.6, 0.14 * s, [0.7, 1.35, 0.5], 0x584b66).rotation.x = 0.35 * s;
      grieta(-0.02, 0.27, 0.19 * s, 0.7, 0.16);
      grieta(-0.13, 0.21, 0.18 * s, -0.6, 0.1);
      grieta(0.15, 0.4, 0.19 * s, -0.9, 0.08);
    });
    caja(0xff5a7a, 0.4, 0.31, 0, 0.08, 0.02, 0.06);
    const rabo = cola(-0.27, 0.32);
    [0.15, 0.12, 0.085].forEach((r, i) => { llama(rabo, i ? 0xffb52a : 0xff6a1f, r, -i * 0.17, 0, 0).rotation.z = 1.25; });
  },
  pesadilla({ c, bola, caja, cono, tubo, patas, ambos, dosFormas }) {
    // Sombra peluda en pijama. Quieta, lleva la camita encima como un caracol; al atacar la deja y corre
    const pelo = 0x3a2a78;
    const bicho = grupo(c, 0.08, 0, 0);
    bola(pelo, 0, 0.27, 0, 0.2, 0.2, 0.2, bicho);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const h = 1 - ((i + 0.5) / 26) * 1.5;
      const r = Math.sqrt(1 - h * h);
      const m = cono(i % 3 ? pelo : 0x5a42a8, r * Math.cos(a) * 0.19, 0.27 + h * 0.19, r * Math.sin(a) * 0.19, 0.045, 0.13, 0, bicho);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(r * Math.cos(a), h, r * Math.sin(a)));
    }
    // Pijama de rayas
    for (let i = 0; i < 4; i++) tubo(i % 2 ? 0xffffff : 0x6fc6ff, 0, 0.1 + i * 0.045, 0, 0.195 + i * 0.008, 0.19 + i * 0.008, 0.045, bicho);
    ambos((s) => {
      bola(0xffe14a, 0.17, 0.34, 0.085 * s, 0.05, 0.066, 0.06, bicho);
      bola(0x15101f, 0.21, 0.34, 0.085 * s, 0.02, 0.036, 0.024, bicho);
      cono(0xffffff, 0.2, 0.225, 0.05 * s, 0.022, 0.06, 0, bicho).rotation.z = Math.PI;
    });
    patas(0x6fc6ff, [[0.12, 0.1], [0.12, -0.1], [0.02, 0.1], [0.02, -0.1]], 0.1, 0.045, pelo);
    const cama = grupo(c, 0, 0.52, 0);
    caja(0x8a5a44, 0, 0, 0, 0.62, 0.07, 0.42, cama);
    caja(0xfff4f8, 0.02, 0.07, 0, 0.56, 0.08, 0.38, cama);
    caja(0xb58cff, 0.1, 0.105, 0, 0.42, 0.06, 0.41, cama);
    caja(0xffffff, -0.2, 0.14, 0, 0.14, 0.06, 0.28, cama);
    caja(0x8a5a44, -0.32, 0.14, 0, 0.05, 0.36, 0.44, cama);
    for (const x of [-0.27, 0.27]) for (const z of [-0.18, 0.18]) tubo(0x8a5a44, x, -0.16, z, 0.025, 0.02, 0.28, cama);
    const nada = grupo(c, 0, 0, 0);
    dosFormas(cama, nada);
  },
  error({ c, caja, patas, ambos, alas }) {
    // Escarabajo de cubitos con los ojos en cruz y el suelo a medio comer
    const color = [0x2fe0ff, 0xff3fb4, 0xffe23f, 0x5dff7a, 0x8a5cff];
    for (let x = 0; x < 5; x++) for (let z = -2; z <= 2; z++) for (let y = 0; y < 2; y++) {
      if (Math.hypot(x - 2, z) + y * 1.1 > 2.6 || (x === 0 && z === 1)) continue;
      caja(color[(x * 3 + z * 7 + y + 15) % 5], -0.26 + x * 0.105, 0.2 + y * 0.105, z * 0.105, 0.1, 0.1, 0.1);
    }
    caja(0x2a2540, 0.31, 0.22, 0, 0.2, 0.2, 0.28);
    ambos((s) => {
      for (const g of [0.785, -0.785]) caja(0xff2f4f, 0.42, 0.26, 0.075 * s, 0.02, 0.12, 0.03).rotation.x = g;
      caja(0x2a2540, 0.4, 0.38, 0.09 * s, 0.03, 0.14, 0.03).rotation.z = -0.5;
      caja(color[s > 0 ? 0 : 1], 0.45, 0.45, 0.09 * s, 0.06, 0.06, 0.06);
      caja(0xfff6e6, 0.43, 0.13, 0.05 * s, 0.08, 0.05, 0.04);
    });
    patas(0x2a2540, [[0.16, 0.2], [0, 0.24], [-0.16, 0.2], [0.16, -0.2], [0, -0.24], [-0.16, -0.2]], 0.15, 0.028);
    for (let i = 0; i < 5; i++) caja(color[i], 0.55 + (i % 3) * 0.1, 0.03, (i - 2) * 0.09, 0.05, 0.05, 0.05);
    void alas;
  },
  bestia({ c, patas, cola }) {
    // Cachorro de bestia: casi todo cabeza, con la cadenita rota al cuello
    const pinta = { pelo: 0x2a2438, punta: 0x6a4fa8, ojos: 0xffd62e, hueso: 0xf4ead2, carne: 0xc02848 };
    peluda(c, pinta, [0.15, 0.14, 0.2], 34, 0.13, -0.1, 0.24, 0).rotation.y = Math.PI / 2;
    const k = cabeza(c, pinta);
    k.g.position.set(0.13, 0.43, 0);
    k.g.rotation.y = Math.PI / 2;
    k.g.scale.setScalar(0.5);
    k.boca(0.3);
    patas(0x2a2438, [[0.05, 0.1], [0.05, -0.1], [-0.2, 0.1], [-0.2, -0.1]], 0.15, 0.045, 0x6a4fa8);
    const collar = ponBestia(c, new THREE.TorusGeometry(0.15, 0.028, 8, 22), 0xc02848, 0.03, 0.31, 0);
    collar.rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++) ponBestia(c, new THREE.TorusGeometry(0.036, 0.012, 6, 12), 0xb8c0d0, 0.02 - i * 0.055, 0.17 - Math.min(i, 2) * 0.065, 0.16).rotation.y = i % 2 ? 1.4 : 0;
    const rabo = cola(-0.28, 0.3);
    peluda(rabo, pinta, [0.045, 0.045, 0.12], 12, 0.09, -0.08, 0.05, 0).rotation.set(0, Math.PI / 2, 0);
  },
  jefe({ c, caja, patas, cola }) {
    // Cofre con patas: la tapa es la mandíbula de arriba, y dentro hay oro, lengua y ojos
    const [madera, oro] = [0x9a5f34, 0xe0ac46];
    caja(madera, 0, 0.3, 0, 0.5, 0.26, 0.42);
    for (const x of [-0.2, 0.2]) caja(oro, x, 0.3, 0, 0.06, 0.28, 0.44);
    caja(0x5a1020, 0, 0.435, 0, 0.44, 0.02, 0.36);
    for (let i = 0; i < 7; i++) ponBestia(c, new THREE.CylinderGeometry(0.05, 0.05, 0.018, 14), 0xffd23f, -0.14 + (i % 3) * 0.08, 0.45 + (i % 2) * 0.02, -0.12 + (i % 4) * 0.08).rotation.set(i, 0, i * 0.7);
    const tapa = cola(-0.25, 0.46);
    tapa.rotation.z = 0.55;
    const curva = ponBestia(tapa, new THREE.CylinderGeometry(0.21, 0.21, 0.5, 22, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), madera, 0.25, 0, 0);
    curva.rotation.x = 0;
    for (const x of [0.05, 0.45]) ponBestia(tapa, new THREE.TorusGeometry(0.215, 0.02, 8, 20, Math.PI).rotateY(Math.PI / 2), oro, x, 0, 0);
    for (const z of [-0.09, 0.09]) { ponBestia(tapa, new THREE.SphereGeometry(0.065, 14, 10), 0xfff6e6, 0.44, 0.16, z); ponBestia(tapa, new THREE.SphereGeometry(0.03, 10, 8), 0xc02020, 0.5, 0.165, z); }
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 0.085;
      ponBestia(tapa, new THREE.ConeGeometry(0.035, 0.12, 8).rotateX(Math.PI), 0xfff6e6, 0.48, -0.04, z);
      ponBestia(c, new THREE.ConeGeometry(0.035, 0.11, 8), 0xfff6e6, 0.23, 0.48, z * 0.9 + 0.02);
    }
    caja(oro, 0.265, 0.33, 0, 0.03, 0.13, 0.11);
    caja(0x14101c, 0.285, 0.325, 0, 0.01, 0.06, 0.025);
    const lengua = ponBestia(c, new THREE.CapsuleGeometry(0.05, 0.2, 6, 10).rotateZ(1.2), 0xff5a78, 0.28, 0.44, 0.06);
    lengua.scale.y = 0.7;
    patas(0x6a3f24, [[0.16, 0.14], [0.16, -0.14], [-0.16, 0.14], [-0.16, -0.14]], 0.18, 0.045, oro);
  },
  dragon({ c }) {
    // Lagartija con alas y cabezota, con el estornudo a medio salir
    const eje = grupo(c, 0, 0, 0);
    eje.rotation.y = Math.PI / 2;
    const d = dragon(eje, { piel: 0xd8432e, oro: 0xffc93a, fuego: 0xff7a1f, ala: 0xffa23a, vientre: 0xffe0a0, ojos: 0x2f8f5a, hueso: 0xfff2d8 }, 'cria');
    d.g.scale.setScalar(0.72);
    d.mueve(0.4, { abre: 0.45, aire: 0.25 });
    [0.055, 0.04, 0.028].forEach((r, i) => { llama(d.testa.g, i ? 0xffc93a : 0xff7a1f, r * 1.4, 0, -0.03 + i * 0.03, 0.48 + i * 0.09).rotation.x = Math.PI / 2; });
  },
  golem({ c, bola, caja, patas, ambos }) {
    // Piedrecita con musgo y un cubo por sombrero, torcido
    const roca = { piedra: 0x9693a4, oscura: 0x7b7889, musgo: 0x6fae3f, cristal: 0x3fe0ff, oro: 0xe8b23a, madera: 0x9a5f34, hierro: 0x596073 };
    piedra(c, roca, 0.27, 0.25, 0.26, 0, 0.36, 0, 2, true);
    ambos((s) => {
      bola(0xffffff, 0.23, 0.4, 0.09 * s, 0.065);
      bola(0x14101c, 0.285, 0.4, 0.085 * s, 0.032);
      piedra(c, roca, 0.07, 0.07, 0.07, 0.06, 0.28, 0.28 * s, 1);
    });
    caja(0x14101c, 0.26, 0.29, 0, 0.02, 0.02, 0.08);
    const cubo = grupo(c, -0.02, 0.56, 0);
    cubo.rotation.z = 0.22;
    ponBestia(cubo, new THREE.CylinderGeometry(0.13, 0.19, 0.24, 20), 0x2f8fc0, 0, 0.12, 0);
    ponBestia(cubo, new THREE.TorusGeometry(0.19, 0.018, 8, 22).rotateX(Math.PI / 2), 0xd9e2ea, 0, 0.01, 0);
    ponBestia(cubo, new THREE.TorusGeometry(0.17, 0.012, 6, 18, Math.PI).rotateY(Math.PI / 2), 0xd9e2ea, 0, 0, 0).rotation.x = 2.4;
    patas(0x7b7889, [[0.07, 0.12], [0.07, -0.12]], 0.16, 0.05);
  },
  arana({ c, bola, patas, ambos }) {
    // Arañita peluda con lazo, colgada de su hilo
    patas(0x241b38, [[0.15, 0.2], [0.05, 0.25], [-0.06, 0.25], [-0.16, 0.2], [0.15, -0.2], [0.05, -0.25], [-0.06, -0.25], [-0.16, -0.2]], 0.22, 0.022);
    const pelo = peluda(c, { pelo: 0x3a2a5c, punta: 0x8a3fd0, ojos: 0xff2f55, hueso: 0xffffff, carne: 0xff5a7a }, [0.24, 0.22, 0.24], 60, 0.09, -0.04, 0.36, 0);
    pelo.name = 'pelo';
    ambos((s) => {
      bola(0xffffff, 0.17, 0.4, 0.085 * s, 0.075);
      bola(0x14101c, 0.235, 0.4, 0.08 * s, 0.036);
      bola(0xff2f55, 0.15, 0.52, 0.05 * s, 0.03);
      bola(0xff5fa8, 0, 0.62, 0.1 * s, 0.05, 0.075, 0.1);
      bola(0xffa0c0, 0.2, 0.31, 0.12 * s, 0.03);
    });
    bola(0xffd23f, 0.03, 0.62, 0, 0.04);
    const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 7, 5), new THREE.MeshBasicMaterial({ color: 0xf6f2ff }));
    hilo.position.set(0, 4.1, 0);
    c.add(hilo);
  },
  mimico({ c, caja, bola, aro, cono, patas, ambos, cola }) {
    // Cajita de música con dientes de leche; la bailarina va en un muelle
    const [rosa, crema, oro] = [0xff8ab8, 0xfff3e0, 0xe8c15a];
    caja(rosa, 0, 0.28, 0, 0.4, 0.22, 0.42);
    for (const y of [0.18, 0.38]) caja(oro, 0, y, 0, 0.42, 0.03, 0.44);
    caja(0x6a1430, 0, 0.4, 0, 0.35, 0.02, 0.37);
    ambos((s) => {
      bola(0xffffff, 0.2, 0.3, 0.1 * s, 0.05, 0.06, 0.06);
      bola(0x14101c, 0.24, 0.3, 0.1 * s, 0.026, 0.036, 0.03);
      bola(0xffc0d8, 0.2, 0.225, 0.15 * s, 0.02, 0.025, 0.035);
    });
    for (let i = 0; i < 5; i++) cono(crema, 0.17, 0.44, (i - 2) * 0.075, 0.035, 0.08);
    // Tapa con espejo, abierta hacia atrás
    const tapa = cola(-0.2, 0.41);
    tapa.rotation.z = 0.35;
    caja(rosa, 0, 0.2, 0, 0.06, 0.38, 0.42, tapa);
    caja(0xbfe8ff, 0.035, 0.2, 0, 0.012, 0.28, 0.32, tapa);
    for (let i = 0; i < 4; i++) cono(crema, 0.03, 0.37, (i - 1.5) * 0.09, 0.03, 0.08, 1.9, tapa);
    for (let i = 0; i < 3; i++) aro(oro, 0, 0.42 + i * 0.03, 0, 0.04, 0.01).rotation.x = Math.PI / 2;
    const baila = cola(0, 0.5);
    cono(0xffffff, 0, 0.09, 0, 0.13, 0.1, 0, baila);
    bola(rosa, 0, 0.17, 0, 0.04, 0.07, 0.035, baila);
    bola(0xffe0c8, 0, 0.29, 0, 0.055, 0.06, 0.055, baila);
    bola(0x5a3420, -0.012, 0.32, 0, 0.056, 0.045, 0.058, baila);
    bola(0x5a3420, 0, 0.385, 0, 0.028, 0.028, 0.028, baila);
    ambos((s) => { bola(0x14101c, 0.052, 0.295, 0.022 * s, 0.009); const b = caja(0xffe0c8, 0, 0.25, 0.07 * s, 0.031, 0.17, 0.02, baila); b.rotation.x = 0.7 * s; });
    patas(oro, [[0.13, 0.14], [0.13, -0.14], [-0.13, 0.14], [-0.13, -0.14]], 0.17, 0.035);
  },
  enterrador({ c, caja, bola, cono, aro, patas, ambos, gestos, cola }) {
    // Puertecita con patas y la hoja entreabierta; dentro vive un bicho distinto según el día
    const [marco, hoja, oro] = [0x2a2f52, 0x5f6aa0, 0xe8c25a];
    ambos((s) => caja(marco, 0, 0.44, 0.2 * s, 0.14, 0.6, 0.07));
    caja(marco, 0, 0.75, 0, 0.16, 0.08, 0.48);
    caja(marco, 0, 0.16, 0, 0.16, 0.05, 0.46);
    cono(oro, 0, 0.85, 0, 0.05, 0.13);
    caja(0x120e30, -0.04, 0.44, 0, 0.03, 0.54, 0.34);
    for (let i = 0; i < 7; i++) bola(0xfff3c8, -0.02, 0.25 + ((i * 0.17) % 0.42), Math.sin(i * 2.3) * 0.14, 0.012);
    const gira = cola(0.05, 0.44, 0.17);
    const tabla = grupo(gira, 0, 0, 0);
    tabla.rotation.y = 0.95;
    caja(hoja, 0, 0, -0.17, 0.05, 0.54, 0.34, tabla);
    for (const y of [-0.17, 0.17]) caja(oro, 0.005, y, -0.13, 0.06, 0.04, 0.24, tabla);
    aro(oro, 0.045, 0, -0.28, 0.035, 0.012, tabla).rotation.y = Math.PI / 2;
    ambos((s) => { bola(0xffffff, 0.04, 0.08, -0.17 + 0.065 * s, 0.03, 0.05, 0.045, tabla); bola(0x14101c, 0.065, 0.08, -0.17 + 0.065 * s, 0.016, 0.028, 0.022, tabla); });
    const bichos = [0x7fe0c8, 0xffb04a, 0xff5a7a].map((color, n) => {
      const g = grupo(c, 0.1, 0.42, -0.04);
      bola(color, 0, 0, 0, 0.1, 0.095, 0.1, g);
      ambos((s) => { bola(0xffffff, 0.07, 0.03, 0.04 * s, 0.032, 0.036, 0.03, g); bola(0x14101c, 0.095, 0.03, 0.04 * s, 0.014, 0.02, 0.014, g); });
      if (n === 0) ambos((s) => { bola(color, 0, 0.12, 0.04 * s, 0.014, 0.06, 0.014, g); bola(0xffd23f, 0, 0.18, 0.05 * s, 0.026, 0.026, 0.026, g); });
      if (n === 1) for (let i = -1; i <= 1; i++) cono(0xff5a2a, -0.02, 0.11, i * 0.05, 0.03, 0.09, 0, g);
      if (n === 2) { ambos((s) => cono(0xfff3e0, 0, 0.1, 0.06 * s, 0.022, 0.1, 0, g)); for (let i = -1; i <= 1; i++) cono(0xffffff, 0.09, -0.04, i * 0.03, 0.012, 0.035, 0, g); }
      return g;
    });
    gestos(bichos);
    patas(oro, [[0, 0.13], [0, -0.13]], 0.15, 0.035, marco);
  },  tresmuertes({ c, caja, bola, cono, patas, alas, ambos }) {
    // Buitre encorvado con sombrero vaquero y pañuelo
    const [pluma, piel, rojo] = [0x3a3040, 0xf0a08a, 0xb8323e];
    bola(pluma, -0.04, 0.42, 0, 0.23, 0.2, 0.21);
    for (let i = 0; i < 3; i++) cono(pluma, -0.3, 0.4 + (i - 1) * 0.05, (i - 1) * 0.08, 0.06, 0.24, 1.9);
    for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2; bola(0xf6efe2, 0.12 + Math.cos(an) * 0.05, 0.54 + Math.cos(an) * 0.04, Math.sin(an) * 0.12, 0.05); }
    bola(piel, 0.2, 0.58, 0, 0.07, 0.1, 0.07);
    bola(piel, 0.25, 0.7, 0, 0.115, 0.1, 0.1);
    cono(0xe8b84a, 0.39, 0.67, 0, 0.05, 0.16, -1.75);
    cono(0xe8b84a, 0.45, 0.62, 0, 0.03, 0.08, -2.9);
    ambos((s) => { bola(0xffffff, 0.31, 0.73, 0.055 * s, 0.035); bola(0x14101c, 0.337, 0.728, 0.06 * s, 0.016); caja(pluma, 0.31, 0.768, 0.055 * s, 0.07, 0.018, 0.06); });
    bola(0x6a4530, 0.22, 0.8, 0, 0.2, 0.02, 0.23);
    bola(0x6a4530, 0.21, 0.86, 0, 0.1, 0.09, 0.1);
    bola(rojo, 0.21, 0.82, 0, 0.106, 0.022, 0.106);
    cono(rojo, 0.24, 0.5, 0, 0.09, 0.13, Math.PI);
    alas(pluma, -0.05, 0.5, 0.16, 0.4, 0.22);
    patas(0xe8b84a, [[0, 0.08], [0, -0.08]], 0.22, 0.022);
  },  cuervo({ c, bola, caja, cono, patas, ambos, cola }) {
    // Pollito de cuervo a medio salir del huevo, con la corona de su padre
    const [pluma, oro, cascara] = [0x2c2d4a, 0xf0b63c, 0xf4efe4];
    bola(pluma, 0, 0.45, 0, 0.22, 0.22, 0.22);
    bola(cascara, 0, 0.32, 0, 0.255, 0.2, 0.255);
    for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2; cono(cascara, Math.cos(an) * 0.225, 0.42, Math.sin(an) * 0.225, 0.075, 0.13); }
    for (const [x, y, z] of [[0.2, 0.3, 0.13], [0.21, 0.24, -0.1], [0.1, 0.22, 0.2]]) bola(0xa9b8d8, x, y, z, 0.035);
    ambos((s) => { bola(0xffffff, 0.17, 0.53, 0.085 * s, 0.062); bola(0x14101c, 0.222, 0.53, 0.085 * s, 0.03); bola(0xff9ab0, 0.18, 0.455, 0.14 * s, 0.028); });
    cono(oro, 0.27, 0.47, 0, 0.05, 0.13, -1.6);
    const corona = cola(-0.02, 0.65);
    caja(oro, 0, 0.02, 0, 0.2, 0.06, 0.2, corona);
    for (const [x, z] of [[-0.08, -0.08], [-0.08, 0.08], [0.08, -0.08], [0.08, 0.08], [0, 0]]) { cono(oro, x, 0.1, z, 0.035, 0.12, 0, corona); bola(0xff3d4a, x, 0.17, z, 0.02, 0.02, 0.02, corona); }
    for (let i = -1; i <= 1; i++) cono(pluma, -0.2, 0.55, i * 0.06, 0.03, 0.14, 1.5);
    patas(oro, [[0.02, 0.1], [0.02, -0.1]], 0.16, 0.024);
  },  viboras({ c, bola, caja, cono, aro, cola }) {
    // Culebrilla en su maceta, con gafas de culo de vaso y una flor
    const [verde, crema, barro] = [0x6cc04a, 0xf6efb8, 0xc8683a];
    for (let i = 0; i < 4; i++) bola(barro, 0, 0.09 + i * 0.05, 0, 0.13 + i * 0.022, 0.05, 0.13 + i * 0.022);
    aro(barro, 0, 0.29, 0, 0.19, 0.035).rotation.x = Math.PI / 2;
    bola(0x5a3a2a, 0, 0.29, 0, 0.18, 0.03, 0.18);
    const cuerpo = cola(0, 0.3);
    for (let i = 0; i < 6; i++) { const k = i / 5; bola(i % 2 ? crema : verde, Math.sin(k * 5) * 0.075 - 0.03, 0.03 + k * 0.3, Math.cos(k * 5) * 0.05, 0.068, 0.06, 0.068, cuerpo); }
    bola(verde, 0.08, 0.42, 0, 0.16, 0.105, 0.13, cuerpo);
    bola(crema, 0.11, 0.375, 0, 0.13, 0.05, 0.1, cuerpo);
    for (const s of [-1, 1]) {
      bola(0xffffff, 0.16, 0.48, 0.07 * s, 0.062, 0.068, 0.062, cuerpo);
      bola(0x14101c, 0.215, 0.48, 0.07 * s, 0.022, 0.032, 0.024, cuerpo);
      aro(0x3a2f5a, 0.215, 0.48, 0.072 * s, 0.064, 0.013, cuerpo).rotation.y = Math.PI / 2;
      cono(0xffffff, 0.22, 0.36, 0.035 * s, 0.012, 0.05, Math.PI, cuerpo);
    }
    caja(0x3a2f5a, 0.22, 0.48, 0, 0.015, 0.015, 0.03, cuerpo);
    caja(0xff3a5a, 0.29, 0.375, 0, 0.12, 0.008, 0.02, cuerpo);
    for (let i = 0; i < 5; i++) { const an = i * 1.257; bola(0xff8ad0, 0.02, 0.56 + Math.cos(an) * 0.045, 0.06 + Math.sin(an) * 0.045, 0.02, 0.03, 0.03, cuerpo); }
    bola(0xffd23f, 0.035, 0.56, 0.06, 0.022, 0.022, 0.022, cuerpo);
  },  kraken({ c, bola, cono, aro, patas, ambos, cola }) {
    // Pez abisal muy feo en una bolsa de agua atada con un lazo
    const [piel, luz] = [0x4a4468, 0xffe98a];
    bola(piel, -0.02, 0.4, 0, 0.17, 0.145, 0.13);
    bola(0x2a0a20, 0.09, 0.365, 0, 0.09, 0.05, 0.11);
    for (let i = -2; i <= 2; i++) { cono(0xffffff, 0.165 - Math.abs(i) * 0.015, 0.4, i * 0.04, 0.014, 0.07, Math.PI); cono(0xffffff, 0.175 - Math.abs(i) * 0.015, 0.335, i * 0.04 + 0.015, 0.014, 0.08); }
    ambos((s) => { bola(0xffffff, 0.085, 0.47, 0.075 * s, s > 0 ? 0.055 : 0.04); bola(0x14101c, 0.13, 0.47, 0.08 * s, 0.018); cono(0x8a6ab0, -0.05, 0.4, 0.15 * s, 0.05, 0.1, 1.6); });
    const aleta = cola(-0.17, 0.4);
    cono(0x8a6ab0, -0.05, 0, 0, 0.09, 0.13, -1.57, aleta);
    const cana = cola(0.02, 0.53);
    for (let i = 0; i < 4; i++) bola(piel, i * 0.04, Math.sin(i * 0.8) * 0.06, 0, 0.012, 0.012, 0.012, cana);
    bola(luz, 0.16, 0.03, 0, 0.035, 0.035, 0.035, cana);
    const bolsa = new THREE.Mesh(new THREE.SphereGeometry(0.285, 24, 18).scale(1, 0.98, 0.95), new THREE.MeshBasicMaterial({ color: 0x5ac8ff, transparent: true, opacity: 0.3, depthWrite: false }));
    bolsa.position.y = 0.42;
    c.add(bolsa);
    cono(0xbfeaff, 0, 0.78, 0, 0.1, 0.13, Math.PI);
    aro(0xff5a7a, 0, 0.71, 0, 0.045, 0.018).rotation.x = Math.PI / 2;
    ambos((s) => bola(0xff5a7a, 0.03, 0.71, 0.07 * s, 0.03, 0.03, 0.05));
    patas(0xff9a4a, [[0, 0.1], [0, -0.1]], 0.17, 0.028);
  },  caido({ c, bola, cono, aro, patas, ambos, alas }) {
    // Angelito gordo con cuernos, ceño fruncido y pañal
    const [piel, rosa] = [0xffd9c4, 0xff9aa8];
    bola(piel, 0, 0.28, 0, 0.2, 0.19, 0.19);
    bola(0xffffff, -0.01, 0.17, 0, 0.19, 0.1, 0.18);
    bola(piel, 0.05, 0.56, 0, 0.17, 0.16, 0.165);
    ambos((s) => {
      cono(0xe0332a, 0.06, 0.73, 0.09 * s, 0.035, 0.13);
      bola(0x14101c, 0.19, 0.57, 0.065 * s, 0.024, 0.032, 0.024);
      cono(0x5a2a1a, 0.195, 0.635, 0.06 * s, 0.014, 0.09, 1.57).rotation.x = 1.2 * s;
      bola(rosa, 0.17, 0.51, 0.11 * s, 0.028);
      bola(piel, 0.08, 0.32, 0.2 * s, 0.05, 0.05, 0.05);
    });
    bola(0x7a2036, 0.205, 0.485, 0, 0.018, 0.012, 0.045);
    ambos((s) => cono(0xffffff, 0.21, 0.468, 0.025 * s, 0.01, 0.03, Math.PI));
    bola(0xffd27a, 0.0, 0.71, 0, 0.08, 0.045, 0.07);
    aro(0xffd23f, 0.02, 0.86, 0, 0.1, 0.018).rotation.set(Math.PI / 2, 0.3, 0);
    alas(0x2a2236, -0.15, 0.4, 0.06, 0.36, 0.26);
    patas(piel, [[0, 0.08], [0, -0.08]], 0.12, 0.045);
  },  sinsol({ c, bola, cono, tubo, ambos, alas }) {
    // Murciélago redondo con su batido
    const [piel, rosa] = [0x4a3a5c, 0xff9ab0];
    bola(piel, 0, 0.35, 0, 0.25, 0.24, 0.24);
    bola(0x8a76a4, 0.1, 0.29, 0, 0.17, 0.16, 0.17);
    ambos((s) => {
      cono(piel, -0.02, 0.62, 0.13 * s, 0.08, 0.2).rotation.x = 0.25 * s;
      cono(rosa, 0.02, 0.61, 0.13 * s, 0.045, 0.13).rotation.x = 0.25 * s;
      bola(0xffffff, 0.2, 0.43, 0.08 * s, 0.05, 0.06, 0.055);
      bola(0x14101c, 0.245, 0.43, 0.075 * s, 0.022);
      cono(0xffffff, 0.245, 0.3, 0.035 * s, 0.012, 0.045, Math.PI);
      bola(0xffc23a, 0.02, 0.11, 0.08 * s, 0.05, 0.025, 0.035);
    });
    bola(rosa, 0.255, 0.365, 0, 0.022);
    // El batido
    tubo(0xfff4f8, 0.3, 0.2, 0.13, 0.06, 0.042, 0.13);
    bola(0xff8ab4, 0.3, 0.275, 0.13, 0.062, 0.045, 0.062);
    bola(0xe0332a, 0.3, 0.33, 0.13, 0.022);
    tubo(0xe0332a, 0.28, 0.33, 0.1, 0.009, 0.009, 0.17);
    alas(0x2c2138, -0.08, 0.42, 0.18, 0.4, 0.3);
    void c;
  },  tajo({ bola, cono, caja, patas, ambos, tubo, aro }) {
    // Un cuchillo de mesa muy digno, con cinta en la frente
    const [hoja, mango] = [0xdfe6f2, 0x8a3a2a];
    caja(hoja, 0, 0.6, 0, 0.2, 0.42, 0.06);
    cono(hoja, 0.02, 0.9, 0, 0.1, 0.2);
    caja(0xffffff, 0.095, 0.62, 0, 0.02, 0.4, 0.065);
    caja(0x5c6478, 0, 0.38, 0, 0.26, 0.05, 0.12);
    tubo(mango, 0, 0.26, 0, 0.075, 0.065, 0.2);
    for (const y of [0.21, 0.29]) aro(0xf2e6d0, 0, y, 0, 0.074, 0.012).rotation.x = Math.PI / 2;
    ambos((s) => { bola(0xffffff, 0.09, 0.62, 0.045 * s, 0.05, 0.065, 0.035); bola(0x14101c, 0.13, 0.62, 0.045 * s, 0.022, 0.03, 0.02); });
    bola(0x7a2036, 0.11, 0.51, 0, 0.012, 0.012, 0.035);
    caja(0xff2f45, 0, 0.72, 0, 0.215, 0.045, 0.08);
    ambos((s) => { const m = caja(0xff2f45, -0.17, 0.7 + s * 0.02, 0.02 * s, 0.17, 0.035, 0.02); m.rotation.z = 0.35 * s; });
    patas(0x2a2036, [[0, 0.06], [0, -0.06]], 0.17, 0.028);
  },  bufon({ bola, caja, patas, ambos, tubo, aro }) {
    // Una caja sorpresa con patitas y el guante asomando
    const [lado, oro, rojo] = [0x6b2db3, 0xe9b63a, 0xe0264b];
    caja(lado, 0, 0.36, 0, 0.4, 0.36, 0.4);
    caja(oro, 0, 0.19, 0, 0.44, 0.04, 0.44);
    caja(oro, 0, 0.54, 0, 0.44, 0.04, 0.44);
    const tapa = caja(0x231a30, -0.25, 0.7, 0, 0.05, 0.4, 0.42);
    tapa.rotation.z = 0.3;
    ambos((s) => { bola(0xc8ff3c, 0.2, 0.42, 0.09 * s, 0.03, 0.055, 0.045); bola(0x14101c, 0.225, 0.42, 0.09 * s, 0.015, 0.035, 0.02); });
    for (let i = -2; i <= 2; i++) { const d = caja(0xfff2d2, 0.205, 0.27 + Math.abs(i) * 0.018, i * 0.045, 0.02, 0.05, 0.035); d.rotation.x = i * 0.1; }
    for (let i = 0; i < 4; i++) aro(0xb8bccb, 0.02 + i * 0.01, 0.58 + i * 0.055, 0, 0.07, 0.014).rotation.x = Math.PI / 2;
    bola(rojo, 0.08, 0.87, 0, 0.13, 0.12, 0.12);
    bola(rojo, 0.1, 0.95, 0.08, 0.06, 0.05, 0.05);
    tubo(0xffffff, 0.05, 0.78, 0, 0.075, 0.08, 0.05);
    patas(0x231a30, [[0.02, 0.11], [0.02, -0.11]], 0.17, 0.035);
  },  ciro({ cono, bola, patas, ambos, aro, tubo, caja }) {
    // Corona con patas y dientes
    const oro = 0xffc93f;
    tubo(oro, 0, 0.36, 0, 0.27, 0.23, 0.2);
    for (const y of [0.27, 0.45]) aro(0xffe28a, 0, y, 0, y > 0.3 ? 0.27 : 0.24, 0.028).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const an = (i * Math.PI) / 4; const alto = i % 2 ? 0.16 : 0.26; cono(oro, Math.cos(an) * 0.24, 0.47 + alto / 2, Math.sin(an) * 0.24, 0.065, alto); bola([0xff4a5e, 0x3f9bff, 0x4be06a, 0x39e6ff][i % 4], Math.cos(an) * 0.24, 0.5 + alto, Math.sin(an) * 0.24, 0.04); }
    bola(0x2a3aa0, 0, 0.46, 0, 0.23, 0.13, 0.23);
    ambos((s) => { bola(0xffffff, 0.235, 0.41, 0.095 * s, 0.05, 0.075, 0.06); bola(0x14101c, 0.275, 0.41, 0.09 * s, 0.025, 0.045, 0.035); bola(0xffffff, 0.295, 0.435, 0.08 * s, 0.012); });
    caja(0x3a0a18, 0.225, 0.3, 0, 0.05, 0.07, 0.2);
    for (let i = -2; i <= 2; i++) cono(0xffffff, 0.255, 0.315, i * 0.042, 0.02, 0.05, Math.PI);
    patas(0x2a3aa0, [[0.02, 0.12], [0.02, -0.12]], 0.18, 0.04, 0xffffff);
  },
  'ciro-chispa'({ bola, cono, alas, patas, ambos, tubo }) {
    // Dragoncito de oro con barriga de luz
    const [oro, claro, luz] = [0xffc12e, 0xfff0b8, 0x39e6ff];
    bola(oro, 0, 0.2, 0, 0.21, 0.19, 0.17);
    bola(claro, 0.08, 0.16, 0, 0.15, 0.14, 0.13);
    bola(oro, 0.22, 0.45, 0, 0.17, 0.155, 0.155);
    bola(oro, 0.37, 0.4, 0, 0.1, 0.07, 0.1);
    ambos((s) => { bola(0xffffff, 0.31, 0.51, 0.085 * s, 0.045, 0.06, 0.045); bola(luz, 0.34, 0.51, 0.09 * s, 0.025, 0.042, 0.032); bola(0x14101c, 0.357, 0.51, 0.093 * s, 0.013, 0.028, 0.018); cono(0xffffff, 0.13, 0.65, 0.085 * s, 0.035, 0.2, -0.6); bola(0x7a4a08, 0.46, 0.43, 0.035 * s, 0.013); });
    for (let i = 0; i < 4; i++) cono(luz, 0.08 - i * 0.12, 0.56 - i * 0.12, 0, 0.045, 0.13, -0.5);
    for (let i = 0; i < 4; i++) bola(oro, -0.22 - i * 0.09, 0.14 + i * i * 0.022, 0, 0.09 - i * 0.017);
    cono(luz, -0.6, 0.42, 0, 0.07, 0.17, -0.7);
    tubo(0xffffff, 0.17, 0.3, 0, 0.115, 0.13, 0.05);
    alas(0xffe28a, -0.02, 0.32, 0.12, 0.5, 0.3);
    patas(oro, [[0.07, 0.09], [0.07, -0.09]], 0.08, 0.045, 0xffffff);
  },
  'ciro-nova'({ bola, cono, ambos, aro, caja }) {
    // Estrella con cara, anillo y lunas
    const [cuerpo, punta] = [0x8ff0ff, 0xffffff];
    for (let i = 0; i < 5; i++) { const an = Math.PI / 2 + (i * Math.PI * 2) / 5; const c = cono(i % 2 ? cuerpo : punta, 0, 0.3 + Math.sin(an) * 0.24, Math.cos(an) * 0.24, 0.12, 0.3); c.rotation.x = Math.PI / 2 - an; }
    bola(cuerpo, 0, 0.3, 0, 0.17, 0.2, 0.2);
    ambos((s) => { bola(0x1a2350, 0.155, 0.33, 0.075 * s, 0.025, 0.05, 0.033); bola(0xffffff, 0.177, 0.35, 0.068 * s, 0.012); bola(0xff8ac4, 0.15, 0.26, 0.12 * s, 0.02, 0.02, 0.03); });
    caja(0x1a2350, 0.165, 0.25, 0, 0.02, 0.02, 0.06);
    aro(0xffc93f, 0, 0.3, 0, 0.42, 0.022).rotation.x = 1.25;
    bola(0xffc93f, 0.42, 0.3, 0, 0.055);
    bola(0xff6ad5, -0.3, 0.42, 0.24, 0.045);
  },
};
