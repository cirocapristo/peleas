/** Decorado de cada mapa. Todo lo que está fuera de z = 0 es decorado: da profundidad, pero no se toca. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Mapa } from './mapas';
import { dibujo } from './muneco';
import { Montador } from './taller';

function lienzo(w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  pintar(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Azar con semilla: la ciudad sale igual en cada partida. */
function semilla(s: number) {
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export interface Escenario { grupo: THREE.Group; luces: THREE.Light[]; animar: (t: number) => void; liberar: () => void }

export function crearEscenario(mundo: THREE.Scene, mapa: Mapa): Escenario {
  const azar = semilla(77);
  const escena = new THREE.Group();
  const luces: THREE.Light[] = [];
  const poner = (l: THREE.Light) => { luces.push(l); escena.add(l); };
  const LIMITE = mapa.limite;
  mundo.add(escena);
  mundo.fog = new THREE.Fog(mapa.niebla, 30, 90);
  const cielo = mundo.background = lienzo(4, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, mapa.cielo[0]);
    g.addColorStop(0.45, mapa.cielo[1]);
    g.addColorStop(0.72, mapa.cielo[2]);
    g.addColorStop(1, mapa.cielo[3]);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 512);
  });

  poner(new THREE.HemisphereLight(0xc9c4ff, 0x7a4a52, 1.0));
  const sol = new THREE.DirectionalLight(mapa.sol, 2.6);
  sol.position.set(-7, 13, 10);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -LIMITE - 4, right: LIMITE + 4, top: 15, bottom: -6, near: 1, far: 40 });
  sol.shadow.radius = 5;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.03;
  poner(sol);
  const contra = new THREE.DirectionalLight(mapa.contra, 1.6);
  contra.position.set(6, 5, -10);
  poner(contra);

  const caja = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, r = 0.05) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), dibujo(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    escena.add(m);
    return m;
  };

  // Suelo
  const ancho = LIMITE * 2 + 5;
  caja(0, -2, -1, ancho, 4, 9, mapa.frente ?? new THREE.Color(mapa.suelo).multiplyScalar(0.35).getHex());
  const losas = lienzo(512, 256, (c) => {
    const tono = new THREE.Color(mapa.suelo);
    const h = tono.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
    const pinta = (l: number) => `hsl(${h.h * 360} ${h.s * 100}% ${l}%)`;
    c.fillStyle = pinta(h.l * 100 - 5);
    c.fillRect(0, 0, 512, 256);
    if (mapa.patron === 'liso') return;
    if (mapa.patron === 'cuadros') {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
        c.fillStyle = pinta(h.l * 100 + ((i + j) % 2 ? 9 : -7));
        c.fillRect(i * 64, j * 64, 64, 64);
      }
      return;
    }
    if (mapa.patron === 'puntos') {
      for (let i = 0; i < 70; i++) {
        c.fillStyle = `hsl(${(h.h * 360 + azar() * 60 - 30 + 360) % 360} ${h.s * 100}% ${h.l * 100 - 14 + azar() * 20}%)`;
        c.beginPath();
        c.arc(azar() * 512, azar() * 256, 5 + azar() * 9, 0, 7);
        c.fill();
      }
      return;
    }
    if (mapa.id === 'solar' || mapa.patron === 'tierra') {
      // Tierra con piedrecitas en vez de losas
      for (let i = 0; i < 260; i++) {
        c.fillStyle = pinta(h.l * 100 - 12 + azar() * 16);
        c.beginPath();
        c.ellipse(azar() * 512, azar() * 256, 2 + azar() * 7, 1 + azar() * 4, 0, 0, 7);
        c.fill();
      }
      return;
    }
    if (mapa.id === 'puerto' || mapa.patron === 'tablas') {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = pinta(h.l * 100 - 3 + azar() * 9);
        c.fillRect(i * 64 + 2, 0, 60, 256);
      }
      return;
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      c.fillStyle = pinta(h.l * 100 - 4 + azar() * 7);
      c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    }
  });
  losas.wrapS = losas.wrapT = THREE.RepeatWrapping;
  losas.repeat.set(3, 2);
  losas.anisotropy = 8;
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(ancho - 0.2, 8.8), new THREE.MeshStandardMaterial({ map: losas, roughness: mapa.id === 'solar' || mapa.patron === 'tierra' || mapa.patron === 'liso' ? 0.95 : 0.6, bumpMap: losas, bumpScale: 1.5 }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(0, 0.006, -1);
  suelo.receiveShadow = true;
  escena.add(suelo);
  caja(0, 0.3, -5.2, ancho, 0.7, 0.4, mapa.muro);
  for (const s of [-1, 1]) caja(s * (LIMITE + 1.2), 0.55, -1, 0.7, 1.2, 8.6, mapa.muro);

  // Plataformas: andamios
  for (const p of mapa.plataformas) {
    const desde = escena.children.length;
    caja(p.x, p.y - 0.15, -0.2, p.ancho, 0.3, 2.4, mapa.tablero);
    caja(p.x, p.y - 0.17, 1.02, p.ancho + 0.04, 0.12, 0.06, mapa.canto, 0.02);
    const soporte = mapa.soporte ?? 'andamio';
    for (const s of [-1, 1]) {
      const x = p.x + s * (p.ancho / 2 - 0.2);
      if (soporte === 'andamio') caja(x, p.y / 2 - 0.15, -1.2, 0.13, p.y - 0.3, 0.13, 0x38324f, 0.03);
      else if (soporte === 'cadena') caja(x, p.y + 7, -1.2, 0.09, 14, 0.09, 0x4a3a34, 0.02);
      else if (soporte === 'columna') caja(p.x + s * (p.ancho / 2 - 0.45), p.y / 2 - 0.15, -1.3, 0.55, p.y - 0.3, 0.5, new THREE.Color(mapa.muro).multiplyScalar(0.85).getHex(), 0.12);
    }
    if (mapa.mullido) for (let i = 0; i < Math.round(p.ancho * 1.6); i++) malla(escena, new THREE.SphereGeometry(0.42 + (i % 3) * 0.08, 14, 10).scale(1, 0.55, 1), mapa.tablero === 0xffffff ? 0xffffff : 0xf4faff, p.x - p.ancho / 2 + 0.3 + i / 1.6, p.y - 0.28, i % 2 ? 0.7 : -1.1);
    // Para poder partirla
    for (const o of escena.children.slice(desde)) o.userData.plataforma = p;
  }

  // Cajas tras las que se esconde Eclipse durante su ulti
  if (!mapa.decorado) {
    caja(-8, 0.6, -3.8, 1.7, 1.2, 1.2, 0x8fa3b8);
    caja(-3.4, 0.4, -4, 1, 0.8, 0.8, 0x5f8a86);
  }

  let parpadeo = (_t: number) => {};
  if (mapa.decorado) parpadeo = decorarCampo(escena, mapa, azar);
  else if (mapa.id === 'azotea') parpadeo = decorarAzotea(escena, caja);
  else if (mapa.id === 'solar') decorarSolar(escena, caja, azar);
  else if (mapa.id === 'obra') parpadeo = decorarObra(escena, caja);
  else parpadeo = decorarPuerto(escena, caja);

  // Ciudad en capas: cada una más lejana y más metida en la niebla
  const deNoche = mapa.id === 'azotea';
  const ventanas = Array.from({ length: 4 }, () => lienzo(128, 256, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) {
      if (azar() < 0.55) continue;
      c.fillStyle = azar() < 0.8 ? '#ffd27a' : '#8fe3ff';
      c.fillRect(8 + i * 20, 8 + j * 18, 11, 10);
    }
  }));
  const colores = ({ azotea: [0x3d3566, 0x4a3b74, 0x563f7d], solar: [0xc98f78, 0xb7a4a8, 0xa9bccb], obra: [0x8a5a62, 0xa86f66, 0xc48a70], puerto: [0x3f6f78, 0x55858a, 0x6f9c9c] } as Record<string, number[]>)[mapa.id];
  [-14, -24, -38].forEach((z, capa) => {
    if (mapa.decorado) return;
    if (mapa.id === 'puerto' && capa < 2) return; // delante solo hay mar
    for (let x = -42 - capa * 14; x < 42 + capa * 14;) {
      const w = 3.5 + azar() * 3.5;
      const h = 8 + capa * 4 + azar() * (6 + capa * 2);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 4),
        new THREE.MeshLambertMaterial({
          color: colores[capa], emissive: 0xffffff, emissiveIntensity: deNoche ? 0.85 : 0.18,
          emissiveMap: ventanas[Math.floor(azar() * 4)],
        }),
      );
      m.position.set(x + w / 2, -9 + h / 2, z - azar() * 3);
      escena.add(m);
      x += w + 0.4 + azar() * 1.2;
    }
  });

  const luna = new THREE.Mesh(new THREE.CircleGeometry(deNoche ? 6 : 4, 48), new THREE.MeshBasicMaterial({ color: deNoche ? 0xfff1cf : 0xfff6d8, fog: false }));
  luna.position.set(16, 21, -70);
  if (!mapa.decorado) escena.add(luna);

  // Primer plano, por delante de los luchadores
  for (const s of [-1, 1]) caja(s * (LIMITE + 1.8), 0.5, 3, 1.3, 1, 0.8, 0x2a2440, 0.1);

  return {
    grupo: escena, luces, animar: parpadeo,
    liberar() {
      escena.removeFromParent();
      cielo.dispose();
      escena.traverse((o) => {
        if (o instanceof THREE.DirectionalLight) o.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map?.dispose();
          m.emissiveMap?.dispose();
          m.dispose();
        }
      });
    },
  };
}

/** Campos hechos con piezas del taller: terreno lejano, decorado que se mueve y motas en el aire. */
function decorarCampo(escena: THREE.Group, mapa: Mapa, azar: () => number) {
  if (mapa.llano !== undefined) {
    const Mat = mapa.brilla ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const llano = new THREE.Mesh(new THREE.PlaneGeometry(220, 90).rotateX(-Math.PI / 2), new Mat({ color: mapa.llano }));
    llano.position.set(0, -1.6, -50);
    escena.add(llano);
  }
  const m = new Montador([]);
  m.lista(escena, mapa.decorado!);
  const motas = mapa.motas;
  const puntos = motas && new THREE.InstancedMesh(new THREE.SphereGeometry(motas.r, 8, 6), new THREE.MeshBasicMaterial({ color: motas.color }), motas.n);
  if (puntos) {
    puntos.frustumCulled = false;
    escena.add(puntos);
  }
  const sitios = Array.from({ length: motas?.n ?? 0 }, () => [azar() * 44, azar() * 13, azar() < 0.15 ? 2.2 : -1.8 - azar() * 9, azar() * 6]);
  const M = new THREE.Matrix4();
  const vuelta = (v: number, n: number) => ((v % n) + n) % n;
  let antes = 0;
  return (t: number) => {
    m.animar(t, antes ? Math.min(0.1, t - antes) : 0);
    antes = t;
    if (!motas || !puntos) return;
    sitios.forEach(([x, y, z, f], i) => puntos.setMatrixAt(i, M.makeTranslation(vuelta(x + t * motas.vx + Math.sin(t + f) * 0.4, 44) - 22, vuelta(y + t * motas.vy * (0.7 + f / 12), 13), z)));
    puntos.instanceMatrix.needsUpdate = true;
  };
}

type Caja = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, r?: number) => THREE.Mesh;

function malla(escena: THREE.Group, geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geo, dibujo(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  escena.add(m);
  return m;
}

/** Depósito de agua, chimenea y neón que parpadea. */
function decorarAzotea(escena: THREE.Group, caja: Caja) {
  const deposito = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2, 24), dibujo(0x9a5a4a));
  deposito.position.set(0.6, 2.9, -4);
  const tejado = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.8, 24), dibujo(0x5c3548));
  tejado.position.set(0.6, 4.3, -4);
  deposito.castShadow = tejado.castShadow = true;
  escena.add(deposito, tejado);
  for (const [x, z] of [[-0.2, -3.3], [1.4, -3.3], [-0.2, -4.7], [1.4, -4.7]]) caja(x, 0.95, z, 0.14, 1.9, 0.14, 0x38324f, 0.03);
  caja(8.2, 0.9, -4, 1, 1.8, 1, 0xa8594f);

  // Neón que parpadea
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.45),
    new THREE.MeshBasicMaterial({
      transparent: true,
      fog: false,
      map: lienzo(768, 256, (c) => {
        c.font = '900 168px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = '#ff2e88';
        c.shadowBlur = 36;
        c.lineWidth = 7;
        c.strokeStyle = '#ff8fc0';
        for (let i = 0; i < 3; i++) c.strokeText('PELEAS', 384, 132, 700);
        c.shadowBlur = 0;
        c.fillStyle = '#fff0f7';
        c.fillText('PELEAS', 384, 132, 700);
      }),
    }),
  );
  neon.position.set(-5.2, 3.9, -6.6);
  escena.add(neon);
  for (const s of [-1, 1]) caja(-5.2 + s * 1.9, 1.5, -6.8, 0.12, 4, 0.12, 0x2c2742, 0.03);

  return (t: number) => {
    neon.material.opacity = Math.sin(t * 1.7) > 0.96 ? 0.35 : 0.96 + Math.sin(t * 40) * 0.04;
  };
}

/** Descampado de barrio: sin plataformas, con tapia, neumáticos y ropa tendida. */
function decorarSolar(escena: THREE.Group, caja: Caja, azar: () => number) {
  for (let i = 0; i < 9; i++) caja(-16 + i * 4, 1.2, -5.4, 3.9, 2.4 + (i % 3) * 0.25, 0.3, i % 2 ? 0xc27a5a : 0xb86d50);
  for (const [x, n] of [[3.6, 3], [5.1, 2], [11.5, 4]]) {
    for (let i = 0; i < n; i++) malla(escena, new THREE.TorusGeometry(0.5, 0.22, 10, 24).rotateX(Math.PI / 2), i % 2 ? 0x3a3a46 : 0x4a4a58, x + (i % 2) * 0.08, 0.22 + i * 0.4, -3.9);
  }
  // Arbolitos por encima de la tapia
  for (const [x, alto] of [[-12.5, 4.6], [-5.6, 5.2], [8.4, 4.9], [14.5, 5.4]]) {
    caja(x, alto / 2 - 0.4, -7, 0.35, alto, 0.35, 0x7a5236);
    for (let i = 0; i < 5; i++) malla(escena, new THREE.SphereGeometry(0.9 + azar() * 0.4, 16, 12), i % 2 ? 0x6fb35a : 0x5a9e52, x + (azar() - 0.5) * 2, alto + (azar() - 0.3) * 1.2, -7);
  }
  // Tendedero
  for (const x of [-1.5, 3]) caja(x, 1.9, -4.6, 0.12, 3.8, 0.12, 0x6b6f7a, 0.03);
  caja(0.75, 3.6, -4.6, 4.5, 0.04, 0.04, 0xf6ead8, 0.01);
  [0xe4572e, 0xf6ead8, 0x4f6fa8, 0xf0c64a].forEach((color, i) => caja(-0.9 + i * 1.1, 3.05, -4.6, 0.8, 1.05, 0.05, color, 0.02));
}

/** Edificio a medio hacer: vigas, grúa que gira despacio y vallas. */
function decorarObra(escena: THREE.Group, caja: Caja) {
  for (const x of [-14, -7, 0, 7, 14]) caja(x, 5, -6.4, 0.35, 10, 0.35, 0x7a4a3a);
  for (const y of [3.4, 6.8, 10]) caja(0, y, -6.4, 28.4, 0.3, 0.4, 0x8f5a44);
  for (const x of [-11.5, -4.6, 4.6, 11.5]) {
    caja(x, 0.75, -4.3, 2, 0.28, 0.08, 0xf0c64a, 0.02);
    for (let i = 0; i < 3; i++) caja(x - 0.6 + i * 0.6, 0.75, -4.25, 0.25, 0.29, 0.08, 0x2c2742, 0.01);
    for (const s of [-1, 1]) caja(x + s * 0.8, 0.45, -4.3, 0.08, 0.9, 0.3, 0x6b6f7a, 0.02);
  }
  // Sacos de cemento y tubos
  for (let i = 0; i < 5; i++) caja(1.6 + (i % 3) * 0.75 + (i > 2 ? 0.35 : 0), 0.2 + (i > 2 ? 0.36 : 0), -4, 0.7, 0.34, 0.6, 0xe0d8c8, 0.12);
  for (const [x, y] of [[8, 0.35], [8.7, 0.35], [8.35, 0.95]]) malla(escena, new THREE.CylinderGeometry(0.33, 0.33, 1.6, 18).rotateX(Math.PI / 2), 0x9aa3ad, x, y, -4);
  const grua = new THREE.Group();
  grua.position.set(-9, 15, -18);
  escena.add(grua);
  caja(-9, 6, -18, 0.9, 20, 0.9, 0xe8b23a);
  const pluma = (x: number, y: number, w: number, h: number, color: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), dibujo(color));
    m.position.set(x, y, 0);
    grua.add(m);
  };
  pluma(5, 1.2, 18, 0.6, 0xe8b23a);
  pluma(-4.5, 0.6, 2, 1.6, 0x6b6f7a);
  pluma(0, 0.4, 1.6, 1.6, 0xc8553d);
  pluma(11, -1.6, 0.08, 5, 0x2c2742);
  pluma(11, -4.4, 2.4, 0.5, 0x8f5a44);
  return (t: number) => { grua.rotation.y = Math.sin(t * 0.12) * 0.5; };
}

/** Muelle al amanecer: mar, contenedores, faro y barca. */
function decorarPuerto(escena: THREE.Group, caja: Caja) {
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(160, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3f9aa8 }));
  mar.position.set(0, -1.6, -36);
  escena.add(mar);
  for (const [x, y, color] of [[4.8, 0.75, 0xd9694a], [9.6, 0.75, 0x4f8fb0], [7.2, 2.25, 0xe0b04a], [-12.4, 0.75, 0x6fa36a]]) {
    caja(x, y, -4.1, 4.4, 1.45, 1.5, color);
    for (let i = 0; i < 9; i++) caja(x - 1.9 + i * 0.475, y, -3.33, 0.1, 1.25, 0.06, new THREE.Color(color).multiplyScalar(0.8).getHex(), 0.02);
  }
  // Norays con cuerda
  for (const x of [-6, 0.8, 12.8]) {
    malla(escena, new THREE.CylinderGeometry(0.2, 0.26, 0.7, 16), 0x2f4a56, x, 0.35, -4.3);
    malla(escena, new THREE.TorusGeometry(0.28, 0.06, 8, 20).rotateX(Math.PI / 2), 0xf6ead8, x, 0.3, -4.3);
  }
  // Faro
  for (let i = 0; i < 5; i++) malla(escena, new THREE.CylinderGeometry(1.5 - i * 0.16, 1.66 - i * 0.16, 2.2, 24), i % 2 ? 0xf6ead8 : 0xd9506a, -17, i * 2.2 - 0.5, -24);
  malla(escena, new THREE.CylinderGeometry(0.7, 0.7, 1.2, 20), 0xffe27a, -17, 10.4, -24);
  malla(escena, new THREE.ConeGeometry(1.2, 1.1, 20), 0x2f4a56, -17, 11.5, -24);
  // Barca que se mece
  const barca = new THREE.Group();
  barca.position.set(-1, -1, -14);
  escena.add(barca);
  const pieza = (geo: THREE.BufferGeometry, color: number, x: number, y: number) => {
    const m = new THREE.Mesh(geo, dibujo(color));
    m.position.set(x, y, 0);
    barca.add(m);
  };
  pieza(new RoundedBoxGeometry(6, 1.3, 2, 3, 0.4), 0xf6ead8, 0, 0.4);
  pieza(new RoundedBoxGeometry(6.1, 0.35, 2.1, 2, 0.1), 0xd9506a, 0, 0.9);
  pieza(new RoundedBoxGeometry(1.8, 1.4, 1.4, 2, 0.15), 0x4f8fb0, -0.8, 1.7);
  pieza(new THREE.CylinderGeometry(0.07, 0.07, 4, 8), 0x7a5236, 1.3, 3);
  return (t: number) => {
    barca.rotation.z = Math.sin(t * 0.9) * 0.05;
    barca.position.y = -1 + Math.sin(t * 0.7) * 0.15;
    mar.position.y = -1.6 + Math.sin(t * 0.7) * 0.06;
  };
}
