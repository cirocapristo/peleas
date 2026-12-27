/** Cómo se ven los poderes de los personajes del 13 al 100. */
import * as THREE from 'three';
import type { Luchador } from './combate';
import type { Cosa, Mezcla, Trazo } from './mezcla';
import { objeto } from './taller';

const TRASTORNOS = { lento: 0x9fd8ff, mudo: 0x9a9aa8, plomo: 0x5a4a3a };

export class VistaMezcla {
  private libres: { g: THREE.Group; m: ReturnType<typeof objeto>['m'] }[][] = [[], []];
  private usados = new Map<Cosa, { g: THREE.Group; m: ReturnType<typeof objeto>['m']; k: 0 | 1 }>();
  private trazos = new Map<Trazo, THREE.Object3D>();
  private estrellas: THREE.Mesh[];
  private fiesta: Cosa[] = [];
  private antes = 0;

  constructor(private grupo: THREE.Group, private objetos: [string[], string[]], private colores: number[], private luz = 2) {
    this.estrellas = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      grupo.add(m);
      return m;
    });
  }

  private forma(z: Trazo) {
    const g = new THREE.Group();
    const color = this.colores[z.tipo === 'marca' ? 0 : this.luz - 1] ?? 0xffffff;
    const mat = (c: number, opacity: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    const pon = (geo: THREE.BufferGeometry, c: number, o: number, y = 0, zz = 0) => { const m = new THREE.Mesh(geo, mat(c, o)); m.position.set(0, y, zz); g.add(m); return m; };
    if (z.tipo === 'marca') pon(new THREE.RingGeometry(z.ancho * 0.72, z.ancho, 32).rotateX(-Math.PI / 2), 0xff3b4a, 0.85, 0.05, 0.1);
    else if (z.tipo === 'onda') { pon(new THREE.TorusGeometry(1, 0.07, 8, 40), color, 0.9, 0, 0.3); pon(new THREE.CircleGeometry(1, 32), 0xffffff, 0.22, 0, 0.25); }
    else if (z.tipo === 'rayo') {
      for (const [c, k, o] of [[color, 1, 0.55], [0xffffff, 0.45, 0.95]] as const) { const m = pon(new THREE.CylinderGeometry(z.alto * 0.5 * k, z.alto * 0.5 * k, z.ancho, 18).rotateZ(Math.PI / 2), c, o); m.position.x = (z.dir * z.ancho) / 2; }
    } else if (z.tipo === 'zona') { for (let i = 0; i < 7; i++) { const m = pon(new THREE.SphereGeometry(z.ancho * (0.32 + (i % 3) * 0.08), 14, 10), i % 2 ? color : 0xffffff, 0.24, z.alto * (0.2 + ((i * 0.37) % 1) * 0.6), 0.2); m.position.x = Math.sin(i * 2.4) * z.ancho * 0.6; } }
    else if (z.tipo === 'columna') { pon(new THREE.CylinderGeometry(z.ancho * 0.6, z.ancho, z.alto, 20, 1, true), color, 0.55, z.alto / 2); pon(new THREE.CylinderGeometry(z.ancho * 0.25, z.ancho * 0.45, z.alto, 16, 1, true), 0xffffff, 0.8, z.alto / 2); }
    else if (z.tipo === 'jaula') { for (let i = 0; i < 6; i++) { const m = pon(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6), color, 1, 1.05); m.position.x = Math.cos(i * 1.047) * 0.6; m.position.z = Math.sin(i * 1.047) * 0.6; } for (const y of [0.05, 2.1]) pon(new THREE.TorusGeometry(0.6, 0.045, 8, 26).rotateX(Math.PI / 2), 0xffffff, 1, y); }
    else if (z.tipo === 'marea') { pon(new THREE.BoxGeometry(z.ancho * 2 + 4, z.alto, 4.5), color, 0.6, z.alto / 2); for (let i = 0; i < 24; i++) { const m = pon(new THREE.SphereGeometry(0.75, 12, 8).scale(1, 0.3, 1), i % 2 ? color : 0xffffff, 0.5, z.alto, 1.4); m.position.x = -z.ancho + (i / 23) * z.ancho * 2; } }
    else if (z.tipo === 'escudo') { pon(new THREE.SphereGeometry(z.ancho * 0.85, 26, 18), color, 0.28, 1); pon(new THREE.TorusGeometry(z.ancho * 0.85, 0.05, 8, 40), 0xffffff, 0.9, 1); }
    this.grupo.add(g);
    return g;
  }

  dibujar(l: Luchador, t: number, ganando: number) {
    const tr = l.truco as Mezcla;
    const dt = Math.min(0.05, Math.max(0, t - this.antes));
    this.antes = t;
    if (ganando >= 0 && !this.fiesta.length) this.fiesta = Array.from({ length: 8 }, (_, n) => ({ n, m: (n % 2) as 0 | 1, esc: 0.8, giro: 0, t: 0 }) as Cosa);
    if (ganando < 0) this.fiesta = [];
    // Al ganar, hace malabares con lo suyo
    this.fiesta.forEach((c, i) => { const a = ganando * 2.6 + (i * Math.PI) / 4; c.x = l.x + Math.cos(a) * 1.7; c.y = l.y + 1.7 + Math.sin(a) * 1.25; c.giro = a * 2; });
    const hay = new Set<Cosa>([...(tr.piezas as Cosa[]), ...tr.fijas, ...this.fiesta]);
    for (const [c, u] of this.usados) if (!hay.has(c)) { u.g.visible = false; this.libres[u.k].push(u); this.usados.delete(c); }
    for (const c of hay) {
      let u = this.usados.get(c);
      if (!u) {
        const k = c.m;
        const o = this.libres[k].pop() ?? objeto(this.objetos[k], this.colores);
        this.grupo.add(o.g);
        this.usados.set(c, u = { ...o, k });
      }
      u.g.visible = c.t >= 0;
      const nace = Math.min(1, Math.max(0.05, c.t * 9 + (this.fiesta.length ? 1 : 0)));
      u.g.position.set(c.x, c.y, 0.25 + (c.n % 3) * 0.12);
      u.g.rotation.set(0, 0.35, c.giro);
      u.g.scale.setScalar(c.esc * 1.15 * nace);
      u.m.animar(t, dt, 1.5);
    }
    const vivos = new Set(tr.trazos);
    for (const [z, g] of this.trazos) if (!vivos.has(z)) { this.tira(g); this.trazos.delete(z); }
    for (const z of tr.trazos) {
      let g = this.trazos.get(z);
      if (!g) this.trazos.set(z, g = this.forma(z));
      const k = z.t / z.dura;
      g.position.set(z.x, z.y, 0);
      if (z.tipo === 'onda') g.scale.setScalar(Math.max(0.05, z.ancho * (z.dir < 0 ? 1 - k : Math.sqrt(k))));
      else if (z.tipo === 'rayo') g.scale.set(1, 1 - k * 0.7 + Math.sin(t * 60) * 0.08, 1);
      else if (z.tipo === 'columna') g.scale.set(1 - k * 0.5, Math.min(1, k * 5), 1 - k * 0.5);
      else if (z.tipo === 'zona') { g.rotation.y = t * 2; g.scale.setScalar(Math.min(1, z.t * 4, (z.dura - z.t) * 4)); }
      else if (z.tipo === 'marea') g.position.y = Math.min(0, -z.alto + z.t * 0.9, -z.alto + (z.dura - z.t) * 1.6) + Math.sin(t * 3) * 0.05;
      else if (z.tipo === 'marca') g.scale.setScalar(1.35 - k * 0.35);
      if (z.tipo === 'onda') g.children.forEach((m, i) => { ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (i ? 0.22 : 0.9) * (1 - k); });
    }
    const malo = l.enemigos.find((e) => (e.trastorno || e.alReves > 0) && e.estado !== 'ko');
    this.estrellas.forEach((m, i) => {
      m.visible = malo !== undefined;
      if (!malo) return;
      const a = t * 5 + i * 1.571;
      m.position.set(malo.x + Math.cos(a) * 0.55, malo.y + 2.25 + Math.sin(a * 2) * 0.06, Math.sin(a) * 0.5);
      m.rotation.set(t * 3, t * 4, 0);
      (m.material as THREE.MeshBasicMaterial).color.setHex(malo.trastorno ? TRASTORNOS[malo.trastorno.tipo] : 0xff7ad0);
    });
  }

  private tira(g: THREE.Object3D) {
    g.removeFromParent();
    g.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } });
  }

  quitar() {
    this.trazos.forEach((g) => this.tira(g));
    for (const u of [...this.libres.flat(), ...this.usados.values()]) u.m.liberar();
  }
}
