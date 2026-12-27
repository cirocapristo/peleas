/** Cómo se ve la arena: campo, luchadores, disparos y las dos cámaras. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Combate } from '../combate';
import { Mascota } from '../mascotas';
import { PERSONAJES } from '../personajes';
import { MascotaMuneco } from '../mascota-muneco';
import { arde, caballo, llama } from '../llama';
import { agujero } from '../agujero';
import { ventana } from '../cubos';
import { cadena, pon } from '../monstruo';
import { brillo, geoTela } from '../arana';
import { piedra } from '../golem';
import { lengua } from '../mimico';
import { llave } from '../mundos';
import { bomba, cajaSorpresa } from '../bufon';
import { figurita, payasoDe, aceroDe, angelDe, bichoDe, metalDe, vampiroDe } from '../trajes';
import { espada, mediaLuna } from '../tajo';
import { alaMurcielago } from '../vampiro';
import { pluma } from '../caido';
import { tentaculo } from '../kraken';
import { cuervo } from '../cuervos';
import { vibora } from '../viboras';
import { brillo as luzBala, calavera } from '../muertos';
import { Bestia, DonaArana, Dragonazo, Golem, Mimico } from '../trucos';
import { espadon } from '../jefe';
import { mascara } from '../mascaras';
import { murcielago, noche, ojo } from '../noche';
import { guadana, metal } from '../metal';
import { letrero } from '../neon';
import { cabezaDragon, estrella, tramoDragon } from '../papel';
import { Muneco, dibujo, tinta } from '../muneco';
import { objeto } from '../taller';
import type { Arena, Jugador, Suceso, Tiro } from './juego';
import type { MandoArena } from './mando';
import { CELDA, LADO, MITAD, celdaDe, centro } from './mapas';

const COLOR_EQUIPO = { yo: '#7dff8a', amigo: '#6cc8ff', rival: '#ff6b6b' };
const OJOS = 1.62;
const giraHacia = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

interface Cuerpo { j: Jugador; grupo: THREE.Group; muneco: Muneco; mascota: MascotaMuneco | null; grupoMascota: THREE.Group; barra: THREE.Sprite; lienzo: HTMLCanvasElement; pintado: string; muere: number; aro: THREE.Mesh; tope: number }
interface Objeto { g: THREE.Object3D; anima?: (t: number, dt: number) => void; liberar: () => void }

export class VistaArena {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(46, 1, 0.08, 140);
  private cuerpos: Cuerpo[] = [];
  private combate: Combate;
  private libres = new Map<string, Objeto[]>();
  private ojos: { o: ReturnType<typeof ojo>; t: number }[] = [];
  private agujeros: { m: THREE.Mesh; t: number }[] = [];
  private carteles: { m: THREE.Mesh; t: number }[] = [];
  private usados = new Map<Tiro, { o: Objeto; clave: string; marca?: THREE.Mesh }>();
  private matas!: THREE.InstancedMesh[];
  private hojas: { celda: number; x: number; z: number; e: number; a: number; m: number; n: number; baja: number }[] = [];
  private cajas = new Map<object, THREE.Mesh>();
  private estrellas = new Map<object, THREE.Mesh>();
  private zonas: { m: THREE.Mesh; t: number; r: number }[] = [];
  private trozos: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; e: number }[] = [];
  private mallaTrozos: THREE.InstancedMesh;
  private niebla: THREE.Mesh[];
  private mira: THREE.Group;
  private manos = new THREE.Group();
  private arma: THREE.Object3D | null = null;
  private tiempo = 0;
  private tiembla = 0;
  private foco = new THREE.Vector3();
  private rayo = new THREE.Raycaster();
  private sol: THREE.DirectionalLight;
  private agua: THREE.Mesh[] = [];
  private geoEstrella: THREE.BufferGeometry;
  private matEstrella = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xc07a00, emissiveIntensity: 0.5, roughness: 0.35 });

  constructor(private arena: Arena, private yo: Jugador, entorno: THREE.Texture | null) {
    const { mapa } = arena;
    this.escena.environment = entorno;
    this.escena.environmentIntensity = 0.45;
    this.escena.background = new THREE.Color(mapa.cielo);
    this.escena.fog = new THREE.Fog(mapa.cielo, 45, 95);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x9a7a70, 1.25));
    this.sol = new THREE.DirectionalLight(mapa.luz, 2.4);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sol.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 70 });
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.04;
    this.escena.add(this.sol, this.sol.target, this.camara);
    this.camara.add(this.manos);
    this.levantarCampo();

    const forma = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.46; const a = (i * Math.PI) / 5; forma[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    this.geoEstrella = new THREE.ExtrudeGeometry(forma, { depth: 0.12, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });

    this.mallaTrozos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff }), 160);
    this.mallaTrozos.frustumCulled = false;
    this.escena.add(this.mallaTrozos);
    this.niebla = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x7b3fd0, transparent: true, opacity: 0.42, depthWrite: false }));
      m.visible = false;
      this.escena.add(m);
      return m;
    });
    this.mira = this.crearMira();
    this.escena.add(this.mira);

    const js = arena.jugadores;
    // Los muñecos se animan con un luchador de las peleas de lado, que aquí solo hace de percha
    this.combate = new Combate(js[0].ficha, js[1].ficha, undefined, js.slice(2).map((j) => j.ficha));
    this.cuerpos = js.map((j, i) => this.crearCuerpo(j, i));
    this.crearManos();
    this.foco.set(yo.x, 0, yo.z);
  }

  // ---------- Campo ----------

  private levantarCampo() {
    const { mapa, celdas } = this.arena;
    const el = document.createElement('canvas');
    el.width = el.height = LADO * 32;
    const c = el.getContext('2d')!;
    for (let f = 0; f < LADO; f++) for (let k = 0; k < LADO; k++) {
      c.fillStyle = mapa.suelo[(f + k) % 2];
      c.fillRect(k * 32, f * 32, 32, 32);
      // Alguna mancha suelta para que no parezca un mantel
      const r = (f * 73 + k * 151) % 17;
      if (r < 4) { c.fillStyle = 'rgb(255 255 255 / .16)'; c.beginPath(); c.ellipse(k * 32 + 8 + r * 4, f * 32 + 12 + r * 2, 5, 3, r, 0, 7); c.fill(); }
      else if (r > 14) { c.fillStyle = 'rgb(0 0 0 / .08)'; c.beginPath(); c.arc(k * 32 + r, f * 32 + 20, 3.5, 0, 7); c.fill(); }
    }
    const textura = new THREE.CanvasTexture(el);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = 8;
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(MITAD * 2, MITAD * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 }));
    suelo.receiveShadow = true;
    const fuera = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(mapa.suelo[1]).multiplyScalar(0.72), roughness: 1 }));
    fuera.position.y = -0.03;
    this.escena.add(suelo, fuera);

    const de = (tipo: string) => celdas.map((s, i) => (s === tipo ? i : -1)).filter((i) => i >= 0).map((i) => [centro(i % LADO), centro(Math.floor(i / LADO)), i] as const);
    const m4 = new THREE.Matrix4();
    const instancias = (geo: THREE.BufferGeometry, color: number, sitios: readonly (readonly [number, number, number])[], y: number, sombra = true) => {
      const m = new THREE.InstancedMesh(geo, dibujo(color), sitios.length);
      sitios.forEach(([x, z, i], k) => { m.setMatrixAt(k, m4.makeTranslation(x, y, z)); m.setColorAt(k, new THREE.Color().setScalar(0.93 + ((i * 37) % 8) * 0.01)); });
      m.castShadow = sombra;
      m.receiveShadow = true;
      this.escena.add(m);
      return m;
    };
    // El borde del campo también es muro
    const borde: [number, number, number][] = [];
    for (let i = -1; i <= LADO; i++) borde.push([centro(i), centro(-1), i + 5], [centro(i), centro(LADO), i + 9]);
    for (let i = 0; i < LADO; i++) borde.push([centro(-1), centro(i), i + 2], [centro(LADO), centro(i), i + 7]);
    const muros = [...de('muro'), ...borde];
    instancias(new RoundedBoxGeometry(CELDA, 1.75, CELDA, 2, 0.1), mapa.muro, muros, 0.87);
    instancias(new RoundedBoxGeometry(CELDA * 1.03, 0.42, CELDA * 1.03, 2, 0.12), mapa.tapa, muros, 1.86);
    const agua = instancias(new THREE.BoxGeometry(CELDA, 0.1, CELDA), mapa.agua, de('agua'), 0.02, false);
    (agua.material as THREE.MeshStandardMaterial).roughness = 0.12;
    const brillo = new THREE.InstancedMesh(new THREE.TorusGeometry(0.32, 0.035, 5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }), Math.max(1, de('agua').length));
    de('agua').forEach(([x, z, i], k) => brillo.setMatrixAt(k, m4.makeTranslation(x + ((i * 7) % 5) * 0.2 - 0.4, 0.08, z + ((i * 3) % 5) * 0.2 - 0.4)));
    this.agua.push(brillo);
    this.escena.add(brillo);

    // Arbustos: varios penachos por casilla
    for (const [x, z, celda] of de('mata')) for (let i = 0; i < 9; i++) {
      const s = Math.sin(celda * 12.9 + i * 78.2) * 43758.5;
      const r = s - Math.floor(s);
      this.hojas.push({ celda, x: x + ((i % 3) - 1) * 0.68 + (r - 0.5) * 0.3, z: z + (Math.floor(i / 3) - 1) * 0.68 + (r * 7 % 1 - 0.5) * 0.3, e: 0.85 + r * 0.4, a: r * 6, m: i % 2, n: 0, baja: 1 });
    }
    const geo = new THREE.SphereGeometry(0.58, 7, 5).scale(1, 1.75, 1).translate(0, 0.85, 0);
    const claro = new THREE.Color(mapa.mata).lerp(new THREE.Color(0xffffff), 0.16).getHex();
    this.matas = [mapa.mata, claro].map((color, k) => {
      const suyas = this.hojas.filter((h) => h.m === k);
      suyas.forEach((h, n) => { h.n = n; });
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }), Math.max(1, suyas.length));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      this.escena.add(m);
      return m;
    });
    this.moverMatas(1, true);
    this.decorar();
  }

  /** Lo de fuera del campo: solo se mira. */
  private decorar() {
    const { borde } = this.arena.mapa;
    const sitios: [number, number, number][] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const l = MITAD + 5 + ((i * 37) % 11);
      const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      sitios.push([Math.cos(a) * l * k, Math.sin(a) * l * k, 1.1 + ((i * 13) % 7) * 0.16]);
    }
    const pon = (geo: THREE.BufferGeometry, color: number, y: number) => {
      const m = new THREE.InstancedMesh(geo, dibujo(color), sitios.length);
      sitios.forEach(([x, z, e], i) => m.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * 1.9).scale(new THREE.Vector3(e, e, e)).setPosition(x, y * e, z)));
      m.castShadow = true;
      this.escena.add(m);
    };
    if (borde === 'cactus') {
      pon(new THREE.CapsuleGeometry(0.5, 2.6, 6, 14), 0x4f9e52, 1.6);
      pon(new THREE.TorusGeometry(0.85, 0.27, 8, 14, Math.PI).rotateX(Math.PI), 0x4f9e52, 2.3);
      pon(new THREE.SphereGeometry(0.26, 10, 8), 0xff7fb0, 3.5);
    } else if (borde === 'pino') {
      pon(new THREE.CylinderGeometry(0.28, 0.36, 1.2, 8), 0x7a5236, 0.6);
      pon(new THREE.ConeGeometry(1.7, 2.4, 9), 0x2f7f48, 2);
      pon(new THREE.ConeGeometry(1.2, 2, 9), 0x3c9a58, 3.3);
    } else {
      pon(new THREE.CylinderGeometry(0.13, 0.13, 3.4, 8), 0xffffff, 1.7);
      pon(new THREE.CylinderGeometry(1.15, 1.15, 0.4, 24).rotateX(Math.PI / 2), 0xff5fa2, 4);
      pon(new THREE.TorusGeometry(0.62, 0.13, 8, 24), 0xfff2fa, 4);
    }
  }

  /** Los arbustos se aplastan alrededor de ti, para que veas dónde estás. */
  private moverMatas(dt: number, todas = false, primera = false) {
    const mio = celdaDe(this.yo.x, this.yo.z);
    const dentro = this.yo.vivo && this.arena.celdas[mio] === 'mata';
    const m4 = new THREE.Matrix4();
    const cambia = [false, false];
    for (const h of this.hojas) {
      const d = dentro ? Math.hypot(h.x - this.yo.x, h.z - this.yo.z) : 9;
      const meta = primera ? (d < 1.5 ? 0.08 : d < 4.5 ? 0.42 : 1) : d < 2.6 ? 0.36 : 1;
      if (!todas && Math.abs(meta - h.baja) < 0.01) continue;
      h.baja += (meta - h.baja) * Math.min(1, dt * 9);
      this.matas[h.m].setMatrixAt(h.n, m4.makeRotationY(h.a).scale(new THREE.Vector3(h.e, h.e * h.baja, h.e)).setPosition(h.x, 0, h.z));
      cambia[h.m] = true;
    }
    cambia.forEach((c, i) => { if (c) this.matas[i].instanceMatrix.needsUpdate = true; });
  }

  // ---------- Luchadores ----------

  private crearCuerpo(j: Jugador, i: number): Cuerpo {
    const muneco = new Muneco(j.ficha.formas?.[0] ?? j.ficha);
    const grupo = new THREE.Group();
    grupo.add(...muneco.grupos);
    muneco.raiz.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = false; });
    const color = j === this.yo ? COLOR_EQUIPO.yo : j.equipo === this.yo.equipo ? COLOR_EQUIPO.amigo : COLOR_EQUIPO.rival;
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    sombra.position.y = 0.09;
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.88, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }));
    aro.position.y = 0.1;
    grupo.add(sombra, aro);
    const lienzo = document.createElement('canvas');
    lienzo.width = 256;
    lienzo.height = 88;
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    const barra = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, depthTest: false, transparent: true, toneMapped: false }));
    barra.scale.set(2.5, 0.86, 1);
    barra.renderOrder = 5;
    this.escena.add(grupo, barra);
    let mascota: MascotaMuneco | null = null;
    const grupoMascota = new THREE.Group();
    if (j.mascota) {
      const l = this.combate.luchadores[i];
      l.mascota = new Mascota(j.mascota, l);
      mascota = new MascotaMuneco(l.mascota);
      grupoMascota.add(mascota.grupo);
      grupoMascota.position.set(j.x, 0, j.z);
      this.escena.add(grupoMascota);
    }
    return { j, grupo, muneco, mascota, grupoMascota, barra, lienzo, pintado: '', muere: 0, aro, tope: 2.55 * (j.ficha.aspecto.tamano ?? 1) + (j.ficha.truco || j.ficha.receta ? 0.25 : 0) };
  }

  private pintarBarra(c: Cuerpo) {
    const { j } = c;
    const k = Math.max(0, j.vida / j.tope);
    const clave = `${Math.ceil(k * 60)}|${j.estrellas}|${j === this.yo ? Math.floor(j.municion * 12) : 0}`;
    if (clave === c.pintado) return;
    c.pintado = clave;
    const x = c.lienzo.getContext('2d')!;
    x.clearRect(0, 0, 256, 88);
    x.textAlign = 'center';
    x.lineJoin = 'round';
    x.font = '900 30px system-ui, sans-serif';
    x.lineWidth = 8;
    x.strokeStyle = '#14101c';
    const texto = j.ficha.nombre + (j.estrellas ? `  ★${j.estrellas}` : '');
    x.strokeText(texto, 128, 32, 246);
    x.fillStyle = j === this.yo ? COLOR_EQUIPO.yo : j.equipo === this.yo.equipo ? COLOR_EQUIPO.amigo : '#ffffff';
    x.fillText(texto, 128, 32, 246);
    x.fillStyle = '#14101c';
    x.beginPath(); x.roundRect(28, 44, 200, 24, 8); x.fill();
    x.fillStyle = j === this.yo ? '#5fe06e' : j.equipo === this.yo.equipo ? '#4fb4ff' : '#ff5a5a';
    x.beginPath(); x.roundRect(32, 48, 192 * k, 16, 5); x.fill();
    if (j === this.yo) for (let i = 0; i < 3; i++) {
      const l = Math.max(0, Math.min(1, j.municion - i));
      x.fillStyle = '#14101c'; x.fillRect(28 + i * 67, 70, 66, 14);
      x.fillStyle = l >= 1 ? '#ffb02e' : '#a8702a'; x.fillRect(31 + i * 67, 72, 60 * l, 9);
    }
    (c.barra.material.map as THREE.Texture).needsUpdate = true;
  }

  private dibujarCuerpo(c: Cuerpo, i: number, dt: number, primera: boolean) {
    const { j, muneco, grupo } = c;
    const l = this.combate.luchadores[i];
    const soyYo = j === this.yo;
    const gana = this.arena.fin && j.puesto === 1;
    c.muere = j.vivo ? 0 : c.muere + dt;
    // Tú siempre te ves; a los rivales, solo si los verías
    const visto = this.yo.vivo ? this.arena.ve(this.yo, j) : !j.oculto || j.equipo === this.yo.equipo;
    grupo.visible = c.muere < 0.7 && visto && !(primera && soyYo && j.vivo && !this.arena.fin);
    // En primera persona, los muros también tapan los nombres
    const tapado = primera && !soyYo && j.equipo !== this.yo.equipo && (Math.hypot(j.x - this.yo.x, j.z - this.yo.z) > 24 || !this.arena.despejado(this.yo.x, this.yo.z, j.x, j.z));
    c.barra.visible = j.vivo && visto && !(primera && soyYo) && !this.arena.fin && !tapado;
    c.grupoMascota.visible = j.vivo && visto;
    if (c.mascota && l.mascota) {
      // Trota detrás de su dueño
      const g = c.grupoMascota;
      const px = j.x - Math.sin(j.giro) * 1.2 + Math.cos(j.giro) * 0.7;
      const pz = j.z - Math.cos(j.giro) * 1.2 - Math.sin(j.giro) * 0.7;
      const k = 1 - Math.exp(-dt * 5);
      g.position.x += (px - g.position.x) * k;
      g.position.z += (pz - g.position.z) * k;
      g.rotation.y = giraHacia(g.rotation.y, j.giro - Math.PI / 2, k);
      Object.assign(l.mascota, { x: 0, y: l.mascota.ficha.vuela ? 1.2 : 0, dir: 1, vx: Math.hypot(j.vx, j.vz), fase: j.ataqueMascota < 0.4 ? 'ataca' : 'sigue', disparo: null });
      c.mascota.actualizar(dt, gana);
    }
    if (!grupo.visible) return;
    l.x = l.y = 0;
    l.mira = 1;
    l.vx = Math.min(6, Math.hypot(j.vx, j.vz)) * (Math.sin(j.giro) * j.vx + Math.cos(j.giro) * j.vz < -0.5 ? -1 : 1);
    l.enSuelo = !j.salto;
    l.vida = 100;
    const antes = l.estado;
    const quiere = j.aturdido > 0 ? 'aturdido' : j.pego < 0.38 ? 'punetazo' : 'libre';
    if (antes !== quiere) l.estado = quiere;
    l.t = quiere === 'punetazo' ? j.pego : l.t + dt;
    if (l.truco instanceof Bestia) l.truco.suelta = j.gigante;
    if (l.truco instanceof Mimico) l.truco.enorme = j.gigante > 0;
    if (l.truco instanceof DonaArana) l.truco.forma = j.gigante > 0;
    if (l.truco instanceof Golem) l.truco.trozos = j.gigante > 0 ? 5 : 1;
    if (l.truco instanceof Dragonazo) l.truco.talla = j.gigante > 0 || gana ? 4 : 2;
    muneco.hilo.visible = false;
    muneco.actualizar(l, dt, gana);
    muneco.hilo.visible = false;
    if (!gana) muneco.raiz.rotation.set(0, 0, 0);
    grupo.rotation.y = giraHacia(grupo.rotation.y, gana && !primera ? 0 : j.giro, 1 - Math.exp(-dt * 18));
    const alto = j.salto ? Math.sin(Math.min(1, j.salto.t) * Math.PI) * 4.5 : 0;
    grupo.position.set(j.x, alto, j.z);
    // Al caer, gira y se encoge hasta desaparecer
    const e = c.muere ? Math.max(0.01, 1 - c.muere / 0.7) : 1 + (j.gigante > 0 && !(l.truco instanceof Dragonazo) ? 0.45 : 0);
    const s = grupo.scale.x + (e - grupo.scale.x) * (1 - Math.exp(-dt * 12));
    grupo.scale.setScalar(s);
    if (c.muere) { grupo.rotation.y += c.muere * 14; grupo.position.y = c.muere * 1.5; }
    (c.aro.material as THREE.MeshBasicMaterial).opacity = j.escudo > 0 ? 0.4 + Math.sin(this.tiempo * 20) * 0.4 : 0.9;
    c.barra.position.set(j.x, alto + c.tope * s + 0.45, j.z);
    this.pintarBarra(c);
  }

  /** Lo que ves de ti en primera persona: tus manos y lo que lanzas. */
  private crearManos() {
    const { aspecto, montaje } = this.yo.ficha;
    const color = montaje ? aspecto.tinte?.[1] ?? aspecto.torso : aspecto.piel;
    for (const lado of [1, -1]) {
      const g = new THREE.Group();
      const puno = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16).scale(1, 0.9, 1.15), dibujo(color));
      const pulgar = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10).scale(1, 1, 1.4), dibujo(color));
      pulgar.position.set(-0.07 * lado, 0.045, -0.02);
      const brazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 14).rotateX(Math.PI / 2 - 0.35), dibujo(aspecto.torso));
      brazo.position.set(0.02 * lado, -0.09, 0.22);
      g.add(puno, pulgar, brazo);
      g.position.set(0.3 * lado, -0.25, -0.55);
      g.scale.setScalar(0.78);
      g.userData.lado = lado;
      this.manos.add(g);
    }
    if (!montaje) return;
    const o = objeto(montaje.objetos[0], aspecto.tinte ?? []);
    o.g.scale.setScalar(0.2);
    o.g.position.set(0, 0.17, -0.03);
    this.arma = o.g;
    this.manos.children[0].add(o.g);
  }

  // ---------- Disparos ----------

  private crearObjeto(q: Tiro): Objeto {
    const { montaje, aspecto } = q.de.ficha;
    if (q.m !== 2 && montaje) {
      const o = objeto(montaje.objetos[q.m], aspecto.tinte ?? []);
      o.g.traverse((x) => { x.castShadow = false; });
      // Dentro de otro grupo para poder tumbarlo y girarlo aparte
      const g = new THREE.Group();
      g.add(o.g);
      return { g, anima: (t, dt) => o.m.animar(t, dt, 1.5), liberar: () => o.m.liberar() };
    }
    if (q.m !== 2 && q.de.ficha.id === 'ciro') {
      // Lanza a los demás
      const g = new THREE.Group();
      const otros = PERSONAJES.filter((x) => !x.solo);
      const x = figurita(otros[Math.floor(Math.random() * otros.length)]);
      x.g.rotation.y = Math.PI / 2;
      x.g.position.y = -0.4;
      x.g.scale.setScalar(q.m === 1 ? 1.5 : 1);
      g.add(x.g);
      const an = pon(g, new THREE.TorusGeometry(0.5, 0.04, 8, 28).rotateY(Math.PI / 2), aspecto.tinte![1]);
      return { g, anima: (t) => { x.patas.forEach((y, i) => { y.rotation.x = Math.sin(t * 22 + i * Math.PI); }); x.brazos.forEach((y, i) => { y.rotation.x = -Math.sin(t * 22 + i * Math.PI); }); an.position.x = -0.4 + Math.sin(t * 9) * 0.2; }, liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'bufon') {
      const g = new THREE.Group();
      const b = payasoDe(aspecto);
      const liberar = () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); });
      if (q.m === 1) { const c = cajaSorpresa(g, b); c.g.position.y = -0.4; return { g, anima: (t) => { c.abre(Math.abs(Math.sin(t * 5)) * 0.6, t); c.g.rotation.y = t * 4; }, liberar }; }
      const x = bomba(g, b);
      return { g, anima: (t) => { x.late(t, 0.3); g.rotation.x = -0.7; }, liberar };
    }
    if (q.m !== 2 && q.de.ficha.id === 'tajo') {
      const g = new THREE.Group();
      const b = aceroDe(aspecto);
      const l = mediaLuna(g, b);
      l.g.scale.setScalar(q.m === 1 ? 1.5 : 0.7);
      l.g.rotation.x = -Math.PI / 2;
      if (q.m === 1) { const e = espada(g, b); e.g.rotation.z = -Math.PI / 2; e.g.position.x = -0.6; }
      return { g, anima: (t) => { g.rotation.x = Math.sin(t * 20) * 0.2; }, liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'sinsol') {
      const g = new THREE.Group();
      const b = vampiroDe(aspecto);
      const alas = [-1, 1].map((s) => { const x = new THREE.Group(); g.add(x); x.scale.z = s; const a = alaMurcielago(x, b, 0.55); a.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); return x; });
      pon(g, new THREE.SphereGeometry(0.17, 16, 12), b.capa);
      for (const s of [-1, 1]) pon(g, new THREE.SphereGeometry(0.045, 8, 6), b.ojo, 0.14, 0.05, 0.07 * s);
      return { g, anima: (t) => alas.forEach((x, i) => { x.rotation.x = Math.sin(t * 24) * 0.6 * (i ? -1 : 1); }), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'caido') {
      const g = new THREE.Group();
      const b = angelDe(aspecto);
      const n = q.m === 1 ? 5 : 1;
      const ps = Array.from({ length: n }, (_, i) => { const x = pluma(g, b, q.m === 1 ? 1.5 : 0.95, q.m === 1 ? 0.17 : 0.12); x.rotation.z = -Math.PI / 2 + (i - (n - 1) / 2) * 0.35; x.position.x = 0.4; return x; });
      return { g, anima: (t) => ps.forEach((x) => { x.rotation.y = t * 9; }), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'kraken') {
      const g = new THREE.Group();
      const b = bichoDe(aspecto);
      if (q.m === 1) { const x = tentaculo(g, b, 9, 0.24, 0.26); return { g, anima: (t) => x.mueve(t * 4, 0.12, 0.2), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) }; }
      const gotas = [0, 1, 2, 3, 4].map((i) => pon(g, new THREE.SphereGeometry(0.2 - i * 0.03, 16, 12), i % 2 ? 0x3a2050 : 0x1c1230, -i * 0.17));
      return { g, anima: (t) => gotas.forEach((x, i) => { x.position.y = Math.sin(t * 16 + i) * 0.06; }), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'viboras') {
      const g = new THREE.Group();
      const [escama, vientre] = aspecto.tinte!;
      const v = vibora(g, q.m === 1 ? 0xa7abba : escama, vientre, aspecto.ojos!, 5, q.m === 1 ? 0.16 : 0.1, q.m === 1 ? 0.25 : 0.17);
      v.g.rotation.set(Math.PI / 2, 0, -Math.PI / 2, 'ZXY');
      v.g.position.x = -0.6;
      return { g, anima: (t) => v.mueve(t * 6, 0, 0.35, 0.7), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'cuervo') {
      const g = new THREE.Group();
      const c = cuervo(g, { pluma: aspecto.tinte![0], punta: aspecto.tinte![1], pico: aspecto.tinte![2], ojo: aspecto.ojos! }, q.m === 1 ? 1.5 : 1.1);
      return { g, anima: (t) => c.vuela(t * 22), liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'tresmuertes') {
      const g = new THREE.Group();
      const [, h, f, oro] = aspecto.tinte!;
      if (q.m === 1) { const c = calavera(g, h, f, 0.42); c.g.rotation.y = Math.PI / 2; }
      else {
        const b = pon(g, new THREE.CapsuleGeometry(0.09, 0.2, 5, 12).rotateZ(Math.PI / 2), oro);
        b.position.x = 0.05;
        luzBala(g, new THREE.ConeGeometry(0.08, 0.9, 10).rotateZ(Math.PI / 2), 0xfff0b0, -0.5, 0, 0, 0.6);
      }
      return { g, anima: (t) => { if (q.m !== 1) g.scale.y = 1 + Math.sin(t * 40) * 0.1; }, liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'enterrador') {
      const g = new THREE.Group();
      const p = metalDe(aspecto);
      const cae = q.m === 1;
      const x = cae ? espadon(g, p.claro, p.oro, p.luz) : llave(g, p);
      if (cae) { x.rotation.x = Math.PI; x.position.y = 1.4; x.scale.setScalar(1.3); }
      else { x.rotation.z = -Math.PI / 2; x.position.x = -0.6; }
      return { g, anima: (t) => { if (!cae) x.rotation.x = t * 12; }, liberar: () => g.traverse((y) => { if (y instanceof THREE.Mesh) y.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'mimico') {
      const g = new THREE.Group();
      const l = lengua(g, aspecto.tinte![1], 7, 0.2);
      return { g, anima: (t) => l.tiende([-1.7, 0, 0], [0.2, 0, 0], 0, t * 20), liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'arana') {
      const g = new THREE.Group();
      const tela = brillo(g, geoTela(0.6, 9, 4, 0.022), aspecto.tinte![1]);
      brillo(g, geoTela(0.6, 9, 4, 0.022), aspecto.tinte![1]).rotation.x = Math.PI / 2;
      brillo(g, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6).rotateZ(Math.PI / 2), aspecto.tinte![1], -0.8);
      return { g, anima: (t) => { tela.rotation.z = t * 8; }, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'golem') {
      const g = new THREE.Group();
      const r = piedra(g, { piedra: aspecto.torso, oscura: aspecto.pantalon, musgo: aspecto.tinte![1], cristal: aspecto.tinte![0], oro: aspecto.tinte![2], madera: aspecto.tinte![3], hierro: aspecto.traje!.oscuro }, 0.5, 0.45, 0.5, 0, 0, 0, this.usados.size, true);
      return { g, anima: (t) => { r.rotation.set(t * 6, t * 3, 0); }, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'dragon') {
      const g = new THREE.Group();
      const bolas = [0.42, 0.3, 0.2].map((r, i) => { const f = llama(g, aspecto.tinte![1], r, 0.3 - i * 0.35, 0, 0); f.rotation.z = Math.PI / 2; return f; });
      return { g, anima: (t) => bolas.forEach((f, i) => { arde(f, t + i, 1); f.rotation.z += Math.PI / 2; }), liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'jefe') {
      const g = new THREE.Group();
      const [grieta, , oro] = aspecto.tinte!;
      const e = espadon(g, aspecto.traje!.claro, oro, grieta);
      e.scale.setScalar(0.95);
      e.position.x = -0.9;
      e.rotation.z = -Math.PI / 2;
      return { g, anima: (t) => { g.children[0].rotation.x = Math.PI / 2 + Math.sin(t * 9) * 0.25; }, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'bestia') {
      const g = new THREE.Group();
      const c = cadena(g, 6, 0.17);
      c.entre(-1.3, 0, 0.5, 0, 0, 0);
      const gancho = pon(g, new THREE.TorusGeometry(0.3, 0.085, 9, 22, 3.9), 0xc9d0de, 0.75, 0, 0);
      return { g, anima: (t) => { gancho.rotation.z = t * 13; c.g.rotation.x = t * 8; }, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'error') {
      const g = new THREE.Group();
      const n = this.usados.size;
      const m = ventana(g, 'Error', ['¡Ay!', '404', '¿Eh?', 'Ups'][n % 4], ['Vale'], aspecto.tinte![n % 3], 0.8);
      return { g, anima: (t) => { m.rotation.z = Math.sin(t * 17 + n) * 0.22; }, liberar: () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } };
    }
    if (q.m !== 2 && q.de.ficha.id === 'pesadilla') {
      const g = new THREE.Group();
      const b = murcielago(g, aspecto.torso, aspecto.ojos ?? 0xffe14a, 1.9);
      return { g, anima: (t) => b.aletea(t), liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'eclipse') {
      const g = new THREE.Group();
      const m = agujero(g, aspecto.pelo ?? 0xff7a1f, 1.15);
      return { g, anima: (t) => { m.scale.setScalar(1.15 + Math.sin(t * 13) * 0.1); }, liberar: () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } };
    }
    if (q.m !== 2 && q.de.ficha.id === 'antifaz') {
      const g = new THREE.Group();
      const n = this.usados.size;
      const todo = new THREE.Group();
      g.add(todo);
      if (q.m === 1) mascara(todo, n % 4, aspecto.tinte![n % 4], 1.7);
      else {
        const geo = new THREE.SphereGeometry(0.4, 14, 8).scale(1, 0.24, 0.1);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: aspecto.tinte![2], emissive: aspecto.tinte![2], emissiveIntensity: 0.5 }));
        m.add(new THREE.Mesh(geo, tinta));
        todo.add(m);
      }
      return { g, anima: (t) => { if (q.m === 1) todo.rotation.z = Math.sin(t * 9 + n) * 0.2; }, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && q.de.ficha.id === 'calambre') {
      const g = new THREE.Group();
      const n = this.usados.size;
      const m = letrero(g, 'PUMZAS!'[n % 7], n % 2 ? aspecto.pelo ?? 0xff3fa8 : aspecto.torso, 1.25);
      return { g, anima: (t) => { m.rotation.z = Math.sin(t * 14 + n) * 0.3; }, liberar: () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } };
    }
    if (q.m !== 2 && q.de.ficha.id === 'azogue') {
      const g = new THREE.Group();
      const geo = q.m === 0 ? guadana(1).translate(-0.4, 0.1, 0) : new THREE.ConeGeometry(0.2, 1.5, 12).rotateX(Math.PI);
      const m = new THREE.Mesh(geo, metal(aspecto.torso));
      m.add(new THREE.Mesh(geo, tinta));
      g.add(m);
      return { g, anima: () => { if (q.m === 1) m.rotation.z = 0; }, liberar: () => geo.dispose() };
    }
    if (q.m !== 2 && q.de.ficha.id === 'cirio') {
      const g = new THREE.Group();
      const todo = new THREE.Group();
      g.add(todo);
      const color = aspecto.pelo ?? 0x4fb4ff;
      const liberar = () => g.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } });
      if (q.m === 1) {
        const c = caballo(todo, color);
        c.g.scale.setScalar(0.62);
        c.g.position.set(-0.2, -0.8, 0);
        return { g, anima: (t) => c.anima(t), liberar };
      }
      const fuegos = [-2, -1, 0, 1, 2].map((i) => llama(todo, color, 0.3 - Math.abs(i) * 0.04, i * 0.4, -0.2 - Math.abs(i) * 0.12, 0));
      return { g, anima: (t) => { todo.rotation.z = 0; fuegos.forEach((f) => arde(f, t)); }, liberar };
    }
    if (q.m !== 2 && q.de.ficha.id === 'pliegue') {
      const g = new THREE.Group();
      const h = { blanco: aspecto.torso, rojo: aspecto.pelo ?? 0xd8262f, oro: aspecto.traje!.claro, tinta: aspecto.traje!.oscuro };
      const todo = new THREE.Group();
      g.add(todo);
      if (q.m === 0) estrella(todo, h, 0.62);
      else {
        // Dragón enroscado: la cabeza delante y el cuerpo haciendo eses
        cabezaDragon(todo, h).g.scale.setScalar(0.75);
        for (let i = 0; i < 8; i++) { const c = tramoDragon(todo, h, i, 8); c.position.set(-0.3 - i * 0.2, Math.sin(i * 1.1) * 0.35 - 0.05, -0.05 * i); c.scale.setScalar(0.75); }
      }
      return { g, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }) };
    }
    if (q.m !== 2 && aspecto.tinte) {
      // De cristal: cada trozo, de un color
      const g = new THREE.Group();
      const color = aspecto.tinte[this.usados.size % aspecto.tinte.length];
      const geo = new THREE.OctahedronGeometry(0.34).scale(0.75, 1.5, 0.45);
      const trozo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.15, flatShading: true }));
      trozo.add(new THREE.Mesh(geo, tinta));
      g.add(trozo);
      return { g, liberar: () => { geo.dispose(); (trozo.material as THREE.Material).dispose(); } };
    }
    const color = q.m === 2 ? 0xfff2a0 : aspecto.pelo ?? aspecto.torso;
    const g = new THREE.Group();
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(q.m === 2 ? 0.2 : 0.34, 1), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, flatShading: true }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(q.m === 2 ? 0.28 : 0.48, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    g.add(bola, halo);
    return { g, liberar: () => g.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } }) };
  }

  private dibujarTiros(dt: number, primera: boolean) {
    const vivos = new Set(this.arena.tiros);
    for (const [q, u] of this.usados) if (!vivos.has(q)) {
      u.o.g.visible = false;
      this.libres.get(u.clave)!.push(u.o);
      if (u.marca) { u.marca.removeFromParent(); u.marca.geometry.dispose(); (u.marca.material as THREE.Material).dispose(); }
      this.usados.delete(q);
    }
    for (const q of this.arena.tiros) {
      let u = this.usados.get(q);
      if (!u) {
        const clave = `${q.de.n}:${q.m}`;
        if (!this.libres.has(clave)) this.libres.set(clave, []);
        const o = this.libres.get(clave)!.pop() ?? this.crearObjeto(q);
        this.escena.add(o.g);
        this.usados.set(q, u = { o, clave });
        if (q.cae) {
          const mio = q.de.equipo === this.yo.equipo;
          u.marca = new THREE.Mesh(new THREE.RingGeometry(q.r * 0.86, q.r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mio ? 0x6cffa0 : 0xff3b4a, transparent: true, opacity: 0.85, depthWrite: false }));
          u.marca.position.set(q.x, 0.13, q.z);
          this.escena.add(u.marca);
        }
      }
      const { g } = u.o;
      g.visible = true;
      let [x, y, z] = [q.x, 1.05, q.z];
      if (q.cae) {
        const k = Math.min(1, q.t / q.cae.tarda);
        x = q.cae.ox + (q.x - q.cae.ox) * k;
        z = q.cae.oz + (q.z - q.cae.oz) * k;
        y = 1.1 + Math.sin(k * Math.PI) * 4.2 - k * 0.8;
      }
      g.position.set(x, y, z);
      g.scale.setScalar(q.esc * Math.min(1, 0.3 + q.t * 8));
      // De cara a la cámara, para que se reconozca lo que es
      if (primera) g.rotation.set(0, Math.atan2(this.camara.position.x - x, this.camara.position.z - z), 0);
      else g.rotation.set(-0.85, 0, 0);
      if (g.children[0]) g.children[0].rotation.z = q.esc > 1.3 ? Math.sin(q.t * 9) * 0.25 : q.t * 9;
      u.o.anima?.(this.tiempo, dt);
    }
  }

  // ---------- Efectos ----------

  private chispas(x: number, y: number, z: number, n: number, color: number, fuerza = 4) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const v = fuerza * (0.4 + Math.random());
      if (this.trozos.length >= 160) this.trozos.shift();
      this.trozos.push({ x, y, z, vx: Math.cos(a) * v, vy: 2 + Math.random() * fuerza, vz: Math.sin(a) * v, t: 0, e: 0.7 + Math.random() * 0.9 });
    }
    // El color va por hueco: basta con teñir los últimos
    for (let i = Math.max(0, this.trozos.length - n); i < this.trozos.length; i++) this.mallaTrozos.setColorAt(i, c);
    if (this.mallaTrozos.instanceColor) this.mallaTrozos.instanceColor.needsUpdate = true;
  }

  suceder(s: Suceso) {
    const cerca = Math.hypot(s.x - this.yo.x, s.z - this.yo.z);
    if (s.tipo === 'golpe') {
      this.cuerpos[s.a.n].muneco.destello();
      this.chispas(s.x, 1.2, s.z, 7, 0xffe27a);
      if (s.a === this.yo) this.tiembla = Math.min(0.5, this.tiembla + s.dano * 0.012);
    } else if (s.tipo === 'zona') {
      const color = s.de.equipo === this.yo.equipo ? 0x8affb4 : 0xff8a5a;
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }));
      const aro = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
      m.add(aro);
      m.position.set(s.x, 0.15, s.z);
      this.escena.add(m);
      this.zonas.push({ m, t: 0, r: s.r });
      this.chispas(s.x, 0.4, s.z, s.r > 3 ? 26 : 10, color, s.r > 3 ? 8 : 5);
      if (cerca < 9) this.tiembla = Math.min(0.5, this.tiembla + (s.r > 3 ? 0.35 : 0.08));
    } else if (s.tipo === 'cae') this.chispas(s.x, 1, s.z, 34, 0xffffff, 7);
    else if (s.tipo === 'caja') this.chispas(s.x, 1, s.z, 22, 0xc98a4a, 6);
    else if (s.tipo === 'estrella') this.chispas(s.x, 1, s.z, 12, 0xffd23f, 4);
    else if (s.tipo === 'choca') this.chispas(s.x, 1.1, s.z, 4, 0xffffff, 3);
    else if (s.tipo === 'ulti') {
      this.chispas(s.x, 1.4, s.z, 24, 0xffd23f, 7);
      if (s.de.ficha.id === 'error') {
        const m = ventana(this.escena, 'Error', 'El juego\nno responde', [], 0x1f5fe0, 4.6);
        m.position.set(s.x, 6, s.z);
        this.carteles.push({ m, t: 0 });
      }
      if (s.de.ficha.id === 'pesadilla') {
        const a = s.de.ficha.aspecto;
        const o = ojo(this.escena, 2.6, a.ojos ?? 0xffe14a, noche(a.torso, a.pelo ?? 0x9a5cff));
        o.g.position.set(s.x, 3, s.z);
        this.ojos.push({ o, t: 0 });
      }
      if (s.de.ficha.id === 'eclipse') {
        const m = agujero(this.escena, s.de.ficha.aspecto.pelo ?? 0xff7a1f, 0.1);
        m.position.set(s.x, 2.2, s.z);
        this.agujeros.push({ m, t: 0 });
      }
      if (s.de.ficha.id === 'calambre') {
        const m = letrero(this.escena, '¡ZAS!', s.de.ficha.aspecto.pelo ?? 0xff3fa8, 4.6);
        m.position.set(s.x, 6, s.z);
        this.carteles.push({ m, t: 0 });
      }
    }
  }

  private moverEfectos(dt: number) {
    const m4 = new THREE.Matrix4();
    this.trozos = this.trozos.filter((p) => (p.t += dt) < 0.7);
    this.trozos.forEach((p, i) => {
      p.vy -= 16 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.1, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const e = p.e * (1 - p.t / 0.7);
      this.mallaTrozos.setMatrixAt(i, m4.makeRotationY(p.t * 9 + i).scale(new THREE.Vector3(e, e, e)).setPosition(p.x, p.y, p.z));
    });
    this.mallaTrozos.count = this.trozos.length;
    this.mallaTrozos.instanceMatrix.needsUpdate = true;
    this.ojos = this.ojos.filter((e) => {
      e.t += dt;
      e.o.g.quaternion.copy(this.camara.quaternion);
      e.o.g.scale.setScalar(Math.max(0.01, Math.min(1, e.t * 6, (1.3 - e.t) * 6)));
      e.o.abre(Math.min(1, Math.max(0, e.t - 0.15) * 5, Math.max(0, 1.15 - e.t) * 7));
      if (e.t < 1.28) return true;
      e.o.g.removeFromParent();
      e.o.g.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
      return false;
    });
    this.agujeros = this.agujeros.filter((a) => {
      a.t += dt;
      a.m.scale.setScalar(Math.max(0.01, 6 * (a.t < 0.25 ? a.t * 4 : a.t < 0.9 ? 1 : (1.15 - a.t) * 4)));
      if (a.t < 1.14) return true;
      a.m.removeFromParent();
      a.m.geometry.dispose();
      (a.m.material as THREE.Material).dispose();
      return false;
    });
    // El letrero de Calambre cae de plano, rebota y se funde
    this.carteles = this.carteles.filter((c) => {
      c.t += dt;
      const cae = Math.min(1, c.t / 0.16);
      c.m.position.y = 6 - 4.6 * cae * cae + (c.t > 0.16 ? Math.abs(Math.sin((c.t - 0.16) * 14)) * 0.5 * Math.max(0, 1 - c.t * 1.6) : 0);
      c.m.quaternion.copy(this.camara.quaternion);
      const m = c.m.material as THREE.MeshBasicMaterial;
      m.opacity = c.t < 0.8 ? (Math.sin(c.t * 70) > -0.6 ? 1 : 0.35) : Math.max(0, 1 - (c.t - 0.8) * 4);
      if (c.t < 1.05) return true;
      c.m.removeFromParent();
      c.m.geometry.dispose();
      m.dispose();
      return false;
    });
    this.zonas = this.zonas.filter((z) => {
      z.t += dt;
      const k = Math.min(1, z.t / 0.45);
      z.m.scale.setScalar(z.r * (0.35 + 0.65 * Math.sqrt(k)));
      (z.m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
      ((z.m.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 1 - k;
      if (k < 1) return true;
      this.tirar(z.m);
      return false;
    });
    this.tiembla *= Math.exp(-dt * 7);
  }

  private dibujarCosas() {
    const { cajas, estrellas } = this.arena;
    for (const c of cajas) {
      let m = this.cajas.get(c);
      if (!m) {
        m = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.35, 1.5, 3, 0.12), dibujo(0xc98a4a));
        for (const [w, h, d, y] of [[1.6, 0.2, 1.6, 0.5], [1.6, 0.2, 1.6, -0.5], [0.24, 1.37, 1.58, 0], [1.58, 1.37, 0.24, 0]]) {
          const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dibujo(0x7d4e2a));
          t.position.y = y;
          m.add(t);
        }
        const e = new THREE.Mesh(this.geoEstrella, this.matEstrella);
        e.rotation.x = -Math.PI / 2;
        e.position.y = 0.72;
        m.add(e);
        m.castShadow = true;
        this.escena.add(m);
        this.cajas.set(c, m);
      }
      const g = Math.max(0, 0.25 - c.golpe) * 4;
      m.position.set(c.x + Math.sin(this.tiempo * 70) * g * 0.08, 0.7, c.z);
      m.scale.set(1 + g * 0.12, 1 - g * 0.12, 1 + g * 0.12);
    }
    for (const [c, m] of this.cajas) if (!cajas.includes(c as never)) { m.removeFromParent(); this.cajas.delete(c); }
    for (const e of estrellas) {
      let m = this.estrellas.get(e);
      if (!m) {
        m = new THREE.Mesh(this.geoEstrella, this.matEstrella);
        this.escena.add(m);
        this.estrellas.set(e, m);
      }
      m.position.set(e.x, 0.85 + Math.abs(Math.sin(e.t * 3)) * 0.35, e.z);
      m.rotation.set(-0.4, e.t * 2.5, 0);
    }
    for (const [e, m] of this.estrellas) if (!estrellas.includes(e as never)) { m.removeFromParent(); this.estrellas.delete(e); }
    // La nube: cuatro bloques alrededor de lo que queda libre
    const s = this.arena.seguro;
    const f = MITAD + 14;
    const l = f - s;
    ([[0, -(s + l / 2), f * 2, l], [0, s + l / 2, f * 2, l], [-(s + l / 2), 0, l, s * 2], [s + l / 2, 0, l, s * 2]] as const).forEach(([x, z, w, d], i) => {
      const m = this.niebla[i];
      m.visible = this.arena.nube && w > 0.01 && d > 0.01;
      m.position.set(x, 1.35 + Math.sin(this.tiempo * 1.7) * 0.08, z);
      m.scale.set(Math.max(0.01, w), 2.7, Math.max(0.01, d));
    });
    this.agua.forEach((a) => { a.position.x = Math.sin(this.tiempo * 0.9) * 0.18; });
  }

  // ---------- Apuntar y cámaras ----------

  private crearMira() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false });
    const linea = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
    const circulo = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), mat);
    g.add(linea, circulo);
    return g;
  }

  /** Decide hacia dónde se apunta: con el ratón, donde esté; sin él, al rival más cercano. */
  apuntar(mando: MandoArena) {
    const { yo } = this;
    const m = yo.mando;
    if (mando.camara === 'primera') {
      const g = mando.giro;
      m.ax = Math.sin(g);
      m.az = Math.cos(g);
      m.lejos = mando.alto < -0.02 ? OJOS / Math.tan(-mando.alto) : 99;
      // Una ayudita: si casi le das, le das
      const e = this.arena.enCono(yo, yo.estilo.ataque.alcance + 2, 0.13);
      if (e) this.hacia(e);
      return;
    }
    if (mando.conRaton) {
      this.rayo.setFromCamera(new THREE.Vector2(mando.raton.x, mando.raton.y), this.camara);
      const { origin: o, direction: d } = this.rayo.ray;
      const k = (0.9 - o.y) / d.y;
      const [x, z] = [o.x + d.x * k - yo.x, o.z + d.z * k - yo.z];
      const l = Math.hypot(x, z);
      if (l > 0.2) { m.ax = x / l; m.az = z / l; m.lejos = l; }
      return;
    }
    const e = this.arena.cercano(yo, yo.estilo.ataque.alcance + 2);
    if (e) return this.hacia(e);
    const l = Math.hypot(m.mx, m.mz);
    if (l) { m.ax = m.mx / l; m.az = m.mz / l; }
    m.lejos = yo.estilo.ataque.alcance * 0.7;
  }
  private hacia(e: { x: number; z: number }) {
    const m = this.yo.mando;
    const l = Math.hypot(e.x - this.yo.x, e.z - this.yo.z) || 1;
    m.ax = (e.x - this.yo.x) / l;
    m.az = (e.z - this.yo.z) / l;
    m.lejos = l;
  }

  private moverCamara(dt: number, mando: MandoArena, sigue: Jugador, primera: boolean) {
    const s = this.tiembla;
    const azar = () => (Math.random() - 0.5) * s;
    this.camara.aspect = innerWidth / innerHeight;
    this.camara.fov = primera ? 74 : 30;
    this.manos.visible = primera && this.yo.vivo && !this.arena.fin;
    this.escena.fog = primera ? this.escena.fog : null;
    if (primera) {
      this.escena.fog ??= new THREE.Fog(this.arena.mapa.cielo, 45, 95);
      const mio = sigue === this.yo;
      const g = mio ? mando.giro : sigue.giro;
      const anda = Math.min(1, Math.hypot(sigue.vx, sigue.vz) / 4);
      const alto = sigue.salto ? Math.sin(Math.min(1, sigue.salto.t) * Math.PI) * 4.5 : 0;
      const bote = Math.sin(this.tiempo * 11) * 0.035 * anda;
      if (mio) this.camara.position.set(sigue.x + azar() * 0.3, OJOS + alto + bote + (sigue.gigante > 0 ? 0.6 : 0), sigue.z + azar() * 0.3);
      else this.camara.position.set(sigue.x - Math.sin(g) * 4, 3.4, sigue.z - Math.cos(g) * 4); // ya has caído: detrás de quien sigue
      // La cámara mira hacia −z, los luchadores hacia +z
      this.camara.rotation.set(mio ? mando.alto : -0.35, g + Math.PI, 0, 'YXZ');
      const golpe = Math.max(0, 1 - this.yo.pego / 0.28);
      for (const mano of this.manos.children) {
        const { lado } = mano.userData;
        const pega = lado > 0 ? Math.sin(golpe * Math.PI) : 0;
        mano.position.set(0.27 * lado - pega * 0.12 * lado, -0.29 + Math.sin(this.tiempo * 11 + lado) * 0.014 * anda + pega * 0.06, -0.55 - pega * 0.28);
      }
      if (this.arma) this.arma.visible = this.yo.municion >= 1;
    } else {
      // Se adelanta un poco hacia donde apuntas
      const m = sigue.mando;
      const k = 1 - Math.exp(-dt * 7);
      const lejos = mando.conRaton && sigue === this.yo ? Math.min(3.2, m.lejos * 0.22) : 0;
      const tope = MITAD - 7;
      this.foco.x += (THREE.MathUtils.clamp(sigue.x + m.ax * lejos, -tope, tope) - this.foco.x) * k;
      this.foco.z += (THREE.MathUtils.clamp(sigue.z + m.az * lejos, -tope + 1, tope + 3) - this.foco.z) * k;
      const ancho = Math.max(1, 1.5 / this.camara.aspect);
      this.camara.position.set(this.foco.x + azar(), 24.5 * ancho, this.foco.z + 18 * ancho + azar());
      this.camara.lookAt(this.foco.x, 0, this.foco.z - 0.6);
    }
    this.camara.updateProjectionMatrix();
    this.sol.target.position.set(sigue.x, 0, sigue.z);
    this.sol.position.set(sigue.x - 10, 26, sigue.z + 9);
  }

  actualizar(dt: number, mando: MandoArena) {
    this.tiempo += dt;
    const { yo, arena } = this;
    const primera = mando.camara === 'primera';
    // Si has caído, se sigue a tu compañero o a quien vaya ganando
    const sigue = yo.vivo && !arena.fin ? yo : arena.jugadores.find((j) => j.vivo && j.equipo === yo.equipo) ?? arena.jugadores.find((j) => j.vivo) ?? yo;
    this.moverCamara(dt, mando, sigue, primera && !(arena.fin && yo.puesto === 1));
    this.moverMatas(dt, false, primera && yo.vivo);
    this.cuerpos.forEach((c, i) => this.dibujarCuerpo(c, i, dt, primera));
    this.dibujarTiros(dt, primera);
    this.dibujarCosas();
    this.moverEfectos(dt);
    const a = yo.estilo.ataque;
    this.mira.visible = !primera && yo.vivo && !arena.fin;
    this.mira.position.set(yo.x, 0.12, yo.z);
    this.mira.rotation.y = Math.atan2(yo.mando.ax, yo.mando.az);
    const [linea, circulo] = this.mira.children;
    const bomba = yo.estilo.forma === 'bomba';
    const l = bomba ? Math.max(1.5, Math.min(a.alcance, yo.mando.lejos)) : a.alcance;
    linea.scale.set(bomba ? 0.12 : yo.estilo.forma === 'abanico' ? 2.4 : a.r * 1.7, 1, l);
    circulo.visible = bomba;
    circulo.position.z = l;
    circulo.scale.setScalar(a.r);
  }

  private tirar(o: THREE.Object3D) {
    o.removeFromParent();
    o.traverse((x) => {
      if (!(x instanceof THREE.Mesh) && !(x instanceof THREE.Sprite)) return;
      x.geometry.dispose();
      const m = x.material as THREE.MeshBasicMaterial;
      m.map?.dispose();
      m.dispose();
      if (x instanceof THREE.InstancedMesh) x.dispose();
    });
  }

  liberar() {
    for (const c of this.cuerpos) { c.muneco.liberar(); c.mascota?.liberar(); }
    for (const o of [...this.libres.values()].flat()) o.liberar();
    for (const u of this.usados.values()) u.o.liberar();
    this.combate.liberar();
    this.escena.environment = null;
    for (const o of [...this.escena.children]) this.tirar(o);
    this.sol.shadow.map?.dispose();
  }
}
