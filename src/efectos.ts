import * as THREE from 'three';
import type { Golpe } from './combate';

interface Chispa { malla: THREE.Mesh; v: THREE.Vector3; vida: number }

export class Efectos {
  temblor = 0;
  private chispas: Chispa[] = [];
  private geo = new THREE.OctahedronGeometry(0.09);
  private golpe = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  private bloqueo = new THREE.MeshBasicMaterial({ color: 0x8fe3ff });

  private bola = new THREE.SphereGeometry(0.17, 12, 10);
  private pluma = new THREE.MeshBasicMaterial({ color: 0xfaf6ea });
  private tierra = new THREE.MeshBasicMaterial({ color: 0xd8cbbb, transparent: true, opacity: 0.4, depthWrite: false });
  private negro = new THREE.MeshBasicMaterial({ color: 0x2b1a4d });

  constructor(private escena: THREE.Scene) {}

  impacto(g: Golpe) {
    this.temblor = Math.max(this.temblor, g.ko ? 0.45 : g.bloqueado ? 0.05 : g.tipo === 'patada' ? 0.22 : 0.1);
    const n = g.ko ? 28 : g.bloqueado ? 6 : g.tipo === 'patada' ? 15 : 9;
    for (let i = 0; i < n; i++) {
      const malla = new THREE.Mesh(this.geo, g.bloqueado ? this.bloqueo : this.golpe);
      malla.position.set(g.x, g.y, 0.35);
      const an = Math.random() * Math.PI * 2;
      const f = 2 + Math.random() * 5;
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3(Math.cos(an) * f + g.direccion * 3, Math.sin(an) * f + 1, Math.random() * 3), vida: 1 });
    }
  }

  /** Cascotes por todo el suelo. */
  sacudida(x: number, ancho: number, fuerza: number) {
    this.temblor = Math.max(this.temblor, fuerza);
    for (let i = 0; i < ancho * 3; i++) {
      const malla = new THREE.Mesh(this.geo, this.golpe);
      malla.position.set(x + (Math.random() - 0.5) * ancho, 0.1, (Math.random() - 0.5) * 2);
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3(0, 3 + Math.random() * 4, 0), vida: 0.9 });
    }
  }

  private papel = new THREE.BoxGeometry(0.24, 0.16, 0.015);
  /** Cartas que se escapan del buzón. */
  cartas(x: number, y: number) {
    for (let i = 0; i < 7; i++) {
      const malla = new THREE.Mesh(this.papel, this.pluma);
      malla.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.4, 0.3);
      malla.rotation.set(0, Math.random() * 2, Math.random() * 6);
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3((Math.random() - 0.5) * 6, 4 + Math.random() * 3, 1), vida: 1.3 });
    }
  }

  plumas(x: number, y: number) {
    for (let i = 0; i < 12; i++) {
      const malla = new THREE.Mesh(this.bola, this.pluma);
      malla.position.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.7, 0.3);
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3((Math.random() - 0.5) * 5, 3 + Math.random() * 3, 0), vida: 0.7 });
    }
  }

  /** Polvo que levantan los pies y los cuerpos al caer. */
  polvo(x: number, y: number, cuanto: number) {
    for (let i = 0; i < cuanto; i++) {
      const malla = new THREE.Mesh(this.bola, this.tierra);
      const lado = i % 2 ? 1 : -1;
      malla.position.set(x + lado * 0.15, y + 0.08, (Math.random() - 0.5) * 0.7);
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3(lado * (1 + Math.random() * 2.5), 1.2 + Math.random() * 1.6, 0), vida: 0.55 });
    }
  }

  humo(x: number, y: number) {
    for (let i = 0; i < 16; i++) {
      const malla = new THREE.Mesh(this.bola, this.negro);
      malla.position.set(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 1.5, 0.3);
      this.escena.add(malla);
      this.chispas.push({ malla, v: new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, Math.random()), vida: 1 });
    }
  }

  actualizar(dt: number) {
    this.temblor *= Math.exp(-dt * 9);
    this.chispas = this.chispas.filter((c) => {
      c.vida -= dt * 2.8;
      if (c.vida <= 0) {
        c.malla.removeFromParent();
        return false;
      }
      c.v.y -= 14 * dt;
      c.malla.position.addScaledVector(c.v, dt);
      c.malla.scale.setScalar(c.vida * 1.4);
      c.malla.rotation.x += dt * 12;
      return true;
    });
  }
}
