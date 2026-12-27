/** Reglas del combate. No sabe nada de gráficos: solo del plano X/Y y Rapier 2D. */
import type { Mascota } from './mascotas';
import RAPIER from '@dimforge/rapier2d-compat';
import { MAPAS, type Mapa, type Plataforma } from './mapas';
import type { Personaje } from './personajes';
import { TRUCOS, type Truco } from './trucos';
import { Mezcla, type Trastorno } from './mezcla';

export const PASO = 1 / 60;
/** Los del mapa del combate actual: los fija `Combate` al crearse (solo hay un combate a la vez). */
export let LIMITE = MAPAS[0].limite;
export let PLATAFORMAS: Plataforma[] = MAPAS[0].plataformas;
/** Color de las plataformas del campo de ahora. */
export let TABLERO = 0xffffff;
/** Lo que choca de cada plataforma, y las que Tajo ha partido en esta ronda. */
let choquesPlataforma = new Map<Plataforma, RAPIER.Collider>();
export const partidas = new Set<Plataforma>();
export function partirPlataforma(p: Plataforma) {
  if (partidas.has(p)) return;
  partidas.add(p);
  PLATAFORMAS = PLATAFORMAS.filter((q) => q !== p);
  choquesPlataforma.get(p)?.setEnabled(false);
}
function recomponerPlataformas() {
  if (!partidas.size) return;
  PLATAFORMAS = [...choquesPlataforma.keys()];
  for (const p of partidas) choquesPlataforma.get(p)?.setEnabled(true);
  partidas.clear();
}
const GROSOR = 0.3;
const RADIO = 0.35;
const MEDIA_ALTURA = 0.55;
const CENTRO = RADIO + MEDIA_ALTURA;
const GRAVEDAD = 30;

/** La plataforma que se está pisando en ese punto, si la hay. */
export const plataformaEn = (x: number, y: number) =>
  PLATAFORMAS.find((p) => Math.abs(x - p.x) < p.ancho / 2 + RADIO && Math.abs(p.y - y) < 0.25) ?? null;
/** Altura del primer suelo por debajo de ese punto. */
export const apoyo = (x: number, y: number) =>
  Math.max(0, ...PLATAFORMAS.filter((p) => Math.abs(x - p.x) < p.ancho / 2 && p.y <= y + 0.1).map((p) => p.y));

/** Lo que un jugador (teclado o bot) pide en un paso de simulación. */
export interface Orden {
  mover: number;
  saltar: boolean;
  bajar: boolean;
  bloquear: boolean;
  punetazo: boolean;
  patada: boolean;
  poder: boolean;
  ulti: boolean;
  /** Mantener arriba: dirige el gancho a una plataforma. */
  arriba: boolean;
}
/** Botones que Error puede cruzar. */
export type Boton = 'punetazo' | 'patada' | 'saltar' | 'bajar' | 'bloquear' | 'poder';
export const ordenVacia = (): Orden => ({
  mover: 0, saltar: false, bajar: false, bloquear: false, punetazo: false, patada: false, poder: false, ulti: false, arriba: false,
});

export type TipoAtaque = 'punetazo' | 'patada';
export type Estado = 'libre' | TipoAtaque | 'poder' | 'picado' | 'aturdido' | 'ko';

export const ATAQUES = {
  punetazo: { inicio: 0.09, activo: 0.07, fin: 0.16, dano: 6, alcance: 1.3, empuje: 3.5, aturde: 0.2 },
  patada: { inicio: 0.2, activo: 0.1, fin: 0.28, dano: 12, alcance: 1.65, empuje: 7.5, aturde: 0.32 },
} as const;

/** Cuándo empieza el segundo corte de un puñetazo doble. */
export const SEGUNDO_CORTE = 0.21;
const ENERGIA_INICIAL = 0;
export const COSTE_PODER = 50;
export const ALCANCE_GANCHO = 6.5;
const ALTURA_MANO = 1.25;

/** Punta del gancho y lo que está haciendo la cuerda. */
export interface Gancho { x: number; y: number; fase: 'ida' | 'atrae' | 'sube' | 'vuelta'; t: number; /** Al llegar al borde, sigue hasta aquí por encima. */ luego?: number }

const ATRAPADO = 1.4;
export const DURA_ESCALON = 0.9;
/** Vuela por su cuenta: sigue aunque quien la lanzó haga otra cosa. */
export interface Burbuja { x: number; y: number; vx: number; fase: 'vuela' | 'atrapa'; t: number; vuelta?: boolean }

/** Sombra que corre por el suelo y golpea por la espalda. */
export interface Espectro { x: number; y: number; dir: number; fase: 'corre' | 'golpea'; t: number }

/** Campanazo: un anillo que crece; pega más cuanto más cerca. */
export interface Onda { x: number; y: number; t: number; gastada: boolean }
export const ALCANCE_ONDA = 3.4;
const VELOCIDAD_ONDA = 13;

/** Timón arrojado: va y vuelve, y puede acertar una vez en cada viaje. */
export interface Timon { x: number; y: number; dir: number; fase: 'va' | 'vuelve'; t: number; pego: boolean }
const DURA_MAREA = 7;

/** Escondido bajo el suelo: persigue, avisa y pega. `n` son los zarpazos ya dados. */
export interface Cama { x: number; y: number; t: number; n: number; fase: 'busca' | 'avisa' | 'pega'; pego: boolean }
export const AVISO_CAMA = 0.55;
const ALCANCE_ASPIRADORA = 5.2;

/** Aro de fuego: rueda, vuelve y puede quemar una vez en cada viaje. */
export interface Aro { x: number; y: number; dir: number; fase: 'va' | 'vuelve'; t: number; pego: boolean }
/** `quieto`: segundos que lleva el rival sin moverse. */
export interface Publico { t: number; foco: number; antes: number; quieto: number; tomates: { x: number; y: number; t: number }[]; aciertos: number }
export const DURA_PUBLICO = 6;
export const CAE_TOMATE = 0.4;

/** Ganchos gratis; `espera` son los segundos hasta poder lanzar el siguiente. */
export interface Cumbre { t: number; espera: number }
/** Pompa gigante que rebota; `aguante` son los golpes que faltan para pincharla. */
export interface Pompon { t: number; aguante: number; espera: number; choques: number }
export const DURA_CUMBRE = 6;
export const DURA_POMPON = 4;

/** Pinza gigante: a quien engancha lo deja colgado. */
export interface Tendido { x: number; y: number; dir: number; fase: 'vuela' | 'cuelga'; t: number }
const COLGADO = 1.5;
export const DURA_COLADA = 6;
/** `lleva`: segundos que le quedan arrastrando al rival. */
export interface Sabana { x: number; toco: boolean; curo: boolean; lleva: number }

/** Jersey volador: a quien envuelve no puede atacar. */
export interface Jersey { x: number; y: number; dir: number; t: number }

export interface Galleta { x: number; y: number; suelo: number }
export const DURA_MERIENDA = 5;

/** Sello de tinta: si acierta, roba energía. */
export interface Sello { x: number; y: number; dir: number; t: number }
const ROBO = 35;
export const DURA_FACTURA = 6;

/** Al rival se le da la vuelta la gravedad: sube y luego cae a plomo. */
export interface Volteo { t: number; e: Luchador; cae: boolean }
const SUBE_VOLTEO = 0.5;
/** El agujero negro crece, se traga a todos, mastica y escupe. */
export interface Festin { t: number; presas: Luchador[]; mordiscos: number; fase: 'aspira' | 'mastica' }
export const ASPIRA_FESTIN = 1.2;
export const MASTICA_FESTIN = 1.5;
/** La canica rebota como quiere un rato y luego busca al rival. */
export interface Canica { x: number; y: number; vx: number; vy: number; t: number; botes: number }
const CANICA_LOCA = 0.9;
/** Cara o cruz: si sale cara, se cura; si sale cruz, piano. */
export interface Volado { t: number; cara: boolean; hecho: boolean }
export const GIRA_VOLADO = 0.7;
const CURA_CARA = 20;
/** Lo que le cae encima al rival: lo sigue mientras cae, menos el último momento. */
export type TipoTrasto = 'piano' | 'platano' | 'maceta' | 'rayo' | 'meteorito';
export interface Trasto { tipo: TipoTrasto; x: number; y: number; queda: number; dura: number }
const TRASTOS: Record<TipoTrasto, { dura: number; radio: number; dano: number }> = {
  piano: { dura: 0.9, radio: 1.25, dano: 1.4 }, platano: { dura: 0.25, radio: 0.8, dano: 0.35 }, maceta: { dura: 0.6, radio: 0.75, dano: 0.7 },
  rayo: { dura: 0.6, radio: 0.9, dano: 0.8 }, meteorito: { dura: 1.1, radio: 2, dano: 1.5 },
};
/** Martes y trece: el gato cruza y luego llega todo, cada cosa a su segundo. */
export interface Martes { t: number; n: number; x: number }
const DESGRACIAS: [number, TipoTrasto][] = [[1.1, 'platano'], [1.9, 'maceta'], [2.9, 'rayo'], [3.9, 'meteorito']];
/** Un golpe que Luego deja para después: le duele cuando vence. */
export interface Nota { t: number; quita: number }
export const VENCE_NOTA = 4;
/** Todas sus notas hechas una bola: lo que le tocaba a él se lo lleva quien la reciba. */
export interface Bolota { x: number; y: number; dir: number; t: number; dano: number }
const TOPE_BOLOTA = 22;
/** Cuánto daño pendiente borra al acertar. */
const ROMPE = { punetazo: 3, patada: 5 };
/** Suena el despertador y los rivales se quedan parados: lo que reciben se apunta y llega todo junto. */
export interface Plazo { t: number; fase: 'suena' | 'parado'; deudas: { e: Luchador; suma: number; n: number }[] }
export const SUENA_PLAZO = 0.45;
export const DURA_PLAZO = 3;
const TOPE_PLAZO = 45;
const DURA_SIESTA = 1.1;
/** Suelo de lava: quema a quien lo pise. */
export interface Lava { t: number; dura: number; quema: number }
const DURA_LAVA = 4;
const DESCANSO_LAVA = 6;
/** La zapatilla de su madre: se oyen pasos, cae y persigue. */
export interface Zapatilla { t: number; fase: 'pasos' | 'vuela'; x: number; y: number; vx: number; vy: number; golpes: number; espera: number }
export const PASOS_MAMA = 1.5;
/** Cuántos segundos atrás llega el «¡No vale!» y lo máximo que devuelve. */
const MEMORIA_NOVALE = 4;
const TOPE_NOVALE = 25;
const DEDO_LEJOS = 0.5;
/** Algo del marcador que cae: `queda` son los segundos hasta tocar suelo. */
export interface Caido { x: number; y: number; queda: number; texto: number; gordo: boolean }
export const CAIDA = 0.5;
export interface Creditos { t: number; n: number }
export const DURA_PAUSA = 2;
export const DURA_RENACE = 1.8;
/** Cuántas palabras de los créditos caen; la última es FIN. */
export const PALABRAS = 10;
const RITMO_CREDITOS = 0.42;

/** Puerta plantada: `abre` son los segundos desde que ha salido por ella; null, aún cerrada. */
export interface Puerta { x: number; y: number; t: number; abre: number | null }
export const DURA_PUERTA = 10;
/** Cinco puertas y él detrás de `suya`. En la lluvia, `golpes` son los portazos ya dados. */
export interface Habitacion { t: number; puertas: { x: number; y: number }[]; suya: number; fase: 'busca' | 'lluvia'; golpes: number; victima: Luchador; lado: number }
export const BUSCA_HABITACION = 3;
export const RITMO_PORTAZOS = 0.26;
const PORTAZOS = 4;

/** Un instante de un luchador, para repetirlo o rebobinarlo. */
export interface Marco { x: number; y: number; vx: number; vy: number; mira: number; estado: Estado; t: number; enSuelo: boolean; bloqueando: boolean; vida: number }
/** `dist`: a qué distancia estaba el rival al empezar a grabar. */
export interface Cinta { marcos: Marco[]; lista: boolean; dist: number }
export interface Eco { marcos: Marco[]; i: number; x: number; y: number; x0: number; y0: number; lado: number; pego: boolean }
/** Eco suelto que sale junto al rival y le da una patada; `t` negativo es que aún no ha salido. */
export interface EcoPatada { a: Luchador; lado: number; x: number; y: number; t: number; pego: boolean }
export const DURA_CINTA = 2;
const MEMORIA = 5;
export const DURA_REBOBINAR = 1.3;
const FUERZA_ECO = 0.45;

/** Productos de la máquina, en el orden en que salen. */
export const PRODUCTOS = ['refresco', 'chocolatina', 'granizado'] as const;
/** Lata agitada: rueda y al tocar a alguien revienta en espuma. */
export interface Lata { x: number; y: number; dir: number; t: number; fase: 'rueda' | 'espuma'; vuelta?: Luchador }
/** Charco helado: quien lo pisa pierde agarre, y si va con prisa se cae una vez. */
export interface Charco { x: number; y: number; t: number; caidos: Luchador[] }
export const DURA_CHARCO = 5;
export const RADIO_CHARCO = 1.25;
export interface Suelto { x: number; y: number; vx: number; vy: number; t: number; tipo: 0 | 1 | 2 }
export interface Averia { t: number; lanzados: number; espera: number; sueltos: Suelto[] }
export const DURA_AVERIA = 5;
const CURA_CHOCOLATINA = 5;

/** Piedra gana a tijera, tijera a papel y papel a piedra: cada una gana a la siguiente. */
export type Mano = 0 | 1 | 2;
/** Mientras dura, el resto del combate está parado. `manos`: la de quien lo lanza y la del rival. */
export interface Duelo {
  t: number; de: Luchador; contra: Luchador; manos: [Mano | null, Mano | null]; bloqueaba: [boolean, boolean]; resultado: 'gana' | 'pierde' | 'empate' | null;
}
export const ELIGE_DUELO = 3;
const FIN_DUELO = 4.2;
export const ESPERA_CAMBIO = 1;

/** Abejas que persiguen al rival; `espera` son los segundos hasta el próximo picotazo. */
export interface Enjambre { x: number; y: number; t: number; espera: number }
const DURA_ENJAMBRE = 3;
export const DURA_GIGANTE = 6;

/** Caja en el suelo: a los dos segundos se abre y pega. De un golpe sale disparada y cambia de dueño (`de`). */
export interface Paquete { x: number; y: number; vx: number; t: number; fase: 'espera' | 'corre' | 'abre'; de: Luchador; lado: number }
export const ESPERA_PAQUETE = 2;
/** Rodando dentro del caparazón; `pasada` son los cruces ya hechos. */
export interface Entrega { t: number; pasada: number; dir: number; pegados: Luchador[] }
export const PREPARA_ENTREGA = 0.6;
export const VELOCIDAD_ENTREGA = 14;

/** Fideo lanzado a ras de suelo; se esquiva saltando. */
export interface Fideo { x: number; y: number; dir: number; t: number }

/** Un rayo avisa con un círculo durante AVISO_RAYO y luego cae. */
export interface Rayo { x: number; y: number; t: number }
export const AVISO_RAYO = 0.8;
export interface Sopa {
  x: number; y: number; t: number; aguante: number; rayos: Rayo[]; caidos: number; ultimoGolpe: number;
}
export const DURA_SOPA = 6;

/** Segundos, desde que se lanza la ulti, en que suena cada campanada. */
export const TOQUES = [1, 2.2, 3.4];

export const VIDA_ULTI = 30;
const DURA_RELEVO = 6;
const AGUANTE_SOMBRA = 22;

export interface Golpe {
  victima?: Luchador; autor?: Luchador; x: number; y: number; direccion: number; bloqueado: boolean; tipo: TipoAtaque; ko: boolean }

export class Luchador {
  vida = 100;
  guardia = 100;
  energia = ENERGIA_INICIAL;
  gancho: Gancho | null = null;
  burbuja: Burbuja | null = null;
  /** Pompas pisadas hace poco; `t` va de 0 a DURA_ESCALON. */
  escalones: { x: number; y: number; t: number }[] = [];
  espectro: Espectro | null = null;
  /** Mientras existe, quien pelea es la sombra y la vida del luchador no baja. */
  relevo: { queda: number; aguante: number } | null = null;
  onda: Onda | null = null;
  timon: Timon | null = null;
  /** Escenario inundado: quien la lanza nada y el rival va lento. */
  marea: { queda: number } | null = null;
  flotando = false;
  /** Segundos que le quedan de fantasma transparente. */
  transparente = 0;
  apagon: { t: number; gritado: boolean } | null = null;
  /** La Bestia le ha rugido: tiembla y no puede atacar. */
  asustado = 0;
  /** Botones estropeados por Error: pulsas `de` y sale `a`. */
  botones: { de: Boton; a: Boton; queda: number }[] = [];
  /** Segundos que le quedan de ir con retraso, y lo pulsado que aún no ha salido. */
  lag = 0;
  private cola: Orden[] = [];
  /** En el pasillo de Pesadilla: corre hacia ese lado, quiera o no. */
  perdido = 0;
  /** Segundos a cámara lenta: solo se mueve un paso de cada dos. */
  despacio = 0;
  /** Lo que le ha robado el Rey Cuervo: esos botones no hacen nada. */
  robado: Boton[] = [];
  /** Puede darle la espalda al rival: mira hacia donde anda, y solo se vuelve para pegar. */
  deEspaldas = 0;
  /** Lo más que puede tener de vida: Tajo le corta un trozo de barra. */
  tope = 100;
  /** Por cuánto se multiplica lo que corre, con el agua de Kraken. */
  frena = 1;
  private giro = 0;
  /** Segundos sin peso: flota y apenas se dirige. */
  ingravido = 0;
  private leToca = false;
  private guardada: Orden | null = null;
  /** Antifaz le ha robado la cara: ni poder ni ulti hasta que acabe la ronda. */
  sinCara = false;
  /** Dobleces que le ha hecho Pliegue: más pequeño y más flojo hasta que acabe la ronda. */
  dobleces = 0;
  /** Segundos hecho una bola de papel: no se le ve. */
  arrugado = 0;
  /** Segundos deslumbrado: no ve por dónde le vienen. */
  ciego = 0;
  /** Segundos con los controles al revés. */
  alReves = 0;
  private brinco = 0;
  fideo: Fideo | null = null;
  sopa: Sopa | null = null;
  sello: Sello | null = null;
  tendido: Tendido | null = null;
  cumbre: Cumbre | null = null;
  aro: Aro | null = null;
  publico: Publico | null = null;
  duelo: Duelo | null = null;
  volteo: Volteo | null = null;
  festin: Festin | null = null;
  creditos: Creditos | null = null;
  /** Números del reloj y palabras de los créditos que están cayendo. */
  caidos: Caido[] = [];
  volando = false;
  /** La lleva solo quien la ha comprado. */
  mascota: Mascota | null = null;
  /** Mientras pega ella, el golpe no lleva los efectos de los puños del dueño. */
  deMascota = false;
  /** Chiripa: lo que le va saliendo bien. */
  canicas: Canica[] = [];
  volado: Volado | null = null;
  trastos: Trasto[] = [];
  martes: Martes | null = null;
  bandada = 0;
  agachado = 0;
  esquivas = 0;
  botes = 0;
  /** Los del 24 al 30 llevan aquí todo lo suyo. */
  truco: Truco | null = null;
  /** Segundos que le quedan hecho un títere pequeño: pega la mitad y le duele más. */
  encogido = 0;
  /** Se le han estropeado los mandos: va lento, no puede usar poderes o no puede saltar. */
  trastorno: { tipo: Trastorno; queda: number } | null = null;
  /** Luego: lo que tiene pendiente. */
  notas: Nota[] = [];
  bolota: Bolota | null = null;
  plazo: Plazo | null = null;
  /** Segundos que le quedan de siesta en el aire. */
  tumbado = 0;
  /** Mientras llega la cuenta de la ulti no valen ni la suerte ni el escudo. */
  private cobrando = false;
  rotas = 0;
  cobradas = 0;
  /** Novale: lo que se va inventando. */
  lava: Lava | null = null;
  enfriaLava = 0;
  zapatilla: Zapatilla | null = null;
  tiro: { x: number; y: number; t: number } | null = null;
  grito: { texto: string; t: number } | null = null;
  heridas: { t: number; quita: number }[] = [];
  sinEscudo = 0;
  quemados = 0;
  tiros = 0;
  /** Lo que le hacen: gravedad al revés, tragado y segundos en pausa. */
  volteado = false;
  tragado = false;
  pausado = 0;
  /** Segundos que faltan para levantarse tras el «¿Continuar?», y si ya lo ha gastado. */
  renace = 0;
  continuado = false;
  /** Contadores para sonidos y efectos. */
  comidas = 0;
  borrados = 0;
  pausas = 0;
  impactos = 0;
  puerta: Puerta | null = null;
  umbral: { x: number; y: number; t: number } | null = null;
  hab: Habitacion | null = null;
  /** Cosas devueltas por la puerta y portazos dados; para sonidos y efectos. */
  devueltos = 0;
  portazos = 0;
  cinta: Cinta | null = null;
  eco: Eco | null = null;
  /** Eco que lo aúpa en el segundo salto. */
  aupado: { x: number; y: number; t: number } | null = null;
  historia: Marco[] = [];
  rebobina: { t: number } | null = null;
  patadas: EcoPatada[] = [];
  /** Postura que solo usan los ecos al dibujarse. */
  gesto: 'aupa' | 'choca' | null = null;
  /** Qué producto toca ahora. */
  producto = 0;
  lata: Lata | null = null;
  charco: Charco | null = null;
  averia: Averia | null = null;
  /** Chocolatinas comidas y resbalones provocados; sirven para disparar efectos. */
  golosinas = 0;
  resbalones = 0;
  /** Segundos que le quedan de chorro bajo los pies. */
  chorro = 0;
  /** Cuál de sus formas está peleando, y segundos hasta poder cambiar. */
  forma = 0;
  enfria = 0;
  cambios = 0;
  /** Segundos que le quedan de voltereta, y si ya ha cortado. */
  voltereta = 0;
  private volteretaPego = false;
  private ladoVoltereta = 1;
  /** Cortes que ya han acertado en este puñetazo. */
  cortes = 0;
  paquete: Paquete | null = null;
  enjambre: Enjambre | null = null;
  /** Picotazos dados y enjambres espantados; sirven para disparar efectos. */
  picotazos = 0;
  espantados = 0;
  gigante: { t: number } | null = null;
  /** Segundos que lo llevan en volandas las abejas. */
  alzado = 0;
  entrega: Entrega | null = null;
  /** Segundos que le quedan girando en el segundo salto. */
  girando = 0;
  /** Segundos que se le ve la marca del sello; no cambia nada más. */
  sellado = 0;
  /** Segundos que le quedan colgada del trapecio. */
  trapecio = 0;
  private ladoTrapecio = 1;
  pompon: Pompon | null = null;
  /** Segundos que le quedan colgado de la cuerda de otro. */
  colgado = 0;
  colada: { t: number; dir: number; tendidas: number; sabanas: Sabana[] } | null = null;
  curas = 0;
  /** Segundos tapada por una sábana: no se le puede dar. */
  tapada = 0;
  /** Segundos que lleva tragando aire. */
  aspira: { t: number } | null = null;
  cama: Cama | null = null;
  /** Hinchado de aire: al tocar suelo, culetazo. */
  inflado = false;
  culetazos = 0;
  jersey: Jersey | null = null;
  /** Segundos envuelto: solo puede moverse, saltar y bloquear. */
  abrigado = 0;
  /** Segundos suspendida por los ventiladores. */
  suspendida = 0;
  merienda: { t: number; servidas: number; galletas: Galleta[] } | null = null;
  mordiscos = 0;
  private retenida: Orden | null = null;
  /** Cuántas veces ha robado energía; sirve para disparar el efecto. */
  robos = 0;
  factura: { t: number; deuda: number } | null = null;
  /** Segundos con los pies enredados: ni salta ni corre. */
  enredado = 0;
  campanadas: { t: number; toque: number } | null = null;
  ultiGastada = false;
  /** Entrenamiento: el alumno tiene poder y ulti sin límite; el muñeco no cae y se cura solo. */
  entrena: 'alumno' | 'muneco' | null = null;
  private descanso = 0;
  /** Segundos que le quedan hecho humo. */
  humo = 0;
  golpesPropios: Golpe[] = [];
  /** Los del otro equipo, y a cuál de ellos se enfrenta ahora. */
  enemigos: Luchador[] = [];
  objetivo!: Luchador;
  saltosExtra = 0;
  private formas?: Personaje[];
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  mira = 1;
  estado: Estado = 'libre';
  /** Segundos dentro del estado actual. */
  t = 0;
  bloqueando = false;
  enSuelo = true;
  aturdimiento = 0;
  haGolpeado = false;
  separacion = 0;
  private salto = 0;
  private pendiente: TipoAtaque | null = null;
  private caducaPendiente = 0;
  private cuerpo: RAPIER.RigidBody;
  private colision: RAPIER.Collider;

  constructor(
    public ficha: Personaje,
    mundo: RAPIER.World,
    private control: RAPIER.KinematicCharacterController,
    private inicioX: number,
    /** Colisiones de todos los luchadores: entre ellos no chocan. */
    private luchadores: Set<number>,
  ) {
    this.cuerpo = mundo.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.colision = mundo.createCollider(RAPIER.ColliderDesc.capsule(MEDIA_ALTURA, RADIO), this.cuerpo);
    luchadores.add(this.colision.handle);
    this.formas = ficha.formas;
    if (ficha.truco) this.truco = new TRUCOS[ficha.truco](this);
    if (ficha.receta) this.truco = new Mezcla(this, ficha.receta);
    this.reiniciar();
  }

  reiniciar() {
    this.x = this.inicioX;
    this.y = 0.02;
    this.vx = this.vy = 0;
    this.vida = this.guardia = 100;
    this.energia = ENERGIA_INICIAL;
    this.burbuja = null;
    this.escalones = [];
    this.espectro = null;
    this.relevo = null;
    this.onda = null;
    this.timon = null;
    this.marea = null;
    this.flotando = false;
    this.ciego = this.dobleces = this.arrugado = 0;
    this.sinCara = false;
    this.perdido = this.lag = this.asustado = this.despacio = this.ingravido = this.deEspaldas = 0;
    this.frena = 1;
    this.tope = 100;
    this.robado = [];
    this.botones = [];
    this.cola = [];
    this.transparente = this.alReves = this.brinco = 0;
    this.apagon = null;
    this.fideo = null;
    this.sopa = null;
    this.sello = null;
    this.tendido = null;
    this.cumbre = null;
    this.aro = null;
    this.publico = null;
    this.duelo = null;
    this.lata = this.charco = this.averia = null;
    this.olvidarCintas();
    this.puerta = this.umbral = this.hab = null;
    this.soltarTodo();
    this.truco?.empieza();
    this.continuado = false;
    this.enfriaLava = this.sinEscudo = 0;
    this.producto = this.chorro = 0;
    if (this.formas) this.ficha = this.formas[0];
    this.forma = this.enfria = this.voltereta = 0;
    this.paquete = null;
    this.enjambre = this.gigante = null;
    this.alzado = 0;
    this.entrega = null;
    this.girando = this.sellado = 0;
    this.trapecio = 0;
    this.pompon = null;
    this.colada = null;
    this.colgado = this.tapada = 0;
    this.aspira = null;
    this.cama = null;
    this.inflado = false;
    this.jersey = null;
    this.merienda = null;
    this.abrigado = this.suspendida = 0;
    this.retenida = null;
    this.factura = null;
    this.enredado = 0;
    this.campanadas = null;
    this.ultiGastada = false;
    this.humo = 0;
    this.golpesPropios = [];
    this.mira = this.inicioX < 0 ? 1 : -1;
    this.cambiar('libre');
    this.bloqueando = false;
    this.enSuelo = true;
    this.pendiente = null;
    this.salto = this.separacion = 0;
    this.cuerpo.setTranslation({ x: this.x, y: this.y + CENTRO }, true);
  }

  cambiar(estado: Estado) {
    this.estado = estado;
    this.t = 0;
    this.haGolpeado = false;
    this.cortes = 0;
    this.gancho = null; // cualquier cambio de estado suelta la cuerda
  }

  paso(orden: Orden, rival: Luchador) {
    this.deEspaldas = Math.max(0, this.deEspaldas - PASO);
    if (this.robado.length) {
      orden = { ...orden };
      for (const b of this.robado) orden[b] = false;
    }
    this.ingravido = Math.max(0, this.ingravido - PASO);
    if (this.despacio > 0) {
      this.despacio -= PASO;
      if (!this.intocable && this.estado !== 'aturdido') {
        // Lo que pulse en el paso que se salta cuenta para el siguiente
        const g = this.guardada;
        const junta = g ? { ...orden, saltar: orden.saltar || g.saltar, punetazo: orden.punetazo || g.punetazo, patada: orden.patada || g.patada, poder: orden.poder || g.poder, ulti: orden.ulti || g.ulti } : orden;
        this.leToca = !this.leToca;
        this.guardada = this.leToca ? null : junta;
        if (!this.leToca) { this.separacion = 0; return; }
        orden = junta;
      }
    } else this.guardada = null;
    const mal = this.trastorno?.tipo;
    if (mal === 'lento') orden = { ...orden, mover: orden.mover * 0.4 };
    else if (mal === 'mudo') orden = { ...orden, poder: false, ulti: false };
    if (this.asustado > 0) {
      this.asustado -= PASO;
      orden = { ...orden, punetazo: false, patada: false, poder: false, ulti: false };
    }
    if (this.lag > 0) {
      this.lag -= PASO;
      this.cola.push(orden);
      orden = this.cola.length > 27 ? this.cola.shift()! : ordenVacia();
    } else if (this.cola.length) this.cola = [];
    if (this.botones.length) {
      const nueva = { ...orden };
      for (const b of this.botones) if (orden[b.de]) nueva[b.de] = false;
      for (const b of this.botones) {
        if (orden[b.de]) nueva[b.a] = true;
        b.queda -= PASO;
      }
      orden = nueva;
      this.botones = this.botones.filter((b) => b.queda > 0);
    }
    if (this.perdido) orden = { ...ordenVacia(), mover: this.perdido };
    if (this.sinCara) orden = { ...orden, poder: false, ulti: false };
    else if (mal === 'plomo') orden = { ...orden, saltar: false };
    if (this.tragado) return;
    if (this.pausado > 0) {
      this.pausado = Math.max(0, this.pausado - PASO);
      this.separacion = 0;
      return;
    }
    if (this.renace > 0) {
      this.renace = Math.max(0, this.renace - PASO);
      if (this.renace === 0) {
        this.vida = 34;
        this.cambiar('libre');
      }
      return;
    }
    this.t += PASO;
    this.salto -= PASO;
    for (const e of this.escalones) e.t += PASO;
    this.escalones = this.escalones.filter((e) => e.t < DURA_ESCALON);
    this.caducaPendiente -= PASO;

    // Las pulsaciones se recuerdan un instante para que el control no se coma ninguna.
    if (this.abrigado > 0) {
      this.pendiente = null;
      orden = { ...orden, punetazo: false, patada: false, poder: false };
    }
    if (this.pompon) {
      // Dentro de la pompa solo se dirige: rebota sola y no puede atacar.
      this.pendiente = null;
      orden = { ...orden, punetazo: false, patada: false, poder: false, bloquear: false, saltar: orden.saltar || this.enSuelo };
    }
    if (this.tumbado > 0) {
      this.pendiente = null;
      if (orden.bajar) this.tumbado = Math.min(this.tumbado, PASO);
      orden = { ...orden, punetazo: false, patada: false, poder: false, ulti: false, saltar: false };
    }
    if (orden.saltar) this.salto = 0.12;
    if (orden.punetazo || orden.patada) {
      this.pendiente = orden.patada ? 'patada' : 'punetazo';
      this.caducaPendiente = 0.15;
    }

    if (this.estado === 'aturdido' && this.t >= this.aturdimiento) this.cambiar('libre');
    if (this.estado === 'punetazo' || this.estado === 'patada') {
      const a = ATAQUES[this.estado];
      if (this.t >= a.inicio + a.activo + a.fin) this.cambiar('libre');
    }

    if (this.ficha.poder && this.estado !== 'ko') this.energia = Math.min(100, this.energia + 5 * PASO);
    if (this.entrena) this.pasoEntrena();
    if (this.formas) {
      // Cambiar no cuesta energía: la barra enseña lo que falta para poder hacerlo.
      this.enfria = Math.max(0, this.enfria - PASO);
      this.energia = this.enfria > 0 ? (COSTE_PODER - 1) * (1 - this.enfria / ESPERA_CAMBIO) : 100;
    }
    if (this.voltereta > 0) this.pasoVoltereta();
    this.chorro = Math.max(0, this.chorro - PASO);
    if (this.aupado && (this.aupado.t += PASO) > 0.4) this.aupado = null;
    if (this.eco) this.pasoEco(this.eco);
    if (this.puerta) this.pasoPuerta(this.puerta);
    if (this.volteo) this.pasoVolteo(this.volteo);
    if (this.caidos.length) this.pasoCaidos();
    if (this.creditos) this.pasoCreditos(this.creditos, rival);
    if (this.grito && (this.grito.t += PASO) > 1.1) this.grito = null;
    if (this.ficha.dedo) this.pasoNovale(rival);
    if (this.ficha.suerte) this.pasoSuerte(rival);
    if (this.ficha.aplaza) this.pasoLuego(rival);
    this.encogido = Math.max(0, this.encogido - PASO);
    if (this.trastorno && (this.trastorno.queda -= PASO) <= 0) this.trastorno = null;
    this.truco?.paso(rival);
    if (this.festin) {
      this.pasoFestin(this.festin);
      return;
    }
    if (this.umbral && (this.umbral.t += PASO) > 0.5) this.umbral = null;
    if (this.patadas.length) this.pasoPatadas();
    if (this.lata) this.pasoLata(this.lata);
    if (this.charco) this.pasoCharco(this.charco);
    if (this.averia) this.pasoAveria(this.averia);
    this.transparente = this.estado === 'punetazo' || this.estado === 'patada' ? 0 : Math.max(0, this.transparente - PASO);
    this.ciego = Math.max(0, this.ciego - PASO);
    this.arrugado = Math.max(0, this.arrugado - PASO);
    this.alReves = Math.max(0, this.alReves - PASO);
    this.brinco -= PASO;
    this.enredado = Math.max(0, this.enredado - PASO);
    this.abrigado = Math.max(0, this.abrigado - PASO);
    if (this.jersey) this.pasoJersey(this.jersey, rival);
    if (this.merienda) this.pasoMerienda(this.merienda, rival);
    if (this.sello) this.pasoSello(this.sello, rival);
    if (this.factura) this.pasoFactura(this.factura, rival);
    if (this.fideo) this.pasoFideo(this.fideo, rival);
    if (this.sopa) this.pasoSopa(this.sopa, rival);
    if (this.apagon) this.pasoApagon(this.apagon, rival);
    if (this.timon) this.pasoTimon(this.timon, rival);
    if (this.marea && ((this.marea.queda -= PASO) <= 0 || this.estado === 'ko')) this.marea = null;
    if (this.onda) this.pasoOnda(this.onda, rival);
    if (this.campanadas) this.pasoCampanadas(this.campanadas, rival);
    if (this.espectro) this.pasoEspectro(this.espectro, rival);
    if (this.relevo && (this.relevo.queda -= PASO) <= 0) this.relevo = null;
    if (this.burbuja) this.pasoBurbuja(this.burbuja, this.burbuja.vuelta ? this : rival);
    this.tapada = Math.max(0, this.tapada - PASO);
    this.colgado = this.estado === 'aturdido' ? Math.max(0, this.colgado - PASO) : 0;
    this.trapecio = this.estado === 'libre' ? Math.max(0, this.trapecio - PASO) : 0;
    this.girando = this.estado === 'libre' ? Math.max(0, this.girando - PASO) : 0;
    this.sellado = Math.max(0, this.sellado - PASO);
    if (this.paquete) this.pasoPaquete(this.paquete);
    if (this.enjambre) this.pasoEnjambre(this.enjambre, rival);
    if (this.gigante && ((this.gigante.t += PASO) > DURA_GIGANTE || this.estado === 'ko')) this.gigante = null;
    if (this.entrega) this.pasoEntrega(this.entrega);
    if (this.aro) this.pasoAro(this.aro, rival);
    if (this.publico) this.pasoPublico(this.publico, rival);
    if (this.cumbre) this.pasoCumbre(this.cumbre);
    if (this.pompon) this.pasoPompon(this.pompon, rival);
    if (this.tendido) this.pasoTendido(this.tendido, rival);
    if (this.colada) this.pasoColada(this.colada, rival);
    if (this.aspira) this.pasoAspira(this.aspira, rival);
    if (this.estado === 'aturdido' || this.estado === 'ko') this.inflado = false;
    if (this.hab) {
      this.pasoHabitacion(this.hab);
      if (this.hab) return;
    }
    if (this.cama) {
      this.pasoCama(this.cama, rival);
      if (this.cama) return;
    }
    if (this.estado === 'poder' && !this.aspira && !this.entrega) {
      if (this.ficha.poder === 'gancho') this.pasoGancho(rival);
      else if (this.t > 0.35) this.cambiar('libre');
    }

    this.bloqueando = false;
    let objetivo = 0;
    if (this.estado === 'libre') {
      // Buscando entre puertas mira hacia donde anda, no hacia donde está escondido.
      if (rival.hab) this.mira = Math.sign(orden.mover) || this.mira;
      else if (this.deEspaldas > 0 && !this.pendiente && !orden.poder && !orden.ulti && !orden.bloquear) this.mira = Math.sign(orden.mover) || this.mira;
      else if (Math.abs(rival.x - this.x) > 0.15) {
        const lado = Math.sign(rival.x - this.x);
        // El que lleva traje de plomo tarda en darse la vuelta
        if (lado === this.mira || !this.truco?.pesado) { this.mira = lado; this.giro = 0; }
        else if ((this.giro += PASO) > 0.4) this.mira = lado;
      }
      this.bloqueando = orden.bloquear && this.enSuelo;
      // Hecha un charco, bloquear no la deja clavada en el sitio
      if (this.bloqueando && this.truco?.seDesliza) objetivo = orden.mover * 7.5 * (this.alReves > 0 ? -1 : 1);
      if (!this.bloqueando) {
        // Retroceder es algo más lento que avanzar.
        const atras = orden.mover * this.mira < 0 ? 0.85 : 1;
        const agua = (this.enemigos.some((e) => e.marea) ? 0.6 : 1) * (this.enredado > 0 ? 0.6 : 1) * this.frena;
        const planea = this.flotando && this.ficha.planea ? 1.3 : this.cumbre || this.pompon ? 1.2 : this.gigante ? 0.72 : 1;
        objetivo = planea * orden.mover * 5.8 * this.ficha.velocidad * (this.truco?.rapidez ?? 1) * atras * agua * (this.alReves > 0 ? -1 : 1);
        if (this.brinco > 0) objetivo = -this.mira * 10;
        if (this.voltereta > 0) objetivo = this.ladoVoltereta * 9.5;
        if (this.trapecio > 0) objetivo = this.ladoTrapecio * 10.5;
        if (this.salto > 0 && this.enSuelo && this.enredado <= 0) {
          this.vy = 12.5 * this.ficha.salto * (this.enemigos.some((e) => e.marea) ? 0.84 : 1);
          this.salto = 0;
        } else if (this.salto > 0 && this.saltosExtra > 0) {
          if (this.ficha.humo) this.humo = 0.1;
          if (this.ficha.flota) this.flotando = true;
          if (this.ficha.culetazo) this.inflado = true;
          if (this.ficha.voltereta) {
            this.voltereta = 0.42;
            this.volteretaPego = false;
            this.ladoVoltereta = Math.sign(orden.mover) || this.mira;
          }
          if (this.ficha.abejas) this.alzado = 0.24;
          if (this.ficha.peonza) this.girando = 0.55;
          if (this.ficha.trapecio) {
            this.trapecio = 0.4;
            this.ladoTrapecio = Math.sign(orden.mover) || this.mira;
          }
          if (this.ficha.ventiladores) this.suspendida = 0.9;
          if (this.ficha.brinco) this.brinco = 0.35;
          const debajo = this.y - rival.y;
          if (this.ficha.vapor && this.entrena !== 'muneco' && !rival.intocable && !rival.relevo && debajo > 0.3 && debajo < 3.5 && Math.abs(rival.x - this.x) < 1) {
            rival.vida = Math.max(1, rival.vida - 3);
          }
          if (this.ficha.lava && !this.lava && this.enfriaLava <= 0 && this.entrena !== 'muneco') {
            this.lava = { t: 0, dura: DURA_LAVA, quema: 0 };
            this.gritar('¡El suelo es lava!');
          }
          if (this.ficha.palomas) this.bandada = 0.75;
          if (this.ficha.aplaza) this.tumbado = DURA_SIESTA;
          if (this.ficha.vuela) this.volando = true;
          if (this.ficha.umbral) this.umbral = { x: this.x, y: this.y, t: 0 };
          if (this.ficha.aupa) this.aupado = { x: this.x, y: Math.max(apoyo(this.x, this.y), this.y - 1.6), t: 0 };
          if (this.ficha.chorro) this.chorro = 0.4;
          this.vy = (this.ficha.escalera ? 9.5 : this.ficha.chorro ? 13 : this.ficha.aupa ? 11.2 : 11) * this.ficha.salto;
          if (this.ficha.escalera) this.escalones.push({ x: this.x, y: this.y - 0.2, t: 0 });
          this.salto = 0;
          this.saltosExtra--;
          if (this.entrena !== 'muneco') this.truco?.salto(rival, Math.sign(orden.mover) || this.mira);
          if (this.ficha.borrado && !rival.intocable) {
            const x = Math.max(0.5 - LIMITE, Math.min(LIMITE - 0.5, rival.x - rival.mira * 0.95));
            this.borrados++;
            this.aparecer(x, rival.y);
            this.mira = Math.sign(rival.x - x) || this.mira;
          }
        }
        if (this.pendiente && this.caducaPendiente > 0) {
          if (this.ficha.resbala && this.pendiente === 'patada' && this.enSuelo) this.vx = this.mira * 6.5;
          this.cambiar(this.pendiente);
          this.pendiente = null;
        } else if (orden.poder && this.truco?.gratis) {
          if (this.truco.poder(rival)) this.cambiar('poder');
        } else if (orden.poder && this.cinta) this.repetir();
        else if (orden.poder && this.puerta) this.salirPorPuerta(this.puerta);
        else if (orden.poder && this.ficha.poder && this.energia >= COSTE_PODER && !(this.cumbre && this.cumbre.espera > 0) && !this.burbuja && !this.espectro && !this.onda && !this.timon && this.transparente <= 0 && !this.fideo && !this.sello && !this.jersey && !this.tendido && !this.aro && !this.paquete && !this.enjambre && !this.lata && !this.relevo) {
          if (this.ficha.poder === 'gancho') this.lanzarGancho(orden.arriba);
          else if (this.ficha.poder === 'burbuja') this.lanzarBurbuja();
          else if (this.truco) {
            if (this.truco.poder(rival)) {
              this.energia -= COSTE_PODER;
              this.cambiar('poder');
            }
          } else if (this.ficha.poder === 'endosar') {
            if (!this.bolota) {
              this.energia -= COSTE_PODER;
              this.cambiar('poder');
              this.bolota = { x: this.x + this.mira * 0.6, y: this.y + 1.2, dir: this.mira, t: 0, dano: Math.min(TOPE_BOLOTA, 4 + this.debe) };
              this.notas = [];
              this.gritar('¡Toma, hazlo tú!');
            }
          } else if (this.ficha.poder === 'volado') {
            if (!this.volado && !this.trastos.length) {
              this.energia -= COSTE_PODER;
              this.cambiar('poder');
              this.volado = { t: 0, cara: Math.random() < 0.5, hecho: false };
              this.gritar('¿Cara o cruz?');
            }
          } else if (this.ficha.poder === 'novale') {
            const suma = Math.min(TOPE_NOVALE, this.danoReciente);
            if (suma > 1 && !rival.intocable) {
              this.cambiar('poder');
              this.t = 0.15;
              this.vida = Math.min(100, this.vida + suma);
              this.heridas = [];
              this.gritar('¡No vale!');
              rival.bloqueando = false;
              const queda = this.energia - COSTE_PODER;
              this.golpesPropios.push(rival.recibir('patada', this, this.x, suma / (ATAQUES.patada.dano * this.ficha.fuerza)));
              this.energia = queda; // pegar así no recarga
            }
          } else if (this.ficha.poder === 'voltear') {
            if (!rival.intocable && !rival.volteado) {
              this.energia -= COSTE_PODER;
              this.cambiar('poder');
              rival.cambiar('aturdido');
              rival.aturdimiento = 3;
              rival.volteado = true;
              this.volteo = { t: 0, e: rival, cae: false };
            }
          } else if (this.ficha.poder === 'pausa') {
            if (!rival.intocable && rival.pausado <= 0) {
              this.energia -= COSTE_PODER;
              this.cambiar('poder');
              this.t = 0.15;
              rival.pausado = DURA_PAUSA;
              rival.bloqueando = false;
              this.pausas++;
            }
          } else if (this.ficha.poder === 'puerta') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.t = 0.15;
            this.puerta = { x: this.x, y: apoyo(this.x, this.y), t: 0, abre: null };
          } else if (this.ficha.poder === 'eco') {
            // Grabar no lo para: lo que haga desde ya queda en la cinta.
            this.energia -= COSTE_PODER;
            this.cinta = { marcos: [], lista: false, dist: Math.abs(rival.x - this.x) };
          } else if (this.ficha.poder === 'producto') this.sacarProducto();
          else if (this.ficha.poder === 'cambio') this.cambiarForma();
          else if (this.ficha.poder === 'enjambre') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.enjambre = { x: this.x, y: this.y + 2.2, t: 0, espera: 0 };
          } else if (this.ficha.poder === 'paquete') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.paquete = { x: this.x + this.mira * 0.9, y: this.y + 0.5, vx: 0, t: 0, fase: 'espera', de: this, lado: this.mira };
          } else if (this.ficha.poder === 'aro') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.aro = { x: this.x + this.mira * 0.6, y: this.y, dir: this.mira, fase: 'va', t: 0, pego: false };
          } else if (this.ficha.poder === 'tendido') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.tendido = { x: this.x + this.mira * 0.6, y: this.y + 1.15, dir: this.mira, fase: 'vuela', t: 0 };
          } else if (this.ficha.poder === 'aspiradora') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.aspira = { t: 0 };
          } else if (this.ficha.poder === 'jersey') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.jersey = { x: this.x + this.mira * 0.6, y: this.y + 1.1, dir: this.mira, t: 0 };
          } else if (this.ficha.poder === 'sello') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.sello = { x: this.x + this.mira * 0.6, y: this.y + 1.2, dir: this.mira, t: 0 };
          } else if (this.ficha.poder === 'fideo') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.fideo = { x: this.x + this.mira * 0.6, y: this.y + 0.35, dir: this.mira, t: 0 };
          } else if (this.ficha.poder === 'susto') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.transparente = 1;
          } else if (this.ficha.poder === 'timon') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.timon = { x: this.x + this.mira * 0.6, y: this.y + 1.05, dir: this.mira, fase: 'va', t: 0, pego: false };
          } else if (this.ficha.poder === 'onda') {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.onda = { x: this.x, y: this.y, t: -0.15, gastada: false };
          } else {
            this.energia -= COSTE_PODER;
            this.cambiar('poder');
            this.espectro = { x: this.x, y: this.y, dir: this.mira, fase: 'corre', t: 0 };
          }
        } else if (orden.ulti && this.ultiLista && !((this.ficha.ulti === 'duelo' || this.ficha.ulti === 'plazo' || this.truco) && rival.intocable)) {
          this.ultiGastada = true;
          if (this.ficha.ulti === 'relevo') this.relevo = { queda: DURA_RELEVO, aguante: AGUANTE_SOMBRA };
          else if (this.truco) {
            this.cambiar('poder');
            this.truco.ulti(rival);
          } else if (this.ficha.ulti === 'plazo') {
            this.cambiar('poder');
            this.plazo = { t: 0, fase: 'suena', deudas: [] };
            this.gritar('¡Se acabó el plazo!');
          } else if (this.ficha.ulti === 'martes') this.martes = { t: 0, n: 0, x: rival.x };
          else if (this.ficha.ulti === 'mama') {
            this.zapatilla = { t: 0, fase: 'pasos', x: rival.x, y: 13, vx: 0, vy: 0, golpes: 0, espera: 0 };
            this.gritar('¡MAMÁÁÁ!');
          } else if (this.ficha.ulti === 'festin') {
            this.cambiar('poder');
            this.festin = { t: 0, presas: [], mordiscos: 0, fase: 'aspira' };
          } else if (this.ficha.ulti === 'creditos') this.creditos = { t: 0, n: 0 };
          else if (this.ficha.ulti === 'habitacion') this.esconderse(rival);
          else if (this.ficha.ulti === 'rebobinar') this.rebobina = { t: 0 };
          else if (this.ficha.ulti === 'averia') this.averia = { t: 0, lanzados: 0, espera: 0, sueltos: [] };
          else if (this.ficha.ulti === 'duelo') {
            this.duelo = rival.duelo = { t: 0, de: this, contra: rival, manos: [null, null], bloqueaba: [true, true], resultado: null };
          } else if (this.ficha.ulti === 'gigante') {
            this.cambiar('poder');
            this.gigante = { t: 0 };
          } else if (this.ficha.ulti === 'entrega') {
            this.cambiar('poder');
            this.entrega = { t: 0, pasada: 0, dir: this.mira, pegados: [] };
          } else if (this.ficha.ulti === 'publico') this.publico = { t: 0, foco: this.x, antes: rival.x, quieto: 0, tomates: [], aciertos: 0 };
          else if (this.ficha.ulti === 'cumbre') this.cumbre = { t: 0, espera: 0 };
          else if (this.ficha.ulti === 'pompon') this.pompon = { t: 0, aguante: 3, espera: 0, choques: 0 };
          else if (this.ficha.ulti === 'colada') this.colada = { t: 0, dir: this.mira, tendidas: 0, sabanas: [] };
          else if (this.ficha.ulti === 'cama') this.cama = { x: this.x, y: this.y, t: 0, n: 0, fase: 'busca', pego: false };
          else if (this.ficha.ulti === 'merienda') this.merienda = { t: 0, servidas: 0, galletas: [] };
          else if (this.ficha.ulti === 'factura') this.factura = { t: 0, deuda: 0 };
          else if (this.ficha.ulti === 'sopa') {
            this.sopa = { x: this.x, y: this.y, t: 0, aguante: 3, rayos: [], caidos: 0, ultimoGolpe: -1 };
          } else if (this.ficha.ulti === 'apagon') this.apagon = { t: 0, gritado: false };
          else if (this.ficha.ulti === 'marea') this.marea = { queda: DURA_MAREA };
          else this.campanadas = { t: 0, toque: 0 };
        } else if (orden.bajar && this.ficha.picado && !this.enSuelo) {
          this.cambiar('picado');
        }
      }
    }
    if (!this.bloqueando) this.guardia = Math.min(100, this.guardia + 14 * PASO);

    const hielo = this.enSuelo && this.enemigos.some((e) => e.charco && Math.abs(e.charco.x - this.x) < RADIO_CHARCO && Math.abs(e.charco.y - this.y) < 0.4);
    const agarre = hielo ? 7 : this.ingravido > 0 && this.estado === 'libre' ? 7 : this.estado === 'libre' ? 55 : this.enSuelo ? 24 : 5;
    const dv = objetivo - this.vx;
    this.vx += Math.sign(dv) * Math.min(Math.abs(dv), agarre * PASO);
    this.vy = Math.max(-22, this.vy - GRAVEDAD * PASO);
    if (this.ingravido > 0 && this.estado !== 'ko' && !this.intocable) {
      const sobra = 1.7 + Math.sin(this.ingravido * 2.6) * 0.6 - (this.y - apoyo(this.x, this.y));
      this.vy += GRAVEDAD * PASO + (Math.max(-2.4, Math.min(2.4, sobra * 2)) - this.vy) * 0.07;
      if (this.enSuelo && sobra > 0.3) this.vy = Math.max(this.vy, 2.4); // despega
    }
    if (this.marea && !this.enSuelo && this.estado !== 'aturdido') {
      // Nadar: arriba mantenido sube; si no, se hunde despacio.
      const meta = orden.arriba && this.y < 5 ? 5 : -2;
      if (this.vy < meta || !orden.arriba) this.vy += (meta - this.vy) * 0.15;
    } else if (this.flotando && this.estado !== 'aturdido') this.vy = Math.max(this.vy, -2.5);
    if (this.enSuelo) this.volando = false;
    if (this.volando && orden.arriba && this.estado !== 'aturdido' && this.y < 8.5) this.vy = Math.max(this.vy, 5.2);
    if (this.inflado && this.ficha.plomo && this.vy < 2) this.vy = -21;
    if (this.estado === 'picado') {
      this.vx = 0;
      this.vy = -20;
    }
    if (this.suspendida > 0) {
      this.suspendida = this.estado === 'aturdido' || this.estado === 'ko' ? 0 : this.suspendida - PASO;
      this.vy = 1.4;
    }
    if (this.alzado > 0) {
      this.alzado = this.estado === 'aturdido' || this.estado === 'ko' ? 0 : this.alzado - PASO;
      this.vy = 6.5;
    }
    if (this.bandada > 0) {
      this.bandada = this.estado === 'ko' ? 0 : this.bandada - PASO;
      this.vy = 6;
    }
    if (this.tumbado > 0) {
      this.tumbado = this.estado === 'aturdido' || this.estado === 'ko' ? 0 : this.tumbado - PASO;
      this.vy = 0.5;
      if (this.tumbado <= 0 && this.estado === 'libre') {
        this.inflado = true; // y cae en plancha
        this.vy = -17;
      }
    }
    if (this.humo > 0) {
      this.humo -= PASO;
      this.vy = this.humo > 0 ? 22 : 4;
    }
    if (this.entrega) this.vx = this.entrega.t < PREPARA_ENTREGA ? 0 : this.entrega.dir * VELOCIDAD_ENTREGA;
    if (this.gancho?.fase === 'sube') {
      const dx = this.gancho.x - this.x;
      const dy = this.gancho.y + 0.3 - this.y;
      const d = Math.hypot(dx, dy) || 1;
      this.vx = (dx / d) * 15;
      this.vy = (dy / d) * 15;
    }

    this.control.computeColliderMovement(
      this.colision,
      { x: this.vx * PASO + this.separacion, y: this.vy * PASO },
      undefined,
      undefined,
      (c) => {
        // Aquí solo se comparan identificadores: consultar cuerpos de Rapier dentro
        // de este filtro deja el mundo bloqueado y luego no se puede liberar.
        return !this.luchadores.has(c.handle); // los luchadores se separan aparte
      },
    );
    this.separacion = 0;
    const real = this.control.computedMovement();
    this.enSuelo = (this.control.computedGrounded() && this.vy <= 0) || (this.truco?.pisa === true && this.vy < 6);
    // Cabezazo contra una plataforma: deja de subir.
    if (this.vy > 0 && real.y < this.vy * PASO * 0.3) this.vy = this.alzado = 0;
    if (this.enSuelo && this.estado === 'picado') this.aterrizar(rival);
    if (this.enSuelo && this.inflado) this.culetazo(rival);
    if (this.enSuelo) {
      this.vy = -1;
      this.flotando = false;
      this.saltosExtra = this.ficha.escalera ?? (this.ficha.dobleSalto ? 1 : 0);
    }
    // A mucha velocidad el choque con la pared llega un pelín tarde: que nadie se quede dentro.
    this.x = Math.max(0.35 - LIMITE, Math.min(LIMITE - 0.35, this.x + real.x));
    this.y += real.y;
    this.cuerpo.setNextKinematicTranslation({ x: this.x, y: this.y + CENTRO });
  }

  private pasoEntrena() {
    this.descanso += PASO;
    if (this.entrena === 'muneco') {
      if (this.descanso > 1.5) this.vida = Math.min(100, this.vida + 50 * PASO);
      return;
    }
    this.energia = Math.min(100, this.energia + 40 * PASO);
    const enUlti = this.relevo || this.campanadas || this.marea || this.apagon || this.sopa || this.factura || this.merienda || this.cama || this.colada || this.cumbre || this.pompon || this.publico || this.entrega || this.gigante || this.duelo || this.averia || this.rebobina || this.patadas.length > 0 || this.hab || this.festin || this.creditos || this.zapatilla || this.martes || this.plazo || this.truco?.enUlti;
    if (enUlti) this.descanso = 0;
    else if (this.descanso > 1.5) this.ultiGastada = false;
  }

  get ultiLista() {
    const puede = this.entrena === 'alumno' || (this.vida > 0 && this.vida <= VIDA_ULTI);
    return this.ficha.ulti !== undefined && !this.ultiGastada && puede;
  }

  private aterrizar(rival: Luchador) {
    this.cambiar('poder'); // recuperación: fallar el picado deja vendida un momento
    if (!rival.intocable && Math.abs(rival.x - this.x) < 1.4 && Math.abs(rival.y - this.y) < 1.2) {
      this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.75));
    }
  }

  /** El suelo tiembla: alcanza a quien esté pisando a la misma altura. */
  private culetazo(rival: Luchador) {
    this.inflado = false;
    this.culetazos++;
    if (this.estado === 'libre') this.cambiar('poder');
    if (this.entrena !== 'muneco' && !rival.intocable && rival.enSuelo && Math.abs(rival.x - this.x) < 2.2 && Math.abs(rival.y - this.y) < 0.6) {
      this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.55));
    }
  }

  private pasoAro(a: Aro, rival: Luchador) {
    a.t += PASO;
    if (a.fase === 'va' && (a.t > 0.85 || Math.abs(a.x) > LIMITE - 0.5)) Object.assign(a, { fase: 'vuelve', pego: false });
    if (a.fase === 'vuelve') a.dir = Math.sign(this.x - a.x) || 1;
    a.x += a.dir * 10.5 * PASO;
    // Rueda por el suelo: si se acaba la plataforma, cae.
    a.y = Math.max(apoyo(a.x, a.y), a.y - 12 * PASO);
    if (this.estado === 'ko' || a.t > 2.6 || (a.fase === 'vuelve' && Math.abs(a.x - this.x) < 0.4)) {
      this.aro = null;
      return;
    }
    if (a.pego || rival.intocable || Math.abs(a.x - rival.x) > 0.6 || Math.abs(rival.y - a.y) > 0.75) return;
    a.pego = true;
    this.golpesPropios.push(rival.recibir('punetazo', this, a.x - a.dir, 0.8));
  }

  colocar(x: number, y: number, hondo = false) {
    // Solo se baja del suelo a propósito: quien persigue a alguien que cae por un agujero se queda arriba
    if (y < 0 && !hondo) y = 0.02;
    this.x = x;
    this.y = y;
    this.vx = this.vy = 0;
    this.cuerpo.setTranslation({ x, y: y + CENTRO }, true);
  }

  /** Como `colocar`, pero si ahí hay una plataforma sale justo debajo (o encima si no cabe). */
  aparecer(x: number, y: number) {
    let pies = Math.max(apoyo(x, y), y) + 0.02;
    const p = PLATAFORMAS.find((q) => Math.abs(x - q.x) < q.ancho / 2 + RADIO + 0.05 && pies < q.y && pies + 1.9 > q.y - 0.3);
    if (p) {
      const debajo = p.y - 0.3 - 1.9;
      pies = debajo > apoyo(x, debajo) ? debajo : p.y + 0.02;
    }
    this.colocar(x, pies);
  }

  /** Todo el daño que tiene pendiente. */
  get debe() {
    return this.notas.reduce((n, q) => n + q.quita, 0);
  }

  /** Se acabó el tiempo: lo que quedaba para luego cuenta ya, sin llegar a tumbarlo. */
  cerrarCuentas(porTiempo: boolean) {
    if (porTiempo && this.notas.length) this.vida = Math.max(1, this.vida - this.debe);
    this.notas = [];
    this.bolota = null;
    this.soltarPlazo();
  }

  private soltarPlazo() {
    for (const d of this.plazo?.deudas ?? []) d.e.pausado = 0;
    this.plazo = null;
  }

  private pasoLuego(rival: Luchador) {
    if (this.estado === 'ko') return this.cerrarCuentas(false);
    if (this.bolota) this.pasoBolota(this.bolota, rival);
    if (this.plazo) this.pasoPlazo(this.plazo);
    if (this.enemigos.every((e) => e.estado === 'ko')) this.notas = [];
    if (this.tumbado > 0) return; // cinco minutitos más
    for (const q of this.notas) q.t += PASO;
    const vencidas = this.notas.filter((q) => q.t >= VENCE_NOTA);
    if (!vencidas.length) return;
    this.notas = this.notas.filter((q) => q.t < VENCE_NOTA);
    this.cobradas++;
    this.vida = Math.max(this.entrena ? 1 : 0, this.vida - vencidas.reduce((n, q) => n + q.quita, 0));
    if (this.vida > 0) return;
    this.cerrarCuentas(false);
    this.cambiar('ko');
    this.vy = 6;
    this.vx = -this.mira * 3;
    this.golpesPropios.push({ victima: this, autor: rival, x: this.x, y: this.y + 1, direccion: -this.mira, bloqueado: false, tipo: 'patada', ko: true });
  }

  private pasoBolota(b: Bolota, rival: Luchador) {
    b.t += PASO;
    b.x += b.dir * 11 * PASO;
    b.y += (rival.y + 1 - b.y) * 0.05;
    if (b.t > 1.1 || Math.abs(b.x) > LIMITE) {
      this.bolota = null;
      return;
    }
    if (rival.intocable || Math.abs(b.x - rival.x) > 0.65 || Math.abs(b.y - rival.y - 1) > 1.1) return;
    this.bolota = null;
    const queda = this.energia;
    this.golpesPropios.push(rival.recibir('patada', this, b.x - b.dir, b.dano / (ATAQUES.patada.dano * this.ficha.fuerza)));
    this.energia = queda; // si no, se pagaría sola
  }

  private pasoPlazo(p: Plazo) {
    p.t += PASO;
    if (p.fase === 'suena') {
      if (p.t < SUENA_PLAZO) return;
      p.deudas = this.enemigos.filter((e) => !e.intocable).map((e) => ({ e, suma: 0, n: 0 }));
      for (const { e } of p.deudas) {
        e.pausado = DURA_PLAZO + 0.1;
        e.bloqueando = false;
      }
      Object.assign(p, { fase: 'parado', t: 0 });
      if (!p.deudas.length) this.plazo = null;
      return;
    }
    if (p.t < DURA_PLAZO) return;
    this.soltarPlazo();
    const queda = this.energia;
    this.cobrando = true;
    for (const d of p.deudas) {
      if (d.suma <= 0 || d.e.estado === 'ko') continue;
      this.impactos++;
      this.golpesPropios.push(d.e.recibir('patada', this, this.x, Math.min(TOPE_PLAZO, d.suma) / (ATAQUES.patada.dano * this.ficha.fuerza)));
    }
    this.cobrando = false;
    this.energia = queda;
  }

  /** Deshace lo que esté a medias, propio y ajeno. */
  soltarTodo() {
    if (this.volteo) this.volteo.e.volteado = false;
    for (const p of this.festin?.presas ?? []) p.tragado = false;
    this.volteo = this.festin = this.creditos = null;
    this.caidos = [];
    this.lava = this.zapatilla = this.tiro = this.grito = null;
    this.heridas = [];
    this.canicas = [];
    this.trastos = [];
    this.volado = this.martes = null;
    this.bandada = this.agachado = this.tumbado = 0;
    this.cerrarCuentas(false);
    this.truco?.limpiar();
    this.encogido = 0;
    this.trastorno = null;
    this.volando = this.volteado = this.tragado = false;
    this.pausado = this.renace = 0;
  }

  soltarCanica() {
    if (this.canicas.length > 2) this.canicas.shift();
    this.canicas.push({ x: this.x + this.mira * 0.4, y: this.y + 0.7, vx: this.mira * 11, vy: -7, t: 0, botes: 0 });
    this.gritar('¡Uy!');
  }

  private pasoSuerte(rival: Luchador) {
    this.agachado -= PASO;
    if (this.estado === 'punetazo' && this.t <= PASO * 1.5 && this.grito?.texto !== '¡Achís!') this.gritar('¡Achís!');
    if (this.estado === 'ko') {
      this.canicas = [];
      this.trastos = [];
      this.volado = this.martes = null;
      return;
    }
    this.canicas = this.canicas.filter((c) => this.pasoCanica(c, rival));
    const v = this.volado;
    if (v) {
      v.t += PASO;
      if (!v.hecho && v.t >= GIRA_VOLADO) {
        v.hecho = true;
        this.gritar(v.cara ? '¡Cara!' : '¡Cruz!');
        if (v.cara) this.vida = Math.min(100, this.vida + CURA_CARA);
        else this.soltarTrasto('piano', rival);
      }
      if (v.t > GIRA_VOLADO + 0.5) this.volado = null;
    }
    const m = this.martes;
    if (m) {
      m.t += PASO;
      if (m.n < DESGRACIAS.length && m.t >= DESGRACIAS[m.n][0]) this.soltarTrasto(DESGRACIAS[m.n++][1], rival);
      if (m.n >= DESGRACIAS.length && !this.trastos.length) this.martes = null;
    }
    this.trastos = this.trastos.filter((c) => this.pasoTrasto(c, rival));
  }

  private pasoCanica(c: Canica, rival: Luchador) {
    c.t += PASO;
    if (c.t > 5) return false;
    const antes = c.x;
    if (c.t < CANICA_LOCA || rival.intocable) c.vy -= 22 * PASO;
    else {
      // Ya ha dado bastantes vueltas: ahora va a por él, atravesando lo que haga falta.
      const dx = rival.x - c.x;
      const dy = rival.y + 0.9 - c.y;
      const d = Math.hypot(dx, dy) || 1;
      c.vx += ((dx / d) * 13 - c.vx) * 0.12;
      c.vy += ((dy / d) * 13 - c.vy) * 0.12;
    }
    c.x += c.vx * PASO;
    const bota = () => {
      c.botes++;
      this.botes++;
    };
    if (Math.abs(c.x) > LIMITE - 0.2) {
      c.x = Math.sign(c.x) * (LIMITE - 0.2);
      c.vx *= -0.95;
      bota();
    }
    const suelo = apoyo(c.x, c.y);
    const techo = PLATAFORMAS.find((p) => c.vy > 0 && c.t < CANICA_LOCA && Math.abs(c.x - p.x) < p.ancho / 2 && c.y < p.y - 0.4 && c.y + c.vy * PASO >= p.y - 0.47);
    if (techo) {
      c.vy *= -0.9;
      bota();
    }
    c.y += c.vy * PASO;
    if (c.y < suelo + 0.17 && c.vy < 0) {
      c.y = suelo + 0.17;
      c.vy = Math.max(5, -c.vy * 0.85);
      bota();
    }
    if (c.t < CANICA_LOCA * 0.6) return true; // primero, a rebotar por ahí
    for (const e of this.enemigos) {
      if (e.intocable || Math.abs(e.x - c.x) > 0.6 || Math.abs(e.y + 0.9 - c.y) > 1.1) continue;
      this.golpesPropios.push(e.recibir('patada', this, antes, 0.8));
      return false;
    }
    return true;
  }

  private soltarTrasto(tipo: TipoTrasto, rival: Luchador) {
    const { dura } = TRASTOS[tipo];
    this.trastos.push({ tipo, x: rival.x, y: apoyo(rival.x, rival.y), queda: dura, dura });
  }

  private pasoTrasto(c: Trasto, rival: Luchador) {
    const antes = c.queda;
    c.queda -= PASO;
    if (c.queda > 0.25) {
      c.x += Math.max(-9 * PASO, Math.min(9 * PASO, rival.x - c.x));
      c.y = apoyo(c.x, rival.y);
    }
    if (antes > 0 && c.queda <= 0) {
      const { radio, dano } = TRASTOS[c.tipo];
      for (const e of this.enemigos) {
        if (e.intocable || Math.abs(e.x - c.x) > radio || Math.abs(e.y - c.y) > (c.tipo === 'rayo' ? 6 : 1.4)) continue;
        this.golpesPropios.push(e.recibir('patada', this, c.x - this.mira * 0.01, dano));
      }
    }
    return c.queda > (c.tipo === 'rayo' ? -0.22 : -0.8);
  }

  gritar(texto: string) {
    this.grito = { texto, t: 0 };
  }

  get danoReciente() {
    return this.heridas.reduce((n, h) => n + h.quita, 0);
  }

  private pasoNovale(rival: Luchador) {
    this.enfriaLava -= PASO;
    this.sinEscudo -= PASO;
    if (this.tiro && (this.tiro.t += PASO) > 0.2) this.tiro = null;
    for (const h of this.heridas) h.t += PASO;
    this.heridas = this.heridas.filter((h) => h.t < MEMORIA_NOVALE);
    if (this.estado === 'ko') {
      this.lava = this.zapatilla = null;
      return;
    }
    if (this.lava) this.pasoLava(this.lava);
    if (this.zapatilla) this.pasoZapatilla(this.zapatilla, rival);
  }

  private pasoLava(v: Lava) {
    v.t += PASO;
    v.quema -= PASO;
    if (v.t > v.dura) {
      this.lava = null;
      this.enfriaLava = DESCANSO_LAVA;
      return;
    }
    // Da medio segundo para subirse a algo antes de quemar.
    if (v.t < 0.6 || v.quema > 0) return;
    for (const e of this.enemigos) {
      if (e.intocable || !e.enSuelo || e.y > 0.3) continue;
      v.quema = 0.75;
      e.bloqueando = false;
      this.golpesPropios.push(e.recibir('punetazo', this, e.x + e.mira * 0.01, 0.6));
      this.quemados++;
      if (e.estado !== 'ko') e.vy = 8; // ¡ay, ay, ay!
    }
  }

  private pasoZapatilla(z: Zapatilla, rival: Luchador) {
    z.t += PASO;
    if (z.fase === 'pasos') {
      z.x = rival.x;
      if (z.t < PASOS_MAMA) return;
      Object.assign(z, { fase: 'vuela', t: 0, vy: -9 });
    }
    if (z.t > 7 || z.golpes >= 3) {
      this.zapatilla = null;
      return;
    }
    z.espera -= PASO;
    // Gira hacia el rival, pero le cuesta: se la puede esquivar y entonces da la vuelta.
    const dx = rival.x - z.x;
    const dy = rival.y + 0.9 + (z.espera > 0 ? 5 : 0) - z.y;
    const d = Math.hypot(dx, dy) || 1;
    const giro = z.espera > 0 ? 0.12 : 0.045;
    z.vx += ((dx / d) * 12 - z.vx) * giro;
    z.vy += ((dy / d) * 12 - z.vy) * giro;
    const antes = z.x;
    z.x += z.vx * PASO;
    z.y = Math.max(0.35, z.y + z.vy * PASO);
    if (z.espera > 0) return;
    for (const e of this.enemigos) {
      if (e.intocable || Math.abs(e.x - z.x) > 1.2 || Math.abs(e.y + 0.9 - z.y) > 1.2) continue;
      z.golpes++;
      z.espera = 0.9;
      z.vy = 10;
      this.impactos++;
      this.golpesPropios.push(e.recibir('patada', this, antes, 1.25));
      break;
    }
  }

  private pasoVolteo(v: Volteo) {
    const e = v.e;
    v.t += PASO;
    const fin = () => {
      e.volteado = false;
      this.volteo = null;
    };
    if (this.estado === 'ko' || e.estado !== 'aturdido' || e.tragado || v.t > 2.4) return fin();
    e.vx = 0;
    if (v.t < SUBE_VOLTEO) {
      e.vy = 14;
      return;
    }
    if (!v.cae) {
      v.cae = true;
      e.vy = -4;
      return;
    }
    e.vy = -21;
    if (!e.enSuelo || v.t < SUBE_VOLTEO + 0.1) return;
    fin();
    this.impactos++;
    this.golpesPropios.push(e.recibir('patada', this, this.x, 0.6));
  }

  private pasoFestin(f: Festin) {
    f.t += PASO;
    this.vx = this.vy = 0;
    if (f.fase === 'aspira') {
      for (const e of this.enemigos) {
        if (e.intocable) continue;
        // Tira cada vez más fuerte: no hay quien corra lo bastante.
        const dx = this.x - e.x;
        e.separacion += Math.sign(dx) * Math.min(Math.abs(dx), (2 + f.t * 16) * PASO);
      }
      if (f.t < ASPIRA_FESTIN) return;
      f.presas = this.enemigos.filter((e) => !e.intocable && Math.abs(e.x - this.x) < 7);
      for (const e of f.presas) {
        e.cambiar('aturdido');
        e.bloqueando = false;
        e.pausado = 0;
        e.tragado = true;
      }
      Object.assign(f, { fase: 'mastica', t: 0 });
      if (f.presas.length) this.comidas++;
      return;
    }
    for (const e of f.presas) e.colocar(this.x, this.y + 0.02);
    if (f.presas.length && f.mordiscos < 3 && f.t > (f.mordiscos + 1) * 0.4) {
      f.mordiscos++;
      this.comidas++;
      for (const e of f.presas) if (!e.relevo) e.vida = Math.max(1, e.vida - 4);
    }
    if (f.t < MASTICA_FESTIN && f.presas.length) return;
    this.festin = null;
    this.cambiar('libre');
    f.presas.forEach((e, n) => {
      const lado = this.mira * (n % 2 ? -1 : 1);
      e.tragado = false;
      e.aparecer(Math.max(0.5 - LIMITE, Math.min(LIMITE - 0.5, this.x + lado * 1.3)), this.y);
      this.golpesPropios.push(e.recibir('patada', this, this.x, 1.3));
    });
    this.impactos++;
  }

  /** Los textos a partir de PALABRAS son los números del reloj. */
  tirarReloj(a: Luchador) {
    if (!a.intocable) this.soltarCaido(a.x, a.y, PALABRAS);
  }

  private soltarCaido(x: number, y: number, texto: number, gordo = false) {
    this.caidos.push({ x, y: apoyo(x, y), queda: CAIDA, texto, gordo });
  }

  private pasoCreditos(c: Creditos, rival: Luchador) {
    c.t += PASO;
    if (this.estado === 'ko' || (c.n >= PALABRAS && !this.caidos.length)) {
      this.creditos = null;
      return;
    }
    if (c.n >= PALABRAS || c.t < 0.9 + c.n * RITMO_CREDITOS) return;
    c.n++;
    // Caen donde va a estar si sigue corriendo igual, pero no aciertan del todo.
    this.soltarCaido(rival.x + rival.vx * 0.25, rival.y, c.n - 1, c.n === PALABRAS);
  }

  private pasoCaidos() {
    for (const c of this.caidos) {
      const antes = c.queda;
      c.queda -= PASO;
      if (antes <= 0 || c.queda > 0) continue;
      this.impactos++;
      for (const e of this.enemigos) {
        if (e.intocable || Math.abs(e.x - c.x) > (c.gordo ? 1.7 : 0.85) || Math.abs(e.y - c.y) > 1.2) continue;
        const palabra = c.texto < PALABRAS;
        this.golpesPropios.push(e.recibir(palabra && !c.gordo ? 'punetazo' : 'patada', this, c.x - this.mira * 0.01, palabra && !c.gordo ? 0.7 : 1));
      }
    }
    this.caidos = this.caidos.filter((c) => c.queda > -0.35);
  }

  /** Se come lo que le lancen en cuanto se le acerca. */
  comerProyectiles() {
    if (this.estado === 'ko') return;
    const cerca = (p: { x: number; y: number } | null) => p !== null && Math.abs(p.x - this.x) < 1.15 && Math.abs(p.y - this.y - 0.8) < 1.5;
    const comer = () => {
      this.comidas++;
      this.vida = Math.min(100, this.vida + 3);
    };
    for (const e of this.enemigos) {
      if (e.lata?.fase === 'rueda' && !e.lata.vuelta && cerca(e.lata)) { e.lata = null; comer(); }
      if (e.paquete?.fase === 'corre' && e.paquete.de !== this && cerca(e.paquete)) { e.paquete = null; comer(); }
      if (e.burbuja?.fase === 'vuela' && !e.burbuja.vuelta && cerca(e.burbuja)) { e.burbuja = null; comer(); }
      if (e.tendido?.fase === 'vuela' && cerca(e.tendido)) { e.tendido = null; comer(); }
      for (const k of ['sello', 'jersey', 'fideo', 'enjambre', 'bolota'] as const) if (cerca(e[k])) { e[k] = null; comer(); }
      if (e.truco) e.truco.piezas = e.truco.piezas.filter((p) => {
        if (p.t < 0 || !cerca(p)) return true;
        comer();
        return false;
      });
      const canicas = e.canicas.length;
      e.canicas = e.canicas.filter((c) => !cerca(c));
      if (e.canicas.length < canicas) comer();
      if (e.averia) e.averia.sueltos = e.averia.sueltos.filter((s) => {
        if (!cerca(s)) return true;
        comer();
        return false;
      });
    }
  }

  private pasoPuerta(p: Puerta) {
    p.t += PASO;
    if (p.abre !== null) p.abre += PASO;
    if (this.estado === 'ko' || p.t > DURA_PUERTA || (p.abre ?? 0) > 0.55) this.puerta = null;
  }

  /** Esté donde esté, sale por la puerta y el portazo se lo lleva quien esté cerca. */
  private salirPorPuerta(p: Puerta) {
    if (p.abre !== null) return;
    p.abre = 0;
    p.t = 0;
    this.umbral = null;
    this.colocar(p.x, p.y + 0.02);
    this.cambiar('poder');
    this.t = 0.12;
    this.portazos++;
    for (const e of this.enemigos) {
      const d = Math.abs(e.x - p.x);
      if (e.intocable || d > 1.5 || Math.abs(e.y - p.y) > 1.3) continue;
      // Delante mismo de la puerta se la come entera.
      this.golpesPropios.push(e.recibir('patada', this, p.x, d < 0.7 ? 0.95 : 0.6));
    }
  }

  /** ¿Choca con la puerta plantada de un enemigo? Devuelve de quién es. */
  private puertaEn(x: number, y: number) {
    const e = this.enemigos.find((l) => l.puerta && l.puerta.abre === null && Math.abs(l.puerta.x - x) < 0.35 && y > l.puerta.y - 0.2 && y < l.puerta.y + 2.2);
    if (e) e.devueltos++;
    return e;
  }

  private esconderse(rival: Luchador) {
    const centro = Math.max(4 - LIMITE, Math.min(LIMITE - 4, rival.x));
    const puertas = [-2, -1, 0, 1, 2].map((n) => ({ x: centro + n * 1.75, y: apoyo(centro + n * 1.75, rival.y) }));
    this.puerta = null;
    this.cambiar('poder');
    this.hab = { t: 0, puertas, suya: Math.floor(Math.random() * 5), fase: 'busca', golpes: 0, victima: rival, lado: 1 };
    // Para los demás está en el centro: ni la cámara puede delatarlo.
    this.colocar(puertas[2].x, puertas[2].y + 0.02);
  }

  salirDeHabitacion() {
    const h = this.hab;
    if (!h) return;
    this.hab = null;
    this.colocar(h.puertas[h.suya].x, h.puertas[h.suya].y + 0.02);
    if (this.estado !== 'ko') this.cambiar('libre');
  }

  private pasoHabitacion(h: Habitacion) {
    h.t += PASO;
    const vivos = this.enemigos.filter((e) => e.estado !== 'ko');
    if (this.estado !== 'poder' || !vivos.length) return this.salirDeHabitacion();
    if (h.fase === 'busca') {
      for (const e of vivos) {
        if (h.t < 0.5 || (e.estado !== 'punetazo' && e.estado !== 'patada')) continue;
        const a = ATAQUES[e.estado];
        if (e.t < a.inicio || e.t > a.inicio + a.activo) continue;
        const lejos = (p: { x: number; y: number }) => (p.x - e.x) * e.mira;
        const tocada = h.puertas.map((p, i) => ({ p, i })).filter(({ p }) => lejos(p) > -0.35 && lejos(p) < a.alcance && Math.abs(p.y - e.y) < 1.3).sort((m, n) => lejos(m.p) - lejos(n.p))[0];
        if (!tocada) continue;
        if (tocada.i === h.suya) {
          this.salirDeHabitacion();
          this.golpesPropios.push(this.recibir('patada', e, e.x, 1));
          return;
        }
        Object.assign(h, { fase: 'lluvia', t: 0, victima: e });
        return;
      }
      if (h.t > BUSCA_HABITACION + 0.5) Object.assign(h, { fase: 'lluvia', t: 0, victima: vivos.includes(h.victima) ? h.victima : vivos[0] });
      return;
    }
    if (h.golpes >= PORTAZOS) {
      if (h.t > PORTAZOS * RITMO_PORTAZOS + 0.35) this.salirDeHabitacion();
      return;
    }
    if (h.t < (h.golpes + 1) * RITMO_PORTAZOS) return;
    // Cada puerta le llega por un lado: bloqueando solo se paran la mitad.
    h.golpes++;
    h.lado = -h.lado;
    this.portazos++;
    const v = h.victima;
    if (!v.intocable) this.golpesPropios.push(v.recibir(h.golpes === PORTAZOS ? 'patada' : 'punetazo', this, v.x + h.lado, 0.6));
  }

  olvidarCintas() {
    this.cinta = this.eco = this.aupado = this.rebobina = null;
    this.historia = [];
    this.patadas = [];
  }

  /** Se llama al acabar cada paso: apunta lo que está haciendo. */
  apuntarMarco(recordar: boolean) {
    const marco: Marco = { x: this.x, y: this.y, vx: this.vx, vy: this.vy, mira: this.mira, estado: this.estado, t: this.t, enSuelo: this.enSuelo, bloqueando: this.bloqueando, vida: this.vida };
    if (recordar) {
      this.historia.push(marco);
      if (this.historia.length > MEMORIA / PASO) this.historia.shift();
    }
    const c = this.cinta;
    if (!c || c.lista) return;
    // Los golpes que le dan no se graban: el eco se quedaría tambaleándose.
    if (this.estado === 'aturdido') Object.assign(marco, { estado: 'libre', t: 0 });
    c.marcos.push(marco);
    if (c.marcos.length >= DURA_CINTA / PASO) c.lista = true;
  }

  private repetir() {
    const c = this.cinta!;
    if (c.marcos.length < 0.4 / PASO) return; // aún no hay nada que repetir
    this.eco = { marcos: c.marcos, i: 0, x: this.x, y: this.y, x0: this.x, y0: this.y, lado: this.mira * c.marcos[0].mira, pego: false };
    this.cinta = null;
  }

  /** Repite la cinta desde donde se soltó y hacia donde se miraba. */
  private pasoEco(e: Eco) {
    const f = e.marcos[e.i];
    const antes = e.marcos[e.i - 1];
    if (!f || this.estado === 'ko') {
      this.eco = null;
      return;
    }
    const f0 = e.marcos[0];
    e.x = Math.max(0.4 - LIMITE, Math.min(LIMITE - 0.4, e.x0 + (f.x - f0.x) * e.lado));
    e.y = f.enSuelo ? apoyo(e.x, e.y + 0.3) : Math.max(apoyo(e.x, e.y), e.y0 + f.y - f0.y);
    e.i++;
    if (f.estado !== 'punetazo' && f.estado !== 'patada') return;
    if (!antes || antes.estado !== f.estado || f.t < antes.t) e.pego = false;
    const at = ATAQUES[f.estado];
    if (e.pego || f.t < at.inicio || f.t > at.inicio + at.activo) return;
    const mira = f.mira * e.lado;
    const v = this.enemigos.find((l) => !l.intocable && (l.x - e.x) * mira > -0.3 && (l.x - e.x) * mira < at.alcance && Math.abs(l.y - e.y) < 1.3);
    if (!v) return;
    e.pego = true;
    this.golpesPropios.push(v.recibir(f.estado, this, e.x, FUERZA_ECO));
  }

  private pasoPatadas() {
    const at = ATAQUES.patada;
    for (const p of this.patadas) {
      p.t += PASO;
      if (!p.pego && p.t < at.inicio) {
        p.x = Math.max(0.3 - LIMITE, Math.min(LIMITE - 0.3, p.a.x - p.lado * 1.15));
        p.y = p.a.y;
      }
      if (p.pego || p.t < at.inicio) continue;
      p.pego = true;
      if (!p.a.intocable) this.golpesPropios.push(p.a.recibir('patada', this, p.a.x - p.lado, 0.32));
    }
    this.patadas = this.estado === 'ko' ? [] : this.patadas.filter((p) => p.t < at.inicio + at.activo + at.fin);
  }

  /** Lo pone tal como estaba en ese instante, sin tocarle la vida. */
  volverA(f: Marco) {
    this.x = f.x;
    this.y = f.y;
    this.vx = this.vy = 0;
    this.mira = f.mira;
    const estado = f.estado === 'punetazo' || f.estado === 'patada' || f.estado === 'aturdido' ? f.estado : 'libre';
    if (this.estado !== estado) this.cambiar(estado);
    this.t = f.t;
    this.enSuelo = f.enSuelo;
    this.bloqueando = f.bloqueando;
    this.cuerpo.setTranslation({ x: this.x, y: this.y + CENTRO }, true);
  }

  private sacarProducto() {
    this.energia -= COSTE_PODER;
    this.cambiar('poder');
    const cual = PRODUCTOS[this.producto];
    this.producto = (this.producto + 1) % PRODUCTOS.length;
    if (cual === 'refresco') this.lata = { x: this.x + this.mira * 0.8, y: this.y + 0.3, dir: this.mira, t: 0, fase: 'rueda' };
    else if (cual === 'chocolatina') this.merendar();
    else {
      const x = Math.max(1 - LIMITE, Math.min(LIMITE - 1, this.x + this.mira * 1.9));
      this.charco = { x, y: apoyo(x, this.y), t: 0, caidos: [] };
    }
  }

  private merendar() {
    this.vida = Math.min(100, this.vida + CURA_CHOCOLATINA);
    this.golosinas++;
  }

  private pasoLata(p: Lata) {
    p.t += PASO;
    if (p.fase === 'espuma') {
      if (p.t > 0.5) this.lata = null;
      return;
    }
    const porton = p.vuelta ? undefined : this.puertaEn(p.x, p.y + 0.3);
    if (porton) Object.assign(p, { dir: -p.dir, t: 0, vuelta: porton });
    const contra = p.vuelta ? [this] : this.enemigos;
    p.x += p.dir * 7.5 * PASO;
    p.y = Math.max(apoyo(p.x, p.y), p.y - 9 * PASO);
    const cerca = (l: Luchador, d: number) => !l.intocable && Math.abs(l.x - p.x) < d && Math.abs(l.y - p.y) < 1;
    if (p.t < 0.75 && Math.abs(p.x) < LIMITE - 0.3 && !contra.some((l) => cerca(l, 0.6))) return;
    Object.assign(p, { fase: 'espuma', t: 0 });
    for (const l of contra) if (cerca(l, 1.5)) this.golpesPropios.push(l.recibir('patada', p.vuelta ?? this, p.x - p.dir * 0.2, 0.45));
  }

  private pasoCharco(c: Charco) {
    c.t += PASO;
    if (this.estado === 'ko' || c.t > DURA_CHARCO) {
      this.charco = null;
      return;
    }
    for (const l of this.enemigos) {
      if (c.caidos.includes(l) || l.intocable || !l.enSuelo || Math.abs(l.x - c.x) > RADIO_CHARCO * 0.8 || Math.abs(l.y - c.y) > 0.4 || Math.abs(l.vx) < 2.5) continue;
      c.caidos.push(l);
      this.resbalones++;
      l.bloqueando = false;
      this.golpesPropios.push(l.recibir('patada', this, l.x - Math.sign(l.vx), 0.3));
    }
  }

  private pasoAveria(a: Averia) {
    a.t += PASO;
    a.espera -= PASO;
    if (this.estado === 'ko' || (a.t > DURA_AVERIA && a.sueltos.length === 0)) {
      this.averia = null;
      return;
    }
    if (a.t < DURA_AVERIA && a.t > 0.3 + a.lanzados * 0.26) {
      // Reparte a los dos lados; una de cada cinco es chocolatina.
      const n = a.lanzados++;
      const lado = n % 2 ? 1 : -1;
      const tipo = n % 5 === 3 ? 1 : n % 2 ? 0 : 2;
      a.sueltos.push({ x: this.x + lado * 0.4, y: this.y + 1.2, vx: lado * (3.5 + ((n * 37) % 11) * 0.65), vy: 6 + ((n * 23) % 7) * 0.9, t: 0, tipo });
    }
    a.sueltos = a.sueltos.filter((s) => {
      s.t += PASO;
      s.vy -= 20 * PASO;
      const suelo = apoyo(s.x, s.y) + 0.18;
      s.x += s.vx * PASO;
      s.y += s.vy * PASO;
      if (s.y < suelo && s.vy < 0) {
        s.y = suelo;
        s.vy *= -0.72;
        s.vx *= s.tipo === 1 ? 0.55 : 0.92;
        if (s.vy < 1) s.vy = 0;
      }
      if (Math.abs(s.x) > LIMITE - 0.3) {
        s.x = Math.sign(s.x) * (LIMITE - 0.3);
        s.vx *= -1;
      }
      const toca = (l: Luchador) => l.estado !== 'ko' && Math.abs(l.x - s.x) < 0.6 && Math.abs(l.y + 0.9 - s.y) < 1.05;
      if (s.tipo === 1) {
        // Para quien llegue antes, pero no recién salida de la máquina.
        const quien = s.t > 0.45 ? [...this.enemigos, this].find((l) => toca(l) && !l.intocable) : undefined;
        quien?.merendar();
        return !quien && s.t < 4;
      }
      if (a.espera <= 0) {
        const l = this.enemigos.find((e) => toca(e) && !e.intocable);
        if (l) {
          a.espera = 0.45;
          this.golpesPropios.push(l.recibir('punetazo', this, l.x - Math.sign(s.vx), 0.5));
          return false;
        }
      }
      return s.t < 2.4;
    });
  }

  /** Tijera, piedra, papel: sale el siguiente dando un golpecito que aparta. */
  private cambiarForma() {
    this.forma = (this.forma + 1) % this.formas!.length;
    this.ficha = this.formas![this.forma];
    this.enfria = ESPERA_CAMBIO;
    this.cambios++;
    this.flotando = this.inflado = false;
    this.voltereta = 0;
    this.cambiar('poder');
    this.t = 0.2;
    for (const e of this.enemigos) {
      if (e.intocable || Math.abs(e.x - this.x) > 1.3 || Math.abs(e.y - this.y) > 1.2) continue;
      this.golpesPropios.push(e.recibir('punetazo', this, this.x, 0.12));
    }
  }

  private pasoVoltereta() {
    this.voltereta = this.estado === 'libre' ? this.voltereta - PASO : 0;
    if (this.volteretaPego || this.voltereta <= 0 || this.entrena === 'muneco') return;
    const e = this.enemigos.find((l) => !l.intocable && Math.abs(l.x - this.x) < 0.95 && Math.abs(l.y - this.y) < 1.3);
    if (!e) return;
    this.volteretaPego = true;
    this.golpesPropios.push(e.recibir('punetazo', this, e.x - this.ladoVoltereta, 0.8));
  }

  private pasoEnjambre(e: Enjambre, rival: Luchador) {
    e.t += PASO;
    e.espera -= PASO;
    if (this.estado === 'ko' || rival.estado === 'ko' || e.t > DURA_ENJAMBRE) {
      this.enjambre = null;
      return;
    }
    // Vuelan algo más despacio de lo que se corre: se las puede dejar atrás.
    const dx = rival.x - e.x;
    const dy = rival.y + 1.2 - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const avance = Math.min(d, 4.7 * PASO) / d;
    e.x += dx * avance;
    e.y += dy * avance;
    if (rival.estado === 'punetazo' || rival.estado === 'patada') {
      const a = ATAQUES[rival.estado];
      const delante = (e.x - rival.x) * rival.mira;
      if (rival.t >= a.inicio && rival.t <= a.inicio + a.activo && delante > -0.4 && delante < a.alcance + 0.2 && Math.abs(dy) < 1.1) {
        this.enjambre = null;
        this.espantados++;
        return;
      }
    }
    if (e.espera > 0 || rival.intocable || d > 0.8) return;
    e.espera = 0.45;
    this.picotazos++;
    if (!rival.relevo) rival.vida = Math.max(1, rival.vida - 1.8); // solas nunca noquean
  }

  private pasoPaquete(p: Paquete) {
    p.t += PASO;
    if (this.estado === 'ko') {
      this.paquete = null;
      return;
    }
    if (p.fase === 'abre') {
      if (p.t > 0.45) this.paquete = null;
      return;
    }
    p.x = Math.max(0.4 - LIMITE, Math.min(LIMITE - 0.4, p.x + p.vx * PASO));
    p.y = Math.max(apoyo(p.x, p.y), p.y - 9 * PASO);
    // Cualquiera la manda de un golpe hacia donde mira.
    for (const l of [this, ...this.enemigos]) {
      if ((l.estado !== 'punetazo' && l.estado !== 'patada') || (p.fase === 'corre' && p.de === l)) continue;
      const a = ATAQUES[l.estado];
      const dx = (p.x - l.x) * l.mira;
      if (l.t < a.inicio || l.t > a.inicio + a.activo || dx < -0.2 || dx > a.alcance + 0.3 || Math.abs(p.y - l.y) > 0.9) continue;
      Object.assign(p, { fase: 'corre', t: 0, vx: l.mira * 11, de: l, lado: l.mira });
      return;
    }
    const porton = p.fase === 'corre' && p.de === this ? this.puertaEn(p.x, p.y + 0.3) : undefined;
    if (porton) Object.assign(p, { vx: -p.vx, de: porton, lado: -p.lado, t: 0 });
    const contra = p.de === this ? this.enemigos : [this];
    const cerca = (l: Luchador, d: number) => !l.intocable && Math.abs(l.x - p.x) < d && Math.abs(l.y - p.y) < 1.3;
    const choca = p.fase === 'corre' && (contra.some((l) => cerca(l, 0.7)) || Math.abs(p.x) >= LIMITE - 0.4 || p.t > 1.3);
    if (!choca && !(p.fase === 'espera' && p.t > ESPERA_PAQUETE)) return;
    const tocados = contra.filter((l) => cerca(l, 1.7));
    if (tocados.length) p.lado = Math.sign(tocados[0].x - p.x) || p.lado;
    Object.assign(p, { fase: 'abre', t: 0, vx: 0 });
    for (const l of tocados) this.golpesPropios.push(l.recibir('patada', p.de, p.x, 0.85));
  }

  private pasoEntrega(e: Entrega) {
    e.t += PASO;
    if (this.estado !== 'poder') {
      this.entrega = null; // algo que no se puede esquivar lo ha sacado del caparazón
      return;
    }
    this.mira = e.dir;
    if (e.t < PREPARA_ENTREGA) return;
    for (const l of this.enemigos) {
      if (e.pegados.includes(l) || l.intocable || Math.abs(l.x - this.x) > 0.85 || Math.abs(l.y - this.y) > 0.95) continue;
      e.pegados.push(l);
      this.golpesPropios.push(l.recibir('patada', this, l.x - e.dir, 0.75));
    }
    if (this.x * e.dir > LIMITE - 0.5) {
      e.pasada++;
      e.dir = -e.dir;
      e.pegados = [];
    }
    if (e.pasada < 3 && e.t < 11) return;
    this.entrega = null;
    this.vx = 0;
    this.cambiar('aturdido');
    this.aturdimiento = 1.1; // mareado: es el momento de pegarle
  }

  private pasoPublico(p: Publico, rival: Luchador) {
    p.t += PASO;
    if (this.estado === 'ko' || rival.estado === 'ko' || p.t > DURA_PUBLICO) {
      this.publico = null;
      return;
    }
    p.foco += (rival.x - p.foco) * 0.12;
    const anda = Math.abs(rival.x - p.antes) > 1.5 * PASO;
    p.antes = rival.x;
    // Aturdido no cuenta como quieto: si no, un tomate llevaría al siguiente.
    p.quieto = anda || rival.estado === 'aturdido' ? 0 : p.quieto + PASO;
    if (p.t > 0.8 && p.quieto > 0.45 && p.t < DURA_PUBLICO - CAE_TOMATE) {
      p.quieto = -0.25;
      p.tomates.push({ x: rival.x, y: rival.y, t: 0 });
    }
    p.tomates = p.tomates.filter((q) => {
      q.t += PASO;
      if (q.t < CAE_TOMATE) return true;
      if (!rival.intocable && Math.abs(rival.x - q.x) < 0.65 && Math.abs(rival.y - q.y) < 1.2) {
        rival.bloqueando = false; // vienen de todas partes: no se pueden bloquear
        p.aciertos++;
        this.golpesPropios.push(rival.recibir('punetazo', this, this.x, 0.75));
      }
      return false;
    });
  }

  private pasoCumbre(c: Cumbre) {
    c.t += PASO;
    c.espera -= PASO;
    this.energia = 100;
    if (this.estado === 'ko' || c.t > DURA_CUMBRE) {
      this.cumbre = null;
      this.energia = 0;
    }
  }

  private pasoPompon(p: Pompon, rival: Luchador) {
    p.t += PASO;
    p.espera -= PASO;
    if (this.estado === 'ko' || rival.estado === 'ko') {
      this.pompon = null;
      return;
    }
    const dx = Math.abs(rival.x - this.x);
    const dy = Math.abs(rival.y - this.y);
    if (p.t > DURA_POMPON) {
      this.pompon = null;
      // Revienta: el estallido alcanza a quien esté cerca.
      if (!rival.intocable && dx < 2.2 && dy < 2) this.golpesPropios.push(rival.recibir('punetazo', this, this.x, 0.6));
    } else if (p.espera <= 0 && !rival.intocable && dx < 1.25 && dy < 1.6) {
      p.espera = 1;
      p.choques++;
      this.golpesPropios.push(rival.recibir('punetazo', this, this.x, 0.5));
    }
  }

  private pasoTendido(p: Tendido, rival: Luchador) {
    p.t += PASO;
    if (p.fase === 'cuelga') {
      // Un golpe cambia el aturdimiento del rival y lo descuelga.
      if (p.t >= COLGADO || rival.estado !== 'aturdido' || rival.aturdimiento !== COLGADO) {
        rival.colgado = 0;
        this.tendido = null;
        return;
      }
      rival.vx = 0;
      rival.vy = GRAVEDAD * PASO + (p.t < 0.35 ? 1.6 : 0);
      p.x = rival.x;
      p.y = rival.y;
      return;
    }
    p.x += p.dir * 11 * PASO;
    if (p.t > 0.6 || Math.abs(p.x) > LIMITE) {
      this.tendido = null;
      return;
    }
    if (rival.intocable || Math.abs(p.x - rival.x) > 0.5 || Math.abs(p.y - rival.y - 1) > 1.05) return;
    if (rival.bloqueando && rival.mira === -p.dir) {
      this.tendido = null;
      return;
    }
    if (!rival.relevo) rival.vida = Math.max(1, rival.vida - 3);
    rival.cambiar('aturdido');
    rival.aturdimiento = rival.colgado = COLGADO;
    Object.assign(p, { fase: 'cuelga', t: 0, x: rival.x, y: rival.y });
  }

  private pasoColada(c: NonNullable<Luchador['colada']>, rival: Luchador) {
    c.t += PASO;
    if (this.estado === 'ko' || rival.estado === 'ko' || c.t > DURA_COLADA) {
      this.colada = null;
      return;
    }
    if (c.tendidas < 5 && c.t > 0.3 + c.tendidas * 0.95) {
      c.tendidas++;
      // Entra por detrás de los dos, para que la vean venir y pase por ambos.
      const detras = Math.min(this.x * c.dir, rival.x * c.dir) - 6;
      c.sabanas.push({ x: Math.max(-LIMITE, detras) * c.dir, toco: false, curo: false, lleva: 0 });
    }
    for (const s of c.sabanas) {
      s.x += c.dir * 8.5 * PASO;
      if (!s.curo && Math.abs(s.x - this.x) < 0.6) {
        s.curo = true;
        this.vida = Math.min(100, this.vida + 2);
        this.tapada = 0.35;
        this.curas++;
      }
      if (!s.toco && !rival.intocable && Math.abs(s.x - rival.x) < 0.6 && rival.y < 0.8) {
        s.toco = true;
        const golpe = rival.recibir('punetazo', this, s.x - c.dir, 0.7);
        this.golpesPropios.push(golpe);
        if (!golpe.bloqueado) s.lleva = 0.45;
      }
      if (s.lleva > 0) {
        s.lleva -= PASO;
        rival.separacion += c.dir * 6 * PASO;
      }
    }
    c.sabanas = c.sabanas.filter((s) => Math.abs(s.x) < LIMITE + 1);
  }

  private pasoAspira(a: { t: number }, rival: Luchador) {
    a.t += PASO;
    if (this.estado !== 'poder' || a.t > 1.1) {
      this.aspira = null;
      if (this.estado === 'poder') this.cambiar('libre');
      return;
    }
    if (a.t < 0.2 || rival.intocable || rival.bloqueando) return;
    const dist = (rival.x - this.x) * this.mira;
    if (dist < -0.2 || dist > ALCANCE_ASPIRADORA || Math.abs(rival.y - this.y) > 1.8) return;
    if (dist > 1.15) {
      // Tira más cuanto más cerca: desde lejos da tiempo a escapar.
      rival.separacion -= this.mira * (7.5 - dist * 0.7) * PASO;
      return;
    }
    this.aspira = null;
    this.cambiar('libre');
    this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.7)); // barrigazo
  }

  private pasoCama(c: Cama, rival: Luchador) {
    c.t += PASO;
    if (this.estado === 'ko' || rival.estado === 'ko') {
      this.cama = null;
      return;
    }
    if (c.fase === 'busca') {
      const d = rival.x - c.x;
      c.x += Math.sign(d) * Math.min(Math.abs(d), 6 * PASO);
      c.y = apoyo(c.x, rival.y);
      if (c.t > 0.9) Object.assign(c, { fase: 'avisa', t: 0 });
    } else if (c.fase === 'avisa') {
      if (c.t > AVISO_CAMA) Object.assign(c, { fase: 'pega', t: 0, pego: false });
    } else {
      if (!c.pego && c.t < 0.12 && !rival.intocable && Math.abs(rival.x - c.x) < 1.25 && Math.abs(rival.y - c.y) < 0.7) {
        c.pego = true;
        this.golpesPropios.push(rival.recibir('patada', this, c.x, 0.7));
      }
      if (c.t > 0.25) {
        c.n++;
        if (c.n >= 3) this.cama = null;
        else Object.assign(c, { fase: 'busca', t: 0 });
      }
    }
    this.x = c.x;
    this.y = c.y + 0.02;
    this.vx = this.vy = this.separacion = 0;
    this.bloqueando = false;
    this.cuerpo.setNextKinematicTranslation({ x: this.x, y: this.y + CENTRO });
  }

  /** Nada puede tocarlo: fuera de combate, transparente o bajo el suelo. */
  get intocable() {
    return this.estado === 'ko' || this.tragado || this.renace > 0 || this.festin !== null || this.hab !== null || this.cama !== null || this.entrega !== null || this.pompon !== null || this.bandada > 0 || this.tapada > 0 || this.transparente > 0;
  }

  /** Le han pegado al aire: devuelve un almohadazo. */
  contraataca(rival: Luchador) {
    this.transparente = 0;
    this.cambiar('punetazo');
    this.haGolpeado = true;
    this.t = ATAQUES.punetazo.inicio;
    return rival.recibir('patada', this, this.x, 0.8);
  }

  /** A cámara lenta se salta un paso de cada tres, pero sin perder ninguna pulsación. */
  retener(orden: Orden) {
    const r = this.retenida ?? ordenVacia();
    for (const k of ['saltar', 'bajar', 'punetazo', 'patada', 'poder', 'ulti'] as const) r[k] ||= orden[k];
    this.retenida = r;
  }

  conRetenida(orden: Orden): Orden {
    const r = this.retenida;
    if (!r) return orden;
    this.retenida = null;
    return {
      ...orden, saltar: orden.saltar || r.saltar, bajar: orden.bajar || r.bajar, punetazo: orden.punetazo || r.punetazo,
      patada: orden.patada || r.patada, poder: orden.poder || r.poder, ulti: orden.ulti || r.ulti,
    };
  }

  private pasoJersey(j: Jersey, rival: Luchador) {
    j.t += PASO;
    j.x += j.dir * 10 * PASO;
    if (j.t > 0.65 || Math.abs(j.x) > LIMITE) {
      this.jersey = null;
      return;
    }
    if (rival.intocable || Math.abs(j.x - rival.x) > 0.55 || Math.abs(j.y - rival.y - 1) > 1.05) return;
    this.jersey = null;
    if (rival.bloqueando && rival.mira === -j.dir) return;
    rival.abrigado = 2;
    if (rival.estado === 'punetazo' || rival.estado === 'patada') rival.cambiar('libre');
    if (!rival.relevo) rival.vida = Math.max(1, rival.vida - 3);
  }

  private pasoMerienda(m: { t: number; servidas: number; galletas: Galleta[] }, rival: Luchador) {
    m.t += PASO;
    if (this.estado === 'ko' || m.t > DURA_MERIENDA) {
      this.merienda = null;
      return;
    }
    if (m.t > m.servidas * 0.6 + 0.2 && m.t < DURA_MERIENDA - 1) {
      // Una para el rival y otra cerca de ella, por turnos.
      const suya = m.servidas % 2 === 0;
      const desvio = Math.sin(m.servidas * 2.4) * (suya ? 0.5 : 1.8);
      const x = Math.max(-LIMITE + 0.6, Math.min(LIMITE - 0.6, (suya ? rival.x : this.x) + desvio));
      m.galletas.push({ x, y: 7.5, suelo: 0 });
      m.servidas++;
    }
    m.galletas = m.galletas.filter((g) => {
      if (g.y > 0.4) g.y -= 8 * PASO;
      else g.suelo += PASO;
      const cerca = (l: Luchador) => Math.abs(l.x - g.x) < 0.75 && Math.abs(g.y - l.y - 0.9) < 0.95;
      if (cerca(this)) {
        this.vida = Math.min(100, this.vida + 3);
        this.mordiscos++;
        return false;
      }
      if (g.suelo === 0 && !rival.intocable && cerca(rival)) {
        this.golpesPropios.push(rival.recibir('punetazo', this, this.x, 0.6));
        return false;
      }
      return g.suelo < 1.2;
    });
  }

  private pasoSello(s: Sello, rival: Luchador) {
    s.t += PASO;
    s.x += s.dir * 12 * PASO;
    if (s.t > 0.6 || Math.abs(s.x) > LIMITE) {
      this.sello = null;
      return;
    }
    if (rival.intocable || Math.abs(s.x - rival.x) > 0.5 || Math.abs(s.y - rival.y - 1) > 1.05) return;
    this.sello = null;
    const golpe = rival.recibir('punetazo', this, this.x, 0.8);
    this.golpesPropios.push(golpe);
    if (golpe.bloqueado) return;
    const robo = Math.min(ROBO, rival.energia);
    rival.energia -= robo;
    this.energia = Math.min(100, this.energia + robo);
    this.robos++;
  }

  private pasoFactura(f: { t: number; deuda: number }, rival: Luchador) {
    f.t += PASO;
    if (this.estado === 'ko') {
      this.factura = null;
      return;
    }
    if (f.t < DURA_FACTURA) return;
    this.factura = null;
    if (f.deuda < 1 || rival.estado === 'ko') return;
    // Se cobra a cualquier distancia y sin bloqueo posible: la defensa era no pegarle.
    rival.bloqueando = false;
    this.golpesPropios.push(rival.recibir('patada', this, this.x, f.deuda / 2 / (ATAQUES.patada.dano * this.ficha.fuerza)));
  }

  private pasoFideo(f: Fideo, rival: Luchador) {
    f.t += PASO;
    f.x += f.dir * 13 * PASO;
    if (f.t > 0.5 || Math.abs(f.x) > LIMITE) {
      this.fideo = null;
      return;
    }
    if (rival.intocable || Math.abs(f.x - rival.x) > 0.45 || Math.abs(rival.y - (f.y - 0.35)) > 0.5) return;
    this.fideo = null;
    if (rival.bloqueando && rival.mira === -f.dir) return;
    rival.enredado = 2;
    if (!rival.relevo) rival.vida = Math.max(1, rival.vida - 4);
  }

  private pasoSopa(s: Sopa, rival: Luchador) {
    s.t += PASO;
    if (this.estado === 'ko' || s.aguante <= 0 || s.t > DURA_SOPA) {
      this.sopa = null;
      return;
    }
    if (Math.abs(this.x - s.x) < 1.3 && Math.abs(this.y - s.y) < 1) this.vida = Math.min(100, this.vida + 2.5 * PASO);

    // Cada ataque del rival cuenta una sola vez contra la olla.
    if (rival.estado === 'punetazo' || rival.estado === 'patada') {
      if (rival.t < s.ultimoGolpe) s.ultimoGolpe = -1;
      const cerca = Math.abs(rival.x - s.x) < 1.6 && Math.abs(rival.y - s.y) < 1.2;
      if (s.ultimoGolpe < 0 && cerca && rival.t >= ATAQUES[rival.estado].inicio) {
        s.aguante--;
        s.ultimoGolpe = rival.t;
      } else if (s.ultimoGolpe >= 0) s.ultimoGolpe = rival.t;
    } else s.ultimoGolpe = -1;

    const cada = 0.95;
    if (Math.floor(s.t / cada) > Math.floor((s.t - PASO) / cada) && s.t < DURA_SOPA - AVISO_RAYO) {
      s.rayos.push({ x: rival.x, y: Math.max(0, rival.enSuelo ? rival.y : 0), t: 0 });
    }
    for (const rayo of s.rayos) {
      rayo.t += PASO;
      if (rayo.t < AVISO_RAYO || rayo.t - PASO >= AVISO_RAYO) continue;
      s.caidos++;
      if (!rival.intocable && Math.abs(rival.x - rayo.x) < 0.75) {
        rival.bloqueando = false;
        this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.55));
      }
    }
    s.rayos = s.rayos.filter((q) => q.t < AVISO_RAYO + 0.18);
  }

  private pasoApagon(a: { t: number; gritado: boolean }, rival: Luchador) {
    a.t += PASO;
    if (this.estado === 'ko' || a.t > 2.2) {
      this.apagon = null;
      return;
    }
    if (a.t < 1.2 || a.gritado) return;
    a.gritado = true;
    if (rival.intocable) return;
    rival.bloqueando = false;
    this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.5));
    if (rival.estado === 'ko') return;
    rival.vx = (Math.sign(rival.x - this.x) || this.mira) * 17;
    rival.alReves = 4;
  }

  private pasoTimon(m: Timon, rival: Luchador) {
    m.t += PASO;
    if (m.fase === 'vuelve') m.dir = Math.sign(this.x - m.x) || 1;
    m.x += m.dir * 11 * PASO;
    if (m.fase === 'vuelve') m.y += (this.y + 1.05 - m.y) * 0.12;
    const toca = Math.abs(m.x - rival.x) < 0.7 && Math.abs(m.y - rival.y - 1) < 1.1;
    if (toca && !m.pego && !rival.intocable) {
      m.pego = true;
      // El golpe llega desde donde viene el timón: a la vuelta pilla por la espalda.
      this.golpesPropios.push(rival.recibir('punetazo', this, rival.x - m.dir, 0.9));
    }
    if (m.fase === 'va' && (m.t > 0.5 || Math.abs(m.x) > LIMITE - 0.4)) Object.assign(m, { fase: 'vuelve', pego: false });
    else if (m.fase === 'vuelve' && (Math.abs(m.x - this.x) < 0.5 || m.t > 2.5)) this.timon = null;
  }

  private pasoOnda(o: Onda, rival: Luchador) {
    o.t += PASO;
    if (o.t < 0) {
      if (this.estado !== 'poder') this.onda = null; // la interrumpieron antes de sonar
      return;
    }
    const radio = o.t * VELOCIDAD_ONDA;
    const dist = Math.abs(rival.x - o.x);
    if (!o.gastada && radio >= dist && dist <= ALCANCE_ONDA && Math.abs(rival.y - o.y) < 1.3 && !rival.intocable) {
      o.gastada = true;
      this.golpesPropios.push(rival.recibir('patada', this, o.x, 0.9 - (dist / ALCANCE_ONDA) * 0.6));
    }
    if (radio > ALCANCE_ONDA) this.onda = null;
  }

  private pasoCampanadas(c: { t: number; toque: number }, rival: Luchador) {
    if (this.estado === 'ko') {
      this.campanadas = null;
      return;
    }
    c.t += PASO;
    if (c.toque < TOQUES.length && c.t >= TOQUES[c.toque]) {
      c.toque++;
      // Solo se libra quien esté en el aire: bloquear no sirve.
      if (rival.enSuelo && !rival.intocable) {
        rival.bloqueando = false;
        this.golpesPropios.push(rival.recibir('patada', this, this.x, 0.4));
        this.vida = Math.min(100, this.vida + 3);
      }
    }
    if (c.t > TOQUES[TOQUES.length - 1] + 0.5) this.campanadas = null;
  }

  private pasoEspectro(e: Espectro, rival: Luchador) {
    e.t += PASO;
    const alcanzable = !rival.intocable && Math.abs(rival.y - e.y) < 0.6;
    if (e.fase === 'golpea') {
      if (e.t >= 0.2 && e.t - PASO < 0.2 && alcanzable && Math.abs(rival.x - e.x) < 1.5) {
        this.golpesPropios.push(rival.recibir('punetazo', this, e.x));
      }
      if (e.t > 0.5) this.espectro = null;
      return;
    }
    e.x += e.dir * 11 * PASO;
    if ((e.x - rival.x) * e.dir >= 0.75 || Math.abs(e.x) > LIMITE - 0.3) {
      // Ha pasado por debajo: sale a su espalda, salvo que el rival esté saltando.
      if (alcanzable && Math.abs(e.x - rival.x) < 1.2) Object.assign(e, { fase: 'golpea', t: 0 });
      else this.espectro = null;
    } else if (e.t > 1.3) this.espectro = null;
  }

  private lanzarBurbuja() {
    this.energia -= COSTE_PODER;
    this.cambiar('poder');
    this.burbuja = { x: this.x + this.mira * 0.8, y: this.y + 1.05, vx: this.mira * 7, fase: 'vuela', t: 0 };
  }

  private pasoBurbuja(b: Burbuja, rival: Luchador) {
    b.t += PASO;
    if (b.fase === 'atrapa') {
      // Un golpe cambia el aturdimiento del rival: la burbuja estalla y lo suelta.
      if (b.t >= ATRAPADO || rival.estado !== 'aturdido' || rival.aturdimiento !== ATRAPADO) {
        this.burbuja = null;
        return;
      }
      rival.vx = 0;
      rival.vy = GRAVEDAD * PASO + (b.t < 0.6 ? 1.3 : 0);
      b.x = rival.x;
      b.y = rival.y + 1;
      return;
    }
    if (!b.vuelta && this.puertaEn(b.x, b.y)) Object.assign(b, { vx: -b.vx, t: 0, vuelta: true });
    b.x += b.vx * PASO;
    const dx = b.x - rival.x;
    if (Math.abs(b.x) > LIMITE || b.t > 1.6) {
      this.burbuja = null;
      return;
    }
    // Se puede reventar de un puñetazo o una patada bien medidos.
    if (rival.estado === 'punetazo' || rival.estado === 'patada') {
      const a = ATAQUES[rival.estado];
      const activo = rival.t >= a.inicio && rival.t <= a.inicio + a.activo;
      if (activo && dx * rival.mira > 0 && Math.abs(dx) < a.alcance + 0.4 && Math.abs(b.y - rival.y - 1) < 1) {
        this.burbuja = null;
        return;
      }
    }
    if (rival.intocable || Math.abs(dx) > 0.7 || Math.abs(b.y - rival.y - 1) > 1.1) return;
    if (rival.bloqueando && rival.mira === -Math.sign(b.vx)) {
      rival.guardia = Math.max(0, rival.guardia - 15);
      this.burbuja = null;
      return;
    }
    if (!rival.relevo) rival.vida = Math.max(1, rival.vida - 4); // la burbuja sola nunca noquea
    rival.cambiar('aturdido');
    rival.aturdimiento = ATRAPADO;
    Object.assign(b, { fase: 'atrapa', t: 0, x: rival.x, y: rival.y + 1 });
  }

  private lanzarGancho(arriba: boolean) {
    if (this.cumbre) this.cumbre.espera = 1.25;
    else this.energia -= COSTE_PODER;
    this.cambiar('poder');
    const gancho: Gancho = { x: this.x + this.mira * 0.5, y: this.y + ALTURA_MANO, fase: 'ida', t: 0 };
    if (arriba) {
      const cercana = PLATAFORMAS
        .map((p) => {
          // Se engancha al borde más cercano: la cuerda sube por fuera y luego lo mete encima.
          const lado = Math.sign(this.x - p.x) || 1;
          return { x: p.x + lado * (p.ancho / 2 + RADIO + 0.15), y: p.y, luego: p.x + lado * (p.ancho / 2 - 0.5) };
        })
        .filter((p) => p.y > this.y + 0.5 && Math.abs(p.x) < LIMITE - RADIO && Math.hypot(p.x - this.x, p.y - this.y) <= ALCANCE_GANCHO)
        .sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
      if (cercana) Object.assign(gancho, cercana, { fase: 'sube' });
    }
    this.gancho = gancho;
  }

  private pasoGancho(rival: Luchador) {
    const g = this.gancho;
    if (!g) return this.cambiar('libre');
    g.t += PASO;
    if (g.fase === 'ida') {
      g.x += this.mira * 22 * PASO;
      const toca = Math.abs(g.x - rival.x) < 0.45 && Math.abs(g.y - (rival.y + 1)) < 0.95 && !rival.intocable;
      if (toca && rival.bloqueando && rival.mira === -this.mira) {
        Object.assign(g, { fase: 'vuelta', t: 0 });
      } else if (toca) {
        rival.cambiar('aturdido');
        rival.aturdimiento = 0.8;
        if (this.cumbre) this.vida = Math.min(100, this.vida + 3);
        Object.assign(g, { fase: 'atrae', t: 0 });
      } else if (Math.abs(g.x - this.x) > ALCANCE_GANCHO) {
        Object.assign(g, { fase: 'vuelta', t: 0 });
      }
    } else if (g.fase === 'atrae') {
      g.x = rival.x;
      g.y = rival.y + 1;
      if (Math.abs(rival.x - this.x) < 1.25 || g.t > 0.6) {
        rival.vx = 0;
        this.cambiar('patada');
        this.t = 0.08; // la patada sale casi encadenada
      } else rival.vx = -this.mira * 16;
    } else if (g.fase === 'sube') {
      const llega = Math.hypot(g.x - this.x, g.y + 0.3 - this.y) < 0.35;
      if (llega && g.luego !== undefined) {
        g.x = g.luego;
        g.luego = undefined;
      } else if (llega || g.t > 1.1) {
        this.vx = 0;
        this.vy = 0;
        this.cambiar('libre');
      }
    } else {
      // Fallar deja vendido un momento mientras se recoge la cuerda.
      g.x += (this.x + this.mira * 0.5 - g.x) * 0.2;
      if (g.t > 0.3) this.cambiar('libre');
    }
  }

  /** Cada acierto rompe las notas más viejas: ese daño ya no llega nunca. */
  romperNotas(tipo: TipoAtaque) {
    if (!this.notas.length) return;
    let borra = ROMPE[tipo];
    for (const q of this.notas) {
      const quita = Math.min(borra, q.quita);
      q.quita -= quita;
      borra -= quita;
    }
    this.notas = this.notas.filter((q) => q.quita > 0.1);
    this.rotas++;
  }

  recibir(tipo: TipoAtaque, atacante: Luchador, origenX = atacante.x, factor = 1): Golpe {
    const a = ATAQUES[tipo];
    const direccion = Math.sign(this.x - origenX) || atacante.mira;
    const cuenta = this.pausado > 0 ? atacante.plazo?.deudas.find((d) => d.e === this) : undefined;
    if (cuenta) {
      // Con el tiempo parado no le pasa nada… todavía.
      cuenta.suma += a.dano * atacante.ficha.fuerza * factor;
      cuenta.n++;
      if (!atacante.deMascota) atacante.romperNotas(tipo);
      return { victima: this, autor: atacante, x: this.x - direccion * 0.3, y: this.y + 1.2, direccion, bloqueado: false, tipo, ko: false };
    }
    if (atacante.truco?.apunta(this, a.dano * atacante.ficha.fuerza * factor)) return { victima: this, autor: atacante, x: this.x - direccion * 0.3, y: this.y + 1.2, direccion, bloqueado: false, tipo, ko: false };
    if (this.pompon) {
      // La pompa se lleva el golpe.
      if (--this.pompon.aguante <= 0) this.pompon = null;
      return { victima: this, autor: atacante, x: this.x - direccion, y: this.y + 1, direccion, bloqueado: true, tipo, ko: false };
    }
    if (this.ficha.suerte && !atacante.cobrando && Math.random() < this.ficha.suerte) {
      // Justo se agacha a atarse la zapatilla.
      this.agachado = 0.45;
      this.esquivas++;
      this.gritar('¡Qué suerte!');
      return { victima: this, autor: atacante, x: this.x - direccion * 0.4, y: this.y + 1.7, direccion, bloqueado: true, tipo, ko: false };
    }
    if (this.ficha.escudo && !atacante.cobrando && this.sinEscudo <= 0) {
      this.sinEscudo = this.ficha.escudo;
      this.gritar('¡Tenía escudo!');
      return { victima: this, autor: atacante, x: this.x - direccion * 0.4, y: this.y + 1, direccion, bloqueado: true, tipo, ko: false };
    }
    const bloqueado = this.bloqueando && this.mira === -direccion;
    // Hecho un gigante solo le duele de más por la espalda.
    const espalda = this.gigante && this.mira === direccion ? 1.35 : 1;
    // El dedo da siempre, así que de lejos hace menos y no corta lo que esté haciendo el rival.
    const deLejos = atacante.tiro?.t === 0 && tipo === 'punetazo' && Math.abs(atacante.x - this.x) > 1.5;
    if (deLejos) factor *= DEDO_LEJOS;
    // Pegar a quien está en pausa es gratis, así que duele menos.
    const propio = atacante.truco && !atacante.truco.interno && !atacante.deMascota ? atacante.truco : null;
    if (propio && !bloqueado) factor *= propio.potencia(this, tipo);
    if (atacante.encogido > 0) factor *= 0.5;
    factor *= 1 - 0.12 * atacante.dobleces;
    if (this.encogido > 0) factor *= 1.35;
    const dano = a.dano * atacante.ficha.fuerza * factor * espalda * (this.pausado > 0 ? 0.55 : 1);
    if (this.ficha.poder) this.energia = Math.min(100, this.energia + dano * 0.6);
    if (atacante.ficha.poder) atacante.energia = Math.min(100, atacante.energia + dano);
    let quita = (dano * (bloqueado ? (this.ficha.perfil ? 0.03 : 0.12) : 1)) / (this.ficha.aguante ?? 1);
    if (this.truco) quita = this.truco.aguanta(quita, atacante);
    if (atacante.ficha.estampa && !atacante.deMascota && tipo === 'punetazo' && !bloqueado) this.sellado = 1.5;
    if (this.relevo) {
      this.relevo.aguante -= quita;
      if (this.relevo.aguante <= 0) this.relevo = null;
    } else if (this.ficha.aplaza) this.notas.push({ t: 0, quita }); // ya si eso, luego
    else this.vida = Math.max(this.entrena ? 1 : 0, this.vida - quita);
    if (!bloqueado && !atacante.deMascota) atacante.romperNotas(tipo);
    this.descanso = 0;
    if (this.ficha.poder === 'novale') this.heridas.push({ t: 0, quita });
    this.vx = direccion * a.empuje * (this.gigante ? 0.2 : bloqueado ? 0.7 : 1);
    if (this.factura) this.factura.deuda += quita;
    if (bloqueado) this.guardia -= dano * (this.ficha.perfil ? 1.5 : 2.6);
    const ko = this.vida <= 0;
    if (ko && this.ficha.continuar && !this.continuado) {
      // «¿Continuar?»: cae, pero se levanta con un tercio de la vida.
      this.continuado = true;
      this.soltarTodo();
      this.cambiar('aturdido');
      this.renace = DURA_RENACE;
      this.colocar(this.x, apoyo(this.x, this.y) + 0.02);
      return { victima: this, autor: atacante, x: this.x, y: this.y + 1, direccion, bloqueado: false, tipo, ko: false };
    }
    if (ko && this.truco?.revive()) return { victima: this, autor: atacante, x: this.x, y: this.y + 1, direccion, bloqueado: false, tipo, ko: false };
    if (ko) {
      this.cambiar('ko');
      this.vy = 6;
      this.vx = direccion * 6;
    } else if (deLejos && !bloqueado) {
      this.vx = 0;
    } else if (this.gigante) {
      this.guardia = Math.max(20, this.guardia); // ni se inmuta
    } else if (!bloqueado || this.guardia <= 0) {
      // Aguantar siempre bloqueando acaba rompiendo la guardia.
      this.aturdimiento = bloqueado ? 0.8 : a.aturde * (this.ficha.perfil ? 0.7 : 1);
      if (bloqueado) this.guardia = 60;
      this.cambiar('aturdido');
      if (tipo === 'patada' && !bloqueado) this.vy = 4;
      if (atacante.ficha.empujon && !atacante.deMascota && !bloqueado && !(atacante.ficha.dedo && tipo === 'punetazo')) {
        this.vx *= atacante.ficha.empujon;
        this.vy = 6;
        this.aturdimiento += 0.18;
      }
    }
    if (propio && !bloqueado && !ko) propio.acierta(this, tipo);
    return { victima: this, autor: atacante, x: this.x - direccion * 0.3, y: this.y + (tipo === 'patada' ? 1 : 1.35), direccion, bloqueado, tipo, ko };
  }
}

export class Combate {
  /** Pares: el equipo de la izquierda. Impares: el de la derecha. */
  readonly luchadores: Luchador[];
  private mundo: RAPIER.World;
  private tic = 0;

  /** Hay que haber llamado antes a `RAPIER.init()`. */
  constructor(fichaA: Personaje, fichaB: Personaje, mapa: Mapa = MAPAS[0], parejas: Personaje[] = []) {
    LIMITE = mapa.limite;
    PLATAFORMAS = mapa.plataformas;
    TABLERO = mapa.tablero;
    partidas.clear();
    choquesPlataforma = new Map();
    this.mundo = new RAPIER.World({ x: 0, y: 0 });
    this.mundo.timestep = PASO;
    const caja = (x: number, y: number, mx: number, my: number) =>
      this.mundo.createCollider(RAPIER.ColliderDesc.cuboid(mx, my).setTranslation(x, y));
    caja(0, -1, LIMITE + 3, 1);
    caja(-LIMITE - 1, 10, 1, 20);
    caja(LIMITE + 1, 10, 1, 20);
    for (const p of PLATAFORMAS) {
      choquesPlataforma.set(p, caja(p.x, p.y - GROSOR / 2, p.ancho / 2, GROSOR / 2));
    }
    const control = this.mundo.createCharacterController(0.01);
    const choques = new Set<number>();
    this.luchadores = [fichaA, fichaB, ...parejas].map((f, i) =>
      new Luchador(f, this.mundo, control, (i % 2 ? 1 : -1) * (i < 2 ? 3 : 5), choques));
    this.luchadores.forEach((l, i) => {
      l.enemigos = this.luchadores.filter((_, j) => i % 2 !== j % 2);
      l.objetivo = l.enemigos[i >> 1] ?? l.enemigos[0];
    });
    this.mundo.step(); // para que las consultas de colisión vean ya el escenario
  }

  reiniciar() {
    recomponerPlataformas();
    this.luchadores.forEach((l) => l.reiniciar());
    this.luchadores.forEach((l) => l.mascota?.colocarse());
    this.mundo.step();
  }

  /** Se enfrenta al enemigo en pie más cercano; no cambia a mitad de un poder. */
  private apuntar(l: Luchador) {
    const ocupado = l.estado === 'poder' || l.gancho || l.burbuja || l.tendido || l.cama || l.aspira || l.colada || l.aro
      || l.timon || l.espectro || l.campanadas || l.apagon || l.publico || l.enjambre || l.hab || l.volteo || l.festin || l.creditos || l.zapatilla || l.martes || l.volado || l.plazo || l.bolota || l.truco?.ocupado;
    if (ocupado && l.objetivo.estado !== 'ko') return;
    const lejos = (e: Luchador) => (Math.abs(e.x - l.x) + Math.abs(e.y - l.y) * 1.5) * (e === l.objetivo ? 0.75 : 1);
    const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
    if (vivos.length) l.objetivo = vivos.reduce((m, e) => (lejos(e) < lejos(m) ? e : m));
  }

  /** Todo va hacia atrás menos la vida del rival; al llegar salen tres ecos. */
  private pasoRebobinar(l: Luchador) {
    const k = Math.min(1, (l.rebobina!.t += PASO) / DURA_REBOBINAR);
    const vuelven = this.luchadores.filter((m) => m.historia.length && m.estado !== 'ko' && !m.hab && !m.tragado && !m.renace && !m.festin && !m.cama && !m.entrega && !m.pompon && !m.relevo);
    for (const m of vuelven) m.volverA(m.historia[Math.floor((1 - k) * (m.historia.length - 1))]);
    this.mundo.step();
    if (k < 1) return [];
    l.vida = Math.max(l.vida, l.historia[0]?.vida ?? 0);
    for (const m of vuelven) m.cambiar('libre');
    l.alReves = l.enredado = l.abrigado = l.sellado = 0;
    this.luchadores.forEach((m) => { m.historia = []; });
    l.olvidarCintas();
    const vivos = l.enemigos.filter((e) => e.estado !== 'ko');
    l.patadas = [0, 1, 2].flatMap((n) => {
      const a = vivos[n % vivos.length];
      return a ? [{ a, lado: n % 2 ? -1 : 1, x: a.x, y: a.y, t: -0.1 - n * 0.38, pego: false }] : [];
    });
    return [];
  }

  /** Tres segundos para elegir, uno para verlo y el golpe. */
  private pasoDuelo(d: Duelo, ordenes: Orden[]): Golpe[] {
    const { de, contra } = d;
    const fin = () => { de.duelo = contra.duelo = null; };
    if (de.estado === 'ko' || contra.estado === 'ko') {
      fin();
      return [];
    }
    d.t += PASO;
    if (d.t < ELIGE_DUELO) {
      [de, contra].forEach((l, k) => {
        const o = ordenes[this.luchadores.indexOf(l)];
        if (o.punetazo) d.manos[k] = 0;
        else if (o.patada) d.manos[k] = 1;
        else if (o.bloquear && !d.bloqueaba[k]) d.manos[k] = 2;
        d.bloqueaba[k] = o.bloquear;
      });
      return [];
    }
    if (!d.resultado) {
      const [a, b] = d.manos;
      // Quien no elige, pierde.
      if (a === b) d.resultado = 'empate';
      else if (b === null || (a !== null && (a + 1) % 3 === b)) d.resultado = 'gana';
      else d.resultado = 'pierde';
    }
    if (d.t < FIN_DUELO) return [];
    fin();
    de.bloqueando = contra.bloqueando = false;
    if (d.resultado === 'gana') return [contra.recibir('patada', de, de.x, 2.1)];
    // En el entrenamiento nadie hace daño al alumno.
    if (d.resultado === 'empate' && contra.entrena === 'muneco') return [contra.recibir('punetazo', de, de.x, 0.9)];
    if (d.resultado === 'empate') return [contra.recibir('punetazo', de, de.x, 0.9), de.recibir('punetazo', contra, contra.x, 0.9)];
    de.cambiar('aturdido');
    de.aturdimiento = 2.3;
    return [];
  }

  paso(ordenes: Orden[]): Golpe[] {
    const todos = this.luchadores;
    const duelo = todos.find((l) => l.duelo)?.duelo;
    if (duelo) return this.pasoDuelo(duelo, ordenes);
    const rebobina = todos.find((l) => l.rebobina);
    if (rebobina) return this.pasoRebobinar(rebobina);
    for (const a of todos) for (const b of a.enemigos) {
      if (todos.indexOf(a) > todos.indexOf(b)) continue; // cada pareja, una vez
      const dx = b.x - a.x;
      if (Math.abs(dx) < 0.8 && Math.abs(b.y - a.y) < 1.6 && !a.truco?.seDesliza && !b.truco?.seDesliza && !a.tragado && !b.tragado && !a.hab && !b.hab && !a.cama && !b.cama && !a.entrega && !b.entrega && a.estado !== 'ko' && b.estado !== 'ko') {
        const empuje = (0.8 - Math.abs(dx)) * 0.25 * (Math.sign(dx) || 1);
        a.separacion -= empuje;
        b.separacion += empuje;
      }
    }
    const muertos = todos.filter((l) => l.vida <= 0 && l.renace <= 0);
    this.tic++;
    if (todos.length > 2) todos.forEach((l) => this.apuntar(l));
    todos.forEach((l, i) => this.mover(l, ordenes[i]));
    for (const l of todos) if (l.ficha.comilona) l.comerProyectiles();
    this.mundo.step();

    // Se decide quién acierta antes de aplicar daño, para permitir golpes simultáneos.
    const aciertos = todos.map((de) => {
      for (const a of [de.objetivo, ...de.enemigos.filter((e) => e !== de.objetivo)]) {
        const tipo = this.acierta(de, a);
        if (tipo) return { de, a, tipo };
      }
      return null;
    });
    const golpes = todos.flatMap((l) => l.golpesPropios.splice(0));
    for (const h of aciertos) {
      if (h) golpes.push(h.a.transparente > 0 ? h.a.contraataca(h.de) : h.a.recibir(h.tipo, h.de, h.de.x, h.tipo === 'punetazo' && h.de.ficha.dobleCorte ? 0.62 : 1));
    }
    for (const l of todos) {
      const g = l.mascota?.paso();
      if (g) golpes.push(g);
    }
    // Una cura o un contraataque a destiempo no levanta a quien ya había caído.
    for (const l of muertos) {
      l.vida = 0;
      if (l.estado !== 'ko') l.cambiar('ko');
    }
    const recordar = todos.some((l) => l.ficha.ulti === 'rebobinar');
    for (const l of todos) if (recordar || l.cinta) l.apuntarMarco(recordar);
    return golpes;
  }

  private mover(l: Luchador, orden: Orden) {
    if (l.enemigos.some((e) => e.merienda) && this.tic % 3 === 0) l.retener(orden);
    else l.paso(l.conRetenida(orden), l.objetivo);
  }

  private acierta(de: Luchador, a: Luchador): TipoAtaque | null {
    if ((de.estado !== 'punetazo' && de.estado !== 'patada') || de.haGolpeado || a.estado === 'ko' || a.tragado || a.renace > 0 || a.festin || a.hab || a.cama || a.entrega || a.bandada > 0 || a.tapada > 0) return null;
    const at = ATAQUES[de.estado];
    if (de.ficha.reloj && de.estado === 'patada') {
      // No pega con el pie: le tira el reloj encima, esté donde esté.
      if (de.t < at.inicio * 0.6 || a !== de.objetivo) return null;
      de.haGolpeado = true;
      de.tirarReloj(a);
      return null;
    }
    if (de.ficha.canica && de.estado === 'patada') {
      if (de.t < at.inicio || a !== de.objetivo) return null;
      de.haGolpeado = true;
      de.soltarCanica();
      return null;
    }
    if (de.ficha.dedo && de.estado === 'punetazo') {
      // ¡Pium! Da igual lo lejos o lo alto que esté.
      if (de.t < at.inicio || a !== de.objetivo || a.intocable) return null;
      de.haGolpeado = true;
      de.tiros++;
      de.tiro = { x: a.x, y: a.y + 1.15, t: 0 };
      de.gritar(de.tiros % 3 ? '¡Pium!' : '¡Te di!');
      return 'punetazo';
    }
    // Dos cortes: el segundo sale un poco después y puede acertar aunque el primero falle.
    const doble = de.estado === 'punetazo' && de.ficha.dobleCorte;
    const segundo = doble && de.t >= SEGUNDO_CORTE;
    const inicio = segundo ? SEGUNDO_CORTE : at.inicio;
    if (de.t < inicio || de.t > inicio + at.activo || (doble && de.cortes > Number(segundo))) return null;
    const dx = (a.x - de.x) * de.mira;
    if (dx < -0.2 || dx > at.alcance * ((de.estado === 'patada' ? de.ficha.punoCera : undefined) ?? de.ficha.muelles ?? de.ficha.latigo ?? de.ficha.alcance ?? 1) * (de.gigante ? 1.35 : 1) || Math.abs(a.y - de.y) > 1.3) return null;
    if (doble) de.cortes = segundo ? 2 : 1;
    else de.haGolpeado = true;
    return de.estado;
  }

  liberar() {
    this.mundo.free();
  }
}
