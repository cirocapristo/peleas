/** Une las reglas, los gráficos, el mando y el marcador de una partida de todos contra todos. */
import type * as THREE from 'three';
import type { Personaje } from '../personajes';
import { sonido } from '../sonido';
import { Arena, PASO, type Jugador, type Suceso } from './juego';
import type { FormaUlti } from './estilos';
import { MandoArena, type Camara } from './mando';
import { LADO, MITAD, type MapaArena } from './mapas';
import { VistaArena } from './vista';

const $ = (id: string) => document.getElementById(id)!;
const ULTI: Record<FormaUlti, string> = {
  lluvia: 'lluvia de golpes donde apuntas', terremoto: 'explosión a tu alrededor', gigante: 'te haces enorme y te curas', canon: 'proyectil gigante que cruza los muros', tropa: 'siete que persiguen', salto: 'saltas y aplastas',
};
/** Segundos que se ve cómo acaba antes de dar el resultado. */
const DESPEDIDA = 1.6;

interface Opciones {
  lienzo: HTMLCanvasElement; entorno: THREE.Texture | null; mapa: MapaArena; equipos: Personaje[][]; nivel: number; camara: Camara; mascotas: (string | null)[];
  alCambiarCamara: (c: Camara) => void; alPausar: () => void; alTerminar: (puesto: number, equipos: number, bajas: number) => void;
}

export class Partida {
  readonly arena: Arena;
  readonly yo: Jugador;
  readonly mando: MandoArena;
  readonly vista: VistaArena;
  private sobra = 0;
  private aviso = { texto: '', t: 0 };
  private despedida = 0;
  private acabada = false;
  private dano = 0;
  private fondo: HTMLCanvasElement;

  constructor(private o: Opciones) {
    this.arena = new Arena(o.mapa, o.equipos, o.nivel);
    this.yo = this.arena.jugadores[0];
    o.mascotas.forEach((id, i) => { this.arena.jugadores[i].mascota = id; });
    this.mando = new MandoArena(o.lienzo);
    this.mando.giro = this.yo.giro;
    this.mando.camara = o.camara;
    this.mando.activo = true;
    this.mando.alSoltar = o.alPausar;
    this.mando.alCambiar = () => this.ponerCamara(this.mando.camara === 'arriba' ? 'primera' : 'arriba');
    this.vista = new VistaArena(this.arena, this.yo, o.entorno);
    this.fondo = this.dibujarFondo();
    $('arenaNombre').textContent = this.yo.ficha.nombre;
    this.ponerCamara(o.camara, false);
    this.decir(o.equipos[0].length > 1 ? '¡Última pareja en pie!' : '¡Último en pie!', 2.4);
  }

  private ponerCamara(c: Camara, avisa = true) {
    this.mando.camara = c;
    this.mando.limpiar();
    if (c === 'primera') { this.mando.giro = this.yo.giro; this.mando.atrapar(); } else this.mando.soltar();
    $('arenaPunto').hidden = c !== 'primera';
    const { ataque, ulti } = this.yo.estilo;
    const linea = (teclas: string[], texto: string) => {
      const s = document.createElement('span');
      for (const t of teclas) { const k = document.createElement('kbd'); k.textContent = t; s.append(k); }
      s.append(texto);
      return s;
    };
    $('arenaAyuda').replaceChildren(
      linea(['W', 'A', 'S', 'D'], 'moverte'),
      ...(c === 'primera' ? [linea(['Ratón', '←', '→'], 'mirar')] : []),
      linea(['Clic', 'J'], ataque.texto),
      linea(['Clic derecho', 'Espacio'], `ulti: ${ULTI[ulti]}`),
      linea(['V'], 'cambiar de cámara'),
    );
    if (avisa) this.o.alCambiarCamara(c);
  }

  private decir(texto: string, t = 1.8) { this.aviso = { texto, t }; }

  pausar(si: boolean) {
    this.mando.limpiar();
    this.mando.activo = !si && !this.acabada;
    if (si) this.mando.soltar();
    else if (!this.acabada) this.mando.atrapar();
  }

  actualizar(dt: number) {
    this.sobra += dt;
    const { arena, yo } = this;
    while (this.sobra >= PASO) {
      this.sobra -= PASO;
      if (this.mando.activo) Object.assign(yo.mando, this.mando.leer(PASO));
      else Object.assign(yo.mando, { mx: 0, mz: 0, ataca: false, ulti: false });
      this.vista.apuntar(this.mando);
      arena.paso();
      for (const s of arena.sucesos) { this.vista.suceder(s); this.contar(s); }
      arena.sucesos = [];
    }
    this.vista.actualizar(dt, this.mando);
    this.aviso.t -= dt;
    this.dano *= Math.exp(-dt * 5);
    this.pintar();
    // Se acaba cuando cae tu equipo o cuando solo queda uno
    const fuera = !arena.jugadores.some((j) => j.vivo && j.equipo === yo.equipo);
    if (this.acabada || (!fuera && !arena.fin)) return;
    this.despedida += dt;
    if (this.despedida < DESPEDIDA) return;
    this.acabada = true;
    this.mando.activo = false;
    this.mando.soltar();
    this.o.alTerminar(yo.puesto, arena.equipos, arena.jugadores.filter((j) => j.equipo === yo.equipo).reduce((n, j) => n + j.bajas, 0));
  }

  private contar(s: Suceso) {
    const { yo } = this;
    const cerca = Math.hypot(s.x - yo.x, s.z - yo.z) < 15;
    if (s.tipo === 'golpe') {
      if (s.a === yo) { this.dano = Math.min(1, this.dano + s.dano / 22); sonido.patada(); }
      else if (s.de === yo) sonido.punetazo();
    } else if (s.tipo === 'tiro') { if (cerca) sonido[s.de.estilo.forma === 'punos' ? 'palmada' : 'gancho'](); }
    else if (s.tipo === 'ulti') {
      if (cerca) sonido.tropa();
      if (s.de === yo) this.decir(yo.estilo.grito, 1.4);
    } else if (s.tipo === 'zona') { if (cerca) sonido[s.r > 3 ? 'trueno' : 'estalla'](); }
    else if (s.tipo === 'caja') { if (cerca) sonido.maceta(); }
    else if (s.tipo === 'estrella') { if (cerca) sonido.canica(); }
    else if (s.tipo === 'cae') {
      sonido.ko();
      if (s.a === yo) this.decir(this.arena.jugadores.some((j) => j.vivo && j.equipo === yo.equipo) ? 'Has caído. ¡Tu compañero sigue luchando!' : s.de ? `Te ha eliminado ${s.de.ficha.nombre}` : 'Te ha pillado la nube', 4);
      else if (s.de === yo) this.decir(`¡Has eliminado a ${s.a.ficha.nombre}!`, 2.2);
      else if (s.a.equipo === yo.equipo) this.decir('Tu compañero ha caído', 2.2);
    }
  }

  // ---------- Marcador ----------

  private pintar() {
    const { arena, yo } = this;
    const quedan = arena.equiposVivos;
    const duo = arena.jugadores.length > arena.equipos;
    $('arenaQuedan').textContent = duo ? `Quedan ${quedan} ${quedan === 1 ? 'pareja' : 'parejas'}` : `Quedan ${quedan}`;
    const dentro = yo.vivo && Math.max(Math.abs(yo.x), Math.abs(yo.z)) > arena.seguro;
    $('arenaNube').textContent = dentro ? '¡Sal de la nube!' : arena.nube ? 'La nube se cierra' : `La nube llega en ${Math.ceil(arena.faltaNube)}`;
    $('arenaNube').classList.toggle('dentro', dentro);
    $('arenaAviso').textContent = this.aviso.t > 0 ? this.aviso.texto : '';
    $('arenaVida').style.transform = `scaleX(${Math.max(0, yo.vida / yo.tope)})`;
    $('arenaPuntos').textContent = `${Math.max(0, Math.ceil(yo.vida))}`;
    $('arenaCarga').style.transform = `scaleX(${yo.carga / 100})`;
    $('arenaCarga').classList.toggle('lista', yo.carga >= 100);
    $('arenaEstrellas').textContent = yo.estrellas ? `★ ${yo.estrellas}` : '';
    document.querySelectorAll<HTMLElement>('#arenaYo .balas i').forEach((b, i) => b.style.setProperty('--l', `${Math.max(0, Math.min(1, yo.municion - i)) * 100}%`));
    $('arenaDano').style.opacity = String(Math.min(0.75, this.dano));
    $('arenaPunto').hidden = this.mando.camara !== 'primera' || !yo.vivo;
    $('arenaPunto').classList.toggle('blanco', !!arena.enCono(yo, yo.estilo.ataque.alcance, 0.08));
    $('arenaAyuda').style.opacity = arena.t < 14 ? '1' : '0';
    this.pintarMapa();
  }

  private dibujarFondo() {
    const el = document.createElement('canvas');
    el.width = el.height = 160;
    const c = el.getContext('2d')!;
    const l = 160 / LADO;
    const { mapa, celdas } = this.arena;
    const color = { libre: mapa.suelo[0], muro: `#${mapa.muro.toString(16).padStart(6, '0')}`, mata: `#${mapa.mata.toString(16).padStart(6, '0')}`, agua: `#${mapa.agua.toString(16).padStart(6, '0')}` };
    celdas.forEach((s, i) => { c.fillStyle = color[s]; c.fillRect((i % LADO) * l, Math.floor(i / LADO) * l, l + 0.5, l + 0.5); });
    return el;
  }

  /** Mapa pequeño: tú, tu compañero y la nube. A los rivales hay que encontrarlos. */
  private pintarMapa() {
    const c = ($('arenaMapa') as HTMLCanvasElement).getContext('2d')!;
    const p = (v: number) => ((v + MITAD) / (MITAD * 2)) * 160;
    c.drawImage(this.fondo, 0, 0);
    if (this.arena.nube) {
      const [a, b] = [p(-this.arena.seguro), p(this.arena.seguro)];
      c.fillStyle = 'rgb(110 40 200 / .62)';
      c.beginPath();
      c.rect(0, 0, 160, 160);
      c.rect(a, a, b - a, b - a);
      c.fill('evenodd');
    }
    for (const j of this.arena.jugadores) {
      if (!j.vivo || j.equipo !== this.yo.equipo) continue;
      c.save();
      c.translate(p(j.x), p(j.z));
      c.rotate(-j.giro);
      c.fillStyle = j === this.yo ? '#7dff8a' : '#6cc8ff';
      c.strokeStyle = '#14101c';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 10); c.lineTo(6.5, -6); c.lineTo(-6.5, -6); c.closePath();
      c.stroke();
      c.fill();
      c.restore();
    }
  }

  dibujar(renderer: THREE.WebGLRenderer, sombras: boolean) {
    renderer.shadowMap.needsUpdate = sombras;
    renderer.render(this.vista.escena, this.vista.camara);
  }

  liberar() {
    this.mando.liberar();
    this.vista.liberar();
  }
}
