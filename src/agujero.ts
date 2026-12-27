/** Agujero negro de verdad: núcleo sin luz, anillo de fotones y disco de fuego. Mira siempre a la cámara. */
import * as THREE from 'three';

const reloj = { value: 0 };
const VERT = /* glsl */`
uniform float adelante;
varying vec2 p;
void main() {
  p = position.xy;
  vec2 e = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  vec4 mv = modelViewMatrix * vec4(0., 0., 0., 1.);
  mv.xy += position.xy * e;
  mv.z += adelante * e.x;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform float t, disco, fuerza;
uniform vec3 color, claro;
varying vec2 p;
void main() {
  float r = length(p);
  float a = atan(p.y, p.x);
  float nucleo = smoothstep(.375, .345, r);
  float foton = exp(-pow((r - .4) / .03, 2.));
  float brillo, delante = 0.;
  if (disco > .5) {
    // Disco inclinado: la mitad de abajo pasa por delante del núcleo
    float c = cos(.32), s = sin(.32);
    vec2 q = vec2(c * p.x + s * p.y, (c * p.y - s * p.x) / .27);
    float d = length(q);
    float giro = .62 + .38 * sin(atan(q.y, q.x) * 4. + log(d + .01) * 11. + t * 7.);
    float capa = smoothstep(.44, .54, d) * smoothstep(1., .62, d) * giro;
    delante = q.y < 0. ? capa : 0.;
    // La luz de detrás se dobla por encima
    float halo = smoothstep(.72, .4, r) * (.55 + .2 * sin(a * 3. - t * 4.));
    brillo = max(capa * (1.15 - .45 * p.x), halo);
  } else {
    // Sol tapado: llamas alrededor
    float rayo = .5 + .28 * sin(a * 7. + t * 2.3) + .22 * sin(a * 13. - t * 3.7);
    brillo = smoothstep(.62 + rayo * .36, .37, r);
  }
  float luz = max(max(brillo, foton * 1.2) * (1. - nucleo), delante) * fuerza;
  float alfa = clamp(max(nucleo, luz * 1.5), 0., 1.);
  vec3 col = mix(color, claro, clamp(luz * 1.15 - .35 + foton * .5, 0., 1.)) * min(1., luz * 1.6);
  col = mix(col, vec3(.012, .004, .02), nucleo * (1. - clamp(delante * 1.6, 0., 1.)));
  gl_FragColor = vec4(col, alfa);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Con escala 1, el disco llega a 1 y el núcleo a 0,36. `sol`: sin disco, un sol tapado. */
export function agujero(padre: THREE.Object3D, color: number, e = 1, adelante = 0, sol = false) {
  const c = new THREE.Color(color);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    uniforms: { t: reloj, disco: { value: sol ? 0 : 1 }, fuerza: { value: 1 }, adelante: { value: adelante }, color: { value: c }, claro: { value: c.clone().lerp(new THREE.Color(0xfff6d0), 0.8) } },
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.scale.setScalar(e);
  m.renderOrder = 3;
  m.onBeforeRender = () => { reloj.value = performance.now() / 1000; };
  padre.add(m);
  return m;
}
