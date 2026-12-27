/** Noche con estrellas dentro, ojos que se abren y murciélagos: lo de Pesadilla, su mascota y la arena. */
import * as THREE from 'three';
import { dibujo, tinta } from './muneco';

export const relojNoche = { value: 0 };
const cielos = new Map<string, THREE.ShaderMaterial>();
/** Las estrellas están quietas en la pantalla: el cuerpo es como una ventana a la noche. */
export function noche(color: number, borde: number) {
  const k = `${color}-${borde}`;
  let m = cielos.get(k);
  if (!m) cielos.set(k, m = new THREE.ShaderMaterial({
    uniforms: { t: relojNoche, color: { value: new THREE.Color(color) }, borde: { value: new THREE.Color(borde) } },
    vertexShader: /* glsl */`
varying vec3 v;
varying vec3 n;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  v = mv.xyz;
  n = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */`
uniform float t;
uniform vec3 color, borde;
varying vec3 v;
varying vec3 n;
float azar(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float estrellas(vec2 q, float corte) {
  vec2 c = floor(q);
  float h = azar(c);
  vec2 sitio = .25 + .5 * vec2(azar(c + 7.3), azar(c + 3.1));
  float d = length(fract(q) - sitio);
  return step(corte, h) * smoothstep(.2, .03, d) * (.55 + .45 * sin(t * (1.5 + h * 3.) + h * 40.));
}
void main() {
  vec2 q = v.xy / -v.z;
  float canto = pow(1. - max(0., dot(normalize(n), normalize(-v))), 2.2);
  float nube = .5 + .5 * sin(q.x * 38. + sin(q.y * 29. + t * .3) * 2.);
  vec3 c = color * (.75 + nube * .55) + borde * canto * .85;
  float e = estrellas(q * 62. + vec2(t * .12, 0.), .45) + estrellas(q * 110. - vec2(t * .07, 0.), .6) * .7;
  c += vec3(1., .96, .82) * e;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }));
  return m;
}
const esfera = (r: number, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 26, 18).scale(x, y, z);
const plano = (color: number) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

/** Ojo mirando a +z. `abre(0)`, cerrado; `abre(1)`, de par en par. */
export function ojo(padre: THREE.Object3D, r: number, iris: number, parpado: THREE.Material, pestana = 0xffffff) {
  const g = new THREE.Group();
  padre.add(g);
  const pon = (geo: THREE.BufferGeometry, m: THREE.Material, z = 0, donde: THREE.Object3D = g) => {
    const x = new THREE.Mesh(geo, m);
    x.position.z = z;
    donde.add(x);
    return x;
  };
  pon(esfera(r), plano(0xfff7e2)).add(new THREE.Mesh(esfera(r), tinta));
  const mira = new THREE.Group();
  g.add(mira);
  // Casquetes pegados a la bola, para que los párpados los tapen bien
  const casquete = (k: number, ancho: number) => new THREE.SphereGeometry(r * k, 32, 12, 0, Math.PI * 2, 0, ancho).rotateX(Math.PI / 2);
  pon(casquete(1.012, 0.7), plano(new THREE.Color(iris).multiplyScalar(0.55).getHex()), 0, mira);
  pon(casquete(1.022, 0.6), plano(iris), 0, mira);
  pon(esfera(r, 0.17, 0.44, 0.2), plano(0x120a1e), r * 0.87, mira);
  pon(esfera(r * 0.1), plano(0xffffff), 0, mira).position.set(-r * 0.24, r * 0.26, r * 0.95);
  const tapas = [1, -1].map((s) => {
    const eje = new THREE.Group();
    g.add(eje);
    pon(new THREE.SphereGeometry(r * 1.1, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, s, 1), parpado, 0, eje).material = Object.assign(parpado, { side: THREE.DoubleSide });
    const raya = new THREE.Mesh(new THREE.TorusGeometry(r * 1.11, r * 0.055, 8, 30, Math.PI).rotateX(Math.PI / 2), plano(pestana));
    eje.add(raya);
    if (s > 0) for (let i = -2; i <= 2; i++) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(r * 0.06, r * 0.4, 6).rotateX(Math.PI / 2).translate(0, 0, r * 1.22), plano(pestana));
      p.rotation.set(0.55, i * 0.42, 0, 'YXZ');
      eje.add(p);
    }
    return { eje, s };
  });
  const abre = (k: number) => {
    // Cerrado, la raya queda un poco por debajo del centro
    for (const { eje, s } of tapas) eje.rotation.x = s > 0 ? 0.22 - k * 1.25 : 0.22 + k * 0.75;
  };
  abre(0);
  return { g, mira, abre };
}

export function murcielago(padre: THREE.Object3D, color: number, ojos: number, e = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(e);
  padre.add(g);
  const piel = dibujo(color);
  const pon = (geo: THREE.BufferGeometry, x: number, y: number, z: number, m: THREE.Material = piel) => {
    const q = new THREE.Mesh(geo, m);
    q.position.set(x, y, z);
    if (m === piel) q.add(new THREE.Mesh(geo, tinta));
    g.add(q);
    return q;
  };
  pon(esfera(0.13, 1, 1.05, 0.9), 0, 0, 0);
  for (const s of [-1, 1]) {
    pon(new THREE.ConeGeometry(0.045, 0.14, 8), 0.07 * s, 0.15, 0).rotation.z = -0.25 * s;
    pon(esfera(0.03), 0.05 * s, 0.03, 0.115, plano(ojos));
    pon(new THREE.ConeGeometry(0.012, 0.05, 6).rotateX(Math.PI), 0.025 * s, -0.07, 0.11, plano(0xffffff));
  }
  const alas = [-1, 1].map((s) => {
    const eje = new THREE.Group();
    eje.position.x = 0.09 * s;
    const f = new THREE.Shape();
    f.moveTo(0, 0.06);
    f.quadraticCurveTo(0.22, 0.27, 0.52, 0.16);
    f.quadraticCurveTo(0.46, 0.02, 0.44, -0.1);
    f.quadraticCurveTo(0.36, -0.01, 0.27, -0.13);
    f.quadraticCurveTo(0.17, -0.02, 0, -0.08);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.015, bevelEnabled: false }).scale(s, 1, 1);
    const m = new THREE.Mesh(geo, piel.clone());
    (m.material as THREE.Material).side = THREE.DoubleSide;
    eje.add(m);
    g.add(eje);
    return { eje, s };
  });
  return { g, aletea: (t: number) => alas.forEach(({ eje, s }) => { eje.rotation.y = s * Math.sin(t * 24) * 0.75; eje.rotation.z = s * Math.sin(t * 24) * 0.35; }) };
}

/** Luna en cuarto, plana y encendida. Cuanto más `hueca`, más fina. */
export function geoLuna(r: number, hueca = 0.35) {
  const f = new THREE.Shape();
  f.absarc(0, 0, r, 0.9, Math.PI * 2 - 0.9, false);
  f.quadraticCurveTo(-r * hueca, 0, Math.cos(0.9) * r, Math.sin(0.9) * r);
  return new THREE.ExtrudeGeometry(f, { depth: r * 0.22, bevelEnabled: false, curveSegments: 26 });
}

/** Las tres pesadillas, con los pies en y = 0. `mueve(k, t)`: k de 0 (escondida) a 1 (fuera). */
export interface Bicho { g: THREE.Group; mueve(k: number, t: number): void }
export function pesadilla(padre: THREE.Object3D, cual: number, color: number, luz: number): Bicho {
  const g = new THREE.Group();
  padre.add(g);
  const mats = new Map<number, THREE.Material>();
  const pon = (donde: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0) => {
    if (!mats.has(c)) mats.set(c, dibujo(c));
    const m = new THREE.Mesh(geo, mats.get(c)!);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, tinta));
    donde.add(m);
    return m;
  };
  const brilla = (donde: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, plano(c));
    m.position.set(x, y, z);
    donde.add(m);
    return m;
  };
  const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  const cono = (r: number, h: number, n = 10) => new THREE.ConeGeometry(r, h, n);
  const cil = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 20);
  if (cual === 0) {
    // Cama con dientes: el colchón es la mandíbula y la colcha, el paladar
    const cuerpo = new THREE.Group();
    g.add(cuerpo);
    for (const x of [-1.05, 1.05]) for (const z of [-0.5, 0.5]) pon(cuerpo, cil(0.08, 0.05, 0.5), 0x4a2c3a, x, 0.25, z);
    pon(cuerpo, caja(2.3, 0.28, 1.2), 0x6b3f4c, 0, 0.5);
    pon(cuerpo, caja(2.15, 0.2, 1.1), 0xf2e6ee, 0, 0.72);
    pon(cuerpo, caja(0.16, 1.7, 1.3), 0x6b3f4c, -1.2, 1.05);
    for (const z of [-0.33, 0.33]) { brilla(cuerpo, esfera(0.17), luz, -1.08, 1.45, z); brilla(cuerpo, esfera(0.07), 0x120a1e, -0.94, 1.45, z); pon(cuerpo, esfera(0.12), 0x6b3f4c, -1.2, 1.95, z * 1.7); }
    const tapa = new THREE.Group();
    tapa.position.set(-1.1, 0.95, 0);
    cuerpo.add(tapa);
    pon(tapa, caja(2.3, 0.22, 1.25), color, 1.15, 0.12);
    pon(tapa, caja(0.5, 0.2, 0.9), 0xffffff, 0.35, 0.3);
    const lengua = pon(cuerpo, new THREE.CapsuleGeometry(0.2, 1, 6, 12).rotateZ(Math.PI / 2).scale(1, 0.35, 1), 0xe0507a, 0.35, 0.86);
    for (let i = 0; i < 7; i++) for (const z of [-0.5, 0.5]) {
      pon(cuerpo, cono(0.09, 0.3), 0xfff6e0, -0.8 + i * 0.3, 0.95, z);
      pon(tapa, cono(0.09, 0.3).rotateX(Math.PI), 0xfff6e0, 0.42 + i * 0.3, -0.12, z);
    }
    return { g, mueve: (k, t) => { cuerpo.position.y = (k - 1) * 2.2; tapa.rotation.z = 0.35 + 0.65 * Math.abs(Math.sin(t * 7)); lengua.scale.x = 1 + Math.sin(t * 9) * 0.1; } };
  }
  if (cual === 1) {
    // Payaso de caja, con muelle y mazo
    pon(g, caja(1, 0.85, 0.9), color, 0, 0.43);
    for (const [x, y] of [[-0.25, 0.25], [0.25, 0.25], [0, 0.5], [-0.25, 0.7], [0.25, 0.7]]) brilla(g, esfera(0.07, 1, 1, 0.3), luz, x, y, 0.46);
    pon(g, caja(1.05, 0.08, 0.95), luz, -0.5, 1.2).rotation.z = 1.2;
    const muelle = Array.from({ length: 7 }, () => pon(g, new THREE.TorusGeometry(0.2, 0.04, 8, 22).rotateX(Math.PI / 2 + 0.12), 0xb8bccb));
    const c = new THREE.Group();
    g.add(c);
    pon(c, new THREE.ConeGeometry(0.36, 0.6, 20), color, 0, 0.1);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; pon(c, esfera(0.11), i % 2 ? 0xffffff : luz, Math.sin(a) * 0.26, 0.36, Math.cos(a) * 0.26); }
    pon(c, esfera(0.32), 0xf6efe6, 0, 0.7);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) pon(c, esfera(0.15), 0xff5a2a, 0.3 * s, 0.7 + i * 0.13, -0.05);
      brilla(c, esfera(0.08, 1, 1.4, 0.5), 0x120a1e, 0.12 * s, 0.78, 0.27);
      brilla(c, esfera(0.03), luz, 0.12 * s, 0.78, 0.32);
    }
    pon(c, esfera(0.085), 0xe8202e, 0, 0.67, 0.33);
    brilla(c, new THREE.TorusGeometry(0.17, 0.045, 8, 22, Math.PI).rotateZ(Math.PI), 0xb0102a, 0, 0.62, 0.25);
    for (let i = -2; i <= 2; i++) brilla(c, cono(0.03, 0.09, 6).rotateX(Math.PI), 0xffffff, i * 0.06, 0.5 + i * i * 0.012, 0.31);
    pon(c, cono(0.15, 0.42), luz, 0.05, 1.12).rotation.z = -0.2;
    const mazo = new THREE.Group();
    mazo.position.set(0.25, 0.25, 0.2);
    c.add(mazo);
    pon(mazo, cil(0.05, 0.05, 1.1), 0x8a5a34, 0, 0.55);
    pon(mazo, cil(0.27, 0.27, 0.65).rotateZ(Math.PI / 2), 0xe8202e, 0, 1.2);
    for (const s of [-1, 1]) pon(mazo, cil(0.29, 0.29, 0.09).rotateZ(Math.PI / 2), luz, 0.3 * s, 1.2);
    return { g, mueve: (k, t) => {
      const y = 0.75 + k * 1.05 + Math.sin(t * 15) * 0.07 * k;
      c.position.set(Math.sin(t * 9) * 0.1 * k, y, 0);
      c.scale.setScalar(0.3 + 0.7 * Math.min(1, k * 1.6));
      muelle.forEach((m, i) => { m.position.set(c.position.x * (i / 7), 0.6 + ((y - 0.65) * i) / 7, 0); });
      mazo.rotation.z = 0.9 - 2.5 * Math.max(0, k * 2 - 1) ** 2;
    } };
  }
  // Araña con muchos ojos, colgada de su hilo
  const c = new THREE.Group();
  g.add(c);
  const hilo = brilla(g, caja(0.03, 12, 0.03), 0xffffff, 0, 8, 0);
  pon(c, esfera(0.52, 1, 0.95, 1), color, 0, 0.45, -0.25);
  brilla(c, geoLuna(0.2), luz, 0, 0.6, 0.27);
  pon(c, esfera(0.32), color, 0, 0, 0.2);
  for (const [x, y, r] of [[-0.12, 0.06, 0.09], [0.12, 0.06, 0.09], [-0.24, 0.13, 0.05], [0.24, 0.13, 0.05], [-0.06, 0.2, 0.045], [0.06, 0.2, 0.045]]) { brilla(c, esfera(r), luz, x, y, 0.46); brilla(c, esfera(r * 0.45), 0x120a1e, x, y - 0.01, 0.46 + r * 0.75); }
  for (const s of [-1, 1]) pon(c, cono(0.05, 0.24).rotateX(Math.PI), 0xfff6e0, 0.09 * s, -0.27, 0.36);
  const patas = Array.from({ length: 8 }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    const eje = new THREE.Group();
    eje.position.set(0.24 * s, 0.1, 0.15 - Math.floor(i / 2) * 0.13);
    c.add(eje);
    pon(eje, cil(0.045, 0.055, 0.8), color, 0.33 * s, 0.22).rotation.z = -1 * s;
    pon(eje, cil(0.055, 0.015, 0.95), color, 0.76 * s, 0.02).rotation.z = 0.25 * s;
    return { eje, s, i };
  });
  return { g, mueve: (k, t) => {
    c.position.y = 1.9 + (1 - k) * 8;
    hilo.position.y = c.position.y + 6.7;
    c.rotation.z = Math.sin(t * 3) * 0.08;
    patas.forEach(({ eje, s, i }) => { eje.rotation.z = s * Math.sin(t * 12 + i) * 0.16; eje.rotation.y = -s * (Math.floor(i / 2) - 1.5) * 0.3; });
  } };
}
