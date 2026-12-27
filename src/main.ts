import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import RAPIER from '@dimforge/rapier2d-compat';
import './estilo.css';
import { Bot } from './bot';
import { partidas, COSTE_PODER, Combate, DURA_COLADA, DURA_CUMBRE, DURA_GIGANTE, BUSCA_HABITACION, CAIDA, DURA_CINTA, DURA_PLAZO, ELIGE_DUELO, PRODUCTOS, type Duelo, DURA_FACTURA, DURA_POMPON, DURA_PUBLICO, DURA_MERIENDA, DURA_SOPA, PASO, TOQUES, ordenVacia, type Luchador } from './combate';
import { Partida } from './arena/partida';
import { ARENAS } from './arena/mapas';
import { Ceras } from './ceras';
import { Efectos } from './efectos';
import { crearEscenario, type Escenario } from './escenario';
import { MAPAS, type Mapa } from './mapas';
import { Fisicas } from './fisicas';
import { DonaArana, Dragonazo, Eclipse, Enterrador, Fallo, Golem, Ciro, Bufon, Tajo, SinSol, Caido, Kraken, MilViboras, ReyCuervo, Tresmuertes, JefeFinal, Mimico, Pesadilla } from './trucos';
import { MascotaMuneco } from './mascota-muneco';
import { MASCOTAS, Mascota, PRECIO_MASCOTA, mascotasDe } from './mascotas';
import { Muneco } from './muneco';
import { PERSONAJES, enEco, enSombra } from './personajes';
import { NIVEL_MAXIMO, progreso } from './progreso';
import { Suerte } from './suerte';
import { Pendientes } from './luego';
import { VistaTruco } from './trucos-vista';
import { SKINS, conSkin, nombreSkin, skinsDe, type IdSkin } from './skins';
import { activarSonido, sonido } from './sonido';
import { Teclado } from './teclado';
import { Vidriera } from './trucos';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const RONDAS_PARA_GANAR = 2;
const SEGUNDOS = 60;

type Fase = 'arena' | 'finArena' | 'menu' | 'presentacion' | 'pelea' | 'finRonda' | 'finCombate';

await RAPIER.init();

const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('lienzo'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
let turnoSombra = false;
renderer.toneMapping = THREE.NeutralToneMapping;
const escena = new THREE.Scene();
// Luz ambiente con reflejos: da volumen a los materiales.
const AMBIENTE = 0.4;
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = AMBIENTE;
const camara = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
const efectos = new Efectos(escena);
const teclado = new Teclado();

/** Telón negro justo detrás de los luchadores; con las luces apagadas solo quedan ojos y llamas. */
const telon = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 60),
  new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0, fog: false }),
);
telon.position.z = -0.95;
escena.add(telon);
let escenario: Escenario | null = null;
let luces: { luz: THREE.Light; intensidad: number }[] = [];
let mapa = MAPAS[0];
let entrenando = false;
/** Modo todos contra todos: se juega en la arena, vista desde arriba o en primera persona. */
let todos = false;
let partida: Partida | null = null;
let arena = ARENAS[0];
function ponerMapa(nuevo: Mapa) {
  mapa = nuevo;
  escenario?.liberar();
  escenario = crearEscenario(escena, mapa);
  luces = escenario.luces.map((luz) => ({ luz, intensidad: luz.intensity }));
}
let oscuridad = 0;

function crearCartel(texto: string, ancho = 512) {
  const el = document.createElement('canvas');
  el.width = ancho;
  el.height = 128;
  const c = el.getContext('2d')!;
  c.font = '900 84px system-ui, sans-serif';
  // Los gritos largos encogen hasta caber
  const cabe = (ancho - 36) / c.measureText(texto).width;
  if (cabe < 1) c.font = `900 ${Math.floor(84 * cabe)}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 18;
  c.lineJoin = 'round';
  c.strokeStyle = '#14101c';
  c.strokeText(texto, ancho / 2, 64);
  c.fillStyle = '#ffffff';
  c.fillText(texto, ancho / 2, 64);
  const mapa = new THREE.CanvasTexture(el);
  mapa.colorSpace = THREE.SRGBColorSpace;
  const cartel = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, depthTest: false }));
  cartel.scale.set(1.9, 0.475, 1);
  cartel.visible = false;
  escena.add(cartel);
  return cartel;
}
const perdon = crearCartel('¡Perdón!');
const toctoc = crearCartel('Toc, toc');
let quedaToc = 0;
const gracias = crearCartel('Gracias por su compra', 1100);
gracias.scale.set(3.6, 0.42, 1);
let quedaGracias = 0;
const burp = crearCartel('¡BUUURP!');
burp.scale.set(3.4, 0.85, 1);
let quedaBurp = 0;
let quedaPerdon = 0;
/** En dúo hay mucho lío: marca cuál eres. */
const marca = crearCartel('TÚ');
marca.scale.set(1.7, 0.425, 1);
let aplaudido = false;

/** Agua de la ulti de marea: sube y baja según haga falta. */
const agua = new THREE.Mesh(
  new THREE.BoxGeometry(60, 8, 9),
  new THREE.MeshBasicMaterial({ color: 0x2a9fc4, transparent: true, opacity: 0.36, depthWrite: false }),
);
agua.position.set(0, -4.5, -0.5);
agua.visible = false;
escena.add(agua);

function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

let fase: Fase = 'menu';
/** Qué se ve cuando no se está peleando. */
type Pantalla = 'inicio' | 'luchadores' | 'modos' | 'tienda';
let pantalla: Pantalla = 'inicio';
let pausa = false;
let reloj = 0; // segundos dentro de la fase actual
let tiempo = SEGUNDOS;
let ronda = 1;
let victorias = [0, 0];
let ganador: number | null = null;
let congelado = 0; // pequeña pausa en cada impacto, da sensación de peso
/** Tú, rival, compañero y segundo rival; los dos últimos solo cuentan en dúo. */
let eleccion = [0, 1, 2, 3];
let duo = false;
/** A quién se le está eligiendo luchador: 0 eres tú, 2 tu compañero. */
let eligiendo = 0;
/** Con la tienda abierta, lo que se está mirando. */
let vitrina: { personaje: number; skin: IdSkin; mascota?: string } | null = null;
let combate!: Combate;
let munecos: Muneco[] = [];
/** Solo existe para quien tiene poderes de sombra. */
/** Los luchadores que son varios: un muñeco por cada uno; en `munecos` va el que pelea. */
let grupos: (Muneco[] | null)[] = [];
let mascotas: (MascotaMuneco | null)[] = [];
/** Segundos que le quedan en pantalla a quien acaba de ser relevado. */
let salida: number[] = [];
let sombras: (Muneco | null)[] = [];
/** Los ecos de quien graba: hasta tres a la vez. */
let ecos: Muneco[][] = [];
let botsSombra: Bot[] = [];
let bots: Bot[] = [];
let fisicas: Fisicas | null = null;

const alAzar = <T,>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

/** Va con las copas de tu luchador: al cambiar de luchador, cambia. */
const nivelRival = () => progreso.nivelDe(PERSONAJES[eleccion[0]].id);

function sortearRival() {
  // Los rotísimos no salen de rivales hasta que se tiene algo de nivel.
  const libres = PERSONAJES.map((_, i) => i).filter((i) => !PERSONAJES[i].solo && nivelRival() >= (PERSONAJES[i].jefe?.nivel ?? 0) && i !== eleccion[0] && (!duo || i !== eleccion[2]));
  eleccion[1] = alAzar(libres);
  eleccion[3] = alAzar(libres.filter((i) => i !== eleccion[1]));
}

/** Rival y mapa nuevos; el mapa nunca se repite dos veces seguidas. */
function sortear() {
  ponerMapa(alAzar(MAPAS.filter((m) => !escenario || m !== mapa)));
  arena = alAzar(ARENAS.filter((a) => a !== arena));
  sortearRival();
  montarLuchadores();
}

function montarLuchadores() {
  const fichas = (duo && !vitrina ? eleccion : eleccion.slice(0, 2)).map((n, i) => {
    if (i % 2) return PERSONAJES[n];
    if (vitrina) return conSkin(PERSONAJES[vitrina.personaje], vitrina.skin);
    return conSkin(PERSONAJES[n], progreso.puesta(PERSONAJES[n].id));
  });
  combate?.liberar();
  new Set([...munecos, ...sombras, ...ecos.flat(), ...grupos.flatMap((g) => g ?? [])]).forEach((m) => m?.liberar());
  combate = new Combate(fichas[0], fichas[1], mapa, fichas.slice(2));
  mascotas.forEach((m) => m?.liberar());
  mascotas = combate.luchadores.map((l, i) => {
    // Las compradas acompañan al jugador y a su pareja.
    const p = vitrina ? PERSONAJES[vitrina.personaje] : PERSONAJES[eleccion[i]];
    const id = i % 2 ? null : vitrina?.mascota || progreso.mascotaDe(p.id);
    if (!id) return null;
    l.mascota = new Mascota(id, l);
    const m = new MascotaMuneco(l.mascota);
    escena.add(...m.objetos);
    return m;
  });
  fisicas?.liberar();
  fisicas = new Fisicas(mapa, combate.luchadores);
  escena.add(fisicas.malla);
  grupos = fichas.map((f) => f.formas?.map((x) => new Muneco(x)) ?? null);
  munecos = fichas.map((f, i) => grupos[i]?.[0] ?? new Muneco(f));
  salida = fichas.map(() => 0);
  const todos = [...new Set([...munecos, ...grupos.flatMap((g) => g ?? [])])];
  // Botones, dedos, pestañas… su sombra ni se ve.
  todos.forEach((m) => m.raiz.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.castShadow) return;
    o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius < 0.09) o.castShadow = false;
  }));
  sombras = fichas.map((f) => (f.poder === 'sombra' ? new Muneco(enSombra(f)) : null));
  ecos = fichas.map((f) => (f.poder === 'eco' ? [0, 1, 2].map(() => new Muneco(enEco(f))) : []));
  ecos.flat().forEach((e) => { e.hacerEco(); e.raiz.visible = false; escena.add(e.raiz); });
  todos.forEach((m) => escena.add(...m.grupos));
  sombras.forEach((s) => { if (s) { s.raiz.visible = false; escena.add(s.raiz); } });
  fichas.forEach((f, i) => { 
    $(`nombre${i}`).textContent = f.nombre;
  });
  $('pareja2').hidden = $('pareja3').hidden = fichas.length < 4;
  const poder = fichas[0].poder;
  $('ayudaPoder').hidden = !poder;
  const truco = combate.luchadores[0].truco;
  if (poder) $('textoPoder').textContent = truco ? `${truco.ayuda[0]} (W, W: ${truco.ayuda[1]}; con poca vida, O: ulti)` : { gancho: 'gancho (W + I: a la plataforma; con poca vida, O: ulti)', burbuja: 'burbuja (W en el aire: escalón, hasta 3; con poca vida, O: ulti)', sombra: 'sombra (con poca vida, O: ulti)', onda: 'campanazo (S en el aire: picado; con poca vida, O: ulti)', timon: 'timón (W, W: flotar; con poca vida, O: ulti)', susto: 'transparente (W, W: brinco atrás; con poca vida, O: ulti)', fideo: 'fideo (W, W: vapor; con poca vida, O: ulti)', sello: 'sello (W, W: paraguas; con poca vida, O: ulti)', jersey: 'jersey (W, W: ventiladores; con poca vida, O: ulti)', aspiradora: 'bostezo que atrae (W, W: culetazo; con poca vida, O: ulti)', tendido: 'pinza (W, W: planear; con poca vida, O: ulti)', aro: 'aro de fuego (W, W: trapecio; con poca vida, O: ulti)', paquete: 'paquete sorpresa (W, W: peonza; con poca vida, O: ulti)', enjambre: 'abejas (W, W: en volandas; con poca vida, O: ulti)', endosar: 'tirarle lo que tienes pendiente (W, W: siesta; con poca vida, O: ulti)', volado: 'cara o cruz (W, W: palomas; con poca vida, O: ulti)', novale: 'el daño de antes no vale (W, W: el suelo es lava; J da de lejos; con poca vida, O: ulti)', voltear: 'gravedad al revés (W, W y mantener: volar; con poca vida, O: ulti)', pausa: 'pausar al rival (W, W: aparecer detrás; con poca vida, O: ulti)', puerta: 'dejar puerta, y otra vez I: salir por ella (con poca vida, O: ulti)', eco: 'grabar, y otra vez I: que tu eco lo repita (con poca vida, O: ulti)', producto: 'siguiente producto (W, W: chorro; con poca vida, O: ulti)', cambio: 'cambiar: tijera → piedra → papel (con poca vida, O: ulti)' }[poder as Exclude<typeof poder, 'truco'>];
}

// ---------- Interfaz ----------

function mensaje(texto: string, pequeno = '') {
  $('mensaje').textContent = texto;
  $('submensaje').textContent = pequeno;
  $('aviso').classList.toggle('visible', texto !== '');
}

/** Mientras dura una pantalla azul o un pasillo de pesadilla, no hay campo. */
let campoOculto: THREE.Object3D[] = [];
function esconderCampo() {
  for (const o of campoOculto) o.visible = true;
  campoOculto = [];
  if (fase === 'menu' || !combate.luchadores.some((l) => l.truco?.sinCampo)) return;
  for (const o of [...(escenario?.grupo.children ?? []), ...(fisicas ? [fisicas.malla] : [])]) {
    if (!o.visible || o instanceof THREE.Light) continue;
    // Las luces pueden ir dentro de un grupo: ese no se apaga
    let luz = false;
    o.traverse((x) => { luz ||= x instanceof THREE.Light; });
    if (luz) continue;
    o.visible = false;
    campoOculto.push(o);
  }
}

/** Lo que Error le hace a la imagen: tirones, rivales partidos y la pantalla hecha pedazos. */
const cortes = $<HTMLCanvasElement>('cortes');
const tijera = cortes.getContext('2d')!;
const foto = document.createElement('canvas');
let fotoHecha = false;
let pedazos = 9;
function cortarImagen(dt: number) {
  const fallos = fase === 'menu' ? [] : combate.luchadores.map((l) => l.truco).filter((t): t is Fallo => t instanceof Fallo);
  const gl = renderer.domElement;
  const [w, h] = [gl.width, gl.height];
  const azul = fallos.find((f) => f.azul && f.azul.t > Fallo.AZUL - 0.12);
  if (azul && !fotoHecha) {
    foto.width = w;
    foto.height = h;
    foto.getContext('2d')!.drawImage(gl, 0, 0);
    fotoHecha = true;
  } else if (fotoHecha && !fallos.some((f) => f.azul)) {
    fotoHecha = false;
    pedazos = fase === 'pelea' || fase === 'finRonda' || fase === 'finCombate' ? 0 : 9;
  }
  if (!pausa) pedazos += dt;
  const tiron = Math.max(0, ...fallos.map((f) => f.tirones));
  const partidos = fallos.flatMap((f) => [...f.partidos]);
  const tajo = fase === 'menu' ? undefined : combate.luchadores.map((l) => l.truco).find((t): t is Tajo => t instanceof Tajo && (t.partida > 0 || t.mil !== null));
  // En «Mil cortes» el mundo se queda sin color; las líneas van en el lienzo de encima, que sí lo tiene
  const gris = tajo?.mil ? Math.min(1, tajo.mil.t * 3, (Tajo.PARTE + 0.8 - tajo.mil.t) * 4) : 0;
  gl.style.filter = gris > 0 ? `grayscale(${gris}) contrast(${1 + gris * 0.35})` : '';
  const hay = tiron > 0 || partidos.length > 0 || pedazos < 1 || tajo !== undefined;
  cortes.style.display = hay ? 'block' : 'none';
  if (!hay) return;
  if (cortes.width !== w || cortes.height !== h) { cortes.width = w; cortes.height = h; }
  tijera.clearRect(0, 0, w, h);
  const punto = (x: number, y: number) => { enPantalla.set(x, y, 0).project(camara); return [((enPantalla.x + 1) / 2) * w, ((1 - enPantalla.y) / 2) * h]; };
  for (const [e, t] of partidos) {
    const [x0, y0] = punto(e.x - 1.3, e.y + 2.35);
    const [x1, y1] = punto(e.x + 1.3, e.y - 0.05);
    const corte = punto(e.x, e.y + 1.15)[1];
    const d = (t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3) * (x1 - x0) * 0.17 + (Math.floor(t * 20) % 3) * 2;
    const [ancho, alto] = [x1 - x0, y1 - y0];
    if (x0 < 0 || y0 < 0 || x1 > w || y1 > h || alto < 4) continue;
    tijera.drawImage(gl, x0, y0, ancho, corte - y0, x0 + d, y0, ancho, corte - y0);
    tijera.drawImage(gl, x0, corte, ancho, y1 - corte, x0 - d, corte, ancho, y1 - corte);
    tijera.fillStyle = '#ffffff';
    tijera.fillRect(x0 - d, corte - 2, ancho + d * 2, 4);
  }
  if (tiron > 0) for (let i = 0; i < 13; i++) {
    const alto = h * (0.02 + Math.random() * 0.07);
    const y = Math.random() * (h - alto);
    tijera.drawImage(gl, 0, y, w, alto, (Math.random() - 0.5) * w * 0.12, y, w, alto);
    if (i % 4) continue;
    tijera.fillStyle = ['rgb(47 224 255 / .45)', 'rgb(255 63 180 / .45)', 'rgb(255 226 63 / .4)', 'rgb(93 255 122 / .4)'][(i / 4) | 0];
    tijera.fillRect(Math.random() * w * 0.7, y, w * 0.3, alto * 0.5);
  }
  if (tajo) cortarConEspada(tajo, gl, w, h, punto);
  if (pedazos < 1) {
    // Cada trozo de la foto cae girando por su cuenta
    const [nx, ny] = [9, 5];
    const esquina = (i: number, j: number) => [((i + (i % nx ? Math.sin(i * 7 + j * 13) * 0.32 : 0)) / nx) * w, ((j + (j % ny ? Math.sin(i * 11 + j * 5) * 0.32 : 0)) / ny) * h];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const mitad of [0, 1]) {
      const ps = mitad ? [esquina(i, j), esquina(i + 1, j), esquina(i + 1, j + 1)] : [esquina(i, j), esquina(i + 1, j + 1), esquina(i, j + 1)];
      const [cx, cy] = [(ps[0][0] + ps[1][0] + ps[2][0]) / 3, (ps[0][1] + ps[1][1] + ps[2][1]) / 3];
      const n = i * 10 + j * 2 + mitad;
      const t = Math.max(0, pedazos - 0.08 - ((n * 0.618) % 1) * 0.22);
      tijera.save();
      tijera.globalAlpha = Math.max(0, 1 - t * 1.15);
      tijera.translate(cx + (cx - w / 2) * t * 0.7, cy + h * (t * t * 1.9 - t * 0.25));
      tijera.rotate(Math.sin(n * 3) * t * 3);
      tijera.beginPath();
      ps.forEach(([x, y], k) => (k ? tijera.lineTo(x - cx, y - cy) : tijera.moveTo(x - cx, y - cy)));
      tijera.closePath();
      tijera.lineWidth = 3;
      tijera.strokeStyle = '#ffffff';
      tijera.stroke();
      tijera.clip();
      tijera.drawImage(foto, -cx, -cy);
      tijera.restore();
    }
  }
}

/** Parte la imagen en tiras paralelas que resbalan una sobre otra. */
function tiras(gl: HTMLCanvasElement, w: number, h: number, n: number, an: number, d: number, color: string) {
  const L = Math.hypot(w, h);
  tijera.fillStyle = '#140a16';
  tijera.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const [y0, y1] = [i ? (i / n - 0.5) * L : -L, i < n - 1 ? ((i + 1) / n - 0.5) * L : L];
    const s = (i % 2 ? 1 : -1) * d * (n > 2 ? 0.7 + ((i * 0.618) % 1) * 0.6 : 1);
    tijera.save();
    tijera.translate(w / 2, h / 2);
    tijera.rotate(an);
    tijera.beginPath();
    tijera.rect(-L, y0, L * 2, y1 - y0);
    tijera.clip();
    tijera.translate(s, 0);
    tijera.rotate(-an);
    tijera.drawImage(gl, -w / 2, -h / 2);
    tijera.restore();
  }
  tijera.save();
  tijera.translate(w / 2, h / 2);
  tijera.rotate(an);
  for (let i = 1; i < n; i++) for (const [g, c] of [[h * 0.014, color], [h * 0.005, '#ffffff']] as const) { tijera.fillStyle = c; tijera.fillRect(-L, (i / n - 0.5) * L - g / 2, L * 2, g); }
  tijera.restore();
}

function cortarConEspada(tajo: Tajo, gl: HTMLCanvasElement, w: number, h: number, punto: (x: number, y: number) => number[]) {
  const m = tajo.mil;
  if (!m) {
    // Las dos mitades van y vienen
    const t = 6 - tajo.partida;
    const abre = Math.min(1, t * 5, tajo.partida * 3);
    tiras(gl, w, h, 2, -0.42 + Math.sin(t * 0.8) * 0.12, abre * w * (0.075 + Math.sin(t * 1.7) * 0.045), '#ff2f45');
    return;
  }
  if (m.t > Tajo.PARTE) {
    const u = m.t - Tajo.PARTE;
    tijera.filter = `grayscale(${Math.max(0, 1 - u * 2)})`;
    tiras(gl, w, h, 9, 0.5, Math.sin(Math.min(1, u / 0.75) * Math.PI) * w * 0.09, '#ff2f45');
    tijera.filter = 'none';
    return;
  }
  for (const q of m.lineas) {
    if (m.t < q.t) continue;
    const k = Math.min(1, (m.t - q.t) * 9);
    const [x0, y0] = punto(q.x + Math.sin(q.an) * 9, m.y + 1 + Math.cos(q.an) * 9);
    const [x1, y1] = punto(q.x - Math.sin(q.an) * 5, m.y + 1 - Math.cos(q.an) * 5);
    for (const [g, c] of [[h * 0.012, 'rgb(255 47 69 / .5)'], [h * 0.005, m.t > Tajo.CLIC ? '#ffffff' : '#ff2f45']] as const) { tijera.strokeStyle = c; tijera.lineWidth = g; tijera.beginPath(); tijera.moveTo(x0, y0); tijera.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); tijera.stroke(); }
  }
}

/** Plataformas que ha partido Tajo: no se ven hasta la ronda siguiente. */
function esconderPartidas() {
  for (const o of escenario?.grupo.children ?? []) if (o.userData.plataforma) o.visible = !partidas.has(o.userData.plataforma);
}

/** El trozo de barra que ha cortado Tajo se cae, y ese hueco ya no se rellena. */
const topes = [100, 100, 100, 100];
function cortarBarras() {
  combate.luchadores.forEach((l, i) => {
    const tope = fase === 'menu' ? 100 : l.tope;
    if (tope === topes[i]) return;
    const barra = $(`vida${i}`).parentElement!;
    let hueco = barra.querySelector<HTMLElement>('.cortado');
    if (!hueco) { hueco = document.createElement('b'); hueco.className = 'cortado'; barra.append(hueco); }
    const b = barra.getBoundingClientRect();
    const derecha = getComputedStyle($(`vida${i}`)).transformOrigin.startsWith('0');
    hueco.style.width = `${100 - tope}%`;
    hueco.style[derecha ? 'right' : 'left'] = '0';
    if (tope < topes[i]) {
      const trozo = document.createElement('div');
      trozo.className = 'trozo';
      const ancho = (b.width * (topes[i] - tope)) / 100;
      Object.assign(trozo.style, { width: `${ancho}px`, height: `${b.height}px`, top: `${b.top}px`, left: `${derecha ? b.left + (b.width * tope) / 100 : b.right - (b.width * topes[i]) / 100}px` });
      trozo.onanimationend = () => trozo.remove();
      document.body.append(trozo);
    }
    topes[i] = tope;
  });
}

/** La ulti de Eclipse se lleva hasta la barra de vida del rival. */
const arrancadas = new Set<number>();
const enPantalla = new THREE.Vector3();
function arrancarBarras() {
  combate.luchadores.forEach((l, i) => {
    const c = l.enemigos.map((e) => (e.truco instanceof Eclipse ? e.truco.colapso : null)).find(Boolean);
    const barra = $(`vida${i}`).parentElement!;
    if (!c || c.t < Eclipse.INTRO || fase === 'menu') {
      if (arrancadas.delete(i)) barra.style.transform = barra.style.opacity = '';
      return;
    }
    arrancadas.add(i);
    barra.style.transform = '';
    const b = barra.getBoundingClientRect();
    const p = renderer.domElement.getBoundingClientRect();
    enPantalla.set(c.x, c.y, 0).project(camara);
    const k = Math.min(1, (c.t - Eclipse.INTRO) / (Eclipse.TRAGA - Eclipse.INTRO - 0.35));
    const e = k * k * k;
    const x = (p.left + ((enPantalla.x + 1) / 2) * p.width - b.left - b.width / 2) * e;
    const y = (p.top + ((1 - enPantalla.y) / 2) * p.height - b.top - b.height / 2) * e;
    const tiembla = k < 0.35 ? Math.sin(c.t * 70) * 4 : 0;
    barra.style.transform = `translate(${x + tiembla}px, ${y + k * 26 * (1 - k)}px) rotate(${(i % 2 ? -1 : 1) * e * 400}deg) scale(${Math.max(0.02, 1 - e)}, ${(1 + k * 1.6) * (1 - e) + 0.02})`;
    barra.style.opacity = k >= 1 ? '0' : '1';
  });
}

function pintarMarcador() {
  combate.luchadores.forEach((l, i) => {
    $(`vida${i}`).style.transform = `scaleX(${l.vida / 100})`;
    $(`dano${i}`).style.transform = `scaleX(${l.vida / 100})`;
    if (l.ficha.poder === 'eco') $(`nombre${i}`).textContent = l.ficha.nombre + (!l.cinta ? '' : l.cinta.lista ? ' · ▶ cinta lista' : ` · ● grabando ${(DURA_CINTA - l.cinta.marcos.length * PASO).toFixed(1)}`);
    if (l.ficha.poder === 'producto') $(`nombre${i}`).textContent = `${l.ficha.nombre} · ${PRODUCTOS[l.producto]}`;
    if (l.ficha.aplaza) $(`nombre${i}`).textContent = l.ficha.nombre + (l.debe >= 0.5 ? ` · ${Math.ceil(l.debe)} para luego` : '');
    if (l.truco) $(`nombre${i}`).textContent = l.ficha.nombre + (l.truco.marcador && ` · ${l.truco.marcador}`);
    if (l.ficha.apodo) $(`nombre${i}`).textContent = `${l.ficha.nombre} · ${l.ficha.apodo}`;
    if (i > 1) return; // de los compañeros solo se ve la vida
    $(`guardia${i}`).style.transform = `scaleX(${Math.max(0, l.guardia) / 100})`;
    $(`energia${i}`).style.transform = `scaleX(${l.energia / 100})`;
    $(`energia${i}`).classList.toggle('lista', l.energia >= COSTE_PODER);
    $(`rondas${i}`).textContent = '★'.repeat(victorias[i]) + '☆'.repeat(RONDAS_PARA_GANAR - victorias[i]);
  });
  arrancarBarras();
  cortarBarras();
  const yo = combate.luchadores[0];
  $('ciego').style.opacity = String(Math.min(1, yo.ciego * 1.6) * (fase === 'pelea' ? 0.93 : 0));
  // De los rivales, el que esté haciendo algo de lo que haya que avisar.
  const el = yo.enemigos.find((r) => r.campanadas || r.entrega || r.gigante || r.averia || r.hab || r.festin || r.creditos || r.zapatilla || r.martes || r.plazo || r.publico || r.cumbre || r.pompon || r.colada || r.cama || r.merienda || r.factura || r.sopa || r.marea) ?? combate.luchadores[1];
  const suyas = el.campanadas;
  const truco = fase === 'menu' ? '' : yo.truco?.aviso(true) || yo.enemigos.map((r) => r.truco?.aviso(false)).find(Boolean);
  let aviso = '';
  if (fase === 'pelea' && yo.estado === 'ko') aviso = 'Has caído. ¡Tu compañero sigue luchando!';
  else if (yo.relevo) aviso = `La sombra pelea por ti: ${Math.ceil(yo.relevo.queda)}`;
  else if (suyas && suyas.toque < TOQUES.length) {
    aviso = TOQUES[suyas.toque] - suyas.t < 0.45 ? '¡SALTA!' : `Campanada ${suyas.toque + 1} de 3: prepárate para saltar`;
  } else if (yo.alReves > 0) aviso = `¡Controles al revés! ${Math.ceil(yo.alReves)}`;
  else if (yo.enredado > 0) aviso = '¡Enredado! No puedes saltar';
  else if (yo.colgado > 0) aviso = '¡Te han tendido!';
  else if (yo.cinta?.lista) aviso = 'Cinta lista. Pulsa I: tu eco la repite';
  else if (yo.truco?.enUlti || (truco && !yo.ultiLista)) aviso = truco || '';
  else if (yo.plazo) aviso = yo.plazo.fase === 'suena' ? '¡Riiiing!' : `¡Pégale ya! Le llegará todo junto: ${Math.ceil(DURA_PLAZO - yo.plazo.t)}`;
  else if (el.plazo) aviso = yo.pausado > 0 ? `Tiempo parado: luego te llegará todo (${Math.ceil(yo.pausado)})` : '¡Suena el despertador!';
  else if (yo.debe > 25) aviso = '¡Se te acumula! Acierta para romper notas o tíraselas con I';
  else if (el.martes) aviso = el.martes.t < 1.1 ? 'Se te ha cruzado un gato negro…' : '¡Qué mala pata!';
  else if (yo.martes) aviso = 'Martes y trece';
  else if (el.zapatilla) aviso = el.zapatilla.fase === 'pasos' ? '¿Eso son pasos…?' : '¡Que viene la zapatilla!';
  else if (yo.zapatilla) aviso = '¡Ya viene mamá!';
  else if (el.lava) aviso = '¡El suelo es lava! Súbete a algo';
  else if (yo.volteado) aviso = '¡La gravedad está al revés!';
  else if (yo.pausado > 0) aviso = `Estás en pausa: ${Math.ceil(yo.pausado)}`;
  else if (yo.festin) aviso = '¡Miga tiene hambre!';
  else if (el.festin) aviso = '¡Miga se lo come todo!';
  else if (el.creditos) aviso = '¡No te pares! Los créditos caen donde estás';
  else if (yo.creditos) aviso = 'Fin del juego';
  else if (yo.hab) aviso = yo.hab.fase === 'busca' ? 'Habitación 13: a ver si te encuentra…' : '¡Lluvia de portazos!';
  else if (el.hab) aviso = el.hab.fase === 'busca' ? `¡Pega a la puerta por la que se escapa luz! ${Math.min(3, Math.ceil(BUSCA_HABITACION + 0.5 - el.hab.t))}` : '¡Lluvia de portazos!';
  else if (yo.averia) aviso = '¡Fuera de servicio! Las chocolatinas curan: cógelas tú';
  else if (el.averia) aviso = '¡Está averiada! Esquiva las latas y quítale las chocolatinas';
  else if (yo.gigante) aviso = `¡Hora de la miel! Eres enorme: ${Math.ceil(DURA_GIGANTE - yo.gigante.t)}`;
  else if (el.gigante) aviso = `¡Es enorme! Aléjate o dale por la espalda: ${Math.ceil(DURA_GIGANTE - el.gigante.t)}`;
  else if (yo.enemigos.some((r) => r.enjambre && r.objetivo === yo)) aviso = '¡Abejas! Corre o espántalas de un golpe';
  else if (yo.entrega) aviso = `¡Entrega en el acto! Cruce ${yo.entrega.pasada + 1} de 3`;
  else if (el.entrega) aviso = `¡Viene rodando, salta! Cruce ${el.entrega.pasada + 1} de 3. Al final se marea`;
  else if (yo.paquete?.fase === 'corre' && yo.paquete.de !== yo) aviso = '¡Te devuelven el paquete!';
  else if (yo.enemigos.some((r) => r.paquete?.fase === 'espera')) aviso = '¡Dale un golpe al paquete antes de que se abra!';
  else if (el.publico) aviso = `¡No te quedes quieto o habrá tomates! ${Math.ceil(DURA_PUBLICO - el.publico.t)}`;
  else if (yo.publico) aviso = `El público ha vuelto: tomates si se queda quieto (${Math.ceil(DURA_PUBLICO - yo.publico.t)})`;
  else if (yo.cumbre) aviso = `¡A la cumbre! Ganchos gratis con I: ${Math.ceil(DURA_CUMBRE - yo.cumbre.t)}`;
  else if (yo.pompon) aviso = `¡Atropéllalo! Revienta en ${Math.ceil(DURA_POMPON - yo.pompon.t)}`;
  else if (el.cumbre) aviso = '¡Bloquea o salta sus ganchos!';
  else if (el.pompon) aviso = `¡Pincha la pompa! Golpes que faltan: ${el.pompon.aguante}`;
  else if (yo.colada) aviso = `Día de colada: las sábanas te curan (${Math.ceil(DURA_COLADA - yo.colada.t)})`;
  else if (el.colada) aviso = mapa.plataformas.length ? '¡Salta las sábanas o súbete a una plataforma!' : '¡Salta las sábanas!';
  else if (yo.abrigado > 0) aviso = '¡Ponte la rebeca! No puedes atacar';
  else if (el.cama) aviso = el.cama.fase === 'busca' ? `Está debajo de ti… zarpazo ${el.cama.n + 1} de 3` : '¡SALTA!';
  else if (yo.cama) aviso = `Debajo de la cama: zarpazo ${yo.cama.n + 1} de 3`;
  else if (yo.merienda) aviso = `¡A merendar! Coge galletas para curarte: ${Math.ceil(DURA_MERIENDA - yo.merienda.t)}`;
  else if (el.merienda) aviso = `Cámara lenta: esquiva las galletas (${Math.ceil(DURA_MERIENDA - el.merienda.t)})`;
  else if (yo.factura) aviso = `Factura: ${Math.round(yo.factura.deuda)} de daño apuntado. Se cobra en ${Math.ceil(DURA_FACTURA - yo.factura.t)}`;
  else if (el.factura) aviso = `¡No le pegues! Te cobrará ${Math.round(el.factura.deuda / 2)} de vida`;
  else if (yo.sopa) aviso = `Sopa de tormenta: quédate junto a la olla para curarte (${Math.ceil(DURA_SOPA - yo.sopa.t)})`;
  else if (el.sopa) aviso = `¡Vuelca la olla! Golpes que faltan: ${el.sopa.aguante}`;
  else if (yo.marea) aviso = `¡Marea! Mantén W para nadar: ${Math.ceil(yo.marea.queda)}`;
  else if (el.marea) aviso = `¡Todo inundado! Vas más lento: ${Math.ceil(el.marea.queda)}`;
  else if (yo.campanadas) aviso = `Campanadas: ${yo.campanadas.toque} de 3`;
  else if (fase === 'pelea' && yo.ultiLista) aviso = entrenando ? 'O: ulti, sin límite. Esc para salir' : '¡Pulsa O: ulti!';
  $('cielo').classList.toggle('azul', combate.luchadores.some((l) => l.rebobina));
  $('cielo').classList.toggle('oscuro', yo.campanadas !== null || suyas !== null);
  $('ulti').textContent = aviso;
  $('ulti').hidden = aviso === '';
  $('tiempo').textContent = entrenando ? '∞' : String(Math.ceil(tiempo));
}

function crearOpciones(id: string, opciones: { texto: string; detalle?: string }[], actual: number, elegir: (i: number) => void) {
  const grupo = $(id);
  const botones = opciones.map((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(o.texto);
    if (o.detalle) {
      b.title = o.detalle;
      const d = document.createElement('small');
      d.textContent = o.detalle;
      b.append(d);
    }
    b.setAttribute('aria-pressed', String(i === actual));
    b.onclick = () => {
      botones.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
      elegir(i);
    };
    return b;
  });
  grupo.classList.toggle('muchos', opciones.length > 4);
  grupo.classList.toggle('muchisimos', opciones.length > 30);
  grupo.style.setProperty('--columnas', opciones.length > 30 ? '8' : opciones.length > 8 ? '6' : opciones.length > 6 ? '4' : '3');
  grupo.replaceChildren(...botones);
}

function conCopas(id: string) {
  const copas = document.createElement('span');
  copas.className = 'copas';
  const icono = document.createElement('i');
  icono.className = 'copa';
  icono.setAttribute('role', 'img');
  icono.setAttribute('aria-label', 'Copas:');
  copas.append(icono, String(progreso.copasDe(id)));
  return copas;
}

function pintarPicker() {
  crearOpciones('elige0', PERSONAJES.map((p) => ({ texto: p.nombre, detalle: p.lema })), eleccion[eligiendo], (i) => {
    // En dúo sois distintos: si eliges el del otro, os los cambiáis.
    const otro = 2 - eligiendo;
    if (duo && eleccion[otro] === i) eleccion[otro] = eleccion[eligiendo];
    eleccion[eligiendo] = i;
    if ([eleccion[1], eleccion[3]].includes(i)) sortearRival();
    montarLuchadores();
  });
  // Debajo de cada nombre, las copas ganadas con ese luchador
  $('elige0').querySelectorAll('button').forEach((b, i) => {
    b.append(conCopas(PERSONAJES[i].id));
  });
  $('tituloElige').textContent = duo ? 'Elige luchador para…' : 'Elige tu luchador';
  $('quien').hidden = !duo;
}
crearOpciones('quien', [{ texto: 'Ti' }, { texto: 'Tu compañero' }], 0, (i) => { eligiendo = i * 2; pintarPicker(); });
crearOpciones('modo', [{ texto: '1 contra 1', detalle: 'Tú solo contra un rival sorpresa. Gana copas y monedas.' }, { texto: 'Dúo: 2 contra 2', detalle: 'Con un compañero que eliges tú. Gana copas y monedas.' }, { texto: 'Todos contra todos', detalle: 'Ocho luchadores sueltos en un campo grande. Solo queda uno.' }, { texto: 'Todos contra todos: dúo', detalle: 'Cuatro parejas y arbustos donde esconderse. Gana la última en pie.' }, { texto: 'Entrenamiento', detalle: 'El rival se mueve pero no ataca. No se ganan ni se pierden copas.' }], 0, (i) => {
  entrenando = i === 4;
  todos = i === 2 || i === 3;
  duo = i === 1 || i === 3;
  eligiendo = 0;
  if (duo && eleccion[2] === eleccion[0]) eleccion[2] = (eleccion[0] + 1) % PERSONAJES.length;
  $('quien').querySelector('button')!.click();
  sortearRival();
  montarLuchadores();
  verPantalla('inicio');
});
crearOpciones('camaras', [{ texto: 'Desde arriba' }, { texto: 'Primera persona' }], progreso.camara === 'primera' ? 1 : 0, (i) => { progreso.camara = i ? 'primera' : 'arriba'; });
pintarPicker();

// ---------- Tienda ----------

function pintarProgreso() {
  // Una placa por luchador tuyo, con sus copas
  $('placas').replaceChildren(...(duo ? [2, 0] : [0]).map((n) => {
    const p = PERSONAJES[eleccion[n]];
    const placa = document.createElement('div');
    const quien = document.createElement('small');
    quien.textContent = n ? 'Tu compañero' : 'Tú';
    const nombre = document.createElement('strong');
    nombre.textContent = p.nombre;
    placa.append(...(duo ? [quien] : []), nombre, conCopas(p.id));
    return placa;
  }));
  $('nombreMapa').textContent = todos ? arena.nombre : mapa.nombre;
  $('camaras').hidden = !todos;
  $('nombreModo').textContent = todos ? `Todos contra todos${duo ? ': dúo' : ''}` : entrenando ? 'Entrenamiento' : duo ? 'Dúo: 2 contra 2' : '1 contra 1';
  $('rivalInicio').textContent = todos ? `${duo ? '4 parejas' : '8 luchadores'} · nivel ${nivelRival()} de ${NIVEL_MAXIMO}` : entrenando ? 'El rival no ataca' : `${duo ? 'Rivales' : 'Rival'} sorpresa · nivel ${nivelRival()} de ${NIVEL_MAXIMO}`;
  $('empezar').textContent = entrenando ? '¡ENTRENAR!' : '¡JUGAR!';
  $('monedas').textContent = String(progreso.monedas);
  $('copas').textContent = String(progreso.copasTotales(PERSONAJES.map((p) => p.id)));
}

function pintarTienda() {
  if (!vitrina) return;
  const p = PERSONAJES[vitrina.personaje];
  crearOpciones('tiendaPersonajes', PERSONAJES.map((x) => ({ texto: x.nombre })), vitrina.personaje, (i) => {
    vitrina = { personaje: i, skin: progreso.puesta(PERSONAJES[i].id) };
    montarLuchadores();
    pintarTienda();
  });
  $('tienda').classList.toggle('surtida', skinsDe(p.id).length > 4);
  $('tiendaSkins').replaceChildren(...skinsDe(p.id).map((skin) => {
    const b = document.createElement('button');
    b.type = 'button';
    const tiene = progreso.tiene(p.id, skin);
    const estado = document.createElement('small');
    estado.textContent = progreso.puesta(p.id) === skin ? 'Puesta' : tiene ? 'La tienes' : `${SKINS[skin].precio} monedas`;
    b.append(nombreSkin(p.id, skin), estado);
    b.setAttribute('aria-pressed', String(!vitrina!.mascota && vitrina!.skin === skin));
    b.onclick = () => {
      vitrina = { personaje: vitrina!.personaje, skin };
      montarLuchadores();
      pintarTienda();
    };
    return b;
  }));
  for (const id of mascotasDe(p.id)) {
    const animal = MASCOTAS[id];
    const viene = progreso.llevaMascota(id);
    const tarjeta = document.createElement('button');
    tarjeta.type = 'button';
    const como = document.createElement('small');
    como.textContent = viene ? 'Te acompaña' : progreso.tieneMascota(id) ? 'En casa' : `Mascota · ${PRECIO_MASCOTA} monedas`;
    tarjeta.append(animal.nombre, como);
    tarjeta.setAttribute('aria-pressed', String(vitrina.mascota === id));
    tarjeta.onclick = () => {
      vitrina = { personaje: vitrina!.personaje, skin: progreso.puesta(p.id), mascota: id };
      montarLuchadores();
      pintarTienda();
      activarSonido();
      sonido.mascota(animal.voz);
    };
    $('tiendaSkins').append(tarjeta);
  }
  const laMia = vitrina.mascota ?? p.id;
  const mia = progreso.tieneMascota(laMia);
  const viene = progreso.llevaMascota(laMia);
  $('tiendaTexto').textContent = vitrina.mascota ? `${MASCOTAS[laMia].texto}. Ataca cada 7 segundos y nadie puede hacerle daño.` : '';
  const { skin } = vitrina;
  const precio = SKINS[skin].precio;
  const tiene = progreso.tiene(p.id, skin);
  const puesta = progreso.puesta(p.id) === skin;
  const falta = precio - progreso.monedas;
  const boton = $<HTMLButtonElement>('comprar');
  if (vitrina.mascota) {
    const faltan = PRECIO_MASCOTA - progreso.monedas;
    boton.disabled = !mia && faltan > 0;
    boton.textContent = viene ? 'Dejarla en casa' : mia ? 'Llevarla' : faltan > 0 ? `Te faltan ${faltan} monedas` : `Comprar por ${PRECIO_MASCOTA}`;
    boton.onclick = () => {
      activarSonido();
      if (mia) progreso.llevarMascota(laMia, !viene);
      else if (progreso.comprarMascota(laMia)) sonido.monedas();
      pintarProgreso();
      pintarTienda();
    };
    pintarProgreso();
    return;
  }
  boton.disabled = puesta || (!tiene && falta > 0);
  boton.textContent = puesta ? 'Ya la llevas' : tiene ? 'Ponérsela' : falta > 0 ? `Te faltan ${falta} monedas` : `Comprar por ${precio}`;
  boton.onclick = () => {
    activarSonido();
    if (tiene) progreso.poner(p.id, skin);
    else if (progreso.comprar(p.id, skin)) sonido.monedas();
    pintarProgreso();
    pintarTienda();
  };
  pintarProgreso();
}

function abrirTienda(si: boolean) {
  vitrina = si ? { personaje: eleccion[0], skin: progreso.puesta(PERSONAJES[eleccion[0]].id) } : null;
  verPantalla(si ? 'tienda' : 'inicio');
  montarLuchadores();
  pintarTienda();
}
$('abrirTienda').onclick = () => abrirTienda(true);
$('cerrarTienda').onclick = () => abrirTienda(false);

/** Cambia de pantalla sin salir del menú. */
function verPantalla(p: Pantalla) {
  pantalla = p;
  const enMenu = fase === 'menu';
  $('inicio').hidden = !enMenu || p !== 'inicio';
  $('modos').hidden = !enMenu || p !== 'modos';
  $('menu').hidden = !enMenu || p !== 'luchadores';
  $('tienda').hidden = !enMenu || p !== 'tienda';
  $('cartera').classList.toggle('enInicio', enMenu);
  pintarProgreso();
}
$('abrirLuchadores').onclick = () => {
  verPantalla('luchadores');
  $('elige0').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
};
$('listo').onclick = () => verPantalla('inicio');
$('abrirModos').onclick = () => verPantalla('modos');
$('cerrarModos').onclick = () => verPantalla('inicio');


$('empezar').onclick = () => { activarSonido(); if (todos) empezarArena(); else empezarCombate(); };
$('revancha').onclick = () => { if (todos) empezarArena(); else empezarCombate(); };
$('cambiar').onclick = () => irAlMenu();
$('seguir').onclick = () => pausar(false);
$('salir').onclick = () => irAlMenu();
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || e.repeat) return;
  if (fase === 'pelea' || fase === 'arena' || pausa) pausar(!pausa);
  else if (fase === 'menu' && pantalla === 'tienda') abrirTienda(false);
  else if (fase === 'menu') verPantalla('inicio');
});
addEventListener('blur', () => { if (fase === 'pelea' || fase === 'arena') pausar(true); });

function pausar(si: boolean) {
  pausa = si;
  $('pausa').hidden = !si;
  teclado.limpiar();
  teclado.activo = !si && !partida;
  partida?.pausar(si);
  if (si) $('seguir').focus();
}

// ---------- Fases ----------

function irA(f: Fase) {
  fase = f;
  reloj = 0;
  const enMenus = f === 'menu';
  $('cartera').hidden = f !== 'menu';
  $('cartera').classList.toggle('alFinal', f === 'finCombate' || f === 'finArena');
  if (f === 'finCombate' || f === 'finArena') $('cartera').hidden = false;
  verPantalla('inicio');
  const enArena = f === 'arena' || f === 'finArena';
  $('marcador').hidden = enMenus || enArena;
  $('hudArena').hidden = f !== 'arena';
  $('ayuda').hidden = enMenus || enArena || f === 'finCombate';
  $('final').hidden = true;
  teclado.activo = !enMenus && !enArena && f !== 'finCombate';
}

/** Cierra la partida de la arena y deja la pantalla como estaba. */
function cerrarArena() {
  partida?.liberar();
  partida = null;
}

function empezarArena() {
  (document.activeElement as HTMLElement | null)?.blur();
  cerrarArena();
  nitidez = Math.min(NITIDEZ_MAXIMA, nitidez / 0.85);
  renderer.setPixelRatio(nitidez);
  mensaje('');
  // Los demás salen al azar, sin repetir
  const mios = duo ? [eleccion[0], eleccion[2]] : [eleccion[0]];
  const resto = PERSONAJES.map((_, i) => i).filter((i) => !mios.includes(i) && !PERSONAJES[i].solo).map((i) => ({ i, a: Math.random() })).sort((a, b) => a.a - b.a).map(({ i }) => PERSONAJES[i]);
  const nosotros = mios.map((i) => conSkin(PERSONAJES[i], progreso.puesta(PERSONAJES[i].id)));
  const rivales = duo ? [0, 1, 2].map((n) => resto.slice(n * 2, n * 2 + 2)) : resto.slice(0, 7).map((p) => [p]);
  partida = new Partida({
    lienzo: renderer.domElement, entorno: escena.environment, mapa: arena, equipos: [nosotros, ...rivales], nivel: nivelRival(), camara: progreso.camara,
    mascotas: mios.map((i) => progreso.mascotaDe(PERSONAJES[i].id)),
    alCambiarCamara: (c) => { progreso.camara = c; $('camaras').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String((c === 'primera') === (i === 1)))); },
    alPausar: () => { if (fase === 'arena' && !pausa) pausar(true); },
    alTerminar: terminarArena,
  });
  irA('arena');
}

/** El primero cobra como un 2-0, el segundo como un 2-1, a media tabla ni suma ni resta y los de abajo pierden. */
function terminarArena(puesto: number, equipos: number, bajas: number) {
  const yo = PERSONAJES[eleccion[0]];
  const marcador = puesto === 1 ? [2, 0] : puesto === 2 ? [2, 1] : puesto <= (equipos === 4 ? 3 : 4) ? null : [0, 2];
  let cambio = 0;
  let copas = 0;
  if (marcador) {
    cambio = progreso.anotar(marcador[0], marcador[1]);
    copas = progreso.anotarCopas(yo.id, marcador[0], marcador[1]);
  } else progreso.anotarEmpate();
  irA('finArena');
  const con = (n: number) => `${n > 0 ? '+' : ''}${n}`;
  mensaje(puesto === 1 ? '¡Has ganado!' : `Puesto ${puesto} de ${equipos}`, `${bajas} ${bajas === 1 ? 'eliminado' : 'eliminados'} · ${yo.nombre}: ${con(copas)} copas · ${con(cambio)} monedas`);
  if (cambio > 0) sonido.monedas();
  if (puesto === 1) sonido.victoria();
  $('final').hidden = false;
  $('revancha').focus();
}

function irAlMenu() {
  cerrarArena();
  pausar(false);
  sortear();
  ganador = null;
  mensaje('');
  pintarPicker(); // las copas han cambiado
  irA('menu');
}

function empezarCombate() {
  (document.activeElement as HTMLElement | null)?.blur();
  // Quizá el tirón fue pasajero: en cada combate se vuelve a probar con más nitidez.
  nitidez = Math.min(NITIDEZ_MAXIMA, nitidez / 0.85);
  renderer.setPixelRatio(nitidez);
  victorias = [0, 0];
  ronda = 1;
  empezarRonda();
}

function empezarRonda() {
  combate.reiniciar();
  fisicas?.reiniciar();
  bots = combate.luchadores.map(() => new Bot(entrenando ? 5 : nivelRival(), Math.random, entrenando));
  combate.luchadores[0].entrena = entrenando ? 'alumno' : null;
  combate.luchadores[1].entrena = entrenando ? 'muneco' : null;
  $('rondas0').hidden = $('rondas1').hidden = entrenando;
  botsSombra = combate.luchadores.map(() => new Bot('normal'));
  tiempo = SEGUNDOS;
  ganador = null;
  aplaudido = false;
  irA('presentacion');
  if (entrenando) mensaje('Entrenamiento', `${combate.luchadores[1].ficha.nombre} no ataca`);
  else mensaje(`Ronda ${ronda}`, ronda === 1 ? `${duo ? 'Tus rivales son' : 'Tu rival es'} ${combate.luchadores[0].enemigos.map((r) => r.ficha.nombre).join(' y ')}` : 'Prepárate');
  const jefe = !entrenando && ronda === 1 && combate.luchadores.find((l) => l.truco instanceof JefeFinal);
  if (jefe) { mensaje('JEFE FINAL', jefe === combate.luchadores[0] ? `${duo ? 'Tus rivales son' : 'Tu rival es'} ${jefe.enemigos.map((r) => r.ficha.nombre).join(' y ')}` : 'Suerte. La vas a necesitar'); sonido.jefe(); }
}

const equipoCaido = (equipo: number) => combate.luchadores.every((l, i) => i % 2 !== equipo || l.estado === 'ko');
const nombreEquipo = (equipo: number) => combate.luchadores.filter((_, i) => i % 2 === equipo).map((l) => l.ficha.nombre).join(' y ');

function terminarRonda() {
  const porKO = equipoCaido(0) || equipoCaido(1);
  if (!porKO) for (const l of combate.luchadores) l.cerrarCuentas(true);
  const vida = (equipo: number) => combate.luchadores.reduce((n, l, i) => n + (i % 2 === equipo ? l.vida : 0), 0);
  ganador = vida(0) === vida(1) ? null : vida(0) > vida(1) ? 0 : 1;
  if (ganador !== null) victorias[ganador]++;
  // Corta los ataques a medias: la ronda ya está decidida.
  for (const l of combate.luchadores) {
    l.burbuja = l.espectro = l.relevo = l.onda = l.campanadas = l.timon = l.marea = l.apagon = l.fideo = l.sopa = l.sello = l.factura = l.jersey = l.merienda = l.aspira = l.cama = l.tendido = l.colada = l.cumbre = l.pompon = l.aro = l.publico = null;
    l.paquete = l.entrega = l.enjambre = l.gigante = null;
    l.duelo = null;
    l.olvidarCintas();
    l.salirDeHabitacion();
    l.puerta = l.umbral = null;
    l.soltarTodo();
    l.mascota?.parar();
    l.lata = l.charco = l.averia = null;
    l.chorro = 0;
    l.alzado = l.voltereta = 0;
    l.girando = l.sellado = 0;
    l.trapecio = 0;
    l.colgado = l.tapada = 0;
    l.inflado = false;
    l.transparente = l.alReves = l.enredado = l.abrigado = 0;
    if (l.estado !== 'ko') l.cambiar('libre');
  }
  irA('finRonda');
  $('ganoyo').classList.remove('pinta');
  if (ganador !== null && combate.luchadores.some((l, i) => i % 2 === ganador && l.estado !== 'ko' && l.ficha.celebracion === 'ganoyo')) {
    const garabato = $('ganoyo');
    void garabato.offsetWidth;
    garabato.classList.add('pinta');
    sonido.ganoyo();
  }
  if (ganador !== null && combate.luchadores.some((l, i) => i % 2 === ganador && l.estado !== 'ko' && l.ficha.celebracion === 'apagar')) {
    const tele = $('tele');
    tele.classList.remove('apaga');
    void tele.offsetWidth;
    tele.classList.add('apaga');
    sonido.apagar();
  }
  // Si gana Novale, «GANO YO» ocupa el sitio del K.O.
  mensaje($('ganoyo').classList.contains('pinta') ? '\u00a0' : porKO ? '¡K.O.!' : '¡Tiempo!', ganador === null ? 'Empate' : `Ronda para ${nombreEquipo(ganador)}`);
}

function siguiente() {
  if (ganador !== null && victorias[ganador] >= RONDAS_PARA_GANAR) {
    const cambio = progreso.anotar(victorias[0], victorias[1], Math.max(1, ...combate.luchadores.map((l, i) => (i % 2 ? l.ficha.jefe?.veces ?? 1 : 1))));
    const yo = PERSONAJES[eleccion[0]];
    const copas = progreso.anotarCopas(yo.id, victorias[0], victorias[1]);
    irA('finCombate');
    const premio = cambio > 0 ? `+${cambio} monedas` : cambio < 0 ? `${cambio} monedas` : 'No te quedan monedas que perder';
    mensaje(ganador === 0 ? '¡Has ganado!' : 'Has perdido', `${victorias[0]} – ${victorias[1]} · ${yo.nombre}: ${copas > 0 ? '+' : ''}${copas} copas · ${premio}`);
    if (cambio > 0) sonido.monedas();
    $('final').hidden = false;
    $('revancha').focus();
    if (ganador === 0) sonido.victoria();
  } else {
    ronda++;
    empezarRonda();
  }
}

function paso() {
  reloj += PASO;
  if (congelado > 0) {
    congelado -= PASO;
    return;
  }
  const peleando = fase === 'pelea';
  const lanzados = combate.luchadores.map((l) => l.gancho !== null);
  const pisadas = combate.luchadores.map((l) => l.escalones.at(-1));
  const antesSombra = combate.luchadores.map((l) => ({ notas: l.notas.length, rotas: l.rotas, cobradas: l.cobradas, bolota: l.bolota, plazo: l.plazo?.fase, plazoT: l.plazo?.t ?? 0, tumbado: l.tumbado > 0, gritos: l.mascota?.gritos ?? 0, esquivas: l.esquivas, botes: l.botes, volado: l.volado, voladoHecho: l.volado?.hecho ?? false, martes: l.martes, bandada: l.bandada, canicas: l.canicas.length, caian: l.trastos.filter((c) => c.queda > 0), lava: l.lava, zapatilla: l.zapatilla, quemados: l.quemados, tiros: l.tiros, grito: l.grito, volteo: l.volteo, comidas: l.comidas, borrados: l.borrados, pausas: l.pausas, impactos: l.impactos, renace: l.renace, festin: l.festin, creditos: l.creditos, sx: l.x, sy: l.y, puerta: l.puerta, umbral: l.umbral, hab: l.hab, habFase: l.hab?.fase, portazos: l.portazos, devueltos: l.devueltos, cinta: l.cinta, cintaLista: l.cinta?.lista ?? false, eco: l.eco, aupado: l.aupado, rebobina: l.rebobina !== null, lata: l.lata?.fase, charco: l.charco, averia: l.averia !== null, soltados: l.averia?.lanzados ?? 0, golosinas: l.golosinas, chorro: l.chorro > 0, cambios: l.cambios, forma: l.forma, duelo: l.duelo, dueloT: l.duelo?.t ?? 0, resultado: l.duelo?.resultado ?? null, voltereta: l.voltereta > 0, enjambre: l.enjambre !== null, picotazos: l.picotazos, espantados: l.espantados, gigante: l.gigante !== null, alzado: l.alzado > 0, paquete: l.paquete?.fase, pasada: l.entrega?.pasada ?? -1, girando: l.girando > 0, relevo: l.relevo !== null, humo: l.humo > 0, espectro: l.espectro !== null, onda: (l.onda?.t ?? -1) > 0, picado: l.estado === 'picado', toque: l.campanadas?.toque ?? 0, timon: l.timon !== null, marea: l.marea !== null, transparente: l.transparente > 0, gritado: l.apagon?.gritado ?? false, aro: l.aro !== null, publico: l.publico !== null, tomatazos: l.publico?.aciertos ?? 0, trapecio: l.trapecio > 0, cumbre: l.cumbre !== null, pompon: l.pompon !== null, choques: l.pompon?.choques ?? 0, tendido: l.tendido?.fase, colada: l.colada !== null, curas: l.curas, aspira: l.aspira !== null, culetazos: l.culetazos, zarpa: l.cama?.fase === 'pega', cama: l.cama !== null, jersey: l.jersey !== null, merienda: l.merienda !== null, mordiscos: l.mordiscos, sello: l.sello !== null, robos: l.robos, factura: l.factura?.deuda ?? -1, fideo: l.fideo !== null, sopa: l.sopa !== null, caidos: l.sopa?.caidos ?? 0, aguante: l.sopa?.aguante ?? 0, vy: l.vy }));
  const burbujas = combate.luchadores.map((l) => l.burbuja);
  const alturas = combate.luchadores.map((l) => (l.enSuelo ? 0 : l.vy));
  const golpes = combate.paso(combate.luchadores.map((l, i) => {
    if (!peleando || l.estado === 'ko') return ordenVacia();
    if (l.relevo && !l.duelo) return botsSombra[i].decidir(l, l.objetivo);
    if (i) return bots[i].decidir(l, l.objetivo);
    const orden = teclado.leer();
    // Con la pantalla girada, derecha e izquierda se cambian para que coincidan con lo que se ve
    return giradoYa() ? { ...orden, mover: -orden.mover } : orden;
  }));
  combate.luchadores.forEach((l, i) => { if (l.gancho && !lanzados[i]) sonido.gancho(); });
  combate.luchadores.forEach((l, i) => {
    const s = antesSombra[i];
    if (s.relevo !== (l.relevo !== null) || s.humo !== l.humo > 0) efectos.humo(l.x, l.y + 1);
    if ((l.relevo && !s.relevo) || (l.espectro && !s.espectro) || (l.humo > 0 && !s.humo)) sonido.sombra();
    if (l.grito && l.grito !== s.grito && l.grito.texto === '¡Achís!') sonido.achis();
    if (l.botes > s.botes || l.canicas.length > s.canicas) sonido.canica();
    if (l.mascota && l.mascota.gritos > s.gritos) sonido.mascota(l.mascota.ficha.voz);
    if (l.esquivas > s.esquivas) sonido.resbala();
    if (l.bandada > 0 && s.bandada <= 0) {
      sonido.palomas();
      efectos.plumas(l.x, l.y + 1.8);
    }
    if (l.truco) {
      if (l.truco.succion) fisicas?.tragar(l.truco.succion.x, l.truco.succion.y, l.truco.succion.radio);
      if (l.truco.escupitajo) {
        fisicas?.escupir(l.truco.escupitajo.x, l.truco.escupitajo.y, l.truco.escupitajo.dir);
        l.truco.escupitajo = null;
      }
      for (const n of new Set(l.truco.suena.splice(0))) (sonido[n] as () => void)();
      for (const v of l.truco.tiembla.splice(0)) {
        efectos.sacudida(v.x, 2.5, v.fuerza);
        fisicas?.sacudir(v.x, v.y, 3, v.fuerza * 18);
      }
    }
    if (l.notas.length > s.notas) sonido.nota();
    if (l.rotas > s.rotas) {
      sonido.rasga();
      efectos.cartas(l.x, l.y + 1.9);
    }
    if (l.cobradas > s.cobradas && l.estado !== 'ko') {
      sonido.vence();
      munecos[i].destello();
      efectos.sacudida(l.x, 1, 0.12);
    }
    if (l.bolota && !s.bolota) sonido.gancho();
    if (l.tumbado > 0 && !s.tumbado) sonido.ronquido();
    if (l.plazo?.fase === 'suena' && !s.plazo) sonido.despertador();
    if (l.plazo?.fase === 'parado' && Math.floor(l.plazo.t * 2) > Math.floor(s.plazoT * 2)) sonido.tictac();
    if (!l.plazo && s.plazo === 'parado') sonido.despertador();
    if (l.volado && !s.volado) sonido.volado();
    if (l.volado?.hecho && !s.voladoHecho && l.volado.cara) sonido.cara();
    if (l.martes && !s.martes) sonido.miau();
    for (const c of s.caian) if (c.queda <= 0) {
      ({ piano: sonido.piano, platano: sonido.resbala, maceta: sonido.maceta, rayo: sonido.rayo, meteorito: sonido.meteorito })[c.tipo]();
      if (c.tipo === 'platano') continue;
      const gordo = c.tipo === 'piano' || c.tipo === 'meteorito';
      efectos.sacudida(c.x, gordo ? 3 : 1.2, gordo ? 0.4 : 0.15);
      if (c.tipo !== 'piano') efectos.humo(c.x, c.y + 0.5);
      fisicas?.sacudir(c.x, c.y, gordo ? 3.5 : 1.5, gordo ? 9 : 4);
    }
    if (l.tiros > s.tiros) sonido.pium();
    if (l.lava && !s.lava) sonido.lava();
    if (l.quemados > s.quemados) {
      sonido.quema();
      for (const e of l.enemigos) if (e.y < 0.6) efectos.humo(e.x, 0.4);
    }
    if (l.grito && l.grito !== s.grito && l.grito.texto === '¡No vale!') sonido.novale();
    if (l.zapatilla && !s.zapatilla) sonido.mama();
    if (l.volteo && !s.volteo) sonido.voltea();
    if (l.comidas > s.comidas) sonido.noam();
    if (l.pausas > s.pausas) sonido.pausa();
    if (l.borrados > s.borrados) {
      sonido.borra();
      efectos.humo(s.sx, s.sy + 1);
    }
    if (l.impactos > s.impactos) {
      sonido.aplasta();
      const c = l.caidos.find((q) => q.queda <= 0 && q.queda > -0.05);
      const x = c?.x ?? l.objetivo.x;
      const y = c?.y ?? l.objetivo.y;
      efectos.sacudida(x, c && !c.gordo ? 1.2 : 3, c && !c.gordo ? 0.12 : 0.4);
      fisicas?.sacudir(x, y, 2.5, 7);
    }
    if (l.renace > 0 && s.renace <= 0) {
      sonido.continuar();
      mensaje('¿CONTINUAR?', `${l.ficha.nombre} echa otra moneda`);
    } else if (l.renace <= 0 && s.renace > 0) mensaje('');
    if (l.festin) {
      if (!s.festin) sonido.traga();
      fisicas?.tragar(l.x, l.y + 3);
    } else if (s.festin) fisicas?.escupir(l.x, l.y + 2.4);
    if (l.creditos && !s.creditos) sonido.cristal();
    if (l.puerta && !s.puerta) sonido.toctoc();
    if (l.portazos > s.portazos) {
      sonido.portazo();
      const v = l.hab?.victima ?? l;
      fisicas?.sacudir(v.x, v.y + 0.5, 2, 5);
      if (!l.hab) {
        quedaToc = 0.8;
        toctoc.position.set(l.x, l.y + 2.75, 0.5);
      }
    }
    if (l.devueltos > s.devueltos) sonido.portazo();
    if (l.umbral && l.umbral !== s.umbral) sonido.toctoc();
    if (l.hab && !s.hab) sonido.sombra();
    if (s.hab && !l.hab) efectos.humo(l.x, l.y + 1);
    if (l.cinta && !s.cinta) sonido.graba();
    if (l.cinta?.lista && s.cinta && !s.cintaLista) sonido.cintaLista();
    if (l.eco && l.eco !== s.eco) sonido.eco();
    if (l.aupado && l.aupado !== s.aupado) sonido.gancho();
    if (l.rebobina && !s.rebobina) {
      sonido.rebobina();
      mensaje('⏪', 'Rebobinando');
    } else if (!l.rebobina && s.rebobina) {
      mensaje('');
      sonido.eco();
    }
    if (l.lata && l.lata.fase !== s.lata) {
      if (l.lata.fase === 'espuma') {
        sonido.chispas();
        fisicas?.sacudir(l.lata.x, l.lata.y, 2.4, 6);
      } else sonido.clonc();
    }
    if (l.chorro > 0 && !s.chorro) sonido.chispas();
    if (l.charco && l.charco !== s.charco) sonido.hielo();
    if (l.golosinas > s.golosinas) sonido.noam();
    if (l.averia && !s.averia) sonido.averia();
    else if (l.averia && l.averia.lanzados > s.soltados) sonido.estalla();
    if (l.cambios > s.cambios) {
      sonido.palmada();
      salida[i] = 0.4;
      efectos.polvo(l.x, l.y, 8);
    }
    if (l.voltereta > 0 && !s.voltereta) sonido.gancho();
    pasoDuelo(l, s.duelo, s.dueloT, s.resultado);
    if ((l.enjambre && !s.enjambre) || (l.alzado > 0 && !s.alzado)) sonido.zumbido();
    if (l.picotazos > s.picotazos) {
      sonido.picotazo();
      munecos[combate.luchadores.indexOf(l.objetivo)].destello();
    }
    if (l.espantados > s.espantados) sonido.estalla();
    if (l.gigante && !s.gigante) {
      sonido.trago();
      efectos.sacudida(l.x, 3, 0.3);
      fisicas?.sacudir(l.x, l.y, 3.5, 5);
    }
    if (!l.gigante && s.gigante && l.estado !== 'ko') {
      sonido.eructo();
      quedaBurp = 1.1;
      burp.position.set(l.x, l.y + 2.9, 0.5);
    }
    if (l.paquete && l.paquete.fase !== s.paquete) {
      if (l.paquete.fase === 'abre') {
        sonido.clonc();
        fisicas?.sacudir(l.paquete.x, l.paquete.y, 2.2, 6);
      } else sonido.patada();
    }
    if (l.girando > 0 && !s.girando) sonido.gancho();
    if (l.entrega && l.entrega.pasada !== s.pasada) sonido.rueda();
    if (l.timon && !s.timon) sonido.gancho();
    if (l.marea && !s.marea) sonido.marea();
    if (l.fideo && !s.fideo) sonido.gancho();
    if ((l.sello && !s.sello) || (l.jersey && !s.jersey)) sonido.gancho();
    if (l.merienda && !s.merienda) sonido.campanazo();
    if (l.aspira && !s.aspira) sonido.bostezo();
    if (l.cumbre && !s.cumbre) sonido.victoria();
    if (l.aro && !s.aro) sonido.fuego();
    if (l.publico && !s.publico) sonido.aplausos();
    if ((l.publico?.aciertos ?? 0) > s.tomatazos) sonido.tomate();
    if (l.trapecio > 0 && !s.trapecio) sonido.gancho();
    if (l.pompon && (!s.pompon || l.vy > s.vy + 6)) sonido.burbuja();
    if (s.pompon && !l.pompon) {
      efectos.sacudida(l.x, 2, 0.25);
      sonido.estalla();
    }
    if (l.tendido && !s.tendido) sonido.gancho();
    if (l.tendido?.fase === 'cuelga' && s.tendido === 'vuela') sonido.clonc();
    if (l.colada && !s.colada) sonido.marea();
    if (l.curas > s.curas) sonido.burbuja();
    if (l.cama && !s.cama) sonido.sombra();
    if (l.culetazos > s.culetazos || (l.cama?.fase === 'pega' && !s.zarpa)) {
      efectos.sacudida(l.x, l.cama ? 2 : 4, 0.35);
      sonido.picado();
    }
    if (l.mordiscos > s.mordiscos) sonido.burbuja();
    if (l.robos > s.robos || (l.factura && s.factura < 0)) sonido.monedas();
    if (!l.factura && s.factura >= 1 && l.estado !== 'ko') {
      const otro = l.objetivo;
      efectos.sacudida(otro.x, 3, 0.35);
      sonido.monedas();
    }
    if (l.sopa && !s.sopa) sonido.marea();
    if (l.sopa && l.sopa.caidos > s.caidos) {
      efectos.sacudida(l.sopa.rayos[0]?.x ?? l.sopa.x, 2, 0.25);
      sonido.trueno();
    }
    if (s.sopa && (l.sopa?.aguante ?? 0) < s.aguante && fase === 'pelea') sonido.clonc();
    if (l.ficha.vapor && !l.enSuelo && l.vy > s.vy + 3 && l.y > 0.5) {
      efectos.plumas(l.x, l.y + 0.2);
      sonido.burbuja();
    }
    if (l.transparente > 0 && !s.transparente) sonido.susto();
    if (l.apagon?.gritado && !s.gritado) {
      efectos.sacudida(l.x, 14, 0.5);
      sonido.grito();
    }
    if (l.ficha.brinco && !l.enSuelo && l.vy > s.vy + 3 && l.y > 0.5) {
      efectos.plumas(l.x, l.y + 0.8);
      sonido.susto();
    }
    if ((l.onda?.t ?? -1) > 0 && !s.onda) sonido.campanazo();
    if (s.picado && l.estado !== 'picado' && l.enSuelo) {
      efectos.sacudida(l.x, 3, 0.25);
      sonido.picado();
    }
    if (l.campanadas && l.campanadas.toque > s.toque) {
      efectos.sacudida(0, 18, 0.5);
      sonido.campanazo(0.5);
    }
    const pisada = l.escalones.at(-1);
    if (pisada && pisada !== pisadas[i]) sonido.burbuja();
    const antes = burbujas[i];
    if (l.burbuja && !antes) sonido.burbuja();
    if (antes && !l.burbuja) {
      efectos.impacto({ x: antes.x, y: antes.y, direccion: 0, bloqueado: true, tipo: 'punetazo', ko: false });
      sonido.estalla();
    }
  });
  combate.luchadores.forEach((l, i) => {
    if (l.enSuelo && alturas[i] < -7) efectos.polvo(l.x, l.y, 6);
    if (l.culetazos > antesSombra[i].culetazos) fisicas?.sacudir(l.x, l.y, 4.5, 8);
    if ((l.onda?.t ?? -1) > 0 && !antesSombra[i].onda) fisicas?.sacudir(l.x, l.y + 0.5, 4, 7);
    if (l.campanadas && l.campanadas.toque > antesSombra[i].toque) fisicas?.sacudir(l.x, 0, 30, 6);
  });
  for (const g of golpes) {
    if (g.ko) {
      const quien = combate.luchadores.indexOf(g.victima!);
      fisicas?.derribar(quien, g.victima!, munecos[quien].angulos, g.direccion || 1);
    }
    efectos.impacto(g);
    const v = combate.luchadores.indexOf(g.victima!);
    const autor = g.autor!;
    if (g.victima!.ficha.aspecto.espalda?.tipo === 'buzon' && g.tipo === 'patada' && !g.bloqueado) efectos.cartas(g.victima!.x, g.victima!.y + 1.4);
    if (autor.ficha.reloj && g.tipo === 'punetazo' && !g.bloqueado) {
      // La barra del rival da un tirón: le acaban de arrancar un trozo
      const barra = $(`vida${combate.luchadores.indexOf(g.victima!)}`).parentElement!;
      barra.classList.remove('arrancada');
      void barra.offsetWidth;
      barra.classList.add('arrancada');
    }
    if (autor.ficha.gracias) {
      quedaGracias = 0.9;
      gracias.position.set(autor.x, autor.y + 2.65, 0.5);
    }
    if (autor.ficha.disculpas) {
      quedaPerdon = 0.8;
      perdon.position.set(autor.x, autor.y + 2.75, 0.5);
    }
    (combate.luchadores[v].relevo ? sombras[v] : munecos[v])?.destello();
    congelado = g.ko ? 0.18 : g.bloqueado ? 0.03 : 0.06;
    if (g.ko) sonido.ko();
    else if (g.bloqueado) sonido.bloqueo();
    else if (autor.ficha.poder === 'puerta' && g.tipo === 'punetazo') sonido.llaves();
    else if (autor.ficha.gracias && g.tipo === 'punetazo') sonido.monedas();
    else if (autor.ficha.estampa && g.tipo === 'punetazo') sonido.tampon();
    else if (autor.ficha.aspecto.cucharon !== undefined || autor.ficha.muelles) sonido.clonc();
    else sonido[g.tipo]();
  }

  fisicas?.paso(combate.luchadores);

  if (fase === 'presentacion' && reloj > 1.4) {
    irA('pelea');
    teclado.limpiar();
    mensaje(entrenando ? '¡A practicar!' : '¡A pelear!');
    sonido.campana();
  } else if (peleando) {
    const parado = combate.luchadores.some((l) => l.duelo || l.rebobina);
    if (!entrenando && !parado) tiempo = Math.max(0, tiempo - PASO);
    // El K.O. de mentira de Vidriera se ve igual que uno de verdad
    const mentirosa = combate.luchadores.findIndex((l) => l.truco instanceof Vidriera && l.truco.mintiendo);
    if (mentirosa >= 0) mensaje('¡K.O.!', `Ronda para ${nombreEquipo(1 - (mentirosa % 2))}`);
    else if (reloj > 0.7 && !parado && !combate.luchadores.some((l) => l.renace > 0)) mensaje('');
    if (equipoCaido(0) || equipoCaido(1) || tiempo === 0) terminarRonda();
  } else if (fase === 'finRonda' && reloj > 2.8) {
    siguiente();
  }
}

// ---------- Bucle ----------

/** Rincones del decorado donde se esconde quien usa la ulti. */
const ESCONDITES = [{ x: -3.4, z: -4.65 }, { x: -8, z: -4.65 }];

const MANOS = ['✊ PIEDRA', '✌️ TIJERA', '✋ PAPEL'];
const senales = [0, 1].map(() => [...MANOS, '¡NADA!'].map((m) => {
  const c = crearCartel(m);
  c.scale.set(3, 0.75, 1);
  return c;
}));
/** Cuenta atrás y resultado del duelo; lo lleva quien lo ha lanzado. */
function pasoDuelo(l: Luchador, antes: Duelo | null, tAntes: number, resultadoAntes: string | null) {
  const d = l.duelo ?? antes;
  if (!d || d.de !== l) return;
  if (!l.duelo) return mensaje('');
  const mio = combate.luchadores.indexOf(d.de) === 0 ? 0 : combate.luchadores.indexOf(d.contra) === 0 ? 1 : null;
  if (d.resultado && !resultadoAntes) {
    // Lo que cuenta es quién gana desde el lado del jugador.
    const izquierda = combate.luchadores.indexOf(d.de) % 2 === 0;
    const bien = (d.resultado === 'gana') === izquierda;
    mensaje(d.resultado === 'empate' ? '¡Empate!' : !bien ? 'Duelo perdido' : duo ? '¡Ganáis el duelo!' : '¡Ganas el duelo!');
    sonido.campana();
  } else if (!d.resultado) {
    if (Math.floor(d.t) > Math.floor(tAntes) || tAntes === 0) sonido.cuenta();
    const mano = mio === null ? null : d.manos[mio];
    const ayuda = mio === null ? 'Se la juegan ellos' : mano === null ? 'J piedra · K tijera · L papel' : `Has elegido ${MANOS[mano]}`;
    mensaje(String(Math.ceil(ELIGE_DUELO - d.t)), ayuda);
  }
}

/** Enseña a los hermanos que no pelean cuando toca: menú, relevo, duelo y celebración. */
function dibujarGrupo(i: number, dt: number, celebra: boolean) {
  const grupo = grupos[i];
  if (!grupo) return;
  const l = combate.luchadores[i];
  const formas = PERSONAJES.find((p) => p.id === l.ficha.id)!.formas!;
  const enMenu = fase === 'menu' && i % 2 === 0;
  const enDuelo = l.duelo?.de === l;
  salida[i] = Math.max(0, salida[i] - dt);
  let n = 0;
  grupo.forEach((m, k) => {
    if (k === l.forma) return;
    n++;
    const lado = n === 1 ? -1 : 1;
    const saliente = salida[i] > 0 && k === (l.forma + grupo.length - 1) % grupo.length;
    if (!enMenu && !enDuelo && !celebra && !saliente) return m.ocultar();
    const x = enMenu ? l.x + lado * (vitrina ? 1.25 : 0.85) : enDuelo ? l.x - l.mira * 0.95 * n : celebra ? l.x + lado * 1.15 : l.x - l.mira * (0.6 + (0.4 - salida[i]) * 4);
    m.actualizar(Object.assign(Object.create(l), {
      ficha: formas[k], x, vx: 0, vy: 0, enSuelo: true, estado: 'libre', bloqueando: false, flotando: false, voltereta: 0, inflado: false, sellado: 0,
    }) as Luchador, dt, celebra);
    m.raiz.position.z = enMenu && !vitrina ? -0.8 : celebra ? 0 : -0.5;
    m.trofeo.visible = false;
    if (vitrina && enMenu) m.raiz.rotation.y = 0.35 + Math.sin(performance.now() / 1400) * 1.1;
  });
}

const CREDITOS = ['DIRECCIÓN', 'GUION', 'GOLPES', 'MÚSICA', 'DOBLES', 'EFECTOS', 'VESTUARIO', 'CATERING', 'GRACIAS', 'FIN'];
/** Carteles que caen: uno por palabra, y uno por cada segundo del reloj según hacen falta. */
const letreros = new Map<string, THREE.Sprite>();
const letrero = (texto: string) => {
  let c = letreros.get(texto);
  if (!c) letreros.set(texto, c = crearCartel(texto, /^[¡¿]/.test(texto) ? 1024 : 512));
  return c;
};
const ceras: Ceras[] = [];
progreso.reembolsar(PERSONAJES.map((p) => p.id));
const suertes: Suerte[] = [];
const pendientes: Pendientes[] = [];
const vistasTruco: (VistaTruco | undefined)[] = [];
const signoPausa = [0, 1].map(() => crearCartel('⏸'));

/** Lo que Novale va dibujando, la suerte de Chiripa y lo que gritan. */
function dibujarCeras() {
  let n = 0;
  let q = 0;
  let u = 0;
  vistasTruco.forEach((v, i) => {
    if (v && (fase === 'menu' || combate.luchadores[i]?.ficha !== v.ficha)) {
      v.quitar();
      vistasTruco[i] = undefined;
    }
  });
  if (fase === 'menu') {
    for (const c of letreros.values()) c.visible = false;
    // Dragón va enseñando todos sus tamaños
    for (const l of combate.luchadores) if (l.truco instanceof Dragonazo) l.truco.talla = 1 + (Math.floor(performance.now() / 2300) % 4);
    // …y Gólem, cómo se va montando
    // …y a Doña Araña se le van abriendo los ojos
    // Mímico, de vez en cuando, se hace pasar por otra cosa
    for (const l of combate.luchadores) if (l.truco instanceof Mimico) { const s = performance.now() / 1000; l.truco.quieto = 0; l.truco.hambre = 1; l.truco.disfraz = s % 6 > 4.4 ? { t: s % 6 - 2.6, que: Math.floor(s / 6) % 3 } : null; }
    // Al Enterrador le va cambiando el mundo que viene
    for (const l of combate.luchadores) if (l.truco instanceof Enterrador) l.truco.siguiente = Math.floor(performance.now() / 1500) % 4;
    // Tresmuertes enseña cómo queda en cada muerte
    for (const l of combate.luchadores) if (l.truco instanceof Tresmuertes) l.truco.forma = Math.floor(performance.now() / 1900) % 4;
    for (const l of combate.luchadores) if (l.truco instanceof Tajo) l.truco.luce = true;
    // Sin Sol, de vez en cuando, saca las alas
    for (const l of combate.luchadores) if (l.truco instanceof SinSol) l.truco.luna = performance.now() % 7000 > 4200 ? 1 : 0;
    // Caído va abriendo las alas
    for (const l of combate.luchadores) if (l.truco instanceof Caido) l.truco.abiertas = Math.min(6, Math.floor((performance.now() % 9000) / 1000));
    // Kraken, de vez en cuando, se sale del traje
    for (const l of combate.luchadores) if (l.truco instanceof Kraken) l.truco.asoma = performance.now() % 7000 > 4600;
    for (const l of combate.luchadores) if (l.truco instanceof DonaArana) l.truco.abiertos = Math.floor(performance.now() / 700) % 9;
    for (const l of combate.luchadores) if (l.truco instanceof Golem) l.truco.trozos = Math.floor(performance.now() / 1500) % 6;
  }
  else combate.luchadores.forEach((l, i) => {
    if (l.ficha.dedo) (ceras[n++] ??= new Ceras(escena)).dibujar(l, mapa.limite);
    if (l.ficha.suerte) (suertes[q++] ??= new Suerte(escena)).dibujar(l, munecos[i].ganando);
    if (l.truco) (vistasTruco[i] ??= new VistaTruco(escena, l)).dibujar(l, munecos[i].ganando);
    if (l.ficha.aplaza) {
      const duerme = munecos[i].ganando >= 0;
      const color = l.ficha.aspecto.despertador ?? 0xff7a2f;
      if (pendientes[u]?.color !== color) {
        pendientes[u]?.quitar();
        pendientes[u] = new Pendientes(escena, color);
      }
      pendientes[u++].dibujar(l, duerme);
      if (duerme || l.tumbado > 0) {
        const f = (performance.now() / 1300) % 1;
        const s = letrero('Zzz');
        s.visible = true;
        s.scale.set(2.4 + f, 0.6 + f * 0.25, 1);
        s.position.set(l.x - l.mira * (0.5 + f * 0.3), l.y + 2 + f * 0.7, 0.6);
        s.material.rotation = 0.2;
      }
    }
    const m = l.mascota;
    if (m && m.fase === 'avisa') {
      const s = letrero(m.ficha.grito);
      s.visible = true;
      s.scale.set(4.4, 0.55, 1);
      s.position.set(m.x, m.y + 1.25, 0.8);
      s.material.rotation = Math.sin(m.t * 40) * 0.05;
    }
    if (!l.grito) return;
    const s = letrero(l.grito.texto);
    const mama = l.grito.texto === '¡MAMÁÁÁ!';
    const alto = (mama ? 1.5 : 0.75) * Math.min(1, 0.5 + l.grito.t * 5);
    s.visible = true;
    s.scale.set(alto * 8, alto, 1);
    s.position.set(l.x, l.y + 2.35 + l.grito.t * 0.3, 0.8);
    s.material.rotation = Math.sin(l.grito.t * 30) * (mama ? 0.06 : 0.02);
  });
  for (; n < ceras.length; n++) ceras[n].esconder();
  for (; q < suertes.length; q++) suertes[q].esconder();
  for (; u < pendientes.length; u++) pendientes[u].esconder();
}

function dibujarMarcadorRoto() {
  for (const c of letreros.values()) c.visible = false;
  signoPausa.forEach((c) => { c.visible = false; });
  combate.luchadores.filter((l) => l.pausado > 0 && !l.enemigos.some((e) => e.plazo || e.truco instanceof Fallo)).slice(0, 2).forEach((l, n) => {
    const c = signoPausa[n];
    c.visible = true;
    c.scale.set(8, 2, 1);
    c.position.set(l.x, l.y + 2.9, 0.6);
  });
  for (const l of combate.luchadores) for (const c of l.caidos) {
    const reloj = c.texto >= CREDITOS.length;
    const s = letrero(reloj ? String(Math.ceil(tiempo)).padStart(2, '0') : CREDITOS[c.texto]);
    s.visible = true;
    const k = Math.max(0, c.queda) / CAIDA;
    const bote = c.queda < 0 ? Math.sin((-c.queda / 0.35) * Math.PI) * 0.35 : 0;
    const ancho = c.gordo ? 7.5 : reloj ? 5.2 : 3.4;
    s.scale.set(ancho, ancho / 4, 1);
    s.position.set(c.x, c.y + (c.gordo ? 0.8 : 0.5) + k * k * 6 + bote, 0.7);
    s.material.rotation = (c.texto % 2 ? 1 : -1) * k * 0.5;
  }
  $('roto').classList.toggle('visible', combate.luchadores.some((l) => l.creditos));
}

function dibujarEcos(i: number, dt: number, celebra: boolean) {
  const l = combate.luchadores[i];
  ecos[i].forEach((m, k) => {
    const p = l.patadas[k];
    const e = l.eco;
    const f = e?.marcos[Math.max(0, e.i - 1)];
    let como: Partial<Luchador> | null = null;
    if (p) como = p.t < 0 ? null : { x: p.x, y: p.y, mira: p.lado, estado: 'patada', t: p.t };
    else if (k > 0) como = null;
    else if (e && f) como = { x: e.x, y: e.y, mira: f.mira * e.lado, estado: f.estado, t: f.t, vx: f.vx * e.lado, vy: f.vy, enSuelo: f.enSuelo, bloqueando: f.bloqueando };
    else if (l.aupado) como = { x: l.aupado.x, y: l.aupado.y, gesto: 'aupa' };
    else if (celebra && munecos[i].chocando) como = { x: l.x + l.mira * 0.95, y: l.y, mira: -l.mira, gesto: 'choca' };
    if (!como) {
      m.raiz.visible = false;
      return;
    }
    m.actualizar(Object.assign(Object.create(l), { vx: 0, vy: 0, enSuelo: true, estado: 'libre', bloqueando: false, sellado: 0, alReves: 0, transparente: 0, humo: 0, eco: null, cinta: null, patadas: [], rebobina: null, ...como }) as Luchador, dt);
    m.raiz.position.z = 0.12;
  });
}

function dibujarLuchador(i: number, dt: number, celebra: boolean) {
  const l = combate.luchadores[i];
  if (grupos[i]) munecos[i] = grupos[i]![l.forma];
  dibujarGrupo(i, dt, celebra);
  const sombra = sombras[i];
  const variante = (cambios: Partial<Luchador>) =>
    Object.assign(Object.create(l), { vx: 0, vy: 0, enSuelo: true, humo: 0, espectro: null, ...cambios }) as Luchador;

  if (l.relevo && sombra) {
    sombra.actualizar(l, dt);
    munecos[i].actualizar(variante({ x: ESCONDITES[i % 2].x, y: 0, estado: 'libre', bloqueando: true }), dt);
    munecos[i].raiz.position.z = ESCONDITES[i % 2].z;
    return;
  }
  munecos[i].actualizar(l, l.pausado > 0 ? 0 : l.despacio > 0 ? dt * 0.5 : dt, celebra);
  dibujarEcos(i, dt, celebra);
  if (!sombra) return;
  const e = l.espectro;
  if (e?.fase === 'golpea') {
    sombra.actualizar(variante({ x: e.x, y: e.y, mira: -e.dir, estado: 'patada', t: e.t }), dt);
  } else if (celebra) {
    sombra.actualizar(variante({ x: l.x - l.mira * 1.1, estado: 'libre' }), dt, true);
    sombra.raiz.position.z = -1;
  } else sombra.raiz.visible = false;
}

const foco = new THREE.Vector3(0, 1.6, 0);
let distancia = 10;
/** De 0 a 1: lo que lleva girado el campo cuando Caído enseña la cara. */
let vuelco = 0;
const giradoYa = () => vuelco > 0.5;

function moverCamara(dt: number) {
  // Se encuadra a quien siga en pie; el jugador, siempre.
  const vistos = combate.luchadores.filter((l, i) => fase === 'menu' ? i === 0 || (i === 2 && !vitrina) : i === 0 || l.estado !== 'ko' || combate.luchadores.length === 2);
  const xs = vistos.map((l) => l.x);
  const ys = vistos.map((l) => l.y);
  const [izq, der, bajo, techo] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = 1 - Math.exp(-dt * 5);
  const enMenu = fase === 'menu';
  const estrecha = Math.max(1, 1.6 / camara.aspect);
  const altos = enMenu && combate.luchadores.some((l, i) => l.truco && (i === 0 || !vitrina));
  const lejos = vitrina ? (altos ? 13.5 : 11) : enMenu ? (pantalla === 'luchadores' ? (duo || altos ? 13.5 : 11) : duo ? 9 : altos ? 8.6 : 6.8) : THREE.MathUtils.clamp(5.5 + (vistos.some((l) => l.gigante || l.hab || l.festin || l.zapatilla || l.truco?.enUlti) ? 3.5 : 0) + (der - izq) * 0.95 + (techo - bajo) * 0.8, vistos.some((l) => l.gigante || l.hab || l.festin || l.zapatilla) ? 11 : 8, 25);
  distancia += (lejos * estrecha - distancia) * k;
  foco.x += (THREE.MathUtils.clamp(vitrina ? combate.luchadores[0].x : (izq + der) / 2, 4 - mapa.limite, mapa.limite - 4) - foco.x) * k;
  // En el menú se baja el encuadre para que los luchadores asomen por encima del panel.
  foco.y += ((enMenu ? (pantalla === 'inicio' || pantalla === 'modos' ? (altos ? 0.7 : 0.5) : altos ? 0.6 : 0.45) : 1.55 + (bajo + techo) * 0.35) - foco.y) * k;
  if (!enMenu) {
    // Quien esté más arriba nunca queda tapado por el marcador, aunque suba muy deprisa.
    const alto = (l: Luchador) => l.y + (l.gigante ? 3.6 : (l.ficha.paraguas || l.ficha.planea) && l.flotando ? 3.3 : l.ficha.aspecto.tamano || l.ficha.aspecto.animal === 'caracol' ? 2.7 : 2.3);
    const mediaAltura = distancia * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    foco.y = Math.max(foco.y, Math.max(...vistos.map(alto)) - mediaAltura * 0.68);
  }
  // Si el panel del menú crece, la imagen sube para que no tape a los luchadores.
  const tapa = enMenu && (vitrina || pantalla === 'luchadores') ? Math.max(0, $(vitrina ? 'tienda' : 'menu').offsetHeight / innerHeight - (vitrina ? 0.38 : 0.42)) : 0;
  camara.setViewOffset(innerWidth, innerHeight, 0, Math.min(0.36, tapa) * innerHeight, innerWidth, innerHeight);
  const s = efectos.temblor;
  camara.position.set(foco.x + (Math.random() - 0.5) * s, foco.y + 1.1 + (Math.random() - 0.5) * s, distancia);
  camara.lookAt(foco.x, foco.y, 0);
  const metaVuelco = !enMenu && fase !== 'finCombate' && combate.luchadores.some((l) => l.truco?.bocaAbajo) ? 1 : 0;
  vuelco += (metaVuelco - vuelco) * (1 - Math.exp(-dt * 7));
  if (Math.abs(metaVuelco - vuelco) < 0.002) vuelco = metaVuelco;
  if (vuelco) camara.rotateZ(vuelco * Math.PI);
}

let anterior = performance.now();
let acumulado = 0;

/** Si el equipo no llega a 60 imágenes por segundo, se baja la nitidez antes que la fluidez. */
const NITIDEZ_MAXIMA = Math.min(devicePixelRatio, 2);
let nitidez = NITIDEZ_MAXIMA;
let imagenes = 0;
let segundos = 0;
function ajustarNitidez(dt: number) {
  if (dt >= 0.1) return; // tirón suelto o pestaña que vuelve: no cuenta
  imagenes++;
  segundos += dt;
  if (segundos < 1.5) return;
  const ritmo = imagenes / segundos;
  imagenes = segundos = 0;
  if (ritmo > 50 || nitidez <= 0.7) return;
  nitidez = Math.max(0.7, nitidez * 0.85);
  renderer.setPixelRatio(nitidez);
}

renderer.setAnimationLoop((ahora) => {
  const dt = Math.min(Math.max(0, ahora - anterior) / 1000, 0.1);
  anterior = ahora;
  ajustarNitidez(dt);
  if (partida) {
    if (!pausa) partida.actualizar(dt);
    if (partida) partida.dibujar(renderer, turnoSombra = !turnoSombra);
    return;
  }
  if (!pausa) {
    acumulado += dt;
    while (acumulado >= PASO) {
      paso();
      acumulado -= PASO;
    }
    if (congelado <= 0) {
      const fin = fase === 'finRonda' || fase === 'finCombate';
      munecos.forEach((_, i) => dibujarLuchador(i, dt, fin && ganador === i % 2 && combate.luchadores[i].estado !== 'ko' && reloj > 0.6));
      const campeones = fin && ganador !== null && reloj > 0.6 ? combate.luchadores.filter((l, i) => i % 2 === ganador && l.estado !== 'ko') : [];
      if (!aplaudido && campeones.some((l) => l.ficha.celebracion === 'reverencia')) {
        aplaudido = true;
        sonido.aplausos();
      }
      const g = campeones.find((l) => l.ficha.celebracion === 'tender');
      combate.luchadores.forEach((l, i) => {
        const caido = l.estado === 'ko' && l !== g?.objetivo ? fisicas?.trapo(i) : null;
        if (caido) munecos[i].aplicarTrapo(caido);
      });
      const sonador = campeones.find((l) => l.truco instanceof Pesadilla);
      if (sonador) {
        if (!aplaudido) { aplaudido = true; sonido.ronquido(); }
        const caidos = combate.luchadores.filter((l) => sonador.enemigos.includes(l) && l.estado === 'ko');
        caidos.forEach((l, n) => {
          const [x, y] = Pesadilla.camita(sonador, n);
          const s = l.ficha.aspecto.tamano ?? 1;
          munecos[combate.luchadores.indexOf(l)].acostar(x + 0.95 * s, y + 0.95, -1);
        });
      }
      const borrador = campeones.find((l) => l.truco instanceof Fallo);
      if (borrador) {
        const k = munecos[combate.luchadores.indexOf(borrador)].ganando;
        const caidos = munecos.filter((_, i) => i % 2 === (combate.luchadores.indexOf(borrador) + 1) % 2 && combate.luchadores[i].estado === 'ko');
        const tr = borrador.truco as Fallo;
        if (k > 0.8 && !tr.restos.length) tr.restos = caidos.map((m) => { const p = m.centro(); return [p.x, Math.max(0, p.y - 0.3)]; });
        if (k > 0.95) caidos.forEach((m) => { m.raiz.visible = false; });
      }
      // Doña Araña los tiene invitados al té, envueltos
      const anfitriona = campeones.find((l) => l.truco instanceof DonaArana);
      if (anfitriona && munecos[combate.luchadores.indexOf(anfitriona)].ganando > 0.4) munecos.forEach((m, i) => { if (combate.luchadores[i] === anfitriona.enemigos[0]) m.raiz.visible = false; });
      const hambriento = campeones.find((l) => l.truco instanceof Eclipse);
      if (hambriento) {
        const k = Math.min(1, Math.max(0, munecos[combate.luchadores.indexOf(hambriento)].ganando - 0.05) / 0.9);
        combate.luchadores.forEach((l, i) => {
          if (l.estado !== 'ko' || k <= 0) return;
          const { raiz } = munecos[i];
          const an = Math.atan2(raiz.position.y - hambriento.y - 1.3, raiz.position.x - hambriento.x) + k * k * 9;
          const r = Math.hypot(raiz.position.y - hambriento.y - 1.3, raiz.position.x - hambriento.x) * (1 - k * k);
          raiz.position.set(hambriento.x + Math.cos(an) * r, Math.max(0.1, hambriento.y + 1.3 + Math.sin(an) * r), 0.5 * k);
          raiz.scale.multiplyScalar(Math.max(0.01, 1 - k));
          if (k >= 1) raiz.visible = false;
        });
      }
      mascotas.forEach((m, i) => m?.actualizar(dt, fin && ganador === i % 2 && reloj > 0.6));
      // La mascota no se chiva de dónde está, y al rival comido no se le ve
      mascotas.forEach((m, i) => { const tr = combate.luchadores[i].truco; if (m && tr instanceof Mimico) m.grupo.visible = !tr.disfraz && !tr.sinCampo; });
      const gloton = campeones.find((l) => l.truco instanceof Mimico || l.truco instanceof Enterrador || l.truco instanceof Tresmuertes || l.truco instanceof ReyCuervo || l.truco instanceof MilViboras || l.truco instanceof Kraken || l.truco instanceof Caido || l.truco instanceof SinSol || l.truco instanceof Tajo || l.truco instanceof Bufon || l.truco instanceof Ciro);
      if (gloton) munecos.forEach((m, i) => { if (combate.luchadores[i] === gloton.enemigos[0]) m.raiz.visible = false; });
      if (g) munecos[combate.luchadores.indexOf(g.objetivo)].colgar(g.x + g.mira * 1.7, g.y, -g.mira);
      const cartero = campeones.find((l) => l.ficha.celebracion === 'carta');
      if (cartero) munecos[combate.luchadores.indexOf(cartero.objetivo)].marca.visible = true;
      if (vitrina) munecos[0].hilo.visible = false; // al girar en la tienda se soltaría de la mano
      if (vitrina) munecos[0].raiz.rotation.y = 0.35 + Math.sin(ahora / 1400) * 1.1;
      else if (fase === 'menu') munecos.forEach((m, i) => {
        // En la portada miran de frente
        if (i % 2) return;
        m.hilo.visible = false;
        m.raiz.rotation.y = Math.sin(ahora / 1700 + i) * 0.28;
      });
    }
    // El rival es sorpresa: en el menú no se le ve
    if (fase === 'menu') munecos.forEach((m, i) => { if (i % 2) for (const g of m.grupos) g.visible = false; });
    const duelo = combate.luchadores.find((l) => l.duelo)?.duelo;
    senales.forEach((lista, k) => lista.forEach((c, m) => {
      const l = k ? duelo?.contra : duelo?.de;
      c.visible = !!l && !!duelo?.resultado && (duelo.manos[k] ?? 3) === m;
      if (l && c.visible) c.position.set(l.x + (k ? 0.95 : -0.95) * (Math.sign(duelo!.contra.x - duelo!.de.x) || 1), l.y + 0.2, 1.1);
    }));
    const yo = combate.luchadores[0];
    marca.visible = duo && fase !== 'menu' && fase !== 'finCombate' && yo.estado !== 'ko';
    marca.position.set(yo.x, yo.y + 2.5 * (yo.ficha.aspecto.tamano ?? 1), 0.4);
    efectos.actualizar(dt);
    escenario?.animar(ahora / 1000);
    quedaPerdon -= dt;
    perdon.visible = quedaPerdon > 0;
    quedaToc -= dt;
    toctoc.visible = quedaToc > 0;
    quedaGracias -= dt;
    gracias.visible = quedaGracias > 0;
    gracias.position.y += dt * 0.4;
    quedaBurp -= dt;
    burp.visible = quedaBurp > 0;
    burp.position.y += dt * 0.5;
    perdon.position.y += dt * 0.4;
    oscuridad += ((combate.luchadores.some((l) => l.apagon) ? 1 : combate.luchadores.some((l) => l.cama || l.publico || l.hab || l.festin || l.zapatilla) ? 0.72 : 0) - oscuridad) * (1 - Math.exp(-dt * 9));
    telon.material.opacity = oscuridad;
    telon.visible = oscuridad > 0.01;
    for (const { luz, intensidad } of luces) luz.intensity = intensidad * (1 - oscuridad);
    escena.environmentIntensity = AMBIENTE * (1 - oscuridad);
    const nivel = combate.luchadores.some((l) => l.marea) ? 6.2 : -0.5;
    agua.position.y += (nivel - 4 - agua.position.y) * (1 - Math.exp(-dt * 3));
    agua.position.x = Math.sin(ahora / 900) * 0.4;
    agua.visible = agua.position.y > -4.3;
    moverCamara(dt);
    pintarMarcador();
    dibujarMarcadorRoto();
  }
  dibujarCeras();
  // Las sombras son lo más caro: se rehacen una imagen sí y otra no.
  renderer.shadowMap.needsUpdate = turnoSombra = !turnoSombra;
  esconderPartidas();
  esconderCampo();
  renderer.render(escena, camara);
  cortarImagen(dt);
});

sortear();
irA('menu');
