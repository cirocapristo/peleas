/** Cuerpos de los personajes 24 al 30: se quita el muñeco normal y se construye otro sobre las mismas articulaciones. */
import * as THREE from 'three';
import type { Luchador } from './combate';
import { tinta } from './muneco';
import type { Personaje } from './personajes';
import { doble, hoja, olas, pico, pon as papel, type Hojas } from './papel';
import { arde, llama } from './llama';
import { guadana, metal, refleja } from './metal';
import { brillo, luzDe, tubo } from './neon';
import { mascara } from './mascaras';
import { agujero } from './agujero';
import { cofre, imitacion, type Arca } from './mimico';
import { cetro, coronaNido, cuervo as pajaro, type Plumas } from './cuervos';
import { vibora } from './viboras';
import { BOTONES, coronaReal, mandoDorado, type Realeza } from './ciro';
import { cajaSorpresa, gorro, sonrisa, type Payasada } from './bufon';
import { espada as espadaViva, mascaraRota, type Acero } from './tajo';
import { alaMurcielago, capa as capaViva, espinas, type Vampiro } from './vampiro';
import { ala as alaAngel, cara as caraAngel, halo, type Angel } from './caido';
import { casco, pulpo, tentaculo, type Bicho } from './kraken';
import { calavera, hueso, pistolon, sombrero, ataud } from './muertos';
import { cerradura, estrellas, llave, simbolo, type Metal } from './mundos';
import { aranaza, paraguas, pata, type Seda } from './arana';
import { cubos } from './cubos';
import { piedra, trasto } from './golem';
import { cascara, dragon as crearDragon, huevo } from './dragon';
import { corona, espadon } from './jefe';
import { cabeza, cadena, fiera, peluda, pon as ponBestia, zarpa } from './monstruo';
import { geoLuna, noche, ojo as ojoNoche, relojNoche } from './noche';
import { Antifaz, Azogue, Bestia, Calambre, Carrete, Cirio, DonaArana, Dragonazo, Eclipse, Enterrador, Fallo, Golem, Ciro, Bufon, Tajo, SinSol, Caido, Kraken, MilViboras, ReyCuervo, Tresmuertes, JefeFinal, Mimico, Pesadilla, Jaque, Pliegue, Tramoya, Vidriera, type IdTruco } from './trucos';

type Partes = Record<'cadera' | 'torso' | 'cabeza' | 'hombroD' | 'hombroI' | 'codoD' | 'codoI' | 'piernaD' | 'piernaI' | 'rodillaD' | 'rodillaI', THREE.Group>;
type Pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x?: number, y?: number, z?: number, borde?: boolean) => THREE.Mesh;
type Caja = (x: number, y: number, z: number, r: number) => THREE.BufferGeometry;
export interface Taller { a: Personaje['aspecto']; p: Partes; raiz: THREE.Object3D; pon: Pon; caja: Caja }
/** Mueve lo que tenga vida propia. */
export type Animar = (l: Luchador, t: number, dt: number, celebra: boolean) => void;

const bola = (r: number, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 26, 18).scale(x, y, z);
const cil = (r1: number, r2: number, h: number, n = 28) => new THREE.CylinderGeometry(r1, r2, h, n);
const disco = (r: number, h: number) => cil(r, r, h, 36).rotateX(Math.PI / 2);
const cono = (r: number, h: number, n = 16) => new THREE.ConeGeometry(r, h, n);
const aro = (r: number, g: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, g, 10, 30, arco);
const capsula = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 6, 14);
const luz = (color: number, opacidad = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad });
const brilla = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, opacidad = 1) => {
  const m = new THREE.Mesh(geo, luz(color, opacidad));
  m.position.set(x, y, z);
  padre.add(m);
  return m;
};
const grupo = (padre: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  padre.add(g);
  return g;
};
/** Quita las piezas del muñeco normal, pero no las articulaciones que cuelgan de ahí. */
const vaciar = (...gs: THREE.Object3D[]) => gs.forEach((g) => g.children.filter((x) => x instanceof THREE.Mesh).forEach((x) => g.remove(x)));
const LADOS = [['D', -1], ['I', 1]] as const;
const suave = (de: number, a: number, dt: number, v = 14) => de + (a - de) * (1 - Math.exp(-dt * v));
const pega = (l: Luchador) => l.estado === 'punetazo' || l.estado === 'patada' || l.estado === 'poder';

/** Ojo grande de dibujos con párpado; devuelve la pupila. */
function ojo(pon: Pon, padre: THREE.Object3D, x: number, y: number, z: number, r: number, iris: number) {
  const g = grupo(padre, x, y, z);
  pon(g, bola(r, 1, 1.1, 0.7), 0xffffff);
  const pupila = grupo(g);
  pon(pupila, bola(r * 0.55, 1, 1.1, 0.5), iris, 0, 0, r * 0.52, false);
  pon(pupila, bola(r * 0.34, 1, 1.1, 0.5), 0x14101c, 0, 0, r * 0.68, false);
  brilla(pupila, bola(r * 0.16), 0xffffff, r * 0.18, r * 0.25, r * 0.82);
  return { g, pupila };
}

/** Cámara de fuelle con patas de trípode: el objetivo es su único ojo. */
function carrete({ a, p, pon, caja }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const c = p.cabeza;
  pon(c, caja(0.76, 0.5, 0.32, 0.06), a.torso, 0, 0.32, -0.04);
  pon(c, caja(0.78, 0.1, 0.34, 0.03), claro, 0, 0.55, -0.04);
  pon(c, caja(0.78, 0.05, 0.34, 0.02), claro, 0, 0.09, -0.04);
  pon(c, caja(0.24, 0.14, 0.22, 0.03), oscuro, 0, 0.65, -0.04);
  brilla(c, caja(0.15, 0.07, 0.02, 0.008), 0x9fe8ff, 0, 0.65, 0.075);
  pon(c, cil(0.06, 0.06, 0.08), 0xe8344e, 0.27, 0.63, -0.02);
  pon(c, disco(0.07, 0.06), oscuro, -0.29, 0.44, 0.13);
  // Bombilla de flash antigua, con su plato
  const flash = grupo(c, -0.3, 0.66, -0.04);
  flash.rotation.z = 0.2;
  pon(flash, cil(0.025, 0.025, 0.18), oscuro, 0, 0.04);
  pon(flash, new THREE.SphereGeometry(0.2, 24, 10, 0, Math.PI * 2, 0, 1.1).rotateX(-Math.PI / 2).scale(1, 1, 0.6), claro, 0, 0.24, 0.12);
  const bombilla = brilla(flash, bola(0.065), 0xfff3b0, 0, 0.24, 0.05);
  // Fuelle y objetivo
  const fuelle = [0, 1, 2, 3].map((i) => pon(c, caja(0.4 - i * 0.025, 0.4 - i * 0.025, 0.035, 0.015), i % 2 ? 0x4a4458 : oscuro, 0, 0.3, 0.13));
  const objetivo = grupo(c, 0, 0.3, 0.3);
  pon(objetivo, disco(0.2, 0.12), claro);
  pon(objetivo, disco(0.175, 0.13), oscuro, 0, 0, 0.012);
  pon(objetivo, bola(0.15, 1, 1, 0.35), 0x2f9fe0, 0, 0, 0.055, false);
  const pupila = grupo(objetivo, 0, 0, 0.1);
  pon(pupila, bola(0.075, 1, 1, 0.35), 0x0c0a16, 0, 0, 0, false);
  brilla(pupila, bola(0.028), 0xffffff, 0.035, 0.045, 0.02);
  const parpados = [-1, 1].map((s) => pon(objetivo, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 26, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(s > 0 ? Math.PI / 2 : -Math.PI / 2), a.torso, 0, 0, 0.115, false));
  // Lengua: la foto que va saliendo
  const foto = grupo(c, 0, 0.06, 0.14);
  pon(foto, caja(0.3, 0.26, 0.012, 0.004), 0xffffff, 0, -0.13);
  brilla(foto, caja(0.24, 0.17, 0.012, 0.002), 0x54c2b0, 0, -0.11, 0.004);
  // Cuerpo: dos bobinas de película y una tira que las une
  pon(p.torso, capsula(0.09, 0.42), oscuro, 0, 0.24);
  const bobinas = [[0.32, 0.27], [0.03, 0.19]].map(([y, r]) => {
    const g = grupo(p.torso, 0, y, 0.02);
    pon(g, disco(r, 0.24), oscuro);
    for (const z of [-0.125, 0.125]) {
      pon(g, disco(r + 0.03, 0.025), claro, 0, 0, z);
      for (let i = 0; i < 5; i++) pon(g, disco(r * 0.24, 0.032), oscuro, Math.cos(i * 1.257) * r * 0.62, Math.sin(i * 1.257) * r * 0.62, z, false);
      pon(g, disco(0.04, 0.05), 0xe8344e, 0, 0, z, false);
    }
    return g;
  });
  // Bufanda de negativos
  const tira = [0, 1, 2, 3, 4].map((i) => {
    const g = grupo(p.torso, 0.14 + i * 0.015, 0.52 - i * 0.15, -0.17 - i * 0.04);
    pon(g, caja(0.17, 0.15, 0.014, 0.004), oscuro);
    brilla(g, caja(0.1, 0.09, 0.02, 0.002), [0xffb03a, 0xff6f9a, 0x59d8ff][i % 3]);
    return g;
  });
  pon(p.torso, aro(0.13, 0.05).rotateX(Math.PI / 2), oscuro, 0, 0.56);
  for (const [lado, s] of LADOS) {
    pon(p[`hombro${lado}`], bola(0.075), claro);
    pon(p[`hombro${lado}`], cil(0.035, 0.035, 0.28), oscuro, 0, -0.14);
    pon(p[`codo${lado}`], bola(0.055), claro);
    pon(p[`codo${lado}`], cil(0.035, 0.035, 0.24), oscuro, 0, -0.12);
    pon(p[`codo${lado}`], cil(0.085, 0.06, 0.07), 0xffffff, 0, -0.2);
    pon(p[`codo${lado}`], bola(0.12), 0xffffff, 0, -0.3);
    pon(p[`codo${lado}`], capsula(0.038, 0.06), 0xffffff, -0.1 * s, -0.27, 0.03).rotation.z = 0.9 * s;
    // Trípode
    pon(p[`pierna${lado}`], cil(0.05, 0.045, 0.36), a.torso, 0, -0.17);
    pon(p[`pierna${lado}`], cil(0.065, 0.065, 0.06), claro, 0, -0.33);
    pon(p[`rodilla${lado}`], cil(0.032, 0.026, 0.34), claro, 0, -0.17);
    pon(p[`rodilla${lado}`], bola(0.075, 1, 0.7, 1.3), oscuro, 0, -0.36, 0.02);
  }
  pon(p.cadera, cil(0.17, 0.13, 0.12), claro, 0, 0);
  const tercera = grupo(p.cadera, 0, -0.04, -0.06);
  pon(tercera, cil(0.05, 0.045, 0.36), a.torso, 0, -0.17);
  pon(tercera, cil(0.03, 0.026, 0.38), claro, 0, -0.52);
  pon(tercera, bola(0.07, 1, 0.7, 1), oscuro, 0, -0.71);
  let zoom = 0;
  let cierre = 0;
  let sale = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Carrete;
    const mira = tr.gesto === 'foto' || l.estado === 'punetazo' || tr.album !== null || (celebra && t % 1.6 < 0.8);
    zoom = suave(zoom, mira ? 0.3 : 0.03 + Math.sin(t * 2) * 0.02, dt, 18);
    objetivo.position.z = 0.23 + zoom;
    fuelle.forEach((f, i) => { f.position.z = 0.12 + (zoom + 0.05) * (i / 4); });
    cierre = suave(cierre, l.estado === 'aturdido' || l.estado === 'ko' || t % 3.7 < 0.12 || l.bloqueando ? 0.02 : 0.19, dt, 30);
    parpados.forEach((q, i) => { q.position.y = (i ? 1 : -1) * cierre; q.visible = cierre < 0.16; });
    pupila.position.set(Math.sin(t * 1.3) * 0.03, Math.cos(t * 1.7) * 0.02, 0.1);
    pupila.scale.setScalar(mira ? 0.7 : 1);
    bobinas.forEach((g, i) => { g.rotation.z -= dt * (1 + Math.abs(l.vx) * 1.5 + (tr.foto ? 6 : 0)) * (i ? 1.5 : 1); });
    tira.forEach((g, i) => { g.rotation.set(0.2 + Math.min(1, Math.abs(l.vx) * 0.12) + Math.sin(t * 5 - i) * 0.12, 0, Math.sin(t * 3 - i * 0.6) * 0.1); });
    sale = suave(sale, tr.gesto === 'foto' || celebra ? 1 : 0, dt, 12);
    foto.visible = sale > 0.05;
    foto.scale.y = Math.max(0.05, sale);
    bombilla.scale.setScalar(tr.gesto === 'foto' ? 2 : 1);
    tercera.rotation.x = 0.35 - Math.sin(t * 9) * Math.min(0.35, Math.abs(l.vx) * 0.06);
  };
}

/** Un teatrillo que anda, con una mano gigante por cabeza que mueve sus propios hilos. */
function tramoya({ a, p, raiz, pon, caja }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const T = p.torso;
  pon(T, caja(0.84, 0.8, 0.44, 0.03), a.torso, 0, 0.2);
  pon(T, caja(0.68, 0.6, 0.04, 0.01), 0x150a20, 0, 0.18, 0.205, false);
  pon(T, caja(0.92, 0.09, 0.54, 0.02), claro, 0, -0.22);
  for (const s of [-1, 1]) {
    pon(T, cil(0.05, 0.05, 0.72), claro, 0.38 * s, 0.18, 0.23);
    for (const y of [-0.14, 0.5]) pon(T, cil(0.07, 0.07, 0.05), claro, 0.38 * s, y, 0.23);
  }
  // Frontón con una estrella
  pon(T, new THREE.CylinderGeometry(0.52, 0.52, 0.4, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(0.95, 0.42, 1), a.gabardina ?? claro, 0, 0.68);
  const estrella = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin(i * 0.628) * (i % 2 ? 0.045 : 0.1), Math.cos(i * 0.628) * (i % 2 ? 0.045 : 0.1))));
  pon(T, new THREE.ExtrudeGeometry(estrella, { depth: 0.03, bevelEnabled: false }), claro, 0, 0.68, 0.2);
  // Bambalina de ondas y candilejas
  for (let i = 0; i < 6; i++) pon(T, bola(0.075, 1, 1.1, 0.4), a.gabardina ?? claro, -0.3 + i * 0.12, 0.45, 0.235);
  const candilejas = [0, 1, 2, 3, 4].map((i) => brilla(T, bola(0.03), 0xfff0a0, -0.26 + i * 0.13, -0.14, 0.28));
  // Quien vive dentro: solo se le ven los ojos y la sonrisa
  const dentro = grupo(T, 0, 0.2, 0.23);
  const ojos = [-1, 1].map((s) => brilla(dentro, bola(0.075, 0.85, 1.15, 0.3), 0xfff3a0, 0.12 * s, 0.05));
  const pupilas = [-1, 1].map((s) => brilla(dentro, bola(0.03, 0.8, 1.6, 0.4), 0x2a0f3a, 0.12 * s, 0.05, 0.02));
  brilla(dentro, aro(0.12, 0.016, Math.PI).rotateZ(Math.PI), 0xfff3a0, 0, -0.08);
  for (let i = 0; i < 5; i++) brilla(dentro, cono(0.016, 0.05, 4).rotateZ(Math.PI), 0xfff3a0, -0.08 + i * 0.04, -0.185 + Math.abs(i - 2) * 0.014, 0);
  const telones = [-1, 1].map((s) => {
    const g = grupo(T, 0.34 * s, 0.18, 0.25);
    for (let i = 0; i < 4; i++) pon(g, capsula(0.05, 0.5), i % 2 ? a.gabardina ?? claro : 0xa02350, -s * (0.045 + i * 0.075), 0, (i % 2) * 0.015);
    return g;
  });
  // La mano: palma, puño con botón y cinco dedos que nunca paran
  const mano = grupo(p.cabeza, 0, 0.62, 0);
  const blanco = a.guantes ?? 0xffffff;
  pon(mano, bola(0.25, 1.05, 0.72, 0.8), blanco, 0, 0.12);
  pon(mano, cil(0.17, 0.22, 0.16), a.gabardina ?? claro, 0, 0.36);
  pon(mano, aro(0.2, 0.035).rotateX(Math.PI / 2), claro, 0, 0.29);
  for (const x of [-0.08, 0, 0.08]) pon(mano, capsula(0.014, 0.12), oscuro, x, 0.17, 0.2, false).rotation.x = -0.35;
  const dedos = [-0.24, -0.09, 0.07, 0.22].map((x, i) => {
    const g = grupo(mano, x * 0.85, 0.02, 0.05);
    g.rotation.z = x * 1.5;
    pon(g, capsula(0.062, 0.14), blanco, 0, -0.09);
    const falange = grupo(g, 0, -0.2, 0);
    pon(falange, capsula(0.056, 0.1), blanco, 0, -0.05);
    pon(falange, aro(0.06, 0.018).rotateX(Math.PI / 2), claro, 0, -0.07);
    return { g, falange, i };
  });
  const pulgar = grupo(mano, 0.24, 0.13, 0.08);
  pulgar.rotation.z = 1.25;
  pon(pulgar, capsula(0.066, 0.14), blanco, 0, -0.09);
  // Brazos y piernas de marioneta: madera con bolas
  for (const [lado, s] of LADOS) {
    p[`hombro${lado}`].position.x = 0.46 * s;
    for (const [g, r, h] of [[p[`hombro${lado}`], 0.06, 0.2], [p[`codo${lado}`], 0.055, 0.18], [p[`pierna${lado}`], 0.07, 0.24], [p[`rodilla${lado}`], 0.06, 0.2]] as const) {
      pon(g, bola(r * 1.25), claro);
      pon(g, cil(r, r * 0.8, h), oscuro, 0, -h / 2 - 0.05);
    }
    pon(p[`codo${lado}`], bola(0.105), blanco, 0, -0.29);
    pon(p[`rodilla${lado}`], caja(0.17, 0.14, 0.32, 0.06), a.botas, 0, -0.33, 0.05);
    pon(p[`rodilla${lado}`], bola(0.045), claro, 0, -0.29, 0.22);
  }
  // Los hilos, de los dedos a sus manos y pies
  const fibras = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)), new THREE.LineBasicMaterial({ color: 0xffffff }));
  fibras.frustumCulled = false;
  raiz.add(fibras);
  const puntas = [p.codoD, p.rodillaD, p.rodillaI, p.codoI];
  const v = new THREE.Vector3();
  let abre = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Tramoya;
    const trama = tr.hilos !== null || tr.gesto === 'alza';
    abre = suave(abre, l.bloqueando ? 0.02 : l.estado === 'aturdido' ? 0.15 : pega(l) || trama || celebra ? 1 : 0.55, dt, 12);
    telones.forEach((g) => { g.scale.x = 1.08 - abre * 0.72; });
    ojos.forEach((o, i) => { o.scale.y = t % 3.1 < 0.13 ? 0.1 : l.estado === 'aturdido' ? 0.45 : 1; pupilas[i].position.x = 0.12 * (i ? 1 : -1) + Math.sin(t * 1.4) * 0.025; pupilas[i].visible = t % 3.1 > 0.13; });
    dentro.position.y = 0.2 + Math.sin(t * 2.2) * 0.02;
    candilejas.forEach((q, i) => { q.scale.setScalar(Math.sin(t * 9 + i * 1.3) > 0 ? 1.25 : 0.75); });
    mano.position.y = 0.62 + Math.sin(t * 2.6) * 0.03 + (trama ? 0.18 : 0);
    mano.rotation.z = Math.sin(t * 1.9) * 0.1 + (trama ? Math.sin(t * 13) * 0.22 : 0);
    dedos.forEach(({ g, falange, i }) => {
      const m = Math.sin(t * (trama ? 17 : 5) + i * 1.3) * (trama ? 0.6 : 0.28);
      g.rotation.x = m;
      falange.rotation.x = -0.3 + m * 0.9;
    });
    raiz.updateWorldMatrix(true, true);
    const pos = fibras.geometry.attributes.position as THREE.BufferAttribute;
    dedos.forEach(({ falange }, i) => {
      raiz.worldToLocal(falange.localToWorld(v.set(0, -0.12, 0)));
      pos.setXYZ(i * 2, v.x, v.y, v.z);
      raiz.worldToLocal(puntas[i].localToWorld(v.set(0, i === 0 || i === 3 ? -0.2 : 0.03, i === 0 || i === 3 ? 0 : 0.09)));
      pos.setXYZ(i * 2 + 1, v.x, v.y, v.z);
    });
    pos.needsUpdate = true;
  };
}

/** Robot de desguace: un imán por cabeza, con un ojo en cada polo, y el cuerpo en trozos que flotan. */
function polo({ a, p, pon, caja }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const cab = grupo(p.cabeza, 0, 0.34, 0);
  const cuarto = (giro: number) => new THREE.TorusGeometry(0.27, 0.115, 16, 20, Math.PI / 2).rotateZ(giro);
  pon(cab, cuarto(Math.PI), claro);
  pon(cab, cuarto(-Math.PI / 2), oscuro);
  const ojos = [-1, 1].map((s) => {
    pon(cab, cil(0.115, 0.115, 0.2), s < 0 ? claro : oscuro, 0.27 * s, 0.1);
    pon(cab, cil(0.122, 0.122, 0.1), 0xe6ebf2, 0.27 * s, 0.24);
    return ojo(pon, cab, 0.27 * s, 0.36, 0.02, 0.13, 0xffc83a);
  });
  // Boca de rejilla en la curva y rayo entre los polos
  pon(cab, caja(0.26, 0.1, 0.06, 0.03), 0x22242e, 0, -0.26, 0.1);
  for (let i = 0; i < 5; i++) brilla(cab, caja(0.02, 0.07, 0.02, 0.004), 0xffe98a, -0.09 + i * 0.045, -0.26, 0.135);
  const rayo = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: 0xbfefff }));
  rayo.frustumCulled = false;
  cab.add(rayo);
  // Pecho: caldera con remaches, ventanilla y engranaje que gira
  const pecho = grupo(p.torso, 0, 0.25, 0);
  pon(pecho, bola(0.29, 1.1, 0.92, 0.85), a.torso);
  pon(pecho, aro(0.3, 0.035).rotateX(Math.PI / 2).scale(1.08, 1, 0.86), 0x4a4f60);
  for (let i = 0; i < 10; i++) pon(pecho, bola(0.022), 0xe6ebf2, Math.sin(i * 0.628) * 0.34, 0, Math.cos(i * 0.628) * 0.275, false);
  const engranaje = grupo(pecho, 0, 0.03, 0.25);
  pon(engranaje, disco(0.12, 0.04), 0xf2b632);
  for (let i = 0; i < 8; i++) pon(engranaje, caja(0.045, 0.06, 0.04, 0.008), 0xf2b632, Math.sin(i * 0.785) * 0.135, Math.cos(i * 0.785) * 0.135, 0).rotation.z = -i * 0.785;
  brilla(engranaje, disco(0.05, 0.05), 0x7fe8ff);
  pon(pecho, cil(0.05, 0.05, 0.2), 0x4a4f60, -0.2, 0.28, -0.12).rotation.z = 0.25;
  const humos = [0, 1, 2].map(() => pon(pecho, bola(0.06), 0xd9dde6, -0.24, 0.4, -0.12, false));
  // Cadera: una tuerca
  const tuerca = grupo(p.cadera, 0, 0, 0);
  pon(tuerca, cil(0.22, 0.22, 0.15, 6), 0x8a92a6);
  pon(tuerca, cil(0.12, 0.12, 0.16, 20), 0x22242e, 0, 0, 0, false);
  const flota: { g: THREE.Object3D; y: number; f: number }[] = [{ g: pecho, y: 0.25, f: 0 }, { g: tuerca, y: 0.02, f: 1.2 }];
  for (const [lado, s] of LADOS) {
    const color = s < 0 ? claro : oscuro;
    p[`hombro${lado}`].position.x = 0.44 * s;
    const h = grupo(p[`hombro${lado}`]);
    pon(h, bola(0.115), color);
    pon(h, aro(0.12, 0.02).rotateY(Math.PI / 2), 0xe6ebf2);
    // El puño, suelto, es una llave inglesa por un lado y una pesa por el otro
    const g = grupo(p[`codo${lado}`], 0, -0.2, 0);
    pon(g, cil(0.1, 0.125, 0.2), color);
    pon(g, aro(0.12, 0.024).rotateX(Math.PI / 2), 0xe6ebf2, 0, -0.1);
    if (s < 0) {
      pon(g, caja(0.26, 0.17, 0.24, 0.05), 0x9aa3b5, 0, -0.21);
      for (let i = 0; i < 4; i++) pon(g, bola(0.04), 0xe6ebf2, -0.09 + i * 0.06, -0.29, 0.05, false);
    } else {
      pon(g, aro(0.13, 0.055, Math.PI * 1.35).rotateZ(Math.PI * 0.83), 0x9aa3b5, 0, -0.25);
    }
    const r = grupo(p[`rodilla${lado}`], 0, -0.2, 0);
    pon(r, cil(0.085, 0.12, 0.2), color);
    pon(r, caja(0.22, 0.13, 0.36, 0.05), 0x5a6074, 0, -0.14, 0.05);
    pon(r, caja(0.23, 0.05, 0.12, 0.02), color, 0, -0.12, 0.2);
    flota.push({ g: h, y: 0, f: s }, { g, y: -0.2, f: s * 2 + 1 }, { g: r, y: -0.2, f: 9 });
  }
  // Tornillos que se le pegan y dan vueltas
  const orbita = [0, 1, 2, 3, 4].map((i) => {
    const g = grupo(p.torso);
    pon(g, cil(0.028, 0.02, 0.13, 8), 0xb9c2d0);
    pon(g, cil(0.055, 0.055, 0.035, 6), i % 2 ? 0xf2b632 : 0x8a92a6, 0, 0.075);
    return g;
  });
  return (l, t, dt) => {
    const tr = l.truco!;
    const suelto = l.estado === 'aturdido' ? 3.2 : 1;
    flota.forEach(({ g, y, f }) => { if (f !== 9) g.position.y = y + Math.sin(t * 3.3 + f) * 0.022 * suelto; });
    cab.position.y = 0.36 + Math.sin(t * 2.8) * 0.03 * suelto;
    cab.rotation.z = Math.sin(t * 1.7) * 0.06 * suelto;
    // Un ojo mira al otro de vez en cuando
    ojos.forEach(({ pupila, g }, i) => {
      const bizco = Math.sin(t * 0.9) > 0.75;
      pupila.position.x = bizco ? (i ? -0.05 : 0.05) : Math.sin(t * 1.3) * 0.025;
      g.scale.y = (t + i * 0.12) % 3.3 < 0.12 ? 0.12 : 1;
    });
    engranaje.rotation.z += dt * (1.5 + (pega(l) ? 14 : 0));
    const carga = l.energia >= 50 || tr.ocupado || pega(l);
    rayo.visible = carga && Math.sin(t * 31) > -0.4;
    const pos = rayo.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 9; i++) pos.setXYZ(i, -0.17 + i * 0.0425, 0.3 + (i % 8 ? (Math.random() - 0.5) * 0.17 : 0), 0.02);
    pos.needsUpdate = true;
    humos.forEach((h, i) => {
      const f = (t * 0.8 + i / 3) % 1;
      h.position.y = 0.4 + f * 0.4;
      h.scale.setScalar(0.3 + f * 1.1 * (1 - f * 0.7));
    });
    orbita.forEach((g, i) => {
      const an = t * 2.4 + i * 1.257;
      g.position.set(Math.cos(an) * 0.56, 0.25 + Math.sin(an * 1.7 + i) * 0.16, Math.sin(an) * 0.5);
      g.rotation.set(an, i, an * 1.3);
    });
  };
}

/** Planta carnívora que ha sacado las raíces de la maceta y se ha ido a pasear. */
function zarza({ a, p, pon }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const verde = a.pelo;
  // Maceta rajada, con tiritas y un cartel de «riégame»
  pon(p.torso, cil(0.33, 0.22, 0.46, 30), 0xd0693a, 0, 0.1);
  pon(p.torso, cil(0.37, 0.37, 0.13, 30), 0xe07a48, 0, 0.36);
  pon(p.torso, cil(0.32, 0.32, 0.02, 30), 0x4a2f22, 0, 0.425, 0, false);
  for (const [x, y, g] of [[-0.12, 0.17, 0.5], [-0.08, 0.1, -0.5], [-0.13, 0.03, 0.4]]) pon(p.torso, capsula(0.009, 0.08), 0x7a3418, x, y, 0.27, false).rotation.z = g;
  for (const g of [0.6, -0.9]) pon(p.torso, capsula(0.026, 0.12), 0xffe0b0, 0.12, 0.12, 0.265, false).rotation.set(-0.15, 0, g);
  // Tallo y cabezota
  const tallo = [0, 1, 2].map((i) => pon(p.cabeza, bola(0.09 - i * 0.008), verde, 0, -0.08 + i * 0.09, 0));
  void tallo;
  const cabeza = grupo(p.cabeza, 0, 0.32, 0.02);
  const petalos = Array.from({ length: 11 }, (_, i) => {
    const g = grupo(cabeza, 0, 0, -0.1);
    g.rotation.z = (i / 11) * Math.PI * 2;
    pon(g, bola(0.15, 0.62, 1.25, 0.24), i % 2 ? claro : a.mofletes ?? claro, 0, 0.36, 0);
    return g;
  });
  const media = (s: number) => {
    const g = grupo(cabeza, 0, 0, -0.16);
    pon(g, new THREE.SphereGeometry(0.32, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.06, s * 0.78, 1.12), a.piel, 0, 0, 0.16);
    // Por dentro, rosa; y colmillos de verdad
    pon(g, cil(0.3, 0.3, 0.012, 30).scale(1.06, 1, 1.12), 0xc22f5a, 0, s * 0.004, 0.16, false);
    for (let i = 0; i < 9; i++) {
      const an = -1.25 + i * 0.3125;
      pon(g, cono(0.036, i % 2 ? 0.1 : 0.15, 8).rotateX(s > 0 ? Math.PI : 0), 0xfffbea, Math.sin(an) * 0.31, -s * 0.045, 0.16 + Math.cos(an) * 0.325);
    }
    return g;
  };
  // La geometría de la mitad de abajo sale del revés: se ve por los dos lados
  const arriba = media(1);
  const abajo = media(-1);
  abajo.traverse((x) => { if (x instanceof THREE.Mesh && x.material instanceof THREE.MeshStandardMaterial) { x.material = x.material.clone(); x.material.side = THREE.DoubleSide; } });
  const lengua = pon(abajo, bola(0.12, 0.7, 0.22, 1.7), 0xff7fa8, 0, 0.03, 0.26);
  for (const [x, y, z] of [[-0.17, 0.17, 0.33], [0.2, 0.13, 0.3], [0.04, 0.24, 0.18]]) pon(arriba, bola(0.036, 1, 0.6, 1), oscuro, x, y, z, false);
  // Ojos en antenas, cada uno a lo suyo
  const ojos = [-1, 1].map((s) => {
    const g = grupo(arriba, 0.14 * s, 0.2, 0.16);
    g.rotation.z = -0.28 * s;
    pon(g, cil(0.028, 0.036, 0.2, 10), verde, 0, 0.08);
    return { ...ojo(pon, g, 0, 0.24, 0, 0.105, a.ojos ?? 0xc22f6a), tallo: g };
  });
  const hoja = (padre: THREE.Object3D, x: number, y: number, z: number, giro: number, r = 0.1) => {
    const g = grupo(padre, x, y, z);
    g.rotation.z = giro;
    pon(g, bola(r, 0.55, 1.2, 0.18), verde, 0, r);
    pon(g, capsula(0.007, r * 1.4), oscuro, 0, r, r * 0.2, false);
    return g;
  };
  const hojas = Array.from({ length: 9 }, (_, i) => {
    const an = (i / 9) * Math.PI * 2;
    const g = grupo(p.torso, Math.sin(an) * 0.34, 0.42, Math.cos(an) * 0.34);
    g.rotation.y = an;
    const h = hoja(g, 0, 0, 0, 0, 0.12);
    h.rotation.x = 1.25;
    return h;
  });
  for (const [lado, s] of LADOS) {
    p[`hombro${lado}`].position.x = 0.36 * s;
    // Brazos de zarza: con pinchos, y la mano es otra boquita
    pon(p[`hombro${lado}`], capsula(0.058, 0.24), verde, 0, -0.13);
    pon(p[`codo${lado}`], capsula(0.052, 0.18), verde, 0, -0.1);
    for (const [g, y, f] of [[p[`hombro${lado}`], -0.08, 1], [p[`hombro${lado}`], -0.19, -1], [p[`codo${lado}`], -0.09, 1]] as const) pon(g, cono(0.026, 0.09, 8), 0xf3e6c8, 0.07 * f, y, 0).rotation.z = -1.4 * f;
    hoja(p[`hombro${lado}`], 0.03 * s, -0.02, 0, -1 * s);
    const m = grupo(p[`codo${lado}`], 0, -0.28, 0);
    for (const q of [-1, 1]) {
      const d = pon(m, bola(0.12, 1, 0.9, 0.5), a.piel, 0, -0.03, 0.045 * q);
      d.rotation.x = 0.35 * q;
      for (const x of [-0.06, 0, 0.06]) pon(m, cono(0.017, 0.06, 6).rotateX(Math.PI), 0xfffbea, x, -0.14, 0.07 * q, false);
    }
    // Piernas: raíces enroscadas con tierra
    pon(p[`pierna${lado}`], capsula(0.075, 0.2), a.torso, 0, -0.14);
    pon(p[`rodilla${lado}`], capsula(0.062, 0.18), a.torso, 0, -0.12);
    pon(p[`rodilla${lado}`], aro(0.07, 0.022).rotateX(1.8), oscuro, 0, -0.12);
    for (const [x, z, g] of [[0, 0.17, 0], [0.11, 0.1, 0.7], [-0.11, 0.1, -0.7], [0, -0.1, Math.PI]]) {
      const r = pon(p[`rodilla${lado}`], cono(0.055, 0.24, 10).rotateX(Math.PI / 2), a.torso, x, -0.35, z);
      r.rotation.y = g;
    }
  }
  pon(p.cadera, cil(0.21, 0.19, 0.1, 24), 0xb85a30, 0, -0.02);
  let boca = 0.2;
  return (l, t, dt, celebra) => {
    const muerde = l.estado === 'punetazo' || l.estado === 'patada';
    const meta = muerde ? (l.t < 0.1 ? 1 : 0.02) : l.truco!.gesto ? 0.9 : l.bloqueando ? 0 : celebra ? 0.4 + Math.sin(t * 9) * 0.4 : l.estado === 'aturdido' ? 0.7 : 0.22 + Math.sin(t * 2.3) * 0.1;
    boca = suave(boca, meta, dt, 26);
    arriba.rotation.x = -boca * 0.75;
    abajo.rotation.x = boca * 0.45;
    lengua.position.z = 0.26 + boca * 0.16;
    lengua.rotation.y = Math.sin(t * 4) * 0.2 * boca;
    cabeza.rotation.z = Math.sin(t * 1.8) * 0.1;
    cabeza.position.set(Math.sin(t * 1.8) * 0.03, 0.32 + Math.sin(t * 3.6) * 0.015, 0.02);
    petalos.forEach((g, i) => { g.rotation.x = -0.35 + Math.sin(t * 2.6 + i) * 0.1 + boca * 0.25; });
    ojos.forEach(({ pupila, g, tallo: q }, i) => {
      q.rotation.x = Math.sin(t * 2.1 + i * 1.7) * 0.18;
      pupila.position.set(Math.sin(t * 1.1 + i * 2.3) * 0.028, Math.cos(t * 1.5 + i) * 0.02, 0);
      g.scale.y = (t + i * 0.4) % 3.4 < 0.12 ? 0.12 : 1;
    });
    hojas.forEach((g, i) => { g.rotation.x = 1.25 + Math.sin(t * 3 + i * 1.4) * 0.12 - Math.min(0.5, Math.abs(l.vy) * 0.05); });
  };
}

/** Reina de ajedrez de porcelana: medio blanca, medio negra y con dos caras. Se desliza, no anda. */
function jaque({ a, p, pon }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  const oro = a.cinturon ?? 0xd9a227;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const mitades = (padre: THREE.Object3D, perfil: [number, number][], y: number, gira = 0) => {
    const puntos = perfil.map(([x, z]) => new THREE.Vector2(x, z));
    pon(padre, new THREE.LatheGeometry(puntos, 24, gira, Math.PI), claro, 0, y);
    pon(padre, new THREE.LatheGeometry(puntos, 24, gira + Math.PI, Math.PI), oscuro, 0, y);
  };
  const falda = grupo(p.cadera);
  mitades(falda, [[0, -0.79], [0.45, -0.79], [0.47, -0.72], [0.45, -0.64], [0.38, -0.6], [0.31, -0.42], [0.24, -0.18], [0.2, 0.02], [0.19, 0.08]], 0);
  for (const [r, y, g] of [[0.462, -0.71, 0.03], [0.385, -0.6, 0.022], [0.2, 0.05, 0.03]]) pon(falda, aro(r, g).rotateX(Math.PI / 2), oro, 0, y);
  // Tablero alrededor del vuelo
  for (let i = 0; i < 16; i++) for (const f of [0, 1]) {
    const an = (i / 16) * Math.PI * 2 + 0.1;
    const r = 0.345 - f * 0.05;
    const negro = (i + f) % 2 === 0;
    const m = pon(falda, new THREE.BoxGeometry(0.125 - f * 0.018, 0.13, 0.012), negro ? oscuro : claro, Math.sin(an) * r, -0.47 + f * 0.13, Math.cos(an) * r, false);
    m.rotation.set(-0.36, an, 0, 'YXZ');
  }
  mitades(p.torso, [[0.16, -0.04], [0.15, 0.06], [0.2, 0.24], [0.25, 0.36], [0.2, 0.45], [0.1, 0.5], [0.09, 0.56]], 0);
  pon(p.torso, bola(0.055, 1, 1.25, 0.6), 0xd0203f, 0, 0.3, 0.24);
  pon(p.torso, aro(0.06, 0.014).scale(1, 1.25, 1), oro, 0, 0.3, 0.25);
  // Gorguera: abanico de casillas detrás de la cabeza
  const abanico = Array.from({ length: 9 }, (_, i) => {
    const g = grupo(p.torso, 0, 0.44, -0.12);
    g.rotation.z = -1.25 + i * 0.3125;
    pon(g, new THREE.BoxGeometry(0.13, 0.5, 0.025), i % 2 ? oscuro : claro, 0, 0.32);
    pon(g, bola(0.035), oro, 0, 0.6);
    return g;
  });
  // Las dos caras
  const cara = grupo(p.cabeza, 0, 0.24, 0);
  const media = (color: number, atras: boolean) => pon(cara, new THREE.SphereGeometry(0.27, 28, 20, atras ? Math.PI : 0, Math.PI), color);
  media(claro, false);
  media(oscuro, true);
  for (const s of [-1, 1]) {
    // Blanca: ojos cerrados, pestañas y coloretes
    pon(cara, aro(0.055, 0.013, Math.PI).rotateZ(Math.PI), oscuro, 0.1 * s, 0.02, 0.24, false);
    for (const q of [-1, 0, 1]) pon(cara, capsula(0.006, 0.03), oscuro, 0.1 * s + q * 0.035, -0.055 + Math.abs(q) * 0.012, 0.246, false).rotation.z = q * 0.5;
    pon(cara, bola(0.045, 1, 0.8, 0.3), 0xf08aa0, 0.16 * s, -0.06, 0.205, false);
    pon(cara, capsula(0.01, 0.07), oscuro, 0.1 * s, 0.1, 0.235, false).rotation.z = Math.PI / 2 + 0.2 * s;
    // Negra: ojos rojos y sonrisa de sierra
    brilla(cara, bola(0.062, 1.1, 0.7, 0.4), 0xff2f4a, 0.1 * s, 0.03, -0.24).rotation.z = 0.4 * s;
    brilla(cara, bola(0.018, 0.7, 2, 1), 0x1a0208, 0.1 * s, 0.03, -0.262);
  }
  pon(cara, bola(0.032, 1.4, 0.9, 0.5), 0xd0203f, 0, -0.12, 0.24, false);
  for (let i = 0; i < 6; i++) brilla(cara, cono(0.024, 0.055, 3).rotateX(i % 2 ? Math.PI : 0), 0xff2f4a, -0.1 + i * 0.04, -0.115 + Math.abs(i - 2.5) * 0.012, -0.235);
  // Corona
  pon(cara, cil(0.25, 0.17, 0.16, 26), oro, 0, 0.29);
  const puntas = Array.from({ length: 8 }, (_, i) => {
    const an = (i / 8) * Math.PI * 2;
    pon(cara, cono(0.062, 0.17, 8), oro, Math.sin(an) * 0.215, 0.43, Math.cos(an) * 0.215);
    return pon(cara, bola(0.036), i % 2 ? claro : 0xd0203f, Math.sin(an) * 0.22, 0.53, Math.cos(an) * 0.22);
  });
  pon(cara, bola(0.13), oscuro, 0, 0.38);
  pon(cara, bola(0.06), oro, 0, 0.53);
  for (const [lado, s] of LADOS) {
    const [c1, c2] = s < 0 ? [claro, oscuro] : [oscuro, claro];
    pon(p[`hombro${lado}`], bola(0.12), c1);
    pon(p[`hombro${lado}`], aro(0.105, 0.02).rotateX(Math.PI / 2), oro, 0, -0.06);
    pon(p[`hombro${lado}`], capsula(0.055, 0.17), c1, 0, -0.16);
    pon(p[`codo${lado}`], cil(0.06, 0.1, 0.2, 20), c2, 0, -0.1);
    pon(p[`codo${lado}`], aro(0.1, 0.018).rotateX(Math.PI / 2), oro, 0, -0.2);
    pon(p[`codo${lado}`], bola(0.1), c1, 0, -0.29);
  }
  let vuelta = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Jaque;
    // La cara negra sale cuando el siguiente golpe vale doble
    const meta = tr.cuenta === 2 || l.estado === 'patada' || tr.peones ? Math.PI : celebra ? t * 5 : 0;
    vuelta = celebra ? meta : suave(vuelta % (Math.PI * 2), meta, dt, 13);
    cara.rotation.y = vuelta;
    cara.position.y = 0.24 + Math.abs(Math.sin(vuelta)) * 0.14;
    falda.rotation.set(-Math.max(-0.35, Math.min(0.35, l.vx * l.mira * 0.045)), 0, Math.sin(t * 2.2) * 0.02);
    falda.position.y = Math.abs(Math.sin(t * 8)) * Math.min(0.05, Math.abs(l.vx) * 0.01);
    if (l.estado === 'patada') falda.rotation.x = -Math.sin(Math.min(1, l.t / 0.35) * Math.PI) * 1.1;
    const furia = tr.cuenta === 2 ? 1 : 0;
    abanico.forEach((g, i) => { g.scale.y = 1 + Math.sin(t * (furia ? 14 : 2.4) + i * 0.8) * (furia ? 0.12 : 0.04); });
    puntas.forEach((g, i) => g.scale.setScalar(1 + Math.max(0, Math.sin(t * 4 - i * 0.785)) * 0.5));
  };
}

/** Yeti que vive dentro de una nevera con patines. */
function tiriton({ a, p, pon, caja }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const T = p.torso;
  const chapa = a.piel;
  // Mueble: fondo y paredes, hueco por delante
  pon(T, caja(0.94, 1.3, 0.12, 0.04), chapa, 0, 0.42, -0.25);
  for (const s of [-1, 1]) pon(T, caja(0.09, 1.3, 0.56, 0.035), chapa, 0.43 * s, 0.42, 0);
  for (const y of [-0.2, 0.74, 1.05]) pon(T, caja(0.94, 0.09, 0.56, 0.035), chapa, 0, y, 0);
  brilla(T, new THREE.PlaneGeometry(0.8, 0.9), 0x2c6fa8, 0, 0.28, -0.18);
  // Congelador: puerta cerrada, con escarcha y carámbanos
  pon(T, caja(0.84, 0.25, 0.08, 0.03), chapa, 0, 0.9, 0.27);
  pon(T, caja(0.05, 0.15, 0.06, 0.02), 0xe6ebf2, 0.32, 0.9, 0.33);
  for (let i = 0; i < 8; i++) pon(T, cono(0.032, 0.09 + (i % 3) * 0.05, 8).rotateX(Math.PI), 0xdff4ff, -0.35 + i * 0.1, 0.68 - (i % 3) * 0.025, 0.24, false);
  // Imanes: una nota, una estrella y un pez
  pon(T, caja(0.13, 0.13, 0.015, 0.004), 0xffe14d, -0.26, 0.9, 0.32, false).rotation.z = 0.15;
  pon(T, bola(0.035, 1, 1, 0.5), 0xe8344e, -0.26, 0.95, 0.33, false);
  pon(T, bola(0.05, 1.4, 0.8, 0.3), oscuro, 0.02, 0.9, 0.32, false);
  pon(T, cono(0.045, 0.06, 3).rotateZ(-Math.PI / 2), oscuro, -0.07, 0.9, 0.32, false);
  // Encima, el gorro de lana con pompón y el pescado de la cena
  pon(T, new THREE.SphereGeometry(0.29, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), oscuro, 0, 1.13);
  pon(T, aro(0.29, 0.055).rotateX(Math.PI / 2), claro, 0, 1.13);
  for (let i = 0; i < 7; i++) pon(T, cono(0.045, 0.09, 4), claro, Math.sin(i * 0.9) * 0.265, 1.24, Math.cos(i * 0.9) * 0.265, false);
  const pompon = grupo(T, 0, 1.42, 0);
  for (let i = 0; i < 7; i++) pon(pompon, bola(0.075), claro, Math.cos(i * 0.9) * 0.05 * (i ? 1 : 0), (i % 3) * 0.035, Math.sin(i * 0.9) * 0.05 * (i ? 1 : 0));
  // El yeti
  const y = grupo(T, 0, 0.27, 0.06);
  pon(y, bola(0.36, 1.02, 1.12, 0.62), claro, 0, -0.02);
  for (let i = 0; i < 20; i++) {
    const an = (i / 20) * Math.PI * 2;
    pon(y, bola(0.085, 0.75, 1.15, 0.7), claro, Math.sin(an) * 0.31, Math.cos(an) * 0.35, 0.1).rotation.z = -an;
  }
  pon(y, bola(0.25, 1, 1.02, 0.45), a.guantes ?? chapa, 0, 0.03, 0.16);
  const ojos = [-1, 1].map((s) => {
    pon(y, cono(0.06, 0.2, 12), 0xf3e6c8, 0.2 * s, 0.36, 0.13).rotation.z = -0.5 * s;
    pon(y, capsula(0.03, 0.1), claro, 0.105 * s, 0.22, 0.28).rotation.z = Math.PI / 2 - 0.35 * s;
    return ojo(pon, y, 0.105 * s, 0.1, 0.26, 0.085, a.ojos ?? 0x1c3a66);
  });
  pon(y, bola(0.05, 1.3, 0.9, 1), 0x3a6fa8, 0, 0.01, 0.31);
  // Dientes que castañetean
  pon(y, caja(0.24, 0.12, 0.05, 0.03), 0x1c2a4a, 0, -0.1, 0.27, false);
  const dientes = [1, -1].map((s) => {
    const g = grupo(y, 0, -0.1 + s * 0.03, 0.3);
    for (let i = 0; i < 4; i++) pon(g, caja(0.05, 0.05, 0.02, 0.01), 0xffffff, -0.08 + i * 0.053, 0, 0, false);
    return g;
  });
  for (const s of [-1, 1]) pon(y, cono(0.026, 0.09, 8), 0xffffff, 0.1 * s, -0.04, 0.3);
  // Leche en la puerta, que gira sobre la bisagra
  const bisagra = grupo(T);
  const puerta = grupo(bisagra, -0.45, 0.28, 0.3);
  pon(puerta, caja(0.86, 0.84, 0.09, 0.035), chapa, 0.44, 0, 0);
  pon(puerta, caja(0.05, 0.3, 0.06, 0.02), 0xe6ebf2, 0.78, 0, 0.07);
  pon(puerta, caja(0.7, 0.2, 0.05, 0.02), 0xe6ebf2, 0.44, -0.22, -0.09);
  pon(puerta, caja(0.14, 0.26, 0.1, 0.02), 0xffffff, 0.25, -0.12, -0.1);
  pon(puerta, caja(0.145, 0.08, 0.105, 0.02), 0x3f8fe0, 0.25, -0.12, -0.1, false);
  pon(puerta, cil(0.05, 0.06, 0.22), 0xe8344e, 0.47, -0.14, -0.1);
  for (const x of [0.62, 0.73]) pon(puerta, bola(0.05, 0.85, 1.15, 0.85), 0xf6dfc0, x, -0.1, -0.1);
  // Bufanda alrededor de la nevera
  pon(T, new THREE.TorusGeometry(0.5, 0.07, 10, 4, Math.PI * 2).rotateZ(Math.PI / 4).rotateX(Math.PI / 2).scale(1.32, 1, 0.92), a.bufanda ?? oscuro, 0, 0.74, 0);
  const cola = grupo(T, 0.3, 0.72, 0.36);
  pon(cola, caja(0.17, 0.46, 0.05, 0.02), a.bufanda ?? oscuro, 0, -0.22);
  for (const [i, y2] of [-0.12, -0.26, -0.38].entries()) pon(cola, caja(0.175, 0.05, 0.055, 0.01), i % 2 ? 0xffd23f : claro, 0, y2, 0, false);
  for (const [lado, s] of LADOS) {
    p[`hombro${lado}`].position.x = 0.54 * s;
    p[`hombro${lado}`].position.y = 0.42;
    for (const [g, n, r] of [[p[`hombro${lado}`], 4, 0.12], [p[`codo${lado}`], 3, 0.115]] as const) for (let i = 0; i < n; i++) pon(g, bola(r, 1, 0.85, 1), claro, 0, -i * 0.085);
    pon(p[`codo${lado}`], bola(0.16), a.guantes ?? chapa, 0, -0.32);
    for (const x of [-0.08, 0, 0.08]) pon(p[`codo${lado}`], cono(0.026, 0.08, 8).rotateX(Math.PI), 0xf3f8ff, x, -0.47, 0.03);
    pon(p[`pierna${lado}`], capsula(0.11, 0.16), claro, 0, -0.16);
    pon(p[`rodilla${lado}`], bola(0.14, 1, 1.1, 1), claro, 0, -0.08);
    // Patines
    pon(p[`rodilla${lado}`], caja(0.2, 0.2, 0.32, 0.06), oscuro, 0, -0.25, 0.04);
    pon(p[`rodilla${lado}`], caja(0.03, 0.05, 0.46, 0.01), 0xe6ebf2, 0, -0.385, 0.06);
    for (const z of [-0.06, 0.16]) pon(p[`rodilla${lado}`], cil(0.016, 0.016, 0.07, 8), 0xe6ebf2, 0, -0.35, z, false);
  }
  const vaho = [0, 1, 2, 3].map(() => {
    const m = brilla(T, bola(0.09), 0xeaf8ff, 0, 0, 0, 0.45);
    return m;
  });
  let abre = 1.9;
  return (l, t, dt, celebra) => {
    abre = suave(abre, l.bloqueando ? 0 : pega(l) ? 2.7 : l.estado === 'aturdido' ? 0.6 : 2 + Math.sin(t * 1.4) * 0.12, dt, 15);
    puerta.rotation.y = -abre;
    bisagra.scale.x = -l.mira; // siempre por el lado que no tapa
    const tirita = Math.sin(t * 46) * 0.012;
    y.position.set(tirita, 0.27 + Math.abs(tirita), celebra ? 0.16 : 0.06 + (pega(l) ? 0.12 : 0));
    dientes.forEach((g, i) => { g.position.y = -0.1 + (i ? -1 : 1) * (0.028 + Math.max(0, Math.sin(t * 40)) * 0.02); });
    ojos.forEach(({ pupila, g }, i) => {
      pupila.position.set(Math.sin(t * 1.2) * 0.02, Math.cos(t) * 0.012, 0);
      g.scale.y = (t + i * 0.05) % 2.9 < 0.12 ? 0.12 : 1;
    });
    pompon.rotation.z = Math.sin(t * 3) * 0.16 - l.vx * l.mira * 0.03;
    pompon.position.x = Math.sin(t * 3) * 0.03;
    cola.rotation.x = -Math.min(0.9, Math.abs(l.vx) * 0.09) + Math.sin(t * 4) * 0.1;
    vaho.forEach((m, i) => {
      const f = (t * 0.6 + i / 4) % 1;
      m.visible = !l.bloqueando;
      m.position.set(-0.25 + i * 0.17 + Math.sin(t + i) * 0.05, -0.1 - f * 0.5, 0.36 + f * 0.25);
      m.scale.setScalar(0.4 + f * 1.4);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.4 * (1 - f);
    });
  };
}

/** Muñeco cosido con trozos de los demás. La cabeza se abre con una cremallera y dentro están todos. */
function remiendo({ a, p, pon, caja }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const puntadas = (padre: THREE.Object3D, x: number, y: number, z: number, n: number, giro = 0) => {
    const g = grupo(padre, x, y, z);
    g.rotation.z = giro;
    for (let i = 0; i < n; i++) pon(g, capsula(0.009, 0.05), oscuro, (i - (n - 1) / 2) * 0.05, 0, 0, false).rotation.z = i % 2 ? 0.35 : -0.35;
    return g;
  };
  // Torso: cuatro telas distintas
  const T = p.torso;
  for (const [x, y, c] of [[-1, 1, a.torso], [1, 1, a.mangas ?? claro], [-1, 0, a.pantalon], [1, 0, a.pelo]] as const) pon(T, caja(0.27, 0.29, 0.32, 0.08), c, x * 0.125, 0.12 + y * 0.27, 0);
  puntadas(T, 0, 0.25, 0.165, 9);
  puntadas(T, 0, 0.26, 0.168, 9, Math.PI / 2);
  pon(T, bola(0.05, 1, 1, 0.5), 0xffd23f, 0.13, 0.4, 0.16);
  for (let i = 0; i < 4; i++) pon(T, bola(0.055), 0xffffff, 0.24 + (i % 2) * 0.04, 0.5 + i * 0.025, 0.02 - i * 0.03); // se le sale el relleno
  // Cuerda de Mollera y campana de Bronca a la espalda
  const llave = grupo(T, 0.02, 0.28, -0.2);
  pon(llave, cil(0.025, 0.025, 0.14).rotateX(Math.PI / 2), 0xd9a83a);
  for (const s of [-1, 1]) pon(llave, aro(0.07, 0.028), 0xd9a83a, 0.09 * s, 0, -0.08);
  // Cabeza de saco: mitad de abajo con la cara, tapa con bisagra atrás
  const C = grupo(p.cabeza, 0, 0.26, 0);
  const R = 0.35;
  const cuenco = new THREE.SphereGeometry(R, 30, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
  pon(C, cuenco, a.piel);
  const corte = Math.cos(Math.PI * 0.42) * R;
  const boquete = Math.sin(Math.PI * 0.42) * R;
  brilla(C, cil(boquete * 0.97, boquete * 0.97, 0.01), 0xffe98a, 0, corte - 0.01);
  const tapa = grupo(C, 0, corte, -boquete);
  pon(tapa, new THREE.SphereGeometry(R, 30, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), 0xb5793f, 0, -corte, boquete);
  // Cremallera alrededor
  for (let i = 0; i < 26; i++) {
    const an = (i / 26) * Math.PI * 2;
    for (const [padre, y, z] of [[C, corte - 0.012, 0], [tapa, 0.014, boquete]] as const) pon(padre, new THREE.BoxGeometry(0.028, 0.026, 0.045), i % 2 ? 0xe6ebf2 : 0xb9c2d0, Math.sin(an) * boquete, y, z + Math.cos(an) * boquete, false).rotation.y = an;
  }
  const tirador = grupo(C, 0.22, corte, 0.28);
  pon(tirador, caja(0.06, 0.06, 0.04, 0.01), 0xf2c14e);
  pon(tirador, caja(0.045, 0.13, 0.015, 0.008), 0xf2c14e, 0, -0.09, 0.02);
  // Oreja de mapache, cuerno de coral y pelos de lana en la tapa
  pon(tapa, cono(0.1, 0.18, 4), 0x6a6f7d, -0.2, 0.2, boquete).rotation.z = 0.5;
  pon(tapa, cono(0.055, 0.1, 4), 0xf0b8b0, -0.2, 0.19, boquete + 0.04, false).rotation.z = 0.5;
  for (const [x, y, g, h] of [[0.18, 0.24, -0.3, 0.16], [0.24, 0.31, -0.9, 0.1], [0.19, 0.35, 0.3, 0.1]]) pon(tapa, capsula(0.035, h), 0xff6f61, x, y, boquete).rotation.z = g;
  const lana = [0, 1, 2, 3, 4].map((i) => {
    const m = grupo(tapa, -0.06 + i * 0.035, 0.24, boquete);
    pon(m, capsula(0.02, 0.2), [0xe8553a, 0x59d8ff, 0xffe14d, 0x8fe36a, 0xff8ac4][i], 0, 0.1);
    m.rotation.z = 0.5 - i * 0.25;
    return m;
  });
  // Un ojo de botón y otro prestado
  const boton = grupo(C, -0.135, 0.02, 0.305);
  boton.rotation.y = -0.35;
  pon(boton, disco(0.095, 0.035), 0x3a7fd0);
  pon(boton, aro(0.075, 0.014), 0x7fb8ff, 0, 0, 0.018, false);
  for (const [x, y] of [[-0.025, 0.025], [0.025, 0.025], [-0.025, -0.025], [0.025, -0.025]]) pon(boton, disco(0.013, 0.04), oscuro, x, y, 0.002, false);
  for (const g of [0.785, -0.785]) pon(boton, capsula(0.008, 0.06), 0xffffff, 0, 0, 0.026, false).rotation.z = g;
  const prestado = ojo(pon, C, 0.135, 0.02, 0.28, 0.105, 0x3fa85a);
  puntadas(C, 0, -0.16, 0.3, 7).rotation.x = 0.35;
  puntadas(C, 0.25, -0.1, 0.22, 3, 1.2).rotation.y = 0.8;
  pon(C, caja(0.13, 0.13, 0.02, 0.01), 0xe0457a, -0.23, -0.12, 0.22, false).rotation.y = -0.8;
  // Los de dentro, asomados
  const vecinos = [0x3f7f4a, 0xffd83a, 0x5a3fa0, 0xff7a2f, 0x7fc4ea].map((c, i) => {
    const an = (i / 5) * Math.PI * 2;
    const g = grupo(C, Math.sin(an) * 0.17 * (i ? 1 : 0), corte, Math.cos(an) * 0.13 * (i ? 1 : 0));
    pon(g, bola(0.085), [0xe9b98f, 0x9ed67a, 0xf2c9a8, 0x7a4a34, 0xffffff][i], 0, 0.02);
    pon(g, new THREE.SphereGeometry(0.092, 16, 8, 0, Math.PI * 2, 0, 1.3), c, 0, 0.035);
    for (const s of [-1, 1]) pon(g, bola(0.014), 0x14101c, 0.03 * s, 0.02, 0.08, false);
    return g;
  });
  // Cada brazo y cada pierna, de alguien distinto
  const [hd, cd, hi, ci] = [p.hombroD, p.codoD, p.hombroI, p.codoI];
  for (let i = 0; i < 5; i++) pon(hd, aro(0.065, 0.022).rotateX(Math.PI / 2), 0xb9c2d0, 0, -0.03 - i * 0.052); // muelle de robot
  pon(cd, cil(0.075, 0.09, 0.2), 0x54b8a8, 0, -0.1);
  pon(cd, bola(0.135), 0xe8344e, 0, -0.28); // guante de boxeo
  pon(cd, cil(0.1, 0.1, 0.06), 0xffffff, 0, -0.18);
  pon(cd, bola(0.055), 0xe8344e, 0.09, -0.24, 0.07);
  pon(hi, capsula(0.095, 0.16), 0x8a5a34, 0, -0.12); // zarpa de oso
  pon(ci, capsula(0.09, 0.14), 0x8a5a34, 0, -0.1);
  pon(ci, bola(0.14), 0x8a5a34, 0, -0.28);
  for (const x of [-0.075, 0, 0.075]) pon(ci, cono(0.022, 0.08, 8).rotateX(Math.PI), 0xfff3df, x, -0.41, 0.03);
  puntadas(hi, 0, -0.24, 0.1, 4);
  puntadas(hd, 0, 0.02, 0.09, 4);
  pon(p.cadera, caja(0.4, 0.2, 0.3, 0.08), 0x4a5578);
  for (let i = 0; i < 5; i++) pon(p.piernaD, cil(0.095, 0.095, 0.052), i % 2 ? 0xffffff : 0xe8344e, 0, -0.05 - i * 0.052); // calcetín de circo
  pon(p.rodillaD, capsula(0.08, 0.14), 0xffd23f, 0, -0.11);
  pon(p.rodillaD, caja(0.2, 0.16, 0.34, 0.07), 0xffd23f, 0, -0.33, 0.05);
  pon(p.piernaI, capsula(0.1, 0.18), 0x3fa85a, 0, -0.16);
  pon(p.rodillaI, cil(0.05, 0.035, 0.3), 0x8a5a34, 0, -0.18); // pata de palo
  pon(p.rodillaI, cil(0.065, 0.065, 0.05), 0x4a3524, 0, -0.38);
  // Capa de retales
  const capa = Array.from({ length: 12 }, (_, i) => {
    const g = grupo(T, -0.18 + (i % 4) * 0.12, 0.46 - Math.floor(i / 4) * 0.2, -0.24);
    pon(g, caja(0.125, 0.205, 0.02, 0.006), [0xe0457a, 0xf2b632, 0x35b8c9, 0x8fd14f, 0x7a5cff, 0xff7a3a, 0xfaf3e6][(i * 3) % 7]);
    return g;
  });
  let abre = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco!;
    const fuera = tr.gesto === 'lanza' || tr.gesto === 'alza' || tr.enUlti || celebra;
    abre = suave(abre, fuera ? 1 : l.estado === 'aturdido' ? 0.35 : 0.03 + Math.max(0, Math.sin(t * 0.8) - 0.85) * 1.5, dt, 13);
    tapa.rotation.x = -abre * 1.75;
    tirador.position.x = 0.22 - abre * 0.44;
    vecinos.forEach((g, i) => { g.position.y = corte - 0.12 + abre * (0.17 + Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.14); g.visible = abre > 0.06; });
    llave.rotation.z += dt * (pega(l) ? 14 : 2);
    lana.forEach((m, i) => { m.rotation.x = Math.sin(t * 4 + i) * 0.2; });
    prestado.pupila.position.set(Math.sin(t * 2.7) * 0.035, Math.cos(t * 2.1) * 0.03, 0);
    prestado.g.scale.y = t % 3 < 0.12 ? 0.12 : 1;
    capa.forEach((g, i) => { const f = Math.floor(i / 4); g.position.z = -0.24 - f * Math.min(0.17, Math.abs(l.vx) * 0.03) - Math.sin(t * 5 - f + i) * 0.015; g.rotation.x = Math.min(0.8, Math.abs(l.vx) * 0.09) + Math.sin(t * 5 - f) * 0.1; });
  };
}

/** Guerrera de cristales de colores con plomos negros; el pelo flota sin tocarla. */
function vidriera({ a, p, raiz, pon }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  const T = a.tinte!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const mats = new Map<number, THREE.MeshStandardMaterial>();
  const vidrio = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0) => {
    let m = mats.get(color);
    if (!m) mats.set(color, m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.38, roughness: 0.12, metalness: 0.15, flatShading: true }));
    const g = new THREE.Mesh(geo, m);
    g.position.set(x, y, z);
    g.castShadow = true;
    g.add(new THREE.Mesh(geo, tinta));
    padre.add(g);
    return g;
  };
  const gema = (r: number, x = 1, y = 1, z = 1) => new THREE.OctahedronGeometry(r).scale(x, y, z);
  /** Hoja de ventana gótica: recta por abajo y acabada en punta. */
  const ojiva = (w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-w / 2, h * 0.55);
    s.quadraticCurveTo(-w * 0.42, h * 0.85, 0, h);
    s.quadraticCurveTo(w * 0.42, h * 0.85, w / 2, h * 0.55);
    s.lineTo(w / 2, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 5 });
  };
  // Torso: peto facetado y, en el pecho, el rosetón con la luz dentro
  vidrio(p.torso, new THREE.CylinderGeometry(0.27, 0.13, 0.42, 8), T[1], 0, 0.27);
  vidrio(p.torso, new THREE.CylinderGeometry(0.1, 0.27, 0.12, 8), T[4], 0, 0.53);
  const pecho = grupo(p.torso, 0, 0.32, 0.215);
  pon(pecho, disco(0.215, 0.06), oscuro, 0, 0, 0.01, false);
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2;
    const g = grupo(pecho, Math.sin(an) * 0.135, Math.cos(an) * 0.135, 0.05);
    g.rotation.z = -an;
    brilla(g, bola(0.052, 0.8, 1.15, 0.35), T[i % 6]);
  }
  const corazon = brilla(pecho, bola(0.08, 1, 1, 0.6), claro, 0, 0, 0.055);
  const halo = brilla(pecho, bola(0.17, 1, 1, 0.3), claro, 0, 0, 0.07, 0.3);
  // Grietas: rayitas blancas que van saliendo con los golpes
  const grietas = [[-0.14, 0.12, 0.6], [0.17, 0.42, -0.7], [0.08, 0.08, 0.2], [-0.17, 0.44, 1.1]].map(([x, y, giro]) => {
    const g = grupo(p.torso, x, y, 0.235);
    g.rotation.z = giro;
    for (const [dx, dy, r] of [[0, 0, 0.5], [0.035, 0.075, -0.5], [-0.02, -0.08, -0.4], [0.05, -0.02, 1.3]]) brilla(g, new THREE.BoxGeometry(0.02, 0.11, 0.012), 0xffffff, dx, dy).rotation.z = r;
    return g;
  });
  // Falda de ventanas góticas: abre como una campana
  const falda = grupo(p.cadera, 0, 0.04, 0);
  const hojas = Array.from({ length: 10 }, (_, i) => {
    const an = (i / 10) * Math.PI * 2;
    const eje = grupo(falda);
    eje.rotation.y = an;
    const h = grupo(eje, 0, 0, 0.13);
    const v = vidrio(h, ojiva(0.2, 0.62), T[(i * 5 + 2) % 6]);
    v.rotation.set(0, 0, Math.PI);
    vidrio(h, ojiva(0.1, 0.3), T[(i * 5 + 4) % 6], 0, -0.1, 0.025).rotation.z = Math.PI;
    return h;
  });
  pon(falda, aro(0.16, 0.035).rotateX(Math.PI / 2), claro, 0, 0.02);
  // Hombreras: tres lancetas en abanico
  for (const [lado, s] of LADOS) {
    const h = p[`hombro${lado}`];
    [0, 1, 2].forEach((i) => { vidrio(h, ojiva(0.15 - i * 0.02, 0.36 - i * 0.05), T[(i * 2 + (s > 0 ? 1 : 0)) % 6], 0.02 * s, 0.02 - i * 0.03, 0.04 - i * 0.05).rotation.z = -s * (0.5 + i * 0.42); });
    vidrio(h, gema(0.1, 0.8, 1.9, 0.8), T[s > 0 ? 0 : 3], 0, -0.13);
    vidrio(p[`codo${lado}`], gema(0.09, 0.85, 1.7, 0.85), T[s > 0 ? 5 : 2], 0, -0.1);
    vidrio(p[`codo${lado}`], gema(0.085), a.piel, 0, -0.27);
    vidrio(p[`pierna${lado}`], gema(0.105, 0.9, 2, 0.9), T[s > 0 ? 4 : 5], 0, -0.17);
    vidrio(p[`rodilla${lado}`], gema(0.085, 1, 0.9, 1), claro, 0, 0.01, 0.03);
    // La bota acaba en punta, como un tacón de aguja
    vidrio(p[`rodilla${lado}`], new THREE.ConeGeometry(0.1, 0.4, 6).rotateX(Math.PI), T[s > 0 ? 0 : 1], 0, -0.2);
    vidrio(p[`rodilla${lado}`], gema(0.08, 0.8, 0.5, 1.7), T[s > 0 ? 0 : 1], 0, -0.37, 0.07);
  }
  const cuchilla = grupo(p.codoD, 0, -0.27, 0);
  vidrio(cuchilla, gema(0.12, 0.5, 5.6, 1.1), T[5], 0, -0.62);
  brilla(cuchilla, gema(0.05, 0.5, 9, 0.7), 0xffffff, 0, -0.6, 0.06, 0.8);
  // Cabeza: máscara tallada con ojos de luz
  const c = grupo(p.cabeza, 0, 0.27, 0);
  vidrio(c, new THREE.IcosahedronGeometry(0.255, 1).scale(0.92, 1.1, 0.9), a.piel);
  for (const s of [-1, 1]) {
    const o = grupo(c, 0.1 * s, 0.015, 0.205);
    o.rotation.set(0, 0.28 * s, 0.2 * s);
    brilla(o, bola(0.078, 1, 0.8, 0.35), oscuro);
    brilla(o, bola(0.062, 1, 0.76, 0.35), 0xffffff, 0, 0, 0.012);
    brilla(o, bola(0.034, 1, 1.15, 0.4), a.ojos ?? 0x1c2f6a, -0.008 * s, 0, 0.026);
    brilla(o, bola(0.012), 0xffffff, 0.008, 0.014, 0.044);
    vidrio(c, gema(0.045, 0.9, 1.1, 0.4), T[0], 0.155 * s, -0.085, 0.165).rotation.y = 0.6 * s; // mejillas
  }
  brilla(c, new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1), 0xd02a4a, 0, -0.105, 0.232);
  vidrio(c, gema(0.055, 0.8, 1.5, 0.5), T[2], 0, 0.165, 0.215);
  // El pelo: puntas que flotan alrededor
  const pelo = Array.from({ length: 11 }, (_, i) => {
    const an = (i / 10 - 0.5) * 3.7;
    const eje = grupo(c, 0, 0.02, -0.06);
    eje.rotation.z = -an;
    const largo = 1 + (i % 2) * 0.45;
    const g = vidrio(eje, gema(0.085, 0.75, 2.1 * largo, 0.5), T[(i * 2 + 4) % 6], 0, 0.36 + largo * 0.1);
    return { g, base: g.position.y };
  });
  const atras = Array.from({ length: 6 }, (_, i) => vidrio(c, gema(0.08, 0.7, 2.4, 0.5), T[(i + 1) % 6], -0.2 + i * 0.08, -0.08 - (i % 2) * 0.12, -0.32));
  let corta = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Vidriera;
    raiz.visible = raiz.visible && !tr.deshecha;
    corta = suave(corta, l.estado === 'punetazo' ? 1 : 0, dt, 26);
    cuchilla.visible = corta > 0.04;
    cuchilla.scale.setScalar(Math.max(0.01, corta));
    const carga = tr.rayo ? 1.9 : 1;
    corazon.scale.setScalar(carga * (1 + Math.sin(t * 5) * 0.1));
    halo.scale.setScalar(carga * (1 + Math.sin(t * 5) * 0.2));
    // El pecho avisa del color que toca
    (halo.material as THREE.MeshBasicMaterial).color.setHex([0xff3b4a, 0x4fb4ff, 0xffd42e][tr.rayo?.color ?? tr.color]);
    grietas.forEach((g, i) => { g.visible = tr.grietas > i; });
    const tiembla = tr.grietas === Vidriera.GRIETAS - 1 ? Math.sin(t * 60) * 0.008 : 0;
    c.position.x = tiembla;
    pelo.forEach(({ g, base }, i) => { g.position.y = base + Math.sin(t * 2.6 + i * 0.9) * 0.03 + (celebra || tr.enUlti || tr.rayo ? 0.1 : 0) + Math.abs(l.vx) * 0.004; g.rotation.y = t * 0.8 + i; });
    atras.forEach((g, i) => { g.position.y = -0.08 - (i % 2) * 0.12 + Math.sin(t * 2.2 + i) * 0.03; g.rotation.x = Math.min(0.7, Math.abs(l.vx) * 0.08) + 0.12; });
    hojas.forEach((h, i) => { h.rotation.x = -0.34 - Math.min(0.35, Math.abs(l.vx) * 0.04) - Math.max(0, l.vy * -0.03) + Math.sin(t * 6 + i * 1.3) * 0.035; });
  };
}

/** Samurái de papel: blanco por fuera, rojo y oro por los dobleces. */
function pliegue({ a, p, raiz }: Taller): Animar {
  const h: Hojas = { blanco: a.torso, rojo: a.pelo, oro: a.traje!.claro, tinta: a.traje!.oscuro };
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  // Peto en cuña, con las solapas abiertas sobre el rojo
  papel(p.torso, pico(0.31, 0.15, 0.5, 0.75), h.blanco, 0, 0.29);
  papel(p.torso, hoja([[-0.15, 0.52], [0.15, 0.52], [0, 0.1]]), h.rojo, 0, 0, 0.2).rotation.x = -0.12;
  for (const s of [-1, 1]) {
    const solapa = papel(p.torso, hoja([[0.03 * s, 0.07], [0.29 * s, 0.38], [0.19 * s, 0.56], [0.07 * s, 0.53]]), h.blanco, 0, 0, 0.225);
    solapa.rotation.y = 0.16 * s;
    olas(p.torso, h.oro, 0.045 * s, 0.4, 0.245, 0.042);
  }
  olas(p.torso, h.oro, 0, 0.32, 0.25, 0.042);
  papel(p.torso, pico(0.2, 0.2, 0.09, 0.95), h.oro, 0, 0.06);
  // Faldón de solapas puntiagudas
  const faldon = Array.from({ length: 8 }, (_, i) => {
    const eje = grupo(p.cadera, 0, 0.05, 0);
    eje.rotation.y = (i / 8) * Math.PI * 2 + 0.39;
    const g = grupo(eje, 0, 0, 0.15);
    const roja = i % 2 === 1;
    papel(g, hoja([[-0.12, 0], [0.12, 0], [0.16, -0.3], [0, -0.48], [-0.16, -0.3]]), roja ? h.rojo : h.blanco);
    if (roja) for (const [x, y] of [[-0.05, -0.16], [0.05, -0.16], [0, -0.27]]) olas(g, h.oro, x, y, 0.026, 0.042);
    else papel(g, hoja([[-0.15, -0.31], [0, -0.47], [0.15, -0.31], [0, -0.27]]), h.rojo, 0, 0, 0.018);
    return g;
  });
  for (const [lado, s] of LADOS) {
    // Hombreras de tres láminas, como tejas
    const sode = grupo(p[`hombro${lado}`], 0.05 * s, 0.07, 0);
    sode.rotation.z = 0.34 * s;
    [0, 1, 2].forEach((i) => {
      const w = 0.19 + i * 0.025;
      const t = papel(sode, hoja([[-w, 0], [w, 0], [w * 1.12, -0.13], [0, -0.2], [-w * 1.12, -0.13]]), i % 2 ? h.rojo : h.blanco, (0.05 + i * 0.03) * s, -i * 0.115, 0);
      t.rotation.y = 0.75 * s;
      if (i % 2) olas(t, h.oro, 0, -0.09, 0.024, 0.045);
    });
    papel(p[`hombro${lado}`], pico(0.085, 0.06, 0.27), h.rojo, 0, -0.13);
    papel(p[`codo${lado}`], pico(0.06, 0.105, 0.24), h.blanco, 0, -0.1);
    papel(p[`codo${lado}`], new THREE.OctahedronGeometry(0.075), h.blanco, 0, -0.27);
    papel(p[`pierna${lado}`], pico(0.11, 0.17, 0.4), h.rojo, 0, -0.17);
    olas(p[`pierna${lado}`], h.oro, 0, -0.24, 0.165, 0.05);
    papel(p[`rodilla${lado}`], pico(0.1, 0.055, 0.34), h.blanco, 0, -0.16);
    papel(p[`rodilla${lado}`], hoja([[-0.085, 0.05], [0, 0.14], [0.085, 0.05], [0, -0.1]]), h.oro, 0, 0, 0.1);
    papel(p[`rodilla${lado}`], new THREE.ConeGeometry(0.09, 0.3, 4).rotateX(Math.PI / 2).scale(1, 0.6, 1), h.blanco, 0, -0.35, 0.08);
  }
  // Katana: el propio brazo, desdoblado
  const katana = grupo(p.codoD, 0, -0.26, 0);
  papel(katana, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 4), h.oro);
  papel(katana, hoja([[-0.05, 0], [0.06, 0], [0.085, -0.95], [-0.045, -1.35], [-0.03, -0.7]]).rotateY(Math.PI / 2), h.blanco, -0.008, 0, 0);
  brilla(katana, hoja([[-0.052, -0.05], [-0.02, -0.05], [0, -0.75], [-0.04, -1.28]], 0.02).rotateY(Math.PI / 2), h.rojo, -0.012, 0, 0);
  // Sin cara: una máscara negra con dos rendijas de luz
  const c = grupo(p.cabeza, 0, 0.25, 0);
  papel(c, new THREE.OctahedronGeometry(0.27).scale(0.85, 1.05, 0.8), h.blanco);
  papel(c, hoja([[-0.19, 0.08], [0.19, 0.08], [0.14, -0.08], [0, -0.2], [-0.14, -0.08]]), h.tinta, 0, 0, 0.17);
  papel(c, hoja([[-0.15, -0.09], [0, -0.13], [0.15, -0.09], [0.04, -0.3], [0, -0.33], [-0.04, -0.3]]), h.blanco, 0, 0.01, 0.2);
  const ojos = [-1, 1].map((s) => {
    const o = brilla(c, hoja([[0.025 * s, -0.015], [0.155 * s, 0.045], [0.14 * s, 0], [0.05 * s, -0.035]], 0.01), a.ojos ?? h.oro, 0, 0, 0.2);
    return o;
  });
  // Casco: pirámide, visera, cubrenuca y dos cuernos enormes
  papel(c, new THREE.ConeGeometry(0.34, 0.34, 4), h.blanco, 0, 0.27, -0.02);
  papel(c, hoja([[-0.33, 0.1], [0.33, 0.1], [0.23, 0.19], [0, 0.28], [-0.23, 0.19]]), h.rojo, 0, 0, 0.2).rotation.x = 0.1;
  for (const s of [-1, 1]) {
    [0, 1].forEach((i) => { papel(c, hoja([[0, 0.12], [0.2, 0.08], [0.25, -0.1], [0.04, -0.12]].map(([x, y]) => [x * s, y])), i ? h.rojo : h.blanco, (0.17 + i * 0.03) * s, 0.02 - i * 0.12, 0.02 - i * 0.03).rotation.y = 0.55 * s; });
    const cuerno = doble(c, [[0.03, 0], [0.2, 0.07], [0.45, 0.33], [0.52, 0.86], [0.3, 0.5], [0.05, 0.2]].map(([x, y]) => [x * s, y]), h, 0.04 * s, 0.22, 0.2, 1.12);
    cuerno.rotation.set(-0.12, 0.12 * s, 0);
  }
  papel(c, hoja([[-0.09, 0.2], [0, 0.12], [0.09, 0.2], [0, 0.42]]), h.oro, 0, 0, 0.25);
  // A la espalda, dos tiras en acordeón que vuelan al correr
  const tiras = LADOS.map(([, s]) => {
    let padre: THREE.Object3D = grupo(p.torso, 0.1 * s, 0.48, -0.17);
    return Array.from({ length: 6 }, (_, i) => {
      const g = grupo(padre, 0, i ? -0.18 : 0, 0);
      papel(g, hoja([[-0.085, 0], [0.085, 0], [0.085, -0.18], [i === 5 ? 0 : -0.085, i === 5 ? -0.05 : -0.18], ...(i === 5 ? [[-0.085, -0.18]] : [])]), i % 2 ? h.blanco : h.rojo);
      if (i % 2 === 0) olas(g, h.oro, 0, -0.11, -0.02, 0.05);
      padre = g;
      return g;
    });
  });
  let canto = 0;
  let saca = 0;
  let gana = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Pliegue;
    raiz.visible = raiz.visible && !tr.forma;
    saca = suave(saca, l.estado === 'punetazo' || tr.corte ? 1 : 0.42, dt, 24);
    katana.scale.set(1, saca, 1);
    // De perfil es solo una raya
    canto = suave(canto, tr.perfil && !celebra ? 1 : 0, dt, 16);
    if (canto > 0.02) {
      raiz.rotation.y *= 1 - canto;
      raiz.scale.x *= 1 - canto * 0.94;
      raiz.position.x += Math.sin(t * 3) * 0.02 * canto;
    }
    // Al ganar se pliega hasta desaparecer y sale del centro de la flor
    gana = celebra ? gana + dt : 0;
    if (celebra) {
      const k = gana < 0.6 ? 1 - gana / 0.6 : gana < 1.15 ? 0 : Math.min(1, (gana - 1.15) * 3.2);
      raiz.scale.multiplyScalar(Math.max(0.001, k));
      raiz.position.y += (1 - k) * 0.9;
      if (gana < 0.6) raiz.rotation.y += gana * 14;
    }
    ojos.forEach((o) => { o.scale.y = Math.sin(t * 1.3) > 0.985 ? 0.15 : 1; });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    tiras.forEach((ts, n) => ts.forEach((g, i) => { g.rotation.x = (i ? (i % 2 ? 0.5 : -0.5) * (1 - v * 0.8) : 0.25 + v * 0.95) + Math.sin(t * 7 - i * 0.8 + n) * (0.05 + v * 0.13); }));
    faldon.forEach((g, i) => { g.rotation.x = -0.3 - v * 0.2 - Math.max(0, l.vy * -0.03) + Math.sin(t * 6 + i * 1.4) * 0.03; });
  };
}

/** Caballero de cera derretida: casco vacío con una llama dentro, velas en los hombros y capa de humo. */
function cirio({ a, p, raiz, pon }: Taller): Animar {
  const { claro: oro, oscuro } = a.traje!;
  const [cera, sombra, fuego] = [a.torso, a.pantalon, a.pelo];
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: [number, number][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  /** Churretón que cuelga y acaba en gota. */
  const gotas = (padre: THREE.Object3D, n: number, rx: number, rz: number, y: number, largo: number, color = cera) => {
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + 0.3;
      const h = largo * (0.45 + ((i * 0.618) % 1) * 0.9);
      pon(padre, capsula(0.03, h), color, Math.sin(an) * rx, y - h / 2, Math.cos(an) * rz);
      pon(padre, bola(0.042, 1, 1.25, 1), color, Math.sin(an) * rx, y - h, Math.cos(an) * rz);
    }
  };
  const fuegos: THREE.Object3D[] = [];
  const vela = (padre: THREE.Object3D, x: number, y: number, z: number, r: number, h: number) => {
    pon(padre, cil(r, r * 1.12, h, 16), cera, x, y + h / 2, z);
    pon(padre, bola(r * 0.42, 1, 1.9, 1), cera, x + r * 0.75, y + h * 0.72, z + r * 0.6);
    brilla(padre, cil(0.008, 0.008, 0.05, 6), oscuro, x, y + h + 0.02, z);
    fuegos.push(llama(padre, fuego, r * 0.72, x, y + h + 0.025, z));
  };
  // Peto con cruz de oro y chorretones en la cintura
  pon(p.torso, torno([[0.17, 0], [0.24, 0.12], [0.33, 0.3], [0.32, 0.46], [0.2, 0.56], [0.12, 0.6]], 0.8), cera);
  gotas(p.torso, 9, 0.3, 0.25, 0.3, 0.17);
  pon(p.torso, new THREE.BoxGeometry(0.055, 0.33, 0.04), oro, 0, 0.33, 0.265);
  pon(p.torso, new THREE.BoxGeometry(0.22, 0.055, 0.04), oro, 0, 0.4, 0.265);
  pon(p.torso, aro(0.185, 0.045).rotateX(Math.PI / 2), oro, 0, 0.6);
  // Faldar en campana
  pon(p.cadera, torno([[0.34, -0.2], [0.29, -0.06], [0.2, 0.09]], 0.85), sombra);
  pon(p.cadera, aro(0.2, 0.05).rotateX(Math.PI / 2), oro, 0, 0.08);
  gotas(p.cadera, 11, 0.32, 0.27, -0.17, 0.15);
  for (const [lado, s] of LADOS) {
    const h = p[`hombro${lado}`];
    pon(h, bola(0.19, 1.1, 0.8, 1), cera, 0.04 * s, 0.04);
    pon(h, aro(0.18, 0.026).rotateX(Math.PI / 2), oro, 0.04 * s, -0.03);
    gotas(h, 6, 0.17, 0.16, -0.02, 0.1);
    // Van en el torso: si no, al subir los brazos se tumbarían
    vela(p.torso, 0.36 * s, 0.6, 0.06, 0.06, 0.24);
    vela(p.torso, 0.46 * s, 0.56, -0.03, 0.05, 0.13);
    vela(p.torso, 0.35 * s, 0.6, -0.12, 0.05, 0.38);
    pon(h, cil(0.075, 0.065, 0.2), sombra, 0, -0.17);
    const c = p[`codo${lado}`];
    pon(c, bola(0.085), oro);
    pon(c, cil(0.075, 0.115, 0.22), cera, 0, -0.12);
    gotas(c, 5, 0.105, 0.105, -0.2, 0.05);
    pon(c, bola(0.085), sombra, 0, -0.28);
    pon(p[`pierna${lado}`], cil(0.115, 0.1, 0.34), sombra, 0, -0.17);
    const r = p[`rodilla${lado}`];
    pon(r, bola(0.115, 1, 1, 1.1), oro, 0, 0.01, 0.02);
    pon(r, cil(0.085, 0.13, 0.32), cera, 0, -0.17);
    gotas(r, 6, 0.12, 0.12, -0.24, 0.07);
    pon(r, bola(0.12, 0.95, 0.55, 1.5), cera, 0, -0.37, 0.06);
  }
  // Espada de cera con la hoja encendida
  const espada = grupo(p.codoD, 0, -0.29, 0.02);
  espada.rotation.x = Math.PI / 2 - 0.25;
  pon(espada, cil(0.03, 0.03, 0.2), oscuro, 0, -0.04);
  pon(espada, bola(0.05), oro, 0, -0.15);
  pon(espada, new THREE.BoxGeometry(0.06, 0.05, 0.34), oro, 0, 0.07);
  pon(espada, cil(0.028, 0.055, 0.95, 4), cera, 0, 0.56);
  const filo = [0.3, 0.55, 0.8, 1.02].map((y, i) => llama(espada, fuego, 0.085 - i * 0.008, 0, y, 0));
  // Casco: un cascarón abierto por delante. Dentro solo hay fuego
  const c = grupo(p.cabeza, 0, 0.24, 0);
  const casco = grupo(c);
  const cascara = pon(casco, new THREE.SphereGeometry(0.31, 30, 20, Math.PI * 0.5 + 0.95, Math.PI * 2 - 1.9, 0.55, 1.9).scale(0.98, 1.12, 1), cera, 0, 0, 0, false);
  cascara.material = (cascara.material as THREE.Material).clone();
  (cascara.material as THREE.Material).side = THREE.DoubleSide;
  pon(casco, aro(0.17, 0.035).rotateX(Math.PI / 2), oro, 0, 0.3);
  for (const s of [-1, 1]) {
    pon(casco, capsula(0.03, 0.36), oro, 0.245 * s, 0.03, 0.2).rotation.x = 0.05;
    pon(casco, disco(0.075, 0.05).rotateY(Math.PI / 2), oro, 0.305 * s, 0, 0);
    // Alas de cera a los lados, a medio derretir
    [0, 1, 2].forEach((i) => { pon(casco, bola(0.05, 0.6, 3.4 - i * 0.75, 1), cera, (0.36 + i * 0.055) * s, 0.2 - i * 0.075, -0.05 - i * 0.03).rotation.z = -s * (0.3 + i * 0.33); });
  }
  pon(casco, aro(0.24, 0.035).rotateX(Math.PI / 2), oro, 0, -0.24);
  gotas(casco, 8, 0.25, 0.24, -0.22, 0.1);
  // El hueco, negro, para que la llama se vea desde lejos
  const hueco = new THREE.Mesh(new THREE.SphereGeometry(0.296, 26, 18).scale(0.98, 1.1, 1), new THREE.MeshBasicMaterial({ color: oscuro, side: THREE.BackSide }));
  casco.add(hueco);
  const cabeza = llama(c, fuego, 0.235, 0, -0.25, 0.03);
  const ojos = [-1, 1].map((s) => {
    const o = grupo(c, 0.1 * s, -0.02, 0.29);
    o.rotation.z = 0.32 * s;
    brilla(o, bola(0.092, 1.05, 0.72, 0.3), oscuro);
    brilla(o, bola(0.068, 1.05, 0.72, 0.4), a.ojos ?? 0xffffff, 0, 0, 0.012);
    return o;
  });
  // Capa de humo: volutas que se van abriendo
  const capa = Array.from({ length: 21 }, (_, i) => {
    const [f, k] = [Math.floor(i / 3), (i % 3) - 1];
    const g = brilla(p.torso, bola(0.13 + f * 0.022, 1, 1, 0.75), new THREE.Color(oscuro).lerp(new THREE.Color(0xaab4d8), 0.25 + f * 0.09).getHex(), 0, 0, 0, 0.62 - f * 0.065);
    (g.material as THREE.MeshBasicMaterial).depthWrite = false;
    return { g, f, k };
  });
  let crece = 1;
  let quita = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Cirio;
    raiz.visible = raiz.visible && !tr.escondido;
    const viva = celebra ? 1.9 : tr.renacido < 0.8 ? 2.1 : tr.chorro ? 1.6 : tr.carga?.fase === 'sopla' ? 1.9 : 0.95 + 0.45 * Math.min(1, l.vida / 60);
    crece = suave(crece, viva, dt, 9);
    arde(cabeza, t, 1);
    cabeza.scale.y *= crece;
    cabeza.scale.x *= 0.8 + crece * 0.2;
    fuegos.forEach((f) => arde(f, t, 0.75 + crece * 0.25));
    const corta = l.estado === 'punetazo' || tr.humo?.cae || tr.carga ? 1.7 : 1;
    filo.forEach((f) => { arde(f, t, corta); f.rotation.z += -Math.min(0.9, Math.abs(l.vx) * 0.1); });
    ojos.forEach((o) => { o.scale.y = Math.sin(t * 1.1) > 0.985 ? 0.12 : 1; });
    // Al ganar, clava la espada y se quita el casco
    quita = suave(quita, celebra ? 1 : 0, dt, 5);
    espada.visible = !celebra;
    casco.position.set(0.62 * quita, -0.72 * quita, 0.12 * quita);
    casco.rotation.z = -0.35 * quita;
    casco.scale.setScalar(1 - quita * 0.2);
    const v = Math.min(1.3, Math.abs(l.vx) / 5);
    capa.forEach(({ g, f, k }, i) => {
      g.position.set(k * (0.13 + f * 0.035) + Math.sin(t * 2.2 + f * 0.8 + k) * 0.02 * f, 0.5 - f * 0.165 * (1 - v * 0.42), -0.21 - f * (0.035 + v * 0.13) + Math.sin(t * 3 - f * 0.7) * 0.02 * f);
      g.scale.setScalar(1 + Math.sin(t * 2.7 + i) * 0.1);
    });
  };
}

/** Guerrera de mercurio: máscara lisa, pelo que gotea hacia arriba y brazos que se vuelven armas. */
function azogue({ a, p, raiz }: Taller): Animar {
  const [plata, noche] = [metal(a.torso), metal(a.pantalon)];
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const echa = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, mat = plata) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, tinta));
    padre.add(m);
    return m;
  };
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(new THREE.SplineCurve(ps.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), 30).scale(1, 1, z);
  /** Gota con la punta hacia arriba. */
  const gota = (r: number, alto: number) => torno([[0.001, 0], [r * 0.8, alto * 0.08], [r, alto * 0.24], [r * 0.6, alto * 0.55], [r * 0.2, alto * 0.82], [0.001, alto]]);
  const pecho = echa(p.torso, torno([[0.001, -0.02], [0.13, 0], [0.14, 0.12], [0.24, 0.3], [0.27, 0.43], [0.17, 0.54], [0.07, 0.6], [0.06, 0.68]], 0.78));
  refleja(pecho, raiz);
  // Dos cintas oscuras que la rodean, como remolinos
  echa(p.torso, aro(0.215, 0.028).rotateX(Math.PI / 2 + 0.45).scale(1, 1, 0.82), 0, 0.28, 0, noche);
  echa(p.torso, aro(0.155, 0.026).rotateX(Math.PI / 2 - 0.4).scale(1, 1, 0.85), 0, 0.1, 0, noche);
  // Falda que chorrea hacia arriba por los bordes
  echa(p.cadera, torno([[0.2, -0.22], [0.36, -0.33], [0.4, -0.3], [0.28, -0.16], [0.2, 0], [0.14, 0.1]], 0.88), 0, 0, 0, noche);
  const flecos = Array.from({ length: 10 }, (_, i) => {
    const an = (i / 10) * Math.PI * 2;
    return echa(p.cadera, gota(0.045, 0.2 + (i % 3) * 0.06).rotateX(Math.PI), Math.sin(an) * 0.36, -0.26, Math.cos(an) * 0.32, i % 2 ? plata : noche);
  });
  for (const [lado, s] of LADOS) {
    const h = p[`hombro${lado}`];
    echa(h, bola(0.12, 1.15, 0.95, 1), 0.01 * s, 0.01);
    echa(h, gota(0.085, 0.4), 0.09 * s, 0.03, -0.02, noche).rotation.z = -0.95 * s;
    echa(h, capsula(0.058, 0.18), 0, -0.14);
    echa(p[`codo${lado}`], gota(0.085, 0.36).rotateX(Math.PI), 0, 0.03);
    echa(p[`pierna${lado}`], torno([[0.06, -0.36], [0.085, -0.2], [0.115, -0.04], [0.08, 0.03]]));
    echa(p[`rodilla${lado}`], bola(0.075), 0, 0, 0.01, noche);
    // Acaba en punta: anda sobre dos agujas
    echa(p[`rodilla${lado}`], torno([[0.001, -0.42], [0.03, -0.32], [0.085, -0.12], [0.06, 0.02]]));
    echa(p[`rodilla${lado}`], bola(0.065, 0.9, 0.5, 1.8), 0, -0.38, 0.06);
  }
  // Las tres armas en las que se convierte el brazo
  const armas = [grupo(p.codoD, 0, -0.2), grupo(p.codoD, 0, -0.2), grupo(p.codoD, 0, -0.2)];
  echa(armas[0], gota(0.09, 1.9).rotateX(Math.PI));
  echa(armas[0], aro(0.12, 0.03).rotateX(Math.PI / 2), 0, -0.3, 0, noche);
  echa(armas[1], cil(0.05, 0.06, 0.85), 0, -0.4);
  echa(armas[1], new THREE.CapsuleGeometry(0.25, 0.42, 8, 20).rotateX(Math.PI / 2), 0, -0.95);
  for (const s of [-1, 1]) echa(armas[1], cil(0.27, 0.27, 0.08).rotateX(Math.PI / 2), 0, -0.95, 0.3 * s, noche);
  echa(armas[2], cil(0.035, 0.05, 1.15), 0, -0.55);
  echa(armas[2], guadana(1.15).rotateY(-Math.PI / 2), 0.02, -1.08, 0);
  // Cabeza: un huevo de espejo, sin cara; solo una costura
  const c = grupo(p.cabeza, 0, 0.25, 0);
  echa(c, bola(0.235, 0.92, 1.22, 0.95));
  echa(c, aro(0.235, 0.016, Math.PI).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).scale(1, 1.22, 0.95), 0, 0, 0.004, noche);
  echa(c, gota(0.04, 0.17), 0, 0.1, 0.225, noche).rotation.x = -0.25;
  // Pelo: chorros que suben, y gotas que se escapan
  const pelo = Array.from({ length: 9 }, (_, i) => {
    const k = i - 4;
    const eje = grupo(c, k * 0.045, 0.14 - Math.abs(k) * 0.02, -0.08 - (i % 2) * 0.05);
    eje.rotation.z = -k * 0.2;
    echa(eje, gota(0.085, 0.72 - Math.abs(k) * 0.075 + (i % 2) * 0.14), 0, 0, 0, i % 3 === 1 ? noche : plata);
    return eje;
  });
  const suben = Array.from({ length: 8 }, (_, i) => echa(c, gota(0.035 + (i % 3) * 0.01, 0.13), 0, 0, 0, i % 3 ? plata : noche));
  let saca = 0;
  let cual = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Azogue;
    raiz.visible = raiz.visible && !tr.forma;
    const pegando = l.estado === 'punetazo';
    if (pegando) cual = tr.arma;
    saca = suave(saca, pegando ? 1 : 0, dt, pegando ? 32 : 12);
    armas.forEach((g, i) => { g.visible = i === cual && saca > 0.04; g.scale.setScalar(Math.max(0.01, saca)); });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    pelo.forEach((g, i) => {
      g.rotation.x = -0.15 - v * 0.75 + Math.sin(t * 3.4 + i * 0.8) * 0.1;
      g.scale.set(1, 1 + Math.sin(t * 2.6 + i * 1.3) * 0.13 + (celebra || tr.espejo ? 0.2 : 0), 1);
    });
    suben.forEach((g, i) => {
      const k = (t * 0.55 + i * 0.125) % 1;
      g.position.set(Math.sin(i * 2.4) * 0.27, 0.45 + k * 0.85, -0.12 - k * v * 0.6 + Math.cos(i * 2.4) * 0.08);
      g.scale.setScalar(Math.sin(k * Math.PI));
    });
    flecos.forEach((g, i) => { g.scale.y = 1 + Math.sin(t * 3 + i * 1.7) * 0.3; });
    // Ondea como un charco al que le ha caído una piedra
    const ola = Math.sin(t * 2.4) * 0.018 + (l.estado === 'aturdido' ? Math.sin(t * 38) * 0.07 : 0);
    raiz.scale.x *= 1 + ola;
    raiz.scale.y *= 1 - ola;
  };
}

/** Letrero de neón con patas: solo el contorno encendido, y los cables colgando por detrás. */
function calambre({ a, p, raiz, pon }: Taller): Animar {
  const oscuro = a.traje!.oscuro;
  const [azul, rosa, oro] = [luzDe(a.torso), luzDe(a.pelo), luzDe(a.traje!.claro)];
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  // Cristal ahumado, para que se lea la figura sobre fondos claros
  const humo = new THREE.MeshBasicMaterial({ color: a.piel, transparent: true, opacity: 0.5, depthWrite: false });
  const relleno = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, humo);
    m.position.set(x, y, z);
    m.renderOrder = -1;
    padre.add(m);
  };
  const borne = (padre: THREE.Object3D, x: number, y: number, z = 0, r = 0.055) => pon(padre, cil(r, r, 0.07, 14), oscuro, x, y, z);
  // Torso: escudo con un rayo dentro
  const pecho = [[-0.13, 0.02], [-0.27, 0.3], [-0.25, 0.5], [-0.1, 0.56], [0.1, 0.56], [0.25, 0.5], [0.27, 0.3], [0.13, 0.02]];
  tubo(p.torso, pecho.map(([x, y]) => [x, y, 0.1]), azul, 0.042, true);
  tubo(p.torso, pecho.map(([x, y]) => [x * 0.9, y, -0.1]), azul, 0.03, true, 0.5, false);
  relleno(p.torso, new THREE.CapsuleGeometry(0.2, 0.2, 6, 16).scale(1.15, 1, 0.55), 0, 0.3);
  tubo(p.torso, [[0.07, 0.5, 0.17], [-0.08, 0.29, 0.18], [0.06, 0.3, 0.18], [-0.05, 0.08, 0.17]], oro, 0.032, false, 0.02);
  for (const s of [-1, 1]) for (const y of [0.16, 0.44]) tubo(p.torso, [[0.22 * s, y, 0.1], [0.26 * s, y, 0], [0.22 * s, y, -0.1]], azul, 0.024, false, 0.5, false);
  tubo(p.cadera, [[-0.17, 0.05, 0.1], [0.17, 0.05, 0.1], [0.2, 0.02, 0], [0.17, 0.05, -0.1], [-0.17, 0.05, -0.1], [-0.2, 0.02, 0]], oro, 0.03, true);
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    /** Hueso de luz: un lazo alargado de arriba abajo. */
    const lazo = (padre: THREE.Object3D, w: number, y0: number, y1: number, l: typeof azul) => {
      tubo(padre, [[-w * 0.7, y0, 0], [0, y0 + 0.03, w * 0.5], [w * 0.7, y0, 0], [w, (y0 + y1) / 2, 0], [w * 0.6, y1, 0], [0, y1 - 0.03, w * 0.4], [-w * 0.6, y1, 0], [-w, (y0 + y1) / 2, 0]], l, 0.034, true);
      relleno(padre, new THREE.CapsuleGeometry(w * 0.85, Math.abs(y1 - y0) * 0.7, 4, 10), 0, (y0 + y1) / 2);
    };
    // Hombrera en chispa
    tubo(h, [[-0.02 * s, 0.1, 0.05], [0.12 * s, 0.17, 0.05], [0.1 * s, 0.08, 0.05], [0.26 * s, 0.1, 0.05], [0.14 * s, 0, 0.05], [0.17 * s, -0.08, 0.05]], rosa, 0.034, false, 0.02);
    lazo(h, 0.07, 0, -0.24, azul);
    borne(c, 0, 0);
    lazo(c, 0.075, -0.05, -0.2, rosa);
    tubo(c, [[-0.09, -0.24, 0.02], [0.09, -0.24, 0.02], [0.1, -0.36, 0.02], [0, -0.4, 0.02], [-0.1, -0.36, 0.02]], oro, 0.032, true, 0.35);
    lazo(m, 0.09, 0, -0.3, rosa);
    borne(r, 0, 0.01, 0, 0.065);
    lazo(r, 0.08, -0.06, -0.3, azul);
    tubo(r, [[-0.07, -0.36, -0.06], [0.07, -0.36, -0.06], [0.08, -0.38, 0.17], [-0.08, -0.38, 0.17]], oro, 0.034, true, 0.3);
  }
  // Cabeza: bombilla con pelo de rayos
  const c = grupo(p.cabeza, 0, 0.25, 0);
  borne(p.cabeza, 0, 0.01, 0, 0.09);
  relleno(c, bola(0.215, 1, 1.05, 0.9));
  const cara = Array.from({ length: 10 }, (_, i) => { const an = (i / 10) * Math.PI * 2; return [Math.sin(an) * 0.24, Math.cos(an) * 0.25, 0.05]; });
  tubo(c, cara, azul, 0.042, true);
  tubo(c, cara.map(([x, y]) => [0, y, x * 0.92]), azul, 0.024, true, 0.5, false);
  const ojos = [-1, 1].map((s) => tubo(c, [[0.05 * s, -0.01, 0.21], [0.15 * s, 0.065, 0.17], [0.14 * s, -0.035, 0.18]], oro, 0.026, true, 0.1));
  tubo(c, [[-0.09, -0.11, 0.2], [-0.045, -0.145, 0.2], [0, -0.11, 0.21], [0.045, -0.145, 0.2], [0.09, -0.11, 0.2]], rosa, 0.02, false, 0.05);
  const pelo = [-1, 0, 1].map((k) => {
    const eje = grupo(c, k * 0.12, 0.2 - Math.abs(k) * 0.04, 0);
    eje.rotation.z = -k * 0.55;
    const e = 1.15 - Math.abs(k) * 0.2;
    tubo(eje, [[-0.06, 0, 0.03], [0.02, 0.2 * e, 0.03], [-0.07, 0.19 * e, 0.03], [0.05, 0.52 * e, 0.03], [0.03, 0.27 * e, 0.03], [0.12, 0.28 * e, 0.03], [0.06, 0, 0.03]], rosa, 0.034, false, 0.02);
    return eje;
  });
  // Capa de cables, cada uno con su enchufe
  const cables = [-2, -1, 0, 1, 2].map((k) => {
    let padre: THREE.Object3D = grupo(p.torso, k * 0.085, 0.48, -0.15);
    return Array.from({ length: 5 }, (_, i) => {
      const g = grupo(padre, 0, i ? -0.19 : 0, 0);
      pon(g, capsula(0.026, 0.17), k % 2 ? oscuro : a.piel, 0, -0.095);
      if (i === 4) {
        pon(g, new THREE.BoxGeometry(0.1, 0.09, 0.07), 0xfff6e6, 0, -0.22);
        for (const s of [-1, 1]) pon(g, cil(0.011, 0.011, 0.08, 8), 0xffc93a, 0.026 * s, -0.3, 0, false);
      }
      padre = g;
      return g;
    });
  });
  const colores = [azul, rosa, oro].map((l) => ({ l, base: l.color.clone(), claro: l.claro.clone() }));
  let luz = 1;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Calambre;
    raiz.visible = raiz.visible && !tr.cable;
    // Parpadea al recibir y, con poca vida, falla como un letrero viejo
    const falla = l.estado === 'aturdido' ? Math.sin(t * 55) > 0 : l.vida < 30 && !celebra ? Math.sin(t * 9) + Math.sin(t * 23) > 1.25 : false;
    luz = suave(luz, l.estado === 'ko' ? 0 : falla ? 0.1 : 1, dt, 45);
    colores.forEach(({ l: q, base, claro }, i) => {
      // Roto del todo: va pasando por todos los colores
      if (tr.roto > 0) { q.color.setHSL((t * 1.6 + i * 0.33) % 1, 1, 0.55); q.claro.copy(q.color).lerp(new THREE.Color(0xffffff), 0.7); } else { q.color.copy(base); q.claro.copy(claro); }
      brillo(q, luz * (0.94 + Math.sin(t * 31 + i * 2) * 0.06));
      q.halo.opacity *= tr.roto > 0 || celebra ? 1.7 : 1;
    });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    pelo.forEach((g, i) => { g.scale.y = 1 + (Math.sin(t * 19 + i * 2) > 0.7 ? 0.14 : 0); });
    ojos.forEach((g) => { g.scale.y = Math.sin(t * 1.4) > 0.985 ? 0.15 : 1; });
    cables.forEach((cs, n) => cs.forEach((g, i) => { g.rotation.x = (i ? 0.04 : 0.2 + v * 0.85) + Math.sin(t * 5 - i * 0.7 + n) * (0.05 + v * 0.1); g.rotation.z = (i ? 0 : (n - 2) * 0.09) + Math.sin(t * 3 + n * 1.4 - i * 0.5) * 0.05; }));
  };
}

/** Humo con capa: la máscara que lleva le cambia el cuerpo. */
function antifaz({ a, p, raiz, pon }: Taller): Animar {
  const caras = a.tinte!;
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  // Humo: material propio, para volverlo fantasma con la calavera
  const humo = new THREE.MeshStandardMaterial({ color: a.torso, emissive: a.piel, emissiveIntensity: 0.5, roughness: 1, transparent: true });
  const bordes: THREE.Mesh[] = [];
  const niebla = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, humo);
    m.position.set(x, y, z);
    m.castShadow = true;
    const b = new THREE.Mesh(geo, tinta);
    m.add(b);
    bordes.push(b);
    padre.add(m);
    return m;
  };
  niebla(p.torso, bola(0.25, 1.05, 1.1, 0.8), 0, 0.38);
  niebla(p.torso, bola(0.19, 1, 1.1, 0.85), 0, 0.14);
  niebla(p.cadera, bola(0.2, 1.05, 0.8, 0.95), 0, -0.02);
  for (const [lado] of LADOS) {
    niebla(p[`hombro${lado}`], capsula(0.075, 0.18), 0, -0.13);
    niebla(p[`codo${lado}`], capsula(0.07, 0.14), 0, -0.1);
    niebla(p[`codo${lado}`], bola(0.09), 0, -0.25);
    niebla(p[`pierna${lado}`], capsula(0.09, 0.22), 0, -0.17);
    niebla(p[`rodilla${lado}`], new THREE.ConeGeometry(0.1, 0.42, 14).rotateX(Math.PI), 0, -0.17);
  }
  // Cabeza y capucha vacías; la cara la pone la máscara
  const c = grupo(p.cabeza, 0, 0.25, 0);
  niebla(c, bola(0.225, 1, 1.05, 0.95), 0, 0, -0.03);
  const capucha = pon(c, new THREE.SphereGeometry(0.31, 28, 18, Math.PI * 0.5 + 0.85, Math.PI * 2 - 1.7, 0, 2.3).scale(1, 1.1, 1), claro, 0, 0.02, -0.05, false);
  capucha.material = (capucha.material as THREE.Material).clone();
  (capucha.material as THREE.Material).side = THREE.DoubleSide;
  pon(c, cono(0.13, 0.34, 14), claro, 0, 0.33, -0.17).rotation.x = -0.8;
  const puestas = caras.map((color, i) => { const g = mascara(c, i, color, 1.02); g.position.z = 0.17; return g; });
  // Las demás dan vueltas a su alrededor
  const orbita = grupo(raiz, 0, 1.3, 0);
  const sueltas = caras.map((color, i) => mascara(orbita, i, color, 0.62));
  const robada = grupo(c, 0.24, 0.2, 0.1);
  robada.rotation.set(0, 0.5, -0.5);
  let cual: THREE.Group | null = null;
  let deQuien = '';
  // Capa hecha jirones: siete tiras que van cada una por su lado
  pon(p.torso, new THREE.TorusGeometry(0.2, 0.07, 10, 24).rotateX(Math.PI / 2).scale(1.15, 1, 0.95), claro, 0, 0.58);
  const tiras = Array.from({ length: 7 }, (_, n) => {
    const k = n - 3;
    let padre: THREE.Object3D = grupo(p.torso, k * 0.085, 0.55, -0.17 + Math.abs(k) * 0.025);
    padre.rotation.y = k * 0.16;
    const largo = 5 + (n % 3);
    return Array.from({ length: largo }, (_, i) => {
      const g = grupo(padre, 0, i ? -0.17 : 0, 0);
      const w = 0.075 * (i === largo - 1 ? 0.6 : 1);
      const s = new THREE.Shape([[-w, 0.02], [w, 0.02], [w * 0.95, -0.18], [i === largo - 1 ? 0 : -w * 0.95, i === largo - 1 ? -0.3 : -0.18]].map(([x, y]) => new THREE.Vector2(x, y)));
      pon(g, new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), (n + i) % 5 === 2 ? claro : oscuro);
      padre = g;
      return g;
    });
  });
  // Tigre: garras de fuego. Demonio: garrote. Cuervo: alas. Calavera: costillas
  const garras = LADOS.map(([lado]) => {
    const g = grupo(p[`codo${lado}`], 0, -0.3, 0);
    pon(g, bola(0.12), caras[0]);
    for (let i = 0; i < 4; i++) {
      const z = pon(g, new THREE.ConeGeometry(0.035, 0.34, 10).rotateX(Math.PI), 0xffe9b0, (i - 1.5) * 0.055, -0.2, 0.04);
      z.rotation.set(-0.35, 0, (i - 1.5) * 0.14);
    }
    const f = llama(g, caras[0], 0.15, 0, 0, -0.02);
    return { g, f };
  });
  const garrote = grupo(p.codoD, 0, -0.27, 0);
  garrote.rotation.x = -0.35;
  pon(garrote, new THREE.CylinderGeometry(0.17, 0.05, 1.05, 14).rotateX(Math.PI), 0x4a3040, 0, -0.5);
  pon(garrote, aro(0.1, 0.03).rotateX(Math.PI / 2), 0xffd24a, 0, -0.32);
  for (let i = 0; i < 12; i++) { const an = i * 2.4; pon(garrote, cono(0.04, 0.12), 0xffd24a, Math.sin(an) * 0.165, -0.62 - (i % 4) * 0.11, Math.cos(an) * 0.165).rotation.set(Math.cos(an) * 1.57, 0, -Math.sin(an) * 1.57); }
  const musculo = grupo(p.torso, 0, 0.42, 0);
  for (const s of [-1, 1]) niebla(musculo, bola(0.17), 0.27 * s, 0.05, 0);
  const alas = LADOS.map(([, s]) => {
    const g = grupo(p.torso, 0.1 * s, 0.45, -0.16);
    for (let i = 0; i < 7; i++) {
      const eje = grupo(g);
      eje.rotation.z = -s * (0.55 + i * 0.26);
      pon(eje, bola(0.5 - i * 0.035, 0.15, 1, 0.06), i % 2 ? oscuro : caras[2], 0, 0.52 - i * 0.03, -i * 0.012);
    }
    return { g, s };
  });
  const huesos = grupo(p.torso, 0, 0.36, 0);
  for (let i = 0; i < 4; i++) pon(huesos, aro(0.225 - i * 0.022, 0.02).rotateX(Math.PI / 2).scale(1, 1, 0.82), caras[3], 0, 0.13 - i * 0.09, 0.012);
  pon(huesos, capsula(0.026, 0.32), caras[3], 0, 0, 0.18);
  let salta = 1;
  let gana = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Antifaz;
    const k = tr.cara;
    salta = tr.cambio < 0.25 ? 0.3 : suave(salta, 1, dt, 14);
    puestas.forEach((g, i) => { g.visible = i === k; g.scale.setScalar(1.02 * (2 - salta)); });
    garras.forEach(({ g, f }) => { g.visible = k === 0; g.scale.setScalar(l.estado === 'punetazo' || l.estado === 'patada' ? 1.45 : 1); if (g.visible) arde(f, t); });
    garrote.visible = musculo.visible = k === 1;
    alas.forEach(({ g, s }) => { g.visible = k === 2; g.rotation.y = s * (0.35 + Math.sin(t * (l.enSuelo ? 2.5 : 13)) * (l.enSuelo ? 0.12 : 0.6)); });
    huesos.visible = k === 3;
    humo.opacity = suave(humo.opacity, k === 3 ? 0.42 : 1, dt, 9);
    bordes.forEach((b) => { b.visible = k !== 3; });
    const libres = tr.robo?.fase === 'guerreros' ? [] : [0, 1, 2, 3].filter((i) => i !== k && tr.vidas[i] > 0);
    orbita.rotation.y = -raiz.rotation.y;
    sueltas.forEach((g, i) => {
      const n = libres.indexOf(i);
      g.visible = n >= 0;
      const an = t * 1.3 + (n / Math.max(1, libres.length)) * Math.PI * 2;
      // Por delante pasan bajas y por detrás altas: así no le tapan la cara
      g.position.set(Math.sin(an) * 1.02, 0.12 - Math.cos(an) * 0.62 + Math.sin(t * 2.2 + i * 2) * 0.06, Math.cos(an) * 0.5);
      g.rotation.set(0, Math.sin(an) * 0.5, Math.sin(t * 2 + i) * 0.15);
    });
    const e = tr.robada;
    if (e && deQuien !== e.ficha.id) {
      cual?.removeFromParent();
      cual = mascara(robada, 9, e.ficha.aspecto.piel, 0.75);
      deQuien = e.ficha.id;
    }
    robada.visible = e !== null && !celebra;
    const v = Math.min(1, Math.abs(l.vx) / 6);
    tiras.forEach((ts, n) => ts.forEach((g, i) => {
      g.rotation.x = (i ? 0.03 + v * 0.05 : 0.16 + v * 0.95 + Math.max(0, -l.vy) * 0.05) + Math.sin(t * 4.5 - i * 0.75 + n * 0.9) * (0.05 + v * 0.13);
      g.rotation.z = Math.sin(t * 2.7 - i * 0.6 + n * 1.7) * 0.07;
    }));
    // Al ganar, dedo a los labios: «shhh»
    gana = celebra ? gana + dt : 0;
    if (gana > 1.1) {
      raiz.rotation.y *= 0.25;
      p.torso.rotation.set(0.05, 0, 0);
      p.cabeza.rotation.set(0.08, 0, 0.12);
      p.hombroD.rotation.set(-1.05, 0, 0.55);
      p.codoD.rotation.set(-2, 0, 0);
      p.hombroI.rotation.set(0.1, 0, 0.12);
      p.codoI.rotation.set(-0.15, 0, 0);
      for (const n of ['piernaD', 'piernaI', 'rodillaD', 'rodillaI'] as const) p[n].rotation.set(0, 0, 0);
      garras[0].g.visible = garrote.visible = false;
    }
  };
}

/** Caballero de armadura negra y dorada, con un agujero negro por corazón y un sol tapado por cabeza. */
function eclipse({ a, p, raiz, pon }: Taller): Animar {
  const { claro: oro, oscuro } = a.traje!;
  const fuego = a.pelo;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 30).scale(1, 1, z);
  // Peto en forma de copa, con el marco dorado del agujero
  pon(p.torso, torno([[0.001, 0], [0.17, 0.01], [0.18, 0.1], [0.27, 0.28], [0.31, 0.44], [0.24, 0.57], [0.11, 0.63], [0.001, 0.64]], 0.78), a.torso);
  pon(p.torso, aro(0.185, 0.028).rotateX(Math.PI / 2).scale(1, 1, 0.8), oro, 0, 0.08);
  pon(p.torso, torno([[0.13, 0], [0.2, 0.09], [0.17, 0.09], [0.1, 0.01]]), oro, 0, 0.56);
  const marco = grupo(p.torso, 0, 0.35, 0.215);
  pon(marco, aro(0.185, 0.036), oro);
  for (let i = 0; i < 12; i++) {
    const an = (i / 12) * Math.PI * 2;
    pon(marco, cono(0.028, i % 2 ? 0.09 : 0.14, 8), oro, Math.sin(an) * 0.24, Math.cos(an) * 0.24, -0.02).rotation.z = -an;
  }
  const hueco = agujero(marco, fuego, 0.3, 0.35);
  // Puertas del pecho, para cuando gana
  const puertas = [-1, 1].map((s) => {
    const eje = grupo(marco, 0.19 * s, 0, 0.05);
    const media = new THREE.CylinderGeometry(0.18, 0.18, 0.035, 24, 1, false, s > 0 ? 0 : Math.PI, Math.PI).rotateX(Math.PI / 2);
    pon(eje, media, a.torso, -0.19 * s);
    pon(eje, bola(0.026), oro, -0.05 * s - 0.09 * s, 0, 0.03);
    return { eje, s };
  });
  // Faldones
  pon(p.cadera, cil(0.18, 0.2, 0.14), a.pantalon, 0, 0.02);
  for (let i = 0; i < 7; i++) {
    const g = grupo(p.cadera, 0, 0.06, 0);
    g.rotation.y = (i - 3) * 0.72;
    const f = pon(g, new THREE.BoxGeometry(0.17, 0.25, 0.03), i % 2 ? oscuro : a.torso, 0, -0.12, 0.215);
    f.rotation.x = -0.18;
    pon(g, new THREE.BoxGeometry(0.17, 0.03, 0.036), oro, 0, -0.235, 0.236).rotation.x = -0.18;
  }
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    // Hombreras de media luna, en tres placas
    for (let i = 0; i < 3; i++) {
      const g = grupo(h, 0.05 * s, 0.07 - i * 0.085, 0);
      g.rotation.z = -s * (0.25 + i * 0.12);
      pon(g, new THREE.SphereGeometry(0.2 - i * 0.02, 24, 12, 0, Math.PI * 2, 0, 1.35).scale(1.1, 0.72, 1), i === 1 ? oscuro : a.torso);
      pon(g, aro(0.195 - i * 0.02, 0.016).rotateX(Math.PI / 2).scale(1.1, 1, 1), oro, 0, 0.032);
    }
    const luna = pon(h, new THREE.TorusGeometry(0.15, 0.038, 10, 24, 2.6), oro, 0.14 * s, 0.17, 0);
    luna.rotation.z = s > 0 ? -1.75 : 1.75 + Math.PI - 2.6;
    pon(h, capsula(0.075, 0.16), oscuro, 0, -0.16);
    pon(c, bola(0.09), oro, 0, 0);
    pon(c, torno([[0.001, -0.25], [0.075, -0.24], [0.085, -0.16], [0.115, 0], [0.08, 0.02], [0.001, 0.02]]), a.torso, 0, -0.02);
    pon(c, aro(0.1, 0.018).rotateX(Math.PI / 2), oro, 0, -0.06);
    pon(c, new THREE.BoxGeometry(0.17, 0.15, 0.17), oscuro, 0, -0.32);
    pon(c, new THREE.BoxGeometry(0.18, 0.05, 0.18), oro, 0, -0.35);
    pon(m, capsula(0.105, 0.2), oscuro, 0, -0.17);
    pon(m, new THREE.SphereGeometry(0.125, 22, 14, 0, Math.PI, 0.3, 1.9), a.torso, 0, -0.13, 0.01);
    pon(r, bola(0.1, 1, 1, 1.05), oro, 0, 0.01, 0.03);
    pon(r, cono(0.04, 0.13), oro, 0, 0.09, 0.09).rotation.x = 0.5;
    pon(r, torno([[0.001, -0.33], [0.085, -0.33], [0.08, -0.22], [0.115, -0.08], [0.09, 0], [0.001, 0]]), a.botas);
    pon(r, new THREE.BoxGeometry(0.17, 0.09, 0.32), a.botas, 0, -0.36, 0.06);
    pon(r, cono(0.07, 0.16, 4).rotateX(Math.PI / 2), oro, 0, -0.365, 0.27);
  }
  // Sol tapado: casco negro liso con la corona ardiendo detrás y dos ranuras por ojos
  const c = grupo(p.cabeza, 0, 0.28, 0);
  pon(p.cabeza, cil(0.09, 0.11, 0.1), oscuro, 0, 0.02);
  const corona = agujero(c, fuego, 0.66, -0.45, true);
  pon(c, bola(0.235, 1, 1.04, 1), a.piel);
  pon(c, new THREE.TorusGeometry(0.238, 0.018, 8, 34, Math.PI).rotateY(Math.PI / 2), oro);
  const ojos = [-1, 1].map((s) => { const o = brilla(c, bola(0.055, 1.35, 0.42, 0.4), a.ojos ?? oro, 0.09 * s, 0.01, 0.213); o.rotation.set(0, 0.35 * s, 0.35 * s); return o; });
  for (let i = 0; i < 7; i++) {
    const an = (i - 3) * 0.42;
    pon(c, cono(0.035, i % 2 ? 0.15 : 0.23, 8), oro, Math.sin(an) * 0.29, Math.cos(an) * 0.29, -0.06).rotation.z = -an;
  }
  // Capa: cinco paños que se doblan hacia el agujero
  const capa = [-2, -1, 0, 1, 2].map((k) => {
    let padre: THREE.Object3D = grupo(p.torso, k * 0.115, 0.55, -0.21 + Math.abs(k) * 0.03);
    padre.rotation.y = k * 0.14;
    return Array.from({ length: 6 }, (_, i) => {
      const g = grupo(padre, 0, i ? -0.165 : 0, 0);
      pon(g, new THREE.BoxGeometry(0.135 + i * 0.008, 0.175, 0.02), k % 2 ? fuego : oscuro, 0, -0.085);
      if (i === 5) pon(g, new THREE.BoxGeometry(0.18, 0.035, 0.026), oro, 0, -0.17);
      padre = g;
      return g;
    });
  });
  // Pavesas que caen dentro del pecho
  const nube = grupo(raiz, 0, 1.2, 0);
  const pavesas = Array.from({ length: 12 }, (_, i) => brilla(nube, bola(0.03 + (i % 3) * 0.009), i % 2 ? fuego : oro));
  let talla = 0.3;
  let gana = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Eclipse;
    gana = celebra ? gana + dt : 0;
    const abierto = tr.boca !== null || tr.colapso !== null || (celebra && gana < 0.95);
    talla = suave(talla, abierto ? 0.62 : 0.3 + tr.masa * 0.0021 + (tr.carga > 0 ? 0.08 : 0), dt, 9);
    hueco.scale.setScalar(talla * (1 + Math.sin(t * (tr.lleno ? 26 : 5)) * (tr.lleno ? 0.09 : 0.03)));
    (hueco.material as THREE.ShaderMaterial).uniforms.fuerza.value = tr.lleno ? 1.5 : 1;
    corona.scale.setScalar(0.66 + Math.sin(t * 3) * 0.02 + tr.masa * 0.0014);
    const cierra = suaviza((gana - 0.95) / 0.25);
    puertas.forEach(({ eje, s }) => { eje.visible = cierra > 0; eje.rotation.y = s * 2 * (1 - cierra); });
    hueco.visible = cierra < 1;
    ojos.forEach((o) => { o.scale.y = Math.sin(t * 1.3) > 0.985 ? 0.12 : l.estado === 'aturdido' ? 0.5 : 1; });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    capa.forEach((g, n) => g.forEach((x, i) => {
      // Con la boca abierta, la capa se va por los lados hacia delante
      x.rotation.x = (i ? 0.03 : 0.13 + v * 0.75) + Math.sin(t * 3.6 - i * 0.7 + n * 0.5) * (0.035 + v * 0.07);
      x.rotation.z = suave(x.rotation.z, abierto ? -(n - 2) * 0.14 * (i ? 1 : 2) : (i ? 0 : (n - 2) * 0.06), dt, 6);
    }));
    const lejos = abierto ? 1.9 : 0.75 + tr.masa * 0.007;
    nube.visible = cierra === 0;
    pavesas.forEach((x, i) => {
      const k = 1 - ((t * (abierto ? 1.5 : 0.55) + i / 12) % 1);
      const an = i * 2.4 + (1 - k) * 5 + t;
      x.position.set(Math.cos(an) * lejos * k, Math.sin(an) * lejos * k * 0.75, 0.28 + 0.1 * Math.sin(an));
      x.scale.setScalar(0.35 + k);
    });
    // Se sacude las manos: ya está
    if (gana > 1.2) {
      const palma = Math.sin(t * 13) * 0.16;
      p.torso.rotation.set(0.04, 0, 0);
      p.cabeza.rotation.set(0.1, 0, Math.sin(t * 2) * 0.06);
      p.hombroD.rotation.set(-0.75 + palma, 0, 0.35);
      p.hombroI.rotation.set(-0.75 - palma, 0, -0.35);
      p.codoD.rotation.set(-1.05, 0, 0.3);
      p.codoI.rotation.set(-1.05, 0, -0.3);
    }
  };
}
const suaviza = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };

/** Rey de noche estrellada: flota dormido, con un solo ojo y una capa que acaba en manos. */
function pesadilla({ a, p, raiz, pon }: Taller): Animar {
  const { claro: luna } = a.traje!;
  const violeta = a.pelo;
  const cielo = noche(a.torso, violeta);
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const de = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, cielo);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, tinta));
    padre.add(m);
    return m;
  };
  // De abajo arriba siempre: al revés, las caras miran hacia dentro y sale negro
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(new THREE.SplineCurve((ps[0][1] > ps[ps.length - 1][1] ? [...ps].reverse() : ps).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24), 28).scale(1, 1, z);
  de(p.torso, torno([[0.001, -0.02], [0.13, 0], [0.13, 0.14], [0.21, 0.34], [0.24, 0.47], [0.13, 0.57], [0.06, 0.64], [0.05, 0.72], [0.001, 0.73]], 0.8));
  // La luna que se pasea por dentro
  const paseo = brilla(p.torso, geoLuna(0.085), luna, 0, 0.36, 0.19);
  // Faldón de humo: se va afinando y ondula
  const cola: THREE.Object3D[] = [];
  let padre: THREE.Object3D = grupo(p.cadera, 0, 0.06, 0);
  [[0.15, 0.24], [0.22, 0.24], [0.2, 0.24], [0.15, 0.22], [0.09, 0.24]].forEach(([r, h], i, todos) => {
    const g = grupo(padre, 0, i ? -0.17 : 0, 0);
    const sig = todos[i + 1]?.[0] ?? 0.001;
    de(g, torno([[0.001, 0.05], [r * 0.9, 0.03], [r, -h * 0.4], [(r + sig) / 2, -h * 0.85], [0.001, -h]], 0.85));
    padre = g;
    cola.push(g);
  });
  // Cuello de picos, como una noche con dientes
  for (let i = 0; i < 9; i++) {
    const an = (i / 9) * Math.PI * 2;
    const g = grupo(p.torso, Math.sin(an) * 0.15, 0.55, Math.cos(an) * 0.12);
    g.rotation.set(0, an, 0);
    pon(g, cono(0.06, 0.3, 4), i % 2 ? violeta : a.pantalon, 0, 0.06, 0.05).rotation.x = 0.85;
  }
  // Brazos largos con dedos de aguja
  for (const [lado, s] of LADOS) {
    const [h, c] = [p[`hombro${lado}`], p[`codo${lado}`]];
    de(h, bola(0.1), 0, 0.02);
    de(h, torno([[0.001, 0], [0.06, -0.02], [0.05, -0.2], [0.045, -0.29], [0.001, -0.3]]));
    de(c, torno([[0.001, 0.03], [0.055, 0], [0.05, -0.16], [0.1, -0.27], [0.001, -0.25]]));
    pon(c, aro(0.08, 0.014).rotateX(Math.PI / 2), luna, 0, -0.25);
    for (let i = 0; i < 4; i++) pon(c, cono(0.022, 0.24, 8).rotateX(Math.PI), violeta, (i - 1.5) * 0.043, -0.38, 0.01).rotation.set(-0.15, 0, (i - 1.5) * 0.16 * (s > 0 ? 1 : 1));
  }
  // Cabeza de gota, un solo ojo y la corona de lunas flotando
  const c = grupo(p.cabeza, 0, 0.3, 0);
  de(c, torno([[0.001, -0.29], [0.1, -0.24], [0.2, -0.08], [0.235, 0.07], [0.19, 0.22], [0.08, 0.33], [0.001, 0.36]], 0.92));
  const parpado = new THREE.MeshBasicMaterial({ color: a.pantalon });
  const mirada = ojoNoche(c, 0.165, a.ojos!, parpado, luna);
  mirada.g.position.set(0, 0.02, 0.125);
  pon(c, new THREE.TorusGeometry(0.182, 0.018, 8, 34), luna, 0, 0.02, 0.135);
  const boca = [-2, -1, 0, 1, 2].map((i) => brilla(c, cono(0.016, 0.05, 5).rotateX(Math.PI), 0xffffff, i * 0.035, -0.195 + i * i * 0.004, 0.155 - Math.abs(i) * 0.006));
  const corona = grupo(c, 0, 0.36, 0);
  corona.rotation.x = 0.16;
  const lunas = Array.from({ length: 6 }, (_, i) => {
    const an = (i / 6) * Math.PI * 2;
    const g = grupo(corona, Math.sin(an) * 0.225, i % 2 ? 0 : 0.05, Math.cos(an) * 0.225);
    g.rotation.y = an;
    pon(g, geoLuna(i % 2 ? 0.075 : 0.11), luna, 0, 0.03, -0.01).rotation.z = Math.PI / 2 + (i % 3 - 1) * 0.35;
    return g;
  });
  // Capa: cinco brazos de sombra que acaban en mano
  const capa = [-2, -1, 0, 1, 2].map((k) => {
    let q: THREE.Object3D = grupo(p.torso, k * 0.09, 0.53, -0.17 + Math.abs(k) * 0.03);
    q.rotation.y = k * 0.17;
    const n = 5 + (Math.abs(k) % 2);
    return Array.from({ length: n }, (_, i) => {
      const g = grupo(q, 0, i ? -0.17 : 0, 0);
      const w = 0.17 - i * 0.017;
      pon(g, new THREE.BoxGeometry(w, 0.185, 0.02), (i + k + 4) % 2 ? a.pantalon : a.piel, 0, -0.09);
      if (i === n - 1) {
        pon(g, bola(0.07, 1, 1, 0.45), violeta, 0, -0.23);
        for (let d = 0; d < 4; d++) pon(g, capsula(0.016, 0.09), violeta, (d - 1.5) * 0.037, -0.33, 0).rotation.z = (d - 1.5) * 0.22;
        pon(g, capsula(0.016, 0.06), violeta, 0.08, -0.22, 0).rotation.z = 0.95;
      }
      q = g;
      return g;
    });
  });
  let abierto = 0;
  let flota = 0;
  return (l, t, dt, celebra) => {
    relojNoche.value = t;
    const tr = l.truco as Pesadilla;
    raiz.visible = raiz.visible && !tr.bandada && !(tr.pasillo && tr.pasillo.t > Pesadilla.INTRO);
    const ko = l.estado === 'ko';
    flota = suave(flota, ko ? 0 : 0.16, dt, 5);
    raiz.position.y += flota + (ko ? 0 : Math.sin(t * 2.1) * 0.05);
    // Dormido casi siempre; entreabre el ojo al asustar y del todo en la ulti
    const quiere = tr.pasillo || tr.rebobina ? 1 : tr.susto ? 0.6 : l.estado === 'aturdido' ? 0.35 : celebra ? 0.75 : Math.max(0, Math.sin(t * 0.9) * 8 - 7.3) * 0.55;
    abierto = suave(abierto, quiere, dt, 14);
    mirada.abre(abierto);
    mirada.mira.rotation.y = Math.sin(t * 1.7) * 0.22;
    boca.forEach((b) => { b.scale.y = 0.6 + abierto * 1.1; });
    paseo.position.set(Math.sin(t * 0.7) * 0.075, 0.35 + Math.sin(t * 1.1) * 0.07, 0.185 - Math.abs(Math.sin(t * 0.7)) * 0.02);
    paseo.rotation.z = Math.sin(t * 0.5) * 0.5;
    c.rotation.z = Math.sin(t * 1.05) * 0.07 * (1 - abierto);
    corona.rotation.y = t * 0.5;
    lunas.forEach((g, i) => { g.position.y = (i % 2 ? 0 : 0.05) + Math.sin(t * 2 + i * 1.3) * 0.022; });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    cola.forEach((g, i) => { g.rotation.x = v * 0.24 + Math.sin(t * 3 - i * 0.8) * 0.07 * i; g.rotation.z = Math.sin(t * 2.2 - i * 0.9) * 0.055 * i; });
    capa.forEach((gs, n) => gs.forEach((g, i) => {
      g.rotation.x = (i ? 0.035 + v * 0.05 : 0.24 + v * 0.85) + Math.sin(t * 3.2 - i * 0.75 + n * 1.1) * (0.06 + v * 0.08);
      g.rotation.z = (i ? 0 : (n - 2) * 0.13) + Math.sin(t * 2.1 - i * 0.6 + n * 1.9) * 0.08;
    }));
  };
}

/** Medio ninja y medio montón de cubitos, con una pantalla rota por cara. */
function roto({ a, p, raiz, pon }: Taller): Animar {
  const colores = a.tinte!;
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const [[sano, s], [malo, sm]] = LADOS;
  const medio = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 18, s > 0 ? -0.25 : Math.PI - 0.25, Math.PI + 0.5).scale(1, 1, z);
  // Mitad buena: ninja
  pon(p.torso, medio([[0.001, -0.02], [0.16, 0], [0.17, 0.14], [0.24, 0.36], [0.25, 0.48], [0.13, 0.58], [0.001, 0.6]], 0.76), a.torso);
  const faja = pon(p.torso, capsula(0.035, 0.44), claro, 0.02 * s, 0.33, 0.185);
  faja.rotation.set(-0.12, 0, 0.62 * s);
  pon(p.cadera, medio([[0.001, -0.12], [0.16, -0.1], [0.19, 0.02], [0.17, 0.08], [0.001, 0.08]], 0.85), a.pantalon);
  pon(p.cadera, aro(0.185, 0.03).rotateX(Math.PI / 2).scale(1, 1, 0.82), a.cinturon!, 0, 0.07);
  const cinta = [0, 1].map((i) => { const g = grupo(p.cadera, 0.12 * s, 0.05, 0.16); pon(g, new THREE.BoxGeometry(0.07, 0.3 + i * 0.07, 0.015), a.cinturon!, i * 0.05 * s, -0.17); return g; });
  const [h, c, m, r] = [p[`hombro${sano}`], p[`codo${sano}`], p[`pierna${sano}`], p[`rodilla${sano}`]];
  pon(h, bola(0.12, 1, 0.9, 1), claro, 0.02 * s, 0.02);
  pon(h, capsula(0.075, 0.18), a.torso, 0, -0.14);
  pon(c, capsula(0.066, 0.15), oscuro, 0, -0.11);
  for (let i = 0; i < 4; i++) pon(c, aro(0.073, 0.013).rotateX(Math.PI / 2).rotateZ(0.15), claro, 0, -0.06 - i * 0.045, 0);
  pon(c, bola(0.085), oscuro, 0, -0.29);
  pon(m, capsula(0.1, 0.2), a.pantalon, 0, -0.17);
  pon(r, capsula(0.075, 0.2), oscuro, 0, -0.16);
  for (let i = 0; i < 4; i++) pon(r, aro(0.084, 0.014).rotateX(Math.PI / 2).rotateZ(-0.15), claro, 0, -0.08 - i * 0.055, 0);
  pon(r, bola(0.095, 0.9, 0.65, 1.6), a.botas, 0, -0.35, 0.05);
  // Mitad mala: cubitos que se sueltan y vuelven
  const L = 0.088;
  const partes: { q: ReturnType<typeof cubos>; sitios: number[][] }[] = [];
  const monta = (padre: THREE.Object3D, sitios: number[][]) => partes.push({ q: cubos(padre, sitios.length, colores, L * 0.96), sitios });
  const relleno = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cabe: (x: number, y: number, z: number) => boolean) => {
    const v: number[][] = [];
    for (let x = x0; x <= x1 + 0.001; x += L) for (let y = y0; y <= y1 + 0.001; y += L) for (let z = z0; z <= z1 + 0.001; z += L) if (cabe(x, y, z)) v.push([x * sm, y, z]);
    return v;
  };
  monta(p.torso, relleno(0.02, 0.24, 0.02, 0.56, -0.13, 0.14, (x, y, z) => x < 0.14 + y * 0.24 - Math.max(0, y - 0.46) * 0.9 && Math.abs(z) + x * 0.35 < 0.2 && (Math.abs(z) > 0.06 || x > 0.1)));
  monta(p.cadera, relleno(0.02, 0.17, -0.1, 0, -0.1, 0.1, () => true));
  monta(p[`hombro${malo}`], relleno(-0.044, 0.05, -0.27, 0.06, -0.044, 0.05, (x, y) => y < 0 || x > -0.02));
  monta(p[`codo${malo}`], relleno(-0.044, 0.05, -0.36, -0.02, -0.044, 0.05, (_x, y, z) => y < -0.24 || z > 0 || y > -0.1));
  monta(p[`pierna${malo}`], relleno(-0.044, 0.05, -0.31, 0, -0.044, 0.05, () => true));
  monta(p[`rodilla${malo}`], relleno(-0.044, 0.05, -0.38, -0.03, -0.044, 0.14, (_x, y, z) => z < 0.05 || y < -0.3));
  // Capucha con una pantalla rota dentro
  const cara = grupo(p.cabeza, 0, 0.27, 0);
  pon(p.cabeza, cil(0.08, 0.1, 0.1), oscuro, 0, 0.02);
  const capucha = pon(cara, new THREE.SphereGeometry(0.29, 28, 18, Math.PI * 0.5 + 0.9, Math.PI * 2 - 1.8, 0, 2.35).scale(0.98, 1.08, 1), a.torso, 0, 0, -0.03, false);
  capucha.material = (capucha.material as THREE.Material).clone();
  (capucha.material as THREE.Material).side = THREE.DoubleSide;
  pon(cara, cono(0.12, 0.3), a.torso, 0, 0.27, -0.16).rotation.x = -0.95;
  pon(cara, new THREE.BoxGeometry(0.4, 0.34, 0.2), oscuro, 0, 0, 0.09);
  const pantalla = brilla(cara, new THREE.PlaneGeometry(0.35, 0.29), 0x0c1424, 0, 0, 0.193);
  const lineas = Array.from({ length: 5 }, (_, i) => brilla(cara, new THREE.PlaneGeometry(0.35, 0.016), colores[i], 0, 0, 0.1945, 0.8));
  const ojos = [-1, 1].map((k) => { const g = grupo(cara, 0.085 * k, 0.025, 0.197); brilla(g, new THREE.PlaneGeometry(0.095, 0.05), a.ojos ?? 0xff2f4f); brilla(g, new THREE.PlaneGeometry(0.035, 0.03), 0xffffff, 0.012 * k, 0, 0.002); g.rotation.z = 0.32 * k; return g; });
  const boca = Array.from({ length: 5 }, (_, i) => brilla(cara, new THREE.PlaneGeometry(0.032, 0.026), a.ojos ?? 0xff2f4f, (i - 2) * 0.044, -0.085, 0.197));
  // Grieta en estrella, por la esquina del lado malo
  for (const [x, y, g, largo] of [[0.12, 0.09, 0.5, 0.17], [0.07, 0.06, -0.75, 0.15], [0.13, 0.03, 1.5, 0.13], [0.03, 0.1, 0.1, 0.12]]) brilla(cara, new THREE.PlaneGeometry(largo, 0.007), 0xffffff, x * sm, y, 0.199).rotation.z = g * sm;
  const antenas = cubos(cara, 14, colores, 0.06);
  // Bufanda de tirones
  const bufanda = [0, 1].map((n) => {
    let g: THREE.Object3D = grupo(p.torso, 0.05 * (n ? 1 : -1), 0.57, -0.15);
    return Array.from({ length: 5 }, (_, i) => { const q = grupo(g, 0, i ? -0.13 : 0, 0); pon(q, new THREE.BoxGeometry(0.1, 0.135, 0.022), i === 4 ? colores[n] : a.cinturon!, 0, -0.065); g = q; return q; });
  });
  pon(p.torso, new THREE.TorusGeometry(0.13, 0.055, 10, 24).rotateX(Math.PI / 2), a.cinturon!, 0, 0.58);
  let suelto = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Fallo;
    raiz.visible = raiz.visible && !tr.fuera;
    // Va a tirones: el dibujo salta de sitio en vez de deslizarse
    const tic = Math.floor(t * 11);
    const azar = (n: number) => { const x = Math.sin(tic * 12.9 + n * 78.2) * 43758.5; return x - Math.floor(x); };
    const salta = azar(1) > 0.9 || l.estado === 'aturdido' || tr.tirones > 0;
    if (salta) raiz.position.x += (azar(2) - 0.5) * 0.22;
    suelto = suave(suelto, l.estado === 'ko' ? 1.6 : l.estado === 'aturdido' || tr.tirones > 0 ? 1.1 : 0.22 + Math.min(1, Math.abs(l.vx) / 7) * 0.25, dt, 9);
    let n = 0;
    for (const { q, sitios } of partes) {
      sitios.forEach(([x, y, z], i) => {
        // De vez en cuando, uno se va flotando y vuelve
        const f = Math.max(0, Math.sin(t * 1.3 + n * 2.399)) ** 5 * suelto;
        const giro = f * 5;
        q.pon(i, x + f * (0.3 + (n % 5) * 0.05) * sm, y + f * 0.24 * Math.sin(n * 1.7), z + f * 0.25 * Math.cos(n * 2.3), 1 - f * 0.25, giro);
        n++;
      });
      q.listo();
    }
    for (let i = 0; i < 14; i++) {
      const k = (t * 0.5 + i / 14) % 1;
      antenas.pon(i, sm * (0.2 + k * 0.42), 0.12 + k * 0.4 + Math.sin(i * 2.1) * 0.13, -0.05 + Math.sin(i * 1.3) * 0.12, 1 - k, k * 4);
    }
    antenas.listo();
    (pantalla.material as THREE.MeshBasicMaterial).color.setHex(tr.azul ? 0x1f5fe0 : salta ? colores[tic % 5] : 0x0c1424);
    lineas.forEach((x, i) => { x.position.y = ((t * (0.25 + i * 0.13) + i * 0.21) % 0.28) - 0.14; x.position.x = salta ? (azar(i + 5) - 0.5) * 0.09 : 0; x.scale.y = 0.4 + azar(i + 9); });
    ojos.forEach((g, i) => { g.scale.y = l.estado === 'aturdido' ? 0.3 : Math.sin(t * 1.5) > 0.98 ? 0.1 : 1; g.position.y = 0.025 + (salta && i ? 0.05 : 0); });
    boca.forEach((x, i) => { x.position.y = -0.085 + (celebra ? Math.abs(i - 2) * 0.017 - 0.015 : ((i + tic) % 2) * 0.018); });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    bufanda.forEach((gs, k) => gs.forEach((g, i) => { g.rotation.x = (i ? 0.04 : 0.5 + v * 0.85) + Math.sin(t * 6 - i * 0.8 + k) * 0.13; g.rotation.z = (i ? 0 : (k - 0.5) * 0.4) + Math.sin(t * 4 + k * 2 - i) * 0.06; }));
    cinta.forEach((g, i) => { g.rotation.x = -v * 0.5 + Math.sin(t * 5 + i) * 0.08; });
  };
}

/** Cazador con máscara de hierro y un monstruo a cuestas; suelto, el que va a cuestas es él. */
function bestia({ a, p, raiz, pon }: Taller): Animar {
  const { claro: venda, oscuro } = a.traje!;
  const [pelo, punta, hueso, carne] = a.tinte!;
  const pinta = { pelo, punta, ojos: a.ojos!, hueso, carne };
  const hierro = 0x9aa3b8;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 26).scale(1, 1, z);
  // Cazador: abrigo corto, vendas y correas
  pon(p.torso, torno([[0.001, -0.02], [0.15, 0], [0.15, 0.15], [0.2, 0.36], [0.2, 0.48], [0.1, 0.57], [0.001, 0.58]], 0.78), a.torso);
  pon(p.torso, torno([[0.13, -0.16], [0.24, -0.2], [0.17, 0.02], [0.13, 0.02]], 0.85), a.torso);
  pon(p.torso, aro(0.158, 0.032).rotateX(Math.PI / 2).scale(1, 1, 0.8), a.cinturon!, 0, 0.03);
  pon(p.torso, new THREE.BoxGeometry(0.1, 0.09, 0.03), 0xe0b04a, 0, 0.03, 0.135);
  pon(p.cadera, cil(0.15, 0.15, 0.14), a.pantalon, 0, -0.01);
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.1), a.torso, 0, 0.01);
    pon(h, capsula(0.066, 0.18), a.torso, 0, -0.14);
    pon(c, capsula(0.055, 0.16), a.piel, 0, -0.11);
    for (let i = 0; i < 5; i++) pon(c, aro(0.061, 0.017).rotateX(Math.PI / 2 + (i % 2 ? 0.2 : -0.2)), venda, 0, -0.03 - i * 0.043);
    pon(c, bola(0.075), venda, 0, -0.29);
    // Puntas sueltas de la venda
    pon(c, new THREE.BoxGeometry(0.035, 0.18, 0.01), venda, 0.05 * s, -0.33, -0.05).rotation.x = 0.5;
    pon(m, capsula(0.085, 0.2), a.pantalon, 0, -0.17);
    pon(r, capsula(0.068, 0.18), venda, 0, -0.12);
    pon(r, torno([[0.001, -0.35], [0.075, -0.35], [0.085, -0.2], [0.1, -0.16], [0.001, -0.15]]), a.botas);
    pon(r, bola(0.085, 0.9, 0.7, 1.6), a.botas, 0, -0.35, 0.05);
  }
  const c = grupo(p.cabeza, 0, 0.24, 0);
  pon(c, bola(0.19, 1, 1.08, 0.95), oscuro);
  const capucha = pon(c, new THREE.SphereGeometry(0.255, 28, 18, Math.PI * 0.5 + 0.8, Math.PI * 2 - 1.6, 0, 2.4).scale(1, 1.1, 1.05), oscuro, 0, 0.01, -0.03, false);
  capucha.material = (capucha.material as THREE.Material).clone();
  (capucha.material as THREE.Material).side = THREE.DoubleSide;
  pon(c, cono(0.1, 0.26), oscuro, 0, 0.24, -0.14).rotation.x = -1;
  // Máscara de hierro con rendijas y remaches
  pon(c, new THREE.SphereGeometry(0.2, 26, 16, Math.PI * 0.5 - 0.95, 1.9, 0.75, 1.75).scale(1, 1.15, 1.05), hierro, 0, 0, 0.01);
  for (const s of [-1, 1]) {
    brilla(c, new THREE.CapsuleGeometry(0.017, 0.07, 4, 8).rotateZ(Math.PI / 2), 0x14101c, 0.075 * s, 0.045, 0.2).rotation.set(0, 0.35 * s, 0.25 * s);
    brilla(c, bola(0.015), 0xff5a3a, 0.075 * s, 0.045, 0.212);
    for (const y of [0.13, -0.12]) pon(c, bola(0.018), 0x5c6478, 0.13 * s, y, 0.155);
  }
  for (let i = -2; i <= 2; i++) brilla(c, new THREE.CapsuleGeometry(0.008, 0.07, 4, 6), 0x14101c, i * 0.032, -0.085, 0.207 - Math.abs(i) * 0.006);
  pon(c, new THREE.BoxGeometry(0.018, 0.2, 0.03), 0x5c6478, 0, 0.06, 0.205);

  // El monstruo a la espalda
  const carga = grupo(p.torso, 0, 0.36, -0.36);
  const chepa = peluda(carga, pinta, [0.42, 0.46, 0.36], 90, 0.3);
  const testa = cabeza(carga, pinta, true);
  // Asoma por encima de la capucha, para que se le vea la máscara
  peluda(carga, pinta, [0.27, 0.36, 0.25], 34, 0.26, 0, 0.62, -0.1);
  const brazos = [-1, 1].map((s) => { const z = zarpa(carga, pinta, 0.85); z.g.position.set(0.4 * s, 0.22, 0.05); return { ...z, s }; });
  const colgando = [-1, 1].map((s) => { const z = zarpa(carga, pinta, 0.55); z.g.position.set(0.2 * s, -0.36, -0.02); return z; });
  // Cinco cadenas con su candado: se van quitando
  const cadenas = [0, 1, 2, 3, 4].map((i) => {
    const g = grupo(p.torso, 0, [0.44, 0.34, 0.24, 0.14, 0.52][i], -0.17);
    g.rotation.z = [0.5, -0.45, 0.25, -0.2, 0.02][i];
    const n = 18;
    for (let k = 0; k < n; k++) { const an = (k / n) * Math.PI * 2; ponBestia(g, new THREE.TorusGeometry(0.052, 0.016, 6, 12).scale(1.4, 1, 1), hierro, Math.cos(an) * 0.43, 0, Math.sin(an) * 0.4).rotation.set(k % 2 ? 1.5 : 0, -an + Math.PI / 2, 0, 'YXZ'); }
    const x = [0.12, -0.12, 0.09, -0.08, 0][i];
    pon(g, new THREE.BoxGeometry(0.11, 0.1, 0.05), 0xe0b04a, x, -0.05, 0.42);
    pon(g, aro(0.035, 0.012, Math.PI), hierro, x, 0, 0.42);
    const luz = brilla(g, bola(0.021), a.ojos!, x, -0.05, 0.452);
    return { g, luz };
  });
  // Suelta: la fiera entera, y él montado
  const suelta = fiera(raiz, pinta);
  suelta.g.position.z = -0.1;
  const riendas = [-1, 1].map((s) => { const g = grupo(suelta.cuerpo, 0.2 * s, 0.55, 0.45); const x = cadena(g, 7, 0.05); x.entre(0, 0, 0.62, -0.18, 0, 0.06); g.rotation.y = -Math.PI / 2; return g; });
  let k = 0;
  let gana = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Bestia;
    gana = celebra ? gana + dt : 0;
    const libre = (tr.suelta > 0 || l.truco!.crece > 0) && l.estado !== 'ko' && !celebra;
    raiz.visible = raiz.visible && !(tr.noche && tr.noche.t > 0.8);
    k = suave(k, libre ? 1 : 0, dt, 11);
    carga.visible = !libre && !celebra;
    suelta.g.visible = libre || celebra;
    riendas.forEach((g) => { g.visible = libre; });
    cadenas.forEach(({ g, luz }, i) => { g.visible = !libre && !celebra && i < tr.cadenas; g.position.x = i === tr.cadenas - 1 && tr.rota > 1 ? Math.sin(t * 37) * 0.006 : 0; luz.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.25); });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    if (carga.visible) {
      // Respira, gruñe y no le quita ojo al rival
      const furia = 1 - tr.cadenas / 5;
      const abre = tr.rugido || tr.muerde ? 1 : 0.12 + Math.max(0, Math.sin(t * 1.9)) * 0.25 + furia * 0.25;
      chepa.scale.set(1 + Math.sin(t * 2.6) * 0.03, 1 + Math.sin(t * 2.6) * 0.045, 1);
      testa.boca(abre + Math.sin(t * 31) * 0.05 * furia);
      testa.jaula.visible = !tr.rugido && !tr.muerde && tr.cadenas > 2;
      const estira = tr.muerde ? Math.sin(Math.min(1, tr.muerde.t / 0.3) * Math.PI * 0.5) : 0;
      testa.g.position.set(0, 1.04 - estira * 0.75 + Math.sin(t * 2.6) * 0.025, 0.02 + estira * 1.05);
      testa.g.scale.setScalar(1 + estira * 0.3);
      testa.g.rotation.set(0.28 + (tr.rugido ? -0.3 : 0), Math.sin(t * 1.1) * 0.2 * (1 - estira) + (tr.muerde?.e ? Math.sin(tr.muerde.t * 22) * 0.4 : 0), Math.sin(t * 0.8) * 0.1);
      const golpe = tr.latigo ? Math.sin(Math.min(1, Math.max(0, tr.latigo.t - 0.1) / 0.28) * Math.PI) : tr.garras && tr.garras.t < 0.35 ? 1 : 0;
      brazos.forEach(({ g, codo, s }) => {
        g.rotation.set(-0.25 - golpe * (s > 0 ? 1.7 : 0.9) + Math.sin(t * 2 + s) * 0.08 + v * 0.3, 0, 0.22 * s + Math.sin(t * 1.7 + s) * 0.05);
        codo.rotation.x = -0.55 + golpe * 0.35;
      });
      colgando.forEach(({ g }, i) => { g.rotation.x = 0.3 + v * 0.7 + Math.sin(t * 3 + i * 2) * 0.12; });
      // Voltereta: el que cae encima es él
      if (tr.salton) p.torso.rotation.x += Math.min(1, tr.salton.t / 0.24) * (tr.salton.t < 0.36 ? 1 : Math.max(0, (0.5 - tr.salton.t) / 0.14)) * 1.5;
    }
    if (libre) {
      const muerde = tr.latigo ? Math.sin(Math.min(1, tr.latigo.t / 0.3) * Math.PI) : tr.rugido ? 1 : 0;
      suelta.mueve(t, v, muerde);
      suelta.g.rotation.set(0, 0, 0);
      suelta.g.position.set(0, tr.salton ? Math.sin(Math.min(1, tr.salton.t / 0.3) * Math.PI) * 0.45 : 0, -0.1);
      suelta.g.scale.setScalar(0.35 + 0.65 * k);
      // Montado y agarrado
      p.cadera.position.y = 0.82 + (0.68 + suelta.g.position.y + (suelta.cuerpo.position.y - 1.02)) * k;
      p.torso.rotation.set(0.15 + v * 0.25, 0, Math.sin(t * 9) * 0.04 * v);
      for (const [lado, s] of LADOS) {
        p[`pierna${lado}`].rotation.set(-0.95, 0, 0.62 * s);
        p[`rodilla${lado}`].rotation.set(1.05, 0, 0);
        p[`hombro${lado}`].rotation.set(-0.95 + Math.sin(t * 12) * 0.08 * v, 0, -0.12 * s);
        p[`codo${lado}`].rotation.set(-0.35, 0, 0);
      }
    }
    if (celebra) {
      // Panza arriba, y él rascándole la tripa
      const q = Math.min(1, gana * 2.5);
      suelta.mueve(t, 0, 0.35);
      suelta.g.scale.setScalar(0.95);
      suelta.g.position.set(-0.95, q * 1.36 + Math.abs(Math.sin(t * 9)) * 0.03, 0.55);
      suelta.g.rotation.set(0, Math.PI / 2 + 0.25, (Math.PI + 0.55) * q + Math.sin(t * 9) * 0.06);
      suelta.patas.forEach(({ g, codo }, i) => { g.rotation.x = i === 3 ? Math.sin(t * 26) * 0.55 : (i < 2 ? -0.5 : 0.5) + Math.sin(t * 5 + i) * 0.1; codo.rotation.x = i < 2 ? -1.3 : -0.9; });
      suelta.cabeza.lengua.scale.z = 1.35;
      p.torso.rotation.set(0.4, -0.5, 0.35 * q);
      p.cabeza.rotation.set(0.1, -0.4, 0.15);
      p.hombroI.rotation.set(-1.15, 0, -0.75 + Math.sin(t * 17) * 0.2);
      p.codoI.rotation.set(-0.35, 0, 0);
      p.hombroD.rotation.set(-1.15, 0, -0.85 - Math.sin(t * 17) * 0.2);
      p.codoD.rotation.set(-0.35, 0, 0);
      for (const n of ['piernaD', 'piernaI', 'rodillaD', 'rodillaI'] as const) p[n].rotation.set(0, 0, 0);
    }
  };
}

/** Caballero negro con corona de fuego; luego le salen alas, y luego otros dos brazos y un agujero en el pecho. */
function jefe({ a, p, raiz, pon }: Taller): Animar {
  const { claro, oscuro } = a.traje!;
  const [grieta, fuego, oro, hueso] = a.tinte!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 26).scale(1, 1, z);
  const grietas: THREE.Mesh[] = [];
  const raja = (padre: THREE.Object3D, ps: number[][], z: number) => ps.slice(1).forEach(([x, y], i) => {
    const [x0, y0] = ps[i];
    const m = brilla(padre, new THREE.BoxGeometry(0.02, Math.hypot(x - x0, y - y0) + 0.012, 0.012), grieta, (x + x0) / 2, (y + y0) / 2, z);
    m.rotation.z = -Math.atan2(x - x0, y - y0);
    grietas.push(m);
  });
  // Coraza ancha de hombros, faldón de placas y cinto
  pon(p.torso, torno([[0.001, -0.02], [0.17, 0], [0.18, 0.12], [0.27, 0.34], [0.27, 0.47], [0.14, 0.58], [0.001, 0.6]], 0.76), a.torso);
  pon(p.torso, new THREE.OctahedronGeometry(0.12).scale(1.5, 1.3, 0.5), claro, 0, 0.39, 0.19);
  raja(p.torso, [[-0.17, 0.46], [-0.1, 0.38], [-0.14, 0.3], [-0.05, 0.2], [-0.08, 0.1]], 0.2);
  raja(p.torso, [[0.16, 0.48], [0.13, 0.36], [0.17, 0.28], [0.1, 0.18]], 0.2);
  pon(p.cadera, aro(0.185, 0.035).rotateX(Math.PI / 2).scale(1, 1, 0.82), a.cinturon!, 0, 0.07);
  pon(p.cadera, bola(0.14, 1.2, 0.8, 0.9), a.pantalon);
  pon(p.cadera, bola(0.06, 1, 1, 0.6), hueso, 0, 0.07, 0.17);
  const placas = Array.from({ length: 7 }, (_, i) => { const an = -1.9 + i * 0.633; const g = grupo(p.cadera, Math.sin(an) * 0.17, 0.03, Math.cos(an) * 0.14); g.rotation.y = an; pon(g, new THREE.BoxGeometry(0.13, 0.27, 0.025), i % 2 ? claro : a.torso, 0, -0.14, 0.02); return g; });
  const garra = (padre: THREE.Object3D, e = 1) => {
    pon(padre, bola(0.105 * e), a.botas, 0, -0.3 * e);
    for (let i = 0; i < 3; i++) pon(padre, cono(0.026 * e, 0.1 * e, 8), claro, (i - 1) * 0.06 * e, -0.31 * e, 0.11 * e).rotation.x = 1.5;
  };
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.17, 1.05, 0.8, 1), claro, 0.03 * s, 0.04);
    pon(h, aro(0.15, 0.022).rotateX(Math.PI / 2), oro, 0.03 * s, -0.02);
    for (let i = 0; i < 3; i++) pon(h, cono(0.045, 0.22 - i * 0.04), hueso, (0.03 + i * 0.065) * s, 0.19 - i * 0.05, 0).rotation.z = -(0.15 + i * 0.4) * s;
    pon(h, capsula(0.078, 0.16), a.pantalon, 0, -0.15);
    pon(c, torno([[0.001, -0.27], [0.075, -0.26], [0.1, -0.06], [0.09, 0.02], [0.001, 0.03]]), a.torso);
    pon(c, cono(0.045, 0.2), claro, 0, -0.02, -0.1).rotation.x = -1.9;
    garra(c);
    raja(c, [[0, -0.05], [0.03, -0.12], [-0.02, -0.18], [0.015, -0.24]], 0.095);
    pon(m, capsula(0.1, 0.19), a.pantalon, 0, -0.17);
    pon(r, torno([[0.001, -0.33], [0.085, -0.33], [0.11, -0.12], [0.1, 0], [0.001, 0.02]]), a.botas);
    pon(r, cono(0.06, 0.17), claro, 0, 0.02, 0.1).rotation.x = 0.5;
    pon(r, bola(0.11, 0.9, 0.62, 1.55), a.botas, 0, -0.35, 0.05);
    raja(r, [[0, -0.06], [-0.03, -0.14], [0.02, -0.2], [-0.01, -0.28]], 0.105);
  }
  // Yelmo con cuernos, ojos encendidos y corona ardiendo
  const c = grupo(p.cabeza, 0, 0.23, 0);
  pon(p.cabeza, cil(0.09, 0.12, 0.1), oscuro, 0, 0.02);
  pon(c, bola(0.215, 0.95, 1.1, 1), a.torso);
  pon(c, new THREE.BoxGeometry(0.3, 0.075, 0.05), 0x14101c, 0, 0.035, 0.188);
  const ojos = [-1, 1].map((s) => { const m = brilla(c, bola(0.036, 1.5, 0.75, 0.6), a.ojos!, 0.075 * s, 0.035, 0.216); m.rotation.z = 0.35 * s; return m; });
  pon(c, new THREE.BoxGeometry(0.035, 0.3, 0.05), claro, 0, 0.02, 0.215);
  for (let i = 0; i < 6; i++) pon(c, cono(0.024, 0.1, 7), hueso, (i - 2.5) * 0.045, -0.115 + Math.abs(i - 2.5) * 0.008, 0.19).rotation.x = Math.PI + 0.1;
  for (const s of [-1, 1]) {
    const cu = new THREE.CatmullRomCurve3([[0.17, 0.03, 0], [0.33, 0.06, 0.02], [0.4, 0.22, 0.05], [0.36, 0.4, 0.08]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    for (let i = 0; i < 9; i++) { const q = cu.getPoint(i / 8); const m = pon(c, cil(0.052 - i * 0.0055, 0.06 - i * 0.0055, 0.075, 12), i % 2 ? hueso : claro, q.x, q.y, q.z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cu.getTangent(i / 8)); }
  }
  const rey = corona(c, oro, grieta, fuego, 0.185);
  rey.g.position.y = 0.23;
  // Capa rota: seis tiras con bisagras
  const capa = Array.from({ length: 6 }, (_, k) => {
    let g: THREE.Object3D = grupo(p.torso, (k - 2.5) * 0.085, 0.53, -0.16);
    const n = 4 + ((k * 5) % 3 ? 1 : 0);
    return Array.from({ length: n }, (_, i) => { const q = grupo(g, 0, i ? -0.21 : 0, 0); if (i < n - 1) pon(q, new THREE.BoxGeometry(0.105 + i * 0.012, 0.225, 0.02), a.cinturon!, 0, -0.105); else pon(q, cono(0.065, 0.24, 4).rotateX(Math.PI).scale(1, 1, 0.2), a.cinturon!, 0, -0.1); g = q; return q; });
  });
  // El espadón
  const mano = grupo(p.codoD, 0, -0.3, 0.02);
  const espada = espadon(mano, claro, oro, grieta);
  const filo = [0.4, 0.7, 1, 1.3, 1.58].map((y, i) => llama(espada, fuego, 0.27 - i * 0.025, 0, y - 0.1, 0));
  // Fase 2: alas de huesos y plumas negras
  const alas = [-1, 1].map((s) => {
    const g = grupo(p.torso, 0.12 * s, 0.42, -0.2);
    pon(g, capsula(0.035, 0.6), hueso, 0.27 * s, 0.17, 0).rotation.z = -1 * s;
    const punta = grupo(g, 0.56 * s, 0.35, 0);
    pon(punta, capsula(0.028, 0.55), hueso, 0.2 * s, 0.17, 0).rotation.z = -0.85 * s;
    pon(punta, cono(0.05, 0.22), hueso, 0.42 * s, 0.42, 0).rotation.z = -0.4 * s;
    for (let i = 0; i < 9; i++) {
      const lejos = i > 3;
      const k = lejos ? (i - 4) / 4 : i / 3;
      const largo = 0.62 + (lejos ? 0.32 : 0.12) * Math.sin((lejos ? k : 0.5) * Math.PI) + (lejos ? 0.1 : 0);
      const f = grupo(lejos ? punta : g, (lejos ? k * 0.4 : 0.1 + k * 0.42) * s, (lejos ? k * 0.34 : 0.04 + k * 0.28), -0.01 * i);
      f.rotation.z = (lejos ? 0.5 + k * 0.85 : 0.1 + k * 0.3) * s;
      pon(f, bola(0.5, 0.17, 1, 0.05).scale(1, largo, 1), i % 2 ? oscuro : a.pantalon, 0, -largo * 0.48);
      brilla(f, bola(0.5, 0.05, 0.7, 0.06).scale(1, largo, 1), grieta, 0, -largo * 0.55, 0.002);
    }
    return { g, punta, s };
  });
  // Fase 3: otros dos brazos y el agujero
  const otros = [-1, 1].map((s) => {
    const h = grupo(p.torso, 0.27 * s, 0.24, -0.03);
    pon(h, bola(0.12), claro);
    pon(h, capsula(0.075, 0.2), a.pantalon, 0, -0.16);
    const k = grupo(h, 0, -0.31, 0);
    pon(k, torno([[0.001, -0.27], [0.08, -0.26], [0.105, -0.06], [0.09, 0.02], [0.001, 0.03]]), a.torso);
    garra(k, 1.1);
    raja(k, [[0, -0.05], [0.03, -0.12], [-0.02, -0.2]], 0.1);
    return { h, k, s };
  });
  const hueco = agujero(p.torso, grieta, 0.34);
  hueco.position.set(0, 0.36, 0.36);
  let [vuela, sienta, gana] = [0, 0, 0];
  return (l, t, dt, celebra) => {
    const tr = l.truco as JefeFinal;
    gana = celebra ? gana + dt : 0;
    const enTrono = tr.castillo !== null && tr.castillo.t > 0.7;
    raiz.visible = raiz.visible && !(tr.humo && tr.humo.t > 0.08);
    const f = tr.fase;
    const ko = l.estado === 'ko';
    const v = Math.min(1, Math.abs(l.vx) / 6);
    vuela = suave(vuela, f >= 2 ? 1 : 0, dt, 6);
    alas.forEach(({ g, punta, s }) => {
      g.visible = vuela > 0.03;
      g.scale.setScalar(Math.max(0.01, vuela) * (f === 3 ? 0.8 : 1));
      const b = Math.sin(t * (l.enSuelo ? 2.4 : 11));
      g.rotation.set(0, (0.45 + b * (l.enSuelo ? 0.07 : 0.4) + v * 0.25) * s, b * 0.07 * s);
      punta.rotation.y = (0.2 + b * 0.12) * s;
    });
    otros.forEach(({ h }) => { h.visible = f === 3; });
    hueco.visible = f === 3 && !ko;
    hueco.scale.setScalar(0.5 + Math.sin(t * 4) * 0.025);
    espada.visible = f < 3 && !enTrono && !celebra;
    filo.forEach((g, i) => { g.visible = f === 2; arde(g, t + i, 1); });
    rey.fuegos.forEach((g) => arde(g, t, (ko ? 0.25 : 0.85 + f * 0.2)));
    const late = 0.55 + Math.sin(t * (2 + f * 2)) * 0.25 + f * 0.08;
    grietas.forEach((m) => { (m.material as THREE.MeshBasicMaterial).color.setHex(grieta).multiplyScalar(ko ? 0.3 : Math.min(1.1, late + 0.15)); m.scale.x = 0.7 + f * 0.35; });
    ojos.forEach((m) => { m.scale.y = l.estado === 'aturdido' ? 0.4 : 1; });
    capa.forEach((gs, k) => gs.forEach((g, i) => { g.rotation.x = (i ? 0.03 : 0.12 + v * 0.95) + Math.sin(t * 5 - i * 0.8 + k * 0.6) * (0.05 + v * 0.07); g.rotation.z = i ? 0 : (k - 2.5) * 0.06; }));
    placas.forEach((g, i) => { g.rotation.x = -0.18 - v * 0.25 * Math.abs(Math.sin(t * 12 + i)); });
    // Al hombro cuando anda; al pegar, de arriba abajo
    espada.rotation.set(1.25 + v * 0.35, 0, 0);
    const g = tr.tajo;
    if (l.estado === 'punetazo' && f < 3) {
      const k = Math.min(1, l.t / 0.09);
      const baja = g ? Math.min(1, g.t / 0.1) : 0;
      p.torso.rotation.y = -0.5 * k + 0.95 * baja;
      p.hombroD.rotation.set(-2.7 * k + 1.95 * baja, 0, 0.1);
      p.codoD.rotation.set(-0.35, 0, 0);
      p.hombroI.rotation.set(-1.1, 0, -0.5);
      espada.rotation.x = 1.9 + baja * 0.75;
    }
    otros.forEach(({ h, k, s }) => {
      h.rotation.set(-0.5 + Math.sin(t * 2 + s) * 0.08, 0, 0.55 * s);
      k.rotation.set(-1.15, 0, 0);
    });
    if (f === 3 && g) {
      const brazos = [p.hombroD, otros[1].h, p.hombroI, otros[0].h];
      const codos = [p.codoD, otros[1].k, p.codoI, otros[0].k];
      brazos.forEach((h, i) => {
        const k = Math.max(0, Math.sin(Math.min(1, Math.max(0, (g.t - i * 0.1 + 0.05) / 0.16)) * Math.PI));
        h.rotation.set(-0.5 - k * 1.1, 0, (i < 2 ? 1 : -1) * 0.3 * (1 - k));
        codos[i].rotation.set(-1.4 + k * 1.35, 0, 0);
      });
    }
    // Riéndose mientras cambia de fase
    if (tr.cambio) {
      const r = Math.sin(t * 28) * 0.07;
      p.torso.rotation.set(-0.3 + r, 0, 0);
      p.cabeza.rotation.set(-0.4 - r, 0, 0);
      for (const [lado, s] of LADOS) { p[`hombro${lado}`].rotation.set(-0.35, 0, 1.25 * s); p[`codo${lado}`].rotation.set(-0.7, 0, 0); }
      raiz.position.y += Math.sin(Math.min(1, tr.cambio.t / JefeFinal.CAMBIA) * Math.PI) * 0.75;
    }
    if (tr.rayo) { p.cabeza.rotation.x = 0.1; p.torso.rotation.x = tr.rayo.t < JefeFinal.MARCA ? -0.25 : 0.25; }
    // En el trono: mandando en la ulti, bostezando al ganar
    sienta = suave(sienta, enTrono || celebra ? 1 : 0, dt, 14);
    if (enTrono || celebra) {
      raiz.rotation.y = 0;
      raiz.position.z = enTrono ? -2.25 : -0.05;
      if (enTrono) raiz.position.y = 1.02;
      p.cadera.position.y = 0.82 - 0.12 * sienta / raiz.scale.y;
      for (const [lado, s] of LADOS) {
        p[`pierna${lado}`].rotation.set(-1.45 * sienta, 0, 0.16 * s);
        p[`rodilla${lado}`].rotation.set(1.45 * sienta, 0, 0);
        p[`hombro${lado}`].rotation.set(-0.55, 0, 0.4 * s);
        p[`codo${lado}`].rotation.set(-0.9, 0, 0);
      }
      if (enTrono) {
        const r = Math.sin(t * 24) * 0.05;
        p.torso.rotation.set(-0.08 + r, 0, 0);
        p.cabeza.rotation.set(-0.15 - r * 1.5, 0, 0);
        p.hombroD.rotation.set(-1.7 - Math.sin(t * 7.5) * 0.35, 0, 0.35);
        p.codoD.rotation.set(-0.2, 0, 0);
      } else {
        const b = Math.sin(Math.min(1, Math.max(0, gana - 0.6) / 1.4) * Math.PI);
        p.torso.rotation.set(-0.1 * b, 0, 0);
        p.cabeza.rotation.set(-0.45 * b, 0, 0.2 * (1 - b));
        p.hombroD.rotation.set(-0.55 - b * 1.2, 0, 0.4 - b * 0.55);
        p.codoD.rotation.set(-0.9 - b * 1.2, 0, 0);
        p.hombroI.rotation.set(-0.55 - b * 0.4, 0, -0.4 - b * 1.6);
      }
    }
  };
}

/** De huevo a dragón enorme: cuatro cuerpos, y se ve el que toca. */
function dragon({ a, p, raiz }: Taller): Animar {
  const [oro, fuego, ala, vientre] = a.tinte!;
  const e = { piel: a.piel, oro, fuego, ala, vientre, ojos: a.ojos!, hueso: a.traje!.claro };
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const todo = new THREE.Group();
  raiz.add(todo);
  const h = huevo(todo, e);
  const cria = crearDragon(todo, e, 'cria');
  const gorro = cascara(cria.testa.g, e, true);
  gorro.scale.setScalar(0.72);
  gorro.position.set(0, 0.15, -0.03);
  gorro.rotation.x = -0.18;
  const joven = crearDragon(todo, e, 'joven');
  const enorme = crearDragon(todo, e, 'enorme');
  const cuerpos = [cria, joven, enorme];
  let [tumba, aire, duerme, vueltas, visto, nace] = [0, 0, 0, 0, 1, 1];
  return (l, t, dt, celebra) => {
    const tr = l.truco as Dragonazo;
    const ko = l.estado === 'ko';
    if (visto !== tr.talla) { visto = tr.talla; nace = 0; }
    nace = Math.min(1, nace + dt / 0.55);
    raiz.visible = raiz.visible && !(tr.noche && tr.noche.t > 0.6);
    // La caída normal lo pondría mirando al cielo: aquí cae de lado
    tumba = suave(tumba, ko ? 1 : 0, dt, 7);
    duerme = suave(duerme, celebra ? 1 : 0, dt, 5);
    todo.rotation.set(tumba * Math.PI * 0.48, 0, 0);
    todo.position.y = -tumba * 0.2;
    // Crece de golpe y pasándose un poco
    const k = nace - 1;
    todo.scale.setScalar(Math.max(0.05, 1 + 2.7 * k ** 3 + 1.7 * k ** 2));
    const v = Math.min(1, Math.abs(l.vx) / 6);
    h.g.visible = tr.talla === 1;
    cuerpos.forEach((c, i) => { c.g.visible = tr.talla === i + 2; });
    todo.position.y += duerme * 0.42;
    if (tr.talla === 1) {
      vueltas = tr.rueda || tr.vuelo ? vueltas + dt * 19 : 0;
      const g = tr.boca ? Math.sin(Math.min(1, tr.boca.t / 0.25) * Math.PI) : tr.aliento ? -0.3 + Math.sin(tr.aliento.t * 40) * 0.1 : 0;
      h.mueve(t, celebra ? 0 : v, vueltas, g);
      h.g.position.z = tr.boca ? Math.sin(Math.min(1, tr.boca.t / 0.25) * Math.PI) * 0.75 : 0;
      h.g.rotation.z = tumba * 1.45;
      h.ojos.forEach((o) => { if (ko || celebra) o.scale.y = 0.1; });
      return;
    }
    const c = cuerpos[tr.talla - 2];
    aire = suave(aire, tr.vuelo || (tr.noche && tr.noche.t > 0) || (!l.enSuelo && !ko) ? 1 : tr.talla === 3 && v > 0.5 ? 0.55 : 0, dt, 10);
    const b = tr.boca ? Math.sin(Math.min(1, tr.boca.t / 0.32) * Math.PI) : 0;
    const sopla = tr.aliento ? Math.min(1, tr.aliento.t / 0.12) * Math.min(1, (Dragonazo.SOPLA - tr.aliento.t) / 0.1) : 0;
    const ruge = tr.cambio && tr.cambio.t > 0.45 ? 1 : 0;
    c.mueve(t, {
      v: celebra ? 0 : v, aire, dormido: ko ? 0.6 : duerme,
      abre: Math.max(tr.talla === 3 ? 0 : tr.boca ? Math.sin(Math.min(1, tr.boca.t / 0.16) * Math.PI) : 0, sopla, ruge),
      muerde: tr.talla === 3 ? 0 : Math.max(b, sopla * 0.6), zarpa: tr.talla === 3 ? b : 0, azota: tr.cola ? Math.sin(Math.min(1, tr.cola.t / 0.38) * Math.PI) : 0,
    });
    // Coletazo: gira entero para barrer con la cola
    c.g.rotation.set(0, tr.cola ? Math.min(1, tr.cola.t / 0.38) * Math.PI * 2 : 0, tumba * 1.4);
    c.g.position.set(0, 0, (tr.talla === 4 ? -0.35 : 0) + b * (tr.talla === 4 ? 0.7 : 0.45));
    if (tr.vuelo && !tr.vuelo.garra) c.g.rotation.x = -0.5 + Math.min(1, tr.vuelo.t / 0.56) * 1.4;
    else if (tr.noche) c.g.rotation.x = -0.8;
    gorro.rotation.z = Math.sin(t * 5) * 0.05;
  };
}

/** Piedras con un corazón de cristal, y encima los trastos que va arrancando del campo. */
function golem({ a, p, raiz, pon }: Taller): Animar {
  const [cristal, musgo, oro, madera] = a.tinte!;
  const roca = { piedra: a.torso, oscura: a.pantalon, musgo, cristal, oro, madera, hierro: a.traje!.oscuro };
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  // Cuerpo de pedruscos
  piedra(p.torso, roca, 0.33, 0.3, 0.25, 0, 0.33, 0, 2, false);
  piedra(p.torso, roca, 0.2, 0.15, 0.17, 0, 0.05, 0, 3);
  for (const [x, y, n] of [[-0.2, 0.5, 1], [0.19, 0.52, 5]]) piedra(p.torso, roca, 0.13, 0.1, 0.13, x, y, -0.05, n, true);
  const pecho = grupo(p.torso, 0.03, 0.34, 0.24);
  pon(pecho, new THREE.TorusGeometry(0.115, 0.035, 6, 7), a.traje!.claro, 0, 0, -0.01);
  const corazon = brilla(pecho, new THREE.OctahedronGeometry(0.1).scale(0.85, 1.2, 0.7), cristal, 0, 0, 0.02);
  const halo = brilla(pecho, bola(0.17, 1, 1, 0.5), cristal, 0, 0, 0.02, 0.3);
  piedra(p.cadera, roca, 0.21, 0.13, 0.17, 0, -0.01, 0, 4);
  for (const [lado, s] of LADOS) {
    piedra(p[`hombro${lado}`], roca, 0.15, 0.14, 0.15, 0.03 * s, 0, 0, s > 0 ? 6 : 2, true);
    piedra(p[`hombro${lado}`], roca, 0.085, 0.12, 0.085, 0, -0.17, 0, 3);
    piedra(p[`codo${lado}`], roca, 0.12, 0.17, 0.12, 0, -0.13, 0, s > 0 ? 4 : 8);
    piedra(p[`codo${lado}`], roca, 0.15, 0.13, 0.14, 0, -0.31, 0, s > 0 ? 1 : 5);
    piedra(p[`pierna${lado}`], roca, 0.12, 0.17, 0.12, 0, -0.17, 0, s > 0 ? 3 : 7);
    piedra(p[`rodilla${lado}`], roca, 0.13, 0.17, 0.13, 0, -0.15, 0, s > 0 ? 2 : 6);
    piedra(p[`rodilla${lado}`], roca, 0.15, 0.08, 0.2, 0, -0.34, 0.05, 5);
  }
  const testa = grupo(p.cabeza, 0, 0.2, 0);
  piedra(testa, roca, 0.24, 0.21, 0.22, 0, 0, 0, 8);
  const mata = grupo(testa, 0, 0.17, 0);
  for (let i = 0; i < 6; i++) pon(mata, bola(0.075, 1, 0.55, 1), musgo, Math.sin(i * 2.4) * 0.1, 0.02 - (i % 2) * 0.02, Math.cos(i * 2.4) * 0.1);
  piedra(testa, roca, 0.21, 0.05, 0.1, 0, 0.085, 0.165, 3);
  pon(testa, new THREE.BoxGeometry(0.33, 0.1, 0.05), 0x1a1722, 0, 0.005, 0.19);
  const ojos = [-1, 1].map((s) => brilla(testa, bola(0.042, 1.1, 1, 0.5), a.ojos!, 0.085 * s, 0.005, 0.222));
  piedra(testa, roca, 0.16, 0.065, 0.1, 0, -0.13, 0.14, 1);
  // La flor de cuando gana
  const flor = grupo(testa, 0.03, 0.19, 0);
  pon(flor, cil(0.012, 0.015, 0.26, 8), 0x4f9a3a, 0, 0.13);
  for (let i = 0; i < 6; i++) { const an = i * 1.047; pon(flor, bola(0.055, 1, 1, 0.4), 0xff8fc0, Math.cos(an) * 0.072, 0.29 + Math.sin(an) * 0.072, 0.02); }
  pon(flor, bola(0.042), 0xffd23f, 0, 0.29, 0.04);
  for (const s of [-1, 1]) pon(flor, bola(0.05, 1.3, 0.35, 0.7), 0x5fae45, 0.05 * s, 0.1).rotation.z = 0.5 * s;
  // Los cinco trozos, cada uno en su sitio
  const sitio = (padre: THREE.Object3D, tipo: number, e: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const g = grupo(padre, x, y, z);
    g.rotation.set(rx, ry, rz);
    const t = trasto(g, tipo, roca);
    t.g.scale.setScalar(e);
    return { g, fuegos: t.fuegos };
  };
  const puestos = [
    sitio(p.codoD, 0, 0.95, 0, -0.32, 0),
    sitio(p.torso, 1, 0.78, 0.16, 0.6, -0.33, -0.12, 0, -0.42),
    sitio(p.codoI, 2, 0.85, 0.02, -0.22, 0.16, -0.25, 0.15),
    sitio(testa, 3, 0.9, 0, 0.32, -0.04, -0.12, 0, 0.12),
    sitio(p.torso, 4, 0.9, 0, 0.28, -0.38),
  ];
  // Cascotes que tapan los huecos cuando ya va muy cargado
  const extra = [piedra(p.torso, roca, 0.2, 0.17, 0.17, -0.3, 0.38, 0.03, 6), piedra(p.torso, roca, 0.17, 0.15, 0.17, 0.31, 0.32, 0.04, 9), piedra(p.cadera, roca, 0.27, 0.14, 0.22, 0, 0.03, 0, 7)];
  let [tam, gana] = [0.8, 0];
  const rojo = new THREE.Color(0xff3a5e);
  const azul = new THREE.Color(cristal);
  return (l, t, dt, celebra) => {
    const tr = l.truco as Golem;
    gana = celebra ? gana + dt : 0;
    raiz.visible = raiz.visible && !tr.rodando && !(tr.todo && tr.todo.t > 0.5);
    const ko = l.estado === 'ko';
    const n = celebra ? 0 : tr.trozos;
    tam = suave(tam, 0.82 + tr.trozos * 0.085, dt, 8);
    raiz.scale.multiplyScalar(tam);
    const g = tr.golpe;
    puestos.forEach(({ g: x, fuegos }, i) => {
      x.visible = i < n && !(i === 1 && g?.tipo === 2);
      const k = i === tr.trozos - 1 ? Math.min(1, tr.nuevo / 0.3) - 1 : 0;
      x.scale.setScalar(Math.max(0.01, 1 + 2.7 * k ** 3 + 1.7 * k ** 2));
      fuegos.forEach((f, j) => { arde(f, t + j, g?.tipo === 5 ? 2.6 : 0.7 + Math.abs(l.vx) * 0.08); f.rotation.x = -0.9; });
    });
    extra.forEach((x, i) => { x.visible = n > i + 1; });
    mata.visible = n < 4;
    // La puerta tiembla al parar; la campana, al sonar
    puestos[2].g.position.z = 0.16 + (tr.puerta > 4.2 ? Math.sin(t * 70) * 0.05 : 0);
    puestos[3].g.rotation.z = 0.12 + (tr.campana < 0.8 ? Math.sin(tr.campana * 45) * 0.35 * (0.8 - tr.campana) : 0);
    testa.visible = !(tr.lanzado && tr.lanzado.tipo < 0);
    const late = 1 + Math.max(0, Math.sin(t * (3 + n * 0.8))) ** 6 * 0.35;
    const c = (corazon.material as THREE.MeshBasicMaterial).color.copy(azul).lerp(rojo, Math.min(1, Math.max(0, gana - 1) * 2));
    if (ko) c.multiplyScalar(0.35);
    (halo.material as THREE.MeshBasicMaterial).color.copy(c);
    corazon.scale.setScalar(late);
    halo.scale.setScalar(late * (ko ? 0.01 : 1.1));
    ojos.forEach((o) => { o.scale.y = ko || l.estado === 'aturdido' ? 0.25 : Math.sin(t * 1.6) > 0.98 ? 0.1 : 1; });
    if (g) {
      const k = Math.sin(Math.min(1, g.t / 0.3) * Math.PI);
      if (g.tipo === 3) { p.hombroI.rotation.set(-1.5 * k, 0, -0.2); p.codoI.rotation.set(-0.2, 0, 0); p.torso.rotation.y = -0.4 * k; }
      if (g.tipo === 4) { p.torso.rotation.x = 0.75 * k; p.cabeza.rotation.x = 0.35 * k; }
      if (g.tipo === 5) { p.torso.rotation.x = 0.65; raiz.position.y += 0.12; }
    }
    if (l.estado === 'patada') { p.piernaD.rotation.x = l.t < 0.13 ? -1.5 : 0; p.rodillaD.rotation.x = l.t < 0.13 ? 1.3 : 0; }
    flor.visible = gana > 0.75;
    if (celebra) {
      // Se sienta a mirar la flor
      const q = Math.min(1, gana * 3);
      p.cadera.position.y = 0.82 - 0.58 * q;
      for (const [lado, s] of LADOS) {
        p[`pierna${lado}`].rotation.set(-1.45 * q, 0, 0.3 * s * q);
        p[`rodilla${lado}`].rotation.set(0.15, 0, 0);
        p[`hombro${lado}`].rotation.set(-0.35, 0, 0.35 * s);
        p[`codo${lado}`].rotation.set(-0.5, 0, 0);
      }
      const f = Math.min(1, Math.max(0, gana - 0.75) / 0.45) - 1;
      flor.scale.setScalar(Math.max(0.01, 1.5 * (1 + 2.7 * f ** 3 + 1.7 * f ** 2)));
      flor.rotation.z = Math.sin(t * 3) * 0.12;
      p.torso.rotation.set(-0.05, 0, 0);
      p.cabeza.rotation.set(gana > 1 ? -0.3 : 0.15, 0, Math.sin(t * 2.2) * 0.12);
    }
  };
}

/** Señora de negro con vestido hasta el suelo. Las patas van debajo, y solo salen cuando hacen falta. */
function arana({ a, p, raiz, pon }: Taller): Animar {
  const [rojo, seda, oro, malva] = a.tinte!;
  const { claro: morado, oscuro: negro } = a.traje!;
  const s: Seda = { negro: a.torso, morado, piel: a.piel, ojos: rojo, seda, oro };
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  // Vestido: corpiño, falda de campana con tres volantes y encaje abajo
  const torno = (ps: number[][]) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 30);
  pon(p.torso, torno([[0.13, -0.02], [0.125, 0.1], [0.17, 0.28], [0.21, 0.42], [0.2, 0.52], [0.09, 0.6]]).scale(1, 1, 0.85), negro);
  for (let i = 0; i < 4; i++) pon(p.torso, bola(0.018), oro, 0, 0.12 + i * 0.08, 0.125 + i * 0.018, false);
  pon(p.torso, aro(0.135, 0.028).rotateX(Math.PI / 2).scale(1, 1, 0.88), morado, 0, 0.03);
  const falda = grupo(p.cadera, 0, 0.04, 0);
  pon(falda, torno([[0.44, -0.84], [0.4, -0.7], [0.3, -0.42], [0.21, -0.15], [0.14, 0.02]]), negro);
  for (const [r, y, c] of [[0.33, -0.44, morado], [0.4, -0.64, malva], [0.45, -0.82, morado]]) {
    pon(falda, torno([[r + 0.03, y - 0.07], [r + 0.01, y], [r - 0.06, y + 0.09]]), c);
    const n = Math.round(r * 44);
    for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2; pon(falda, bola(0.032, 1, 0.8, 1), seda, Math.cos(an) * (r + 0.025), y - 0.075, Math.sin(an) * (r + 0.025), false); }
  }
  // Mangas de farol y guantes largos
  for (const [lado] of LADOS) {
    pon(p[`hombro${lado}`], bola(0.12, 1, 0.95, 1), morado, 0, -0.02);
    pon(p[`hombro${lado}`], capsula(0.055, 0.17), a.piel, 0, -0.17);
    pon(p[`codo${lado}`], aro(0.066, 0.02).rotateX(Math.PI / 2), seda, 0, 0.0);
    pon(p[`codo${lado}`], cil(0.064, 0.05, 0.27, 14), negro, 0, -0.13);
    pon(p[`codo${lado}`], bola(0.065, 0.9, 1.1, 0.8), negro, 0, -0.29);
  }
  // Cuello alto, perlas y broche
  pon(p.torso, cil(0.075, 0.09, 0.14, 18), negro, 0, 0.62);
  for (let i = 0; i < 13; i++) { const an = (i / 13) * Math.PI * 2; pon(p.torso, bola(0.026), seda, Math.cos(an) * 0.13, 0.55 + Math.sin(an) * -0.035, Math.sin(an) * 0.13, false); }
  for (const k of [-1, 1]) brilla(p.torso, new THREE.ConeGeometry(0.04, 0.06, 4), rojo, 0, 0.47 + 0.028 * k, 0.185).rotation.x = k > 0 ? Math.PI : 0;
  // Cara fina, siempre sonriendo
  const c = grupo(p.cabeza, 0, 0.24, 0);
  pon(c, bola(0.215, 0.95, 1.1, 0.95), a.piel);
  pon(c, new THREE.SphereGeometry(0.235, 28, 16, 0, Math.PI * 2, 0, 1.6).scale(1, 1.08, 1), a.pelo, 0, 0.02, -0.045).rotation.x = -0.72;
  for (const [, k] of LADOS) {
    pon(c, bola(0.07, 0.6, 1.5, 0.9), a.pelo, 0.19 * k, 0.02, 0.01);
    pon(c, bola(0.024), oro, 0.205 * k, -0.11, 0.03, false);
    pon(c, bola(0.03, 0.8, 1.5, 0.8), seda, 0.205 * k, -0.15, 0.03, false);
  }
  const mono = grupo(c, 0, 0.29, -0.09);
  pon(mono, bola(0.13, 1, 0.92, 1), a.pelo);
  pon(mono, aro(0.085, 0.024).rotateX(Math.PI / 2), morado, 0, -0.085);
  for (const [, k] of LADOS) { const x = grupo(mono); x.rotation.z = 0.8 * k; pon(x, cil(0.009, 0.009, 0.44, 8), oro); pon(x, bola(0.028), oro, 0, 0.22); }
  const cara = LADOS.map(([, k]) => {
    const g = grupo(c, 0.078 * k, -0.005, 0.186);
    pon(g, bola(0.05, 1.05, 0.85, 0.5), 0xffffff, 0, 0, 0, false);
    pon(g, bola(0.026, 1, 1.2, 0.5), 0x14101c, 0, 0, 0.018, false);
    brilla(g, bola(0.009), 0xffffff, 0.01, 0.012, 0.032);
    pon(g, new THREE.SphereGeometry(0.056, 16, 8, 0, Math.PI * 2, 0, 1.25).scale(1.05, 0.9, 0.6), malva, 0, 0.002, 0.002, false);
    for (let i = 0; i < 2; i++) pon(g, cono(0.009, 0.05, 6), 0x14101c, (0.05 + i * 0.008) * k, 0.03 - i * 0.018, 0.012, false).rotation.z = -(0.9 + i * 0.35) * k;
    return g;
  });
  pon(c, aro(0.065, 0.012, Math.PI).rotateZ(Math.PI).scale(1, 0.55, 1), rojo, 0, -0.09, 0.197, false);
  // Los otros seis: cerrados son una rayita; abiertos, brillan
  const otros = [[0.045, 0.085], [0.108, 0.07], [0.15, 0.03]].flatMap(([x, y], i) => LADOS.map(([, k]) => {
    const g = grupo(c, x * k, y + 0.012, 0.207 * Math.sqrt(1 - (x / 0.215) ** 2 - (y / 0.25) ** 2) + 0.004);
    g.rotation.y = x * k * 4;
    const raya = pon(g, aro(0.022, 0.006, Math.PI).rotateZ(Math.PI).scale(1, 0.5, 1), 0x4a2a5a, 0, 0, 0, false);
    const bola_ = grupo(g);
    brilla(bola_, bola(0.03 - i * 0.003, 1, 1, 0.55), rojo);
    brilla(bola_, bola(0.011, 0.6, 1.5, 0.5), 0x1a0410, 0, 0, 0.014);
    brilla(bola_, bola(0.046, 1, 1, 0.4), rojo, 0, 0, -0.006, 0.3);
    return { raya, bola_, k: 0 };
  }));
  const mano = grupo(p.codoD, 0, -0.31, 0);
  const sombrilla = paraguas(mano, s);
  sombrilla.g.rotation.x = Math.PI;
  let abre = 0;
  // Merienda de cuando gana
  const taza = grupo(p.codoD, 0, -0.34, 0.04);
  pon(taza, torno([[0.04, 0], [0.075, 0.03], [0.09, 0.11]]), seda);
  pon(taza, aro(0.035, 0.012), morado, 0.105, 0.06);
  pon(taza, disco(0.082, 0.01).rotateX(Math.PI / 2), 0xb5713a, 0, 0.095, 0, false);
  const pasta = grupo(p.codoI, 0, -0.38, 0.02);
  pon(pasta, cil(0.085, 0.085, 0.03, 18), 0xd9a066);
  for (let i = 0; i < 4; i++) pon(pasta, bola(0.016), 0x5a3420, Math.cos(i * 1.6) * 0.045, -0.018, Math.sin(i * 1.6) * 0.045, false);
  // Las ocho patas, bajo la falda
  const patas = Array.from({ length: 8 }, (_, i) => ({ ...pata(raiz, s, 0.05), i, z: Math.floor(i / 2) - 1.5, x: i % 2 ? 1 : -1 }));
  let fuera = 0;
  let grande: ReturnType<typeof aranaza> | null = null;
  // Su sombra no es la suya: la pinta el efecto
  let sinSombra = false;
  return (l, t, dt, celebra) => {
    if (!sinSombra) { sinSombra = true; raiz.traverse((x) => { x.castShadow = false; }); }
    const tr = l.truco as DonaArana;
    const { cena, techo, golpe: g } = tr;
    const ko = l.estado === 'ko';
    p.cadera.visible = !tr.forma;
    if (tr.forma && !grande) { grande = aranaza(raiz, s); grande.g.scale.setScalar(0.5); }
    if (grande) { grande.g.visible = tr.forma; grande.mueve(t, { anda: Math.min(1, Math.abs(l.vx) / 3), alza: l.estado === 'punetazo' ? 0.8 : 0 }); }
    if (cena) {
      raiz.visible = raiz.visible && cena.fase === 'luces';
      // Sube despacio por su hilo antes de cambiar
      raiz.position.y += Math.max(0, cena.f - 0.75) ** 2 * 14;
    }
    if (techo) {
      const k = Math.max(0, techo.t - DonaArana.ACECHA);
      raiz.visible = raiz.visible && (techo.t < DonaArana.SUBE || k > 0);
      raiz.position.y += techo.t < DonaArana.SUBE ? (techo.t / DonaArana.SUBE) ** 2 * 9 : Math.max(0, 0.25 - k) * 34;
    }
    // Ojos de la frente
    const n = ko ? 0 : tr.abiertos;
    otros.forEach((o, i) => { o.k = suave(o.k, i < n ? 1 : 0, dt, 12); o.bola_.scale.set(1, Math.max(0.01, o.k * (Math.sin(t * 2 + i) > 0.97 ? 0.1 : 1)), 1); o.bola_.visible = o.k > 0.05; o.raya.visible = o.k < 0.4; });
    cara.forEach((o) => { o.scale.y = ko || Math.sin(t * 1.4) > 0.985 ? 0.12 : 1; });
    // Porte de señora
    const quieta = l.estado === 'libre' && !celebra && !tr.gesto;
    if (quieta || g) {
      p.torso.rotation.x = 0;
      p.hombroD.rotation.set(-0.45, 0, -0.18);
      p.codoD.rotation.set(-0.2, 0, 0);
      p.hombroI.rotation.set(-0.35, 0, 0.2);
      p.codoI.rotation.set(-1.75, 0, -0.35);
    }
    falda.rotation.x = Math.max(-0.25, Math.min(0.25, -Math.abs(l.vx) * 0.02));
    falda.rotation.z = Math.sin(t * 7) * Math.min(0.07, Math.abs(l.vx) * 0.012);
    let quiere = 0;
    if (g?.tipo === 'paraguas') {
      const k = Math.sin(Math.min(1, g.t / 0.26) * Math.PI);
      p.hombroD.rotation.set(-0.5 - 1.05 * k, 0, 0);
      p.codoD.rotation.set(-0.9 + 0.88 * k, 0, 0);
      p.torso.rotation.set(0.25 * k, 0.45 * k, 0);
    }
    if (l.bloqueando) { p.hombroD.rotation.set(-1.45, 0, 0.2); p.codoD.rotation.set(0, 0, 0); quiere = 1; }
    if (techo) { p.hombroD.rotation.set(-3.05, 0, 0); p.codoD.rotation.set(0, 0, 0); quiere = techo.t > DonaArana.ACECHA ? 1 : 0; }
    abre = suave(abre, quiere, dt, 22);
    sombrilla.abre(abre);
    sombrilla.g.visible = !celebra;
    // Patas: corriendo por un hilo, barriendo o a punto de cambiar
    const barre = g?.tipo === 'barrido' ? Math.sin(Math.min(1, g.t / 0.36) * Math.PI) : 0;
    const corre = tr.sobre !== null && !ko;
    fuera = suave(fuera, corre || (cena && cena.f > 0.7) ? 1 : 0, dt, 14);
    const sale = Math.max(fuera, barre);
    patas.forEach(({ g: x, pisa, i, z, x: k }) => {
      x.visible = sale > 0.06 && !tr.forma && !celebra;
      if (!x.visible) return;
      const f = t * 20 + i * 1.9;
      const anda = corre ? Math.min(1, Math.abs(l.vx) / 4) : 0;
      const zz = barre > 0.05 ? Math.sign(z) * (1.3 + Math.abs(z) * 0.75) * barre : (z * 0.62 + Math.cos(f) * 0.16 * anda) * fuera;
      pisa([0.1 * k, 0.72, z * 0.08], [0.24 * k, barre > 0.05 ? 0.15 + Math.abs(z) * 0.12 : Math.max(0, Math.sin(f)) * 0.2 * anda + (cena ? 0.3 : 0), zz], 0.35 * sale);
    });
    falda.scale.set(1 + sale * 0.12, 1 - sale * 0.4, 1 + sale * 0.12);
    if (celebra) {
      // Sentada muy recta, con la taza en una mano y la pasta en la otra
      p.cadera.position.y = 0.66;
      falda.scale.set(1.05, 0.76, 1.15);
      p.torso.rotation.set(0, 0, 0);
      p.cabeza.rotation.set(0.05, 0.35 + Math.sin(t * 1.5) * 0.1, Math.sin(t * 2) * 0.06);
      const sorbo = Math.max(0, Math.sin(t * 2.2));
      p.hombroD.rotation.set(-0.75 - sorbo * 0.25, 0, 0.1);
      p.codoD.rotation.set(-1.35 - sorbo * 0.45, 0, 0);
      p.hombroI.rotation.set(-0.95, 0, 0.75);
      p.codoI.rotation.set(-0.35, 0, 0);
    }
    taza.visible = pasta.visible = celebra;
    if (celebra) taza.rotation.x = -(p.hombroD.rotation.x + p.codoD.rotation.x);
  };
}

export const arca = (a: Personaje['aspecto']): Arca => ({ madera: a.torso, oscura: a.pantalon, pata: a.piel, ojo: a.tinte![0], lengua: a.tinte![1], oro: a.tinte![2], encia: a.tinte![3], diente: a.traje!.claro, hierro: a.traje!.oscuro });
/** Un cofre que anda. Quieto, es una caja, un barril, un cubo… */
function mimico({ a, p, raiz }: Taller): Animar {
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const todo = grupo(raiz);
  const yo = cofre(todo, arca(a));
  const copias = [0, 1, 2].map((i) => imitacion(raiz, i));
  let [abre, mete, gana] = [0.4, 0, 0];
  return (l, t, dt, celebra) => {
    const tr = l.truco as Mimico;
    const { golpe: g, trago: b, cambio: c, campo: z } = tr;
    const d = celebra ? null : tr.disfraz;
    const ko = l.estado === 'ko';
    gana = celebra ? gana + dt : 0;
    copias.forEach(({ g: x, ojos }, i) => {
      x.visible = d?.que === i;
      // A su tamaño de verdad, que si no se nota
      x.scale.setScalar(1 / (raiz.scale.x || 1));
      x.rotation.y = -raiz.rotation.y + 0.12;
      ojos.visible = x.visible && d!.t % 2.6 > 2.25;
    });
    todo.visible = !d || d.que === 3;
    if (z) raiz.visible = raiz.visible && z.t < 1.3;
    if (b?.dentro && l.enemigos.length === 1) raiz.visible = false;
    if (c && c.t < Mimico.CAMBIA) todo.scale.setScalar(Math.max(0.05, 1 - c.t / Mimico.CAMBIA));
    else todo.scale.setScalar(1);
    let [quiere, dentro, saca] = [0.42 + Math.sin(t * 2.3) * 0.1, 0, 0.7];
    if (Math.abs(l.vx) > 1) quiere = 0.35 + Math.abs(Math.sin(t * 11)) * 0.3;
    if (l.bloqueando || c || d) [quiere, dentro, saca] = [0, 1, 0];
    if (g?.tipo === 'lengua') [quiere, saca] = [1, 0];
    if (g?.tipo === 'clac') [quiere, saca] = [g.t < 0.24 ? 1.7 : 0, 0];
    if (tr.bocado < 0.5) [quiere, saca] = [tr.bocado < 0.14 ? 1.9 : tr.bocado < 0.3 ? 0 : 0.8, 0];
    if (b) [quiere, saca] = [b.dentro ? 0.12 + Math.abs(Math.sin(b.t * 7)) * 0.3 : 1.8, 0];
    if (l.estado === 'aturdido') quiere = 0.9;
    if (ko) [quiere, saca] = [1.6, 1];
    if (tr.enorme) quiere = 0.5 + Math.abs(Math.sin(t * 9)) * 1.1;
    if (z) [quiere, dentro, saca] = z.t < 0.5 ? [0, 1, 0] : [Math.min(1.5, (z.t - 0.5) * 2), 1, 0];
    if (celebra) {
      // Eructa, se cierra como si nada… y guiña
      if (gana < 0.65) [quiere, saca] = [1.5, 0.3];
      else if (gana < 1.45) [quiere, dentro, saca] = [0, 1, 0];
      else [quiere, dentro, saca] = [0.42, 1, 0];
    }
    abre = suave(abre, quiere, dt, g || tr.bocado < 0.5 || c ? 40 : 14);
    mete = suave(mete, dentro, dt, 18);
    if (d) mete = 1;
    yo.mueve(t, { abre, saca, mete, anda: l.enSuelo ? Math.min(1, Math.abs(l.vx) / 4) : 0, guino: celebra && gana > 1.65 && gana < 2 });
    // La mordida echa el cuerpo encima
    const ataca = g?.tipo === 'clac' ? Math.sin(Math.min(1, g.t / 0.4) * Math.PI) : tr.bocado < 0.3 ? 1 : 0;
    todo.position.z = ataca * 0.35;
    todo.rotation.x = ko ? 0.35 : b && !b.dentro ? -0.15 : ataca * 0.35;
    if (z) todo.scale.set(1 + Math.max(0, z.t - 0.8) * 1.6, Math.max(0.03, 1 - Math.max(0, z.t - 0.8) * 2), 1 + Math.max(0, z.t - 0.8) * 1.6);
    if (b?.dentro) todo.scale.set(1 + Math.sin(b.t * 14) * 0.12, 1 - Math.sin(b.t * 14) * 0.12, 1);
    yo.brazos.forEach(({ a: x, codo, s }) => {
      const alza = g?.tipo === 'clac' || tr.bocado < 0.4 || (b && !b.dentro) || (celebra && gana < 0.65) || tr.enorme;
      x.rotation.set(alza ? -2.5 : -0.55 + Math.sin(t * 2.3 + s) * 0.15, 0, (alza ? 0.5 : 0.35) * s);
      codo.rotation.set(alza ? -0.4 : -1.25, 0, 0);
    });
  };
}

export const metalDe = (a: Personaje['aspecto']): Metal => ({ hierro: a.torso, claro: a.traje!.claro, oscuro: a.traje!.oscuro, luz: a.tinte![0], oro: a.tinte![1], borde: a.tinte![2], cielo: a.tinte![3] });
/** Caballero sin cabeza: una cerradura encendida, capa de cielo y una llave que arrastra. */
function enterrador({ a, p, raiz, pon }: Taller): Animar {
  const m = metalDe(a);
  const { claro, oscuro, oro, luz: brilloLuz } = m;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  const cielo = estrellas(m.cielo, m.borde);
  // Coraza estrecha con una cerradura grabada y cuello alto vacío
  pon(p.torso, torno([[0.13, -0.02], [0.135, 0.1], [0.21, 0.3], [0.23, 0.44], [0.17, 0.54], [0.1, 0.58]], 0.78), a.torso);
  pon(p.torso, new THREE.ConeGeometry(0.12, 0.42, 4).rotateX(Math.PI).scale(1, 1, 0.4), claro, 0, 0.3, 0.155);
  brilla(p.torso, bola(0.028), brilloLuz, 0, 0.4, 0.205);
  brilla(p.torso, new THREE.ConeGeometry(0.022, 0.075, 4), brilloLuz, 0, 0.355, 0.2);
  const gola = pon(p.torso, torno([[0.1, 0.56], [0.13, 0.62], [0.19, 0.74]], 0.95), claro);
  gola.material = (gola.material as THREE.Material).clone();
  (gola.material as THREE.Material).side = THREE.DoubleSide;
  const vacio = new THREE.Mesh(new THREE.CircleGeometry(0.15, 26).rotateX(-Math.PI / 2), cielo);
  vacio.position.y = 0.68;
  p.torso.add(vacio);
  // Cinturón con las llaves y puertecitas de otros mundos
  pon(p.cadera, aro(0.165, 0.035).rotateX(Math.PI / 2).scale(1, 1, 0.82), oro, 0, 0.06);
  pon(p.cadera, bola(0.145, 1.1, 0.85, 0.9), a.pantalon);
  const colgantes = Array.from({ length: 6 }, (_, i) => {
    const an = -1.5 + i * 0.6;
    const g = grupo(p.cadera, Math.sin(an) * 0.19, 0.03, Math.cos(an) * 0.16);
    if (i % 2) { pon(g, new THREE.BoxGeometry(0.085, 0.14, 0.025), [0x8a4fd0, 0x3fa0a8, 0xc04a4a][(i / 2) | 0], 0, -0.11); pon(g, bola(0.011), oro, 0.025, -0.11, 0.018, false); }
    else { pon(g, aro(0.028, 0.01), oro, 0, -0.04); pon(g, cil(0.009, 0.009, 0.13, 8), oro, 0, -0.13, 0, false); pon(g, new THREE.BoxGeometry(0.04, 0.03, 0.012), oro, 0.02, -0.18, 0, false); }
    return g;
  });
  for (const [lado, s] of LADOS) {
    const [h, c, i, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    // Hombreras como tejadillos, en tres capas
    for (let k = 0; k < 3; k++) pon(h, new THREE.SphereGeometry(0.17 - k * 0.028, 22, 10, 0, Math.PI * 2, 0, 1.3), k % 2 ? oro : claro, (0.035 + k * 0.012) * s, -0.02 + k * 0.05).rotation.z = -0.3 * s;
    pon(h, capsula(0.062, 0.17), oscuro, 0, -0.16);
    pon(c, torno([[0.055, -0.27], [0.085, -0.07], [0.075, 0.02]]), a.torso);
    pon(c, cono(0.04, 0.14), claro, 0, 0.0, -0.08).rotation.x = -1.8;
    pon(c, bola(0.078, 1, 1, 0.9), claro, 0, -0.31);
    pon(i, capsula(0.078, 0.22), a.pantalon, 0, -0.18);
    pon(r, torno([[0.065, -0.33], [0.09, -0.12], [0.08, 0]]), a.botas);
    pon(r, cono(0.055, 0.17, 4), claro, 0, 0.02, 0.08);
    pon(r, bola(0.095, 0.85, 0.62, 1.7), a.botas, 0, -0.35, 0.06);
  }
  // Capa: tres tramos de noche, cada uno colgado del anterior
  pon(p.torso, aro(0.2, 0.045).rotateX(Math.PI / 2).scale(1.05, 1, 0.9), oro, 0, 0.5, -0.02);
  let padre: THREE.Object3D = grupo(p.torso, 0, 0.5, -0.04);
  const capa = [[0.2, 0.3, 0.46], [0.3, 0.42, 0.46], [0.42, 0.56, 0.44]].map(([r1, r2, alto], i) => {
    const g = grupo(padre, 0, i ? -0.44 : 0, 0);
    const geo = new THREE.CylinderGeometry(r1, r2, alto, 26, 1, true, Math.PI - 1.35, 2.7).scale(1, 1, 0.8).translate(0, -alto / 2, 0);
    if (i === 2) { const q = geo.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) < -0.3) q.setY(j, q.getY(j) - (j % 2 ? 0.1 : 0)); }
    const x = new THREE.Mesh(geo, cielo);
    x.castShadow = true;
    g.add(x);
    padre = g;
    return g;
  });
  // Por cabeza, la cerradura; y encima, el mundo que viene
  const testa = grupo(p.cabeza, 0, 0.36, 0);
  const cerr = cerradura(testa, m, 0.105);
  const signos = [0, 1, 2, 3].map((i) => { const g = simbolo(testa, i); g.position.y = 0.6; return g; });
  const mano = grupo(p.codoD, 0, -0.32, 0);
  const suya = llave(mano, m);
  let ang = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Enterrador;
    const ko = l.estado === 'ko';
    const { golpe: g, abre: b, paso_: d, fin: f, trampa: x } = tr;
    if (d && !d.pego) raiz.visible = false;
    cerr.late(t, !ko);
    testa.position.set(0, ko ? 0.12 : 0.36 + Math.sin(t * 2.2) * 0.035, 0);
    testa.rotation.set(0, Math.sin(t * 0.9) * 0.25, ko ? 1.1 : Math.sin(t * 1.4) * 0.08);
    signos.forEach((q, i) => { q.visible = !ko && !celebra && i === tr.siguiente; q.position.y = 0.6 + Math.sin(t * 3) * 0.03; q.rotation.y = Math.sin(t * 1.7) * 0.5; });
    // La capa se queda atrás al correr
    const viento = Math.min(0.55, Math.abs(l.vx) * 0.055) + Math.max(0, -l.vy) * 0.03 + (b ? 0.3 : 0);
    capa.forEach((q, i) => { q.rotation.x = 0.05 + viento * (i ? 0.45 : 0.7) + Math.sin(t * (3 + Math.abs(l.vx) * 0.6) - i * 0.9) * 0.05; });
    colgantes.forEach((q, i) => { q.rotation.z = Math.sin(t * 5 + i) * Math.min(0.4, 0.05 + Math.abs(l.vx) * 0.05); });
    // Brazo y llave: 0 es seguir el antebrazo; arrastrándola, la punta va por detrás
    let quiere = 1.15;
    const clava = f && f.t > Enterrador.CLAVA;
    if (g) {
      const k = Math.min(1, g.t / 0.2);
      p.hombroD.rotation.set(-2.9 + 2.3 * k, 0, 0.15);
      p.codoD.rotation.set(-0.5 + 0.4 * k, 0, 0);
      p.torso.rotation.set(-0.15 + 0.5 * k, 0.5 - 0.9 * k, 0);
      quiere = -0.1;
    } else if (clava || x && x.t < 0.4) {
      p.hombroD.rotation.set(-0.95, 0, -0.1);
      p.codoD.rotation.set(-0.25, 0, 0);
      p.torso.rotation.x = 0.4;
      quiere = 0.75;
    } else if (b) quiere = 0;
    else if (l.estado === 'libre' && !celebra && !tr.gesto) {
      p.hombroD.rotation.set(0.3 + Math.sin(t * 2) * 0.03, 0, -0.22);
      p.codoD.rotation.set(-0.12, 0, 0);
      if (l.bloqueando) { p.hombroD.rotation.set(-1.3, 0, 0.3); p.codoD.rotation.set(-0.3, 0, 0.6); quiere = -1.6; }
    }
    ang = suave(ang, quiere, dt, 22);
    suya.rotation.set(Math.PI + ang, b || x || clava ? t * 9 : 0, 0);
    suya.position.set(0, 0, 0);
    if (celebra) {
      // Agachado hacia la puertecita, girando la llave
      p.hombroD.rotation.set(-1.15, 0, -0.35);
      p.codoD.rotation.set(-0.25, 0, 0);
      p.hombroI.rotation.set(0.1, 0, 0.45);
      p.codoI.rotation.set(-1.2, 0, 0);
      p.torso.rotation.set(0.22, -0.25, 0);
      p.piernaD.rotation.set(0, 0, 0);
      p.piernaI.rotation.set(0, 0, 0);
      suya.rotation.set(Math.PI + 0.35, Math.sin(t * 5) * 0.8, 0);
    }
  };
}

/** Pistolero con el ataúd a la espalda. Debajo lleva a sus tres muertos: zombi, esqueleto y fantasma. */
function tresmuertes({ a, p, raiz, pon }: Taller): Animar {
  const { claro: rojo, oscuro } = a.traje!;
  const [verde, marfil, espectro, oro] = a.tinte!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 26).scale(1, 1, z);
  // Cuatro cuerpos en los mismos huesos: solo se ve uno
  const capas: THREE.Group[][] = [[], [], [], []];
  const en = (padre: THREE.Object3D, f: number) => { const g = grupo(padre); capas[f].push(g); return g; };
  const flecos: THREE.Object3D[] = [];
  const gabardina = (f: number, color: number, rota: boolean) => {
    const t = en(p.torso, f);
    pon(t, torno([[0.001, -0.02], [0.145, 0], [0.15, 0.14], [0.2, 0.36], [0.2, 0.48], [0.09, 0.57], [0.001, 0.58]], 0.76), color);
    // Faldones largos, partidos en tiras
    for (let i = 0; i < 8; i++) {
      const an = -2.65 + i * 0.757;
      if (rota && i % 3 === 1) continue;
      const g = grupo(t, Math.sin(an) * 0.14, 0.02, Math.cos(an) * 0.11);
      g.rotation.y = an;
      const largo = rota ? 0.34 + (i % 3) * 0.13 : 0.62;
      const tira = grupo(g);
      pon(tira, new THREE.BoxGeometry(0.17, largo, 0.025), color, 0, -largo / 2, 0.02);
      if (rota) pon(tira, new THREE.ConeGeometry(0.06, 0.14, 3).rotateX(Math.PI), color, 0.03, -largo - 0.05, 0.02);
      flecos.push(tira);
    }
    for (const s of [-1, 1]) pon(t, new THREE.BoxGeometry(0.1, 0.22, 0.03), oscuro, 0.1 * s, 0.4, 0.135).rotation.set(-0.15, 0, 0.35 * s);
    return t;
  };
  // 0: vivo
  const vivo = gabardina(0, a.torso, false);
  pon(vivo, new THREE.BoxGeometry(0.11, 0.34, 0.03), rojo, 0, 0.26, 0.135);
  for (let i = 0; i < 9; i++) { const k = i / 8; pon(vivo, capsula(0.014, 0.045), oro, -0.16 + k * 0.32, 0.43 - k * 0.33, 0.165 - Math.abs(k - 0.5) * 0.09, false); }
  const zombi = gabardina(1, new THREE.Color(a.torso).lerp(new THREE.Color(verde), 0.18).getHex(), true);
  for (let i = 0; i < 3; i++) pon(zombi, aro(0.085 - i * 0.008, 0.014, Math.PI).rotateZ(-Math.PI / 2), marfil, 0.05, 0.36 - i * 0.075, 0.135, false);
  const hue = en(p.torso, 2);
  pon(hue, capsula(0.035, 0.46), marfil, 0, 0.27, -0.03);
  for (let i = 0; i < 4; i++) pon(hue, aro(0.2 - i * 0.02, 0.026).rotateX(Math.PI / 2 + 0.12).scale(1, 1, 0.75), marfil, 0, 0.46 - i * 0.095);
  brilla(hue, bola(0.06), a.ojos!, 0, 0.33);
  pon(hue, new THREE.BoxGeometry(0.44, 0.05, 0.08), marfil, 0, 0.51);
  for (let i = 0; i < 6; i++) { const g = grupo(hue, -0.17 + i * 0.068, 0.06, -0.09); const t = grupo(g); pon(t, new THREE.BoxGeometry(0.06, 0.4 + (i % 2) * 0.14, 0.02), a.torso, 0, -0.2); flecos.push(t); }
  const etereo = new THREE.MeshBasicMaterial({ color: espectro, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const humo = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, etereo); m.position.set(x, y, z); padre.add(m); return m; };
  const alma = en(p.torso, 3);
  humo(alma, torno([[0.001, -0.02], [0.17, 0], [0.18, 0.2], [0.23, 0.42], [0.1, 0.57], [0.001, 0.58]], 0.8));
  let cola: THREE.Object3D = grupo(alma, 0, 0.04, 0);
  const estela = Array.from({ length: 5 }, (_, i) => { const g = grupo(cola, 0, i ? -0.17 : 0, 0); humo(g, new THREE.CylinderGeometry(0.19 - i * 0.034, 0.155 - i * 0.034, 0.18, 18, 1, true), 0, -0.09); cola = g; return g; });
  brilla(alma, bola(0.05), 0xffffff, 0, 0.36, 0.1);
  for (const f of [0, 1]) {
    const c = en(p.cadera, f);
    pon(c, aro(0.155, 0.034).rotateX(Math.PI / 2).scale(1, 1, 0.82), a.cinturon!, 0, 0.05).rotation.z = 0.12;
    pon(c, new THREE.BoxGeometry(0.11, 0.09, 0.03), oro, 0, 0.05, 0.14);
    pon(c, bola(0.135, 1.1, 0.8, 0.85), a.pantalon);
  }
  pon(en(p.cadera, 2), bola(0.13, 1.15, 0.6, 0.8), marfil);
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    for (const f of [0, 1]) {
      const manga = f ? new THREE.Color(a.torso).lerp(new THREE.Color(verde), 0.18).getHex() : a.torso;
      const piel = f ? verde : a.piel;
      const [H, C, M, R] = [en(h, f), en(c, f), en(m, f), en(r, f)];
      pon(H, bola(0.095, 1.1, 1, 1), manga);
      pon(H, capsula(0.068, 0.17), manga, 0, -0.14);
      if (!f || s < 0) { pon(C, capsula(0.06, 0.14), manga, 0, -0.09); pon(C, cil(0.072, 0.08, 0.07), f ? manga : oscuro, 0, -0.2); } else pon(C, capsula(0.045, 0.2), piel, 0, -0.12);
      pon(C, bola(0.068), f ? piel : oscuro, 0, -0.29);
      if (f) for (let i = -1; i <= 1; i++) pon(C, capsula(0.018, 0.07), piel, i * 0.04, -0.36, 0.02).rotation.x = -0.4;
      pon(M, capsula(0.082, 0.22), a.pantalon, 0, -0.17);
      pon(R, torno([[0.001, -0.35], [0.072, -0.35], [0.08, -0.14], [0.1, 0], [0.001, 0.01]]), a.botas);
      pon(R, bola(0.085, 0.8, 0.62, 1.75), a.botas, 0, -0.35, 0.06);
      const e = pon(R, new THREE.CylinderGeometry(0.055, 0.055, 0.015, 7).rotateZ(Math.PI / 2), oro, 0, -0.33, -0.12);
      e.name = 'espuela';
    }
    const [H, C, M, R] = [en(h, 2), en(c, 2), en(m, 2), en(r, 2)];
    for (const [g, l] of [[H, 0.26], [C, 0.24], [M, 0.3], [R, 0.3]] as const) { pon(g, capsula(0.032, l), marfil, 0, -l / 2 - 0.02); pon(g, bola(0.052), marfil); }
    pon(C, bola(0.055, 1, 1.2, 0.7), marfil, 0, -0.31);
    for (let i = -1; i <= 1; i++) pon(C, capsula(0.012, 0.06), marfil, i * 0.032, -0.38, 0, false);
    pon(R, bola(0.06, 0.9, 0.6, 2), marfil, 0, -0.36, 0.06);
    humo(en(h, 3), capsula(0.075, 0.18), 0, -0.13);
    const mano = en(c, 3);
    humo(mano, new THREE.CylinderGeometry(0.07, 0.11, 0.24, 14, 1, true), 0, -0.1);
    humo(mano, bola(0.075), 0, -0.27);
    for (let i = -1; i <= 1; i++) humo(mano, cono(0.022, 0.15).rotateX(Math.PI), i * 0.05, -0.38);
  }
  // Cuatro caras y un solo sombrero
  const c = grupo(p.cabeza, 0, 0.23, 0);
  for (const f of [0, 1]) {
    const g = en(c, f);
    const piel = f ? verde : a.piel;
    pon(g, cil(0.065, 0.08, 0.12), piel, 0, -0.2);
    pon(g, bola(0.19, 0.95, 1.12, 0.98), piel);
    for (const s of [-1, 1]) pon(g, new THREE.BoxGeometry(0.03, 0.26, 0.16), a.pelo, 0.175 * s, -0.05, -0.04);
    if (!f) {
      // Pañuelo hasta la nariz: solo asoman los ojos bajo el ala
      pon(g, new THREE.SphereGeometry(0.205, 24, 12, 0, Math.PI * 2, 1.65, 1.1).scale(0.97, 1.12, 1), rojo);
      pon(g, new THREE.ConeGeometry(0.15, 0.24, 3).rotateX(Math.PI).scale(1, 1, 0.4), rojo, 0, -0.22, 0.13);
      for (const s of [-1, 1]) { brilla(g, bola(0.042, 1.2, 0.55, 0.5), 0x1a121c, 0.075 * s, 0.035, 0.175); brilla(g, bola(0.02), a.ojos!, 0.075 * s, 0.033, 0.2); }
      brilla(g, new THREE.BoxGeometry(0.012, 0.15, 0.01), 0x9a5a4a, 0.115, 0.04, 0.165).rotation.z = 0.2;
    } else {
      brilla(g, bola(0.065), 0xfff6c8, 0.08, 0.04, 0.15); brilla(g, bola(0.022), 0x1a121c, 0.09, 0.03, 0.212);
      brilla(g, bola(0.05, 1.2, 0.7, 0.5), 0x2a1a24, -0.08, 0.035, 0.17); brilla(g, bola(0.014), a.ojos!, -0.08, 0.035, 0.2);
      brilla(g, bola(0.09, 1, 0.75, 0.4), 0x4a1424, 0.01, -0.105, 0.165);
      for (const x of [-0.04, 0.015, 0.06]) pon(g, new THREE.BoxGeometry(0.024, 0.035, 0.02), marfil, x, x > 0 ? -0.06 : -0.15, 0.2, false);
      pon(g, new THREE.BoxGeometry(0.12, 0.07, 0.02), marfil, 0.1, -0.05, 0.13, false).rotation.y = 0.7;
    }
  }
  const crane = calavera(en(c, 2), marfil, a.ojos!, 0.195);
  const espiritu = en(c, 3);
  humo(espiritu, bola(0.2, 0.95, 1.15, 1));
  for (const s of [-1, 1]) brilla(espiritu, bola(0.045, 1, 1.5, 0.5), 0xffffff, 0.08 * s, 0.03, 0.18);
  const grito = brilla(espiritu, bola(0.045, 1, 1.6, 0.5), 0x18304a, 0, -0.13, 0.18);
  const gorro = sombrero(c, oscuro, rojo, oro);
  gorro.position.set(0, 0.11, -0.01);
  // Pistolón: sigue al brazo
  const mano = grupo(p.codoD, 0, -0.29, 0.02);
  const arma = pistolon(mano, 0x8f97ac, oro, a.cinturon!);
  const fuego = grupo(mano, 0, -0.68, 0.03);
  brilla(fuego, new THREE.ConeGeometry(0.15, 0.5, 8).rotateX(Math.PI), 0xffd34a, 0, -0.2);
  brilla(fuego, new THREE.IcosahedronGeometry(0.13, 0), 0xffffff);
  const suyo = hueso(mano, marfil, 0.24, 0.04);
  // El ataúd que carga
  const carga = ataud(p.torso, 0x5c3a2c, oro, 0x7a2433);
  carga.g.scale.setScalar(0.6);
  carga.g.position.set(0.02, -0.42, -0.24);
  carga.g.rotation.set(0.12, 0, 0.16);
  carga.g.rotation.y = Math.PI;
  carga.abre(0);
  return (l, t, dt, celebra) => {
    const tr = l.truco as Tresmuertes;
    const f = tr.forma;
    const ko = l.estado === 'ko';
    capas.forEach((gs, i) => gs.forEach((g) => { g.visible = i === f; }));
    const tumba = tr.tumba;
    if (tr.dentro && tr.dentro.t > 0.25 || tr.remolino || tr.caja_ && tr.caja_.t < Tresmuertes.ABRE) raiz.visible = false;
    if (tumba) {
      // Se hunde y sale por debajo convertido en otra cosa
      const k = tumba.t < Tresmuertes.SALE - 0.1 ? -1 : Math.min(1, (tumba.t - Tresmuertes.SALE + 0.1) / 0.45);
      raiz.visible = raiz.visible && k >= 0;
      raiz.position.y = tumba.y - 2 * (1 - Math.max(0, k)) ** 2;
      raiz.rotation.x = 0;
      p.hombroD.rotation.set(-2.8, 0, -0.25);
      p.hombroI.rotation.set(-2.8, 0, 0.25);
    }
    arma.visible = f === 0 && !tumba;
    suyo.visible = f === 2 && !tumba && tr.huesos.length < 2;
    suyo.rotation.set(0, 0, 1.4);
    fuego.visible = f === 0 && tr.fogonazo < 0.06;
    carga.g.visible = f < 2 && !celebra && !(tr.caja_ && tr.caja_.t < 1.1) && !tumba;
    gorro.rotation.set(f === 1 ? -0.5 : 0.06, 0, f === 1 ? 0.28 : f === 2 ? -0.12 : 0.05);
    gorro.position.z = f === 1 ? -0.06 : -0.01;
    gorro.position.y = f === 3 ? 0.17 + Math.sin(t * 3) * 0.03 : f === 2 ? 0.13 : 0.11;
    crane.quijada.rotation.x = 0.1 + Math.abs(Math.sin(t * (l.estado === 'libre' ? 3 : 24))) * 0.28;
    grito.scale.y = 1 + Math.sin(t * 4) * 0.3 + (l.estado !== 'libre' ? 0.8 : 0);
    const v = Math.min(1, Math.abs(l.vx) / 6);
    flecos.forEach((g, i) => { g.rotation.x = 0.1 + v * 0.55 + Math.sin(t * (4 + v * 7) + i * 1.3) * (0.06 + v * 0.1); });
    estela.forEach((g, i) => { g.rotation.x = v * 0.32 + Math.sin(t * 4 - i * 0.8) * 0.13; g.rotation.z = Math.sin(t * 2.7 - i * 0.7) * 0.12; });
    etereo.opacity = ko ? 0.2 : 0.5 + Math.sin(t * 5) * 0.08 + (l.vida < 10 && !celebra ? Math.sin(t * 24) * 0.2 : 0);
    if (f === 1 && !celebra && !ko && !tumba) {
      // Brazos por delante, cabeza caída y un pie a rastras
      if (l.estado === 'libre' && !l.bloqueando) { p.hombroD.rotation.set(-1.35 + Math.sin(t * 2.3) * 0.12, 0, -0.08); p.hombroI.rotation.set(-1.15 - Math.sin(t * 2.3) * 0.12, 0, 0.1); p.codoD.rotation.set(-0.2, 0, 0); p.codoI.rotation.set(-0.35, 0, 0); }
      p.torso.rotation.x += 0.2;
      c.rotation.z = 0.28 + Math.sin(t * 1.7) * 0.1;
      raiz.rotation.z += Math.sin(t * 3.2) * 0.05;
    } else c.rotation.z = 0;
    if (tr.brazo && f === 1) p.codoI.visible = false; else p.codoI.visible = true;
    if (f === 3) {
      raiz.position.y += 0.2 + Math.sin(t * 2.6) * 0.09;
      if (l.estado === 'libre' && !celebra) { p.hombroD.rotation.set(-0.9, 0, -0.35); p.hombroI.rotation.set(-1.1, 0, 0.35); }
      if (tr.pasa) raiz.rotation.z = -tr.pasa.dir * 0.9;
    }
    if (f === 2 && l.estado === 'aturdido') { c.position.y = 0.23 + Math.abs(Math.sin(t * 20)) * 0.12; } else c.position.y = 0.23;
    if (tr.garra) { p.hombroD.rotation.set(-2.2 + tr.garra.t * 6, 0, 0.2); p.hombroI.rotation.set(-2 + tr.garra.t * 6, 0, -0.2); }
    const h = tr.hora;
    if (f === 0 && !celebra && (tr.rafaga || h && h.t > Tresmuertes.DISPARO - 0.9)) {
      p.hombroD.rotation.set(-1.57 - Math.max(0, 0.12 - tr.fogonazo) * 5, 0, 0);
      p.codoD.rotation.set(0, 0, 0);
      p.hombroI.rotation.set(-1.2, 0, 0.5);
      p.codoI.rotation.set(-0.9, 0, 0);
    } else if (f === 0 && l.estado === 'libre' && !celebra && !l.bloqueando) { p.hombroD.rotation.set(0.15, 0, -0.28); p.codoD.rotation.set(-0.55, 0, 0); }
    if (celebra) {
      // Se toca el ala del sombrero, apoyado en su propia lápida
      p.hombroD.rotation.set(-2.5, 0, 0.35);
      p.codoD.rotation.set(-1.35, 0, 0);
      p.hombroI.rotation.set(0, 0, 1.15);
      p.codoI.rotation.set(0, 0, -0.2);
      p.piernaD.rotation.set(0, 0, 0);
      p.piernaI.rotation.set(0, 0, 0.12);
      arma.visible = suyo.visible = false;
      gorro.rotation.x = 0.06 + Math.max(0, Math.sin(t * 3)) * 0.25;
      c.rotation.x = Math.max(0, Math.sin(t * 3)) * 0.18;
    } else c.rotation.x = 0;
  };
}

export const plumasDe = (a: Personaje['aspecto']): Plumas => ({ pluma: a.tinte![0], punta: a.tinte![1], pico: a.tinte![2], ojo: a.ojos! });
/** Rey flaco de patas de pájaro, con la capa hecha de cuervos vivos. */
function cuervo({ a, p, raiz, pon }: Taller): Animar {
  const pl = plumasDe(a);
  const { oscuro } = a.traje!;
  const vino = a.tinte![3];
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 26).scale(1, 1, z);
  const pluma = (padre: THREE.Object3D, largo: number, color: number, x: number, y: number, z: number) => { const g = grupo(padre, x, y, z); pon(g, new THREE.ConeGeometry(0.055, largo, 5).rotateX(Math.PI).scale(1, 1, 0.35), color, 0, -largo / 2); return g; };
  // Casaca entallada, costillas bordadas y faldón de plumas
  pon(p.torso, torno([[0.001, -0.02], [0.11, 0], [0.115, 0.14], [0.17, 0.36], [0.165, 0.48], [0.07, 0.57], [0.001, 0.58]], 0.78), a.torso);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) pon(p.torso, new THREE.CapsuleGeometry(0.013, 0.1, 4, 8), a.cinturon!, 0.065 * s, 0.16 + i * 0.075, 0.115 + i * 0.008, false).rotation.z = 1.25 * s;
  for (let i = 0; i < 4; i++) pon(p.torso, bola(0.018), vino, 0, 0.13 + i * 0.08, 0.13 + i * 0.006, false);
  pon(p.cadera, aro(0.125, 0.03).rotateX(Math.PI / 2).scale(1, 1, 0.82), a.cinturon!, 0, 0.05);
  pon(p.cadera, bola(0.12, 1.1, 0.85, 0.9), a.pantalon);
  const faldon = Array.from({ length: 11 }, (_, i) => { const an = -2.75 + i * 0.55; const g = pluma(p.cadera, 0.34 + Math.abs(an) * 0.07, i % 3 ? pl.pluma : pl.punta, Math.sin(an) * 0.13, 0.04, Math.cos(an) * 0.11); g.rotation.set(-Math.cos(an) * 0.25, 0, Math.sin(an) * 0.3); return g; });
  for (const [lado] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, capsula(0.05, 0.2), a.torso, 0, -0.14);
    pon(c, capsula(0.045, 0.18), a.torso, 0, -0.1);
    for (let i = 0; i < 5; i++) { const an = i * 1.256; pluma(c, 0.16, i % 2 ? pl.pluma : pl.punta, Math.sin(an) * 0.05, -0.12, Math.cos(an) * 0.05).rotation.set(-Math.cos(an) * 0.7, 0, Math.sin(an) * 0.7); }
    pon(c, bola(0.05, 1, 1.2, 0.8), a.piel, 0, -0.3);
    for (let i = -1; i <= 1; i++) { pon(c, capsula(0.013, 0.08), a.piel, i * 0.032, -0.375, 0.01, false); pon(c, cono(0.013, 0.06, 6).rotateX(Math.PI), oscuro, i * 0.032, -0.445, 0.01, false); }
    // Muslo emplumado, pata fina y garras
    pon(m, torno([[0.001, -0.31], [0.04, -0.3], [0.095, -0.12], [0.075, 0.02], [0.001, 0.05]]), pl.pluma);
    for (let i = 0; i < 6; i++) { const an = i * 1.047; pluma(m, 0.15, i % 2 ? pl.pluma : pl.punta, Math.sin(an) * 0.06, -0.15, Math.cos(an) * 0.06).rotation.set(-Math.cos(an) * 0.25, 0, Math.sin(an) * 0.25); }
    pon(r, capsula(0.027, 0.27), a.botas, 0, -0.17);
    for (let i = 0; i < 3; i++) pon(r, aro(0.03, 0.009).rotateX(Math.PI / 2), oscuro, 0, -0.1 - i * 0.08, 0, false);
    for (const [an, l] of [[-0.55, 0.15], [0, 0.18], [0.55, 0.15], [Math.PI, 0.1]]) { const g = grupo(r, 0, -0.36, 0); g.rotation.y = an; pon(g, capsula(0.022, l).rotateX(Math.PI / 2), a.botas, 0, 0, l * 0.65); pon(g, cono(0.022, 0.08).rotateX(1.9), oscuro, 0, -0.015, l * 1.3 + 0.03, false); }
  }
  // Capa: cuello altísimo de plumas y tres hileras que cuelgan
  const manto = grupo(p.torso, 0, 0.5, -0.05);
  const cuello = Array.from({ length: 13 }, (_, i) => { const an = Math.PI - 1.55 + i * 0.258; const g = grupo(manto, Math.sin(an) * 0.15, -0.03, Math.cos(an) * 0.11); const m = pon(g, new THREE.ConeGeometry(0.06, 0.4 - Math.abs(i - 6) * 0.018, 5).scale(1, 1, 0.35), i % 2 ? pl.pluma : pl.punta, 0, 0.17); m.rotation.y = an; g.rotation.set(Math.cos(an) * 0.45, 0, -Math.sin(an) * 0.45); return g; });
  const hileras = [0, 1, 2].map((f) => {
    const g = grupo(manto, 0, -0.03 - f * 0.27, -0.04 - f * 0.035);
    const n = 9 + f * 2;
    for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5; const w = 0.2 + f * 0.085; const x = pluma(g, 0.48 + f * 0.04, (i + f) % 3 ? pl.pluma : pl.punta, k * 2 * w, 0, -0.09 + k * k * 0.3); x.scale.set(1.7, 1, 1.7); x.rotation.z = k * 0.55; }
    return g;
  });
  // Los que forman la capa: asoman con los ojos rojos, y a veces aletean
  const inquilinos = [[-0.24, 0.02, 0.02, -0.9], [0.24, 0.02, 0.02, 0.9], [-0.22, -0.3, -0.12, 2.5], [0.23, -0.34, -0.12, 0.6], [0, -0.62, -0.2, 1.8]].map(([x, y, z, g]) => { const b = pajaro(manto, pl, 0.36); b.g.position.set(x, y, z); b.g.rotation.y = g - Math.PI / 2; b.posado(); return b; });
  // Cabeza: pálida, nariz de pico, ojeras y corona con nido
  const c = grupo(p.cabeza, 0, 0.23, 0);
  pon(p.cabeza, cil(0.045, 0.055, 0.16), a.piel, 0, 0.02);
  pon(c, bola(0.165, 0.92, 1.3, 0.95), a.piel);
  pon(c, cono(0.055, 0.32).rotateX(Math.PI / 2 + 0.32), a.piel, 0, -0.02, 0.23);
  pon(c, cono(0.075, 0.2, 5).rotateX(Math.PI), pl.pluma, 0, -0.25, 0.08);
  for (const s of [-1, 1]) {
    brilla(c, bola(0.05, 1.05, 0.9, 0.5), oscuro, 0.07 * s, 0.035, 0.128);
    brilla(c, bola(0.024), a.ojos!, 0.07 * s, 0.033, 0.158);
    pon(c, new THREE.BoxGeometry(0.1, 0.022, 0.03), pl.pluma, 0.075 * s, 0.1, 0.145).rotation.z = 0.35 * s;
    for (let i = 0; i < 4; i++) pluma(c, 0.3 - i * 0.02, i % 2 ? pl.punta : pl.pluma, 0.14 * s, 0.12 - i * 0.02, -0.02 - i * 0.045).rotation.z = 0.28 * s;
  }
  brilla(c, new THREE.BoxGeometry(0.075, 0.012, 0.01), vino, 0, -0.125, 0.142);
  const corona = coronaNido(c, a.cinturon!, 0x6a4a35, vino, 0.155);
  corona.position.set(0.02, 0.2, -0.01);
  corona.rotation.z = -0.14;
  const crio = pajaro(corona, pl, 0.24);
  crio.g.position.set(0, 0.16, 0);
  crio.g.rotation.y = -Math.PI / 2;
  crio.posado();
  const mano = grupo(p.codoD, 0, -0.31, 0);
  const vara = cetro(mano, 0x4a3348, a.cinturon!, pl);
  let ang = 1.4;
  let abre = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as ReyCuervo;
    if (tr.bandada) raiz.visible = false;
    const v = Math.min(1, Math.abs(l.vx) / 6);
    const vuela = !l.enSuelo && !celebra;
    abre = suave(abre, tr.capa ? 1.25 : celebra ? 0.55 : vuela ? 0.75 : 0, dt, 16);
    hileras.forEach((g, i) => { g.rotation.x = 0.16 + v * 0.5 + i * 0.05 + abre * 0.55 + Math.sin(t * (3 + v * 7) - i * 0.9) * (0.04 + v * 0.07); g.scale.x = 1 + abre * (0.6 + i * 0.15); });
    cuello.forEach((g, i) => { g.scale.y = 1 + Math.sin(t * 2.4 + i) * 0.05 + abre * 0.25; });
    faldon.forEach((g, i) => { g.scale.y = 1 + Math.sin(t * 6 + i) * 0.06 * (1 + v * 2); });
    inquilinos.forEach((b, i) => {
      const activo = abre > 0.3 || Math.sin(t * 0.9 + i * 2.1) > 0.86;
      if (activo) b.vuela(t * 26 + i); else b.posado();
      b.g.position.y = [0.02, 0.02, -0.3, -0.34, -0.62][i] + (activo ? Math.abs(Math.sin(t * 13 + i)) * 0.05 : 0);
    });
    crio.g.rotation.y = -Math.PI / 2 + Math.sin(t * 1.3) * 0.8;
    if (l.estado === 'aturdido') crio.vuela(t * 30); else crio.posado();
    c.rotation.z = Math.sin(t * 1.1) > 0.6 ? 0.22 : 0; // ladea la cabeza de golpe, como los pájaros
    let quiere = 1.45;
    if (tr.tajo) {
      const k = Math.min(1, tr.tajo.t / 0.16);
      p.hombroD.rotation.set(-2.5 + 1.2 * k, 0, 0.1);
      p.codoD.rotation.set(-0.5 + 0.45 * k, 0, 0);
      quiere = 2.6;
    } else if (tr.capa) {
      p.hombroD.rotation.set(0, 0, -1.6); p.hombroI.rotation.set(0, 0, 1.6);
      p.codoD.rotation.set(0, 0, -0.2); p.codoI.rotation.set(0, 0, 0.2);
      raiz.rotation.y += tr.capa.t * 14 * tr.capa.dir;
    } else if (l.estado === 'libre' && !celebra && !tr.gesto && !l.bloqueando) {
      // Apoyado en el cetro, muy señor
      p.hombroD.rotation.set(-0.55, 0, -0.3);
      p.codoD.rotation.set(-0.85, 0, 0);
      quiere = 1.38;
    } else if (tr.gesto) quiere = 2.9;
    ang = suave(ang, quiere, dt, 22);
    vara.rotation.set(ang, 0, 0);
    vara.position.y = 0;
    if (celebra) {
      // Sentado en el aire, donde se le ha puesto el trono de cuervos
      raiz.position.y += 0.5;
      p.piernaD.rotation.set(-1.45, 0, -0.12); p.piernaI.rotation.set(-1.45, 0, 0.12);
      p.rodillaD.rotation.set(1.45, 0, 0); p.rodillaI.rotation.set(1.45, 0, 0);
      p.torso.rotation.set(-0.08, 0, 0);
      p.hombroD.rotation.set(-0.95, 0, -0.55); p.codoD.rotation.set(-0.7, 0, 0);
      p.hombroI.rotation.set(-0.5, 0, 0.4); p.codoI.rotation.set(-1.9, 0, -0.5);
      vara.rotation.set(1.65, 0, 0);
    }
  };
}

/** Reina serpiente: pelo de víboras, armadura de oro rota y cola en vez de piernas. */
function viboras({ a, p, raiz, pon }: Taller): Animar {
  const { claro: marmol, oscuro } = a.traje!;
  const [escama, vientre, oro, bicho] = a.tinte!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  // Cuerpo: cintura estrecha, peto de oro y un trozo ya de mármol
  pon(p.torso, torno([[0.001, -0.06], [0.15, -0.04], [0.115, 0.12], [0.165, 0.33], [0.17, 0.46], [0.07, 0.55], [0.001, 0.57]], 0.8), a.piel);
  pon(p.torso, torno([[0.125, 0.16], [0.172, 0.31], [0.178, 0.42], [0.15, 0.45]], 0.86), a.torso);
  for (const s of [-1, 1]) { pon(p.torso, bola(0.085, 1, 0.95, 0.75), a.torso, 0.08 * s, 0.35, 0.1); pon(p.torso, aro(0.06, 0.012), oro, 0.08 * s, 0.35, 0.165, false); }
  brilla(p.torso, new THREE.OctahedronGeometry(0.035).scale(1, 1.4, 0.6), a.ojos!, 0, 0.34, 0.175);
  pon(p.torso, aro(0.12, 0.022).rotateX(Math.PI / 2).scale(1, 1, 0.82), oro, 0, 0.13);
  pon(p.torso, aro(0.1, 0.03).rotateX(Math.PI / 2 - 0.2), oro, 0, 0.53, 0.01);
  for (let i = 0; i < 5; i++) pon(p.torso, cono(0.022, 0.09, 4).rotateX(Math.PI), oro, (i - 2) * 0.045, 0.475 - (2 - Math.abs(i - 2)) * 0.012, 0.105, false);
  pon(p.cadera, aro(0.165, 0.035).rotateX(Math.PI / 2).scale(1, 1, 0.88), oro, 0, 0.04);
  pon(p.cadera, bola(0.05, 1, 1, 0.5), oro, 0, 0.04, 0.155);
  brilla(p.cadera, bola(0.026), a.ojos!, 0, 0.04, 0.182);
  const velo = [-1, 0, 1].map((k) => { const g = grupo(p.cadera, k * 0.1, 0.02, 0.13 - Math.abs(k) * 0.03); pon(g, new THREE.BoxGeometry(0.1, 0.42 - Math.abs(k) * 0.08, 0.012), k ? oscuro : a.torso, 0, -0.21); pon(g, new THREE.BoxGeometry(0.1, 0.03, 0.016), oro, 0, -0.41 + Math.abs(k) * 0.08, 0, false); return g; });
  for (const [lado, s] of LADOS) {
    const [h, c] = [p[`hombro${lado}`], p[`codo${lado}`]];
    // Un hombro de oro; el otro se le está haciendo piedra
    const de = s > 0 ? marmol : a.piel;
    pon(h, new THREE.SphereGeometry(0.115, 20, 10, 0, Math.PI * 2, 0, 1.5), s > 0 ? marmol : oro, 0.015 * s, 0.01).rotation.z = -0.35 * s;
    if (s < 0) for (let i = 0; i < 3; i++) pon(h, cono(0.025, 0.13), oro, (0.03 + i * 0.04) * s, 0.12 - i * 0.035).rotation.z = -(0.2 + i * 0.4) * s;
    pon(h, capsula(0.052, 0.2), de, 0, -0.14);
    pon(c, capsula(0.045, 0.19), a.piel, 0, -0.1);
    const v = vibora(c, bicho, vientre, a.ojos!, 3, 0.018, 0.05);
    v.g.position.set(0.045 * s, -0.24, 0.02);
    for (let i = 0; i < 3; i++) pon(c, aro(0.054, 0.012).rotateX(Math.PI / 2 + 0.3), bicho, 0, -0.12 - i * 0.045, 0, false);
    pon(c, bola(0.05, 1, 1.15, 0.7), a.piel, 0, -0.29);
    for (let i = -1; i <= 1; i++) pon(c, cono(0.014, 0.12, 6).rotateX(Math.PI), oro, i * 0.03, -0.39, 0.01, false);
  }
  // Cola: bolas que se van siguiendo, panza clara y cascabel
  const cola = grupo(raiz);
  const N = 26;
  const aros = Array.from({ length: N }, (_, i) => {
    const s = i / (N - 1);
    const r = 0.175 * (1 - s) ** 0.75 + 0.03;
    const g = grupo(cola);
    pon(g, bola(r, 1, 1, 1.15), i > N - 5 ? oro : i % 4 === 3 ? oscuro : escama);
    if (i < N - 5) pon(g, bola(r * 0.86, 0.72, 0.9, 1.1), vientre, 0, i < 8 ? 0 : -r * 0.2, i < 8 ? r * 0.42 : 0, false);
    if (i % 3 === 1 && i > 6 && i < N - 5) pon(g, cono(r * 0.3, r * 0.8, 4), oro, 0, r * 1.1, 0, false);
    return { g, s, r };
  });
  // Cabeza: cara afilada, ojos enormes, colmillos y tiara
  const c = grupo(p.cabeza, 0, 0.22, 0);
  pon(p.cabeza, cil(0.05, 0.065, 0.16), a.piel, 0, 0);
  pon(c, bola(0.18, 0.93, 1.16, 0.95), a.piel);
  pon(c, cono(0.1, 0.16, 12).rotateX(Math.PI).scale(1, 1, 0.8), a.piel, 0, -0.19, 0.04);
  const ojos = [-1, 1].map((s) => {
    const o = grupo(c, 0.075 * s, 0.02, 0.15);
    o.rotation.z = 0.28 * s;
    brilla(o, bola(0.058, 1.15, 0.78, 0.4), 0x14201c);
    const luz = brilla(o, bola(0.048, 1.1, 0.75, 0.4), a.ojos!, 0, 0, 0.012);
    brilla(o, bola(0.04, 0.22, 0.95, 0.3), 0x14101c, 0, 0, 0.028);
    return luz;
  });
  brilla(c, new THREE.BoxGeometry(0.1, 0.018, 0.01), 0x5a1430, 0, -0.115, 0.158);
  for (const s of [-1, 1]) { brilla(c, cono(0.01, 0.045, 6).rotateX(Math.PI), 0xffffff, 0.03 * s, -0.135, 0.162); for (let i = 0; i < 3; i++) brilla(c, bola(0.013), escama, (0.12 + (i % 2) * 0.02) * s, -0.02 - i * 0.03, 0.118 - i * 0.005); }
  const lengua = brilla(c, new THREE.BoxGeometry(0.014, 0.006, 0.14), 0xff3a5a, 0, -0.12, 0.22);
  pon(c, aro(0.172, 0.022).rotateX(Math.PI / 2 - 0.25), oro, 0, 0.1, 0);
  pon(c, cono(0.035, 0.17, 4), oro, 0, 0.2, 0.14);
  brilla(c, bola(0.026), a.ojos!, 0, 0.13, 0.182);
  // El pelo: cada una mira por su cuenta
  const pelo = Array.from({ length: 15 }, (_, i) => {
    const fila = i < 7 ? 0 : 1;
    const k = fila ? (i - 7) / 7 - 0.5 : i / 6 - 0.5;
    const g = grupo(c, k * 0.27, 0.13 - Math.abs(k) * 0.12 - fila * 0.05, fila ? -0.11 : -0.01);
    g.rotation.set(fila ? -0.85 : -0.1, 0, -k * 2.7);
    const v = vibora(g, i % 3 === 0 ? escama : i % 3 === 1 ? bicho : a.pelo, vientre, a.ojos!, 5 + (i % 2), 0.032, 0.078);
    return { v, k, fila, g };
  });
  let gira = 0;
  let bajo = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as MilViboras;
    const ko = l.estado === 'ko';
    const { mordisco: m, cola: q, destello: d, jardin: j } = tr;
    const mira = d !== null || (j !== null && MilViboras.ABRE.some((x) => j.t > x - 0.15 && j.t < x + MilViboras.ABIERTOS));
    ojos.forEach((o) => { o.scale.setScalar(ko ? 0.01 : mira ? 1.75 + Math.sin(t * 40) * 0.2 : Math.sin(t * 1.3) > 0.985 ? 0.2 : 1); });
    lengua.visible = Math.sin(t * 2.2) > 0.75;
    lengua.scale.x = 1 + Math.sin(t * 45) * 0.6;
    const u = m ? Math.sin(Math.min(1, m.t / 0.3) * Math.PI) : 0;
    pelo.forEach(({ v, k, fila, g }, i) => {
      // Al morder se estiran todas hacia delante
      g.rotation.x = suave(g.rotation.x, m ? 1.45 : ko ? 1.9 : mira ? -0.35 : fila ? -0.85 : -0.1, dt, m ? 30 : 9);
      g.rotation.z = suave(g.rotation.z, m ? -k * 0.5 : -k * 2.7, dt, 18);
      v.g.scale.set(1 + u * 0.5, 1 + u * 1.9, 1 + u * 0.5);
      v.mueve(t * (l.estado === 'aturdido' ? 4 : 1.2) + i * 1.9, m ? 0 : 0.12, m ? 0.05 : 0.26, m || mira ? 1 : Math.sin(t * 1.1 + i) > 0.8 ? 0.7 : 0);
    });
    velo.forEach((g, i) => { g.rotation.x = -0.1 - Math.sin(t * 3 + i) * 0.08 + Math.min(0.4, Math.abs(l.vx) * 0.04); });
    // Cola
    const v = Math.min(1, Math.abs(l.vx) / 6);
    const aire = l.enSuelo ? 0 : 1;
    gira = q ? gira + dt * 16 * q.dir : suave(gira % (Math.PI * 2), 0, dt, 14);
    bajo = suave(bajo, tr.repta ? 1 : 0, dt, 30);
    cola.rotation.y = gira;
    cola.visible = true;
    const alto = p.cadera.position.y;
    aros.forEach(({ g, s, r }) => {
      const baja = Math.max(0, 1 - s * 4.4);
      const largo = q ? 2.3 : 1.35 + v * 0.55;
      const rollo = (1 - v) * (1 - aire) * (q ? 0 : 1);
      const an = s * 7.5;
      // Quieta se enrosca; andando se estira y culebrea
      const [rx, rz] = [Math.sin(an) * 0.46 * Math.min(1, s * 3), -Math.cos(an) * 0.4 * Math.min(1, s * 3) - 0.05];
      const [ex, ez] = [Math.sin(s * 9 - t * (4 + v * 7)) * 0.26 * s * (q ? 0.3 : 1), 0.1 - s * largo];
      g.position.set(rx * rollo + ex * (1 - rollo), r + baja * baja * (alto - 0.12) * (1 - bajo * 0.75) + (s > 0.86 && !q ? (s - 0.86) * 2.6 : 0) - aire * s * 0.35, rz * rollo + ez * (1 - rollo) + baja * 0.04);
    });
    if (tr.repta) {
      // Pegada al suelo, como una culebra
      p.torso.rotation.x = 1.35;
      raiz.position.y -= 0.35;
    }
    if (m) { p.torso.rotation.x += 0.25; p.hombroD.rotation.set(0.5, 0, -0.5); p.hombroI.rotation.set(0.5, 0, 0.5); }
    else if (mira) { p.hombroD.rotation.set(-0.5, 0, -1.7); p.hombroI.rotation.set(-0.5, 0, 1.7); p.codoD.rotation.set(-1.1, 0, 0); p.codoI.rotation.set(-1.1, 0, 0); p.torso.rotation.x = -0.12; }
    else if (l.estado === 'libre' && !celebra && !l.bloqueando) {
      p.hombroD.rotation.set(-0.55 + Math.sin(t * 1.7) * 0.12, 0, -0.45); p.codoD.rotation.set(-1.15, 0, 0);
      p.hombroI.rotation.set(-0.35 - Math.sin(t * 1.7) * 0.12, 0, 0.5); p.codoI.rotation.set(-1.25, 0, 0);
      p.torso.rotation.z = Math.sin(t * 1.7) * 0.07;
    }
    if (celebra) {
      // Apoyada en su estatua nueva, tan contenta
      p.hombroD.rotation.set(-0.3, 0, -1.55); p.codoD.rotation.set(-0.25, 0, 0);
      p.hombroI.rotation.set(-0.2, 0, 0.75); p.codoI.rotation.set(-1.7, 0, -0.6);
      p.torso.rotation.set(0, 0, 0.1);
      c.rotation.z = Math.sin(t * 2) * 0.1 + 0.1;
    } else c.rotation.z = 0;
  };
}

export const bichoDe = (a: Personaje['aspecto']): Bicho => ({ piel: a.tinte![0], clara: a.tinte![1], ojo: a.ojos!, bronce: a.traje!.claro, oro: a.tinte![2] });
/** Traje de buzo que anda solo; dentro hay agua negra, un ojo y muchos tentáculos. */
function kraken({ a, p, raiz, pon }: Taller): Animar {
  const b = bichoDe(a);
  const { oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  // Lona con pliegues, peto de bronce y plomos al cuello
  pon(p.torso, torno([[0.001, -0.08], [0.23, -0.06], [0.27, 0.06], [0.25, 0.14], [0.29, 0.24], [0.28, 0.42], [0.16, 0.54], [0.001, 0.55]], 0.86), a.torso);
  for (const y of [0.0, 0.14, 0.26]) pon(p.torso, aro(0.262, 0.018).rotateX(Math.PI / 2).scale(1, 1, 0.86), a.pantalon, 0, y);
  pon(p.torso, torno([[0.33, 0.36], [0.3, 0.46], [0.2, 0.56], [0.19, 0.6]], 0.92), b.bronce);
  for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2; pon(p.torso, bola(0.026), b.oro, Math.sin(an) * 0.31, 0.42, Math.cos(an) * 0.29, false); }
  pon(p.torso, new THREE.OctahedronGeometry(0.13).scale(1.1, 1, 0.35), a.botas, 0, 0.28, 0.25);
  pon(p.torso, new THREE.BoxGeometry(0.1, 0.035, 0.02), b.oro, 0, 0.29, 0.295, false);
  // Grieta por la que asoma
  brilla(p.torso, new THREE.OctahedronGeometry(0.07).scale(0.7, 1.4, 0.3), 0x0a1020, 0.17, 0.13, 0.2).rotation.z = 0.5;
  // El tapón: donde hay que darle
  const espalda = grupo(p.torso, 0, 0.3, -0.27);
  pon(espalda, aro(0.1, 0.035), b.oro);
  const tapon = grupo(espalda);
  pon(tapon, cil(0.075, 0.095, 0.11).rotateX(Math.PI / 2), 0xe0433a, 0, 0, -0.05);
  pon(tapon, aro(0.04, 0.012), b.oro, 0, 0, -0.12, false);
  const escape = Array.from({ length: 5 }, (_, i) => brilla(espalda, bola(0.05 + (i % 2) * 0.02), a.tinte![3], 0, 0, 0));
  pon(p.cadera, aro(0.235, 0.045).rotateX(Math.PI / 2).scale(1, 1, 0.86), a.cinturon!, 0, 0.02);
  pon(p.cadera, new THREE.BoxGeometry(0.13, 0.11, 0.05), b.oro, 0, 0.02, 0.2);
  pon(p.cadera, bola(0.22, 1.05, 0.8, 0.9), a.pantalon, 0, -0.04);
  for (const s of [-1, 1]) for (const k of [0.6, 1.2]) pon(p.cadera, new THREE.BoxGeometry(0.08, 0.12, 0.06), a.botas, Math.sin(k) * 0.25 * s, 0.01, Math.cos(k) * 0.21).rotation.y = k * s;
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.13, 1, 1, 1), a.torso);
    pon(h, capsula(0.1, 0.15), a.torso, 0, -0.14);
    pon(h, aro(0.105, 0.018).rotateX(Math.PI / 2), a.pantalon, 0, -0.16);
    pon(c, torno([[0.001, -0.22], [0.115, -0.21], [0.12, -0.06], [0.09, 0.02], [0.001, 0.05]]), a.torso);
    pon(c, aro(0.105, 0.032).rotateX(Math.PI / 2), b.bronce, 0, -0.22);
    if (s > 0) { pon(c, bola(0.1, 1, 1.05, 0.85), oscuro, 0, -0.31); pon(c, bola(0.045, 1, 1.5, 1), oscuro, -0.08, -0.29, 0.03); }
    pon(m, capsula(0.125, 0.16), a.pantalon, 0, -0.17);
    pon(r, torno([[0.001, -0.25], [0.14, -0.24], [0.145, -0.1], [0.12, 0.02], [0.001, 0.05]]), a.pantalon);
    pon(r, aro(0.13, 0.025).rotateX(Math.PI / 2), a.cinturon!, 0, -0.24);
    pon(r, bola(0.14, 0.95, 0.75, 1.55), a.botas, 0, -0.33, 0.05);
    pon(r, new THREE.BoxGeometry(0.27, 0.07, 0.44), oscuro, 0, -0.4, 0.05);
    pon(r, bola(0.13, 1, 0.6, 0.6), b.bronce, 0, -0.32, 0.21);
  }
  const yelmo = casco(p.cabeza, b, 0.31);
  yelmo.g.position.set(0, 0.24, 0);
  // Se le sale por el cuello, por la grieta y en vez de una mano
  const fugas = [[-0.24, 0.5, -0.12, 0.7], [0.26, 0.48, -0.1, -0.75], [0.2, 0.12, 0.2, -1.5], [-0.12, 0.1, -0.24, 0.5]].map(([x, y, z, g]) => { const s = grupo(p.torso, x, y, z); s.rotation.set(z < 0 ? -0.5 : 0.9, 0, g); return tentaculo(s, b, 7, 0.05, 0.085); });
  const garfio = grupo(p.codoD, 0, -0.22, 0);
  garfio.rotation.x = Math.PI;
  const brazo = tentaculo(garfio, b, 9, 0.085, 0.1);
  // Y el de verdad
  const bicho = pulpo(raiz, b);
  const partes = [p.cadera, p.torso, p.cabeza, p.piernaD, p.piernaI];
  let sale = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Kraken;
    const ko = l.estado === 'ko';
    const suelto = (tr.fuera > 0 || tr.asoma) && !celebra && !ko;
    sale = suave(sale, suelto ? 1 : 0, dt, 12);
    if (tr.chorro && tr.chorro.t > 0.15 && !tr.chorro.pego || tr.fondo && tr.fondo.t > Kraken.OJO) raiz.visible = false;
    partes.forEach((g) => { g.visible = !suelto; });
    bicho.g.visible = suelto;
    const v = Math.min(1, Math.abs(l.vx) / 6);
    if (suelto) {
      const nace = Math.max(0.05, sale);
      bicho.g.scale.set(nace, nace * (1 + Math.sin(t * 5) * 0.05), nace);
      bicho.mueve(t, v, tr.latigo ? 1 : 0);
      bicho.ojo.mira(Math.sin(t * 1.3) * 0.5 + 0.2, Math.sin(t * 0.9) * 0.4);
      bicho.ojo.abre(l.estado === 'aturdido' ? 0.35 : Math.sin(t * 1.7) > 0.97 ? 0.1 : 1);
      bicho.cabeza.rotation.set(v * 0.35 + (tr.latigo ? 0.4 : 0), 0, Math.sin(t * 2) * 0.08);
    }
    yelmo.ojo.mira(l.estado === 'aturdido' ? Math.sin(t * 25) : Math.sin(t * 0.8) * 0.35 + 0.25, Math.sin(t * 1.1) * 0.4);
    yelmo.ojo.abre(ko ? 0 : l.estado === 'aturdido' ? 0.4 : Math.sin(t * 1.5) > 0.975 ? 0.05 : 0.9);
    fugas.forEach((q, i) => q.mueve(t * (1.2 + v) + i * 2, 0.08, 0.3));
    brazo.g.scale.setScalar(tr.latigo ? 0.01 : 1);
    brazo.mueve(t * 1.6, 0.12, 0.2);
    tapon.visible = tr.tapon > 1.2;
    escape.forEach((g, i) => { const k = (t * 3 + i / 5) % 1; g.visible = tr.tapon < 1.2; g.position.set(Math.sin(i * 2.4) * k * 0.15, -k * k * 0.7, -0.1 - k * 0.65); });
    // Anda como si pesara una tonelada
    if (l.enSuelo && l.estado === 'libre' && !celebra && !suelto) raiz.position.y += Math.abs(Math.sin(t * (3 + v * 5))) * 0.025 * (0.4 + v);
    const x = tr.latigo;
    if (x) { p.hombroD.rotation.set(-1.6, 0, 0); p.codoD.rotation.set(0, 0, 0); p.torso.rotation.y += -0.35; }
    else if (l.estado === 'patada') { const k = Math.min(1, l.t / 0.2); p.piernaD.rotation.set(k < 1 ? -1.5 * k : -0.15, 0, 0); p.rodillaD.rotation.set(k < 1 ? 1.4 * k : 0.1, 0, 0); p.hombroD.rotation.set(-1.4, 0, -0.9); p.hombroI.rotation.set(-1.4, 0, 0.9); }
    else if (l.estado === 'libre' && !celebra && !l.bloqueando && !tr.gesto) { p.hombroD.rotation.set(0.05 - v * 0.3, 0, -0.42); p.codoD.rotation.set(-0.35, 0, 0); p.hombroI.rotation.set(0.05 + Math.sin(t * 2) * 0.06, 0, 0.42); p.codoI.rotation.set(-0.55, 0, 0); }
    // Al ganar se quita el casco y lo sujeta bajo el brazo
    const quita = celebra ? Math.min(1, Math.max(0, tr.gana - 0.35) / 0.3) : 0;
    yelmo.g.position.set(quita * 0.62, 0.24 - quita * 0.42 + Math.sin(quita * Math.PI) * 0.6, quita * 0.12);
    yelmo.g.rotation.set(0, 0, -quita * 0.25);
    if (celebra) {
      const agarra = quita < 1;
      p.hombroD.rotation.set(agarra ? -2.5 : -0.2, 0, agarra ? 0.3 : -0.6 + Math.sin(t * 5) * 0.15); p.codoD.rotation.set(agarra ? -0.9 : -1.5, 0, 0);
      p.hombroI.rotation.set(agarra ? -2.5 : -0.1, 0, agarra ? -0.3 : 0.75); p.codoI.rotation.set(agarra ? -0.9 : -0.6, 0, 0);
      p.torso.rotation.set(0, 0, 0);
    }
  };
}

export const angelDe = (a: Personaje['aspecto']): Angel => ({ ala: a.tinte![0], punta: a.tinte![1], oro: a.tinte![2], fuego: a.tinte![3], cara: a.piel, armadura: a.torso });
/** Ángel con la armadura rota y seis alas atadas; las dos de arriba le tapan la cara. */
function caido({ a, p, raiz, pon }: Taller): Animar {
  const b = angelDe(a);
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 30).scale(1, 1, z);
  const grietas: THREE.Mesh[] = [];
  const raja = (padre: THREE.Object3D, x: number, y: number, z: number, g: number, l: number, giro = 0) => { const m = brilla(padre, new THREE.OctahedronGeometry(0.03).scale(0.7, l / 0.06, 0.5), b.fuego, x, y, z); m.rotation.set(0, giro, g); grietas.push(m); };
  pon(p.torso, torno([[0.001, -0.06], [0.17, -0.05], [0.18, 0.08], [0.25, 0.26], [0.28, 0.4], [0.2, 0.52], [0.09, 0.57], [0.001, 0.58]], 0.78), a.torso);
  // Peto con dos placas y nervios de oro
  for (const s of [-1, 1]) { const m = pon(p.torso, bola(0.15, 1, 0.95, 0.5), claro, 0.115 * s, 0.36, 0.15); m.rotation.y = 0.35 * s; }
  pon(p.torso, new THREE.OctahedronGeometry(0.07).scale(0.8, 1.6, 0.5), b.oro, 0, 0.36, 0.235);
  brilla(p.torso, bola(0.026), b.fuego, 0, 0.37, 0.275);
  for (const y of [0.06, 0.15]) pon(p.torso, aro(0.185 + y * 0.12, 0.017).rotateX(Math.PI / 2).scale(1, 1, 0.8), b.oro, 0, y);
  raja(p.torso, 0.15, 0.36, 0.235, 0.5, 0.26, 0.4); raja(p.torso, 0.09, 0.24, 0.2, -0.7, 0.16); raja(p.torso, -0.15, 0.3, 0.21, -0.4, 0.2, -0.4); raja(p.torso, -0.06, 0.12, 0.165, 0.7, 0.16);
  pon(p.torso, torno([[0.13, 0.5], [0.15, 0.62], [0.12, 0.64]]), b.oro);
  pon(p.cadera, aro(0.18, 0.04).rotateX(Math.PI / 2).scale(1, 1, 0.8), a.cinturon!, 0, 0.03);
  pon(p.cadera, bola(0.18, 1.05, 0.8, 0.85), a.pantalon, 0, -0.04);
  // Faldón de plumas de metal
  const falda = Array.from({ length: 9 }, (_, i) => { const an = (i / 9) * Math.PI * 2; const g = grupo(p.cadera, Math.sin(an) * 0.18, 0, Math.cos(an) * 0.15); g.rotation.y = an; const q = grupo(g); pon(q, bola(0.08, 1, 2.3, 0.3), i % 2 ? claro : a.torso, 0, -0.17); return q; });
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.15, 1.1, 0.85, 1), claro, 0.02 * s, 0.03);
    pon(h, aro(0.145, 0.018).rotateX(Math.PI / 2), b.oro, 0.02 * s, -0.03);
    if (s > 0) pon(h, cono(0.05, 0.22, 7), b.oro, 0.12, 0.13).rotation.z = -0.7; else raja(h, 0, 0.05, 0.145, 0.6, 0.2);
    pon(h, capsula(0.07, 0.15), oscuro, 0, -0.14);
    pon(c, torno([[0.001, -0.24], [0.08, -0.23], [0.105, -0.04], [0.08, 0.03], [0.001, 0.05]]), claro);
    pon(c, aro(0.085, 0.017).rotateX(Math.PI / 2), b.oro, 0, -0.22);
    raja(c, 0, -0.12, 0.1, 0.4 * s, 0.16);
    pon(c, bola(0.075, 1, 1.1, 0.85), oscuro, 0, -0.3);
    // Grillete con cadena rota
    pon(c, aro(0.09, 0.03).rotateX(Math.PI / 2), 0x9aa3b8, 0, -0.17);
    for (let i = 0; i < 3; i++) pon(c, aro(0.035, 0.012).scale(1, 1.4, 1), 0x9aa3b8, 0.1 * s, -0.22 - i * 0.075).rotation.y = i % 2 ? 1.5 : 0;
    pon(m, capsula(0.095, 0.17), a.pantalon, 0, -0.17);
    pon(r, torno([[0.001, -0.3], [0.085, -0.29], [0.115, -0.08], [0.09, 0.03], [0.001, 0.06]]), a.botas);
    pon(r, new THREE.OctahedronGeometry(0.075).scale(1, 1.5, 0.6), b.oro, 0, 0.03, 0.09);
    raja(r, 0.02 * s, -0.14, 0.11, -0.4 * s, 0.18);
    pon(r, bola(0.09, 0.95, 0.75, 1.7), a.botas, 0, -0.35, 0.06);
  }
  const rostro = caraAngel(p.cabeza, b, 0.24);
  rostro.g.position.set(0, 0.24, 0.02);
  // Melena blanca hacia atrás
  const pelo = Array.from({ length: 9 }, (_, i) => { const x = (i - 4) / 4; const g = grupo(p.cabeza, x * 0.16, 0.4 - Math.abs(x) * 0.1, -0.08); pon(g, bola(0.075, 1, 3.4 - Math.abs(x), 0.8), a.pelo, 0, -0.18, -0.1); g.rotation.set(0.35, 0, x * 0.4); return g; });
  pon(p.cabeza, bola(0.245, 0.95, 0.9, 0.85), a.pelo, 0, 0.31, -0.06);
  const aureola = halo(p.cabeza, b, 0.27);
  aureola.g.position.set(0.05, 0.68, -0.05);
  aureola.g.rotation.z = -0.35;
  // Espalda: dos pares. Cabeza: el par que le tapa la cara
  const alas = [[0.5, 1.35, 0.3], [0.3, 1.05, -0.6]].flatMap(([y, largo, giro]) => [-1, 1].map((s) => {
    const g = grupo(p.torso, 0.09 * s, y, -0.2);
    g.scale.x = s;
    g.rotation.z = giro * s;
    return alaAngel(g, b, largo, true);
  }));
  const velos = [-1, 1].map((s) => { const g = grupo(p.cabeza, 0.2 * s, 0.42, 0.02); g.scale.x = s; return { g, s, w: alaAngel(g, b, 0.62, true) }; });
  const abre = [0, 0, 0, 0, 0, 0];
  return (l, t, dt, celebra) => {
    const tr = l.truco as Caido;
    const ko = l.estado === 'ko';
    if (tr.nube && !tr.nube.salio) raiz.visible = false;
    for (let i = 0; i < 6; i++) abre[i] = suave(abre[i], ko ? 0 : celebra || i < tr.abiertas ? 1 : 0, dt, 9);
    const aire = !l.enSuelo || tr.picado !== null;
    const bate = Math.sin(t * (aire ? 13 : 2.2)) * (aire ? 1 : 0.18);
    const cae = tr.picado && tr.picado.t > 0.22;
    alas.forEach((w, i) => w.abre(abre[i] * (cae ? 0.25 : 1), bate * abre[i] * (i > 1 ? -0.7 : 1)));
    velos.forEach(({ g, w }, i) => {
      const k = abre[4 + i];
      w.abre(k, bate * 0.4 * k);
      // Cerradas cuelgan por delante, cruzadas sobre la cara
      g.position.set((i ? 1 : -1) * (0.09 + k * 0.11), 0.47 - k * 0.03, 0.3 - k * 0.4);
      g.rotation.z = (i ? 1 : -1) * k * 0.55;
    });
    const arde = 0.75 + Math.sin(t * 3) * 0.2 + tr.abiertas * 0.09;
    grietas.forEach((m) => { m.scale.set(arde, 1, arde); });
    rostro.tercero.scale.y = 0.15 + abre[5] * 0.85;
    rostro.ojos.forEach((o) => { o.scale.y = ko ? 0.1 : Math.sin(t * 1.4) > 0.98 ? 0.1 : 1; });
    aureola.g.position.y = 0.68 + Math.sin(t * 1.7) * 0.03;
    aureola.g.rotation.y = t * 0.5;
    aureola.trozo.position.set(0.06, 0.05 + Math.sin(t * 2.3) * 0.03, 0.06);
    pelo.forEach((g, i) => { g.rotation.x = 0.35 + Math.sin(t * 2 + i * 0.6) * 0.07 + Math.min(1, Math.abs(l.vx) / 6) * 0.3; });
    const v = Math.min(1, Math.abs(l.vx) / 6);
    falda.forEach((q, i) => { q.rotation.x = -0.25 - v * 0.15 + Math.sin(t * 6 + i) * 0.06 * v; });
    const x = tr.latigo;
    if (x) { p.hombroD.rotation.set(-1.6, 0, 0); p.codoD.rotation.set(0, 0, 0); }
    else if (cae) { p.piernaD.rotation.set(-0.5, 0, 0); p.rodillaD.rotation.set(0.1, 0, 0); p.piernaI.rotation.set(-0.9, 0, 0); p.rodillaI.rotation.set(1.8, 0, 0); p.hombroD.rotation.set(0.5, 0, -1); p.hombroI.rotation.set(0.5, 0, 1); }
    else if (tr.juicio) { raiz.position.y += Math.min(1, tr.juicio.t * 2) * 1.5; p.hombroD.rotation.set(-0.3, 0, -1.5); p.hombroI.rotation.set(-0.3, 0, 1.5); p.codoD.rotation.set(-0.5, 0, 0); p.codoI.rotation.set(-0.5, 0, 0); p.piernaD.rotation.set(0.1, 0, 0); p.piernaI.rotation.set(-0.25, 0, 0); p.rodillaI.rotation.set(0.7, 0, 0); }
    else if (l.estado === 'libre' && !celebra && !l.bloqueando && !tr.gesto && !aire) { p.hombroD.rotation.set(0.1 - v * 0.5, 0, -0.32); p.codoD.rotation.set(-0.3, 0, 0); p.hombroI.rotation.set(0.1 - v * 0.5, 0, 0.32); p.codoI.rotation.set(-0.3, 0, 0); }
    if (celebra) {
      // Sentado, con la mejilla en el puño
      raiz.position.y += 0.42;
      for (const lado of ['D', 'I'] as const) { p[`pierna${lado}`].rotation.set(lado === 'D' ? -1.45 : -1.6, 0, lado === 'D' ? -0.12 : 0.2); p[`rodilla${lado}`].rotation.set(lado === 'D' ? 1.45 : 1.1, 0, 0); }
      p.torso.rotation.set(0.05, 0, 0.1);
      p.hombroD.rotation.set(-0.5, 0, -0.4); p.codoD.rotation.set(-1, 0, 0);
      p.hombroI.rotation.set(-0.95, 0, 0.35); p.codoI.rotation.set(-2.1, 0, 0);
      p.cabeza.rotation.set(0.05, 0, -0.2 + Math.sin(t * 1.5) * 0.04);
    }
  };
}

export const vampiroDe = (a: Personaje['aspecto']): Vampiro => ({ capa: a.tinte![0], forro: a.tinte![1], oro: a.tinte![2], luna: a.tinte![3], piel: a.piel, ojo: a.ojos! });
/** Rey vampiro: chaleco, pañuelo de encaje, corona de espinas y una capa que se mueve sola. */
function sinsol({ a, p, raiz, pon }: Taller): Animar {
  const b = vampiroDe(a);
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  pon(p.torso, torno([[0.001, -0.08], [0.17, -0.06], [0.155, 0.08], [0.2, 0.28], [0.225, 0.42], [0.13, 0.54], [0.001, 0.56]], 0.76), a.torso);
  // Solapas, pañuelo de encaje, botones y broche
  for (const s of [-1, 1]) { const m = pon(p.torso, new THREE.BoxGeometry(0.085, 0.4, 0.03), oscuro, 0.105 * s, 0.31, 0.155); m.rotation.set(-0.12, 0.3 * s, -0.2 * s); }
  for (let i = 0; i < 4; i++) pon(p.torso, bola(0.065 - i * 0.006, 1.25, 0.55, 0.6), claro, 0, 0.47 - i * 0.055, 0.15 + i * 0.013);
  brilla(p.torso, new THREE.OctahedronGeometry(0.036), b.luna, 0, 0.5, 0.2);
  for (const y of [0.02, 0.1, 0.18]) pon(p.torso, bola(0.019), b.oro, 0, y, 0.14 + y * 0.1, false);
  pon(p.cadera, aro(0.165, 0.035).rotateX(Math.PI / 2).scale(1, 1, 0.8), a.cinturon!, 0, 0.02);
  pon(p.cadera, bola(0.165, 1, 0.8, 0.85), a.pantalon, 0, -0.04);
  for (const s of [-1, 1]) { const m = pon(p.cadera, bola(0.09, 0.9, 3, 0.35), oscuro, 0.09 * s, -0.22, -0.13); m.rotation.x = 0.12; }
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.095, 1.05, 1, 1), oscuro);
    pon(h, capsula(0.066, 0.17), oscuro, 0, -0.14);
    pon(c, capsula(0.058, 0.15), oscuro, 0, -0.1);
    pon(c, torno([[0.05, -0.17], [0.1, -0.25], [0.085, -0.26]]), claro);
    pon(c, bola(0.06, 1, 1.15, 0.7), a.piel, 0, -0.3);
    for (let i = -1; i <= 2; i++) { const d = pon(c, cono(0.02, 0.15, 6).rotateX(Math.PI), a.piel, i * 0.032 - 0.016, -0.4 + Math.abs(i - 0.5) * 0.018, 0.01); d.rotation.z = -i * 0.12 * s; }
    pon(m, capsula(0.078, 0.2), a.pantalon, 0, -0.17);
    pon(r, torno([[0.001, -0.3], [0.075, -0.29], [0.09, -0.05], [0.1, 0.02], [0.085, 0.04], [0.001, 0.04]]), a.botas);
    pon(r, aro(0.095, 0.014).rotateX(Math.PI / 2), b.oro, 0, 0.01, 0, false);
    pon(r, bola(0.078, 0.9, 0.7, 1.9), a.botas, 0, -0.35, 0.07);
  }
  // Cara afilada
  const c = p.cabeza;
  pon(c, torno([[0.001, 0], [0.05, 0.01], [0.13, 0.1], [0.185, 0.24], [0.175, 0.36], [0.1, 0.46], [0.001, 0.48]], 0.95), a.piel);
  pon(c, bola(0.195, 1, 0.92, 1), a.pelo, 0, 0.36, -0.05);
  pon(c, cono(0.055, 0.12, 4).rotateX(Math.PI), a.pelo, 0, 0.36, 0.15);
  const melena = Array.from({ length: 5 }, (_, i) => { const g = grupo(c, (i - 2) * 0.07, 0.36, -0.15); pon(g, bola(0.06, 1, 3, 0.7), a.pelo, 0, -0.15, -0.03); return g; });
  const parpados = [-1, 1].map((s) => {
    const o = grupo(c, 0.075 * s, 0.25, 0.155);
    o.rotation.y = 0.35 * s;
    brilla(o, bola(0.048, 1.25, 0.8, 0.35), 0x1a0a14);
    brilla(o, bola(0.034, 1.25, 0.8, 0.5), b.ojo, 0, 0, 0.006);
    brilla(o, bola(0.012, 0.6, 1.7, 0.6), 0x1a0a14, 0, 0, 0.022);
    pon(c, new THREE.BoxGeometry(0.1, 0.02, 0.03), a.pelo, 0.08 * s, 0.31, 0.16).rotation.z = 0.4 * s;
    pon(c, cono(0.045, 0.19, 6).scale(1, 1, 0.5), a.piel, 0.2 * s, 0.29, -0.01).rotation.z = -1 * s;
    pon(c, cono(0.013, 0.055, 6).rotateX(Math.PI), 0xffffff, 0.034 * s, 0.092, 0.135, false);
    return o;
  });
  pon(c, cono(0.024, 0.09, 6).rotateX(-0.25), a.piel, 0, 0.2, 0.18);
  const boca = brilla(c, bola(0.05, 1.2, 0.35, 0.4), 0x5a0a1c, 0, 0.115, 0.128);
  const corona = espinas(c, b, 0.175);
  corona.position.set(0, 0.47, -0.02);
  corona.rotation.x = -0.12;
  // Cuello alto y capa
  const cuello = pon(p.torso, new THREE.LatheGeometry([[0.15, 0.46], [0.22, 0.6], [0.31, 0.78]].map(([x, y]) => new THREE.Vector2(x, y)), 24, 0.95, Math.PI * 2 - 1.9), b.capa, 0, 0, -0.02);
  cuello.material = (cuello.material as THREE.Material).clone();
  (cuello.material as THREE.Material).side = THREE.DoubleSide;
  const forro = brilla(p.torso, new THREE.LatheGeometry([[0.145, 0.46], [0.21, 0.6], [0.295, 0.77]].map(([x, y]) => new THREE.Vector2(x, y)), 24, 0.95, Math.PI * 2 - 1.9), b.forro, 0, 0, -0.02);
  (forro.material as THREE.Material).side = THREE.DoubleSide;
  for (const s of [-1, 1]) pon(p.torso, bola(0.035), b.oro, 0.15 * s, 0.49, 0.13);
  const manto = capaViva(p.torso, b, 1.12);
  manto.g.position.set(0, 0.5, -0.03);
  const alas = [-1, 1].map((s) => { const g = grupo(p.torso, 0.08 * s, 0.4, -0.2); g.scale.x = s; const w = alaMurcielago(g, b, 1.45); return { g, w }; });
  let [abre, tapa, vuela] = [0, 0, 0];
  return (l, t, dt, celebra) => {
    const tr = l.truco as SinSol;
    const ko = l.estado === 'ko';
    if (tr.niebla) raiz.visible = false;
    const v = Math.min(1, Math.abs(l.vx) / 6);
    const noche = tr.luna > 0 && !celebra && !ko;
    vuela = suave(vuela, noche ? 1 : 0, dt, 8);
    abre = suave(abre, tr.eterna ? 1 : tr.salta ? 0.7 : tr.garra ? 0.4 : 0, dt, 14);
    const dia = tr.fase === 0 && l.estado === 'libre' && !celebra && !tr.gesto;
    tapa = suave(tapa, dia ? 1 : 0, dt, 6);
    manto.mueve(t, v * 0.8 + (tr.salta ? 0.6 : 0), abre - tapa * 0.12);
    manto.g.scale.setScalar(Math.max(0.01, 1 - vuela));
    manto.g.visible = vuela < 0.95;
    alas.forEach(({ g }, i) => { g.visible = vuela > 0.05; const bate = Math.sin(t * (l.enSuelo ? 3 : 13)) * (l.enSuelo ? 0.12 : 0.5); g.scale.set((i ? 1 : -1) * Math.max(0.01, vuela), Math.max(0.01, vuela), 1); g.rotation.set(0, (i ? -1 : 1) * (0.25 + bate * 0.6), (i ? 1 : -1) * (0.15 + bate * 0.4)); });
    parpados.forEach((o) => { o.scale.y = ko ? 0.1 : dia ? 0.55 : Math.sin(t * 1.3) > 0.98 ? 0.1 : 1 + vuela * 0.2; });
    boca.scale.y = tr.salta ? 3.2 : 1 + vuela;
    melena.forEach((g, i) => { g.rotation.x = 0.1 + v * 0.5 + Math.sin(t * 2.2 + i) * 0.06; });
    if (tr.salta) { raiz.rotation.z += 0; p.torso.rotation.x += 0.5; p.cabeza.rotation.x = tr.salta.e ? 0.5 : -0.5; for (const lado of ['D', 'I'] as const) { const s = lado === 'D' ? -1 : 1; p[`hombro${lado}`].rotation.set(tr.salta.e ? -1.5 : 0.7, 0, s * (tr.salta.e ? 0.15 : 0.7)); p[`codo${lado}`].rotation.set(tr.salta.e ? -0.8 : -0.2, 0, 0); } p.piernaD.rotation.set(0.7, 0, 0); p.piernaI.rotation.set(0.2, 0, 0); p.rodillaD.rotation.set(0.9, 0, 0); }
    else if (tr.garra) { p.hombroD.rotation.set(-1.7, 0, 0.1); p.codoD.rotation.set(-0.1, 0, 0); }
    else if (tr.eterna) { raiz.position.y += Math.min(1, tr.eterna.t * 2) * 1.3; p.hombroD.rotation.set(-0.4, 0, -2); p.hombroI.rotation.set(-0.4, 0, 2); p.codoD.rotation.set(-0.5, 0, 0); p.codoI.rotation.set(-0.5, 0, 0); }
    else if (l.estado === 'libre' && !celebra && !l.bloqueando && !tr.gesto && l.enSuelo) {
      // De día se tapa la cara con el brazo; de noche anda estirado
      p.hombroD.rotation.set(-0.1 - v * 0.35 - tapa * 1.75, tapa * 0.5, -0.2 + tapa * 0.5);
      p.codoD.rotation.set(-0.35 - tapa * 1.2, 0, 0);
      p.hombroI.rotation.set(0.1 - v * 0.35, 0, 0.22); p.codoI.rotation.set(-0.45, 0, 0);
    }
    if (celebra) {
      raiz.position.y += 0.4;
      p.piernaD.rotation.set(-1.5, 0, 0.12); p.rodillaD.rotation.set(1.5, 0, 0);
      p.piernaI.rotation.set(-1.75, 0, -0.35); p.rodillaI.rotation.set(1.2, 0, 0);
      p.torso.rotation.set(-0.08, 0, 0);
      p.hombroD.rotation.set(-0.95, 0, 0.35); p.codoD.rotation.set(-1.45, 0, 0);
      p.hombroI.rotation.set(-0.5, 0, 0.55); p.codoI.rotation.set(-0.9, 0, 0);
      p.cabeza.rotation.set(0.18 + Math.max(0, Math.sin(t * 2)) * 0.08, 0, 0.05);
    }
  };
}

export const aceroDe = (a: Personaje['aspecto']): Acero => ({ hoja: a.tinte![0], filo: a.tinte![1], oro: a.tinte![2], piel: a.piel, cuerno: a.tinte![3] });
/** Demonio samurái de melena blanca, con media máscara y una espada que manda más que él. */
function tajo({ a, p, raiz, pon }: Taller): Animar {
  const b = aceroDe(a);
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  const placa = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  // Coraza de láminas con cordones
  pon(p.torso, torno([[0.001, -0.08], [0.19, -0.06], [0.2, 0.1], [0.26, 0.32], [0.27, 0.44], [0.15, 0.55], [0.001, 0.57]], 0.78), oscuro);
  for (let i = 0; i < 5; i++) pon(p.torso, torno([[0.205 + i * 0.016, 0], [0.222 + i * 0.016, 0.035], [0.205 + i * 0.016, 0.075]], 0.8), i % 2 ? oscuro : a.torso, 0, -0.03 + i * 0.09);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pon(p.torso, bola(0.016), b.oro, 0.09 * s, 0.05 + i * 0.09, 0.185 + i * 0.012, false);
  pon(p.torso, aro(0.075, 0.018), b.oro, 0, 0.33, 0.235);
  brilla(p.torso, new THREE.OctahedronGeometry(0.045).scale(0.7, 1.2, 0.4), b.filo, 0, 0.33, 0.24);
  pon(p.torso, torno([[0.13, 0.5], [0.17, 0.57], [0.12, 0.6]]), claro);
  // Cuerda gruesa a la cintura, con su lazo y dos borlas
  for (const y of [0, 0.055]) pon(p.cadera, aro(0.2, 0.04).rotateX(Math.PI / 2 + (y ? 0.08 : -0.08)).scale(1, 1, 0.82), claro, 0, y);
  for (const s of [-1, 1]) { pon(p.cadera, aro(0.06, 0.022), claro, 0.07 * s, 0.05, 0.2).rotation.z = 0.5 * s; pon(p.cadera, capsula(0.02, 0.16), claro, 0.05 * s, -0.09, 0.2).rotation.z = 0.15 * s; pon(p.cadera, cono(0.04, 0.09), b.filo, 0.065 * s, -0.2, 0.205); }
  pon(p.cadera, bola(0.19, 1, 0.8, 0.85), a.pantalon, 0, -0.04);
  const faldon = [0, 1.05, 2.1, 3.14, 4.19, 5.24].map((an) => { const g = grupo(p.cadera, Math.sin(an) * 0.17, -0.03, Math.cos(an) * 0.14); g.rotation.y = an; const q = grupo(g); for (let i = 0; i < 3; i++) pon(q, placa(0.19 + i * 0.012, 0.085, 0.035), i % 2 ? oscuro : a.torso, 0, -0.06 - i * 0.085, 0.02 + i * 0.012); pon(q, placa(0.2, 0.018, 0.045), b.oro, 0, -0.275, 0.05, false); return q; });
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    pon(h, bola(0.11), a.piel);
    // Hombreras cuadradas; la izquierda, partida
    for (let i = 0; i < (s > 0 ? 2 : 4); i++) pon(h, placa(0.05, 0.095, 0.29 + i * 0.012), i % 2 ? oscuro : a.torso, (0.1 + i * 0.022) * s, 0.05 - i * 0.085).rotation.z = 0.28 * s;
    pon(h, placa(0.06, 0.03, 0.32), b.oro, 0.075 * s, 0.11).rotation.z = 0.28 * s;
    pon(h, capsula(0.085, 0.14), a.piel, 0, -0.14);
    pon(c, capsula(0.078, 0.13), a.piel, 0, -0.08);
    pon(c, torno([[0.08, -0.24], [0.1, -0.2], [0.105, -0.06], [0.085, -0.03]]), oscuro);
    for (const y of [-0.08, -0.15, -0.21]) pon(c, aro(0.1, 0.012).rotateX(Math.PI / 2), b.oro, 0, y, 0, false);
    pon(c, bola(0.082, 1, 1.05, 0.9), a.piel, 0, -0.3);
    for (let i = -1; i <= 1; i++) pon(c, cono(0.018, 0.07, 6).rotateX(Math.PI), 0x1b1622, i * 0.035, -0.385, 0.03, false);
    // Pantalón ancho recogido y pies de demonio
    pon(m, torno([[0.001, -0.36], [0.14, -0.34], [0.155, -0.18], [0.12, 0.02], [0.001, 0.05]]), a.pantalon);
    pon(r, torno([[0.001, -0.28], [0.08, -0.27], [0.1, -0.08], [0.13, 0.01], [0.001, 0.05]]), a.botas);
    pon(r, placa(0.12, 0.2, 0.05), a.torso, 0, -0.12, 0.1);
    pon(r, bola(0.095, 0.95, 0.7, 1.55), a.piel, 0, -0.35, 0.05);
    for (let i = -1; i <= 1; i++) pon(r, cono(0.022, 0.08, 6).rotateX(Math.PI / 2), 0x1b1622, i * 0.05, -0.37, 0.2, false);
  }
  // Cabeza: cara roja, cuernos, melena y media máscara
  const c = p.cabeza;
  pon(c, torno([[0.001, 0], [0.09, 0.01], [0.175, 0.1], [0.205, 0.25], [0.19, 0.38], [0.1, 0.47], [0.001, 0.49]], 0.96), a.piel);
  const ojos = [-1, 1].map((s) => { const o = grupo(c, 0.08 * s, 0.26, 0.17); o.rotation.y = 0.35 * s; brilla(o, bola(0.05, 1.3, 0.75, 0.35), 0x140a14); brilla(o, bola(0.032, 1.3, 0.85, 0.5), a.ojos!, 0, 0, 0.008); brilla(o, bola(0.012, 0.6, 1.8, 0.6), 0x140a14, 0, 0, 0.026); pon(c, placa(0.13, 0.035, 0.05), a.pelo, 0.085 * s, 0.325, 0.18).rotation.z = 0.42 * s; return o; });
  pon(c, bola(0.036, 1, 0.8, 1), a.piel, 0, 0.19, 0.21);
  brilla(c, bola(0.07, 1.2, 0.35, 0.4), 0x3a0a14, 0, 0.1, 0.16);
  for (const s of [-1, 1]) pon(c, cono(0.02, 0.09, 6), 0xffffff, 0.055 * s, 0.13, 0.185, false);
  const media = mascaraRota(c, b, 0.215);
  media.position.set(0, 0.24, 0.0);
  const cuernos = [-1, 1].map((s) => { const g = grupo(c, 0.12 * s, 0.4, 0.09); g.rotation.set(0.25, 0, -0.5 * s); let q: THREE.Object3D = g; for (let i = 0; i < (s > 0 ? 4 : 2); i++) { const n = grupo(q, 0, i ? 0.085 : 0, 0); n.rotation.z = 0.22 * s; pon(n, cil(0.045 - i * 0.011, 0.055 - i * 0.011, 0.1, 10), i > 1 ? b.filo : b.cuerno, 0, 0.045); q = n; } if (s > 0) pon(grupo(q, 0, 0.09, 0), cono(0.018, 0.09, 8), b.filo, 0, 0.04); return g; });
  void cuernos;
  pon(c, bola(0.225, 0.98, 0.95, 0.95), a.pelo, 0, 0.35, -0.06);
  for (const s of [-1, 1]) pon(c, bola(0.055, 1, 3.2, 0.9), a.pelo, 0.19 * s, 0.18, 0.05).rotation.z = 0.12 * s;
  const melena = Array.from({ length: 7 }, (_, i) => { const x = (i - 3) / 3; let q: THREE.Object3D = grupo(c, x * 0.15, 0.4 - Math.abs(x) * 0.05, -0.17); const ns: THREE.Object3D[] = []; for (let k = 0; k < 4; k++) { const n = grupo(q, 0, k ? -0.2 : 0, 0); pon(n, k < 3 ? capsula(0.068 - k * 0.01, 0.17) : cono(0.045, 0.2, 7).rotateX(Math.PI), a.pelo, 0, -0.1); ns.push(n); q = n; } return ns; });
  // La espada
  const mano = grupo(p.codoD, 0, -0.31, 0.02);
  const arma = espadaViva(mano, b);
  const trapo = pon(p.codoI, bola(0.09, 1.2, 0.7, 1), 0xffffff, 0, -0.38, 0.03);
  let filo = 0;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Tajo;
    const ko = l.estado === 'ko';
    const v = Math.min(1, Math.abs(l.vx) / 6);
    if ((tr.lanza && tr.lanza.t < 0.26) || (tr.mil && tr.mil.t > 0.35 && tr.mil.t < Tajo.CLIC - 0.5)) raiz.visible = false;
    filo = suave(filo, tr.filo / 100, dt, 5);
    arma.crece(filo);
    arma.g.visible = !tr.suelta && !(tr.lanza && tr.lanza.t < 0.26);
    arma.mira(Math.sin(t * 1.7) * 0.8, Math.sin(t * 1.1) * 0.7, ko ? 0.1 : Math.sin(t * 1.9) > 0.96 ? 0.08 : 1);
    trapo.visible = celebra;
    ojos.forEach((o) => { o.scale.y = ko ? 0.1 : tr.guarda ? 0.35 : Math.sin(t * 1.4) > 0.98 ? 0.1 : 1; });
    melena.forEach((ns, i) => ns.forEach((n, k) => { n.rotation.set((k ? 0.03 : 0.12) + v * (k ? 0.12 : 0.55) + Math.sin(t * 2.4 - k * 0.8 + i * 0.5) * (0.05 + v * 0.07), 0, Math.sin(t * 1.6 + i - k * 0.6) * 0.04 + (k ? 0 : (i - 3) * 0.05)); }));
    faldon.forEach((q, i) => { q.rotation.x = -0.2 - v * 0.15 + Math.sin(t * 7 + i * 2) * 0.07 * v; });
    // `gira`: hacia dónde apunta la hoja de lado. 0 arriba, π/2 al frente, π abajo
    const apunta = (gira: number, h: number, codo: number) => { p.hombroD.rotation.set(h, 0, -0.12); p.codoD.rotation.set(codo, 0, 0); mano.rotation.set(gira - h - codo - p.torso.rotation.x, 0, 0); };
    const k = tr.combo;
    if (celebra) {
      p.torso.rotation.set(0.08, 0, 0);
      apunta(0.12 + Math.sin(t * 2) * 0.04, -1.05, -0.9);
      p.hombroI.rotation.set(-1.35 - Math.sin(t * 5) * 0.28, 0, -0.5); p.codoI.rotation.set(-0.75, 0, 0);
      p.cabeza.rotation.set(-0.05, -0.15, 0.22 + Math.sin(t * 2) * 0.06);
      arma.mira(-0.4, 0.3, 0.35 + Math.sin(t * 5) * 0.15);
    } else if (tr.luce) {
      // En la portada, bien a la vista
      apunta(0.1 + Math.sin(t * 1.5) * 0.04, -0.55, -1.25);
      p.hombroD.rotation.z = -0.75;
      mano.rotation.z = 0.95;
      p.hombroI.rotation.set(0.1, 0, 0.5); p.codoI.rotation.set(-1, 0, 0);
    } else if (tr.suelta) {
      if (l.estado === 'libre' && !l.bloqueando) { p.hombroD.rotation.set(-1.2, 0, 0.1); p.codoD.rotation.set(-1.3, 0, 0); p.hombroI.rotation.set(-0.9, 0, -0.1); p.codoI.rotation.set(-1.5, 0, 0); }
    } else if (k) {
      const n = Math.min(2, k.t < Tajo.TAJOS[1] - 0.03 ? 0 : k.t < Tajo.TAJOS[2] - 0.04 ? 1 : 2);
      const u = Math.min(1, Math.max(0, (k.t - [0, 0.14, 0.27][n]) / 0.14));
      const h = n === 1 ? -0.4 - u * 2.2 : -2.9 + u * 2.4;
      p.torso.rotation.x += n === 2 ? u * 0.3 : 0.05;
      apunta(Math.PI + h + (n === 1 ? -0.3 : 0.1), h, -0.05);
      p.hombroI.rotation.set(n === 2 ? h : 0.5, 0, n === 2 ? -0.35 : 0.5); p.codoI.rotation.set(-0.3, 0, 0);
      p.piernaD.rotation.set(-0.55, 0, 0); p.rodillaD.rotation.set(0.5, 0, 0); p.piernaI.rotation.set(0.5, 0, 0);
    } else if (tr.puas && tr.puas.t < 0.5) {
      p.torso.rotation.x += 0.35;
      apunta(Math.PI - 0.12, -1.1, -0.35);
      p.hombroI.rotation.set(-1.1, 0, -0.35); p.codoI.rotation.set(-0.4, 0, 0);
      p.piernaD.rotation.set(-0.8, 0, 0); p.rodillaD.rotation.set(1.1, 0, 0); p.piernaI.rotation.set(0.35, 0, 0); p.rodillaI.rotation.set(0.5, 0, 0);
    } else if (tr.guarda || (tr.mil && tr.mil.t >= Tajo.CLIC - 0.5)) {
      const saca = tr.guarda?.de && tr.guarda.c > 0.2;
      raiz.position.y -= saca ? 0.05 : 0.12;
      p.torso.rotation.x += saca ? 0.1 : 0.4;
      if (saca) { apunta(1.6, -1.5, -0.05); p.hombroI.rotation.set(0.7, 0, 0.7); p.codoI.rotation.set(-0.3, 0, 0); }
      else { apunta(4.45, 0.15, -0.75); p.hombroI.rotation.set(0.1, 0, 0.1); p.codoI.rotation.set(-0.9, 0, 0); arma.mira(0, 0, 0.15); }
      p.piernaD.rotation.set(-0.85, 0, 0); p.rodillaD.rotation.set(0.95, 0, 0); p.piernaI.rotation.set(0.45, 0, 0); p.rodillaI.rotation.set(0.45, 0, 0);
    } else if (l.bloqueando) {
      apunta(0.25, -1.25, -0.6);
      p.hombroI.rotation.set(-1.3, 0, -0.3); p.codoI.rotation.set(-0.7, 0, 0);
    } else if (!ko) {
      // La arrastra por detrás, y ella mira a todas partes
      apunta(4.25 + Math.sin(t * 2) * 0.04 - (l.enSuelo ? 0 : 0.5), 0.45, -0.25);
      if (l.estado === 'libre') { p.hombroI.rotation.set(0.15 - v * 0.5, 0, 0.3); p.codoI.rotation.set(-0.45, 0, 0); }
    }
  };
}

export const payasoDe = (a: Personaje['aspecto']): Payasada => ({ a: a.tinte![0], b: a.tinte![1], oro: a.tinte![2], rojo: a.tinte![3], diente: a.tinte![4], cara: a.piel, luz: a.ojos! });
/** Bufón larguirucho de rombos, con brazos de muelle y una sonrisa que le da la vuelta a la cabeza. */
function bufon({ a, p, raiz, pon }: Taller): Animar {
  const b = payasoDe(a);
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, z);
  const rombo = (x: number, y: number) => new THREE.OctahedronGeometry(1).scale(x, y, 0.02);
  // Torso flaco, con los rombos pegados alrededor
  const ancho = (y: number) => (y < 0.12 ? 0.125 : 0.125 + (y - 0.12) * 0.22);
  pon(p.torso, torno([[0.001, -0.1], [0.13, -0.08], [0.12, 0.08], [0.16, 0.3], [0.195, 0.44], [0.1, 0.55], [0.001, 0.56]], 0.82), a.torso);
  for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) {
    const an = ((i + (f % 2) * 0.5) * Math.PI) / 3;
    const y = 0.04 + f * 0.155;
    const m = pon(p.torso, rombo(0.062 + f * 0.012, 0.085), (i + f) % 3 ? oscuro : b.oro, Math.sin(an) * ancho(y + 0.03), y, Math.cos(an) * ancho(y + 0.03) * 0.84, false);
    m.rotation.y = an;
  }
  for (const y of [0.05, 0.19, 0.33]) pon(p.torso, bola(0.028), b.rojo, 0, y, ancho(y + 0.05) * 0.86 + 0.02);
  // Gola de picos, cada uno con su cascabel
  for (let i = 0; i < 9; i++) { const g = grupo(p.torso, 0, 0.53, 0); g.rotation.set(0, (i * Math.PI * 2) / 9, 0); const m = pon(g, cono(0.075, 0.24, 4).rotateX(Math.PI / 2 + 0.5).scale(1, 0.6, 1), i % 2 ? claro : b.rojo, 0, -0.03, 0.18); void m; pon(g, bola(0.026), b.oro, 0, -0.1, 0.3, false); }
  pon(p.cadera, bola(0.15, 1, 0.8, 0.88), a.pantalon, 0, -0.03);
  pon(p.cadera, aro(0.135, 0.025).rotateX(Math.PI / 2).scale(1, 1, 0.85), a.cinturon!, 0, 0.03);
  const faldon = Array.from({ length: 8 }, (_, i) => { const g = grupo(p.cadera, 0, 0, 0); g.rotation.y = (i * Math.PI) / 4; const q = grupo(g, 0, 0, 0.12); pon(q, cono(0.075, 0.26, 4).rotateX(Math.PI).scale(1, 1, 0.35), i % 2 ? a.torso : oscuro, 0, -0.12, 0.01); pon(q, bola(0.024), b.oro, 0, -0.26, 0.01, false); return q; });
  const muelles: THREE.Object3D[][] = [];
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    const [uno, dos] = s > 0 ? [a.torso, oscuro] : [oscuro, a.torso];
    // Manga abullonada y brazo de muelle
    pon(h, bola(0.12, 1, 0.95, 1), uno, 0.02 * s, 0.01);
    for (let i = 0; i < 5; i++) { const g = grupo(h); g.rotation.y = i * 1.257; pon(g, bola(0.03, 0.8, 3, 0.5), dos, 0, 0.01, 0.108, false); }
    const vueltas: THREE.Object3D[] = [];
    for (let i = 0; i < 6; i++) vueltas.push(pon(h, aro(0.055, 0.018).rotateX(Math.PI / 2 + 0.18), i % 2 ? b.oro : 0xc6cad8, 0, -0.1 - i * 0.034, 0, false));
    for (let i = 0; i < 6; i++) vueltas.push(pon(c, aro(0.053, 0.018).rotateX(Math.PI / 2 + 0.18), i % 2 ? b.oro : 0xc6cad8, 0, -0.01 - i * 0.034, 0, false));
    muelles.push(vueltas);
    pon(c, cil(0.06, 0.115, 0.11), b.rojo, 0, -0.24);
    pon(c, bola(0.075, 1, 1.1, 0.7), claro, 0, -0.33);
    for (let i = -1; i <= 1; i++) pon(c, capsula(0.02, 0.09), claro, i * 0.038, -0.42, 0.01).rotation.z = i * 0.18;
    // Piernas finas, una de cada color, y zapatos con punta enroscada
    pon(m, torno([[0.001, -0.37], [0.062, -0.35], [0.075, -0.15], [0.095, 0], [0.001, 0.05]]), dos);
    for (const y of [-0.08, -0.22]) for (const k of [-1, 1]) pon(m, rombo(0.045, 0.065), uno, 0, y, 0.078 * k, false);
    pon(r, torno([[0.001, -0.33], [0.045, -0.32], [0.06, -0.12], [0.068, 0], [0.001, 0.05]]), uno);
    pon(r, aro(0.062, 0.02).rotateX(Math.PI / 2), b.oro, 0, -0.27, 0, false);
    const pie = grupo(r, 0, -0.33, 0);
    pie.rotation.x = 0.75;
    pon(pie, bola(0.075, 0.9, 0.7, 1.9), a.botas, 0, -0.01, 0.07);
    pon(pie, aro(0.055, 0.026, Math.PI * 1.3).rotateY(Math.PI / 2), a.botas, 0, 0.05, 0.22);
    pon(pie, bola(0.035), b.luz, 0, 0.09, 0.19, false);
    pon(pie, new THREE.BoxGeometry(0.02, 0.05, 0.24), 0xdfe6f2, 0, -0.07, 0.09);
  }
  // Cabeza: la sonrisa le da la vuelta entera
  const c = p.cabeza;
  pon(c, bola(0.215, 0.92, 1.12, 0.95), a.piel, 0, 0.24);
  const boca = grupo(c, 0, 0.17, 0);
  boca.rotation.x = -0.24;
  pon(boca, torno([[0.196, -0.045], [0.212, -0.03], [0.212, 0.03], [0.196, 0.045]], 1.02), 0x1a0612, 0, 0, 0, false);
  for (let i = 0; i < 22; i++) { const g = grupo(boca); g.rotation.y = (i * Math.PI) / 11; for (const s of [-1, 1]) brilla(g, cono(0.027, 0.048, 4).rotateX(s > 0 ? Math.PI : 0), b.diente, 0, 0.02 * s, 0.214); }
  const ojos = [-1, 1].map((s) => { const o = grupo(c, 0.085 * s, 0.31, 0.175); o.rotation.y = 0.35 * s; brilla(o, bola(0.058, 0.9, 1.15, 0.35), 0x1a0612); brilla(o, bola(0.036, 0.9, 1.1, 0.5), b.luz, 0, 0, 0.008); brilla(o, bola(0.011), 0x1a0612, 0, 0, 0.026); for (const k of [-1, 1]) brilla(o, cono(0.02, 0.09, 4).rotateX(k > 0 ? 0 : Math.PI), b.rojo, 0, 0.1 * k, 0); return o; });
  pon(c, bola(0.042), b.rojo, 0, 0.25, 0.215);
  const sombrero = gorro(c, b);
  sombrero.g.position.y = 0.3;
  sombrero.g.scale.setScalar(0.205);
  void cajaSorpresa; void sonrisa;
  return (l, t, dt, celebra) => {
    const tr = l.truco as Bufon;
    const ko = l.estado === 'ko';
    const v = Math.min(1, Math.abs(l.vx) / 6);
    const andando = l.enSuelo && !ko;
    // De puntillas sobre su sombra
    if (andando && !tr.rueda) raiz.position.y += 0.13 + Math.abs(Math.sin(t * (2 + v * 7))) * 0.05;
    if (tr.cajas && tr.cajas.t > 0.16 && tr.cajas.t < 0.42) raiz.visible = false;
    if (tr.funcion && !tr.funcion.pillado && tr.funcion.t > 0.3) raiz.visible = false;
    sombrero.mueve(t, 1 + v);
    ojos.forEach((o, i) => { o.scale.y = ko ? 0.1 : Math.sin(t * 1.7 + i * 0.4) > 0.97 ? 0.1 : 1; });
    faldon.forEach((q, i) => { q.rotation.x = -0.35 - v * 0.2 + Math.sin(t * 6 + i) * 0.1 * (0.3 + v); });
    const mu = Math.sin(t * 9) * 0.12;
    muelles.forEach((q, k) => q.forEach((m, i) => { m.scale.setScalar(1 + Math.sin(t * 7 + i + k * 2) * 0.05); }));
    p.cabeza.rotation.z = ko ? 0 : Math.sin(t * 1.3) * 0.2;
    if (celebra) {
      // Reverencia
      const u = Math.min(1, tr.gana * 1.6) * (0.75 + Math.sin(t * 2.2) * 0.25);
      p.torso.rotation.x = u * 1.25;
      p.hombroD.rotation.set(-0.3, 0, -1.9); p.codoD.rotation.set(-0.35, 0, 0);
      p.hombroI.rotation.set(-0.9, 0, 0.1); p.codoI.rotation.set(-1.9, 0, 0);
      p.piernaD.rotation.set(-0.35, 0, 0); p.piernaI.rotation.set(0.4, 0, 0); p.rodillaI.rotation.set(0.5, 0, 0);
    } else if (tr.rueda) {
      raiz.rotation.x = tr.rueda.t * 27;
      raiz.position.y += 0.75;
      p.hombroD.rotation.set(-3, 0, -0.5); p.hombroI.rotation.set(-3, 0, 0.5); p.codoD.rotation.set(0, 0, 0); p.codoI.rotation.set(0, 0, 0);
      p.piernaD.rotation.set(-0.7, 0, 0); p.piernaI.rotation.set(0.7, 0, 0);
    } else if (tr.brazo) {
      p.hombroD.rotation.set(-1.57, 0, 0); p.codoD.rotation.set(0, 0, 0);
      p.hombroI.rotation.set(0.7, 0, 0.5); p.codoI.rotation.set(-1.1, 0, 0);
      p.torso.rotation.x += 0.12;
    } else if (tr.carta?.tipo === 0) {
      const u = tr.carta.t < 0.42 ? -2.9 : -2.9 + Math.min(1, (tr.carta.t - 0.42) / 0.13) * 1.9;
      p.hombroD.rotation.set(u, 0, 0.25); p.hombroI.rotation.set(u, 0, -0.25); p.codoD.rotation.set(0, 0, 0); p.codoI.rotation.set(0, 0, 0);
      p.torso.rotation.x += u > -2 ? 0.4 : -0.15;
    } else if (tr.carta?.tipo === 1) {
      p.hombroD.rotation.set(-3.05, 0, 0); p.codoD.rotation.set(0, 0, 0); p.hombroI.rotation.set(0.2, 0, 0.9);
      p.piernaD.rotation.set(-0.4 + Math.sin(t * 8) * 0.4, 0, 0); p.piernaI.rotation.set(-0.4 - Math.sin(t * 8) * 0.4, 0, 0);
    } else if (tr.carta) {
      p.hombroD.rotation.set(tr.carta.t < 0.2 ? -3.2 : -1.3, 0, 0); p.codoD.rotation.set(tr.carta.t < 0.2 ? -0.8 : 0, 0, 0);
    } else if (l.estado === 'libre' && !l.bloqueando) {
      // Los brazos le cuelgan en zigzag, como a un títere
      p.hombroD.rotation.set(-0.5 + mu - v * 0.4, 0, -0.75); p.codoD.rotation.set(-1.5 - mu * 2, 0, 0.3);
      p.hombroI.rotation.set(-0.5 - mu - v * 0.4, 0, 0.75); p.codoI.rotation.set(-1.5 + mu * 2, 0, -0.3);
    }
  };
}

export const realezaDe = (a: Personaje['aspecto']): Realeza => ({ abrigo: a.tinte![0], oro: a.tinte![1], luz: a.tinte![2], forro: a.tinte![3], punta: a.tinte![4], piel: a.piel, pelo: a.pelo, aura: a.aura ?? 0 });
/** Ciro: abrigo largo de rey, capa, corona flotante, melena al viento y el mando de oro. */
function ciro({ a, p, raiz, pon }: Taller): Animar {
  const b = realezaDe(a);
  const { claro, oscuro } = a.traje!;
  vaciar(p.cabeza, p.torso, p.cadera, p.piernaD, p.piernaI, p.rodillaD, p.rodillaI, p.hombroD, p.hombroI, p.codoD, p.codoI);
  const torno = (ps: number[][], z = 1) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 32).scale(1, 1, z);
  const placa = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  /** Lo que brilla: en la skin Leyenda va cambiando de color. */
  const luces: THREE.Mesh[] = [];
  const luce = (padre: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, o = 1) => { const m = brilla(padre, geo, b.luz, x, y, z, o); luces.push(m); return m; };
  // Torso atlético: chaleco oscuro, abrigo abierto con solapas y ribetes de oro
  pon(p.torso, torno([[0.001, -0.08], [0.165, -0.06], [0.16, 0.08], [0.215, 0.28], [0.24, 0.42], [0.13, 0.54], [0.001, 0.56]], 0.74), a.torso);
  pon(p.torso, new THREE.SphereGeometry(1, 20, 16, Math.PI * 0.3, Math.PI * 0.4).scale(0.19, 0.33, 0.188), oscuro, 0, 0.24, 0.004, false);
  for (const s of [-1, 1]) {
    const sol = pon(p.torso, placa(0.06, 0.35, 0.02), claro, 0.112 * s, 0.32, 0.15); sol.rotation.set(0.04, 0.5 * s, -0.24 * s);
    const rib = pon(p.torso, placa(0.014, 0.4, 0.026), b.oro, 0.08 * s, 0.29, 0.166, false); rib.rotation.set(0.04, 0.5 * s, -0.24 * s);
    for (let i = 0; i < 3; i++) pon(p.torso, bola(0.014), b.oro, 0.035 * s, 0.05 + i * 0.075, 0.176 + i * 0.008, false);
    // Cuello alto
    const cu = pon(p.torso, placa(0.13, 0.13, 0.025), a.torso, 0.085 * s, 0.58, 0.05); cu.rotation.set(-0.15, 0.75 * s, -0.25 * s);
    pon(p.torso, placa(0.135, 0.02, 0.032), b.oro, 0.088 * s, 0.64, 0.05, false).rotation.set(-0.15, 0.75 * s, -0.25 * s);
  }
  pon(p.torso, cil(0.062, 0.07, 0.13), a.piel, 0, 0.575);
  // Joya del pecho
  pon(p.torso, aro(0.05, 0.013), b.oro, 0, 0.4, 0.19);
  const joya = luce(p.torso, new THREE.OctahedronGeometry(0.042).scale(0.9, 1.25, 0.6), 0, 0.4, 0.195);
  // Cinturón, faja y faldones largos del abrigo
  pon(p.cadera, bola(0.17, 1, 0.75, 0.85), a.pantalon, 0, -0.04);
  pon(p.cadera, aro(0.165, 0.032).rotateX(Math.PI / 2).scale(1, 1, 0.8), a.cinturon!, 0, 0.03);
  luce(p.cadera, new THREE.OctahedronGeometry(0.036), 0, 0.03, 0.165);
  const faldones = [-1.15, -1.75, -2.4, 1.15, 1.75, 2.4].map((an) => {
    const g = grupo(p.cadera, Math.sin(an) * 0.17, 0, Math.cos(an) * 0.14);
    g.rotation.y = an;
    const q = grupo(g);
    const f = new THREE.Shape(); f.moveTo(-0.075, 0); f.lineTo(0.075, 0); f.lineTo(0.12, -0.5); f.lineTo(0, -0.6); f.lineTo(-0.12, -0.5);
    pon(q, new THREE.ExtrudeGeometry(f, { depth: 0.018, bevelEnabled: false }), a.torso);
    pon(q, new THREE.ShapeGeometry(f), b.forro, 0, 0, -0.004, false).rotation.y = Math.PI;
    for (const s of [-1, 1]) pon(q, placa(0.02, 0.14, 0.026), b.oro, 0.058 * s, -0.55, 0.01, false).rotation.z = -0.88 * s;
    return { q, an };
  });
  for (const [lado, s] of LADOS) {
    const [h, c, m, r] = [p[`hombro${lado}`], p[`codo${lado}`], p[`pierna${lado}`], p[`rodilla${lado}`]];
    // Hombreras de oro en capas
    pon(h, bola(0.1), a.torso);
    for (let i = 0; i < 3; i++) pon(h, new THREE.SphereGeometry(0.135 - i * 0.008, 18, 8, 0, Math.PI * 2, 0, 1.1).scale(1.05, 0.75, 1.05), i % 2 ? claro : b.oro, (0.01 + i * 0.02) * s, 0.055 - i * 0.045).rotation.z = -0.35 * s;
    luce(h, new THREE.OctahedronGeometry(0.035), 0.05 * s, 0.16, 0);
    pon(h, capsula(0.07, 0.15), a.torso, 0, -0.13);
    pon(c, capsula(0.062, 0.1), a.torso, 0, -0.06);
    pon(c, torno([[0.07, -0.25], [0.105, -0.13], [0.11, -0.1], [0.08, -0.09]]), claro);
    pon(c, aro(0.103, 0.014).rotateX(Math.PI / 2), b.oro, 0, -0.115, 0, false);
    luce(c, placa(0.018, 0.1, 0.012), 0, -0.18, 0.088);
    pon(c, bola(0.065, 0.9, 1.1, 0.85), oscuro, 0, -0.3);
    for (let i = -1; i <= 1; i++) pon(c, capsula(0.019, 0.05), oscuro, i * 0.032, -0.365, 0.01, false);
    pon(m, torno([[0.001, -0.37], [0.072, -0.35], [0.09, -0.15], [0.11, 0], [0.001, 0.05]]), a.pantalon);
    pon(m, placa(0.012, 0.3, 0.02), b.oro, 0.095 * s, -0.17, 0, false);
    // Botas altas con vuelta de oro y suela de luz
    pon(r, torno([[0.001, -0.35], [0.07, -0.34], [0.075, -0.2], [0.1, -0.02], [0.085, 0.02], [0.001, 0.04]]), a.botas);
    pon(r, aro(0.1, 0.017).rotateX(Math.PI / 2), b.oro, 0, -0.015, 0, false);
    pon(r, new THREE.OctahedronGeometry(0.07).scale(0.8, 1.2, 0.5), b.oro, 0, 0.01, 0.1);
    pon(r, bola(0.08, 0.9, 0.7, 1.65), a.botas, 0, -0.35, 0.05);
    luce(r, bola(0.08, 0.95, 0.25, 1.7), 0, -0.405, 0.05);
  }
  // Cara
  const c = p.cabeza;
  pon(c, torno([[0.001, 0.02], [0.045, 0.025], [0.11, 0.08], [0.17, 0.17], [0.192, 0.28], [0.18, 0.38], [0.11, 0.46], [0.001, 0.48]], 0.97), a.piel);
  for (const s of [-1, 1]) { pon(c, bola(0.038, 0.55, 1.1, 0.8), a.piel, 0.19 * s, 0.22, -0.01); luce(c, new THREE.OctahedronGeometry(0.018), 0.2 * s, 0.165, 0.005); }
  const ojos = [-1, 1].map((s) => {
    const o = grupo(c, 0.076 * s, 0.232, 0.156);
    o.rotation.y = 0.4 * s;
    brilla(o, bola(0.047, 0.95, 1.12, 0.3), 0xffffff);
    const i = grupo(o);
    brilla(i, bola(0.034, 0.92, 1.22, 0.35), 0x1a1430, 0, -0.002, 0.007);
    const iris = brilla(i, bola(0.029, 0.9, 1.2, 0.4), a.ojos!, 0, -0.004, 0.01);
    brilla(i, bola(0.014, 0.8, 1.3, 0.5), 0x140f24, 0, 0, 0.017);
    brilla(i, bola(0.011), 0xffffff, 0.011, 0.018, 0.021);
    brilla(i, bola(0.006), 0xffffff, -0.01, -0.017, 0.02);
    // Pestaña gruesa y ceja decidida
    const pe = brilla(o, capsula(0.0085, 0.082).rotateZ(Math.PI / 2), 0x140f24, 0, 0.049, 0.008); pe.rotation.z = 0.16 * s;
    const ce = pon(c, capsula(0.0125, 0.085).rotateZ(Math.PI / 2), b.aura === 2 || b.aura >= 5 ? 0x8a8fa8 : a.pelo, 0.08 * s, 0.312, 0.172, false); ce.rotation.set(0, 0.35 * s, 0.24 * s);
    return { o, i, iris };
  });
  pon(c, cono(0.017, 0.045, 6).rotateX(0.5), a.piel, 0, 0.172, 0.187, false);
  const boca = brilla(c, aro(0.036, 0.0065, Math.PI * 0.72), 0x8a2f3a, 0.012, 0.128, 0.166); boca.rotation.z = Math.PI * 1.17;
  for (const s of [-1, 1]) brilla(c, bola(0.022, 1.3, 0.6, 0.3), 0xff8a7a, 0.108 * s, 0.17, 0.142, 0.35);
  // Pelo: mechones curvos en capas, con las puntas de otro color
  pon(c, bola(0.208, 1, 0.98, 1), a.pelo, 0, 0.32, -0.03);
  const pelos: { g: THREE.Object3D; f: number }[] = [];
  type P3 = [number, number, number];
  /** Mechón que sale de `de`, pasa cerca de `por` y acaba en punta en `a`; el último trozo, de otro color. */
  const mechon = (de: P3, por: P3, a: P3, gordo: number) => {
    const [A, B, C] = [de, por, a].map((q) => new THREE.Vector3(...q));
    const g = grupo(c, ...de);
    const tira = (t0: number, t1: number, extra: number) => {
      const [N, M] = [9, 9];
      const pos: number[] = [];
      const idx: number[] = [];
      const eje = new THREE.Vector3();
      const fuera = new THREE.Vector3();
      const lado = new THREE.Vector3();
      for (let k = 0; k <= N; k++) {
        const t = t0 + ((t1 - t0) * k) / N;
        const u = 1 - t;
        const q = new THREE.Vector3().addScaledVector(A, u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t);
        eje.set(0, 0, 0).addScaledVector(B, 2 * u).addScaledVector(A, -2 * u).addScaledVector(C, 2 * t).addScaledVector(B, -2 * t).normalize();
        // Aplastado contra la cabeza
        fuera.set(q.x, q.y - 0.28, q.z + 0.03);
        fuera.addScaledVector(eje, -fuera.dot(eje)).normalize();
        lado.crossVectors(eje, fuera);
        const r = gordo * 1.3 * Math.pow(Math.max(0, 1 - t), 0.62) * (0.72 + Math.sin(Math.min(1, t * 1.7) * Math.PI) * 0.36) + extra * (t < 0.99 ? 1 : 0);
        for (let m = 0; m < M; m++) { const an = (m / M) * Math.PI * 2; pos.push(q.x - A.x + lado.x * Math.cos(an) * r + fuera.x * Math.sin(an) * r * 0.45, q.y - A.y + lado.y * Math.cos(an) * r + fuera.y * Math.sin(an) * r * 0.45, q.z - A.z + lado.z * Math.cos(an) * r + fuera.z * Math.sin(an) * r * 0.45); }
        if (k) for (let m = 0; m < M; m++) { const [x, y] = [(k - 1) * M + m, (k - 1) * M + ((m + 1) % M)]; idx.push(x, x + M, y, y, x + M, y + M); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };
    pon(g, tira(0, 1, 0), a_pelo);
    pon(g, tira(0.7, 1, 0.003), b.punta, 0, 0, 0, false);
    pelos.push({ g, f: pelos.length });
  };
  const a_pelo = a.pelo;
  // Flequillo de lado, con la raya a la izquierda
  mechon([0.05, 0.5, 0.08], [0.16, 0.49, 0.2], [0.185, 0.225, 0.13], 0.062);
  mechon([0.04, 0.51, 0.1], [0.1, 0.48, 0.27], [0.115, 0.285, 0.205], 0.058);
  mechon([0.03, 0.51, 0.1], [-0.01, 0.5, 0.3], [0.03, 0.265, 0.232], 0.066);
  mechon([0.02, 0.51, 0.1], [-0.1, 0.5, 0.28], [-0.06, 0.28, 0.225], 0.07);
  mechon([0.0, 0.51, 0.08], [-0.2, 0.49, 0.2], [-0.15, 0.25, 0.175], 0.068);
  mechon([-0.03, 0.5, 0.04], [-0.27, 0.46, 0.1], [-0.215, 0.2, 0.105], 0.066);
  for (const s of [-1, 1]) {
    // Patillas y mechones que abren hacia los lados
    mechon([0.15 * s, 0.4, 0.06], [0.23 * s, 0.3, 0.09], [0.178 * s, 0.09, 0.1], 0.04);
    mechon([0.1 * s, 0.48, -0.02], [0.28 * s, 0.56, -0.04], [0.39 * s, 0.43, -0.09], 0.08);
    mechon([0.13 * s, 0.42, -0.05], [0.31 * s, 0.42, -0.08], [0.38 * s, 0.25, -0.14], 0.08);
    mechon([0.14 * s, 0.32, -0.08], [0.27 * s, 0.24, -0.12], [0.3 * s, 0.07, -0.17], 0.07);
    mechon([0.07 * s, 0.5, -0.06], [0.2 * s, 0.62, -0.17], [0.27 * s, 0.56, -0.33], 0.08);
    mechon([0.08 * s, 0.42, -0.14], [0.18 * s, 0.44, -0.3], [0.2 * s, 0.32, -0.42], 0.085);
    mechon([0.08 * s, 0.3, -0.17], [0.14 * s, 0.24, -0.29], [0.13 * s, 0.08, -0.36], 0.08);
    mechon([0.06 * s, 0.2, -0.17], [0.08 * s, 0.1, -0.23], [0.06 * s, -0.03, -0.24], 0.07);
  }
  mechon([0, 0.5, -0.08], [0, 0.6, -0.24], [0.02, 0.48, -0.43], 0.085);
  mechon([0, 0.36, -0.18], [0, 0.32, -0.36], [-0.02, 0.16, -0.41], 0.085);
  const corona = grupo(c, 0.02, 0.63, -0.03);
  coronaReal(corona, b).scale.setScalar(0.86);
  c.scale.setScalar(1.17);
  // Capa
  const capa = capaViva(p.torso, { capa: b.abrigo, forro: b.forro, oro: b.oro, luna: b.luz, piel: a.piel, ojo: b.luz }, 1.28);
  capa.g.position.set(0, 0.5, -0.02);
  capa.g.scale.set(0.86, 1, 0.8);
  // Mando: a la espalda, o en la mano al pegar
  const espalda = grupo(p.torso, 0, 0.3, -0.36);
  espalda.rotation.set(0.08, Math.PI, 0.5);
  mandoDorado(espalda, b).scale.setScalar(0.62);
  const mano = grupo(p.codoD, 0, -0.34, 0);
  const enMano = mandoDorado(mano, b);
  enMano.scale.setScalar(0.95);
  enMano.rotation.set(0, Math.PI / 2, Math.PI / 2);
  enMano.position.y = -0.55;
  // Los cuatro botones giran a su alrededor
  const botones = BOTONES.map((color, i) => { const g = grupo(raiz); brilla(g, i < 2 ? bola(0.055) : new THREE.OctahedronGeometry(0.07), color); brilla(g, bola(0.095), color, 0, 0, 0, 0.25); return g; });
  // Alas de luz: solo las mejores skins
  const alas = b.aura >= 1 ? [-1, 1].map((s) => { const g = grupo(p.torso, 0.1 * s, 0.42, -0.24); return { s, g, ps: Array.from({ length: 5 }, (_, i) => { const q = grupo(g); const f = new THREE.Shape(); const l = 0.95 - i * 0.13; f.moveTo(0, 0); f.quadraticCurveTo(0.12, l * 0.5, 0, l); f.quadraticCurveTo(-0.07, l * 0.4, 0, 0); luce(q, new THREE.ShapeGeometry(f), 0, 0.12, 0, 0.62).material = Object.assign(luz(b.luz, 0.62), { side: THREE.DoubleSide, depthWrite: false }); brilla(q, new THREE.ShapeGeometry(f).scale(0.4, 0.8, 1), 0xffffff, 0, 0.16, 0.008, 0.85); return q; }) }; }) : [];
  // Aura: cada skin suelta lo suyo
  const formaAura = () => (b.aura === 4 ? cono(0.045, 0.16, 6) : b.aura === 5 ? new THREE.OctahedronGeometry(0.045).scale(0.6, 1.5, 0.6) : b.aura === 1 ? bola(0.06) : new THREE.OctahedronGeometry(0.035));
  const chispas = Array.from({ length: b.aura ? 26 : 12 }, (_, i) => { const m = brilla(raiz, formaAura(), [b.luz, b.oro, b.punta][i % 3], 0, 0, 0, b.aura === 1 ? 0.6 : 0.9); if (b.aura === 6) luces.push(m); return m; });
  // Galaxia: estrellas en la capa. Luz Divina: aureola
  const estrellas = b.aura === 3 ? Array.from({ length: 34 }, (_, i) => { const k = 0.2 + ((i * 0.618) % 1) * 0.75; const an = Math.PI + (((i * 0.381) % 1) - 0.5) * 3.6; const r = 0.215 + k * 0.24 + k * k * 0.12; const m = brilla(capa.g, new THREE.OctahedronGeometry(0.012 + (i % 4) * 0.006), i % 3 ? 0xffffff : b.luz, Math.sin(an) * r * 1.07, -k * 1.28, Math.cos(an) * r * 1.07); return { m, k, z: m.position.z }; }) : [];
  if (b.aura === 2) { const h = grupo(c, 0, 0.3, -0.24); luce(h, aro(0.36, 0.014)); for (let i = 0; i < 16; i++) { const g = grupo(h); g.rotation.z = (i * Math.PI) / 8; luce(g, cono(0.016, i % 2 ? 0.1 : 0.2, 4), 0, 0.42 + (i % 2 ? 0 : 0.05)); } }
  const color = new THREE.Color();
  void joya;
  return (l, t, dt, celebra) => {
    void dt;
    const tr = l.truco as Ciro;
    const ko = l.estado === 'ko';
    const v = Math.min(1, Math.abs(l.vx) / 6);
    const golpe = tr.mandoble;
    mano.visible = golpe !== null;
    espalda.visible = golpe === null;
    corona.position.y = 0.635 + Math.sin(t * 2) * 0.022;
    corona.rotation.set(-0.12, Math.sin(t * 0.7) * 0.25, 0.1 + Math.sin(t * 1.4) * 0.05);
    pelos.forEach(({ g, f }) => { g.rotation.set(Math.sin(t * 2.6 + f * 0.7) * (0.02 + v * 0.05) - (f > 5 ? v * 0.12 : 0), 0, Math.sin(t * 2.1 + f) * (0.02 + v * 0.03)); });
    ojos.forEach(({ o, i }) => { o.scale.y = ko ? 0.12 : Math.sin(t * 1.3) > 0.985 ? 0.12 : 1; i.position.x = Math.sin(t * 0.6) * 0.006; });
    faldones.forEach(({ q, an }, i) => { q.rotation.x = -0.12 - v * (Math.abs(an) > 1.4 ? 0.65 : 0.25) + Math.sin(t * 3.4 + i) * (0.04 + v * 0.08); });
    capa.mueve(t, 0.18 + v * 0.75, 0.1 + v * 0.1);
    const corre = 0.18 + v * 0.75;
    estrellas.forEach(({ m, k, z }, i) => { m.position.z = z - corre * k * k * 0.75; m.scale.setScalar(0.6 + Math.abs(Math.sin(t * 2 + i * 1.3)) * 0.9); });
    if (b.aura === 6) luces.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.copy(color.setHSL((t * 0.22 + i * 0.045) % 1, 1, 0.62)));
    botones.forEach((g, i) => { const an = t * 1.5 + (i * Math.PI) / 2; g.visible = !ko; g.position.set(Math.cos(an) * 0.78, 1.15 + Math.sin(t * 2 + i) * 0.12, Math.sin(an) * 0.55); g.rotation.y = t * 3; });
    alas.forEach(({ s, g, ps }) => { g.visible = !ko; ps.forEach((q, i) => { q.rotation.set(-0.12, 0, -s * (0.55 + i * 0.36 + Math.sin(t * 2.4 - i * 0.3) * 0.09 + (l.enSuelo ? 0 : 0.2))); }); });
    chispas.forEach((m, i) => {
      const u = (t * (b.aura === 4 ? 0.9 : 0.42) + i * 0.618) % 1;
      const an = i * 2.4 + t * (b.aura === 1 ? 1.4 : 0.5);
      const r = 0.42 + (i % 4) * 0.09;
      const y = b.aura === 5 || b.aura === 2 ? 2 - u * 1.9 : u * (b.aura === 1 ? 1.1 : 2);
      m.position.set(Math.cos(an) * r, y, Math.sin(an) * r * 0.8);
      m.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI)) * (1 + (i % 3) * 0.25));
      m.rotation.y = t * 3 + i;
      m.visible = !ko;
    });
    const f = tr.todos;
    if (tr.over && tr.over.t < 0.95) { raiz.rotation.x = -Math.min(1.45, tr.over.t * 6); raiz.position.y += 0.12; } else if (tr.over) {
      p.hombroD.rotation.set(-2.9, 0, -0.2); p.codoD.rotation.set(0, 0, 0); p.hombroI.rotation.set(0.3, 0, 0.6); p.codoI.rotation.set(-0.3, 0, 0);
    } else if (celebra) {
      // En su trono, con una pierna cruzada
      raiz.position.y += 0.44; raiz.position.z -= 0.35;
      p.piernaD.rotation.set(-1.5, 0, 0.05); p.rodillaD.rotation.set(1.45, 0, 0);
      p.piernaI.rotation.set(-1.75, -0.35, 0); p.rodillaI.rotation.set(0.6, 0, 0);
      p.hombroD.rotation.set(-0.55, 0, -0.45); p.codoD.rotation.set(-1, 0, 0);
      p.hombroI.rotation.set(-0.75, 0, 0.45); p.codoI.rotation.set(-1.9, 0, -0.35);
      p.cabeza.rotation.set(0, 0, -0.12); p.torso.rotation.set(-0.08, 0, 0);
      espalda.visible = false; faldones.forEach(({ q }) => { q.rotation.x = 0; });
      capa.g.visible = false;
    } else if (golpe) {
      const u = Math.min(1, golpe.t / 0.13);
      p.hombroD.rotation.set(-3 + u * 2.3, 0, 0.15 - u * 0.2); p.codoD.rotation.set(-0.15, 0, 0);
      p.hombroI.rotation.set(0.6, 0, 0.5); p.codoI.rotation.set(-0.8, 0, 0);
      p.torso.rotation.x += u * 0.25;
    } else if (tr.pisoton && tr.pisoton.t < 0.4) {
      const sube = tr.pisoton.t < 0.14;
      p.piernaD.rotation.set(sube ? -1.6 : -0.35, 0, 0); p.rodillaD.rotation.set(sube ? 1.5 : 0.35, 0, 0);
      p.hombroD.rotation.set(sube ? -2.4 : 0.5, 0, -0.6); p.hombroI.rotation.set(sube ? -2.4 : 0.5, 0, 0.6);
    } else if (f) {
      raiz.position.y += Math.min(1, f.t * 1.5) * 0.35 + Math.sin(t * 3) * 0.04;
      const senala = f.t < Ciro.PASAN;
      p.hombroD.rotation.set(senala ? -1.6 : -2.7 + Math.max(0, f.t - Ciro.LANZA) * 1.5, 0, 0); p.codoD.rotation.set(0, 0, 0);
      p.hombroI.rotation.set(0.35, 0, 0.7); p.codoI.rotation.set(-0.5, 0, 0);
    } else if (l.estado === 'libre' && !l.bloqueando && l.enSuelo && v < 0.15) {
      // Quieto: tranquilo, una mano en la cadera
      p.hombroD.rotation.set(0.05, 0, -0.16 + Math.sin(t * 1.8) * 0.02); p.codoD.rotation.set(-0.22, 0, 0);
      p.hombroI.rotation.set(0.3, 0, 0.72); p.codoI.rotation.set(-0.5, 0, -1.25);
    }
    if (!celebra) capa.g.visible = true;
  };
}

const TRAJES: Record<IdTruco, (t: Taller) => Animar> = { carrete, tramoya, polo, zarza, jaque, tiriton, remiendo, vidriera, pliegue, cirio, azogue, calambre, antifaz, eclipse, pesadilla, error: roto, bestia, jefe, dragon, golem, arana, mimico, enterrador, tresmuertes, cuervo, viboras, kraken, caido, sinsol, tajo, bufon, ciro };
export const vestir = (id: IdTruco, taller: Taller) => TRAJES[id](taller);

/** Figurita de un metro con los colores de cada uno: para fotos y para la estampida. */
export function figurita(f: Personaje) {
  const a = f.aspecto;
  const t = a.tinte;
  const g = new THREE.Group();
  const pon = (padre: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x: number, y: number, z = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.add(new THREE.Mesh(geo, tinta));
    padre.add(m);
    return m;
  };
  pon(g, new THREE.CapsuleGeometry(0.15 * a.corpulencia, 0.18, 4, 12), a.torso, 0, 0.42);
  pon(g, new THREE.SphereGeometry(0.2, 16, 12), t?.[0] ?? a.mascara?.color ?? a.piel, 0, 0.78);
  if (t) pon(g, new THREE.ConeGeometry(0.09, 0.22, 10), t[1], 0, 1.03);
  if (a.peinado !== 'calvo') pon(g, new THREE.SphereGeometry(0.215, 16, 8, 0, Math.PI * 2, 0, 1.45), a.pelo, 0, 0.81, -0.02);
  const ojos = new THREE.MeshBasicMaterial({ color: a.animal === 'punto' ? 0xffffff : 0x14101c });
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), ojos);
    o.position.set(0.07 * s, 0.78, 0.19);
    g.add(o);
  }
  const patas = [-1, 1].map((s) => {
    const q = new THREE.Group();
    q.position.set(0.075 * s, 0.26, 0);
    g.add(q);
    pon(q, new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), a.pantalon, 0, -0.1);
    pon(q, new THREE.SphereGeometry(0.07, 10, 8).scale(1, 0.7, 1.4), a.botas, 0, -0.22, 0.03);
    return q;
  });
  const brazos = [-1, 1].map((s) => {
    const q = new THREE.Group();
    q.position.set(0.19 * s * a.corpulencia, 0.54, 0);
    g.add(q);
    pon(q, new THREE.CapsuleGeometry(0.045, 0.14, 4, 8), a.mangas ?? a.torso, 0, -0.1);
    return q;
  });
  return { g, patas, brazos };
}
