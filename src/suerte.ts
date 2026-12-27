import * as THREE from 'three';
import type { Luchador, TipoTrasto } from './combate';

const mate = (color: number, brillo = 0.12) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: brillo });

/** Lo que trae la suerte de Chiripa: canicas, moneda, palomas y todo lo que le cae al rival. */
export class Suerte {
  private grupo = new THREE.Group();
  private canicas: THREE.Mesh[] = [];
  private moneda = new THREE.Group();
  private palomas: { cuerpo: THREE.Group; alas: THREE.Object3D[] }[] = [];
  private trastos: Record<TipoTrasto, THREE.Group>;
  private sombra: THREE.Mesh;

  constructor(escena: THREE.Scene) {
    const suma = (padre: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const malla = new THREE.Mesh(g, m);
      malla.position.set(x, y, z);
      malla.castShadow = true;
      padre.add(malla);
      return malla;
    };
    const nuevo = () => {
      const g = new THREE.Group();
      this.grupo.add(g);
      return g;
    };
    const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
    const bola = (r: number) => new THREE.SphereGeometry(r, 22, 16);

    for (let i = 0; i < 3; i++) {
      const c = suma(this.grupo, bola(0.17), new THREE.MeshStandardMaterial({ color: [0x39c0ff, 0xff7ad0, 0x8fe36a][i], roughness: 0.08, metalness: 0.1, emissive: 0x1a5f80, emissiveIntensity: 0.5 }));
      suma(c, new THREE.TorusGeometry(0.12, 0.035, 8, 20).scale(1, 1, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0.08);
      this.canicas.push(c);
    }

    // Moneda: por un lado una cara contenta y por el otro una cruz
    this.moneda = nuevo();
    suma(this.moneda, new THREE.CylinderGeometry(0.62, 0.62, 0.12, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.65, roughness: 0.25, emissive: 0x7a4a00, emissiveIntensity: 0.5 }));
    const relieve = mate(0x9a6210);
    for (const s of [-1, 1]) suma(this.moneda, bola(0.07), relieve, 0.19 * s, 0.14, 0.07);
    suma(this.moneda, new THREE.TorusGeometry(0.27, 0.045, 8, 22, Math.PI).rotateZ(Math.PI), relieve, 0, -0.02, 0.07);
    for (const s of [-1, 1]) suma(this.moneda, caja(0.7, 0.13, 0.04), relieve, 0, 0, -0.07).rotation.z = 0.785 * s;

    const gris = [0x9aa6b8, 0xd8dee8, 0x7f8ca3];
    for (let i = 0; i < 6; i++) {
      const cuerpo = nuevo();
      const m = mate(gris[i % 3]);
      suma(cuerpo, bola(0.15), m).scale.set(1.5, 0.85, 0.85);
      suma(cuerpo, bola(0.085), m, 0.23, 0.1);
      suma(cuerpo, new THREE.ConeGeometry(0.03, 0.09, 8).rotateZ(-Math.PI / 2), mate(0xff9a3a), 0.33, 0.09);
      suma(cuerpo, bola(0.018), mate(0x14101c), 0.27, 0.13, 0.07);
      suma(cuerpo, caja(0.2, 0.03, 0.16), m, -0.27, 0.02);
      const alas = [-1, 1].map((s) => {
        const ala = new THREE.Group();
        ala.position.set(0, 0.06, 0.06 * s);
        cuerpo.add(ala);
        suma(ala, caja(0.2, 0.025, 0.34), m, 0, 0, 0.17 * s);
        return ala;
      });
      this.palomas.push({ cuerpo, alas });
    }

    // Piano de cola visto de frente: caja, tapa abierta, teclas y patas
    const piano = nuevo();
    const negro = new THREE.MeshStandardMaterial({ color: 0x1b1822, roughness: 0.18, emissive: 0x2a2440, emissiveIntensity: 0.4 });
    suma(piano, caja(2.2, 0.5, 1.2), negro, 0, 0.95);
    suma(piano, caja(2.2, 0.06, 1.2), negro, 0.1, 1.62, -0.35).rotation.set(-0.9, 0, 0.05);
    suma(piano, caja(0.05, 0.75, 0.05), negro, 0.9, 1.45, 0.1);
    suma(piano, caja(1.9, 0.1, 0.4), mate(0xfffaf0, 0.4), 0, 1.0, 0.72);
    for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) suma(piano, caja(0.07, 0.07, 0.22), negro, -0.84 + i * 0.14, 1.08, 0.66);
    for (const x of [-0.9, 0.9]) suma(piano, new THREE.CylinderGeometry(0.08, 0.05, 0.7, 12), negro, x, 0.35, 0.3);
    suma(piano, caja(2.24, 0.07, 1.24), mate(0xe0a83c, 0.3), 0, 0.73);

    const platano = nuevo();
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.rotation.y = (i * Math.PI) / 2 + 0.6;
      platano.add(g);
      suma(g, new THREE.TorusGeometry(0.2, 0.055, 8, 14, Math.PI * 0.7).rotateZ(0.4), mate(0xffdc3a, 0.35), 0.2, 0).scale.z = 0.8;
    }
    suma(platano, new THREE.CylinderGeometry(0.035, 0.06, 0.14, 8), mate(0x7a5a1a), 0, 0.27);

    const maceta = nuevo();
    suma(maceta, new THREE.CylinderGeometry(0.36, 0.25, 0.5, 22), mate(0xd0693a, 0.3), 0, 0.27);
    suma(maceta, new THREE.CylinderGeometry(0.41, 0.41, 0.13, 22), mate(0xe07a48, 0.3), 0, 0.55);
    suma(maceta, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), mate(0x3f8f4a, 0.3), 0, 0.85);
    for (let i = 0; i < 7; i++) suma(maceta, bola(0.11), mate(0xff7ab8, 0.4), Math.cos(i * 0.9) * 0.17, 1.14 + Math.sin(i * 0.9) * 0.17);
    suma(maceta, bola(0.11), mate(0xffe14d, 0.5), 0, 1.14, 0.05);

    const rayo = nuevo();
    const luz = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
    const halo = new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.4, depthWrite: false });
    const puntos = Array.from({ length: 10 }, (_, i) => new THREE.Vector3(i === 0 ? 0 : (i % 2 ? 0.5 : -0.45), i * 1.25, 0));
    for (let i = 0; i < 9; i++) {
      const a = puntos[i];
      const b = puntos[i + 1];
      for (const [grueso, m] of [[0.17, luz], [0.42, halo]] as const) {
        const tramo = suma(rayo, caja(grueso, a.distanceTo(b) + 0.1, grueso * 0.5), m, (a.x + b.x) / 2, (a.y + b.y) / 2);
        tramo.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y);
        tramo.castShadow = false;
      }
    }

    const meteorito = nuevo();
    suma(meteorito, new THREE.DodecahedronGeometry(1.05, 1), mate(0x5a4038, 0.25), 0, 0.95);
    for (let i = 0; i < 8; i++) suma(meteorito, bola(0.2 + (i % 3) * 0.05), mate(0xff7a1f, 1), Math.cos(i * 2.4) * 0.86, 0.95 + Math.sin(i * 2.4) * 0.84, 0.32);
    for (let i = 0; i < 4; i++) {
      const fuego = suma(meteorito, new THREE.ConeGeometry(1.05 - i * 0.2, 3.2 + i * 0.7, 20, 1, true), new THREE.MeshBasicMaterial({ color: [0xff5a1f, 0xff8a2a, 0xffc23a, 0xfff0a0][i], transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }), 0, 2.6 + i * 0.3);
      fuego.castShadow = false;
    }
    this.trastos = { piano, platano, maceta, rayo, meteorito };
    this.sombra = new THREE.Mesh(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
    this.grupo.add(this.sombra);
    escena.add(this.grupo);
    this.esconder();
  }

  esconder() {
    this.grupo.visible = false;
  }

  /** `ganando`: segundos que lleva celebrando, o −1. */
  dibujar(l: Luchador, ganando: number) {
    this.grupo.visible = true;
    const t = performance.now() / 1000;
    this.canicas.forEach((m, i) => {
      const c = l.canicas[i];
      m.visible = c !== undefined;
      if (c) {
        m.position.set(c.x, c.y, 0.15);
        m.rotation.set(0, t * 6, -c.x * 5);
      }
    });
    const v = l.volado;
    this.moneda.visible = v !== null;
    if (v) {
      const k = Math.min(1, v.t / 0.7);
      this.moneda.position.set(l.x + l.mira * 0.4, l.y + 2 + Math.sin(k * Math.PI) * 1.7 + (k >= 1 ? 0.5 : 0), 0.5);
      // Acaba enseñando el lado que ha salido
      this.moneda.rotation.x = (1 - k) * Math.PI * 9 + (v.cara ? 0 : Math.PI);
      this.moneda.scale.setScalar(k < 1 ? 0.75 : 1.15);
    }
    this.palomas.forEach(({ cuerpo, alas }, i) => {
      cuerpo.visible = l.bandada > 0;
      const an = i * 1.05;
      cuerpo.position.set(l.x + Math.cos(an) * 0.6 - l.mira * 0.1, l.y + 1.85 + (i % 3) * 0.28 + Math.sin(t * 9 + i) * 0.06, Math.sin(an) * 0.4);
      cuerpo.rotation.y = l.mira > 0 ? 0 : Math.PI;
      alas.forEach((ala, n) => { ala.rotation.x = (n ? -1 : 1) * Math.sin(t * 26 + i) * 0.9; });
    });
    for (const g of Object.values(this.trastos)) g.visible = false;
    this.sombra.visible = false;
    for (const c of l.trastos) this.caer(c.tipo, c.x, c.y, c.queda, c.dura);
    // Al ganar, el piano cae justo donde estaba
    if (ganando > 0.9 && ganando < 9) this.caer('piano', l.x, l.y, 1.5 - ganando, 0.6);
  }

  private caer(tipo: TipoTrasto, x: number, y: number, queda: number, dura: number) {
    const g = this.trastos[tipo];
    const k = Math.max(0, queda) / dura;
    g.visible = tipo === 'rayo' ? queda < 0.05 : true;
    const golpe = queda < 0 && tipo !== 'platano' ? Math.max(0, 0.15 + queda) : 0;
    g.position.set(x - (tipo === 'meteorito' ? k * k * 6 : 0), y + (tipo === 'rayo' || tipo === 'platano' ? 0.03 : k * k * 10), 0.1);
    g.rotation.z = tipo === 'meteorito' ? 0.55 : tipo === 'rayo' ? 0 : k * (tipo === 'maceta' ? 2.5 : 0.35);
    g.scale.set(1 + golpe * 1.5, 1 - golpe * 2.2, 1);
    if (queda > 0 && tipo !== 'platano') {
      this.sombra.visible = true;
      this.sombra.position.set(x, y + 0.05, 0.1);
      this.sombra.scale.setScalar((tipo === 'maceta' ? 0.5 : tipo === 'rayo' ? 0.8 : 1.3) * (1.15 - k * 0.8));
    }
  }
}
