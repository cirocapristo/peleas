/**
 * Físicas de adorno, en un mundo de Rapier aparte: objetos que se empujan y cuerpos que caen
 * de verdad al quedar K.O. No tocan las reglas del combate: ni quitan vida ni cortan el paso.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import RAPIER from '@dimforge/rapier2d-compat';
import { ATAQUES, PASO, type Luchador } from './combate';
import type { Mapa } from './mapas';
import { dibujo } from './muneco';

/** Quién choca con quién: 16 bits de grupo y 16 de filtro. */
const grupo = (soy: number, choco: number) => (soy << 16) | choco;
const FIJO = 1;
const OBJETO = 2;
const CUERPO = 4;
const EMPUJE = 8;

type Tipo = 'caja' | 'barril' | 'rueda' | 'balon' | 'cubo';
const OBJETOS: Record<string, [Tipo, number][]> = {
  azotea: [['caja', -9.5], ['caja', -8.8], ['cubo', -1.2], ['balon', 1.5], ['caja', 9.4], ['cubo', 11]],
  solar: [['rueda', -10], ['rueda', -5.5], ['balon', 0], ['balon', 5.8], ['caja', 8.5], ['caja', 9.3], ['cubo', -12]],
  obra: [['cubo', -12], ['barril', -8.5], ['caja', -1], ['caja', 1], ['cubo', 8.6], ['barril', 13]],
  puerto: [['barril', -11], ['barril', -5.8], ['caja', 0], ['balon', 1.6], ['barril', 10], ['caja', 11.2]],
};

export type Angulos = Record<'cabeza' | 'hombroD' | 'hombroI' | 'codoD' | 'codoI' | 'piernaD' | 'piernaI' | 'rodillaD' | 'rodillaI', number>;
/** Cómo ha quedado el cuerpo: dónde está la cadera, cuánto ha girado y cada articulación. */
export interface Trapo { x: number; y: number; giro: number; mira: number; angulos: Angulos }

/** Articulación: de qué cuelga, dónde, cuánto mide, grosor y límites del giro. */
const HUESOS: [keyof Angulos, keyof Angulos | null, number, number, number, number, number][] = [
  ['cabeza', null, 0.64, -0.3, 0.24, -0.5, 0.6],
  ['hombroD', null, 0.54, 0.28, 0.08, -2.9, 1], ['hombroI', null, 0.54, 0.28, 0.08, -2.9, 1],
  ['codoD', 'hombroD', -0.28, 0.33, 0.07, -2.2, 0], ['codoI', 'hombroI', -0.28, 0.33, 0.07, -2.2, 0],
  ['piernaD', null, -0.06, 0.35, 0.1, -1.8, 0.7], ['piernaI', null, -0.06, 0.35, 0.1, -1.8, 0.7],
  ['rodillaD', 'piernaD', -0.35, 0.36, 0.08, 0, 2.2], ['rodillaI', 'piernaI', -0.35, 0.36, 0.08, 0, 2.2],
];

interface Monigote { mira: number; tronco: RAPIER.RigidBody; huesos: Map<keyof Angulos, { cuerpo: RAPIER.RigidBody; padre: RAPIER.RigidBody }> }

export class Fisicas {
  readonly malla = new THREE.Group();
  private mundo = new RAPIER.World({ x: 0, y: -24 });
  private objetos: { cuerpo: RAPIER.RigidBody; malla: THREE.Object3D; x: number; alto: number }[] = [];
  private empujes: RAPIER.RigidBody[];
  private monigotes: (Monigote | null)[];
  private yaPego: boolean[];

  constructor(private mapa: Mapa, luchadores: Luchador[]) {
    this.mundo.timestep = PASO;
    this.mundo.numSolverIterations = 8;
    const fijo = (x: number, y: number, mx: number, my: number) =>
      this.mundo.createCollider(RAPIER.ColliderDesc.cuboid(mx, my).setTranslation(x, y).setFriction(0.8).setCollisionGroups(grupo(FIJO, 0xffff)));
    fijo(0, -1, mapa.limite + 3, 1);
    for (const s of [-1, 1]) fijo(s * (mapa.limite + 1), 12, 1, 14);
    for (const p of mapa.plataformas) fijo(p.x, p.y - 0.15, p.ancho / 2, 0.15);
    this.empujes = luchadores.map((l) => {
      const cuerpo = this.mundo.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(l.x, l.y + 0.9));
      this.mundo.createCollider(RAPIER.ColliderDesc.capsule(0.5, 0.3).setFriction(0.1).setCollisionGroups(grupo(EMPUJE, OBJETO)), cuerpo);
      return cuerpo;
    });
    this.monigotes = luchadores.map(() => null);
    this.yaPego = luchadores.map(() => false);
    for (const [tipo, x] of mapa.objetos ?? OBJETOS[mapa.id]) this.crearObjeto(tipo, x);
  }

  private crearObjeto(tipo: Tipo, x: number) {
    const malla = new THREE.Group();
    const pon = (geo: THREE.BufferGeometry, color: number, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, dibujo(color));
      m.position.set(0, y, z);
      m.castShadow = m.receiveShadow = true;
      malla.add(m);
      return m;
    };
    let forma: RAPIER.ColliderDesc;
    let alto = 0.4;
    let peso = 0.5;
    if (tipo === 'caja') {
      forma = RAPIER.ColliderDesc.cuboid(0.36, 0.33);
      pon(new RoundedBoxGeometry(0.72, 0.66, 0.7, 2, 0.02), 0xc49a63);
      pon(new RoundedBoxGeometry(0.14, 0.675, 0.715, 1, 0.01), 0xe6cf9c);
    } else if (tipo === 'barril') {
      forma = RAPIER.ColliderDesc.cuboid(0.33, 0.45);
      alto = 0.5;
      peso = 0.9;
      const perfil = [[0, -0.45], [0.28, -0.45], [0.34, 0], [0.28, 0.45], [0, 0.45]].map(([a, b]) => new THREE.Vector2(a, b));
      pon(new THREE.LatheGeometry(perfil, 24), 0x8a5a34);
      for (const y of [-0.27, 0.27]) pon(new THREE.CylinderGeometry(0.325, 0.325, 0.06, 24), 0x59606c, y);
    } else if (tipo === 'rueda') {
      forma = RAPIER.ColliderDesc.ball(0.45);
      alto = 0.5;
      pon(new THREE.TorusGeometry(0.31, 0.14, 12, 28), 0x2f2f38);
      pon(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 20).rotateX(Math.PI / 2), 0x9aa3ad);
    } else if (tipo === 'balon') {
      forma = RAPIER.ColliderDesc.ball(0.27).setRestitution(0.75);
      alto = 0.3;
      peso = 0.25;
      pon(new THREE.SphereGeometry(0.27, 24, 18), 0xe8743b);
      pon(new THREE.TorusGeometry(0.268, 0.012, 6, 32), 0x3a2430);
      pon(new THREE.TorusGeometry(0.268, 0.012, 6, 32).rotateY(Math.PI / 2), 0x3a2430);
    } else {
      forma = RAPIER.ColliderDesc.cuboid(0.22, 0.23);
      alto = 0.25;
      peso = 0.35;
      pon(new THREE.CylinderGeometry(0.25, 0.19, 0.46, 20), 0x4f8fb0);
      pon(new THREE.TorusGeometry(0.25, 0.022, 8, 24).rotateX(Math.PI / 2), 0xd5dae2, 0.23);
    }
    const cuerpo = this.mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, alto).setLinearDamping(0.25).setAngularDamping(0.6));
    this.mundo.createCollider(forma.setDensity(peso).setFriction(0.6).setCollisionGroups(grupo(OBJETO, FIJO | OBJETO | CUERPO | EMPUJE)), cuerpo);
    this.malla.add(malla);
    this.objetos.push({ cuerpo, malla, x, alto });
  }

  /** Empujón hacia fuera a todo lo que haya cerca: pisotones, golpes contra el suelo… */
  sacudir(x: number, y: number, radio: number, fuerza: number) {
    const sueltos = [...this.objetos.map((o) => o.cuerpo), ...this.monigotes.flatMap((m) => (m ? [m.tronco] : []))];
    for (const c of sueltos) {
      const p = c.translation();
      const d = Math.hypot(p.x - x, p.y - y);
      if (d > radio) continue;
      const f = fuerza * (1 - d / radio) * c.mass();
      c.applyImpulse({ x: (Math.sign(p.x - x) || 1) * f * 0.7, y: f }, true);
      c.applyTorqueImpulse((Math.random() - 0.5) * f * 0.12, true);
    }
  }

  /** El agujero negro tira de todo; lo que llega, desaparece dentro. */
  tragar(x: number, y: number, radio = 99) {
    for (const o of this.objetos) {
      const p = o.cuerpo.translation();
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > radio && o.malla.visible) continue;
      if (d < 0.9) o.malla.visible = false;
      o.malla.scale.setScalar(Math.min(1, 0.15 + d / 2.2));
      const v = Math.min(16, d * 9 + 2);
      o.cuerpo.setLinvel(d < 0.2 ? { x: 0, y: 0.4 } : { x: (dx / d) * v, y: (dy / d) * v }, true);
    }
  }

  /** Con `dir`, todo sale hacia ese lado. */
  escupir(x: number, y: number, dir = 0) {
    this.objetos.forEach((o, i) => {
      if (o.malla.visible) return;
      o.malla.visible = true;
      o.cuerpo.setTranslation({ x: Math.max(1 - this.mapa.limite, Math.min(this.mapa.limite - 1, x)), y: y + 0.4 + i * 0.1 }, true);
      o.cuerpo.setLinvel({ x: dir ? dir * (11 + i * 1.5) : (i % 2 ? 1 : -1) * (4 + i * 1.5), y: dir ? 2 + (i % 3) * 2 : 8 + (i % 3) * 2 }, true);
    });
  }

  /** Deja caer a un luchador K.O. partiendo de la postura que tenía. */
  derribar(i: number, l: Luchador, postura: Angulos, direccion: number) {
    this.quitar(i);
    const s = l.ficha.aspecto.tamano ?? 1;
    const c = l.ficha.aspecto.corpulencia;
    const f = l.mira;
    const crear = (x: number, y: number, giro: number, forma: RAPIER.ColliderDesc, densidad: number) => {
      const cuerpo = this.mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setRotation(giro)
        .setLinvel(direccion * 6, 6).setLinearDamping(0.15).setAngularDamping(1.6).setCcdEnabled(true));
      this.mundo.createCollider(forma.setDensity(densidad).setFriction(0.9).setRestitution(0.15).setCollisionGroups(grupo(CUERPO, FIJO | OBJETO)), cuerpo);
      return cuerpo;
    };
    const cadera = { x: l.x, y: l.y + 0.84 * s };
    const tronco = crear(cadera.x, cadera.y, 0, RAPIER.ColliderDesc.capsule(0.2 * s, 0.17 * c * s).setTranslation(0, 0.27 * s), 1.4);
    tronco.setAngvel(-direccion * 4, true);
    const m: Monigote = { mira: f, tronco, huesos: new Map() };
    for (const [nombre, de, altura, largo, grosor, min, max] of HUESOS) {
      const padre = de ? m.huesos.get(de)!.cuerpo : tronco;
      const theta = Math.min(max, Math.max(min, postura[nombre]));
      const giro = padre.rotation() - f * theta;
      const ancla = { x: 0, y: altura * s };
      const p = padre.translation();
      const g = padre.rotation();
      const forma = nombre === 'cabeza'
        ? RAPIER.ColliderDesc.ball(grosor * s).setTranslation(0, 0.24 * s)
        : RAPIER.ColliderDesc.capsule(Math.max(0.02, largo / 2 - grosor) * s, grosor * s).setTranslation(0, (-largo / 2) * s);
      const cuerpo = crear(p.x - Math.sin(g) * ancla.y, p.y + Math.cos(g) * ancla.y, giro, forma, nombre === 'cabeza' ? 0.6 : 1);
      const junta = RAPIER.JointData.revolute(ancla, { x: 0, y: 0 });
      // Los límites puestos en `junta` se ignoran al crearla: hay que ponerlos después.
      const creada = this.mundo.createImpulseJoint(junta, padre, cuerpo, true) as RAPIER.RevoluteImpulseJoint;
      if (f > 0) creada.setLimits(-max, -min);
      else creada.setLimits(min, max);
      m.huesos.set(nombre, { cuerpo, padre });
    }
    this.monigotes[i] = m;
  }

  trapo(i: number): Trapo | null {
    const m = this.monigotes[i];
    if (!m) return null;
    const p = m.tronco.translation();
    const angulos = {} as Angulos;
    for (const [nombre, { cuerpo, padre }] of m.huesos) {
      const d = cuerpo.rotation() - padre.rotation();
      angulos[nombre] = -m.mira * Math.atan2(Math.sin(d), Math.cos(d));
    }
    return { x: p.x, y: p.y, giro: -m.mira * m.tronco.rotation(), mira: m.mira, angulos };
  }

  private quitar(i: number) {
    const m = this.monigotes[i];
    if (!m) return;
    // Quitar un cuerpo quita también sus articulaciones.
    for (const { cuerpo } of m.huesos.values()) this.mundo.removeRigidBody(cuerpo);
    this.mundo.removeRigidBody(m.tronco);
    this.monigotes[i] = null;
  }

  paso(luchadores: Luchador[]) {
    luchadores.forEach((l, i) => {
      const fuera = l.estado === 'ko' || l.cama || l.hab || l.tragado || l.festin || l.humo > 0;
      this.empujes[i].setNextKinematicTranslation({ x: l.x, y: fuera ? 60 : l.y + 0.9 });
      if (l.estado !== 'punetazo' && l.estado !== 'patada') {
        this.yaPego[i] = false;
        return;
      }
      const a = ATAQUES[l.estado];
      if (this.yaPego[i] || l.t < a.inicio) return;
      this.yaPego[i] = true;
      const f = l.estado === 'patada' ? 9 : 5;
      for (const { cuerpo } of this.objetos) {
        const p = cuerpo.translation();
        const dx = (p.x - l.x) * l.mira;
        if (dx < -0.2 || dx > a.alcance + 0.3 || Math.abs(p.y - l.y - 0.6) > 1.1) continue;
        cuerpo.applyImpulse({ x: l.mira * f * cuerpo.mass(), y: f * 0.6 * cuerpo.mass() }, true);
        cuerpo.applyTorqueImpulse(-l.mira * f * 0.03 * cuerpo.mass(), true);
      }
    });
    this.mundo.step();
    for (const o of this.objetos) {
      const p = o.cuerpo.translation();
      if (Math.abs(p.x) > this.mapa.limite + 0.5 || p.y < -1 || p.y > 20) this.colocar(o);
      o.malla.scale.setScalar(o.malla.scale.x + (1 - o.malla.scale.x) * 0.08);
      o.malla.position.set(p.x, p.y, 0);
      o.malla.rotation.z = o.cuerpo.rotation();
    }
  }

  private colocar(o: Fisicas['objetos'][number]) {
    o.cuerpo.setTranslation({ x: o.x, y: o.alto }, true);
    o.cuerpo.setRotation(0, true);
    o.cuerpo.setLinvel({ x: 0, y: 0 }, true);
    o.cuerpo.setAngvel(0, true);
  }

  reiniciar() {
    this.monigotes.forEach((_, i) => this.quitar(i));
    this.objetos.forEach((o) => {
      o.malla.visible = true;
      this.colocar(o);
    });
  }

  liberar() {
    this.malla.removeFromParent();
    this.malla.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.mundo.free();
  }
}
