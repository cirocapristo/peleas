import { ordenVacia, type Orden } from './combate';

const TECLAS: Record<string, keyof Orden | 'izquierda' | 'derecha'> = {
  KeyA: 'izquierda', ArrowLeft: 'izquierda',
  KeyD: 'derecha', ArrowRight: 'derecha',
  KeyW: 'saltar', ArrowUp: 'saltar', Space: 'saltar',
  KeyS: 'bajar', ArrowDown: 'bajar',
  KeyJ: 'punetazo', KeyK: 'patada', KeyL: 'bloquear', KeyI: 'poder', KeyO: 'ulti',
};

export class Teclado {
  private mantenidas = new Set<string>();
  private pulsadas = new Set<string>();
  /** Solo captura las teclas mientras se pelea, para no estorbar en los menús. */
  activo = false;

  constructor() {
    addEventListener('keydown', (e) => {
      const accion = TECLAS[e.code];
      if (!this.activo || !accion || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) this.pulsadas.add(accion);
      this.mantenidas.add(e.code);
    });
    addEventListener('keyup', (e) => this.mantenidas.delete(e.code));
    addEventListener('blur', () => this.limpiar());
  }

  limpiar() {
    this.mantenidas.clear();
    this.pulsadas.clear();
  }

  /** Lee la orden actual y consume las pulsaciones. */
  leer(): Orden {
    const m = (accion: string) => [...this.mantenidas].some((c) => TECLAS[c] === accion);
    const o = ordenVacia();
    o.mover = Number(m('derecha')) - Number(m('izquierda'));
    o.bloquear = m('bloquear');
    o.saltar = this.pulsadas.has('saltar');
    o.bajar = this.pulsadas.has('bajar');
    o.punetazo = this.pulsadas.has('punetazo');
    o.patada = this.pulsadas.has('patada');
    o.poder = this.pulsadas.has('poder');
    o.ulti = this.pulsadas.has('ulti');
    o.arriba = m('saltar');
    this.pulsadas.clear();
    return o;
  }
}
