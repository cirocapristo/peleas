/** Teclado y ratón de la arena. Con el ratón se apunta; sin él, se dispara solo al más cercano. */
export type Camara = 'arriba' | 'primera';

export class MandoArena {
  private teclas = new Set<string>();
  /** Ratón en la pantalla, de −1 a 1. */
  raton = { x: 0, y: 0 };
  /** Si lo último que se usó para apuntar fue el ratón. */
  conRaton = false;
  private clic = false;
  private ultiPulsada = false;
  /** En primera persona: hacia dónde mira la cabeza. */
  giro = 0;
  alto = -0.12;
  activo = false;
  camara: Camara = 'arriba';
  alCambiar = () => {};
  alSoltar = () => {};
  private quitar = new AbortController();
  private preso = false;

  constructor(private lienzo: HTMLCanvasElement) {
    const o = { signal: this.quitar.signal };
    const USA = /^(Key[WASDJKLIOQEV]|Arrow.*|Space)$/;
    addEventListener('keydown', (e) => {
      if (!this.activo || e.ctrlKey || e.metaKey || e.altKey || !USA.test(e.code)) return;
      e.preventDefault();
      if (e.code === 'KeyJ' && !e.repeat) this.conRaton = false;
      if (e.code === 'KeyV' && !e.repeat) this.alCambiar();
      if (/^(KeyI|KeyO|KeyK|Space)$/.test(e.code) && !e.repeat) { this.ultiPulsada = true; if (e.code !== 'Space') this.conRaton = false; }
      this.teclas.add(e.code);
    }, o);
    addEventListener('keyup', (e) => this.teclas.delete(e.code), o);
    addEventListener('blur', () => this.limpiar(), o);
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === lienzo) {
        this.giro -= e.movementX * 0.0024;
        this.alto = Math.max(-0.9, Math.min(0.5, this.alto - e.movementY * 0.0022));
      } else {
        this.raton = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.conRaton = true;
      }
    }, o);
    lienzo.addEventListener('mousedown', (e) => {
      if (!this.activo) return;
      this.atrapar();
      this.conRaton = true;
      if (e.button === 0) this.clic = true;
      else if (e.button === 2) this.ultiPulsada = true;
    }, o);
    addEventListener('mouseup', (e) => { if (e.button === 0) this.clic = false; }, o);
    lienzo.addEventListener('contextmenu', (e) => { if (this.activo) e.preventDefault(); }, o);
    document.addEventListener('pointerlockchange', () => {
      const ahora = document.pointerLockElement === lienzo;
      // Con Esc el navegador suelta el ratón: es la pausa
      if (this.preso && !ahora && this.activo && this.camara === 'primera') this.alSoltar();
      this.preso = ahora;
    }, o);
  }

  /** En primera persona el ratón se queda dentro del juego. */
  atrapar() {
    if (this.camara !== 'primera' || document.pointerLockElement === this.lienzo) return;
    try { void Promise.resolve(this.lienzo.requestPointerLock()).catch(() => {}); } catch { /* sin permiso: quedan las flechas */ }
  }
  soltar() {
    this.preso = false;
    if (document.pointerLockElement === this.lienzo) document.exitPointerLock();
  }
  limpiar() { this.teclas.clear(); this.clic = this.ultiPulsada = false; }

  /** Movimiento en el plano, contando con la cámara, y si ataca. */
  leer(dt: number) {
    const t = (...c: string[]) => Number(c.some((x) => this.teclas.has(x)));
    const primera = this.camara === 'primera';
    let x = t('KeyD', ...(primera ? [] : ['ArrowRight'])) - t('KeyA', ...(primera ? [] : ['ArrowLeft']));
    let z = t('KeyS', 'ArrowDown') - t('KeyW', 'ArrowUp');
    if (primera) {
      this.giro += (t('ArrowLeft', 'KeyQ') - t('ArrowRight', 'KeyE')) * dt * 2.6;
      // De frente es (sen, cos) del giro; la derecha, un cuarto de vuelta
      const [s, c] = [Math.sin(this.giro), Math.cos(this.giro)];
      [x, z] = [-s * z - c * x, -c * z + s * x];
    }
    const orden = { mx: x, mz: z, ataca: this.clic || t('KeyJ') > 0, ulti: this.ultiPulsada };
    this.ultiPulsada = false;
    return orden;
  }

  liberar() { this.soltar(); this.quitar.abort(); }
}
