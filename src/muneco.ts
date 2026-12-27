/** Muñeco cartoon hecho con formas simples, animado por código a partir del estado del luchador. */
import * as THREE from 'three';
import { hacerDespertador, type Reloj } from './luego';
import { vestir, type Animar } from './trajes';
import { vestirDe } from './taller';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAE_TOMATE, ALCANCE_ONDA, AVISO_RAYO, DURA_CHARCO, DURA_PUERTA, ELIGE_DUELO, RITMO_PORTAZOS, ESPERA_PAQUETE, RADIO_CHARCO, SEGUNDO_CORTE, ATAQUES, DURA_ESCALON, type Luchador } from './combate';
import type { Angulos, Trapo } from './fisicas';
import type { Personaje } from './personajes';

/** Grano fino en relieve: quita el aspecto de plástico liso a telas, piel y piedra. */
const grano = (() => {
  const n = 128;
  const datos = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) datos.fill(150 + Math.random() * 105, i * 4, i * 4 + 4);
  const t = new THREE.DataTexture(datos, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();
/** Colores de latón, oro y acero: reflejan el entorno. */
const METALES = new Set([0xf2c14e, 0xd9a227, 0xf2b632, 0xc98a3a, 0xe0b04a, 0xc9803f, 0xd9a83a, 0xd5dae2, 0xb8bec8, 0xc9ced6, 0x7d8696, 0x5f6b7d, 0x9aa3ad, 0xc77b4a, 0x59606c]);

export const dibujo = (color: number) => {
  const metal = METALES.has(color);
  return new THREE.MeshStandardMaterial({
    color, roughness: metal ? 0.34 : 0.8, metalness: metal ? 0.65 : 0, bumpMap: grano, bumpScale: metal ? 0.15 : 0.7,
  });
};

/** Los renglones de las notas de Luego. */
const renglon = new THREE.MeshBasicMaterial({ color: 0x8a7430 });

/** Contorno de tinta: la misma malla, hinchada y vista por dentro. */
/** El cuerpo de cada luchador, para poder copiarlo en piedra. */
export const raices = new WeakMap<Luchador, THREE.Object3D>();
export const tinta = new THREE.MeshBasicMaterial({ color: 0x14101c, side: THREE.BackSide });
tinta.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace(
    '#include <begin_vertex>',
    'vec3 transformed = position + normalize(normal) * 0.009;',
  );
};

/** Perfil de campana de 1,1 de alto con la boca en y = 0. */
const formaCampana = () => new THREE.LatheGeometry(
  [[0.5, 0], [0.62, 0], [0.6, 0.07], [0.47, 0.25], [0.39, 0.6], [0.33, 0.92], [0.2, 1.07], [0, 1.1]]
    .map(([x, y]) => new THREE.Vector2(x, y)), 32);

/** Timón de barco de radio 0,45 mirando a la cámara. */
function ponerTimon(padre: THREE.Object3D, pon: Pon, color: number, detalle: number) {
  pon(padre, new THREE.TorusGeometry(0.33, 0.045, 10, 32), color);
  for (let i = 0; i < 4; i++) {
    pon(padre, new THREE.CapsuleGeometry(0.026, 0.88, 4, 8), color).rotation.z = (i * Math.PI) / 4;
  }
  pon(padre, new THREE.CylinderGeometry(0.09, 0.09, 0.1, 18).rotateX(Math.PI / 2), detalle);
}

/** Los ojos no dependen de la luz: en el apagón es lo único que se ve. */
const blancoOjo = new THREE.MeshBasicMaterial({ color: 0xffffff });

/** Olla de radio 0,34; la tapa va aparte para que pueda temblar. */
function ponerOlla(padre: THREE.Object3D, pon: Pon, color: number, detalle: number) {
  pon(padre, new THREE.CylinderGeometry(0.34, 0.3, 0.5, 26), color, 0, 0.25);
  pon(padre, new THREE.TorusGeometry(0.34, 0.03, 8, 30).rotateX(Math.PI / 2), detalle, 0, 0.49);
  for (const s of [-1, 1]) pon(padre, new THREE.TorusGeometry(0.08, 0.025, 8, 16), detalle, 0.38 * s, 0.34);
  const tapa = new THREE.Group();
  tapa.position.y = 0.52;
  padre.add(tapa);
  pon(tapa, new THREE.SphereGeometry(0.34, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), color).scale.y = 0.35;
  pon(tapa, new THREE.SphereGeometry(0.06, 12, 10), detalle, 0, 0.16);
  return tapa;
}

/** Caja fuerte de 1,05 de alto con la puerta mirando hacia +Z. */
function ponerCajaFuerte(padre: THREE.Object3D, pon: Pon, caja: Caja, color: number, detalle: number) {
  pon(padre, caja(0.9, 1.05, 0.75, 0.07), color, 0, 0.53);
  pon(padre, caja(0.7, 0.82, 0.06, 0.03), color, 0, 0.53, 0.37);
  pon(padre, new THREE.CylinderGeometry(0.17, 0.17, 0.07, 24).rotateX(Math.PI / 2), detalle, 0.06, 0.6, 0.43);
  for (let i = 0; i < 3; i++) {
    pon(padre, new THREE.CapsuleGeometry(0.018, 0.4, 4, 8), detalle, 0.06, 0.6, 0.48, false).rotation.z = (i * Math.PI) / 3;
  }
  pon(padre, caja(0.06, 0.25, 0.08, 0.02), detalle, -0.25, 0.45, 0.41);
}

/** Mecedora abierta: asiento a 0,62 de alto, mirando hacia +Z. */
function ponerMecedora(padre: THREE.Object3D, pon: Pon, caja: Caja, color: number, detalle: number) {
  pon(padre, caja(0.75, 0.07, 0.62, 0.03), detalle, 0, 0.6, 0);
  for (const s of [-1, 1]) {
    const patin = new THREE.TorusGeometry(1.1, 0.035, 8, 24, 0.9).rotateZ(-Math.PI / 2 - 0.45).rotateY(Math.PI / 2);
    pon(padre, patin, color, 0.34 * s, 1.14, 0);
    for (const z of [-0.24, 0.24]) pon(padre, caja(0.06, 0.52, 0.06, 0.02), color, 0.34 * s, 0.34, z);
    pon(padre, caja(0.07, 0.05, 0.6, 0.02), color, 0.38 * s, 0.92, 0);
    pon(padre, caja(0.05, 0.3, 0.05, 0.02), color, 0.38 * s, 0.77, 0.24);
    pon(padre, caja(0.06, 1, 0.06, 0.02), color, 0.33 * s, 1.1, -0.3);
  }
  for (const y of [0.85, 1.07, 1.29, 1.51]) pon(padre, caja(0.66, 0.11, 0.045, 0.02), color, 0, y, -0.3);
}

/** Galleta con pepitas vista de frente, radio 0,4. */
function ponerGalleta(padre: THREE.Object3D, pon: Pon) {
  pon(padre, new THREE.CylinderGeometry(0.4, 0.4, 0.13, 22).rotateX(Math.PI / 2), 0xd9a05b);
  for (const [x, y] of [[0.15, 0.18], [-0.18, 0.12], [0.02, -0.05], [-0.12, -0.22], [0.22, -0.12]]) {
    pon(padre, new THREE.SphereGeometry(0.055, 10, 8), 0x4a2a1c, x, y, 0.06, false);
  }
}

/** Hoja con renglones; mide 0,5 × 0,7. */
function ponerFactura(padre: THREE.Object3D, pon: Pon, caja: Caja) {
  pon(padre, caja(0.5, 0.7, 0.02, 0.008), 0xfffbef);
  pon(padre, caja(0.32, 0.06, 0.03, 0.01), 0x1f7a4d, 0, 0.26, 0, false);
  for (let i = 0; i < 5; i++) {
    pon(padre, caja(0.24, 0.022, 0.03, 0.006), 0x4a4a55, -0.07, 0.14 - i * 0.085, 0, false);
    pon(padre, caja(0.07, 0.022, 0.03, 0.006), 0xc0392b, 0.16, 0.14 - i * 0.085, 0, false);
  }
}

type Articulacion = 'cadera' | 'torso' | 'cabeza' | 'hombroD' | 'hombroI' | 'codoD' | 'codoI'
  | 'piernaD' | 'piernaI' | 'rodillaD' | 'rodillaI';
type Pose = Record<Articulacion, number> & { giro: number; abre: number; hunde: number };

const REPOSO: Pose = {
  cadera: 0, torso: 0.1, cabeza: -0.05, hombroD: -0.7, hombroI: -0.95, codoD: -1.5, codoI: -1.35,
  piernaD: 0.28, piernaI: -0.35, rodillaD: 0.3, rodillaI: 0.35, giro: 0.25, abre: 0.18, hunde: 0.05,
};

type Pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x?: number, y?: number, z?: number, borde?: boolean) => THREE.Mesh;
type Caja = (x: number, y: number, z: number, r: number) => THREE.BufferGeometry;
/** Aro de fuego de radio 0,5: el metal, y llamas que apuntan hacia fuera. */
function ponerFuego(padre: THREE.Object3D, color: number, claro: number) {
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: claro }));
  padre.add(aro);
  const [fuera, dentro] = [color, claro].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 12; i++) {
    const an = (i / 12) * Math.PI * 2;
    const g = new THREE.Group();
    g.position.set(Math.cos(an) * 0.54, Math.sin(an) * 0.54, 0);
    g.rotation.z = an - Math.PI / 2 - 0.35;
    const llama = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 8).translate(0, 0.12, 0), fuera);
    const nucleo = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.17, 8).translate(0, 0.07, 0.05), dentro);
    g.add(llama, nucleo);
    padre.add(g);
  }
}

/** Tira plana que se dobla: cinta de casete, que se riza desde el ángulo `rizo`, o estela vertical si es null. */
class Tira {
  readonly malla: THREE.Mesh;
  readonly puntos: THREE.Vector3[];
  constructor(material: THREE.Material, n: number, private ancho: number, private rizo: number | null) {
    this.puntos = Array.from({ length: n }, () => new THREE.Vector3());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const caras: number[] = [];
    for (let i = 0; i < n - 1; i++) caras.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(caras);
    this.malla = new THREE.Mesh(g, material);
    this.malla.frustumCulled = false;
  }
  /** Lleva los puntos a la malla; `punta` es cuánto se afila al final. */
  doblar(punta: number) {
    const pos = this.malla.geometry.attributes.position as THREE.BufferAttribute;
    this.puntos.forEach((p, i) => {
      const w = (this.ancho / 2) * (1 - punta * (i / (this.puntos.length - 1)));
      const an = (this.rizo ?? 0) + i * 0.32;
      const [dx, dy, dz] = this.rizo === null ? [0, w, 0] : [Math.cos(an) * w, 0, Math.sin(an) * w];
      pos.setXYZ(i * 2, p.x - dx, p.y - dy, p.z - dz);
      pos.setXYZ(i * 2 + 1, p.x + dx, p.y + dy, p.z + dz);
    });
    pos.needsUpdate = true;
    this.malla.geometry.computeVertexNormals();
  }
}

/** Llave colgando del origen hacia abajo. */
function ponerLlave(padre: THREE.Object3D, pon: Pon, caja: Caja, largo: number) {
  const g = new THREE.Group();
  padre.add(g);
  pon(g, new THREE.TorusGeometry(0.03, 0.01, 6, 14), 0xd5dae2, 0, -0.03, 0, false);
  pon(g, caja(0.018, largo, 0.018, 0.004), 0xd5dae2, 0, -0.06 - largo / 2, 0, false);
  for (const y of [0, 0.03]) pon(g, caja(0.04, 0.014, 0.014, 0.003), 0xd5dae2, 0.022, -0.05 - largo + y, 0, false);
  return g;
}

/** Puerta de hotel de 1,05 × 2,1 apoyada en el origen y mirando a +z. `hoja` gira para abrirse. */
interface PuertaDibujada { g: THREE.Group; hoja: THREE.Group; fuga: THREE.Group }
function ponerPuerta(padre: THREE.Object3D, pon: Pon, caja: Caja, madera: number, luz: number, numero: THREE.Texture): PuertaDibujada {
  const g = new THREE.Group();
  padre.add(g);
  for (const s of [-1, 1]) pon(g, caja(0.1, 2.12, 0.14, 0.02), 0xf2c14e, 0.55 * s, 1.06);
  pon(g, caja(1.2, 0.12, 0.16, 0.02), 0xf2c14e, 0, 2.14);
  const brillo = new THREE.MeshBasicMaterial({ color: luz });
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.08), brillo);
  fondo.position.set(0, 1.04, -0.05);
  g.add(fondo);
  const hoja = new THREE.Group();
  hoja.position.set(-0.48, 0, 0.02);
  g.add(hoja);
  pon(hoja, caja(0.95, 2.03, 0.07, 0.02), madera, 0.48, 1.03);
  for (const [y, h] of [[0.52, 0.7], [1.4, 0.62]]) for (const x of [0.27, 0.69]) pon(hoja, caja(0.32, h, 0.03, 0.012), madera, x, y, 0.035, false);
  pon(hoja, new THREE.SphereGeometry(0.05, 14, 10), 0xf2c14e, 0.86, 1, 0.08);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ map: numero, transparent: true }));
  placa.position.set(0.48, 1.84, 0.045);
  hoja.add(placa);
  // La luz que se escapa: rendija alrededor y charco en el suelo
  const fuga = new THREE.Group();
  g.add(fuga);
  for (const [w, h, x, y] of [[0.05, 2.05, -0.49, 1.03], [0.05, 2.05, 0.49, 1.03], [1, 0.05, 0, 2.06], [1, 0.07, 0, 0.03]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), brillo);
    m.position.set(x, y, 0.085);
    fuga.add(m);
  }
  const charco = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: luz, transparent: true, opacity: 0.45, depthWrite: false }));
  charco.position.set(0, 0.02, 0.5);
  fuga.add(charco);
  return { g, hoja, fuga };
}

/** Producto de la máquina, de unos 0,4 de alto y centrado: refresco, chocolatina o granizado. */
function ponerProducto(padre: THREE.Object3D, pon: Pon, caja: Caja, tipo: number): THREE.Group {
  const g = new THREE.Group();
  padre.add(g);
  if (tipo === 0) {
    pon(g, new THREE.CylinderGeometry(0.11, 0.11, 0.32, 20), 0xe0393f);
    pon(g, new THREE.CylinderGeometry(0.113, 0.113, 0.08, 20), 0xffffff, 0, 0.01, 0, false);
    for (const s of [-1, 1]) pon(g, new THREE.CylinderGeometry(0.09, 0.105, 0.03, 20), 0xd5dae2, 0, 0.17 * s);
  } else if (tipo === 1) {
    pon(g, caja(0.2, 0.36, 0.07, 0.015), 0x6a3a1f);
    pon(g, caja(0.215, 0.22, 0.085, 0.015), 0xf08a2a, 0, -0.08);
    pon(g, caja(0.22, 0.04, 0.09, 0.01), 0xfff3d0, 0, -0.04, 0, false);
  } else {
    pon(g, new THREE.CylinderGeometry(0.12, 0.085, 0.24, 18), 0xffffff, 0, -0.05);
    pon(g, new THREE.SphereGeometry(0.12, 18, 12), 0x5cc8f5, 0, 0.09);
    pon(g, new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), 0xe0393f, 0.05, 0.22).rotation.z = -0.3;
  }
  return g;
}

/** Bolsa de patatas arrugada, sin marca. */
function ponerBolsa(padre: THREE.Object3D, pon: Pon, caja: Caja): THREE.Group {
  const g = new THREE.Group();
  padre.add(g);
  pon(g, new THREE.SphereGeometry(0.17, 18, 14), 0xffd23f).scale.set(0.85, 1.05, 0.5);
  for (const s of [-1, 1]) pon(g, caja(0.26, 0.05, 0.03, 0.008), 0xe0a81f, 0, 0.18 * s);
  pon(g, new THREE.SphereGeometry(0.07, 14, 10), 0xd6363f, 0, 0, 0.07, false).scale.z = 0.35;
  return g;
}

/** Hoja de tijera de 0,62 de largo, con el eje en el origen y la punta hacia +y. */
const formaHoja = () => {
  const s = new THREE.Shape([[-0.055, -0.04], [0.06, -0.04], [0.075, 0.25], [0.03, 0.55], [-0.02, 0.62], [-0.045, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
};
/** Dos hojas cruzadas con su tornillo; se abren girando cada una hacia su lado. */
function ponerTijeras(padre: THREE.Object3D, pon: Pon, color: number, tornillo: number): THREE.Mesh[] {
  const hojas = [-1, 1].map((s) => pon(padre, formaHoja(), color, 0, 0, s * 0.02));
  pon(padre, new THREE.CylinderGeometry(0.035, 0.035, 0.12, 14).rotateX(Math.PI / 2), tornillo, 0, 0.02, 0.02, false);
  return hojas;
}

/** Tarro de miel de 0,75 de alto con la base en y = 0. Devuelve la miel, para poder bajar el nivel. */
function ponerTarro(padre: THREE.Object3D, pon: Pon, miel: number, tapa: number) {
  const dentro = pon(padre, new THREE.CylinderGeometry(0.235, 0.22, 0.56, 24).translate(0, 0.28, 0), miel, 0, 0.03, 0, false);
  const vidrio = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.25, 0.64, 24),
    new THREE.MeshPhongMaterial({ color: 0xe8f6ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  vidrio.position.y = 0.32;
  padre.add(vidrio);
  pon(padre, new THREE.CylinderGeometry(0.265, 0.265, 0.05, 24), tapa, 0, 0.0);
  pon(padre, new THREE.CylinderGeometry(0.285, 0.285, 0.12, 24), tapa, 0, 0.69);
  return dentro;
}

const negroAbeja = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.7 });
const amarilloAbeja = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.6 });
const alaAbeja = new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
/** Abeja gordita mirando a +x; las alas son los dos primeros hijos. */
function crearAbeja() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.CircleGeometry(0.085, 14).translate(0, 0.085, 0), alaAbeja);
    ala.position.set(-0.02, 0.06, 0.02 * s);
    ala.rotation.x = 0.6 * s;
    g.add(ala);
  }
  const bola = (radio: number, x: number, m: THREE.Material, ancho = 1) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(radio, 14, 10), m);
    b.position.x = x;
    b.scale.x = ancho;
    g.add(b);
    return b;
  };
  bola(0.09, 0, amarilloAbeja, 1.25);
  bola(0.092, 0.035, negroAbeja, 0.24);
  bola(0.083, -0.055, negroAbeja, 0.24);
  bola(0.062, 0.115, negroAbeja);
  const aguijon = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6).rotateZ(Math.PI / 2), negroAbeja);
  aguijon.position.x = -0.135;
  g.add(aguijon);
  for (const s of [-1, 1]) {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), blancoOjo);
    ojo.position.set(0.155, 0.02, 0.035 * s);
    g.add(ojo);
  }
  return g;
}

/** Caparazón-buzón de radio 0,5: la espiral mira a la cámara (y también al otro lado). */
function ponerBuzon(padre: THREE.Object3D, pon: Pon, caja: Caja, color: number, detalle: number) {
  pon(padre, new THREE.SphereGeometry(0.5, 30, 22), color).scale.z = 0.62;
  for (const s of [-1, 1]) {
    const puntos = Array.from({ length: 44 }, (_, i) => {
      const f = i / 43;
      const an = f * Math.PI * 4.6;
      const radio = 0.03 + f * 0.4;
      return new THREE.Vector3(Math.cos(an) * radio * s, Math.sin(an) * radio, s * 0.31 * Math.sqrt(1 - (radio / 0.5) ** 2));
    });
    pon(padre, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 90, 0.032, 8), detalle, 0, 0, 0, false);
  }
}

/** Sobre cerrado con lacre; mide 0,42 × 0,28. */
function ponerSobre(padre: THREE.Object3D, pon: Pon, caja: Caja) {
  pon(padre, caja(0.42, 0.28, 0.025, 0.01), 0xfffbef);
  for (const s of [-1, 1]) pon(padre, caja(0.24, 0.015, 0.035, 0.005), 0xb9ad94, 0.1 * s, 0.06, 0, false).rotation.z = 0.55 * s;
  pon(padre, new THREE.SphereGeometry(0.035, 12, 10), 0xc23b3b, 0, 0.0, 0.012, false);
}

const tubo2 = (r: number, largo: number) => new THREE.CapsuleGeometry(r, largo, 4, 8);

/** Marca de sello: dos aros y un tic, en tinta roja. */
const tintaSello = new THREE.MeshBasicMaterial({ color: 0xd6263a });
function crearMarca(tam: number) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.013, 6, 24), tintaSello), new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 6, 24), tintaSello));
  for (const [x, y, largo, giro] of [[-0.025, -0.01, 0.05, 0.8], [0.018, 0.008, 0.09, -0.7]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.016, largo, 0.012), tintaSello);
    m.position.set(x, y, 0);
    m.rotation.z = giro;
    g.add(m);
  }
  g.scale.setScalar(tam);
  g.rotation.z = 0.25;
  g.visible = false;
  return g;
}

/** Pinza de tender de madera, vertical y de 1 de alto. */
function ponerPinza(padre: THREE.Object3D, pon: Pon, caja: Caja, color: number) {
  for (const s of [-1, 1]) pon(padre, caja(0.17, 1, 0.22, 0.05), color, 0.11 * s, 0).rotation.z = 0.07 * s;
  pon(padre, new THREE.TorusGeometry(0.13, 0.04, 8, 18), 0xb8bec8, 0, 0.08, 0.1);
}

type Bola = (r: number) => THREE.BufferGeometry;

export class Muneco {
  readonly raiz = new THREE.Group();
  private partes = {} as Record<Articulacion, THREE.Group>;
  private pose: Pose = { ...REPOSO };
  private capa?: THREE.Mesh;
  private fase = 0;
  private tiempo = Math.random() * 5;
  private angulo: number | null = null;
  private caida = 0;
  /** Rodillas que ceden al aterrizar; se recupera enseguida. */
  private amortigua = 0;
  private vyAntes = 0;
  private materiales: THREE.MeshStandardMaterial[] = [];
  private brillo = 0;
  private pino = 0;
  /** La cuerda vive fuera del cuerpo: va en coordenadas del escenario. */
  readonly cuerda = new THREE.Group();
  readonly burbuja = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshPhongMaterial({
      color: 0x9ff3ee, emissive: 0x2a8f94, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.42, depthWrite: false,
    }),
  );
  readonly escalones = new THREE.Group();
  readonly mancha = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x120a22, transparent: true, opacity: 0.85 }),
  );
  readonly anillo = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.06, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, depthWrite: false }),
  );
  /** Campana a tamaño grande: para el picado y para sentarse al ganar. */
  readonly campana = new THREE.Group();
  private campanaEspalda?: THREE.Group;
  /** Timón suelto: el que vuela y el que clava al ganar. */
  readonly timon = new THREE.Group();
  private timonEspalda?: THREE.Group;
  private bordes: THREE.Mesh[] = [];
  private nube: THREE.Object3D[] = [];
  private chispas: THREE.Object3D[] = [];
  private matNube?: THREE.MeshStandardMaterial;
  private tapas: THREE.Group[] = [];
  private ollaEspalda?: THREE.Group;
  readonly ollaSuelo = new THREE.Group();
  readonly rayos = new THREE.Group();
  readonly fideo = new THREE.Group();
  private lazos = new THREE.Group();
  private cucharon?: THREE.Group;
  private cuencos: THREE.Group[] = [];
  private colaRayas: THREE.Object3D[] = [];
  private moneda?: THREE.Object3D;
  private paraguas?: THREE.Group;
  readonly sello = new THREE.Group();
  /** Factura gigante sobre la cabeza y la que entrega al ganar. */
  readonly factura = new THREE.Group();
  private facturaMano?: THREE.Group;
  private manecillas: THREE.Object3D[] = [];
  private vapor: THREE.Mesh[] = [];
  private llave?: THREE.Group;
  private ventiladores: THREE.Group[] = [];
  private muelle?: THREE.Group;
  private labor?: THREE.Group;
  /** Jersey puesto a la fuerza; lo puede llevar cualquiera. */
  private jerseyPuesto = new THREE.Group();
  readonly jersey = new THREE.Group();
  readonly galletas = new THREE.Group();
  private fuegoEspalda?: THREE.Group;
  private entradas: THREE.Object3D[] = [];
  private confeti: THREE.Object3D[] = [];
  /** Aro que rueda, barra del trapecio, y foco y tomates de la ulti. */
  readonly aro = new THREE.Group();
  readonly barra = new THREE.Group();
  readonly foco = new THREE.Group();
  readonly tomates = new THREE.Group();
  /** Cartero: caparazón suelto para girar y rodar, paquete, baba, sobre y sello de mano. */
  readonly caparazon = new THREE.Group();
  readonly paquete = new THREE.Group();
  readonly baba = new THREE.Group();
  private cajaPaquete = new THREE.Group();
  private tapaPaquete = new THREE.Group();
  private guante = new THREE.Group();
  private antenas: THREE.Group[] = [];
  private buzonEspalda?: THREE.Group;
  private banderita?: THREE.Group;
  private sobre?: THREE.Group;
  private tampon?: THREE.Group;
  /** Máquina: pantalla con cara, mueble que gira hacia la cámara, productos y lo que suelta. */
  private pantalla?: { lienzo: HTMLCanvasElement; textura: THREE.CanvasTexture; cara: string };
  private ganaDesde = 0;
  /** Luego: el despertador que lleva de mochila, sus notas del pelo y los cordones sueltos. */
  private relojEspalda?: Reloj;
  private notasPelo: { m: THREE.Object3D; z: number }[] = [];
  private cordones: THREE.Object3D[] = [];
  /** Los del 24 al 30 cambian de cuerpo entero. */
  private traje?: Animar;
  private atar?: (rodilla: THREE.Group) => void;
  private siesta = 0;
  private plancha = 0;
  /** Chiripa: el trébol que se mece y Martes, su gato. */
  private trebolCabeza?: THREE.Group;
  readonly gatoMartes = new THREE.Group();
  private gatoPatas: THREE.Object3D[] = [];
  private gatoCola: THREE.Object3D[] = [];
  private gatoX: number | null = null;
  /** Segundos que lleva celebrando, o −1. */
  ganando = -1;
  /** Novale: la toalla del cuello y el confeti del cumpleaños. */
  private toallaCapa?: THREE.Mesh;
  private confetiFiesta: THREE.Object3D[] = [];
  /** Mota: el agujero negro, su cordel, las estrellas del pijama y el pelo que sube. */
  private estrellasRopa: THREE.Object3D[] = [];
  private pelo: { tira: Tira; an: number }[] = [];
  private anilloMiga: THREE.Object3D[] = [];
  private cordel?: Tira;
  readonly miga = new THREE.Group();
  readonly hilo = new THREE.Group();
  /** Punto Final: el punto de la cara, la capa de píxeles, los bordes de color y la barra robada. */
  private punto?: THREE.Group;
  private aspa?: THREE.Group;
  private capaPixeles?: THREE.InstancedMesh;
  private barraRobada?: THREE.Group;
  private parpadeo: THREE.MeshBasicMaterial[] = [];
  /** Portazo: la puerta de la espalda, la plantada, las dos del salto y las cinco de la ulti. */
  private puertaEspalda?: PuertaDibujada;
  private puertas: PuertaDibujada[] = [];
  private cartel?: THREE.Mesh;
  private llaves: THREE.Object3D[] = [];
  private llavesPuno?: THREE.Group;
  private texturas: THREE.Texture[] = [];
  readonly portal = new THREE.Group();
  /** Bis: melena de cinta, casete, luces y estela. `eco`: esta figura es de luz. */
  eco = false;
  private melena: { tira: Tira; raiz: THREE.Vector3; largo: number }[] = [];
  private ruedas: THREE.Object3D[] = [];
  private cascos?: THREE.Group;
  private luzRopa?: THREE.MeshBasicMaterial;
  private piloto?: THREE.MeshBasicMaterial;
  private estelas: Tira[] = [];
  readonly estela = new THREE.Group();
  private mueble?: THREE.Group;
  private muestra: THREE.Group[] = [];
  private bolsa?: THREE.Group;
  private bombilla?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private cable: THREE.Object3D[] = [];
  private cajon?: THREE.Object3D;
  readonly lata = new THREE.Group();
  readonly espuma = new THREE.Group();
  readonly charco = new THREE.Group();
  readonly sueltos = new THREE.Group();
  /** Pin, Pan y Pun: hojas que se abren, hoja de cuaderno que gira, avión y trofeo. */
  private hojas: THREE.Mesh[] = [];
  private hojaTorso?: THREE.Group;
  readonly avion = new THREE.Group();
  readonly trofeo = new THREE.Group();
  /** Apicultor: abejas sueltas (tres siempre, ocho en enjambre), miel de la espalda y tarro para merendar. */
  readonly abejas = new THREE.Group();
  readonly tarro = new THREE.Group();
  private tarroEspalda?: { grupo: THREE.Group; miel: THREE.Mesh };
  private gota?: THREE.Mesh;
  private cejas: THREE.Mesh[] = [];
  private crece = 1;
  /** Marca de sello en la cara; la puede llevar cualquiera. El giro la lleva al lado que ve la cámara. */
  readonly marca = crearMarca(1.35);
  private giroMarca = new THREE.Group();
  private bandera?: THREE.Group;
  private estrellas: THREE.Mesh[] = [];
  /** Pompa gigante de la ulti. */
  readonly pompon: THREE.Mesh;
  private toalla?: { suelta: THREE.Group; colgada: THREE.Object3D };
  private vela?: THREE.Group;
  /** Pinza que vuela, cuerda de tender y sábanas de la ulti. */
  readonly pinza = new THREE.Group();
  readonly tendedero = new THREE.Group();
  readonly sabanas = new THREE.Group();
  private ojosMonstruo: THREE.Object3D[] = [];
  private bocaza?: THREE.Object3D;
  private manta?: THREE.Object3D;
  private moco?: THREE.Object3D;
  /** Aire que se traga, y ojos y zarpa que asoman del suelo durante la ulti. */
  readonly viento = new THREE.Group();
  readonly bajoCama = new THREE.Group();
  private ojosCama: THREE.Object3D[] = [];
  private zarpa = new THREE.Group();
  private llama?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private boca?: THREE.Mesh;
  private humoCola: THREE.Object3D[] = [];
  /** Las tres almohadas: la de la espalda, la de la mano y la de taparse la cara. */
  private almohadas?: { espalda: THREE.Group; mano: THREE.Group; cara: THREE.Group };
  private sentada = 0;
  private soga: THREE.Mesh;
  private garfio: THREE.Mesh;

  constructor(private ficha: Personaje) {
    const a = ficha.aspecto;
    const c = a.corpulencia;
    const mats = new Map<number, THREE.MeshStandardMaterial>();
    const mat = (color: number) => {
      let m = mats.get(color);
      if (!m) {
        m = dibujo(color);
        mats.set(color, m);
        this.materiales.push(m);
      }
      return m;
    };
    const pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, borde = true) => {
      const m = new THREE.Mesh(geo, mat(color));
      m.position.set(x, y, z);
      m.castShadow = true;
      if (borde) {
        const b = new THREE.Mesh(geo, tinta);
        this.bordes.push(b);
        m.add(b);
      }
      padre.add(m);
      return m;
    };
    const art = (nombre: Articulacion, padre: THREE.Object3D, x: number, y: number, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      padre.add(g);
      this.partes[nombre] = g;
      return g;
    };
    const caja = (x: number, y: number, z: number, r: number) => new RoundedBoxGeometry(x, y, z, 4, r);
    const tubo = (r: number, largo: number) => new THREE.CapsuleGeometry(r, largo, 6, 14);
    const bola = (r: number) => new THREE.SphereGeometry(r, 24, 18);

    this.soga = pon(this.cuerda, new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, 0.5, 0), a.espalda?.color ?? 0xffffff);
    this.garfio = pon(this.cuerda, new THREE.TorusGeometry(0.13, 0.045, 8, 18, Math.PI * 1.3), 0xc9ced6);
    this.cuerda.visible = this.burbuja.visible = this.mancha.visible = this.anillo.visible = this.campana.visible = this.timon.visible = this.ollaSuelo.visible = this.fideo.visible = this.sello.visible = this.factura.visible = this.jersey.visible = this.viento.visible = this.bajoCama.visible = this.pinza.visible = this.tendedero.visible = this.aro.visible = this.barra.visible = this.foco.visible = this.caparazon.visible = this.paquete.visible = this.baba.visible = this.tarro.visible = this.avion.visible = this.trofeo.visible = this.lata.visible = this.espuma.visible = this.charco.visible = false;
    for (const [y, giro] of [[0.2, 0.15], [0.32, -0.2], [0.43, 0.1]]) {
      pon(this.lazos, new THREE.TorusGeometry(0.24, 0.035, 8, 24).rotateX(Math.PI / 2), 0xf2d58a, 0, y).rotation.z = giro;
    }
    this.lazos.visible = false;
    this.raiz.add(this.lazos);
    const reflejo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    reflejo.position.set(-0.45, 0.5, 0.65);
    this.burbuja.add(reflejo);
    this.pompon = this.burbuja.clone();
    this.pompon.visible = false;
    for (let i = 0; i < (ficha.escalera ?? 0); i++) this.escalones.add(this.burbuja.clone());

    const cadera = art('cadera', this.raiz, 0, 0.82);
    pon(cadera, caja(0.36 * c, 0.22, 0.27 * c, 0.09), a.pantalon);
    pon(cadera, caja(0.38 * c, 0.07, 0.29 * c, 0.03), a.cinturon ?? a.botas, 0, 0.1);
    if (a.falda !== undefined) pon(cadera, new THREE.CylinderGeometry(0.19 * c, 0.36 * c, 0.27, 14), a.falda, 0, -0.03);

    const torso = art('torso', cadera, 0, 0.1);
    const tronco = pon(torso, caja(0.46 * c, 0.5, 0.3 * c, 0.12), a.torso, 0, 0.27);
    const frente = 0.15 * c;
    if (a.camiseta !== undefined) pon(torso, caja(0.17 * c, 0.42, 0.04, 0.02), a.camiseta, 0, 0.29, frente - 0.005, false);
    if (a.emblema) {
      const col = a.emblema.color;
      if (a.emblema.tipo === 'discos') {
        for (const s of [-1, 1]) for (const y of [0.4, 0.26, 0.12]) {
          pon(torso, bola(0.05), col, 0.1 * c * s, y, frente - 0.01, false).scale.z = 0.5;
        }
      } else {
        // Contorno en 2D con un poco de grosor
        const puntos = a.emblema.tipo === 'rayo'
          ? [[0.03, 0.13], [-0.08, -0.02], [-0.01, -0.02], [-0.04, -0.13], [0.08, 0.03], [0.01, 0.03]]
          : Array.from({ length: 10 }, (_, i) => {
            const r = i % 2 ? 0.045 : 0.1;
            return [Math.sin((i * Math.PI) / 5) * r, Math.cos((i * Math.PI) / 5) * r];
          });
        const forma = new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));
        const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.02, bevelEnabled: false });
        pon(torso, geo, col, 0, 0.32, frente, false);
      }
    }
    if (a.capa !== undefined) {
      const geo = new THREE.BoxGeometry(0.42 * c, 0.85, 0.03).translate(0, -0.42, 0);
      this.capa = pon(torso, geo, a.capa, 0, 0.5, -0.18 * c);
    }

    if (a.gabardina !== undefined) {
      // Cilindro abierto por delante; el forro es la misma forma vista por dentro.
      const faldon = new THREE.CylinderGeometry(0.2 * c, 0.33 * c, 0.52, 20, 1, true, 0.55, Math.PI * 2 - 1.1);
      pon(cadera, faldon, a.torso, 0, -0.17);
      const forro = dibujo(a.gabardina);
      forro.side = THREE.BackSide;
      this.materiales.push(forro);
      const dentro = new THREE.Mesh(faldon, forro);
      dentro.position.y = -0.17;
      dentro.scale.set(1.04, 1, 1.04);
      cadera.add(dentro);
    }
    if (a.espalda) {
      const { tipo, color, detalle } = a.espalda;
      const z = -0.15 * c;
      if (tipo === 'tambor') {
        const disco = (radio: number, fondo: number) => new THREE.CylinderGeometry(radio, radio, fondo, 28).rotateX(Math.PI / 2);
        pon(torso, disco(0.33, 0.2), color, 0, 0.3, z - 0.12);
        pon(torso, disco(0.29, 0.22), detalle, 0, 0.3, z - 0.13, false);
      } else if (tipo === 'mochila') {
        pon(torso, caja(0.46, 0.48, 0.3, 0.05), color, 0, 0.32, z - 0.16);
        pon(torso, caja(0.47, 0.06, 0.31, 0.02), detalle, 0, 0.4, z - 0.16, false);
      } else if (tipo === 'cuerda') {
        for (const [radio, fondo] of [[0.2, 0.06], [0.17, 0.12], [0.21, 0.17]]) {
          pon(torso, new THREE.TorusGeometry(radio, 0.035, 8, 28), color, 0, 0.3, z - fondo);
        }
        pon(torso, caja(0.09, 0.14, 0.24, 0.03), detalle, 0, 0.49, z - 0.1);
      } else if (tipo === 'bombona') {
        for (const s of [-1, 1]) {
          pon(torso, tubo(0.11, 0.28), color, 0.13 * s, 0.3, z - 0.12);
          pon(torso, new THREE.CylinderGeometry(0.115, 0.115, 0.07, 18), detalle, 0.13 * s, 0.3, z - 0.12, false);
          pon(torso, bola(0.05), detalle, 0.13 * s, 0.58, z - 0.12);
        }
      } else if (tipo === 'campana') {
        const g = new THREE.Group();
        g.position.set(0, -0.02, z - 0.3);
        g.scale.setScalar(0.56);
        torso.add(g);
        this.campanaEspalda = g;
        for (const padre of [g, this.campana]) {
          pon(padre, formaCampana(), color);
          pon(padre, new THREE.TorusGeometry(0.12, 0.04, 8, 18), detalle, 0, 1.2);
          pon(padre, new THREE.CylinderGeometry(0.415, 0.44, 0.07, 32, 1, true), detalle, 0, 0.42, 0, false);
        }
        for (const s of [-1, 1]) {
          // Cadenas cruzadas por delante
          pon(torso, caja(0.04, 0.5, 0.03, 0.01), detalle, 0.11 * c * s, 0.3, 0.155 * c, false).rotation.z = 0.35 * s;
        }
      } else if (tipo === 'timon') {
        const g = new THREE.Group();
        g.position.set(0, 0.32, z - 0.1);
        torso.add(g);
        this.timonEspalda = g;
        ponerTimon(g, pon, color, detalle);
        ponerTimon(this.timon, pon, color, detalle);
      } else if (tipo === 'almohada') {
        const nueva = (padre: THREE.Object3D, x: number, y: number, zz: number) => {
          const g = new THREE.Group();
          g.position.set(x, y, zz);
          padre.add(g);
          pon(g, caja(0.62, 0.42, 0.17, 0.08), color);
          for (const s of [-1, 1]) pon(g, caja(0.05, 0.43, 0.175, 0.02), detalle, 0.2 * s, 0, 0, false);
          return g;
        };
        // La de la mano se cuelga al crear los brazos.
        this.almohadas = { espalda: nueva(torso, 0, 0.3, z - 0.1), mano: nueva(this.raiz, 0, -0.5, 0.05), cara: nueva(torso, 0, 0.78, 0.42) };
      } else if (tipo === 'olla') {
        const g = new THREE.Group();
        g.position.set(0, 0.02, z - 0.3);
        torso.add(g);
        this.ollaEspalda = g;
        this.tapas.push(ponerOlla(g, pon, color, detalle), ponerOlla(this.ollaSuelo, pon, color, detalle));
        this.ollaSuelo.scale.setScalar(1.5);
        const caldo = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
        for (let i = 0; i < 5; i++) {
          const brasa = new THREE.Mesh(bola(0.06), caldo);
          brasa.position.set(Math.sin(i * 1.26) * 0.26, 0.02, Math.cos(i * 1.26) * 0.26);
          this.ollaSuelo.add(brasa);
        }
        for (let i = 0; i < 14; i++) pon(this.fideo, bola(0.07), 0xf2d58a);
        const aviso = new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.6, depthWrite: false });
        const luzRayo = new THREE.MeshBasicMaterial({ color: 0xfff6b0, fog: false });
        for (let i = 0; i < 3; i++) {
          const q = new THREE.Group();
          q.add(new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2), aviso));
          q.add(new THREE.Mesh(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2), aviso));
          const zigzag = new THREE.Group();
          for (let k = 0; k < 9; k++) {
            const tramo = new THREE.Mesh(caja(0.17, 1.3, 0.1, 0.03), luzRayo);
            tramo.position.set(k % 2 ? 0.16 : -0.16, 0.55 + k * 1.1, 0);
            tramo.rotation.z = k % 2 ? 0.45 : -0.45;
            zigzag.add(tramo);
          }
          q.add(zigzag);
          q.visible = false;
          this.rayos.add(q);
        }
      } else if (tipo === 'caja') {
        const g = new THREE.Group();
        g.position.set(0, 0.0, z - 0.2);
        g.rotation.y = Math.PI; // la puerta mira hacia atrás
        g.scale.setScalar(0.52);
        torso.add(g);
        // Comparte con la campana el hueco del asiento: a la espalda, y en grande al ganar.
        this.campanaEspalda = g;
        ponerCajaFuerte(g, pon, caja, color, detalle);
        ponerCajaFuerte(this.campana, pon, caja, color, detalle);
        ponerFactura(this.factura, pon, caja);
        pon(this.sello, new THREE.CylinderGeometry(0.05, 0.07, 0.26, 14).rotateZ(Math.PI / 2), 0x8a5a34, -0.14);
        pon(this.sello, bola(0.08), 0x8a5a34, -0.3);
        pon(this.sello, new THREE.CylinderGeometry(0.19, 0.19, 0.09, 24).rotateZ(Math.PI / 2), 0x5a3a24, 0.03);
        pon(this.sello, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24).rotateZ(Math.PI / 2), 0x2fd07f, 0.09, 0, 0, false);
      } else if (tipo === 'fuego') {
        const g = new THREE.Group();
        g.position.set(0, 0.3, z - 0.14);
        g.scale.setScalar(0.68);
        torso.add(g);
        this.fuegoEspalda = g;
        ponerFuego(g, color, detalle);
        ponerFuego(this.aro, color, detalle);
        this.ponerCirco(pon, caja, bola);
      } else if (tipo === 'tarro') {
        const g = new THREE.Group();
        g.position.set(0, -0.08, z - 0.3);
        torso.add(g);
        this.tarroEspalda = { grupo: g, miel: ponerTarro(g, pon, color, detalle) };
        for (const s of [-1, 1]) pon(torso, caja(0.05, 0.5, 0.3 * c + 0.05, 0.02), 0x5a3a24, 0.17 * c * s, 0.29, -0.03);
        ponerTarro(this.tarro, pon, color, detalle).scale.y = 0.8;
        this.tarro.children[this.tarro.children.length - 1].visible = false; // abierto
        for (let i = 0; i < 8; i++) this.abejas.add(crearAbeja());
      } else if (tipo === 'buzon') {
        const g = new THREE.Group();
        g.position.set(0, 0.24, z - 0.3);
        g.rotation.y = Math.PI / 2; // la espiral queda a los lados
        g.scale.setScalar(0.8);
        torso.add(g);
        this.buzonEspalda = g;
        ponerBuzon(g, pon, caja, color, detalle);
        ponerBuzon(this.caparazon, pon, caja, color, detalle);
        // Ranura con una carta asomando, y la banderita de «hay correo»
        const ranura = new THREE.Group();
        ranura.position.set(0, 0.24 + 0.36, z - 0.34);
        torso.add(ranura);
        pon(ranura, caja(0.3, 0.07, 0.14, 0.02), detalle);
        pon(ranura, caja(0.24, 0.03, 0.15, 0.01), 0x2a1a2a, 0, 0.022, 0, false);
        pon(ranura, caja(0.19, 0.14, 0.02, 0.006), 0xfffbef, 0.02, 0.08).rotation.z = 0.15;
        const banderita = new THREE.Group();
        banderita.position.set(-0.27, 0.36, z - 0.34);
        torso.add(banderita);
        this.banderita = banderita;
        pon(banderita, tubo(0.014, 0.3), 0xb8bec8, 0, 0.16);
        pon(banderita, caja(0.02, 0.12, 0.18, 0.008), 0xd6263a, 0, 0.29, -0.09);
        this.ponerPaquete(pon, caja, bola);
      } else if (tipo === 'cesto') {
        pon(torso, new THREE.CylinderGeometry(0.27, 0.21, 0.42, 20), color, 0, 0.22, z - 0.24);
        for (const y of [0.1, 0.22, 0.34]) pon(torso, new THREE.TorusGeometry(0.225 + y * 0.12, 0.022, 6, 24).rotateX(Math.PI / 2), 0xa87a42, 0, y, z - 0.24, false);
        for (const [x, y, dz, tela] of [[-0.11, 0.46, -0.24, detalle], [0.1, 0.48, -0.2, 0xe4704a], [0, 0.47, -0.36, 0x7fb6e0]]) pon(torso, bola(0.13), tela, x, y, z + dz);
      } else if (tipo === 'mecedora') {
        const g = new THREE.Group();
        g.position.set(0, -0.42, z - 0.08);
        g.scale.set(0.72, 0.72, 0.3); // plegada
        torso.add(g);
        this.campanaEspalda = g;
        ponerMecedora(g, pon, caja, color, detalle);
        ponerMecedora(this.campana, pon, caja, color, 0xc23b6b);
        const llave = new THREE.Group();
        llave.position.set(0, 0.3, z - 0.32);
        torso.add(llave);
        this.llave = llave;
        pon(llave, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10).rotateX(Math.PI / 2), detalle);
        for (const s of [-1, 1]) pon(llave, new THREE.TorusGeometry(0.075, 0.025, 8, 18), detalle, 0.1 * s, 0, -0.08);
        // Lo que vuela: jersey con las mangas abiertas y galletas
        pon(this.jersey, caja(0.5, 0.5, 0.16, 0.06), 0xb79be0);
        for (const y of [-0.12, 0.04]) pon(this.jersey, caja(0.51, 0.05, 0.17, 0.02), 0xf6ead8, 0, y, 0, false);
        for (const s of [-1, 1]) pon(this.jersey, caja(0.36, 0.15, 0.14, 0.05), 0xb79be0, 0.36 * s, 0.12).rotation.z = 0.35 * s;
        for (let i = 0; i < 8; i++) {
          const galleta = new THREE.Group();
          ponerGalleta(galleta, pon);
          galleta.visible = false;
          this.galletas.add(galleta);
        }
        const labor = new THREE.Group();
        labor.position.set(0, 0.14, 0.5);
        torso.add(labor);
        this.labor = labor;
        pon(labor, caja(0.26, 0.6, 0.03, 0.01), 0xb79be0, 0, -0.32, 0);
        for (let i = 0; i < 4; i++) pon(labor, caja(0.265, 0.045, 0.035, 0.01), 0xf6ead8, 0, -0.12 - i * 0.14, 0, false);
        for (const s of [-1, 1]) pon(labor, new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), 0xd5dae2, 0.06 * s, 0.04, 0.03).rotation.z = 1.1 * s;
      } else if (tipo === 'aro') {
        pon(torso, new THREE.TorusGeometry(0.36, 0.03, 10, 40), color, 0, 0.5, z - 0.14);
      } else {
        const rombo = new THREE.CylinderGeometry(0.42, 0.42, 0.03, 4).rotateX(Math.PI / 2);
        pon(torso, rombo, color, 0, 0.4, z - 0.08).scale.y = 1.25;
        pon(torso, caja(0.05, 0.95, 0.05, 0.01), detalle, 0, 0.4, z - 0.09, false);
        pon(torso, caja(0.76, 0.05, 0.05, 0.01), detalle, 0, 0.4, z - 0.09, false);
      }
    }

    if (a.delantal !== undefined) {
      pon(torso, caja(0.32 * c, 0.34, 0.04, 0.02), a.delantal, 0, 0.18, 0.15 * c, false);
      pon(cadera, caja(0.36 * c, 0.42, 0.04, 0.02), a.delantal, 0, -0.12, 0.19 * c);
    }
    torso.add(this.jerseyPuesto);
    this.jerseyPuesto.visible = false;
    pon(this.jerseyPuesto, caja(0.72 * c, 0.52, 0.56 * c, 0.16), 0xb79be0, 0, 0.24, 0.02);
    for (const y of [0.1, 0.24, 0.38]) pon(this.jerseyPuesto, caja(0.735 * c, 0.05, 0.575 * c, 0.02), 0xf6ead8, 0, y, 0.02, false);
    pon(this.jerseyPuesto, new THREE.TorusGeometry(0.17, 0.05, 8, 22).rotateX(Math.PI / 2), 0xb79be0, 0, 0.52);
    if (ficha.ulti === 'cumbre') {
      const g = new THREE.Group();
      g.position.set(-0.12, 0.45, -0.3);
      g.rotation.z = 0.12;
      torso.add(g);
      this.bandera = g;
      pon(g, new THREE.CylinderGeometry(0.022, 0.022, 1.3, 8), 0x5a3826, 0, 0.45);
      const tela = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0.2), new THREE.Vector2(0, 0.42)]);
      pon(g, new THREE.ExtrudeGeometry(tela, { depth: 0.03, bevelEnabled: false }), 0xe4572e, 0.02, 0.66);
      const oro = new THREE.MeshBasicMaterial({ color: 0xffd23f });
      for (let i = 0; i < 6; i++) {
        const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), oro);
        this.raiz.add(e);
        this.estrellas.push(e);
      }
    }
    if (a.pinzaNariz !== undefined) this.ponerColada(a, cadera, torso, pon, caja);
    if (a.animal === 'monstruo') this.ponerCuerpoMonstruo(a, cadera, torso, pon, caja, bola);
    if (a.pajarita !== undefined) {
      for (const s of [-1, 1]) {
        pon(torso, new THREE.ConeGeometry(0.075, 0.14, 12).rotateZ((s * Math.PI) / 2), a.pajarita, 0.07 * s, 0.49, 0.18 * c).scale.z = 0.5;
      }
      pon(torso, bola(0.035), a.pajarita, 0, 0.49, 0.19 * c);
    }
    if (a.animal === 'mapache') {
      for (let i = 0; i < 8; i++) {
        const g = new THREE.Group();
        cadera.add(g);
        this.colaRayas.push(g);
        pon(g, bola(0.12 + Math.sin((i / 7) * Math.PI) * 0.06), i % 2 ? a.pelo : a.piel);
      }
      this.moneda = new THREE.Group();
      this.colaRayas[7].add(this.moneda);
      pon(this.moneda, new THREE.CylinderGeometry(0.09, 0.09, 0.025, 20).rotateX(Math.PI / 2), 0xf2c14e);
    }
    if (ficha.paraguas) {
      const g = new THREE.Group();
      g.position.set(-0.3, 1.85, 0.1);
      this.raiz.add(g);
      this.paraguas = g;
      pon(g, new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8), 0x5a3a24, 0, 0.35);
      const lona = new THREE.SphereGeometry(0.75, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
      pon(g, lona, 0x7a3b5e, 0, 0.1);
      mat(0x7a3b5e).side = THREE.DoubleSide;
      pon(g, new THREE.ConeGeometry(0.03, 0.12, 8), 0x5a3a24, 0, 0.9);
      // Remiendos
      for (const [an, inc, col] of [[0.4, 0.75, 0xd9a227], [2.3, 0.6, 0x1f7a4d], [5.4, 0.85, 0xe8c9a0]]) {
        const d = new THREE.Vector3(Math.sin(inc) * Math.sin(an), Math.cos(inc), Math.sin(inc) * Math.cos(an));
        const parche = pon(g, caja(0.2, 0.03, 0.18, 0.01), col, d.x * 0.74, 0.1 + d.y * 0.74, d.z * 0.74, false);
        parche.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      }
      g.visible = false;
    }
    if (a.peto !== undefined) {
      const zp = 0.16 * c;
      pon(torso, caja(0.31 * c, 0.3, 0.05, 0.025), a.peto, 0, 0.17, zp + 0.01);
      pon(torso, caja(0.15 * c, 0.1, 0.03, 0.012), a.cinturon ?? a.peto, 0, 0.15, zp + 0.04, false);
      // Un tirante en su sitio y el otro, suelto, colgando
      const tirante = pon(torso, caja(0.065, 0.3, 0.035, 0.012), a.peto, 0.13 * c, 0.42, zp - 0.015);
      tirante.rotation.set(-0.25, 0, -0.12);
      const suelto = pon(torso, caja(0.065, 0.3, 0.03, 0.012), a.peto, -0.17 * c, 0.08, zp + 0.035);
      suelto.rotation.z = -0.35;
      for (const [x, y] of [[0.12, 0.27], [-0.12, 0.27]]) pon(torso, bola(0.03), a.botones ?? 0xf2c14e, x * c, y, zp + 0.045, false);
      pon(cadera, bola(0.11), a.piel, 0, 0.06, -0.17 * c); // rabito
    } else if (a.botones !== undefined) {
      for (const s of [-1, 1]) pon(torso, bola(0.03), a.botones, 0.09 * s, 0.43, 0.15 * c, false);
    }
    if (a.rayas !== undefined) {
      for (const y of [0.12, 0.27, 0.42]) pon(torso, caja(0.47 * c, 0.055, 0.31 * c, 0.02), a.rayas, 0, y, 0, false);
    }
    if (a.bufanda !== undefined) {
      pon(torso, new THREE.TorusGeometry(0.17, 0.065, 10, 24).rotateX(Math.PI / 2), a.bufanda, 0, 0.53);
      this.capa = pon(torso, new THREE.BoxGeometry(0.15, 1.15, 0.05).translate(0, -0.57, 0), a.bufanda, 0.1, 0.52, -0.17 * c);
    }
    if (a.cola) {
      for (let i = 0; i < 7; i++) {
        const g = new THREE.Group();
        cadera.add(g);
        this.humoCola.push(g);
        if (i < 6) pon(g, bola(0.18 - i * 0.02), i === 0 ? a.pantalon : a.cola.color);
        else pon(g, caja(0.17, 0.12, 0.3, 0.05), a.cola.zapatilla, 0, 0, 0.05);
      }
    }
    if (a.farol !== undefined) {
      const g = new THREE.Group();
      g.position.set(0.2 * c, 0, 0.16 * c);
      cadera.add(g);
      const luz = new THREE.Mesh(caja(0.09, 0.12, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: a.farol }));
      luz.position.y = -0.06;
      g.add(luz);
      for (const y of [0.02, -0.14]) pon(g, caja(0.12, 0.03, 0.12, 0.01), 0x3a2c22, 0, y);
      pon(g, new THREE.TorusGeometry(0.04, 0.012, 6, 14), 0x3a2c22, 0, 0.06);
    }
    if (a.capucha !== undefined) pon(torso, bola(0.19), a.capucha, 0, 0.5, -0.12 * c).scale.set(1.15, 0.55, 0.9);

    // Cabeza grande: ayuda a reconocer al personaje desde lejos.
    const cabeza = art('cabeza', torso, 0, 0.54);
    const craneo = pon(cabeza, bola(0.27), a.mascara?.color ?? a.piel, 0, 0.24);
    craneo.scale.set(0.95, 1.05, 0.95);
    if (a.animal === 'maquina') tronco.visible = craneo.visible = false;
    if (a.animal === 'papel') tronco.visible = craneo.visible = false; // es una hoja: no tiene bulto
    if (a.animal === 'punto') this.ponerPunto(a, torso, cabeza, pon, bola);
    else if (a.animal === 'tetera') this.ponerTetera(a, cabeza, pon, caja, bola);
    else if (a.animal === 'monstruo') this.ponerCabezaMonstruo(a, cabeza, pon, caja, bola);
    else if (a.animal === 'tijera' || a.animal === 'piedra' || a.animal === 'papel') this.ponerHermano(a, torso, cabeza, pon, caja, bola);
    else if (a.animal === 'maquina') this.ponerMaquina(a, torso, cabeza, pon, caja, bola);
    else if (a.animal === 'oso') this.ponerOso(a, cabeza, pon, caja, bola);
    else if (a.animal === 'caracol') this.ponerCaracol(a, cabeza, pon, caja, bola);
    else if (a.animal) this.ponerMapache(a, cabeza, pon, caja, bola);
    else if (a.mascara) this.ponerMascara(a.mascara, cabeza, pon, caja, bola);
    else if (a.miga === undefined) this.ponerCara(a, cabeza, pon, caja, bola); // Mota lleva la suya

    if (a.despertador !== undefined) this.ponerLuego(a, a.despertador, torso, cabeza, cadera, pon, caja, bola);
    if (a.trebol !== undefined) this.ponerChiripa(a, a.trebol, torso, cabeza, pon, caja, bola);
    if (a.corona !== undefined) this.ponerNovale(a, a.corona, torso, cabeza, pon, caja, bola);
    if (a.miga !== undefined) this.ponerMota(a, a.miga, torso, cabeza, pon, bola);
    if (a.puerta) this.ponerPortazo(a, a.puerta, torso, cabeza, cadera, pon, caja, bola);
    if (a.casete !== undefined) this.ponerBis(a, a.casete, torso, cabeza, pon, caja, bola);

    this.marca.position.set(0, 0.36, a.animal === 'monstruo' ? 0.47 : 0.31);
    this.marca.rotation.x = -0.25;
    this.giroMarca.add(this.marca);
    cabeza.add(this.giroMarca);

    const mechon = (dir: [number, number, number], largo: number, radio: number) => {
      const d = new THREE.Vector3(...dir).normalize();
      const cono = new THREE.ConeGeometry(radio, largo, 9).translate(0, largo / 2, 0);
      const m = pon(cabeza, cono, a.pelo, d.x * 0.17, 0.27 + d.y * 0.18, d.z * 0.17 - 0.02);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    };
    if (a.peinado === 'nube') {
      this.matNube = mat(a.pelo);
      for (const [x, y, z, radio] of [
        [0, 0.6, 0, 0.23], [0.2, 0.5, 0.06, 0.17], [-0.2, 0.5, 0.06, 0.17], [0.1, 0.52, 0.18, 0.13], [-0.1, 0.5, 0.19, 0.12],
        [0.26, 0.36, -0.08, 0.15], [-0.26, 0.36, -0.08, 0.15], [0, 0.45, -0.22, 0.21], [0.17, 0.25, -0.22, 0.15],
        [-0.17, 0.25, -0.22, 0.15], [0.08, 0.77, -0.04, 0.14], [-0.12, 0.72, 0.02, 0.13],
      ]) this.nube.push(pon(cabeza, bola(radio), a.pelo, x, y, z));
      const electrico = new THREE.MeshBasicMaterial({ color: 0xffe14d });
      for (const [x, y, z] of [[0.3, 0.68, 0.14], [-0.33, 0.58, 0.1], [0.05, 0.98, 0.05], [0.12, 0.6, 0.27]]) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        for (const [dx, dy, giro] of [[0.02, 0.05, -0.5], [-0.02, -0.04, -0.5], [0, 0.005, 0.9]]) {
          const t = new THREE.Mesh(caja(0.025, 0.1, 0.025, 0.006), electrico);
          t.position.set(dx, dy, 0);
          t.rotation.z = giro;
          g.add(t);
        }
        cabeza.add(g);
        this.chispas.push(g);
      }
    } else if (a.peinado === 'vela') {
      pon(cabeza, new THREE.CylinderGeometry(0.13, 0.15, 0.3, 20), a.pelo, 0, 0.62);
      pon(cabeza, new THREE.CylinderGeometry(0.2, 0.25, 0.06, 20), a.pelo, 0, 0.485);
      // Cera derretida
      for (const [an, largo] of [[0.3, 0.12], [1.5, 0.07], [2.7, 0.14], [4, 0.09], [5.2, 0.12]]) {
        pon(cabeza, tubo(0.028, largo), a.pelo, Math.sin(an) * 0.135, 0.74 - largo / 2, Math.cos(an) * 0.135);
      }
      pon(cabeza, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), 0x2a2020, 0, 0.8);
      const perfil = [[0, 0], [0.06, 0.04], [0.075, 0.1], [0.045, 0.2], [0, 0.31]].map(([x, y]) => new THREE.Vector2(x, y));
      this.llama = new THREE.Mesh(new THREE.LatheGeometry(perfil, 14), new THREE.MeshBasicMaterial({ color: 0x59b7ff }));
      this.llama.position.set(0, 0.81, 0);
      const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), blancoOjo);
      nucleo.position.set(0, 0.07, 0.05);
      this.llama.add(nucleo);
      cabeza.add(this.llama);
    } else if (a.peinado === 'corales') this.ponerCorales(a, cabeza, pon);
    else if (a.peinado !== 'calvo') {
      const casco = new THREE.SphereGeometry(0.285, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
      pon(cabeza, casco, a.pelo, 0, 0.29, -0.03).rotation.x = -0.3;
    }
    if (a.peinado === 'largo') pon(cabeza, caja(0.44, 0.48, 0.16, 0.08), a.pelo, 0, 0.07, -0.2);
    if (a.peinado === 'llama') {
      // Todo el pelo peinado hacia atrás, como una llama
      for (const x of [-0.7, 0, 0.7]) {
        mechon([x, 1, -0.7], 0.34, 0.11);
        mechon([x, 0.45, -1], 0.38, 0.12);
        mechon([x, -0.1, -1], 0.28, 0.1);
      }
    }
    if (a.peinado === 'erizo') {
      mechon([0, 1, 0], 0.3, 0.1);
      for (let i = 0; i < 7; i++) {
        const an = (i / 7) * Math.PI * 2 + 0.2;
        mechon([Math.sin(an), 0.95, Math.cos(an)], 0.28, 0.1);
        if (Math.cos(an) < 0.5) mechon([Math.sin(an), 0.25, Math.cos(an)], 0.25, 0.1);
      }
    }
    if (a.peinado === 'coleta') {
      pon(cabeza, bola(0.085), a.pelo, 0, 0.47, -0.24);
      pon(cabeza, tubo(0.075, 0.5), a.pelo, 0, 0.18, -0.4).rotation.x = 0.3;
    }
    if (a.peinado === 'carpas') {
      // Dos moños en forma de carpa, con vuelo, rayas y banderín
      for (const s of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(0.17 * s, 0.47, -0.02);
        g.rotation.z = -0.32 * s;
        cabeza.add(g);
        const perfil = [[0.2, 0], [0.19, 0.05], [0.12, 0.16], [0.05, 0.3], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
        pon(g, new THREE.LatheGeometry(perfil, 20), a.pelo);
        pon(g, new THREE.TorusGeometry(0.195, 0.022, 8, 24).rotateX(Math.PI / 2), a.puntas!, 0, 0.01);
        for (let i = 0; i < 6; i++) {
          const an = (i / 6) * Math.PI * 2;
          const tira = pon(g, caja(0.03, 0.2, 0.012, 0.004), a.puntas!, Math.sin(an) * 0.148, 0.12, Math.cos(an) * 0.148, false);
          tira.rotation.set(-0.62, an, 0, 'YXZ');
        }
        pon(g, new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), a.puntas!, 0, 0.48);
        const tela = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.15, 0.045), new THREE.Vector2(0, 0.09)]);
        pon(g, new THREE.ExtrudeGeometry(tela, { depth: 0.012, bevelEnabled: false }), 0xc8324f, 0, 0.47);
      }
    }
    if (a.peinado === 'viento') {
      // Todo tieso hacia un lado, como ropa secada al aire
      for (const [y, z, largo] of [[1, 0.15, 0.44], [0.75, -0.25, 0.52], [0.5, 0.3, 0.44], [0.4, -0.5, 0.52], [0.1, -0.35, 0.42]]) mechon([1, y, z], largo, 0.12);
      mechon([0.5, 1, 0.1], 0.42, 0.12);
      mechon([0.5, 0.8, -0.8], 0.42, 0.12);
      mechon([-0.4, 0.9, -0.3], 0.2, 0.09);
    }
    if (a.peinado === 'mono') pon(cabeza, bola(0.11), a.pelo, 0, 0.6, -0.08);
    if (a.peinado === 'rizos') {
      for (let i = 0; i < 26; i++) {
        // Rizos repartidos en espiral por la parte de arriba y de atrás
        const y = 1 - (i / 25) * 1.15;
        const an = i * 2.4;
        const radio = Math.sqrt(Math.max(0, 1 - y * y));
        const fz = Math.cos(an) * radio;
        if (fz > 0.35 && y < 0.7) continue;
        pon(cabeza, bola(0.085), a.pelo, Math.sin(an) * radio * 0.27, 0.27 + y * 0.29, fz * 0.27 - 0.03);
      }
    }
    if (a.peinado === 'melena') {
      const punta = a.puntas ?? a.pelo;
      pon(cabeza, caja(0.5, 0.36, 0.2, 0.08), a.pelo, 0, 0.18, -0.16);
      pon(cabeza, caja(0.48, 0.1, 0.19, 0.04), punta, 0, 0.0, -0.16);
      for (const s of [-1, 1]) {
        pon(cabeza, caja(0.09, 0.3, 0.2, 0.04), a.pelo, 0.255 * s, 0.22, 0.03);
        pon(cabeza, caja(0.085, 0.1, 0.18, 0.03), punta, 0.255 * s, 0.05, 0.03);
      }
    }
    if (a.peinado === 'trenza') {
      for (let i = 0; i < 9; i++) {
        const tramo = pon(cabeza, bola(0.095 - i * 0.004), a.pelo, 0.27 + Math.sin(i * 0.5) * 0.03, 0.2 - i * 0.105, 0.02 - i * 0.004);
        tramo.scale.set(1, 0.8, 1);
      }
      pon(cabeza, bola(0.075), a.puntas ?? a.pelo, 0.29, -0.78, -0.02);
    }
    if (a.peinado === 'pompas') {
      // Cresta de pompones, de mayor a menor hacia la nuca
      for (const [y, z, radio] of [[0.53, 0.13, 0.12], [0.61, -0.06, 0.15], [0.5, -0.25, 0.13], [0.31, -0.33, 0.11], [0.14, -0.31, 0.09]]) {
        pon(cabeza, bola(radio), a.pelo, 0, y, z);
      }
    }
    if (a.gafasFrente) {
      const { montura, lentes } = a.gafasFrente;
      pon(cabeza, new THREE.CylinderGeometry(0.3, 0.305, 0.06, 28), montura, 0, 0.42, -0.01, false);
      for (const s of [-1, 1]) {
        pon(cabeza, bola(0.095), montura, 0.095 * s, 0.43, 0.255).scale.z = 0.55;
        pon(cabeza, bola(0.072), lentes, 0.095 * s, 0.43, 0.29, false).scale.z = 0.5;
      }
    }
    if (a.cinta !== undefined) {
      pon(cabeza, new THREE.CylinderGeometry(0.278, 0.285, 0.06, 28), a.cinta, 0, 0.395);
    }

    const mangas = a.mangas ?? a.torso;
    for (const [lado, s] of [['D', -1], ['I', 1]] as const) {
      const hombro = art(`hombro${lado}`, torso, 0.29 * c * s, 0.44);
      pon(hombro, tubo(0.085 * c, 0.2), mangas, 0, -0.12);
      const codo = art(`codo${lado}`, hombro, 0, -0.28);
      pon(codo, tubo(0.07 * c, 0.18), a.antebrazos ?? mangas, 0, -0.11);
      if (a.cucharon !== undefined) {
        if (lado === 'D') {
          const g = new THREE.Group();
          g.position.set(0, -0.29, 0);
          codo.add(g);
          g.rotation.x = 1.25; // apunta hacia delante, sin tapar la cara
          mat(a.cucharon).side = THREE.DoubleSide;
          this.cucharon = g;
          pon(g, new THREE.CylinderGeometry(0.028, 0.028, 0.75, 10).rotateX(Math.PI / 2), 0x8a5a34, 0, 0, 0.22);
          pon(g, new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), a.cucharon, 0, 0.05, 0.7);
          pon(g, new THREE.TorusGeometry(0.17, 0.018, 8, 24).rotateX(Math.PI / 2), a.cucharon, 0, 0.05, 0.7, false);
        }
        const cuenco = new THREE.Group();
        cuenco.position.set(0, -0.3, 0.12);
        cuenco.rotation.x = 1.5;
        codo.add(cuenco);
        this.cuencos.push(cuenco);
        pon(cuenco, new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xb5472f, 0, 0.1);
        pon(cuenco, new THREE.CylinderGeometry(0.155, 0.155, 0.02, 20), 0xf2d58a, 0, 0.1, 0, false);
        pon(cuenco, new THREE.SphereGeometry(0.05, 10, 8), 0xffffff, 0.05, 0.11, 0.03, false);
        cuenco.visible = false;
      }
      if (lado === 'D' && ficha.muelles) {
        const g = new THREE.Group();
        codo.add(g);
        for (let i = 0; i < 6; i++) pon(g, new THREE.TorusGeometry(0.075, 0.018, 6, 16).rotateX(Math.PI / 2), 0xd5dae2, 0, 0.03 + i * 0.055);
        g.visible = false;
        this.muelle = g;
      }
      if (lado === 'I' && a.espalda?.tipo === 'caja') {
        const g = new THREE.Group();
        g.position.set(0, -0.45, 0.1);
        g.rotation.x = 1.3;
        g.scale.setScalar(0.6);
        codo.add(g);
        ponerFactura(g, pon, caja);
        g.visible = false;
        this.facturaMano = g;
      }
      if (a.corona !== undefined && lado === 'I') {
        // Colador de escudo, con sus agujeros y el mango
        const g = new THREE.Group();
        g.position.set(0.1 * s, -0.2, 0.06);
        g.rotation.set(0, 0, -Math.PI / 2 * s);
        codo.add(g);
        const metal = new THREE.MeshStandardMaterial({ color: 0xc3cad4, metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide });
        this.materiales.push(metal);
        const cuenco = new THREE.Mesh(new THREE.SphereGeometry(0.23, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), metal);
        cuenco.castShadow = true;
        g.add(cuenco);
        pon(g, new THREE.TorusGeometry(0.23, 0.02, 8, 30).rotateX(Math.PI / 2), 0x8d96a3);
        pon(g, caja(0.05, 0.035, 0.24, 0.015), 0x8d96a3, 0, 0, 0.34);
        for (const [n, an0] of [[6, 0.45], [11, 0.85]]) for (let i = 0; i < n; i++) {
          const an = (i / n) * Math.PI * 2;
          pon(g, bola(0.014), 0x2b2f3a, Math.sin(an0) * Math.cos(an) * 0.232, Math.cos(an0) * 0.144, Math.sin(an0) * Math.sin(an) * 0.232, false);
        }
      }
      if (a.corona !== undefined && lado === 'D') pon(codo, caja(0.045, 0.17, 0.045, 0.02), a.piel, 0, -0.46, 0.02);
      if (a.animal === 'punto' && lado === 'D') {
        // El trozo de barra de vida que arranca para pegar
        const g = new THREE.Group();
        g.position.set(0, -0.4, 0);
        codo.add(g);
        const liso = (w: number, h: number, l: number, color: number, z: number) => {
          const m = new THREE.Mesh(caja(w, h, l, 0.02), new THREE.MeshBasicMaterial({ color }));
          m.position.set(0, -0.02, z);
          g.add(m);
        };
        liso(0.24, 0.2, 1.3, 0x14101c, 0.35);
        liso(0.25, 0.13, 0.85, 0xffc23a, 0.16);
        liso(0.25, 0.13, 0.32, 0xf0425c, 0.78);
        this.barraRobada = g;
      }
      if (a.puerta && lado === 'D') {
        // Llaves entre los dedos
        const g = new THREE.Group();
        g.position.set(0, -0.37, 0);
        codo.add(g);
        for (const x of [-0.05, 0, 0.05]) ponerLlave(g, pon, caja, 0.16).position.set(x, 0, 0.03);
        this.llavesPuno = g;
      }
      if (a.animal === 'maquina' && lado === 'D') {
        // Cajón de las monedas, por delante del puño
        const g = new THREE.Group();
        g.position.set(0, -0.42, 0);
        codo.add(g);
        pon(g, caja(0.34, 0.16, 0.3, 0.03), a.camiseta ?? a.torso);
        pon(g, caja(0.24, 0.02, 0.05, 0.005), 0x14101c, 0, -0.085, 0, false);
        for (const x of [-0.08, 0.06]) pon(g, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), 0xf2c14e, x, 0.1, 0.03).rotation.x = 0.5;
        this.cajon = g;
      }
      if (a.animal === 'tijera') {
        // Una hoja en cada mano
        const g = new THREE.Group();
        g.position.set(0, -0.33, 0.02);
        g.rotation.set(Math.PI, Math.PI / 2, 0);
        g.scale.setScalar(0.62);
        codo.add(g);
        this.hojas.push(...ponerTijeras(g, pon, a.piel, a.puntas ?? a.pelo));
      }
      if (a.animal === 'piedra') pon(codo, new THREE.DodecahedronGeometry(0.19), a.piel, 0, -0.32);
      if (lado === 'D' && ficha.estampa) {
        const g = new THREE.Group();
        g.position.set(0, -0.36, 0);
        codo.add(g);
        pon(g, new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12), 0x8a5a34, 0, -0.04);
        pon(g, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 22), 0x5a3a24, 0, -0.14);
        pon(g, new THREE.CylinderGeometry(0.135, 0.135, 0.02, 22), 0xd6263a, 0, -0.18, 0, false);
        g.visible = false;
        this.tampon = g;
      }
      if (lado === 'I' && a.espalda?.tipo === 'buzon') {
        const g = new THREE.Group();
        g.position.set(0, -0.4, 0.1);
        g.rotation.x = 1.3;
        codo.add(g);
        ponerSobre(g, pon, caja);
        g.visible = false;
        this.sobre = g;
      }
      if (lado === 'D' && ficha.latigo) {
        // En reposo cuelga del antebrazo; al pegar sale recta desde la mano.
        const colgada = pon(codo, caja(0.2, 0.05, 0.42, 0.02), 0x7fb6e0, 0, -0.14, 0);
        const suelta = new THREE.Group();
        suelta.position.set(0, -0.3, 0);
        codo.add(suelta);
        for (let i = 0; i < 6; i++) pon(suelta, caja(0.05, 0.16, 0.2 - i * 0.012, 0.02), i % 2 ? 0xf6f1ff : 0x7fb6e0, Math.sin(i * 1.1) * 0.035, -0.06 - i * 0.135);
        suelta.visible = false;
        this.toalla = { suelta, colgada };
      }
      if (lado === 'D' && this.almohadas) codo.add(this.almohadas.mano);
      if (a.rayas !== undefined) {
        pon(hombro, new THREE.CylinderGeometry(0.09 * c, 0.09 * c, 0.05, 16), a.rayas, 0, -0.14, 0, false);
        pon(codo, new THREE.CylinderGeometry(0.075 * c, 0.075 * c, 0.05, 16), a.rayas, 0, -0.12, 0, false);
      }
      if (a.munequeras !== undefined) pon(codo, new THREE.CylinderGeometry(0.088 * c, 0.088 * c, 0.09, 16), a.munequeras, 0, -0.19);
      pon(codo, bola(0.115 * Math.sqrt(c)), a.guantes ?? a.piel, 0, -0.29);

      const pierna = art(`pierna${lado}`, cadera, 0.115 * c * s, -0.06);
      pon(pierna, tubo(0.1 * c, 0.2), a.pantalon, 0, -0.16);
      pierna.visible = !a.cola;
      const rodilla = art(`rodilla${lado}`, pierna, 0, -0.35);
      this.atar?.(rodilla);
      pon(rodilla, tubo(0.082 * c, 0.18), a.medias?.[lado === 'D' ? 0 : 1] ?? a.espinillas ?? a.pantalon, 0, -0.13);
      if (a.medias) for (const y of [-0.05, -0.15]) pon(rodilla, new THREE.CylinderGeometry(0.086 * c, 0.086 * c, 0.035, 16), lado === 'D' ? 0xf0c64a : 0xf6f1ff, 0, y, 0, false);
      if (a.zapatillas !== undefined) {
        for (const z of [-0.04, 0.06, 0.16]) pon(rodilla, caja(0.196, 0.154, 0.022, 0.005), a.zapatillas, 0, -0.33, z, false);
        pon(rodilla, caja(0.024, 0.156, 0.336, 0.005), a.zapatillas, 0, -0.33, 0.05, false);
        pon(rodilla, bola(0.05), 0xc23b6b, 0, -0.24, 0.17);
      }
      if (ficha.ventiladores) {
        const g = new THREE.Group();
        g.position.set(0, -0.45, 0.05);
        rodilla.add(g);
        for (const giro of [0, Math.PI / 2]) pon(g, caja(0.4, 0.02, 0.09, 0.008), 0xd5dae2).rotation.y = giro;
        g.visible = false;
        this.ventiladores.push(g);
      }
      if (a.cuadros !== undefined) {
        for (const y of [-0.08, -0.22]) pon(pierna, new THREE.CylinderGeometry(0.104 * c, 0.104 * c, 0.025, 16), a.cuadros, 0, y, 0, false);
        for (const y of [-0.06, -0.18]) pon(rodilla, new THREE.CylinderGeometry(0.086 * c, 0.086 * c, 0.025, 16), a.cuadros, 0, y, 0, false);
        for (const z of [-1, 1]) {
          pon(pierna, caja(0.025, 0.3, 0.02, 0.005), a.cuadros, 0, -0.16, 0.098 * c * z, false);
          pon(rodilla, caja(0.025, 0.24, 0.02, 0.005), a.cuadros, 0, -0.12, 0.08 * c * z, false);
        }
      }
      if (a.rayasPantalon !== undefined) {
        for (let i = 0; i < 6; i++) {
          const an = (i / 6) * Math.PI * 2;
          pon(pierna, caja(0.035, 0.3, 0.012, 0.004), a.rayasPantalon, Math.sin(an) * 0.099 * c, -0.16, Math.cos(an) * 0.099 * c, false).rotation.y = an;
        }
      }
      if (a.lunas !== undefined) {
        for (const [px, y] of [[0.04, -0.1], [-0.05, -0.24]]) {
          pon(pierna, new THREE.TorusGeometry(0.035, 0.013, 6, 12, Math.PI * 1.2), a.lunas, px, y, 0.1 * c, false).rotation.z = 0.9;
        }
        // Solo le queda una zapatilla
        if (lado === 'I') {
          pon(rodilla, caja(0.3, 0.14, 0.42, 0.06), 0xd9506a, 0, -0.33, 0.06);
          pon(rodilla, bola(0.07), 0xf6ead8, 0, -0.24, 0.2);
        }
      }
      if (a.rodilleras !== undefined) pon(rodilla, bola(0.1), a.rodilleras, 0, 0, 0.05).scale.y = 1.15;
      if (a.percebes !== undefined) {
        for (const [x, y, z] of [[0.09 * s, -0.27, 0.1], [0.095 * s, -0.33, 0.0], [0.03 * s, -0.25, 0.17]]) {
          pon(rodilla, new THREE.ConeGeometry(0.035, 0.06, 7), a.percebes, x, y, z);
        }
      }
      const bota = a.botasDos?.[lado === 'D' ? 0 : 1] ?? a.botas;
      pon(rodilla, caja(0.19, 0.15, 0.33, 0.06), bota, 0, -0.33, 0.05);
      if (a.trebol !== undefined) {
        // Puntera y suela de zapatilla; una lleva el cordón suelto
        pon(rodilla, caja(0.2, 0.05, 0.36, 0.02), 0xfff6e6, 0, -0.395, 0.055);
        pon(rodilla, bola(0.07), 0xfff6e6, 0, -0.35, 0.2, false).scale.set(1.2, 0.7, 0.6);
        if (lado === 'D') for (const s of [-1, 1]) {
          pon(rodilla, new THREE.TorusGeometry(0.09, 0.014, 6, 16, Math.PI * 1.1).rotateX(Math.PI / 2), 0xffffff, 0.13 * s, -0.37, 0.2, false);
          pon(rodilla, caja(0.02, 0.02, 0.16, 0.008), 0xffffff, 0.17 * s, -0.39, 0.32, false).rotation.y = 0.5 * s;
        }
      }
      if (a.botasDos) pon(rodilla, tubo(0.115 * c, 0.13), bota, 0, -0.17); // caña de bota de agua
    }
    if (ficha.montaje) this.traje = vestirDe(ficha.montaje.miembros, ficha.montaje.cuerpo, { a, p: this.partes, raiz: this.raiz, pon, caja });
    if (ficha.truco) this.traje = vestir(ficha.truco, { a, p: this.partes, raiz: this.raiz, pon, caja });
  }

  private ponerCara(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    pon(cabeza, bola(0.045), a.piel, 0, 0.21, 0.265);
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.05), a.piel, 0.25 * s, 0.22, 0);
      const grande = a.miedoso ? 1.6 : 1;
      const ojo = pon(cabeza, bola(0.062 * grande), 0xffffff, (a.miedoso ? 0.115 : 0.095) * s, 0.27, 0.215, false);
      ojo.scale.set(0.9, 1.15, 0.6);
      ojo.material = blancoOjo;
      pon(cabeza, bola(0.036), a.ojos ?? 0x14101c, (a.miedoso ? 0.105 : 0.09) * s, 0.265, a.miedoso ? 0.262 : 0.25, false);
      // Cejas de enfado, o de susto si es miedoso
      const ceja = pon(cabeza, caja(0.13, 0.03, 0.04, 0.012), a.miedoso ? 0x6b6f94 : a.pelo, 0.1 * s, a.miedoso ? 0.41 : 0.355, a.miedoso ? 0.2 : 0.23, false);
      ceja.rotation.z = (a.miedoso ? -0.4 : a.despertador !== undefined ? -0.16 : 0.25) * s;
    }
    if (a.pecas) {
      for (const s of [-1, 1]) for (const [x, y] of [[0.11, 0.2], [0.15, 0.185], [0.13, 0.165]]) {
        pon(cabeza, bola(0.011), 0xb5694a, x * s, y, 0.235 - x * 0.15, false);
      }
    }
    if (a.mofletes !== undefined) {
      for (const s of [-1, 1]) pon(cabeza, bola(0.05), a.mofletes, 0.165 * s, 0.175, 0.185, false).scale.z = 0.45;
    }
    if (a.lagrima !== undefined) {
      pon(cabeza, bola(0.026), a.lagrima, 0.125, 0.165, 0.222, false);
      pon(cabeza, new THREE.ConeGeometry(0.022, 0.05, 10), a.lagrima, 0.125, 0.193, 0.222, false);
      pon(cabeza, new THREE.TorusGeometry(0.085, 0.013, 6, 18, Math.PI).rotateZ(Math.PI), 0xb02040, 0, 0.15, 0.25, false);
    }
    if (a.pinzaNariz !== undefined) {
      const g = new THREE.Group();
      g.position.set(0, 0.235, 0.335);
      g.rotation.x = 0.5;
      g.scale.setScalar(0.2);
      cabeza.add(g);
      ponerPinza(g, pon, caja, a.pinzaNariz);
    }
    if (a.tirita !== undefined) {
      pon(cabeza, caja(0.13, 0.045, 0.03, 0.012), a.tirita, 0, 0.225, 0.3, false).rotation.z = 0.15;
      pon(cabeza, caja(0.04, 0.047, 0.034, 0.008), 0xfff3df, 0, 0.225, 0.3, false).rotation.z = 0.15;
    }
    if (a.luna !== undefined) {
      const luna = pon(cabeza, new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI * 1.2), a.luna, 0.15, 0.17, 0.205, false);
      luna.rotation.set(0, 0.6, -0.6);
    }
    if (a.barba) pon(cabeza, bola(0.2), a.pelo, 0, 0.09, 0.09).scale.set(1.05, 0.72, 0.85);
    const boca = pon(cabeza, caja(0.11, a.miedoso ? 0.045 : 0.022, 0.03, 0.01), 0x5a1f22, 0, 0.125, a.barba ? 0.262 : 0.235, false);
    if (a.miedoso) this.boca = boca;
  }

  /** Un arrecife en lugar de pelo: ramas, tubos y corales redondos repartidos por la cabeza. */
  private ponerCorales(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon) {
    const colores = [a.pelo, a.puntas ?? a.pelo, 0xff9ec4, 0xf2c14e, 0xb56bd6];
    const arriba = new THREE.Vector3(0, 1, 0);
    const rama = (padre: THREE.Object3D, largo: number, grosor: number, color: number) => {
      pon(padre, new THREE.CylinderGeometry(grosor * 0.8, grosor, largo, 8).translate(0, largo / 2, 0), color);
      pon(padre, new THREE.SphereGeometry(grosor * 1.05, 10, 8), color, 0, largo, 0);
    };
    // [dirección, tipo, tamaño, color]
    const arrecife: [[number, number, number], 'rama' | 'tubo' | 'bola', number, number][] = [
      [[0, 1, 0.15], 'rama', 1.15, 0], [[0.6, 1, 0], 'rama', 1, 2], [[-0.6, 1, 0], 'rama', 1, 1],
      [[1, 0.55, -0.1], 'rama', 0.9, 0], [[-1, 0.55, -0.1], 'rama', 0.9, 4], [[0, 0.9, -0.8], 'rama', 1.05, 3],
      [[0.6, 0.3, -1], 'rama', 0.9, 1], [[-0.6, 0.3, -1], 'rama', 0.9, 0], [[0, -0.1, -1], 'rama', 0.75, 2],
      [[0.35, 0.85, 0.65], 'tubo', 0.8, 3], [[-0.4, 0.85, 0.6], 'tubo', 0.75, 0], [[0.9, 0.05, -0.7], 'tubo', 0.75, 4],
      [[-0.9, 0.05, -0.7], 'tubo', 0.75, 3], [[0.3, 0.9, -0.5], 'bola', 1, 4], [[-0.35, 0.95, -0.4], 'bola', 1.1, 2],
      [[0, 0.75, 0.75], 'bola', 0.85, 1], [[0.8, 0.75, 0.3], 'bola', 0.85, 0], [[-0.8, 0.75, 0.3], 'bola', 0.85, 3],
      [[0.75, 0.3, -0.75], 'bola', 1, 2], [[-0.75, 0.3, -0.75], 'bola', 1, 1], [[0, 0.35, -1], 'bola', 1.1, 0],
    ];
    for (const [dir, tipo, tam, i] of arrecife) {
      const d = new THREE.Vector3(...dir).normalize();
      const g = new THREE.Group();
      g.position.set(d.x * 0.23, 0.25 + d.y * 0.25, d.z * 0.23);
      g.quaternion.setFromUnitVectors(arriba, d);
      g.scale.setScalar(tam);
      cabeza.add(g);
      const color = colores[i];
      if (tipo === 'bola') pon(g, new THREE.SphereGeometry(0.1, 14, 10), color);
      else if (tipo === 'tubo') {
        for (const [x, z, h] of [[0, 0, 0.2], [0.06, 0.02, 0.14], [-0.05, 0.04, 0.12]]) {
          pon(g, new THREE.CylinderGeometry(0.04, 0.028, h, 10).translate(0, h / 2, 0), color, x, 0, z);
          pon(g, new THREE.CylinderGeometry(0.027, 0.027, 0.01, 10), 0x5a2438, x, h + 0.002, z, false);
        }
      } else {
        rama(g, 0.2, 0.038, color);
        for (const [giro, inclina, y, largo] of [[0.4, 0.75, 0.08, 0.15], [2.6, 0.8, 0.11, 0.14], [4.5, 0.7, 0.14, 0.12]]) {
          const brazo = new THREE.Group();
          brazo.position.y = y;
          brazo.rotation.set(0, giro, inclina, 'YXZ');
          g.add(brazo);
          rama(brazo, largo, 0.027, color);
        }
      }
    }
    // Barba corta, también de coral
    for (let i = 0; i < 7; i++) {
      const an = (i - 3) * 0.32;
      pon(cabeza, new THREE.SphereGeometry(0.05, 10, 8), colores[i % 3], Math.sin(an) * 0.21, 0.045 + Math.abs(i - 3) * 0.018, Math.cos(an) * 0.2);
    }
  }

  /** Trapecio, foco, tomates, confeti y las entradas que se le caen. */
  private ponerCirco(pon: Pon, caja: Caja, bola: Bola) {
    pon(this.barra, new THREE.CylinderGeometry(0.04, 0.04, 1, 10).rotateZ(Math.PI / 2), 0xf2c14e);
    for (const s of [-1, 1]) pon(this.barra, new THREE.CylinderGeometry(0.018, 0.018, 9, 6), 0xf6ead8, 0.42 * s, 4.5);
    const luz = new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.35, 11, 32, 1, true).translate(0, 5.5, 0), luz);
    const charco = new THREE.Mesh(new THREE.CircleGeometry(1.35, 36).rotateX(-Math.PI / 2), luz);
    charco.position.y = 0.03;
    this.foco.add(cono, charco);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      pon(g, bola(0.2), 0xd93a2b).scale.y = 0.88;
      pon(g, new THREE.ConeGeometry(0.09, 0.07, 5), 0x4f9a3f, 0, 0.18);
      g.visible = false;
      this.tomates.add(g);
    }
    const colores = [0xf2c14e, 0xc8324f, 0x8fd8ff, 0xf6ead8, 0x7ed08a];
    for (let i = 0; i < 26; i++) {
      const m = pon(this.raiz, caja(0.09, 0.06, 0.012, 0.004), colores[i % 5], 0, 0, 0, false);
      this.confeti.push(m);
    }
    for (let i = 0; i < 4; i++) this.entradas.push(pon(this.raiz, caja(0.13, 0.07, 0.01, 0.004), 0xf0d9a0, 0, 0, 0, false));
  }

  /** Retales, pinzas del cinturón, la de la nariz y todo lo que se tiende. */
  private ponerColada(a: Personaje['aspecto'], cadera: THREE.Group, torso: THREE.Group, pon: Pon, caja: Caja) {
    const c = a.corpulencia;
    const tela = a.retales ?? [];
    [[-0.12, 0.4, 0.15], [0.1, 0.33, 0.19], [-0.07, 0.17, 0.2], [0.13, 0.12, 0.14]].forEach(([x, y, lado], i) => {
      pon(torso, caja(lado, lado, 0.03, 0.01), tela[i % tela.length], x * c, y, 0.15 * c, false).rotation.z = (i % 2 ? 0.15 : -0.12);
    });
    for (let i = 0; i < 7; i++) {
      const an = (i / 7) * Math.PI * 2 + 0.3;
      const parche = pon(cadera, caja(0.13, 0.13, 0.02, 0.008), tela[i % tela.length], Math.sin(an) * 0.29 * c, -0.07, Math.cos(an) * 0.29 * c, false);
      parche.rotation.set(-0.55, an, 0, 'YXZ');
      const g = new THREE.Group();
      g.position.set(Math.sin(an + 0.4) * 0.215 * c, 0.09, Math.cos(an + 0.4) * 0.175 * c);
      g.rotation.y = an + 0.4;
      g.scale.setScalar(0.15);
      cadera.add(g);
      ponerPinza(g, pon, caja, a.pinzaNariz!);
    }
    ponerPinza(this.pinza, pon, caja, a.pinzaNariz!);

    // Sábana de planear, sujeta con las dos manos
    const vela = new THREE.Group();
    vela.position.set(0, 1.85, 0);
    this.raiz.add(vela);
    this.vela = vela;
    const lona = new THREE.CylinderGeometry(0.75, 0.75, 1.1, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76).rotateZ(Math.PI / 2).rotateX(Math.PI / 2);
    const m = pon(vela, lona, 0xf6f1fe).material;
    for (const cara of [m].flat()) cara.side = THREE.DoubleSide;
    vela.visible = false;

    // Cuerda de tender con dos pinzas
    pon(this.tendedero, new THREE.CylinderGeometry(0.022, 0.022, 3.6, 8).rotateZ(Math.PI / 2), 0xf6ead8);
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(0.24 * s, -0.08, 0.06);
      g.scale.setScalar(0.38);
      this.tendedero.add(g);
      ponerPinza(g, pon, caja, a.pinzaNariz!);
    }

    for (let i = 0; i < 5; i++) {
      const geo = new THREE.BoxGeometry(1.5, 2, 0.05, 14, 6, 1);
      const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) p.setZ(v, p.getZ(v) + Math.sin(p.getX(v) * 5 + p.getY(v)) * 0.09);
      geo.computeVertexNormals();
      const g = new THREE.Group();
      pon(g, geo, [0xf6f1ff, 0x7fb6e0, 0xf3a5b5, 0xf6e3a0, 0xa9dcc3][i], 0, 1.05);
      g.visible = false;
      this.sabanas.add(g);
    }
  }

  /** Barriga de puf con mechones, y todo lo que se le ha pegado bajo la cama. */
  private ponerCuerpoMonstruo(a: Personaje['aspecto'], cadera: THREE.Group, torso: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    pon(cadera, bola(0.42), a.pantalon, 0, 0.0).scale.set(1.15, 0.62, 1);
    pon(torso, bola(0.5), a.torso, 0, 0.24).scale.set(1.12, 0.98, 0.95);
    pon(torso, bola(0.4), a.camiseta!, 0, 0.19, 0.13, false).scale.set(0.95, 0.98, 0.95);
    const arriba = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 46; i++) {
      const y = 0.8 - (i / 45) * 1.35;
      const an = i * 2.4;
      const radio = Math.sqrt(1 - y * y);
      const d = new THREE.Vector3(Math.sin(an) * radio, y, Math.cos(an) * radio);
      if (d.z > 0.45 && Math.abs(d.x) < 0.75) continue;
      const m = pon(torso, new THREE.ConeGeometry(0.075, 0.2, 7), i % 3 ? a.torso : a.pelo, d.x * 0.56, 0.24 + d.y * 0.49, d.z * 0.475);
      m.quaternion.setFromUnitVectors(arriba, new THREE.Vector3(d.x, d.y - 1.1, d.z).normalize());
    }
    // Lunas del pijama
    for (const [x, y, z, ry] of [[0.2, 0.0, 0.4, 0.4], [-0.2, -0.04, 0.4, -0.4], [0.45, 0.02, 0.12, 1.4], [-0.45, 0.02, 0.12, -1.4]]) {
      const luna = pon(cadera, new THREE.TorusGeometry(0.05, 0.018, 6, 14, Math.PI * 1.2), a.lunas!, x, y, z, false);
      luna.rotation.set(0, ry, 0.9);
    }
    // Lápiz, pieza de puzle y pelusas
    const lapiz = new THREE.Group();
    lapiz.position.set(0.36, 0.5, 0.33);
    lapiz.rotation.set(0.3, 0.6, 0.9);
    torso.add(lapiz);
    pon(lapiz, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), 0xe4572e);
    pon(lapiz, new THREE.ConeGeometry(0.022, 0.05, 6), 0xf6ead8, 0, 0.145);
    const pieza = new THREE.Group();
    pieza.position.set(-0.4, 0.42, 0.34);
    pieza.rotation.set(0, -0.8, 0.3);
    torso.add(pieza);
    pon(pieza, caja(0.13, 0.13, 0.03, 0.01), 0x8bc34a);
    pon(pieza, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12).rotateX(Math.PI / 2), 0x8bc34a, 0, 0.085);
    pon(pieza, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12).rotateX(Math.PI / 2), 0x8bc34a, 0.085, 0);
    for (const [x, y, z] of [[0.5, 0.15, 0.24], [-0.48, 0.08, 0.26], [-0.3, 0.6, 0.3]]) pon(torso, bola(0.055), 0xc9c4d4, x, y, z);
    // Manta diminuta y burbuja de ronquido
    const manta = new THREE.Group();
    manta.position.set(0, 0.16, 0.53);
    manta.rotation.x = -0.15;
    torso.add(manta);
    pon(manta, caja(0.52, 0.34, 0.05, 0.02), 0xd9506a);
    for (const x of [-0.13, 0.13]) pon(manta, caja(0.05, 0.345, 0.055, 0.01), 0xf6ead8, x, 0, 0, false);
    for (const y of [-0.09, 0.09]) pon(manta, caja(0.525, 0.04, 0.056, 0.01), 0xf6ead8, 0, y, 0, false);
    this.manta = manta;

    const aire = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.5, depthWrite: false });
    for (let i = 0; i < 6; i++) this.viento.add(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 28).rotateY(Math.PI / 2), aire));

    // Bajo el suelo: charco negro, tres ojos y la zarpa
    const charco = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x05030c }));
    charco.position.y = 0.03;
    this.bajoCama.add(charco);
    for (const [x, y] of [[-0.4, 0.3], [0, 0.42], [0.4, 0.3]]) {
      const ojo = new THREE.Group();
      ojo.position.set(x, y, 0.45);
      this.bajoCama.add(ojo);
      ojo.add(new THREE.Mesh(bola(0.17), new THREE.MeshBasicMaterial({ color: 0xffe27a })));
      const pupila = new THREE.Mesh(bola(0.07), new THREE.MeshBasicMaterial({ color: 0x14101c }));
      pupila.position.z = 0.13;
      ojo.add(pupila);
      this.ojosCama.push(ojo);
    }
    this.bajoCama.add(this.zarpa);
    pon(this.zarpa, new THREE.CapsuleGeometry(0.2, 0.9, 6, 14), a.torso, 0, 0.45);
    pon(this.zarpa, bola(0.36), a.pelo, 0, 1.15).scale.set(1.1, 0.9, 0.7);
    for (const x of [-0.26, 0, 0.26]) pon(this.zarpa, new THREE.ConeGeometry(0.075, 0.26, 10), 0xf6ead8, x, 1.5, 0.05).rotation.z = -x;
  }

  /** Paquete con lazo del que sale un guante de boxeo con muelle, y el rastro de baba. */
  private ponerPaquete(pon: Pon, caja: Caja, bola: Bola) {
    this.paquete.add(this.cajaPaquete);
    const cj = this.cajaPaquete;
    pon(cj, caja(0.62, 0.5, 0.6, 0.03), 0xc99a5e, 0, 0.25);
    pon(cj, caja(0.12, 0.51, 0.615, 0.01), 0xd6263a, 0, 0.25, 0, false);
    this.tapaPaquete.position.y = 0.5;
    cj.add(this.tapaPaquete);
    pon(this.tapaPaquete, caja(0.68, 0.09, 0.66, 0.025), 0xb98648, 0, 0.03);
    pon(this.tapaPaquete, caja(0.125, 0.1, 0.67, 0.01), 0xd6263a, 0, 0.03, 0, false);
    for (const s of [-1, 1]) {
      const lazo = pon(this.tapaPaquete, new THREE.TorusGeometry(0.1, 0.035, 8, 18), 0xd6263a, 0.11 * s, 0.14);
      lazo.scale.y = 0.65;
      lazo.rotation.z = 0.45 * s;
    }
    pon(this.tapaPaquete, bola(0.05), 0xd6263a, 0, 0.11);
    // El guante apunta a +x; la escala lo gira hacia la víctima.
    this.guante.position.y = 0.45;
    this.paquete.add(this.guante);
    for (let i = 0; i < 8; i++) pon(this.guante, new THREE.TorusGeometry(0.1, 0.022, 6, 16).rotateY(Math.PI / 2), 0xd5dae2, 0.1 + i * 0.1, 0.05 + i * 0.05, 0, false);
    pon(this.guante, bola(0.24), 0xd6263a, 1.05, 0.52).scale.set(1.15, 1, 0.9);
    pon(this.guante, bola(0.1), 0xd6263a, 1, 0.7, 0.1);
    pon(this.guante, new THREE.CylinderGeometry(0.15, 0.17, 0.14, 18).rotateZ(Math.PI / 2 + 0.45), 0xf6f1ea, 0.84, 0.42);
    const moco = new THREE.MeshPhongMaterial({ color: 0xb6e86a, specular: 0xffffff, shininess: 110, transparent: true, opacity: 0.6, depthWrite: false });
    for (const [x, radio] of [[0, 0.42], [-0.5, 0.33], [-0.95, 0.22]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(radio, 18, 10), moco);
      m.scale.y = 0.08;
      m.position.x = x;
      this.baba.add(m);
    }
  }

  /** Convierte la figura en un eco: translúcida y con luz propia. */
  hacerEco() {
    this.eco = true;
    for (const m of this.materiales) if (m instanceof THREE.MeshStandardMaterial) m.emissive.copy(m.color).multiplyScalar(0.95);
    this.raiz.traverse((o) => { o.castShadow = false; });
  }

  /** Cabeza abajo, girando sobre su centro. */
  private voltear(l: Luchador) {
    this.raiz.rotation.z += Math.PI;
    this.raiz.position.set(l.x, l.y + 1.8 * (this.ficha.aspecto.tamano ?? 1), 0);
  }

  private ponerLuego(a: Personaje['aspecto'], despertador: number, torso: THREE.Group, cabeza: THREE.Group, cadera: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const c = a.corpulencia;
    // Ojos a medio abrir y boca de «ya si eso»
    for (const s of [-1, 1]) {
      const parpado = pon(cabeza, new THREE.SphereGeometry(0.07, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), a.piel, 0.095 * s, 0.283, 0.217, false);
      parpado.scale.set(0.95, 0.95, 0.78);
      parpado.rotation.x = 0.12;
      pon(cabeza, caja(0.125, 0.012, 0.012, 0.004), 0x5a3a2a, 0.095 * s, 0.28, 0.272, false);
      pon(cabeza, new THREE.TorusGeometry(0.045, 0.006, 6, 14, Math.PI).rotateZ(Math.PI), 0xb07a5c, 0.095 * s, 0.218, 0.243, false);
    }
    pon(cabeza, caja(0.1, 0.016, 0.02, 0.006), 0x7a3f33, 0.02, 0.125, 0.252, false).rotation.z = 0.16;
    // Pelo de notas adhesivas: capas de papelitos levantados
    const tono = new THREE.Color(a.pelo);
    const claros = [a.pelo, tono.clone().lerp(new THREE.Color(0xffffff), 0.35).getHex(), tono.clone().multiplyScalar(0.86).getHex()];
    let n = 0;
    for (const [alto, cuantas, vuelo] of [[0.02, 11, 0.95], [0.35, 11, 0.75], [0.68, 8, 0.5], [0.93, 4, 0.25]]) {
      for (let i = 0; i < cuantas; i++) {
        const an = (i / cuantas) * Math.PI * 2 + alto * 2;
        const cara = Math.cos(an);
        if (cara > 0.5 && alto < 0.3) continue; // la cara, despejada
        const r = Math.sqrt(1 - alto * alto);
        const g = new THREE.Group();
        g.position.set(Math.sin(an) * r * 0.29, 0.3 + alto * 0.27, cara * r * 0.29 - 0.03);
        g.rotation.set(0, an, 0);
        cabeza.add(g);
        const m = pon(g, caja(0.165, 0.165, 0.014, 0.004), claros[n % 3], 0, 0.03, 0.03);
        m.rotation.set(-vuelo * 0.9 + (n % 4) * 0.13, 0, ((n * 1.7) % 1) * 0.7 - 0.35);
        for (const y of [0.035, 0, -0.035]) {
          const raya = new THREE.Mesh(caja(0.1, 0.01, 0.018, 0.002), renglon);
          raya.position.y = y;
          m.add(raya);
        }
        this.notasPelo.push({ m: g, z: n++ });
      }
    }
    // Sudadera enorme: vuelo por abajo, bolsillo de canguro y cordones
    const vuelo = new THREE.CylinderGeometry(0.235 * c, 0.285 * c, 0.3, 24, 1, true);
    pon(cadera, vuelo, a.torso, 0, 0.02).scale.z = 0.82;
    pon(cadera, new THREE.TorusGeometry(0.28 * c, 0.032, 8, 28).rotateX(Math.PI / 2), a.capucha ?? a.torso, 0, -0.13).scale.z = 0.82;
    pon(torso, caja(0.3 * c, 0.15, 0.05, 0.03), a.capucha ?? a.torso, 0, 0.13, 0.15 * c);
    for (const s of [-1, 1]) {
      const cordon = pon(torso, new THREE.CapsuleGeometry(0.011, s > 0 ? 0.2 : 0.12, 4, 8), 0xffffff, 0.07 * s, s > 0 ? 0.36 : 0.4, 0.175 * c, false);
      this.cordones.push(cordon);
    }
    // Zapatillas sin atar: cordones colgando a los lados
    this.atar = (rodilla) => {
      for (const s of [-1, 1]) {
        const lazo = pon(rodilla, new THREE.CapsuleGeometry(0.011, 0.13, 4, 8), 0xffffff, 0.09 * s, -0.33, 0.13, false);
        lazo.rotation.set(0.5, 0, 0.55 * s);
      }
      pon(rodilla, caja(0.13, 0.03, 0.04, 0.012), 0xffffff, 0, -0.3, 0.12, false);
    };
    // El despertador, de mochila, con sus dos tirantes
    const reloj = hacerDespertador(despertador);
    reloj.grupo.position.set(0, 0.3, -0.33 * c);
    reloj.grupo.scale.setScalar(0.98);
    torso.add(reloj.grupo);
    for (const s of [-1, 1]) pon(torso, new THREE.TorusGeometry(0.17, 0.028, 8, 18, Math.PI * 1.15).rotateY(Math.PI / 2), 0x2c2a3a, 0.16 * s * c, 0.36, 0, false).rotation.x = 0.4;
    this.relojEspalda = reloj;
    pon(torso, bola(0.03), 0xf2c14e, 0.16 * c, 0.3, 0.17 * c, false);
  }

  private dibujarLuego(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    const r = this.relojEspalda!;
    const echado = l.tumbado > 0 || celebra;
    r.grupo.visible = !echado && !l.plazo;
    r.minutos.rotation.z = -t * 0.8;
    r.horas.rotation.z = -t * 0.07 - 1;
    this.notasPelo.forEach(({ m, z }) => { m.rotation.x = Math.sin(t * 3.4 + z * 1.3) * 0.07 + Math.min(0.5, Math.abs(l.vx) * 0.03) * ((z % 3) / 3); });
    this.cordones.forEach((m, i) => { m.rotation.z = Math.sin(t * 4 + i) * 0.12 - l.vx * l.mira * 0.02; });
    const suave = 1 - Math.exp(-dt * 13);
    this.siesta += ((echado ? 1 : 0) - this.siesta) * suave;
    this.plancha += ((l.inflado && !l.enSuelo ? 1 : 0) - this.plancha) * suave;
    const k = this.siesta;
    const q = this.plancha;
    if (k + q < 0.01) return;
    // Boca arriba sobre el reloj, o en plancha al caer
    if (echado) this.raiz.rotation.set(0, l.mira * 1.2, 0);
    this.raiz.rotateX(-1.5 * k + 1.45 * q);
    this.raiz.position.x += l.mira * (0.9 * k - 0.8 * q);
    this.raiz.position.y += (celebra ? 1.2 : 1.08) * k + 0.5 * q + Math.sin(t * 2.4) * 0.02 * k;
  }

  private ponerChiripa(a: Personaje['aspecto'], trebol: number, torso: THREE.Group, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    // Gafas redondas torcidas
    const gafas = new THREE.Group();
    gafas.position.set(0, 0.262, 0.262);
    gafas.rotation.z = -0.2;
    cabeza.add(gafas);
    for (const s of [-1, 1]) {
      pon(gafas, new THREE.TorusGeometry(0.088, 0.014, 8, 26), 0x3a2a4a, 0.102 * s, 0, 0.01, false);
      pon(gafas, caja(0.02, 0.02, 0.24, 0.006), 0x3a2a4a, 0.2 * s, 0.01, -0.1, false).rotation.y = 0.25 * s;
    }
    pon(gafas, caja(0.05, 0.018, 0.02, 0.006), 0x3a2a4a, 0, 0.01, 0.03, false);
    pon(cabeza, new THREE.TorusGeometry(0.055, 0.014, 6, 16, Math.PI).rotateZ(Math.PI), 0x7a2f2f, 0, 0.137, 0.246, false);
    // Remolinos de pelo
    for (const [x, y, z, r] of [[-0.19, 0.38, 0.14, 0.075], [-0.07, 0.41, 0.2, 0.085], [0.06, 0.42, 0.195, 0.075], [0.18, 0.38, 0.14, 0.08], [-0.25, 0.3, 0.02, 0.065], [0.25, 0.3, 0.02, 0.065]]) pon(cabeza, bola(r), a.pelo, x, y, z);
    // Trébol de cuatro hojas: cada hoja, dos bolas y un pico
    const g = new THREE.Group();
    g.position.set(0, 0.5, 0);
    cabeza.add(g);
    pon(g, new THREE.CylinderGeometry(0.016, 0.022, 0.24, 8), trebol, 0, 0.11);
    const flor = new THREE.Group();
    flor.position.y = 0.33;
    flor.rotation.set(0.25, 0, 0);
    g.add(flor);
    for (let i = 0; i < 4; i++) {
      const hoja = new THREE.Group();
      hoja.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
      flor.add(hoja);
      for (const s of [-1, 1]) pon(hoja, bola(0.075), trebol, 0.046 * s, 0.135, 0).scale.z = 0.4;
      pon(hoja, new THREE.ConeGeometry(0.085, 0.13, 16).rotateZ(Math.PI), trebol, 0, 0.065, 0, false).scale.z = 0.35;
    }
    this.trebolCabeza = g;
    // Bolsillos del impermeable
    for (const s of [-1, 1]) pon(torso, caja(0.11, 0.09, 0.03, 0.012), a.capucha ?? a.torso, 0.12 * s, 0.1, 0.16, false);

    // Martes, mirando hacia +x
    const color = a.gato ?? 0x1c1a24;
    const m = this.gatoMartes;
    pon(m, bola(0.17), color, 0, 0.3).scale.set(1.45, 0.85, 0.8);
    const cara = new THREE.Group();
    cara.position.set(0.28, 0.45, 0);
    m.add(cara);
    pon(cara, bola(0.15), color).scale.set(0.95, 0.9, 1.05);
    for (const s of [-1, 1]) {
      pon(cara, new THREE.ConeGeometry(0.06, 0.13, 4), color, 0, 0.15, 0.085 * s);
      pon(cara, bola(0.042), 0xffd83a, 0.115, 0.03, 0.062 * s, false).scale.x = 0.6;
      pon(cara, caja(0.012, 0.055, 0.014, 0.004), 0x14101c, 0.142, 0.03, 0.064 * s, false);
      for (const y of [-0.03, -0.055]) pon(cara, caja(0.01, 0.006, 0.13, 0.002), 0xffffff, 0.115, y, 0.12 * s, false);
    }
    pon(cara, bola(0.018), 0xff8aa0, 0.145, -0.02, 0, false);
    pon(m, new THREE.TorusGeometry(0.105, 0.02, 8, 20).rotateY(Math.PI / 2), 0xd9483b, 0.19, 0.37).rotation.z = -0.5;
    pon(m, bola(0.032), 0xf2c14e, 0.27, 0.29);
    for (const [x, z] of [[0.15, 0.07], [0.15, -0.07], [-0.16, 0.07], [-0.16, -0.07]]) {
      const pata = new THREE.Group();
      pata.position.set(x, 0.24, z);
      m.add(pata);
      pon(pata, caja(0.06, 0.24, 0.06, 0.02), color, 0, -0.12);
      this.gatoPatas.push(pata);
    }
    let padre: THREE.Object3D = m;
    for (let i = 0; i < 5; i++) {
      const tramo = new THREE.Group();
      tramo.position.set(i ? 0 : -0.23, i ? 0.1 : 0.34, 0);
      padre.add(tramo);
      pon(tramo, caja(0.05, 0.13, 0.05, 0.02), color, 0, 0.05);
      this.gatoCola.push(tramo);
      padre = tramo;
    }
  }

  private dibujarChiripa(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    this.trebolCabeza!.rotation.set(-l.vx * l.mira * 0.05 + Math.sin(t * 3) * 0.08, Math.sin(t * 1.3) * 0.5, Math.sin(t * 2.3) * 0.12);
    if (celebra) {
      // Se aparta a recoger la moneda justo cuando cae el piano detrás
      const k = Math.min(1, Math.max(0, this.ganando - 0.3) / 0.7);
      this.raiz.position.x += l.mira * 1.9 * k * k * (3 - 2 * k);
    }
    const m = l.martes;
    let meta = l.x - l.mira * 1;
    let y = l.enSuelo ? l.y : this.gatoMartes.position.y;
    if (m && m.t < 1.2) {
      // Cruza por delante del rival
      const e = l.objetivo;
      const lado = Math.sign(m.x - l.x) || 1;
      meta = m.x + lado * (m.t / 1.2 - 0.5) * 6;
      y = e.y;
      this.gatoX = meta;
    }
    this.gatoX ??= meta;
    if (Math.abs(meta - this.gatoX) > 9) this.gatoX = meta;
    const falta = meta - this.gatoX;
    const corre = m && m.t < 1.2 ? 5 : Math.abs(falta) > 0.25 ? Math.min(7, Math.abs(falta) * 4) : 0;
    if (!(m && m.t < 1.2)) this.gatoX += Math.sign(falta) * Math.min(Math.abs(falta), corre * dt);
    const g = this.gatoMartes;
    g.visible = this.raiz.visible;
    g.position.set(this.gatoX, g.position.y + (y - g.position.y) * (1 - Math.exp(-dt * 12)), m && m.t < 1.2 ? 0.9 : 0.55);
    const dir = corre > 0 ? (m && m.t < 1.2 ? Math.sign(m.x - l.x) || 1 : Math.sign(falta)) : l.mira;
    const giro = dir > 0 ? -0.35 : Math.PI + 0.35;
    g.rotation.y += (giro - g.rotation.y) * (1 - Math.exp(-dt * 12));
    this.gatoPatas.forEach((p, i) => { p.rotation.z = corre > 0 ? Math.sin(t * 18 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 : 0; });
    this.gatoCola.forEach((c, i) => { c.rotation.z = (i ? 0.12 : 0.7) + Math.sin(t * 2.6 - i * 0.7) * 0.25; });
  }

  private ponerNovale(a: Personaje['aspecto'], corona: number, torso: THREE.Group, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    cabeza.scale.setScalar(1.22);
    if (a.gorro) {
      // Gorro de fiesta con lunares, pompón y goma
      const g = new THREE.Group();
      g.position.set(0.04, 0.6, 0);
      g.rotation.z = -0.16;
      cabeza.add(g);
      pon(g, new THREE.ConeGeometry(0.17, 0.42, 24), corona);
      pon(g, bola(0.065), 0xffe14d, 0, 0.23);
      for (let i = 0; i < 9; i++) {
        const h = -0.15 + (i % 3) * 0.1;
        const radio = 0.17 * (0.5 - h / 0.42);
        pon(g, bola(0.024), [0xffe14d, 0x59d8ff, 0xffffff][i % 3], Math.sin(i * 2.4) * radio, h, Math.cos(i * 2.4) * radio, false);
      }
      const colores = [0xffe14d, 0x59d8ff, 0xff4fa0, 0x8fe36a].map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      for (let i = 0; i < 22; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.03), colores[i % 4]);
        this.raiz.add(m);
        this.confetiFiesta.push(m);
      }
    } else {
      // Corona de cartón: tiras con pico, cinta adhesiva y joyas de cera
      for (let i = 0; i < 9; i++) {
        const an = (i / 9) * Math.PI * 2;
        const g = new THREE.Group();
        g.position.set(Math.sin(an) * 0.235, 0.45, Math.cos(an) * 0.235);
        g.rotation.y = an;
        cabeza.add(g);
        pon(g, caja(0.178, 0.13, 0.025, 0.008), corona);
        const pico = pon(g, new THREE.ConeGeometry(0.1, 0.17, 4).rotateY(Math.PI / 4), corona, 0, 0.14);
        pico.scale.z = 0.16;
        pon(g, bola(0.027), [0xff3b5c, 0x2f9bff, 0x4fd06a][i % 3], 0, 0.02, 0.012, false).scale.z = 0.5;
      }
    }
    // Rizos que asoman, cera detrás de la oreja y mella en los dientes
    for (const [x, y, z] of [[-0.2, 0.36, 0.13], [-0.1, 0.385, 0.2], [0.02, 0.39, 0.215], [0.13, 0.38, 0.185], [0.22, 0.35, 0.1], [-0.24, 0.3, 0], [0.24, 0.3, 0]]) pon(cabeza, bola(0.058), a.pelo, x, y, z);
    const cera = new THREE.Group();
    cera.position.set(-0.27, 0.32, 0.02);
    cera.rotation.set(1.25, 0, 0.1);
    cabeza.add(cera);
    pon(cera, new THREE.CylinderGeometry(0.026, 0.026, 0.22, 12), 0xff3b5c);
    pon(cera, new THREE.ConeGeometry(0.024, 0.06, 12), 0xff3b5c, 0, 0.14);
    pon(cabeza, caja(0.12, 0.045, 0.03, 0.014), 0xffffff, 0, 0.122, 0.243, false);
    pon(cabeza, caja(0.026, 0.047, 0.032, 0.004), 0x5a1f22, 0.018, 0.122, 0.244, false);
    // Medalla de chocolate
    pon(torso, new THREE.TorusGeometry(0.13, 0.012, 6, 20, Math.PI).rotateZ(Math.PI), 0xe8455a, 0, 0.48, 0.17, false);
    pon(torso, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24).rotateX(Math.PI / 2), 0xf2b632, 0, 0.31, 0.185);
    pon(torso, new THREE.CylinderGeometry(0.05, 0.05, 0.034, 5).rotateX(Math.PI / 2), 0xffe07a, 0, 0.31, 0.187, false);
    // Toalla de playa anudada
    const [fondo, raya] = a.toalla ?? [0x35b8c9, 0xffffff];
    const el = document.createElement('canvas');
    el.width = 64;
    el.height = 128;
    const c = el.getContext('2d')!;
    const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    c.fillStyle = css(fondo);
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = css(raya);
    for (const y of [18, 46, 74, 102]) c.fillRect(0, y, 64, 11);
    for (let x = 0; x < 64; x += 8) c.fillRect(x, 122, 4, 6);
    const t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.SRGBColorSpace;
    this.texturas.push(t);
    const tela = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide });
    this.materiales.push(tela);
    this.toallaCapa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 6, 10), tela);
    this.toallaCapa.castShadow = true;
    this.toallaCapa.frustumCulled = false;
    torso.add(this.toallaCapa);
    pon(torso, new THREE.TorusGeometry(0.15, 0.04, 8, 22).rotateX(Math.PI / 2), fondo, 0, 0.51);
    pon(torso, bola(0.055), fondo, 0, 0.49, 0.16);
  }

  private dibujarNovale(l: Luchador, celebra: boolean) {
    const t = this.tiempo;
    const vuela = Math.max(-0.1, Math.min(1, (l.vx * l.mira) / 5)) + (l.enSuelo ? 0 : 0.35);
    const pos = this.toallaCapa!.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 7) / 6 - 0.5;
      const s = Math.floor(i / 7) / 10;
      const onda = Math.sin(t * 7 - s * 5 + u * 3) * 0.05 * s * (1 + vuela);
      pos.setXYZ(i, u * (0.34 + s * 0.28), 0.52 - s * 0.72 * (1 - vuela * 0.35), -0.17 - s * (0.1 + vuela * 0.55) - onda - Math.cos(u * 9) * 0.025 * s);
    }
    pos.needsUpdate = true;
    this.toallaCapa!.geometry.computeVertexNormals();
    this.confetiFiesta.forEach((m, i) => {
      const f = (t * (0.25 + (i % 5) * 0.05) + i * 0.17) % 1;
      const an = i * 2.4 + t * 0.6;
      m.position.set(Math.cos(an) * (0.35 + (i % 4) * 0.13), 2.5 - f * 2.4, Math.sin(an) * 0.45);
      m.rotation.set(t * 5 + i, t * 3 + i * 2, 0);
    });
    if (celebra) this.raiz.position.y += Math.abs(Math.sin(t * 8)) * 0.35;
  }

  private ponerMota(a: Personaje['aspecto'], luz: number, torso: THREE.Group, cabeza: THREE.Group, pon: Pon, bola: Bola) {
    // Cabezona, con ojos enormes, negros y con una galaxia; párpados a medio caer
    cabeza.scale.setScalar(1.3);
    const galaxia = [0xb58cff, 0x6fd0ff].map((color) => new THREE.MeshBasicMaterial({ color }));
    pon(cabeza, bola(0.024), a.piel, 0, 0.175, 0.255, false);
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.05), a.piel, 0.25 * s, 0.2, 0);
      const ojo = new THREE.Group();
      ojo.position.set(0.108 * s, 0.215, 0.2);
      ojo.rotation.y = 0.42 * s;
      cabeza.add(ojo);
      pon(ojo, bola(0.074), a.ojos ?? 0x0a0814, 0, 0, 0, false).scale.set(1, 1.15, 0.6);
      for (const [n, radio] of [[0, 0.036], [1, 0.02]]) {
        const g = new THREE.Mesh(new THREE.TorusGeometry(radio, 0.006, 6, 20, 4.6), galaxia[n]);
        g.position.set(0, -0.018, 0.045);
        g.rotation.z = n * 2.4;
        ojo.add(g);
      }
      const brillo = new THREE.Mesh(bola(0.017), blancoOjo);
      brillo.position.set(0.026, 0.012, 0.044);
      ojo.add(brillo);
      // Párpado del color de la piel, con la pestaña en el borde
      const parpado = pon(ojo, new THREE.SphereGeometry(0.083, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), a.piel, 0, 0.022, 0, false);
      parpado.scale.set(1.04, 1, 0.66);
      parpado.rotation.set(0.16, 0, -0.32 * s);
      const pestana = pon(ojo, new THREE.TorusGeometry(0.083, 0.0075, 6, 22, Math.PI).rotateX(Math.PI / 2), 0x2a1f3a, 0, 0.022, 0, false);
      pestana.scale.set(1.04, 1, 0.7);
      pestana.rotation.set(Math.PI + 0.16, 0, -0.32 * s);
      pon(cabeza, bola(0.045), a.mofletes ?? a.piel, 0.165 * s, 0.115, 0.185, false).scale.z = 0.4;
    }
    // Flequillo y bostezo pequeño
    for (const [x, y, z, radio] of [[-0.17, 0.375, 0.155, 0.075], [-0.06, 0.41, 0.2, 0.085], [0.07, 0.4, 0.205, 0.08], [0.175, 0.37, 0.15, 0.075], [-0.24, 0.33, 0.04, 0.07], [0.24, 0.33, 0.04, 0.07]]) pon(cabeza, bola(radio), a.pelo, x, y, z).scale.z = 0.7;
    pon(cabeza, bola(0.026), 0x7a2f3f, 0, 0.09, 0.225, false).scale.set(0.9, 1.15, 0.4);
    // Cuello y botones del pijama
    pon(torso, new THREE.TorusGeometry(0.13, 0.035, 8, 22).rotateX(Math.PI / 2), 0xf3e6c8, 0, 0.51);
    for (const y of [0.1, 0.25, 0.4]) pon(torso, bola(0.022), 0xf3e6c8, 0, y, 0.155, false);
    const estrella = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.02 + (i % 3) * 0.009), estrella);
      torso.add(m);
      this.estrellasRopa.push(m);
    }
    const plata = new THREE.MeshStandardMaterial({ color: a.pelo, roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide });
    this.materiales.push(plata);
    for (let i = 0; i < 16; i++) {
      const tira = new Tira(plata, 9, 0.17, i * 1.3);
      tira.malla.castShadow = true;
      cabeza.add(tira.malla);
      this.pelo.push({ tira, an: i * 2.4 });
    }

    // Miga
    const negro = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    this.miga.add(negro);
    for (const [radio, grueso, opaco, inclina] of [[0.3, 0.035, 1, 1.25], [0.37, 0.022, 0.75, 1.25], [0.235, 0.016, 0.95, 0], [0.45, 0.012, 0.4, 1.25]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(radio, grueso, 8, 44).scale(1, 1, 0.35), new THREE.MeshBasicMaterial({ color: luz, transparent: true, opacity: opaco, depthWrite: false }));
      m.rotation.x = inclina;
      this.miga.add(m);
      this.anilloMiga.push(m);
    }
    this.cordel = new Tira(new THREE.MeshBasicMaterial({ color: 0xfff3d0, side: THREE.DoubleSide }), 10, 0.022, 0);
    this.hilo.add(this.cordel.malla);
  }

  private dibujarMota(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    this.estrellasRopa.forEach((m, i) => {
      // Cruzan el pijama despacio, por delante y por detrás
      m.position.set((((i * 0.37 + t * (0.05 + (i % 3) * 0.02)) % 1) - 0.5) * 0.4, 0.05 + ((i * 0.137) % 0.43), i % 4 ? 0.155 : -0.155);
      m.scale.set(0.8 + Math.sin(t * 5 + i) * 0.45, 0.8 + Math.sin(t * 5 + i) * 0.45, 0.3);
    });
    for (const { tira, an } of this.pelo) {
      const r = 0.05 + (an % 1) * 0.17;
      const largo = 0.42 + (an % 0.7) * 0.4;
      tira.puntos.forEach((p, n) => {
        const s = n / (tira.puntos.length - 1);
        const onda = Math.sin(t * 2.2 + an - s * 3.5) * s;
        p.set(Math.sin(an) * r * (1 + s * 0.9) + onda * 0.15, 0.42 - r * 0.5 + s * largo, Math.cos(an) * r * (1 + s * 0.7) - 0.03 - s * Math.max(-0.1, Math.min(0.45, l.vx * l.mira * 0.06)));
      });
      tira.doblar(0.6);
    }
    const duerme = celebra && t - this.ganaDesde > 0.3;
    if (duerme) {
      // Tumbada en el aire con Miga de almohada
      this.raiz.rotation.set(0, 0, 0);
      this.raiz.rotateZ(Math.PI / 2 * l.mira);
      this.raiz.rotateY(l.mira * 0.9);
      this.raiz.position.set(l.x + l.mira * 0.6, l.y + 1 + Math.sin(t * 2) * 0.08, 0.1);
    } else if (l.volando && !l.volteado) {
      this.raiz.rotateX(Math.min(0.7, Math.abs(l.vx) * 0.09));
      this.raiz.position.y += Math.sin(t * 5) * 0.04;
    }
    const f = l.festin;
    this.miga.visible = this.raiz.visible;
    const meta = new THREE.Vector3(l.x - l.mira * 0.55, l.y + 1.95 + Math.sin(t * 2.3) * 0.08, -0.1);
    let tam = 1;
    if (duerme) meta.set(l.x - l.mira * 0.72, l.y + 0.82 + Math.sin(t * 2) * 0.08, 0.05);
    else if (f) {
      meta.set(l.x, l.y + 3.5, -0.3);
      tam = f.fase === 'aspira' ? 1 + Math.min(1, f.t / 0.8) * 6 : 7 + Math.abs(Math.sin(f.t * 8)) * 1.1;
    } else if (l.estado === 'poder' || l.volteo) tam = 1.7;
    const k = 1 - Math.exp(-dt * (f ? 14 : 9));
    if (this.miga.position.distanceTo(meta) > 6) this.miga.position.copy(meta);
    this.miga.position.lerp(meta, k);
    this.miga.scale.setScalar(this.miga.scale.x + (tam - this.miga.scale.x) * k);
    this.anilloMiga.forEach((m, i) => {
      m.rotation.z = t * (2 + i);
      m.scale.setScalar(1 + Math.sin(t * 6 + i * 1.7) * 0.04);
    });
    this.hilo.visible = this.raiz.visible && !f && !duerme;
    const mano = this.partes.codoI.localToWorld(new THREE.Vector3(0, -0.34, 0));
    this.cordel!.puntos.forEach((p, n) => {
      const s = n / 9;
      p.lerpVectors(mano, this.miga.position, s);
      p.x += Math.sin(s * Math.PI) * 0.08 * Math.sin(t * 2);
    });
    this.cordel!.doblar(0);
  }

  private ponerPunto(a: Personaje['aspecto'], torso: THREE.Group, cabeza: THREE.Group, pon: Pon, bola: Bola) {
    const blanco = new THREE.MeshBasicMaterial({ color: a.puntas ?? 0xffffff });
    this.punto = new THREE.Group();
    this.punto.position.set(0, 0.25, 0.27);
    cabeza.add(this.punto);
    this.punto.add(new THREE.Mesh(bola(0.085).scale(1, 1, 0.35), blanco));
    this.aspa = new THREE.Group();
    this.aspa.position.copy(this.punto.position);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.03), blanco);
      m.rotation.z = 0.78 * s;
      this.aspa.add(m);
    }
    cabeza.add(this.aspa);
    pon(torso, new THREE.ConeGeometry(0.3, 0.2, 4, 1, true).rotateY(Math.PI / 4), a.torso, 0, 0.53);
    // Capa: 7 × 13 píxeles que se van desprendiendo por abajo
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.088, 0.088, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }), 91);
    const c = new THREE.Color();
    for (let i = 0; i < 91; i++) m.setColorAt(i, i % 13 > 7 && i % 5 === 0 ? c.setHex([0xff2a4a, 0x2affa0, 0x3a6bff][i % 3]) : c.setHex(a.torso).lerp(new THREE.Color(0x3a3a4a), (i % 4) * 0.12));
    m.frustumCulled = false;
    m.castShadow = true;
    torso.add(m);
    this.capaPixeles = m;
  }

  private dibujarPunto(l: Luchador) {
    const t = this.tiempo;
    if (!this.parpadeo.length) {
      // El contorno de tinta pasa a ser de tres colores que tiemblan, como una tele mal sintonizada
      this.parpadeo = [0xff2a4a, 0x2affa0, 0x3a6bff].map((color) => {
        const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
        m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.017;'); };
        m.customProgramCacheKey = () => 'parpadeo';
        return m;
      });
      this.bordes.forEach((b, i) => { b.material = this.parpadeo[i % 3]; });
    }
    const paso = Math.floor(t * 9);
    this.parpadeo.forEach((m, i) => m.color.setHex([0xff2a4a, 0x2affa0, 0x3a6bff, 0xffffff][(paso * 7 + i * (1 + (paso % 2))) % (paso % 11 === 0 ? 4 : 3)]));
    if (paso % 13 === 0) this.raiz.position.x += Math.sin(t * 90) * 0.05;
    const mal = l.estado === 'aturdido' || l.estado === 'ko' || l.renace > 0;
    this.aspa!.visible = mal;
    this.punto!.visible = !mal;
    const [sx, sy] = l.estado === 'punetazo' || l.estado === 'patada' ? [1.9, 0.45] : l.bloqueando ? [0.5, 1.7] : l.estado === 'poder' ? [1.6, 1.6] : Math.sin(t * 1.7) > 0.97 ? [1.2, 0.1] : [1, 1];
    this.punto!.scale.set(sx, sy, 1);
    this.barraRobada!.visible = l.estado === 'punetazo';
    const m = new THREE.Matrix4();
    const corre = Math.max(-0.2, Math.min(1, (l.vx * l.mira) / 6));
    for (let i = 0; i < 91; i++) {
      const col = Math.floor(i / 13);
      const fila = i % 13;
      const s = fila / 12;
      // Los de abajo se sueltan, caen y vuelven a su sitio
      const suelto = fila > 8 && (i * 7) % 3 === 0 ? (t * 0.55 + i * 0.37) % 1 : 0;
      const tam = 1 - suelto;
      m.makeScale(tam, tam, tam);
      m.setPosition((col - 3) * 0.092 * (1 + s * 0.35), 0.5 - fila * 0.092 * (1 - Math.max(0, corre) * 0.35) - suelto * 0.7, -0.2 - s * (0.12 + corre * 0.65) - Math.sin(t * 4 - s * 4 + col * 0.4) * 0.04 * s);
      this.capaPixeles!.setMatrixAt(i, m);
    }
    this.capaPixeles!.instanceMatrix.needsUpdate = true;
  }

  private rotulo(texto: string, ancho: number, alto: number, letra: string, fondo: string | null, cuerpo: number) {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    const c = lienzo.getContext('2d')!;
    if (fondo) {
      c.fillStyle = fondo;
      c.fillRect(0, 0, ancho, alto);
    }
    c.fillStyle = letra;
    c.font = `900 ${cuerpo}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    texto.split('\n').forEach((t, i, todas) => c.fillText(t, ancho / 2, alto / 2 + (i - (todas.length - 1) / 2) * cuerpo));
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    this.texturas.push(t);
    return t;
  }

  private ponerPortazo(a: Personaje['aspecto'], puerta: { madera: number; luz: number }, torso: THREE.Group, cabeza: THREE.Group, cadera: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const oro = a.botones ?? 0xf2c14e;
    // Pelo: corto por los lados y un mechón largo sobre un ojo
    const mecha = (de: number[], a2: number[], radio: number) => {
      const p = new THREE.Vector3(...de);
      const d = new THREE.Vector3(...a2).sub(p);
      const m = pon(cabeza, new THREE.ConeGeometry(radio, d.length(), 12).translate(0, d.length() / 2, 0).scale(1, 1, 0.55), a.pelo, p.x, p.y, p.z);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    };
    pon(cabeza, bola(0.2), a.pelo, 0, 0.47, 0.03).scale.set(1.05, 0.62, 1);
    mecha([-0.06, 0.53, 0.14], [0.235, 0.22, 0.235], 0.085);
    mecha([-0.02, 0.55, 0.1], [0.285, 0.3, 0.13], 0.09);
    mecha([-0.08, 0.53, 0.14], [0.1, 0.39, 0.3], 0.07);
    mecha([-0.1, 0.5, 0.1], [-0.27, 0.36, 0.13], 0.07);
    for (const [x, z] of [[-0.12, -0.2], [0, -0.24], [0.12, -0.2]]) mecha([x, 0.42, z * 0.7], [x * 1.2, 0.12, z * 1.25], 0.08);
    const boca = pon(cabeza, new THREE.TorusGeometry(0.075, 0.011, 6, 18, Math.PI * 0.7), 0x5a1a2c, 0.02, 0.17, 0.236, false);
    boca.rotation.z = Math.PI * 1.22;
    // Chaqueta: doble fila de botones, charreteras y cuello alto
    for (const s of [-1, 1]) {
      for (const y of [0.13, 0.26, 0.39]) pon(torso, bola(0.026), oro, 0.085 * s, y, 0.145, false);
      pon(torso, caja(0.16, 0.035, 0.18, 0.015), oro, 0.22 * s, 0.51, 0);
    }
    pon(torso, new THREE.CylinderGeometry(0.15, 0.17, 0.09, 20), a.torso, 0, 0.55);
    pon(torso, new THREE.CylinderGeometry(0.156, 0.156, 0.02, 20), oro, 0, 0.59, 0, false);

    const manojo = new THREE.Group();
    manojo.position.set(0.24, -0.02, 0.12);
    cadera.add(manojo);
    pon(manojo, new THREE.TorusGeometry(0.07, 0.013, 8, 22), oro, 0, -0.05);
    for (let i = 0; i < 5; i++) {
      const g = ponerLlave(manojo, pon, caja, 0.13 + (i % 2) * 0.04);
      g.position.set((i - 2) * 0.028, -0.1, 0.01 * (i % 2));
      this.llaves.push(g);
    }

    const numero = this.rotulo('13', 96, 64, '#f2c14e', null, 58);
    const nueva = (padre: THREE.Object3D) => ponerPuerta(padre, pon, caja, puerta.madera, puerta.luz, numero);
    this.puertaEspalda = nueva(torso);
    this.puertaEspalda.g.scale.set(0.5, 0.5, 0.6);
    this.puertaEspalda.g.position.set(0, -0.32, -0.3);
    this.puertaEspalda.g.rotation.set(0.06, Math.PI, 0.1);
    this.puertaEspalda.fuga.children.at(-1)!.visible = false; // sin charco de luz: no toca el suelo
    for (let i = 0; i < 5; i++) this.puertas.push(nueva(this.portal));
    this.cartel = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshBasicMaterial({ map: this.rotulo('NO\nMOLESTAR', 224, 160, '#ffffff', '#c22a3d', 40) }));
    this.cartel.position.set(0.5, 0.82, 0.09);
    this.cartel.rotation.z = -0.08;
    this.puertas[0].hoja.add(this.cartel);
  }

  private dibujarPortazo(l: Luchador, celebra: boolean) {
    const t = this.tiempo;
    const h = l.hab;
    this.llaves.forEach((g, i) => { g.rotation.z = Math.sin(t * 9 + i) * (0.1 + Math.min(0.5, Math.abs(l.vx) * 0.06)); });
    this.llavesPuno!.visible = l.estado === 'punetazo';
    const f = celebra ? t - this.ganaDesde : 0;
    this.puertaEspalda!.g.visible = !l.puerta && !h && !l.umbral && f < 0.9;
    this.puertaEspalda!.fuga.visible = Math.sin(t * 3) > -0.6;
    for (const p of this.puertas) p.g.visible = false;
    this.cartel!.visible = f > 1.75;
    const ver = (i: number, x: number, y: number, z: number, abre: number, escala = 1, fuga = true) => {
      const p = this.puertas[i];
      p.g.visible = escala > 0.02;
      p.g.position.set(x, y, z);
      p.g.rotation.set(0, 0, 0);
      p.g.scale.setScalar(Math.max(0.02, escala));
      p.hoja.rotation.y = -abre;
      p.fuga.visible = fuga;
      return p;
    };
    const sale = (q: number) => Math.min(1, q * 6);
    if (f > 0.9) {
      // Abre, se mete dentro y cierra con el cartel puesto
      const x = l.x - l.mira * 0.2;
      const abre = f < 1.15 ? (f - 0.9) * 7.5 : f < 1.6 ? 1.9 : Math.max(0, 1.9 - (f - 1.6) * 13);
      ver(0, x, l.y, -0.55, abre, sale(f - 0.9));
      const dentro = Math.min(1, Math.max(0, (f - 1.15) / 0.45));
      this.raiz.position.z = -dentro * 0.7;
      this.raiz.position.x = l.x + (x - l.x) * dentro;
      this.raiz.rotation.y = Math.PI * Math.min(1, dentro * 3);
      this.raiz.scale.setScalar((1 - dentro * 0.3) * (this.ficha.aspecto.tamano ?? 1));
      this.raiz.visible = dentro < 1;
      return;
    }
    if (h) {
      h.puertas.forEach((p, i) => {
        if (h.fase === 'busca') {
          const d = ver(i, p.x, p.y, -0.35, 0, sale(h.t - i * 0.06), i === h.suya && h.t > 0.5 && Math.sin(t * 9) > -0.75);
          d.g.rotation.z = h.t > 0.5 ? Math.sin(t * 38 + i * 2) * 0.012 : 0;
          return;
        }
        // Lluvia: se abren todas y van volando de una en una hacia quien ha fallado
        const orden = (i - h.suya + 4) % 5; // la suya, la última
        const q = h.t / RITMO_PORTAZOS - orden;
        if (orden === 4 || q < 0) ver(i, p.x, p.y, -0.35, Math.min(1.9, h.t * 12));
        else if (q < 1.7) {
          const k = Math.min(1, q);
          const lado = orden % 2 ? 1 : -1;
          const d = ver(i, p.x + (h.victima.x + lado * 0.75 - p.x) * k, p.y + (h.victima.y - p.y) * k + Math.sin(k * Math.PI) * 0.7, 0.25 * k, 1.9 * (1 - k));
          d.g.rotation.y = -lado * k * 0.9;
          d.g.rotation.z = (1 - k) * lado * 0.5;
        }
      });
      return;
    }
    if (l.puerta) {
      const p = l.puerta;
      const abre = p.abre === null ? 0 : p.abre < 0.08 ? p.abre * 25 : Math.max(0, 2 - Math.max(0, p.abre - 0.25) * 9);
      const d = ver(0, p.x, p.y, -0.35, abre, p.abre === null ? sale(p.t) : Math.min(1, (0.55 - p.abre) * 7), true);
      if (p.abre === null && DURA_PUERTA - p.t < 1.5) d.g.rotation.z = Math.sin(t * 40) * 0.03;
    }
    if (l.umbral) {
      const u = l.umbral;
      const e = Math.min(1, (0.5 - u.t) * 6) * 0.95;
      ver(1, u.x, u.y - 0.1, -0.3, Math.max(0, 1.9 - u.t * 12), e);
      ver(2, u.x, u.y + 1.5, -0.3, u.t < 0.08 ? 0 : 1.9, e * sale(u.t + 0.05));
    }
  }

  private ponerBis(a: Personaje['aspecto'], luz: number, torso: THREE.Group, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const oscuro = 0x1a1d2c;
    this.luzRopa = new THREE.MeshBasicMaterial({ color: luz });
    this.luzRopa.userData.luz = new THREE.Color(luz);
    const raya = (w: number, h: number, x: number, y: number, z: number, giro = 0) => {
      const m = new THREE.Mesh(caja(w, h, 0.02, 0.008), this.luzRopa!);
      m.position.set(x, y, z);
      m.rotation.z = giro;
      torso.add(m);
    };
    for (const s of [-1, 1]) {
      raya(0.025, 0.42, 0.115 * s, 0.27, 0.145);
      raya(0.025, 0.2, 0.18 * s, 0.4, 0.145, 0.7 * s);
      raya(0.025, 0.42, 0.13 * s, 0.27, -0.145);
      // Cuello subido
      pon(torso, caja(0.05, 0.17, 0.24, 0.02), a.torso, 0.18 * s, 0.56, -0.03).rotation.z = -0.25 * s;
    }
    pon(torso, caja(0.34, 0.2, 0.05, 0.02), a.torso, 0, 0.57, -0.15).rotation.x = 0.2;

    // Ceja partida y media sonrisa
    pon(cabeza, caja(0.02, 0.05, 0.045, 0.004), a.piel, 0.125, 0.361, 0.233, false).rotation.z = 0.5;
    const boca = pon(cabeza, new THREE.TorusGeometry(0.06, 0.011, 6, 16, Math.PI * 0.6), 0x4a2018, 0.015, 0.165, 0.238, false);
    boca.rotation.z = Math.PI * 1.32;

    // Casete, con las dos ruedas a la vista y un piloto
    const k = new THREE.Group();
    k.position.set(0, 0.27, 0.17);
    torso.add(k);
    pon(k, caja(0.25, 0.17, 0.05, 0.015), 0xe9e4dc);
    pon(k, caja(0.2, 0.075, 0.02, 0.008), oscuro, 0, 0.012, 0.022, false);
    pon(k, caja(0.14, 0.03, 0.02, 0.005), luz, 0, -0.06, 0.02, false);
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(0.055 * s, 0.012, 0.036);
      k.add(g);
      pon(g, new THREE.CylinderGeometry(0.031, 0.031, 0.01, 16).rotateX(Math.PI / 2), 0xffffff, 0, 0, 0, false);
      for (const giro of [0, Math.PI / 2]) pon(g, caja(0.055, 0.012, 0.012, 0.003), oscuro, 0, 0, 0.004, false).rotation.z = giro;
      this.ruedas.push(g);
    }
    this.piloto = new THREE.MeshBasicMaterial({ color: 0x4a2020 });
    const p = new THREE.Mesh(bola(0.016), this.piloto);
    p.position.set(0.095, 0.065, 0.03);
    k.add(p);

    // Cascos: al cuello, y a las orejas al celebrar
    this.cascos = new THREE.Group();
    cabeza.add(this.cascos);
    pon(this.cascos, new THREE.TorusGeometry(0.3, 0.025, 8, 24, Math.PI), oscuro);
    for (const s of [-1, 1]) {
      pon(this.cascos, new THREE.CylinderGeometry(0.095, 0.095, 0.08, 20).rotateZ(Math.PI / 2), oscuro, 0.29 * s, -0.02);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20).rotateY(Math.PI / 2), this.luzRopa);
      aro.position.set(0.335 * s, -0.02, 0);
      this.cascos.add(aro);
    }

    const brillo = new THREE.MeshStandardMaterial({ color: a.pelo, roughness: 0.22, metalness: 0.35, side: THREE.DoubleSide });
    this.materiales.push(brillo);
    const tira = (x: number, y: number, z: number, largo: number) => {
      const t = new Tira(brillo, 14, 0.13, this.melena.length * 1.1);
      t.malla.castShadow = true;
      cabeza.add(t.malla);
      this.melena.push({ tira: t, raiz: new THREE.Vector3(x, y, z), largo });
    };
    for (let i = 0; i < 9; i++) {
      const an = (i / 8 - 0.5) * 2.9;
      tira(Math.sin(an) * 0.24, 0.42 - Math.abs(Math.sin(an)) * 0.06, -Math.cos(an) * 0.2 - 0.03, 0.72 + (i % 3) * 0.13);
    }
    for (const x of [-0.1, 0, 0.09]) tira(x, 0.55, -0.12, 0.95);
    pon(cabeza, caja(0.09, 0.2, 0.04, 0.018), a.pelo, -0.13, 0.44, 0.2).rotation.set(-0.35, 0, -0.75);
    pon(cabeza, caja(0.08, 0.17, 0.04, 0.018), a.pelo, -0.03, 0.48, 0.22).rotation.set(-0.45, 0, -0.95);

    const aire = new THREE.MeshBasicMaterial({ color: luz, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
    for (const ancho of [0.16, 0.1]) {
      const t = new Tira(aire, 14, ancho, null);
      this.estelas.push(t);
      this.estela.add(t.malla);
    }
    this.estela.visible = false;
  }

  /** Mientras choca la mano con su eco, justo al ganar. */
  get chocando() {
    return this.tiempo - this.ganaDesde < 1.05;
  }

  private dibujarBis(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    const graba = l.cinta !== null && !l.cinta.lista;
    const activo = this.eco || l.cinta !== null || l.eco !== null || l.rebobina !== null || l.patadas.length > 0;
    const base = this.luzRopa!.userData.luz as THREE.Color;
    this.luzRopa!.color.copy(base).multiplyScalar(activo ? 1 + Math.sin(t * 12) * 0.15 : 0.7);
    this.piloto!.color.setHex(graba && Math.sin(t * 14) > -0.3 ? 0xff2a2a : l.cinta?.lista ? 0x5cff7a : 0x4a2020);
    const giro = l.rebobina ? 26 : graba || l.eco || this.eco ? -9 : -1.6;
    for (const r of this.ruedas) r.rotation.z += giro * dt;

    const puestos = celebra && !this.chocando;
    const c = this.cascos!;
    const k = 1 - Math.exp(-dt * 12);
    c.position.y += ((puestos ? 0.28 : 0.0) - c.position.y) * k;
    c.position.z += ((puestos ? 0 : 0.03) - c.position.z) * k;
    c.rotation.x += ((puestos ? 0 : -1.75) - c.rotation.x) * k;

    // La melena se va hacia atrás con la carrera y sube al caer.
    const corre = Math.max(-0.25, Math.min(1, (l.vx * l.mira) / 6));
    for (const [i, { tira, raiz, largo }] of this.melena.entries()) {
      tira.puntos.forEach((p, n) => {
        const s = n / (tira.puntos.length - 1);
        const onda = Math.sin(t * (4 + corre * 5) - s * 5 + i * 1.3) * s;
        const estira = largo * (1 + Math.max(0, corre) * 0.35);
        p.set(
          raiz.x * (1 + s * 0.35) + onda * 0.05,
          raiz.y + Math.sin(Math.min(1, s * 2.4) * Math.PI) * 0.07 - s * estira * (0.85 - Math.max(0, corre) * 0.55) - Math.max(-9, Math.min(9, l.vy)) * 0.035 * s + onda * 0.04,
          raiz.z - s * (0.16 + estira * Math.max(-0.2, corre) * 0.85) - Math.sin(Math.min(1, s * 2) * Math.PI) * 0.05,
        );
      });
      tira.doblar(0.25);
    }

    if (l.estado === 'patada') {
      // Patada giratoria: una vuelta entera que acaba justo al pegar
      const a = ATAQUES.patada;
      const f = Math.min(1, l.t / (a.inicio + a.activo * 0.4));
      this.raiz.rotation.y -= l.mira * (1 - f * f) * Math.PI * 2;
    }
    if (celebra && this.chocando) this.raiz.rotation.y = l.mira * 1.15;
    if (puestos) {
      this.raiz.position.x += l.mira * (t - this.ganaDesde - 1.05) * 0.45;
      this.raiz.position.y += Math.abs(Math.sin(t * 7)) * 0.05;
      this.raiz.rotation.y = l.mira * (0.5 + Math.sin(t * 3.5) * 0.35);
    }

    const rapido = Math.hypot(l.vx, l.vy) > 3.5 && l.estado !== 'ko' && !celebra && !l.rebobina;
    const salto = Math.abs(l.x - this.estelas[0].puntos[0].x) > 2;
    this.estelas.forEach((e, n) => {
      const alto = l.y + (n ? 0.45 : 1.05);
      if (!this.estela.visible || salto) for (const p of e.puntos) p.set(l.x, alto, -0.15);
      for (let i = e.puntos.length - 1; i > 0; i--) e.puntos[i].lerp(e.puntos[i - 1], 1 - Math.exp(-dt * 45));
      e.puntos[0].set(l.x, alto, -0.15);
      e.doblar(1);
    });
    this.estela.visible = rapido;
  }

  private ponerMaquina(a: Personaje['aspecto'], torso: THREE.Group, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const m = new THREE.Group();
    torso.add(m);
    this.mueble = m;
    const franja = a.camiseta ?? 0xf7c531;
    pon(m, caja(0.86, 0.86, 0.5, 0.05), a.torso, 0, 0.27);
    pon(m, caja(0.875, 0.1, 0.515, 0.02), franja, 0, 0.62, 0, false);
    pon(m, caja(0.875, 0.05, 0.515, 0.02), franja, 0, -0.1, 0, false);
    // Vitrina con luz propia, para que se lea de lejos qué toca
    const luz = (w: number, h: number, x: number, y: number, z: number, color: number) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
      q.position.set(x, y, z);
      m.add(q);
    };
    luz(0.6, 0.5, -0.09, 0.3, 0.253, 0x1d3346);
    luz(0.29, 0.44, -0.225, 0.3, 0.256, 0xfff0a8);
    for (const [w, h, x, y] of [[0.64, 0.03, -0.09, 0.56], [0.64, 0.03, -0.09, 0.045], [0.03, 0.54, -0.4, 0.3], [0.03, 0.54, 0.22, 0.3]]) pon(m, caja(w, h, 0.05, 0.008), 0xd5dae2, x, y, 0.26, false);
    this.muestra = [0, 1, 2].map((t) => ponerProducto(m, pon, caja, t));
    this.bolsa = ponerBolsa(m, pon, caja);
    // Botones, ranura y la boca por donde sale todo
    for (let i = 0; i < 6; i++) pon(m, caja(0.045, 0.045, 0.02, 0.008), i === 4 ? 0xd6363f : 0xf6f1ea, 0.3 + (i % 2) * 0.065, 0.5 - Math.floor(i / 2) * 0.07, 0.255, false);
    pon(m, caja(0.09, 0.025, 0.02, 0.005), 0x14101c, 0.33, 0.24, 0.255, false);
    pon(m, caja(0.5, 0.07, 0.03, 0.01), 0x14101c, -0.09, -0.03, 0.25, false);
    // Cable con enchufe, a modo de cola
    for (let i = 0; i < 9; i++) this.cable.push(pon(torso, bola(0.035), a.pelo, 0, 0, 0, false));
    const enchufe = new THREE.Group();
    torso.add(enchufe);
    this.cable.push(enchufe);
    pon(enchufe, caja(0.13, 0.11, 0.13, 0.03), a.pelo);
    for (const s of [-1, 1]) pon(enchufe, new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), 0xf2c14e, 0.035 * s, -0.09);

    // Cabeza: pantalla con cara
    pon(cabeza, caja(0.56, 0.44, 0.36, 0.06), a.torso, 0, 0.29);
    pon(cabeza, caja(0.13, 0.1, 0.13, 0.02), a.pelo, 0, 0.05);
    const lienzo = document.createElement('canvas');
    lienzo.width = 192;
    lienzo.height = 144;
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    this.pantalla = { lienzo, textura, cara: '' };
    const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.35), new THREE.MeshBasicMaterial({ map: textura }));
    visor.position.set(0, 0.29, 0.184);
    cabeza.add(visor);
    pon(cabeza, tubo2(0.014, 0.24), a.pelo, 0.12, 0.6).rotation.z = -0.3;
    pon(cabeza, tubo2(0.014, 0.12), a.pelo, 0.13, 0.76).rotation.z = 0.6;
    this.bombilla = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe14d }));
    this.bombilla.position.set(0.09, 0.84, 0);
    cabeza.add(this.bombilla);

    // Lo que sale de la máquina
    ponerProducto(this.lata, pon, caja, 0).rotation.x = Math.PI / 2;
    const blanco = new THREE.MeshStandardMaterial({ color: 0xfff4ec, roughness: 0.5 });
    this.materiales.push(blanco);
    for (let i = 0; i < 16; i++) this.espuma.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), blanco));
    const hielo = new THREE.MeshPhongMaterial({ color: 0x8fe0ff, specular: 0xffffff, shininess: 140, transparent: true, opacity: 0.75, depthWrite: false });
    for (const [x, z, radio] of [[0, 0, 0.95], [-0.7, 0.2, 0.55], [0.75, -0.15, 0.5], [0.3, 0.45, 0.45]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, 0.03, 28), hielo);
      c.position.set(x, 0, z);
      c.scale.z = 0.7;
      this.charco.add(c);
    }
    for (const [x, z, giro] of [[-0.4, 0.1, 0.4], [0.5, 0.15, 1.1], [0.1, -0.3, 2]]) pon(this.charco, new THREE.OctahedronGeometry(0.11), 0xd8f5ff, x, 0.06, z, false).rotation.y = giro;
    for (let i = 0; i < 22; i++) {
      const g = new THREE.Group();
      g.visible = false;
      for (let t = 0; t < 3; t++) ponerProducto(g, pon, caja, t);
      this.sueltos.add(g);
    }
  }

  private pintarPantalla(cara: string) {
    const p = this.pantalla!;
    if (p.cara === cara) return;
    p.cara = cara;
    const c = p.lienzo.getContext('2d')!;
    const color = cara === 'error' ? '#ff5a5a' : cara === 'enfado' ? '#ffb03a' : '#7dffb0';
    c.fillStyle = '#10202a';
    c.fillRect(0, 0, 192, 144);
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = 11;
    c.lineCap = 'round';
    const linea = (...pts: number[]) => {
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.stroke();
    };
    if (cara === 'error') {
      c.font = '900 50px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('ERROR', 96, 90);
    } else if (cara === 'mareo') {
      for (const x of [55, 137]) { linea(x - 15, 40, x + 15, 70); linea(x + 15, 40, x - 15, 70); }
      linea(62, 112, 80, 100, 98, 112, 116, 100, 132, 112);
    } else {
      for (const x of [55, 137]) {
        c.beginPath();
        c.ellipse(x, 58, 13, cara === 'risa' ? 5 : 19, 0, 0, Math.PI * 2);
        c.fill();
      }
      if (cara === 'enfado') { linea(32, 22, 72, 38); linea(160, 22, 120, 38); linea(70, 112, 122, 112); }
      else {
        c.beginPath();
        c.arc(96, 88, 28, 0.15, Math.PI - 0.15);
        c.stroke();
      }
    }
    p.textura.needsUpdate = true;
  }

  /** Por dónde va la escena de la bolsa (0 a 1), contando desde que gana. */
  private fiesta() {
    return ((this.tiempo - this.ganaDesde) * 0.36 + 0.12) % 1;
  }

  private dibujarMaquina(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    const ko = l.estado === 'ko';
    this.pintarPantalla(ko || l.averia ? 'error' : l.estado === 'aturdido' ? 'mareo' : l.estado === 'punetazo' || l.estado === 'patada' ? 'enfado' : celebra || Math.sin(t * 1.3) > 0.97 ? 'risa' : 'normal');
    // Se vuelve un poco hacia la cámara: lo que toca se tiene que ver.
    const giro = ko || celebra ? 0 : -l.mira * 0.62;
    this.mueble!.rotation.y = giro;
    this.mueble!.rotation.z = l.averia ? Math.sin(t * 60) * 0.035 : 0;
    if (!ko) this.partes.cabeza.rotation.y += giro * 0.9;
    this.bombilla!.material.color.setHex((l.averia ? Math.sin(t * 30) > 0 : Math.sin(t * 4) > -0.3) ? (l.averia ? 0xff3b3b : 0xffe14d) : 0x6b5a20);
    this.cajon!.visible = l.estado === 'punetazo';
    if (l.estado === 'libre' && !l.bloqueando && !celebra) {
      // Guardia baja y abierta: los guantes no tapan el cristal.
      for (const h of [this.partes.hombroD, this.partes.hombroI]) h.rotation.x += 0.75;
    }
    this.muestra.forEach((g, i) => {
      // El que toca, grande y delante de la luz; los otros dos esperan a la derecha.
      const puesto = (i - l.producto + 3) % 3;
      const meta = [[-0.225, 0.29, 1.15], [0.07, 0.42, 0.6], [0.07, 0.17, 0.6]][puesto];
      const k = 1 - Math.exp(-dt * 10);
      g.position.set(g.position.x + (meta[0] - g.position.x) * k, g.position.y + (meta[1] - g.position.y) * k, 0.3);
      g.scale.setScalar(g.scale.x + (meta[2] - g.scale.x) * k);
      g.scale.z = 0.5 * g.scale.x;
    });
    // La bolsa atascada; al ganar cae, la mira… y se atasca otra.
    const f = celebra ? this.fiesta() : 0;
    const cae = f > 0.25 && f < 0.85;
    const b = Math.min(1, Math.max(0, (f - 0.25) / 0.12));
    this.bolsa!.scale.setScalar(cae ? 1 + b * 0.5 : 0.62);
    this.bolsa!.position.set(0.14 + (cae ? b * 0.1 : 0), 0.31 - (cae ? b * b * 0.95 : 0), 0.32 + (cae ? b * 0.42 : 0));
    this.bolsa!.rotation.z = cae ? 0.5 + b * 1.1 : 0.55 + Math.sin(t * 3) * 0.06;
    this.cable.forEach((g, i) => {
      const q = i / 9;
      g.position.set(Math.sin(t * 2.5 - i * 0.45) * 0.12 * q, -0.02 - Math.sin(q * 2.2) * 0.42, -0.26 - q * 0.52);
    });

    if (l.estado === 'patada') {
      const a = ATAQUES.patada;
      const e = l.t < a.inicio ? -0.2 * (l.t / a.inicio) : Math.max(0, 1 - Math.max(0, l.t - a.inicio - a.activo) / a.fin);
      this.raiz.position.x += l.mira * e * 0.5;
      this.raiz.rotation.z += -l.mira * e * 0.16;
    }

    const lata = l.lata;
    this.lata.visible = lata?.fase === 'rueda';
    if (lata) {
      this.lata.position.set(lata.x, lata.y + 0.13, 0.1);
      this.lata.rotation.z = -lata.x * 7;
    }
    const revienta = lata?.fase === 'espuma';
    this.espuma.visible = revienta || l.chorro > 0;
    this.espuma.children.forEach((g, i) => {
      const an = i * 2.4;
      if (revienta) {
        const e = Math.min(1, lata!.t / 0.12);
        const radio = (0.3 + (i % 4) * 0.33) * e;
        g.position.set(lata!.x + Math.cos(an) * radio, lata!.y + 0.25 + Math.abs(Math.sin(an)) * radio * 1.1, Math.sin(an * 1.7) * 0.5);
        g.scale.setScalar(Math.max(0.01, (0.5 - lata!.t) * 3.4));
      } else {
        const q = (t * 3 + i / 16) % 1;
        g.position.set(l.x + Math.sin(an) * 0.28 * q, l.y - q * 1.5, Math.cos(an) * 0.2 * q);
        g.scale.setScalar((0.5 + q * 0.8) * Math.min(1, l.chorro * 6));
      }
    });
    const c = l.charco;
    this.charco.visible = c !== null;
    if (c) {
      const tam = Math.min(1, c.t * 5) * Math.min(1, (DURA_CHARCO - c.t) * 2) * RADIO_CHARCO;
      this.charco.position.set(c.x, c.y + 0.02, 0.1);
      this.charco.scale.set(Math.max(0.01, tam), 1, Math.max(0.01, tam));
    }
    this.sueltos.children.forEach((g, i) => {
      const s = l.averia?.sueltos[i];
      g.visible = s !== undefined;
      if (!s) return;
      g.children.forEach((x, k) => { x.visible = k === s.tipo; });
      g.position.set(s.x, s.y, 0.15);
      g.rotation.z = s.tipo === 1 && s.vy === 0 ? 0.2 : -s.t * Math.sign(s.vx) * 9;
      g.scale.setScalar(s.tipo === 1 ? 1.25 + Math.sin(t * 10) * 0.12 : 1);
    });
  }

  private ponerHermano(a: Personaje['aspecto'], torso: THREE.Group, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const trazo = a.puntas ?? 0x14101c;
    const cara = (z: number, y: number, ancho: number, ceja: number, grosor: number) => {
      for (const s of [-1, 1]) {
        const ojo = pon(cabeza, bola(0.062), 0xffffff, ancho * s, y, z, false);
        ojo.material = blancoOjo;
        ojo.scale.set(1, 1.2, 0.5);
        pon(cabeza, bola(0.034), a.ojos ?? 0x14101c, ancho * 0.9 * s, y - 0.005, z + 0.03, false).scale.z = 0.5;
        pon(cabeza, caja(0.13, grosor, 0.04, 0.012), a.animal === 'piedra' ? a.pelo : trazo, ancho * 1.05 * s, y + 0.1, z + 0.01, false).rotation.z = ceja * s;
      }
    };
    // Trofeo que se juegan al ganar, siempre a piedra, papel o tijera
    const perfil = [[0, 0], [0.2, 0], [0.2, 0.07], [0.06, 0.12], [0.05, 0.28], [0.14, 0.36], [0.24, 0.52], [0.27, 0.74], [0.24, 0.74], [0.18, 0.5], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
    const oro = 0xf2c14e;
    pon(this.trofeo, new THREE.LatheGeometry(perfil, 28), oro);
    for (const s of [-1, 1]) pon(this.trofeo, new THREE.TorusGeometry(0.11, 0.025, 8, 20), oro, 0.31 * s, 0.6);

    if (a.animal === 'tijera') {
      // Cabeza alargada y chulesca, con las hojas en punta por pelo
      pon(cabeza, bola(0.2), a.piel, 0, 0.09, 0.05).scale.set(0.85, 0.9, 0.9);
      cara(0.235, 0.27, 0.095, 0.35, 0.032);
      const boca = pon(cabeza, new THREE.TorusGeometry(0.07, 0.013, 6, 16, Math.PI * 0.75), trazo, 0.02, 0.13, 0.235, false);
      boca.rotation.z = Math.PI * 1.05;
      const g = new THREE.Group();
      g.position.set(0, 0.44, -0.04);
      cabeza.add(g);
      this.hojas.push(...ponerTijeras(g, pon, a.pelo, trazo));
    } else if (a.animal === 'piedra') {
      pon(cabeza, new THREE.DodecahedronGeometry(0.36), a.piel, 0, 0.22).scale.set(1.08, 0.9, 0.95);
      pon(torso, new THREE.DodecahedronGeometry(0.4), a.torso, 0, 0.26).scale.set(1.05, 0.85, 0.75);
      for (const s of [-1, 1]) pon(torso, new THREE.DodecahedronGeometry(0.16), a.torso, 0.4 * s, 0.44);
      for (const [x, y, z, radio] of [[0.1, 0.03, 0.31, 0.05], [-0.2, 0.33, 0.24, 0.035]]) pon(torso, bola(radio), trazo, x, y, z, false).scale.z = 0.3;
      cara(0.32, 0.25, 0.12, 0.2, 0.075);
      pon(cabeza, caja(0.16, 0.026, 0.03, 0.01), trazo, 0, 0.07, 0.31, false); // boca recta: habla poco
      // Musgo
      for (const [x, y, z, radio] of [[0, 0.52, 0, 0.16], [0.16, 0.48, 0.05, 0.12], [-0.17, 0.48, 0.03, 0.13], [0.05, 0.48, -0.17, 0.14], [-0.12, 0.45, -0.18, 0.12], [0.02, 0.6, 0.07, 0.09]]) {
        pon(cabeza, bola(radio), a.pelo, x, y, z).scale.y = 0.65;
      }
      pon(torso, bola(0.1), a.pelo, -0.4, 0.57, 0).scale.y = 0.5;
    } else {
      const hoja = new THREE.Group();
      torso.add(hoja);
      this.hojaTorso = hoja;
      pon(hoja, caja(0.58, 0.68, 0.035, 0.012), a.torso, 0, 0.23);
      pon(cabeza, caja(0.54, 0.52, 0.035, 0.014), a.piel, 0, 0.25);
      for (const z of [-0.02, 0.02]) {
        for (let i = 0; i < 7; i++) pon(hoja, caja(0.56, 0.012, 0.004, 0.001), 0x9cc4ee, 0, -0.03 + i * 0.085, z, false);
        pon(hoja, caja(0.012, 0.66, 0.005, 0.001), 0xe8707a, -0.18, 0.23, z, false);
        for (const y of [0.02, 0.23, 0.44]) pon(hoja, new THREE.CylinderGeometry(0.024, 0.024, 0.006, 14).rotateX(Math.PI / 2), 0x6a6f80, -0.235, y, z, false);
      }
      cara(0.025, 0.29, 0.115, -0.35, 0.024); // cejas de preocupación
      pon(cabeza, new THREE.TorusGeometry(0.055, 0.012, 6, 16, Math.PI), trazo, 0, 0.1, 0.025, false);
      for (const s of [-1, 1]) for (const x of [0, 0.035]) pon(cabeza, caja(0.012, 0.05, 0.01, 0.003), 0xf08a9a, (0.19 + x) * s, 0.18, 0.022, false).rotation.z = 0.4;
      // Sombrerito doblado
      const gorro = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.27, 0], [0.27, 0], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.09, bevelEnabled: false });
      pon(cabeza, gorro, a.pelo, 0, 0.5, -0.045);
      pon(cabeza, caja(0.62, 0.11, 0.12, 0.01), a.pelo, 0, 0.51, 0);
      // Avión: dos alas y la quilla, con el morro hacia +x
      const ala = (s: number) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([0.95, 0, 0, -0.75, 0.12, 0.62 * s, -0.75, 0, 0.05 * s, 0.95, 0, 0, -0.75, 0, 0.05 * s, -0.75, -0.32, 0], 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
        geo.computeVertexNormals();
        return geo;
      };
      const papel = new THREE.MeshStandardMaterial({ color: a.piel, roughness: 0.9, side: THREE.DoubleSide });
      this.materiales.push(papel);
      for (const s of [-1, 1]) {
        const m = new THREE.Mesh(ala(s), papel);
        m.castShadow = true;
        this.avion.add(m);
        const raya = pon(this.avion, caja(1.5, 0.014, 0.014, 0.004), trazo, 0.05, 0.065, 0.3 * s, false);
        raya.rotation.set(0, 0.36 * s, -0.07);
      }
    }
  }

  private ponerOso(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const claro = 0xe9c08f;
    pon(cabeza, bola(0.3), a.piel, 0, 0.23, 0).scale.set(1.08, 0.95, 0.95);
    pon(cabeza, bola(0.15), claro, 0, 0.14, 0.22).scale.set(1.15, 0.85, 0.95);
    pon(cabeza, bola(0.06), 0x1d1412, 0, 0.215, 0.355).scale.set(1.3, 0.9, 0.8);
    pon(cabeza, new THREE.TorusGeometry(0.05, 0.011, 6, 14, Math.PI), 0x3a2018, 0, 0.1, 0.355, false).rotation.x = 0.25; // boca de apuro
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.105), a.piel, 0.27 * s, 0.44, -0.02).scale.z = 0.6;
      pon(cabeza, bola(0.065), claro, 0.27 * s, 0.44, 0.035, false).scale.z = 0.5;
      pon(cabeza, bola(0.052), 0xffffff, 0.12 * s, 0.29, 0.245, false).material = blancoOjo;
      pon(cabeza, bola(0.031), a.ojos ?? 0x14101c, 0.115 * s, 0.285, 0.285, false);
      // Cejas gordas, levantadas por el medio: siempre preocupado
      const ceja = pon(cabeza, new THREE.CapsuleGeometry(0.026, 0.08, 4, 8), a.pelo, 0.125 * s, 0.375, 0.255, false);
      ceja.rotation.z = Math.PI / 2 - 0.4 * s;
      this.cejas.push(ceja);
    }
    if (a.tirita !== undefined) pon(cabeza, caja(0.12, 0.042, 0.02, 0.01), a.tirita, 0.085, 0.165, 0.35, false).rotation.set(0, 0.5, 0.5);
    // Flequillo pegajoso, con la gota de miel que no acaba de caer
    for (const [x, giro, largo] of [[-0.13, -0.35, 0.13], [-0.04, 0.1, 0.17], [0.06, -0.15, 0.14], [0.15, 0.4, 0.12]]) {
      const m = pon(cabeza, new THREE.ConeGeometry(0.055, largo, 8).rotateX(Math.PI), a.pelo, x, 0.44, 0.225);
      m.rotation.z = giro;
    }
    this.gota = pon(cabeza, bola(0.032), a.espalda?.color ?? 0xf2a01d, -0.04, 0.35, 0.265, false);
    // Colmena de paja
    const paja = a.colmena ?? 0xe3b75c;
    for (const [y, radio] of [[0.49, 0.245], [0.57, 0.245], [0.65, 0.22], [0.73, 0.175], [0.8, 0.115]]) {
      pon(cabeza, new THREE.SphereGeometry(radio, 22, 12), paja, 0, y, -0.03).scale.y = 0.26;
    }
    pon(cabeza, bola(0.045), paja, 0, 0.85, -0.03);
    pon(cabeza, bola(0.055), 0x3a2414, 0, 0.6, 0.2, false).scale.z = 0.35;
  }

  private ponerCaracol(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    // Hocico blandito
    pon(cabeza, bola(0.2), a.piel, 0, 0.17, 0.12).scale.set(1.15, 0.8, 0.9);
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.055), a.mofletes ?? a.piel, 0.18 * s, 0.22, 0.21, false).scale.z = 0.5;
      // Antenas que se mueven cada una por su lado, con un ojo en la punta
      const antena = new THREE.Group();
      antena.position.set(0.13 * s, 0.44, 0.06);
      cabeza.add(antena);
      this.antenas.push(antena);
      pon(antena, new THREE.CapsuleGeometry(0.036, 0.3, 5, 12), a.piel, 0, 0.17);
      pon(antena, bola(0.115), 0xffffff, 0, 0.42).material = blancoOjo;
      pon(antena, bola(0.056), 0x14101c, 0, 0.42, 0.078, false);
      pon(antena, new THREE.SphereGeometry(0.122, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.36), a.piel, 0, 0.422, 0, false);
      // Bigotito peinado, con las puntas hacia arriba
      const guia = pon(cabeza, new THREE.CapsuleGeometry(0.03, 0.1, 4, 10), a.pelo, 0.065 * s, 0.185, 0.3);
      guia.rotation.z = (Math.PI / 2 - 0.25) * s;
      pon(cabeza, bola(0.026), a.pelo, 0.135 * s, 0.21, 0.275);
    }
    const sonrisa = pon(cabeza, new THREE.TorusGeometry(0.075, 0.013, 6, 18, Math.PI), 0x4a2a2a, 0, 0.13, 0.292, false);
    sonrisa.rotation.set(0.35, 0, Math.PI);
    // Gorra de cartero, encajada entre las antenas
    pon(cabeza, new THREE.CylinderGeometry(0.17, 0.14, 0.12, 22), a.torso, 0, 0.55, -0.03);
    pon(cabeza, new THREE.CylinderGeometry(0.145, 0.145, 0.05, 22), a.cinturon ?? a.pantalon, 0, 0.485, -0.03);
    pon(cabeza, caja(0.2, 0.025, 0.13, 0.01), a.cinturon ?? a.pantalon, 0, 0.475, 0.15).rotation.x = 0.2;
    pon(cabeza, bola(0.03), a.botones ?? 0xd5dae2, 0, 0.55, 0.13, false);
  }

  private ponerCabezaMonstruo(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    pon(cabeza, bola(0.38), a.torso, 0, 0.18).scale.set(1.2, 0.86, 0.95);
    for (let i = 0; i < 9; i++) {
      const x = -0.32 + i * 0.08;
      pon(cabeza, new THREE.ConeGeometry(0.05, 0.16, 7), i % 2 ? a.torso : a.pelo, x, 0.5 - x * x * 0.9, 0.02).rotation.z = -x * 1.8;
    }
    // Cuernos blanditos, doblados hacia fuera; de uno cuelga un calcetín
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const f = i / 7;
        const x = (0.26 + Math.sin(f * 2.4) * 0.2 + f * 0.08) * s;
        pon(cabeza, bola(0.085 - f * 0.045), i % 2 ? 0xe9b98a : 0xf6dcb4, x, 0.42 + Math.sin(f * 2.7) * 0.24, -0.02);
      }
    }
    const calcetin = new THREE.Group();
    calcetin.position.set(-0.47, 0.46, 0.02);
    cabeza.add(calcetin);
    pon(calcetin, caja(0.1, 0.24, 0.09, 0.035), 0xf6ead8, 0, -0.08);
    pon(calcetin, caja(0.105, 0.05, 0.095, 0.02), 0xd9506a, 0, 0.0, 0, false);
    pon(calcetin, caja(0.17, 0.09, 0.09, 0.035), 0xd9506a, -0.04, -0.2);
    // Tres ojos con ojeras
    for (const [x, y, radio] of [[-0.2, 0.24, 0.085], [0, 0.31, 0.1], [0.2, 0.24, 0.085]]) {
      const z = 0.35 - Math.abs(x) * 0.25;
      pon(cabeza, bola(radio * 1.25), 0x5b4a7a, x, y - 0.025, z - 0.035, false).scale.z = 0.5;
      const ojo = new THREE.Group();
      ojo.position.set(x, y, z);
      ojo.rotation.y = x * 1.3;
      cabeza.add(ojo);
      pon(ojo, bola(radio), 0xffffff, 0, 0, 0, false).material = blancoOjo;
      pon(ojo, bola(radio * 0.5), 0x14101c, 0, -0.01, radio * 0.68, false);
      this.ojosMonstruo.push(ojo);
    }
    // Bocaza con un solo diente; crece al bostezar
    const boca = new THREE.Group();
    boca.position.set(0, 0.06, 0.335);
    cabeza.add(boca);
    pon(boca, bola(0.2), 0x4a1626, 0, 0, 0, false).scale.set(1.15, 0.5, 0.3);
    pon(boca, caja(0.07, 0.08, 0.04, 0.015), 0xfffbef, 0.09, 0.05, 0.05);
    this.bocaza = boca;
    const moco = new THREE.Mesh(bola(0.13), new THREE.MeshBasicMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.6, depthWrite: false }));
    moco.position.set(0.1, 0.16, 0.45);
    cabeza.add(moco);
    this.moco = moco;
  }

  private ponerTetera(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const cobre = a.piel;
    const oscuro = 0x8a4f2e;
    pon(cabeza, bola(0.3), cobre, 0, 0.24).scale.set(1.08, 0.92, 1);
    pon(cabeza, new THREE.CylinderGeometry(0.17, 0.2, 0.06, 24), oscuro, 0, 0);
    pon(cabeza, new THREE.TorusGeometry(0.2, 0.025, 8, 28).rotateX(Math.PI / 2), oscuro, 0, 0.45);
    pon(cabeza, new THREE.SphereGeometry(0.2, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), cobre, 0, 0.45).scale.y = 0.5;
    // Pitorro en la frente y asa en la nuca, para que de perfil se lea como tetera
    pon(cabeza, new THREE.CylinderGeometry(0.05, 0.085, 0.26, 14), cobre, 0, 0.42, 0.31).rotation.x = 1.0;
    pon(cabeza, new THREE.CylinderGeometry(0.045, 0.05, 0.17, 14), cobre, 0, 0.55, 0.43).rotation.x = 0.25;
    pon(cabeza, new THREE.TorusGeometry(0.15, 0.035, 8, 22).rotateY(Math.PI / 2), oscuro, 0, 0.27, -0.34);
    const humo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const nube = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), humo);
      cabeza.add(nube);
      this.vapor.push(nube);
    }
    for (const s of [-1, 1]) {
      // Ojos: dos relojes
      const ojo = new THREE.Group();
      ojo.position.set(0.12 * s, 0.28, 0.265);
      ojo.rotation.y = 0.25 * s;
      cabeza.add(ojo);
      pon(ojo, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 26).rotateX(Math.PI / 2), 0xf2c14e);
      pon(ojo, new THREE.CylinderGeometry(0.082, 0.082, 0.045, 26).rotateX(Math.PI / 2), 0xffffff, 0, 0, 0.004, false).material = blancoOjo;
      for (let i = 0; i < 4; i++) {
        const an = (i * Math.PI) / 2;
        pon(ojo, bola(0.008), 0x14101c, Math.sin(an) * 0.066, Math.cos(an) * 0.066, 0.028, false);
      }
      for (const largo of [0.06, 0.042]) {
        const aguja = new THREE.Group();
        aguja.position.z = 0.032;
        ojo.add(aguja);
        pon(aguja, caja(0.013, largo, 0.01, 0.003), 0x14101c, 0, largo / 2, 0, false);
        this.manecillas.push(aguja);
      }
    }
    // Boca: rejilla de radio
    pon(cabeza, caja(0.2, 0.09, 0.05, 0.02), 0x2c2430, 0, 0.115, 0.27);
    for (let i = 0; i < 5; i++) pon(cabeza, caja(0.014, 0.075, 0.02, 0.004), 0xf2c14e, -0.066 + i * 0.033, 0.115, 0.295, false);
    // Moño: ovillo con dos agujas de tejer
    pon(cabeza, bola(0.17), a.pelo, 0, 0.66);
    for (const [x, z] of [[0, 0], [0.9, 0.4], [-0.8, 0.5], [0.4, 1.2]]) {
      pon(cabeza, new THREE.TorusGeometry(0.166, 0.012, 6, 26), 0x9a7bc8, 0, 0.66, 0, false).rotation.set(x, z, 0);
    }
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(0, 0.68, 0);
      g.rotation.z = 0.85 * s;
      cabeza.add(g);
      pon(g, new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), 0xd5dae2);
      pon(g, bola(0.035), 0xc23b6b, 0, 0.32);
    }
  }

  private ponerMapache(a: Personaje['aspecto'], cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    const claro = 0xe9edf2;
    // Carrillos anchos y hocico
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.15), claro, 0.17 * s, 0.13, 0.07).scale.set(1.1, 0.8, 0.9);
      // Antifaz oscuro alrededor de los ojos
      const mancha = pon(cabeza, bola(0.11), a.pelo, 0.115 * s, 0.26, 0.17, false);
      mancha.scale.set(1.15, 0.9, 0.65);
      mancha.rotation.z = -0.35 * s;
      pon(cabeza, bola(0.055), 0xffffff, 0.1 * s, 0.275, 0.225, false).material = blancoOjo;
      pon(cabeza, bola(0.03), 0x14101c, 0.095 * s, 0.272, 0.265, false);
      pon(cabeza, caja(0.13, 0.03, 0.04, 0.012), claro, 0.11 * s, 0.375, 0.21, false).rotation.z = 0.3 * s;
      // La oreja izquierda está mordida: es más corta y le falta una esquina
      const mordida = s === 1;
      const oreja = pon(cabeza, bola(0.11), a.pelo, 0.2 * s, mordida ? 0.46 : 0.49, -0.02);
      oreja.scale.set(0.95, mordida ? 0.8 : 1.15, 0.5);
      pon(cabeza, bola(0.065), 0xd9a0a0, 0.2 * s, mordida ? 0.46 : 0.49, 0.035, false).scale.set(0.9, mordida ? 0.7 : 1.1, 0.4);
      if (mordida) pon(cabeza, bola(0.06), a.piel, 0.285, 0.52, 0.0, false);
      // Bigotes
      for (const y of [0.1, 0.15]) pon(cabeza, caja(0.17, 0.009, 0.009, 0.003), 0x23232b, 0.24 * s, y, 0.2, false).rotation.set(0, 0.5 * s, 0.12 * s);
    }
    pon(cabeza, bola(0.12), claro, 0, 0.15, 0.24).scale.set(1, 0.75, 1.15);
    pon(cabeza, bola(0.045), 0x14101c, 0, 0.195, 0.37);
    pon(cabeza, caja(0.13, 0.018, 0.03, 0.006), 0x5a1f22, 0, 0.095, 0.335, false);
    pon(cabeza, new THREE.ConeGeometry(0.022, 0.06, 8).rotateX(Math.PI), 0xf2c14e, 0.045, 0.065, 0.335, false);
    // Monóculo verde con cadenita
    pon(cabeza, new THREE.TorusGeometry(0.085, 0.014, 8, 24), 0xd9a227, -0.11, 0.27, 0.285, false);
    const cristal = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), new THREE.MeshBasicMaterial({ color: 0x4fe08f, transparent: true, opacity: 0.4, depthWrite: false }));
    cristal.position.set(-0.11, 0.27, 0.29);
    cabeza.add(cristal);
    for (let i = 0; i < 6; i++) pon(cabeza, bola(0.011), 0xd9a227, -0.19 - i * 0.012, 0.23 - i * 0.045, 0.26 - i * 0.02, false);
    // Flequillo engominado hacia un lado
    for (let i = 0; i < 5; i++) {
      const m = pon(cabeza, new THREE.CapsuleGeometry(0.045, 0.17, 5, 10), a.pelo, -0.13 + i * 0.065, 0.5, 0.1);
      m.rotation.set(-0.9, 0, -0.55);
    }
  }

  private ponerMascara(m: NonNullable<Personaje['aspecto']['mascara']>, cabeza: THREE.Group, pon: Pon, caja: Caja, bola: Bola) {
    if (m.tipo === 'visor') {
      pon(cabeza, bola(0.24), m.lentes, 0, 0.27, 0.05, false).scale.set(1.02, 0.36, 1);
      pon(cabeza, caja(0.05, 0.12, 0.42, 0.02), m.lentes, 0, 0.52, -0.02);
      return;
    }
    for (const s of [-1, 1]) {
      pon(cabeza, bola(0.1), m.lentes, 0.13 * s, 0.27, 0.18).scale.z = 0.7;
      pon(cabeza, new THREE.CapsuleGeometry(0.014, 0.2, 4, 8), m.color, 0.12 * s, 0.6, 0.02).rotation.z = -0.4 * s;
      pon(cabeza, bola(0.035), m.lentes, 0.17 * s, 0.72, 0.02);
    }
  }

  get grupos(): THREE.Object3D[] {
    return [this.raiz, this.cuerda, this.burbuja, this.escalones, this.mancha, this.anillo, this.campana, this.timon, this.ollaSuelo, this.rayos, this.fideo, this.sello, this.factura, this.jersey, this.galletas, this.viento, this.bajoCama, this.pinza, this.tendedero, this.sabanas, this.pompon, this.aro, this.barra, this.foco, this.tomates, this.caparazon, this.paquete, this.baba, this.abejas, this.tarro, this.avion, this.trofeo, this.lata, this.espuma, this.charco, this.sueltos, this.estela, this.portal, this.miga, this.hilo, this.gatoMartes];
  }

  /** Postura actual, para que la caída empiece justo donde estaba. */
  get angulos(): Angulos {
    const g = this.partes;
    return Object.fromEntries(
      (['cabeza', 'hombroD', 'hombroI', 'codoD', 'codoI', 'piernaD', 'piernaI', 'rodillaD', 'rodillaI'] as const).map((n) => [n, g[n].rotation.x]),
    ) as Angulos;
  }

  /** Coloca el cuerpo como diga la física. */
  aplicarTrapo(t: Trapo) {
    const s = this.ficha.aspecto.tamano ?? 1;
    for (const n of Object.keys(t.angulos) as (keyof Angulos)[]) this.partes[n].rotation.x = t.angulos[n];
    this.partes.cadera.rotation.x = 0;
    this.partes.torso.rotation.set(0, 0, 0);
    this.partes.cabeza.rotation.y = 0;
    this.partes.cadera.position.y = 0.82;
    this.raiz.rotation.set(0, (t.mira * Math.PI) / 2, 0);
    this.raiz.rotateX(t.giro);
    // La física sigue a la cadera; la raíz del muñeco está en los pies.
    const phi = -t.mira * t.giro;
    this.raiz.position.set(t.x + Math.sin(phi) * 0.82 * s, t.y - Math.cos(phi) * 0.82 * s, 0);
    this.raiz.visible = true;
  }

  /** Tendido en la cuerda de quien le ha ganado. */
  /** Tumbado de lado y de cara a la cámara, con la cabeza hacia `dir`. */
  acostar(x: number, y: number, dir: number) {
    for (const n of ['torso', 'cabeza', 'hombroD', 'hombroI', 'codoD', 'codoI', 'piernaD', 'piernaI', 'rodillaD', 'rodillaI'] as const) this.partes[n].rotation.set(0, 0, 0);
    this.partes.cadera.position.y = 0.82;
    this.partes.cadera.rotation.set(0, 0, 0);
    this.raiz.position.set(x, y, 0.1);
    this.raiz.rotation.set(0, 0, (-dir * Math.PI) / 2);
    this.raiz.visible = true;
  }

  /** Dónde tiene el pecho ahora mismo. */
  centro() { return this.partes.torso.getWorldPosition(new THREE.Vector3()); }

  colgar(x: number, y: number, mira: number) {
    this.raiz.position.set(x, y + 0.3, 0);
    this.raiz.rotation.set(0, mira * 0.4, Math.sin(this.tiempo * 2.4) * 0.12);
    this.raiz.visible = true;
  }

  destello() {
    this.brillo = 1;
  }

  actualizar(l: Luchador, dt: number, celebra = false) {
    raices.set(l, this.raiz);
    this.tiempo += dt;
    if (!celebra) this.ganaDesde = this.tiempo;
    const destino = this.calcular(l, dt, celebra);
    const rapido = l.estado === 'punetazo' || l.estado === 'patada' || l.estado === 'aturdido' || l.estado === 'poder';
    const k = 1 - Math.exp(-dt * (rapido ? 38 : 16));
    for (const clave of Object.keys(destino) as (keyof Pose)[]) {
      this.pose[clave] += (destino[clave] - this.pose[clave]) * k;
    }
    const p = this.pose;
    for (const n of Object.keys(this.partes) as Articulacion[]) this.partes[n].rotation.x = p[n];
    this.partes.torso.rotation.y = p.giro;
    this.partes.cabeza.rotation.y = -p.giro * 0.7;
    this.partes.hombroD.rotation.z = -p.abre;
    this.partes.hombroI.rotation.z = p.abre;
    if (l.enSuelo && this.vyAntes < -7) this.amortigua = Math.min(0.55, -this.vyAntes * 0.032);
    this.vyAntes = l.enSuelo ? 0 : l.vy;
    this.amortigua *= Math.exp(-dt * 9);
    for (const lado of ['D', 'I'] as const) {
      this.partes[`pierna${lado}`].rotation.x -= this.amortigua;
      this.partes[`rodilla${lado}`].rotation.x += this.amortigua * 2;
    }
    this.partes.cadera.position.y = 0.82 - p.hunde - (1 - Math.cos(this.amortigua)) * 0.75;

    // Se gira hacia el rival dejando ver la cara, no de perfil puro.
    const haceElPino = celebra && this.ficha.celebracion === 'pino';
    this.pino += ((haceElPino ? 1 : 0) - this.pino) * (1 - Math.exp(-dt * 6));
    // Boca abajo, el giro extra vuelve a dejar la cara hacia la cámara.
    const meta = l.mira * (celebra ? 0.35 : 1.15) + (haceElPino ? Math.PI : 0);
    this.angulo = this.angulo === null ? meta : this.angulo + (meta - this.angulo) * (1 - Math.exp(-dt * 14));
    this.caida += ((l.estado === 'ko' || l.renace > 0.45 ? 1 : 0) - this.caida) * (1 - Math.exp(-dt * 7));
    this.raiz.rotation.set(0, this.angulo, 0);
    this.raiz.rotateX(-this.caida * Math.PI * 0.48 + this.pino * Math.PI);
    this.raiz.position.set(l.x, l.y + this.caida * 0.3 + this.pino * 2.08, 0);
    if (l.asustado > 0 && l.estado !== 'ko') this.raiz.position.x += Math.sin(this.tiempo * 75) * 0.045;
    this.dibujarCuerda(l);
    this.raiz.visible = l.humo <= 0 && l.estado !== 'picado' && l.arrugado <= 0 && !l.cama && !l.hab && !l.tragado && !(l.umbral && l.umbral.t < 0.11);
    this.crece += ((l.gigante || (l.truco && l.truco.crece > 0) ? 1.5 : l.encogido > 0 ? 0.55 : 1) * (1 - 0.1 * l.dobleces) - this.crece) * (1 - Math.exp(-dt * 9));
    this.raiz.scale.setScalar((this.ficha.aspecto.tamano ?? 1) * this.crece);
    const o = l.onda;
    this.anillo.visible = o !== null && o.t > 0;
    if (o && o.t > 0) {
      const radio = o.t * 13;
      this.anillo.position.set(o.x, o.y + 1, 0.3);
      this.anillo.scale.setScalar(Math.max(0.1, radio));
      this.anillo.material.opacity = Math.max(0.15, 1 - radio / ALCANCE_ONDA);
    }
    this.lazos.visible = l.enredado > 0;
    if (this.matNube) {
      const cargada = l.energia >= 50;
      this.matNube.color.lerp(new THREE.Color(cargada ? 0x6f7488 : 0xfbfbff), 1 - Math.exp(-dt * 5));
      this.nube.forEach((g, i) => g.scale.setScalar(1 + Math.sin(this.tiempo * 3 + i * 1.7) * 0.07));
      this.chispas.forEach((g, i) => { g.visible = cargada && Math.sin(this.tiempo * 11 + i * 2.1) > 0.1; });
    }
    if (this.ollaEspalda) this.dibujarCocina(l, celebra);
    this.jerseyPuesto.visible = l.abrigado > 0;
    if (this.bandera) {
      this.bandera.visible = l.cumbre !== null;
      this.estrellas.forEach((e, i) => {
        const an = this.tiempo * 4 + (i / 6) * Math.PI * 2;
        e.visible = l.cumbre !== null;
        e.position.set(Math.cos(an) * 0.75, 0.9 + Math.sin(this.tiempo * 3 + i) * 0.6, Math.sin(an) * 0.75);
      });
    }
    this.pompon.visible = l.pompon !== null;
    if (l.pompon) {
      // Se aplasta al rebotar, y tiembla cuando está a punto de reventar.
      const bote = Math.max(-0.12, Math.min(0.12, l.vy * 0.012));
      const nervios = l.pompon.t > 3.2 || l.pompon.aguante === 1 ? Math.sin(this.tiempo * 50) * 0.04 : 0;
      this.pompon.position.set(l.x, l.y + 1.05, 0);
      this.pompon.scale.set(1.35 - bote + nervios, 1.35 + bote + nervios, 1.35 - bote);
    }
    this.marca.visible = l.sellado > 0;
    if (this.trofeo.children.length) this.dibujarHermano(l, dt, celebra);
    this.giroMarca.rotation.y = -l.mira * (l.estado === 'ko' ? 1.2 : 0.75);
    if (this.buzonEspalda) this.dibujarCartero(l, dt, celebra);
    if (this.tarroEspalda) this.dibujarApicultor(l, dt, celebra);
    if (this.pantalla) this.dibujarMaquina(l, dt, celebra);
    if (this.cascos) this.dibujarBis(l, dt, celebra);
    if (this.puertaEspalda) this.dibujarPortazo(l, celebra);
    if (l.volteado) this.voltear(l);
    if (this.cordel) this.dibujarMota(l, dt, celebra);
    if (this.punto) this.dibujarPunto(l);
    if (this.toallaCapa) this.dibujarNovale(l, celebra);
    this.ganando = celebra ? this.tiempo - this.ganaDesde : -1;
    if (this.trebolCabeza) this.dibujarChiripa(l, dt, celebra);
    if (this.relojEspalda) this.dibujarLuego(l, dt, celebra);
    if (l.truco?.gesto === 'gira') this.raiz.rotation.y += this.tiempo * 30;
    // Se giran un poco hacia la cámara: de perfil no se les ve la cara.
    if (this.traje && !celebra && l.estado !== 'ko' && l.truco?.gesto !== 'gira') this.raiz.rotation.y *= { polo: 0.5, tiriton: 0.55, tramoya: 0.62 }[l.ficha.id] ?? (l.ficha.montaje ? 0.42 : 0.85);
    if (this.traje && l.truco) this.traje(l, this.tiempo, dt, celebra);
    if (this.fuegoEspalda) this.dibujarCirco(l, celebra);
    if (this.vela) this.dibujarColada(l, celebra);
    if (l.colgado > 0) this.raiz.rotation.z = Math.sin(this.tiempo * 6) * 0.22;
    if (this.bocaza) this.dibujarMonstruo(l, dt, celebra);
    if (this.llave) this.dibujarAbuela(l, dt, celebra);
    if (this.paraguas) {
      this.paraguas.visible = l.flotando;
      this.paraguas.rotation.z = Math.sin(this.tiempo * 5) * 0.1;
    }
    this.colaRayas.forEach((g, i) => {
      const f = i / 7;
      g.position.set(Math.sin(this.tiempo * 3 - i * 0.5) * 0.13 * f + 0.25 * f, -0.05 - Math.sin(f * Math.PI) * 0.2 + f * f * 0.25, -0.2 - f * 0.62);
    });
    if (this.moneda) {
      // La cola lanza la moneda y la recoge
      this.moneda.position.y = 0.2 + Math.abs(Math.sin(this.tiempo * 4)) * 0.3;
      this.moneda.rotation.x = this.tiempo * 14;
    }
    this.sello.visible = l.sello !== null;
    if (l.sello) {
      this.sello.position.set(l.sello.x, l.sello.y, 0.15);
      this.sello.scale.x = l.sello.dir;
    }
    this.factura.visible = l.factura !== null;
    if (l.factura) {
      this.factura.scale.setScalar(1.1 + Math.min(1.2, l.factura.deuda / 20));
      this.factura.position.set(l.x, l.y + 2.75 + Math.sin(this.tiempo * 3) * 0.06, 0);
      this.factura.rotation.z = Math.sin(this.tiempo * 2) * 0.06;
    }
    if (this.facturaMano) this.facturaMano.visible = celebra;
    const fantasma = this.eco || l.transparente > 0;
    for (const m of this.materiales) {
      if (m.transparent !== fantasma) {
        m.transparent = fantasma;
        m.needsUpdate = true;
      }
      m.opacity = this.eco ? 0.72 : fantasma ? 0.3 : 1;
    }
    for (const b of this.bordes) b.visible = !fantasma;
    if (this.llama) {
      const titila = Math.sin(this.tiempo * 23) * 0.08 + Math.sin(this.tiempo * 37) * 0.06;
      this.llama.scale.set(1.25 - titila, 1.25 + titila * 2, 1.25 - titila);
      this.llama.material.color.setHex(l.vida <= 30 ? 0xff8a2a : 0x59b7ff);
    }
    if (this.boca) this.boca.position.x = Math.sin(this.tiempo * 45) * 0.012;
    this.humoCola.forEach((g, i) => {
      const f = i / 6;
      g.position.set(Math.sin(this.tiempo * 4 - i * 0.7) * 0.07 * f, -0.08 - f * 0.55, -0.22 * f * f + Math.cos(this.tiempo * 3 - i * 0.6) * 0.05 * f);
    });
    // Tiritar: por miedo propio o por el grito que le han dado
    if (l.alReves > 0) this.raiz.position.x += Math.sin(this.tiempo * 60) * 0.035;
    if (this.almohadas) {
      const pega = l.estado === 'punetazo' || l.estado === 'patada';
      const tapada = celebra && this.ficha.celebracion === 'almohada';
      this.almohadas.mano.visible = pega;
      this.almohadas.cara.visible = tapada;
      this.almohadas.espalda.visible = !pega && !tapada;
      // Asoma por un lado cada poco
      this.almohadas.cara.position.x = Math.max(0, Math.sin(this.tiempo * 2.2)) * 0.4;
    }
    const navega = celebra && this.ficha.celebracion === 'timon';
    this.timon.visible = l.timon !== null || navega;
    if (this.timonEspalda) this.timonEspalda.visible = !this.timon.visible;
    if (l.timon) {
      this.timon.position.set(l.timon.x, l.timon.y, 0.15);
      this.timon.rotation.z -= dt * 16 * l.timon.dir;
    } else if (navega) {
      this.timon.position.set(l.x + l.mira * 0.22, l.y + 0.85, 0.62);
      this.timon.rotation.z = Math.sin(this.tiempo * 1.8) * 1.1;
    }
    const seSienta = celebra && ['campana', 'factura', 'mecedora'].includes(this.ficha.celebracion ?? '');
    this.sentada += ((seSienta ? 1 : 0) - this.sentada) * (1 - Math.exp(-dt * 8));
    this.campana.visible = l.estado === 'picado' || seSienta;
    if (this.campanaEspalda) this.campanaEspalda.visible = !seSienta;
    this.campana.scale.setScalar(seSienta ? 0.95 : 1.7);
    this.campana.position.set(l.x, l.y, 0);
    const mece = this.ficha.celebracion === 'mecedora';
    this.raiz.position.y += this.sentada * (mece ? -0.05 : 0.42);
    if (mece) {
      const vaiven = seSienta ? Math.sin(this.tiempo * 2.5) * 0.07 : 0;
      this.campana.rotation.set(vaiven, l.mira * 0.35, 0, 'YXZ');
      if (seSienta) this.raiz.rotateX(vaiven);
    }
    this.mancha.visible = l.espectro !== null;
    if (l.espectro) {
      this.mancha.position.set(l.espectro.x, l.espectro.y + 0.03, 0.1);
      this.mancha.scale.set(1.1 + Math.sin(this.tiempo * 25) * 0.2, 1, 0.6);
    }
    this.escalones.children.forEach((malla, i) => {
      const e = l.escalones[i];
      malla.visible = e !== undefined;
      if (!e) return;
      // Se aplasta al pisarla, recupera la forma y encoge al final.
      const pisada = 0.35 * Math.exp(-e.t * 9);
      const tam = 0.55 * Math.min(1, (DURA_ESCALON - e.t) * 6);
      malla.position.set(e.x, e.y - 0.15, 0.1);
      malla.scale.set(tam * (1 + pisada), tam * 0.7 * (1 - pisada), tam * (1 + pisada));
    });
    const b = l.burbuja;
    this.burbuja.visible = b !== null;
    if (b) {
      const radio = b.fase === 'atrapa' ? 1.15 : Math.min(0.55, 0.2 + b.t * 1.5);
      const onda = Math.sin(this.tiempo * 14) * 0.05;
      this.burbuja.position.set(b.x, b.y, 0.1);
      this.burbuja.scale.set(radio * (1 + onda), radio * (1 - onda), radio);
    }

    if (this.capa) {
      this.capa.rotation.x = 0.12 + Math.min(1.1, Math.abs(l.vx) * 0.13) + Math.sin(this.tiempo * 5) * 0.05;
    }
    this.brillo = Math.max(0, this.brillo - dt * 7);
    for (const m of this.materiales) m.emissive.setScalar(this.brillo * 0.7);
  }

  /** Fuera de escena: nada suyo se ve. */
  ocultar() {
    for (const g of this.grupos) g.visible = false;
  }

  private dibujarHermano(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    const corta = l.estado === 'punetazo' || l.estado === 'patada' || l.voltereta > 0;
    this.hojas.forEach((h, i) => {
      const abre = corta ? 0.22 + Math.abs(Math.sin(l.voltereta > 0 ? 1.2 : l.t * 15)) * 0.35 : 0.22 + Math.sin(t * 2.5) * 0.04;
      h.rotation.z = (i % 2 ? -1 : 1) * abre;
    });
    this.trofeo.visible = celebra;
    this.trofeo.position.set(l.x, l.y, 0.95);
    this.trofeo.rotation.y = t * 1.2;
    if (l.voltereta > 0) {
      // Gira sobre su centro, no sobre los pies
      this.raiz.rotateX((1 - l.voltereta / 0.42) * Math.PI * 2);
      const v = new THREE.Vector3(0, 0.95, 0).applyQuaternion(this.raiz.quaternion);
      this.raiz.position.set(l.x - v.x, l.y + 0.95 - v.y, -v.z);
    }
    if (this.ficha.aspecto.animal === 'piedra' && l.estado === 'patada') {
      const a = ATAQUES.patada;
      const f = l.t < a.inicio ? -0.2 * (l.t / a.inicio) : Math.max(0, 1 - Math.max(0, l.t - a.inicio - a.activo) / a.fin);
      this.raiz.position.x += l.mira * f * 0.45;
    }
    if (!this.hojaTorso) return;
    // La hoja se vuelve hacia la cámara para que se vea; al bloquear se pone de perfil.
    const canto = l.bloqueando;
    if (canto) this.raiz.rotation.y = (l.mira * Math.PI) / 2;
    if (l.estado !== 'ko') {
      this.hojaTorso.rotation.y = canto || celebra ? 0 : -l.mira * 0.55 + Math.sin(t * 3) * 0.05;
      this.partes.cabeza.rotation.y += canto || celebra ? 0 : -l.mira * 0.65;
    }
    const estira = (e: string, n: number) => l.estado === e && l.t > n * 0.6 && l.t < n + 0.16;
    const k = 1 - Math.exp(-dt * 40);
    const brazo = this.partes.hombroD.scale;
    const pierna = this.partes.piernaD.scale;
    brazo.y += ((estira('punetazo', ATAQUES.punetazo.inicio) ? 1.75 : 1) - brazo.y) * k;
    pierna.y += ((estira('patada', ATAQUES.patada.inicio) ? 1.45 : 1) - pierna.y) * k;
    const vuela = l.flotando && !l.enSuelo && l.estado === 'libre';
    this.avion.visible = vuela;
    if (vuela) {
      this.raiz.visible = false;
      const lado = Math.abs(l.vx) > 0.5 ? Math.sign(l.vx) : l.mira;
      this.avion.position.set(l.x, l.y + 1 + Math.sin(t * 5) * 0.06, 0);
      this.avion.rotation.set(0.5 + Math.sin(t * 4) * 0.15, lado > 0 ? 0 : Math.PI, 0, 'YXZ');
      this.avion.rotation.z = Math.max(-0.4, Math.min(0.4, l.vy * 0.05));
    }
  }

  private dibujarApicultor(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    const { grupo, miel } = this.tarroEspalda!;
    // El nivel del tarro es la vida; con la ulti se lo bebe entero.
    const nivel = l.gigante ? 0.02 : Math.max(0.02, l.vida / 100);
    miel.scale.y += (nivel - miel.scale.y) * (1 - Math.exp(-dt * 6));
    grupo.visible = !celebra;
    const estira = (t * 0.35) % 1;
    this.gota!.scale.y = 1 + Math.sin(estira * Math.PI) * 1.1;
    this.gota!.position.y = 0.35 - Math.sin(estira * Math.PI) * 0.045;
    this.cejas.forEach((c, i) => { c.position.y = 0.375 + (l.alzado > 0 || l.estado === 'aturdido' ? 0.04 : 0) + Math.sin(t * 2 + i) * 0.006; });

    this.tarro.visible = celebra;
    if (celebra) {
      this.raiz.position.y -= 0.42;
      this.tarro.position.set(l.x + l.mira * 0.15, l.y, 0.95);
    }
    if (l.estado === 'patada') {
      // Barrigazo: todo el cuerpo se va hacia delante
      const a = ATAQUES.patada;
      const f = l.t < a.inicio ? -0.15 * (l.t / a.inicio) : Math.max(0, 1 - Math.max(0, l.t - a.inicio - a.activo) / a.fin);
      this.raiz.position.x += l.mira * f * 0.5;
    }

    const e = l.enjambre;
    this.abejas.visible = true;
    const cabeza = this.partes.cabeza.localToWorld(new THREE.Vector3(0, 0.62, 0));
    this.abejas.children.forEach((g, i) => {
      g.visible = i < 3 || e !== null || celebra;
      const an = t * (e ? 7 + (i % 3) * 1.6 : 2.6 + (i % 3) * 0.5) + i * 2.1;
      let radio = 0.52;
      const p = new THREE.Vector3(Math.cos(an), 0, Math.sin(an));
      if (e) {
        radio = 0.2 + (i % 4) * 0.13;
        p.multiplyScalar(radio).add(new THREE.Vector3(e.x, e.y + Math.sin(an * 1.7 + i) * 0.35, 0.25));
      } else if (celebra) {
        // Corona: todas a la misma altura y repartidas
        const giro = t * 1.6 + (i / 8) * Math.PI * 2;
        p.set(Math.cos(giro) * 0.42, 0.42 + Math.sin(t * 5 + i * Math.PI) * 0.04, Math.sin(giro) * 0.42).add(cabeza);
      } else if (l.alzado > 0) {
        p.set((i - 1) * 0.34, 0.5 + Math.sin(t * 30 + i) * 0.05, 0.25).add(cabeza);
      } else p.multiplyScalar(radio * this.crece).add(cabeza).add(new THREE.Vector3(0, Math.sin(an * 1.6 + i * 2) * 0.16, 0));
      const dx = p.x - g.position.x;
      // Salen volando del sombrero y vuelven, sin dar saltos
      g.position.lerp(p, g.position.lengthSq() === 0 ? 1 : 1 - Math.exp(-dt * 16));
      if (Math.abs(dx) > 0.004) g.rotation.y = dx > 0 ? -0.4 : Math.PI + 0.4;
      g.scale.setScalar(e ? 1.25 : 1);
      g.children[0].rotation.x = 0.6 + Math.sin(t * 90 + i) * 0.5;
      g.children[1].rotation.x = -0.6 - Math.sin(t * 90 + i) * 0.5;
    });
  }

  private dibujarCartero(l: Luchador, dt: number, celebra: boolean) {
    const t = this.tiempo;
    // Cada antena mira a su aire; con un golpe se van las dos hacia atrás.
    const susto = l.estado === 'aturdido' || l.estado === 'ko' ? 1 : 0;
    this.antenas.forEach((g, i) => {
      const s = i ? 1 : -1;
      g.rotation.set(Math.sin(t * (1.7 + i * 0.9) + i * 2) * 0.22 - susto * 0.6, Math.sin(t * (1.1 + i * 0.6) + i) * 0.7, -s * (0.22 + Math.sin(t * (2.3 - i * 0.8)) * 0.14 + susto * 0.4));
    });
    this.banderita!.rotation.x = l.energia >= 50 ? Math.sin(t * 9) * 0.12 : -1.35; // se levanta cuando hay paquete listo
    this.tampon!.visible = l.estado === 'punetazo';
    this.sobre!.visible = celebra;

    const rueda = l.entrega;
    const dentro = rueda !== null || l.girando > 0;
    this.caparazon.visible = dentro;
    if (dentro) {
      this.raiz.visible = false;
      this.caparazon.scale.setScalar(1.25);
      this.caparazon.position.set(l.x, l.y + (rueda ? 0.62 : 0.95), 0);
      if (rueda) {
        const prepara = rueda.t < 0.6;
        this.caparazon.rotation.y = 0;
        this.caparazon.rotation.z -= rueda.dir * dt * (prepara ? 30 : 23);
        if (prepara) this.caparazon.position.x += Math.sin(t * 70) * 0.04;
      } else this.caparazon.rotation.set(0, this.caparazon.rotation.y + dt * 24, 0.2);
    }
    const resbala = l.estado === 'patada' && l.enSuelo;
    this.baba.visible = resbala || (rueda !== null && rueda.t > 0.6 && l.enSuelo);
    this.baba.position.set(l.x, l.y + 0.03, 0.05);
    this.baba.scale.set(l.mira * (rueda ? 1.8 : 1.1), 1, 1);

    const p = l.paquete;
    this.paquete.visible = p !== null;
    if (!p) return;
    this.paquete.position.set(p.x, p.y, 0.05);
    const abierto = p.fase === 'abre';
    this.tapaPaquete.rotation.z = abierto ? p.lado * 1.9 : 0;
    this.tapaPaquete.position.set(abierto ? -p.lado * 0.38 : 0, abierto ? 0.42 : 0.5, 0);
    this.guante.visible = abierto;
    const sale = Math.min(1, p.t / 0.06) * Math.min(1, Math.max(0.05, (0.45 - p.t) / 0.15));
    this.guante.scale.set(p.lado * Math.max(0.05, sale), Math.max(0.2, sale), 1);
    // Tiembla cada vez más según se acerca la hora
    const nervios = p.fase === 'espera' ? Math.max(0, p.t - ESPERA_PAQUETE * 0.5) : 0;
    this.cajaPaquete.rotation.z = p.fase === 'corre' ? Math.sin(t * 40) * 0.12 : Math.sin(t * 45) * nervios * 0.13;
    this.cajaPaquete.scale.y = 1 + Math.abs(Math.sin(t * 20)) * nervios * 0.12;
  }

  private dibujarCirco(l: Luchador, celebra: boolean) {
    const t = this.tiempo;
    const titila = (g: THREE.Object3D) => g.children.forEach((h, i) => { if (i) h.scale.y = 1 + Math.sin(t * 17 + i * 2.3) * 0.35; });
    this.fuegoEspalda!.visible = l.aro === null;
    titila(this.fuegoEspalda!);
    titila(this.aro);
    this.aro.visible = l.aro !== null;
    if (l.aro) {
      this.aro.position.set(l.aro.x, l.aro.y + 0.62, 0.12);
      this.aro.rotation.z = -l.aro.x * 1.9;
    }
    this.barra.visible = l.trapecio > 0;
    this.barra.position.set(l.x, l.y + 2.12, 0);
    this.barra.rotation.z = (l.trapecio - 0.2) * 1.2 * l.mira;
    const p = l.publico;
    this.foco.visible = p !== null;
    if (p) this.foco.position.set(p.foco, 0, 0);
    this.tomates.children.forEach((g, i) => {
      const q = p?.tomates[i];
      g.visible = q !== undefined;
      if (!q) return;
      // Vienen de las gradas: desde la cámara y en arco
      const f = q.t / CAE_TOMATE;
      const lado = Math.sin(q.x * 9) > 0 ? 1 : -1;
      g.position.set(q.x + lado * 3 * (1 - f), q.y + 1.2 + Math.sin(f * Math.PI) * 1.4, (1 - f) * 4);
      g.rotation.set(t * 12, 0, t * 9);
    });
    this.confeti.forEach((m, i) => {
      m.visible = celebra;
      const f = (t * 0.4 + i * 0.137) % 1;
      m.position.set(Math.sin(i * 12.9) * 1.3 + Math.sin(t * 2 + i) * 0.12, 3 - f * 3, Math.cos(i * 7.7) * 0.8);
      m.rotation.set(t * 5 + i, t * 3 + i, 0);
    });
    this.entradas.forEach((m, i) => {
      const f = (t * 0.35 + i / 4) % 1;
      m.position.set((i % 2 ? 0.27 : -0.27) + Math.sin(t * 3 + i) * 0.08, 0.95 - f * 0.93, -0.1 - f * 0.25);
      m.rotation.set(t * 2 + i, 0, Math.sin(t * 3 + i));
    });
  }

  private dibujarColada(l: Luchador, celebra: boolean) {
    const planea = l.flotando && !l.enSuelo;
    this.vela!.visible = planea;
    this.vela!.rotation.z = Math.sin(this.tiempo * 7) * 0.07;
    const pega = l.estado === 'punetazo' && l.t > ATAQUES.punetazo.inicio * 0.6 && l.t < 0.24;
    this.toalla!.suelta.visible = pega;
    this.toalla!.colgada.visible = !pega && !planea;
    const p = l.tendido;
    this.pinza.visible = p?.fase === 'vuela';
    if (p) {
      this.pinza.position.set(p.x, p.y, 0.15);
      this.pinza.rotation.z -= p.dir * 0.35;
    }
    this.tendedero.visible = p?.fase === 'cuelga' || celebra;
    if (celebra) this.tendedero.position.set(l.x + l.mira * 1.7, l.y + 2.35, 0);
    else if (p) this.tendedero.position.set(p.x, p.y + 2.1, 0);
    this.sabanas.children.forEach((g, i) => {
      const s = l.colada?.sabanas[i];
      g.visible = s !== undefined;
      if (!s) return;
      g.position.set(s.x, 0.1 + Math.sin(this.tiempo * 9 + i * 2) * 0.08, 0.45);
      g.rotation.set(0, Math.sin(this.tiempo * 8 + i) * 0.25, Math.sin(this.tiempo * 6 + i) * 0.1 - l.colada!.dir * 0.15);
    });
  }

  private dibujarMonstruo(l: Luchador, dt: number, celebra: boolean) {
    const k = 1 - Math.exp(-dt * 12);
    // Nunca tiene los tres ojos abiertos a la vez: se van turnando.
    const cerrado = Math.floor(this.tiempo / 1.3) % 3;
    this.ojosMonstruo.forEach((ojo, i) => {
      const meta = celebra || l.estado === 'ko' || i === cerrado ? 0.12 : 0.8;
      ojo.scale.y += (meta - ojo.scale.y) * k;
    });
    const abre = l.aspira ? 2.6 : celebra ? 0.8 + Math.sin(this.tiempo * 2.2) * 0.35 : 0.6;
    this.bocaza!.scale.y += (abre - this.bocaza!.scale.y) * k;
    const hincha = l.inflado ? 1.28 : l.aspira ? 1.14 : celebra ? 1 + Math.sin(this.tiempo * 2.2) * 0.04 : 1;
    const torso = this.partes.torso.scale;
    torso.setScalar(torso.x + (hincha - torso.x) * k);
    this.manta!.visible = this.moco!.visible = celebra;
    this.moco!.scale.setScalar(0.75 + Math.sin(this.tiempo * 2.2) * 0.6);
    // Dormido, sentado en el suelo
    if (celebra) this.raiz.position.y -= 0.42;

    this.viento.visible = l.aspira !== null && l.aspira.t > 0.15;
    this.viento.children.forEach((aro, i) => {
      const f = (this.tiempo * 1.8 + i / 6) % 1;
      aro.position.set(l.x + l.mira * (0.7 + (1 - f) * 4.3), l.y + 1.25, 0.1);
      aro.scale.setScalar(0.3 + (1 - f) * 1.1);
    });

    const c = l.cama;
    this.bajoCama.visible = c !== null;
    if (!c) return;
    this.bajoCama.position.set(c.x, c.y, 0);
    const alerta = c.fase !== 'busca';
    this.ojosCama.forEach((ojo, i) => {
      ojo.scale.y += ((alerta ? 1.25 : i === cerrado ? 0.1 : 0.4) - ojo.scale.y) * k;
      ojo.visible = c.fase !== 'pega';
    });
    this.zarpa.visible = c.fase === 'pega';
    const sube = Math.min(1, c.t / 0.07) * Math.min(1, Math.max(0, (0.27 - c.t) / 0.08));
    this.zarpa.position.set(0, -1.6 + sube * 1.6, 0.2);
    this.zarpa.rotation.z = (0.5 - c.t * 4) * 0.8;
  }

  private dibujarAbuela(l: Luchador, dt: number, celebra: boolean) {
    this.llave!.rotation.z += dt * 4;
    this.llave!.visible = !celebra;
    // Durante la merienda los relojes se paran.
    if (!l.merienda) this.manecillas.forEach((m, i) => { m.rotation.z -= dt * (i % 2 ? 0.8 : 5); });
    this.vapor.forEach((nube, i) => {
      const f = (this.tiempo * 1.1 + i / 4) % 1;
      nube.visible = l.vida < 50;
      nube.position.set(0, 0.67 + f * 0.5, 0.46 + f * 0.12);
      nube.scale.setScalar(0.5 + f * 1.2);
    });
    for (const v of this.ventiladores) {
      v.visible = l.suspendida > 0;
      v.rotation.y += dt * 40;
    }
    // El antebrazo sale disparado con el muelle al dar el puñetazo.
    const estira = l.estado === 'punetazo' && l.t > ATAQUES.punetazo.inicio * 0.6 && l.t < 0.24;
    this.partes.codoD.position.y = estira ? -0.58 : -0.28;
    this.muelle!.visible = estira;
    this.labor!.visible = celebra;
    this.jersey.visible = l.jersey !== null;
    if (l.jersey) {
      this.jersey.position.set(l.jersey.x, l.jersey.y, 0.15);
      this.jersey.rotation.z = Math.sin(this.tiempo * 22) * 0.25;
    }
    this.galletas.children.forEach((g, i) => {
      const dato = l.merienda?.galletas[i];
      g.visible = dato !== undefined;
      if (!dato) return;
      g.position.set(dato.x, dato.y, 0.1);
      g.rotation.z = dato.suelo ? 0.2 : dato.y * 1.5;
    });
  }

  private dibujarCocina(l: Luchador, celebra: boolean) {
    const { sopa, fideo } = l;
    for (const cuenco of this.cuencos) cuenco.visible = celebra;
    this.cucharon!.visible = !celebra;
    this.ollaSuelo.visible = sopa !== null || celebra;
    this.ollaEspalda!.visible = !this.ollaSuelo.visible;
    if (sopa) {
      // Se inclina más cuantos menos golpes le quedan.
      this.ollaSuelo.position.set(sopa.x, sopa.y + 0.03, -0.75);
      this.ollaSuelo.rotation.z = (3 - sopa.aguante) * 0.14 + Math.sin(this.tiempo * 30) * 0.02;
    } else {
      this.ollaSuelo.position.set(l.x - l.mira * 1.15, l.y + 0.03, -0.3);
      this.ollaSuelo.rotation.z = 0;
    }
    const hervor = sopa ? 0.1 : 0.025;
    for (const tapa of this.tapas) {
      tapa.position.y = 0.52 + Math.abs(Math.sin(this.tiempo * 17)) * hervor;
      tapa.rotation.z = Math.sin(this.tiempo * 23) * hervor;
    }
    this.rayos.children.forEach((q, i) => {
      const rayo = sopa?.rayos[i];
      q.visible = rayo !== undefined;
      if (!rayo) return;
      const cae = rayo.t >= AVISO_RAYO;
      q.position.set(rayo.x, rayo.y + 0.03, 0.05);
      q.children[1].scale.setScalar(Math.min(1, rayo.t / AVISO_RAYO));
      q.children[2].visible = cae;
    });
    this.fideo.visible = fideo !== null;
    if (fideo) {
      const desde = l.x + l.mira * 0.5;
      this.fideo.children.forEach((g, i) => {
        const f = i / (this.fideo.children.length - 1);
        g.position.set(desde + (fideo.x - desde) * f, l.y + 1.1 * (1 - f) + 0.3 * f + Math.sin(f * 14 + this.tiempo * 25) * 0.09, 0.15);
      });
    }
  }

  private dibujarCuerda(l: Luchador) {
    const g = l.gancho;
    this.cuerda.visible = g !== null;
    if (!g) return;
    const sube = g.fase === 'sube';
    const mano = new THREE.Vector3(l.x + l.mira * (sube ? 0.15 : 0.55), l.y + (sube ? 1.9 : 1.25), 0.15);
    const tramo = new THREE.Vector3(g.x, g.y, 0.15).sub(mano);
    this.soga.position.copy(mano);
    this.soga.scale.y = Math.max(0.01, tramo.length());
    this.soga.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tramo.normalize());
    this.garfio.position.set(g.x, g.y, 0.15);
    this.garfio.rotation.z = sube ? 0 : l.mira * -Math.PI / 2;
  }

  private calcular(l: Luchador, dt: number, celebra: boolean): Pose {
    const p: Pose = { ...REPOSO };
    if (l.estado === 'ko') {
      return { ...p, torso: 0.04, cabeza: 0.2, hombroD: -2.4, hombroI: -2.1, codoD: -0.4, codoI: -0.3, piernaD: -0.2, piernaI: 0.1, rodillaD: 0.6, giro: 0, abre: 0.6 };
    }
    if (celebra && this.ficha.celebracion === 'sombra') {
      return { ...p, torso: 0, cabeza: 0.05, hombroD: -0.75, hombroI: -0.85, codoD: -1.75, codoI: -1.65, abre: -0.45, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if (celebra && this.ficha.celebracion === 'recoge') {
      const f = this.tiempo - this.ganaDesde;
      if (f < 0.95) {
        const an = Math.sin(f * 12) * 0.5;
        return { ...p, torso: 0.1, cabeza: 0.35, hombroD: an, hombroI: -an, codoD: -0.3, codoI: -0.3, abre: 0.08, giro: 0, piernaD: -an, piernaI: an, rodillaD: 0.3, rodillaI: 0.3 };
      }
      if (f < 1.9) return { ...p, torso: 1.35, cabeza: 0.1, hombroD: -1.6, hombroI: -0.6, codoD: -0.1, codoI: -0.4, abre: 0.05, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.1, rodillaI: 0.1 };
      return { ...p, torso: 0, cabeza: 0.15, hombroD: -1.7, hombroI: 0.05, codoD: -0.9, codoI: -0.1, abre: 0.08, giro: 0, piernaD: 0, piernaI: 0, rodillaD: 0, rodillaI: 0 };
    }
    const gesto = l.truco?.gesto;
    if (gesto === 'alza' || (celebra && l.truco && this.ficha.id !== 'carrete')) {
      const b = Math.sin(this.tiempo * (this.ficha.id === 'tramoya' ? 13 : 7)) * 0.3;
      return { ...p, torso: -0.08, cabeza: -0.15, hombroD: -2.7 + b, hombroI: -2.7 - b, codoD: -0.3, codoI: -0.3, abre: 0.4, giro: 0, piernaD: celebra ? b * 0.6 : 0.2, piernaI: celebra ? -b * 0.6 : -0.2, rodillaD: 0.25, rodillaI: 0.25 };
    }
    if (gesto === 'lanza') return { ...p, torso: 0.25, cabeza: 0, hombroD: -1.65, codoD: -0.1, hombroI: 0.5, codoI: -0.6, abre: 0.15, giro: -0.4, piernaD: 0.5, piernaI: -0.5 };
    if (gesto === 'foto' || (celebra && this.ficha.id === 'carrete')) return { ...p, torso: 0.05, cabeza: 0, hombroD: -1.9, hombroI: -1.9, codoD: -1.7, codoI: -1.7, abre: 0.35, giro: 0, piernaD: 0.15, piernaI: -0.15 };
    if (gesto === 'gira') return { ...p, torso: 0, cabeza: 0, hombroD: -1.4, hombroI: -1.4, codoD: -0.1, codoI: -0.1, abre: 1.2, giro: 0, piernaD: 0, piernaI: 0 };
    if (l.tumbado > 0 || (celebra && this.ficha.celebracion === 'cincominutos')) {
      // Manos en la nuca y una pierna cruzada
      return { ...p, torso: 0, cabeza: 0.25, hombroD: -2.7, hombroI: -2.7, codoD: -2.1, codoI: -2.1, abre: 0.5, giro: 0, piernaD: -0.95, piernaI: -0.65, rodillaD: 1.05 + Math.sin(this.tiempo * 3) * 0.12, rodillaI: 1.25 };
    }
    if (this.relojEspalda && l.inflado && !l.enSuelo) {
      return { ...p, torso: -0.1, cabeza: -0.5, hombroD: -2.6, hombroI: -2.6, codoD: -0.1, codoI: -0.1, abre: 0.7, giro: 0, piernaD: 0.15, piernaI: 0.15, rodillaD: 0.3, rodillaI: 0.3 };
    }
    if (l.plazo?.fase === 'suena') {
      return { ...p, torso: -0.15, cabeza: -0.3, hombroD: -2.9, hombroI: -2.9, codoD: -0.2, codoI: -0.2, abre: 0.3, giro: 0 };
    }
    if (l.agachado > 0) {
      // Atándose la zapatilla
      return { ...p, torso: 1.25, cabeza: 0.3, hombroD: -1.3, hombroI: -1.3, codoD: -0.3, codoI: -0.3, abre: -0.05, giro: 0, piernaD: -1.2, piernaI: 0.35, rodillaD: 1.6, rodillaI: 1.3 };
    }
    if (l.bandada > 0) {
      return { ...p, torso: -0.05, cabeza: -0.3, hombroD: -2.9, hombroI: -2.9, codoD: -0.1, codoI: -0.1, abre: 0.25, giro: 0, piernaD: Math.sin(this.tiempo * 12) * 0.4, piernaI: -Math.sin(this.tiempo * 12) * 0.4, rodillaD: 0.5, rodillaI: 0.5 };
    }
    if (this.ficha.suerte && l.estado === 'punetazo') {
      // ¡Achís!: coge aire y cabezazo
      const da = l.t > ATAQUES.punetazo.inicio * 0.7;
      return { ...p, torso: da ? 0.85 : -0.35, cabeza: da ? 0.45 : -0.5, hombroD: da ? 0.7 : -1.2, hombroI: da ? 0.7 : -1.2, codoD: da ? -0.3 : -1.8, codoI: da ? -0.3 : -1.8, abre: 0.15, giro: 0, piernaD: 0.35, piernaI: -0.35 };
    }
    if (l.volado) {
      return { ...p, torso: -0.1, cabeza: -0.45, hombroD: l.volado.t < 0.2 ? -1.6 : -2.2, codoD: -0.5, hombroI: 0.1, codoI: -0.3, abre: 0.1, giro: 0 };
    }
    if (celebra && this.ficha.celebracion === 'ganoyo') {
      const b = Math.sin(this.tiempo * 16) * 0.35;
      return { ...p, torso: -0.08, cabeza: -0.2, hombroD: -2.8 + b, hombroI: -2.8 - b, codoD: -0.25, codoI: -0.25, abre: 0.35, giro: 0, piernaD: -0.3, piernaI: 0.1, rodillaD: 0.7, rodillaI: 0.3 };
    }
    if (l.zapatilla?.fase === 'pasos') {
      // Llama a su madre con las manos de altavoz
      return { ...p, torso: -0.2, cabeza: -0.35, hombroD: -1.9, hombroI: -1.9, codoD: -1.75, codoI: -1.75, abre: -0.1, giro: 0 };
    }
    if (this.ficha.punoCera && l.estado === 'patada') {
      const sale = l.t > ATAQUES.patada.inicio;
      return { ...p, torso: sale ? 0.25 : -0.2, hombroD: sale ? -1.55 : -2.6, hombroI: sale ? -1.5 : -2.2, codoD: sale ? -0.05 : -0.8, codoI: sale ? -0.1 : -0.8, abre: 0.1, giro: 0, piernaD: 0.45, piernaI: -0.4 };
    }
    if (celebra && this.ficha.celebracion === 'siesta') {
      return { ...p, torso: 0.1, cabeza: 0.15, hombroD: -2.7, codoD: -0.7, hombroI: -0.3, codoI: -0.9, abre: 0.1, giro: 0, piernaD: -0.35, piernaI: 0.05, rodillaD: 0.6, rodillaI: 0.1 };
    }
    if (celebra && this.ficha.celebracion === 'apagar') {
      return { ...p, torso: 0, cabeza: 0, hombroD: -1.5, codoD: -0.1, hombroI: 0.05, codoI: -0.05, abre: 0.05, giro: 0, piernaD: 0, piernaI: 0, rodillaD: 0, rodillaI: 0 };
    }
    if (l.festin) {
      return { ...p, torso: -0.1, cabeza: -0.35, hombroD: -2.6, hombroI: -2.6, codoD: -0.2, codoI: -0.2, abre: 0.25, giro: 0, piernaD: 0.1, piernaI: -0.1, rodillaD: 0.1, rodillaI: 0.1 };
    }
    if (this.ficha.reloj && l.estado === 'patada') {
      // No da patadas: señala hacia abajo y el reloj cae
      const cae = l.t > ATAQUES.patada.inicio * 0.6;
      return { ...p, torso: cae ? 0.2 : -0.1, hombroD: cae ? -1 : -2.9, codoD: -0.05, hombroI: 0.2, codoI: -0.2, abre: 0.1, giro: 0.1, piernaD: 0.1, piernaI: -0.1 };
    }
    if (celebra && this.ficha.celebracion === 'nomolestar') {
      const f = this.tiempo - this.ganaDesde;
      const s = f < 0.9 ? Math.sin((f / 0.9) * Math.PI) : 0;
      const anda = f > 1.1 ? Math.sin(f * 14) * 0.5 : 0;
      return { ...p, torso: s * 0.95, cabeza: s * 0.25, hombroD: -0.9 * s - 0.1 + anda, codoD: -1.5 * s - 0.15, hombroI: 0.5 * s - 0.1 - anda, codoI: -0.3, abre: 0.12 + s * 0.4, giro: 0, hunde: s * 0.06, piernaD: s * 0.35 - anda, piernaI: -s * 0.2 + anda, rodillaD: 0.1, rodillaI: 0.1 };
    }
    if (this.ficha.poder === 'puerta' && l.estado === 'patada') {
      // Encoge la rodilla y empuja de frente, como quien abre de una patada
      const a = ATAQUES.patada;
      return l.t < a.inicio * 0.8 || l.t > a.inicio + a.activo + 0.1
        ? { ...p, torso: 0.1, piernaD: -1.5, rodillaD: 1.9, piernaI: 0.1, rodillaI: 0.2, hombroD: 0.4, hombroI: -0.5, codoD: -1, codoI: -1.2, abre: 0.3, giro: 0 }
        : { ...p, torso: -0.4, cabeza: 0.2, piernaD: -1.65, rodillaD: 0.05, piernaI: 0.25, rodillaI: 0.1, hombroD: 0.7, hombroI: 0.3, codoD: -0.7, codoI: -0.8, abre: 0.5, giro: 0 };
    }
    if (celebra && this.ficha.celebracion === 'reverencia') {
      // Baja despacio, se queda un momento y vuelve a subir
      const s = Math.max(0, Math.min(1, 0.6 + Math.sin(this.tiempo * 1.8)));
      return { ...p, torso: s * 0.95, cabeza: s * 0.3, hombroD: -0.9 * s - 0.2, codoD: -1.5 * s, hombroI: -0.3, codoI: -0.15, abre: 0.25 + s * 0.8, giro: 0, hunde: s * 0.08, piernaD: s * 0.35, piernaI: -s * 0.2, rodillaD: s * 0.3, rodillaI: 0.05 };
    }
    if (l.gesto === 'aupa') {
      // Rodilla flexionada y manos juntas; al estirarse, lanza
      const s = Math.min(1, (l.aupado?.t ?? 0) / 0.12);
      return { ...p, torso: 0.45 - s * 0.45, cabeza: -0.5, hombroD: -1 - s * 1.7, hombroI: -1 - s * 1.7, codoD: -0.35, codoI: -0.35, abre: -0.12, giro: 0, hunde: 0.22 * (1 - s), piernaD: -0.7 * (1 - s), piernaI: 0.2, rodillaD: 0.9 * (1 - s), rodillaI: 0.3 };
    }
    if (l.gesto === 'choca' || (celebra && this.ficha.celebracion === 'cascos')) {
      if (l.gesto || this.chocando) {
        const s = Math.min(1, (l.gesto ? this.tiempo % 100 : this.tiempo - this.ganaDesde) * 5);
        return { ...p, torso: 0.08, cabeza: -0.05, hombroD: -2.35 * s, codoD: -0.25, hombroI: 0.15, codoI: -0.4, abre: 0.06, giro: -0.2, piernaD: 0.15, piernaI: -0.15, rodillaD: 0.1, rodillaI: 0.1 };
      }
      const b = Math.sin(this.tiempo * 7);
      return { ...p, torso: 0.05 + b * 0.05, cabeza: 0.12 + Math.sin(this.tiempo * 14) * 0.12, hombroD: -0.7 - b * 0.5, hombroI: -0.7 + b * 0.5, codoD: -1.5, codoI: -1.5, abre: 0.3, giro: b * 0.3, hunde: 0.07, piernaD: b * 0.4, piernaI: -b * 0.4, rodillaD: 0.3 + b * 0.25, rodillaI: 0.3 - b * 0.25 };
    }
    if (celebra && this.ficha.celebracion === 'patatas') {
      const f = this.fiesta();
      const mira = f > 0.3 && f < 0.85;
      return { ...p, torso: mira ? 0.12 : 0, cabeza: mira ? 0.3 : 0, hombroD: mira ? -0.9 : -0.2, hombroI: mira ? -0.9 : -0.2, codoD: mira ? -0.6 : -0.3, codoI: mira ? -0.6 : -0.3, abre: 0.35, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if ((celebra && this.ficha.celebracion === 'trofeo') || l.duelo) {
      // Sacude el puño tres veces y saca la mano
      const f = l.duelo ? l.duelo.t : this.tiempo % 3;
      const saca = f > (l.duelo ? ELIGE_DUELO : 2.1);
      const s = saca ? 0.55 : Math.abs(Math.sin(f * Math.PI * (l.duelo ? 1 : 1.43)));
      return { ...p, torso: saca ? 0.18 : 0.05, cabeza: saca ? -0.1 : 0.12, hombroD: -0.65 - (1 - s) * 0.8, codoD: saca ? -0.35 : -1.1, hombroI: 0.15, codoI: -0.5, abre: 0.12, giro: saca ? 0.4 : 0.1, piernaD: 0.12, piernaI: -0.15, rodillaD: 0.1, rodillaI: 0.15 };
    }
    if (celebra && this.ficha.celebracion === 'miel') {
      // Sentado: mete la pata en el tarro y se la lleva a la boca
      const s = 0.5 + Math.sin(this.tiempo * 2.4) * 0.5;
      return { ...p, torso: 0.12 - s * 0.1, cabeza: s * 0.18 - 0.05, hombroD: -0.75 - s * 0.75, codoD: -0.35 - s * 1.75, hombroI: -0.75, codoI: -0.5, abre: 0.12, giro: 0, hunde: 0, piernaD: -1.4, piernaI: -1.4, rodillaD: 0.1, rodillaI: 0.1 };
    }
    if (celebra && this.ficha.celebracion === 'carta') {
      // Lee la carta, y de vez en cuando levanta la cabeza sin creérselo
      const s = Math.sin(this.tiempo * 1.6) > 0.55 ? 1 : 0;
      return { ...p, torso: 0.05, cabeza: s ? -0.2 : 0.22, hombroD: s ? -2.3 : -0.4, codoD: s ? -1.9 : -0.5, hombroI: -1.05, codoI: -0.75, abre: s ? 0.35 : 0.05, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if (celebra && this.ficha.celebracion === 'tender') {
      // Se sacude las manos
      const s = Math.sin(this.tiempo * 11) * 0.22;
      return { ...p, torso: 0, cabeza: 0, hombroD: -0.85 + s, hombroI: -0.85 - s, codoD: -1, codoI: -1, abre: -0.4, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if (celebra && this.ficha.celebracion === 'manta') {
      return { ...p, torso: -0.12, cabeza: 0.28, hombroD: -0.35, hombroI: -0.35, codoD: -0.9, codoI: -0.9, abre: 0.25, giro: 0, hunde: 0, piernaD: -1.45, piernaI: -1.45, rodillaD: 0.1, rodillaI: 0.1 };
    }
    if (celebra && this.ficha.celebracion === 'mecedora') {
      const s = Math.sin(this.tiempo * 9) * 0.1;
      return { ...p, torso: 0, cabeza: 0.12, hombroD: -0.7 + s, hombroI: -0.7 - s, codoD: -0.95, codoI: -0.95, abre: -0.2, giro: 0, hunde: 0, piernaD: -1.4, piernaI: -1.4, rodillaD: 1.3, rodillaI: 1.3 };
    }
    if (celebra && this.ficha.celebracion === 'factura') {
      const s = Math.sin(this.tiempo * 4) * 0.12;
      return { ...p, torso: 0.1, cabeza: 0, hombroD: 0.25, hombroI: -1.2 + s, codoD: -0.2, codoI: -0.25, abre: 0.2, giro: 0, hunde: 0, piernaD: -1.4, piernaI: -1.4, rodillaD: 1.2, rodillaI: 1.2 };
    }
    if (celebra && this.ficha.celebracion === 'campana') {
      const s = Math.sin(this.tiempo * 5) * 0.35;
      return { ...p, torso: 0.05, cabeza: 0, hombroD: 0.25, hombroI: 0.25, codoD: -0.2, codoI: -0.2, abre: 0.3, giro: 0, hunde: 0, piernaD: -1.4, piernaI: -1.4, rodillaD: 1.2 + s, rodillaI: 1.2 - s };
    }
    if (celebra && this.ficha.celebracion === 'timon') {
      const s = Math.sin(this.tiempo * 1.8) * 0.3;
      return { ...p, torso: 0.05, cabeza: -0.05, hombroD: -0.95 + s, hombroI: -0.95 - s, codoD: -0.45, codoI: -0.45, abre: 0.15, giro: 0, hunde: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if (celebra && this.ficha.celebracion === 'almohada') {
      return { ...p, torso: 0.05, cabeza: 0, hombroD: -1.75, hombroI: -1.75, codoD: -0.7, codoI: -0.7, abre: -0.05, giro: 0 };
    }
    if (celebra && this.ficha.celebracion === 'cuenco') {
      const s = Math.sin(this.tiempo * 3) * 0.12;
      return { ...p, torso: 0.08, cabeza: 0.05, hombroD: -0.75, hombroI: -1.15 + s, codoD: -0.8, codoI: -0.4, abre: 0.15, giro: 0, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05 };
    }
    if (celebra && this.ficha.celebracion === 'pino') {
      const s = Math.sin(this.tiempo * 5) * 0.18;
      return { ...p, torso: 0, cabeza: 0, hombroD: -3.1, hombroI: -3.1, codoD: 0, codoI: 0, piernaD: 0.25 + s, piernaI: -0.25 + s, rodillaD: 0.3, rodillaI: 0.5, giro: 0, abre: 0.12, hunde: 0 };
    }
    if (celebra) {
      const s = Math.sin(this.tiempo * 9);
      return { ...p, torso: -0.08, cabeza: -0.15, hombroD: -2.9, hombroI: -2.9, codoD: -0.3 + s * 0.25, codoI: -0.3 - s * 0.25, piernaD: 0.05, piernaI: -0.05, rodillaD: 0.05, rodillaI: 0.05, giro: 0, abre: 0.3, hunde: Math.abs(s) * -0.06 };
    }
    if (this.ficha.aspecto.animal === 'maquina' && l.estado === 'patada') {
      return { ...p, torso: -0.15, hombroD: -0.3, hombroI: -0.3, abre: 0.8, giro: 0, hunde: 0.08, piernaD: 0.35, piernaI: -0.35, rodillaD: 0.3, rodillaI: 0.3 };
    }
    if (this.ficha.dobleCorte && l.estado === 'punetazo' && l.t >= SEGUNDO_CORTE - 0.04) {
      return l.t < SEGUNDO_CORTE + 0.1 ? { ...p, giro: -0.75, torso: 0.28, hombroI: -1.75, codoI: -0.05, hombroD: 0.3, codoD: -1.8, abre: 0.02, piernaI: 0.5, piernaD: -0.6, hunde: 0.09 } : p;
    }
    if (this.ficha.aspecto.animal === 'piedra' && (l.estado === 'punetazo' || l.estado === 'patada')) {
      const a = ATAQUES[l.estado];
      const pega = l.t >= a.inicio * 0.75 && l.t < a.inicio + a.activo + 0.07;
      if (l.estado === 'punetazo') {
        // Martillazo de arriba abajo con los dos puños
        return pega ? { ...p, torso: 0.55, hombroD: -1.1, hombroI: -1.1, codoD: -0.1, codoI: -0.1, abre: -0.15, giro: 0, hunde: 0.14 } : { ...p, torso: -0.2, hombroD: -2.9, hombroI: -2.9, codoD: -0.7, codoI: -0.7, abre: -0.1, giro: 0 };
      }
      return pega ? { ...p, torso: 0.95, cabeza: 0.35, hombroD: 0.9, hombroI: 0.9, codoD: -0.3, codoI: -0.3, abre: 0.5, giro: 0, piernaD: 0.6, piernaI: -0.3, hunde: 0.1 } : { ...p, torso: -0.45, cabeza: -0.4, abre: 0.5, giro: 0 };
    }
    if (l.voltereta > 0) {
      return { ...p, torso: 0.7, cabeza: 0.5, hombroD: -1.6, hombroI: -1.6, codoD: -0.2, codoI: -0.2, abre: 0.9, giro: 0, piernaD: -1.7, piernaI: -1.7, rodillaD: 1.8, rodillaI: 1.8 };
    }
    if (this.ficha.aspecto.animal === 'oso' && (l.estado === 'punetazo' || l.estado === 'patada')) {
      const a = ATAQUES[l.estado];
      const pega = l.t >= a.inicio * 0.6 && l.t < a.inicio + a.activo + 0.06;
      if (l.estado === 'punetazo') {
        // Zarpazo ancho, con todo el brazo
        if (l.t < a.inicio * 0.6) return { ...p, giro: -0.7, hombroD: -1.9, codoD: -0.7, abre: 0.9 };
        return pega ? { ...p, giro: 1.05, torso: 0.3, hombroD: -1.5, codoD: -0.15, abre: 0.25, piernaI: -0.6, piernaD: 0.55, hunde: 0.09 } : p;
      }
      return pega
        ? { ...p, torso: -0.42, cabeza: 0.3, hombroD: 0.8, hombroI: 0.8, codoD: -0.5, codoI: -0.5, abre: 0.7, giro: 0, piernaD: 0.55, piernaI: 0.3, rodillaD: 0.1, rodillaI: 0.3 }
        : { ...p, torso: 0.3, hombroD: 0.3, hombroI: 0.3, abre: 0.6, giro: 0, hunde: 0.12, rodillaD: 0.6, rodillaI: 0.6 };
    }
    if (l.alzado > 0) {
      // En volandas, pataleando de miedo
      const s = Math.sin(this.tiempo * 28);
      return { ...p, torso: 0, cabeza: 0.25, hombroD: -2.2 + s * 0.3, hombroI: -2.2 - s * 0.3, codoD: -0.9, codoI: -0.9, abre: 0.6, giro: 0, piernaD: s * 0.8, piernaI: -s * 0.8, rodillaD: 0.9, rodillaI: 0.9 };
    }
    if (l.estado === 'poder' && l.gigante) {
      return { ...p, torso: -0.3, cabeza: -0.5, hombroD: -2.2, hombroI: -2.2, codoD: -1.5, codoI: -1.5, abre: 0.1, giro: 0, hunde: 0.05 };
    }
    if (l.estado === 'punetazo') {
      const a = ATAQUES.punetazo;
      if (l.t < a.inicio * 0.6) return { ...p, giro: -0.4, hombroD: 0.5, codoD: -2.1 };
      if (l.t < a.inicio + a.activo + 0.05) {
        return { ...p, giro: 0.75, torso: 0.28, hombroD: -1.75, codoD: -0.05, abre: 0.02, piernaI: -0.6, piernaD: 0.55, hunde: 0.09 };
      }
      return p;
    }
    if (l.estado === 'patada') {
      const a = ATAQUES.patada;
      if (l.t < a.inicio * 0.65) return { ...p, torso: -0.1, piernaD: -1.2, rodillaD: 2, piernaI: 0.05, rodillaI: 0.15 };
      if (l.t < a.inicio + a.activo + 0.06) {
        return { ...p, torso: -0.5, cabeza: 0.3, piernaD: -1.75, rodillaD: 0.02, piernaI: 0.12, rodillaI: 0.05, hombroD: 0.5, codoD: -0.7, abre: 0.5, giro: -0.3 };
      }
      return p;
    }
    if (l.estado === 'poder') {
      if (this.ficha.poder === 'aspiradora') {
        return { ...p, torso: l.aspira ? -0.12 : 0.1, cabeza: l.aspira ? -0.2 : 0, hombroD: -0.9, hombroI: -0.9, codoD: -0.4, codoI: -0.4, abre: 0.9, giro: 0, hunde: 0.08 };
      }
      if (this.ficha.poder === 'susto') {
        return { ...p, torso: -0.2, cabeza: -0.1, hombroD: -2.4, hombroI: -2.4, codoD: -0.9, codoI: -0.9, abre: 0.5, giro: 0, hunde: -0.08 };
      }
      if (this.ficha.poder === 'onda') {
        return { ...p, torso: 0.3, cabeza: -0.1, hombroD: -1.2, hombroI: -1.2, codoD: 0, codoI: 0, abre: 1.1, giro: 0, hunde: 0.1 };
      }
      return l.gancho?.fase === 'sube'
        ? { ...p, torso: 0, hombroD: -2.95, codoD: 0, hombroI: 0.4, codoI: -0.4, piernaD: 0.5, piernaI: -0.7, rodillaD: 0.9, rodillaI: 1.2, giro: 0.1 }
        : { ...p, torso: 0.18, hombroD: -1.65, codoD: 0, hombroI: 0.5, giro: 0.55, piernaD: 0.5, piernaI: -0.6, hunde: 0.09 };
    }
    if (l.estado === 'aturdido') {
      return { ...p, torso: -0.42, cabeza: -0.4, hombroD: -0.3, hombroI: -0.2, codoD: -0.6, codoI: -0.6, abre: 0.7, giro: -0.3, hunde: 0.08 };
    }
    if (l.bloqueando) {
      return { ...p, torso: 0.22, cabeza: 0.15, hombroD: -1.45, hombroI: -1.5, codoD: -1.7, codoI: -1.75, abre: -0.22, giro: 0, hunde: 0.12, piernaD: 0.4, piernaI: -0.55, rodillaD: 0.45, rodillaI: 0.65 };
    }
    if (!l.enSuelo && l.flotando && this.ficha.planea) {
      const s = Math.sin(this.tiempo * 5) * 0.15;
      return { ...p, torso: 0.15, cabeza: -0.1, hombroD: -2.8, hombroI: -2.8, codoD: -0.1, codoI: -0.1, abre: 0.35, giro: 0, piernaD: 0.5 + s, piernaI: 0.35 - s, rodillaD: 0.5, rodillaI: 0.6 };
    }
    if (l.trapecio > 0) {
      return { ...p, torso: -0.15, cabeza: -0.15, hombroD: -3, hombroI: -3, codoD: 0, codoI: 0, abre: 0.12, giro: 0, piernaD: -0.9, piernaI: -0.7, rodillaD: 0.3, rodillaI: 0.5 };
    }
    if (!l.enSuelo && l.inflado) {
      return { ...p, torso: -0.1, hombroD: -1.2, hombroI: -1.2, codoD: -0.2, codoI: -0.2, abre: 1.1, giro: 0, piernaD: -1.3, piernaI: -1.3, rodillaD: 0.2, rodillaI: 0.2 };
    }
    if (!l.enSuelo && l.flotando && this.ficha.paraguas) {
      const s = Math.sin(this.tiempo * 5) * 0.2;
      return { ...p, torso: 0, hombroD: -2.95, codoD: 0, hombroI: -0.3, codoI: -0.5, abre: 0.1, giro: 0, piernaD: 0.15 + s, piernaI: 0.15 - s, rodillaD: 0.4, rodillaI: 0.4 };
    }
    if (!l.enSuelo && (l.marea || (l.flotando && l.vy <= 0))) {
      // Nadar o flotar: brazadas lentas y pies de rana
      const s = Math.sin(this.tiempo * 6);
      return { ...p, torso: 0.35, cabeza: -0.3, hombroD: -1.6 + s * 0.5, hombroI: -1.6 - s * 0.5, codoD: -0.3, codoI: -0.3, abre: 0.7, piernaD: 0.4 + s * 0.4, piernaI: 0.4 - s * 0.4, rodillaD: 0.5, rodillaI: 0.5, giro: s * 0.15 };
    }
    if (!l.enSuelo) {
      return l.vy > 0
        ? { ...p, hombroD: -2.2, hombroI: -1.9, codoD: -0.6, piernaD: 0.35, piernaI: -1.1, rodillaD: 0.8, rodillaI: 1.4 }
        : { ...p, hombroD: -1.6, hombroI: -1.6, abre: 0.9, codoD: -0.4, codoI: -0.4, piernaD: 0.1, piernaI: -0.5, rodillaI: 0.7 };
    }
    if (Math.abs(l.vx) > 0.6) {
      const sentido = Math.sign(l.vx) * l.mira;
      this.fase += Math.abs(l.vx) * dt * 2.3 * sentido;
      const s = Math.sin(this.fase);
      const co = Math.cos(this.fase);
      return {
        ...p, torso: 0.24 * sentido, giro: s * 0.25, piernaD: -s * 0.85, piernaI: s * 0.85,
        rodillaD: 0.25 + Math.max(0, co) * 1.1, rodillaI: 0.25 + Math.max(0, -co) * 1.1,
        hombroD: s * 0.8 - 0.2, hombroI: -s * 0.8 - 0.2, hunde: 0.04 - Math.abs(co) * 0.06,
      };
    }
    const r = Math.sin(this.tiempo * 4.5);
    return { ...p, hunde: 0.05 + r * 0.018, hombroD: p.hombroD + r * 0.05, hombroI: p.hombroI - r * 0.05 };
  }

  liberar() {
    for (const grupo of this.grupos) {
      grupo.removeFromParent();
      grupo.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    }
    this.materiales.forEach((m) => m.dispose());
    this.pantalla?.textura.dispose();
    this.texturas.forEach((t) => t.dispose());
  }
}
