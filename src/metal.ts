/** Metal líquido que refleja de verdad lo que tiene alrededor: una sola cámara de seis caras para todo lo plateado. */
import * as THREE from 'three';

let camara: THREE.CubeCamera | null = null;
let blanco: THREE.WebGLCubeRenderTarget | null = null;
const metales = new Set<THREE.MeshPhongMaterial>();
const porColor = new Map<number, THREE.MeshPhongMaterial>();
let cara = 0;
let toca = 0;
let dentro = false;

function preparar() {
  if (blanco) return blanco;
  blanco = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  camara = new THREE.CubeCamera(0.4, 90, blanco);
  camara.coordinateSystem = THREE.WebGLCoordinateSystem;
  camara.updateCoordinateSystem();
  return blanco;
}

export function crearMetal(color: number) {
  // Con color propio (skins) refleja menos, para que se note; la plata lleva un poco de luz para no camuflarse
  const { s, l } = new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  const deColor = l < 0.8 || (s > 0.6 && l < 0.92);
  const m = new THREE.MeshPhongMaterial({ color, envMap: preparar().texture, combine: THREE.MixOperation, reflectivity: deColor ? 0.34 : 0.48, specular: 0xffffff, shininess: 140, emissive: color, emissiveIntensity: deColor ? 0.12 : 0.24 });
  metales.add(m);
  return m;
}
export function metal(color: number) {
  let m = porColor.get(color);
  if (!m) porColor.set(color, m = crearMetal(color));
  return m;
}

/** Al pintarse esta malla se renueva una cara del reflejo; con seis pasadas se ha visto todo el campo. */
export function refleja(malla: THREE.Mesh, dueno: THREE.Object3D) {
  malla.onBeforeRender = (r, escena) => {
    const ahora = performance.now();
    if (dentro || ahora < toca || !(escena instanceof THREE.Scene)) return;
    toca = ahora + 80;
    dentro = true;
    const c = camara!;
    dueno.getWorldPosition(c.position);
    c.position.y += 1.1;
    c.updateMatrixWorld();
    const antes = r.getRenderTarget();
    const sombras = r.shadowMap.autoUpdate;
    const visible = dueno.visible;
    dueno.visible = false;
    // Lo plateado no puede salir en su propio reflejo mientras se está pintando
    for (const m of metales) m.visible = false;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(blanco, cara);
    r.state.buffers.depth.setMask(true);
    r.render(escena, c.children[cara] as THREE.PerspectiveCamera);
    r.setRenderTarget(antes);
    r.shadowMap.autoUpdate = sombras;
    for (const m of metales) m.visible = true;
    dueno.visible = visible;
    cara = (cara + 1) % 6;
    dentro = false;
  };
}

/** Hoja de guadaña: el filo mira hacia abajo. */
export function guadana(r = 1) {
  const s = new THREE.Shape();
  s.moveTo(-0.08 * r, 0);
  s.quadraticCurveTo(0.5 * r, 0.32 * r, 1.05 * r, -0.42 * r);
  s.quadraticCurveTo(0.5 * r, 0.02 * r, -0.05 * r, -0.2 * r);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.04 * r, bevelSize: 0.015 * r, bevelThickness: 0.015 * r, bevelSegments: 2, curveSegments: 14 });
}
