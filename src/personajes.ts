/**
 * Fichas de los personajes. Para añadir o cambiar uno basta con editar esta lista:
 * el muñeco 3D, los menús y el juego se construyen a partir de aquí.
 */
import type { IdTruco } from './trucos';

import { FICHAS } from './elenco';
import type { Receta } from './mezcla';

export interface Personaje {
  id: string;
  nombre: string;
  lema: string;
  aspecto: {
    piel: number;
    pelo: number;
    peinado: 'corto' | 'largo' | 'llama' | 'erizo' | 'coleta' | 'mono' | 'rizos' | 'pompas' | 'melena' | 'trenza' | 'corales' | 'vela' | 'nube' | 'viento' | 'carpas' | 'cinta' | 'mechon' | 'ingravido' | 'calvo';
    /** Puerta a la espalda, llaves al cinto y chaqueta de botones. */
    puerta?: { madera: number; luz: number };
    /** Casete en el pecho, cascos al cuello y líneas de luz; el valor es el color de la luz. */
    casete?: number;
    /** Cubre toda la cabeza: con un visor de lado a lado o con gafas redondas y antenas. */
    mascara?: { tipo: 'visor' | 'insecto'; color: number; lentes: number };
    /** Lo que le brilla alrededor a Ciro: 0 oro, 1 sombra, 2 luz, 3 estrellas, 4 fuego, 5 hielo, 6 arcoíris. */
    aura?: number;
    /** Colores de quien sale del taller de piezas. */
    tinte?: number[];
    torso: number;
    /** Franja central del pecho: camiseta, piel si va abierto, etc. */
    camiseta?: number;
    /** Brazos; si faltan, son del color del torso. */
    mangas?: number;
    antebrazos?: number;
    munequeras?: number;
    guantes?: number;
    cinturon?: number;
    pantalon: number;
    espinillas?: number;
    falda?: number;
    botas: number;
    cinta?: number;
    /** Gafas de ventisca subidas a la frente. */
    gafasFrente?: { montura: number; lentes: number };
    capucha?: number;
    ojos?: number;
    /** Media luna pintada en la mejilla. */
    luna?: number;
    /** Faldón largo, abierto por delante; el valor es el color del forro. */
    gabardina?: number;
    puntas?: number;
    pecas?: boolean;
    /** Ojos enormes y boca temblorosa. */
    miedoso?: boolean;
    rayas?: number;
    /** Cabeza especial en lugar de cara humana. */
    animal?: 'mapache' | 'tetera' | 'monstruo' | 'caracol' | 'oso' | 'tijera' | 'piedra' | 'papel' | 'maquina' | 'punto';
    /** Ropa y peinado especiales, en trajes.ts; `claro` y `oscuro` son sus dos colores. */
    traje?: { claro: number; oscuro: number };
    /** Pelo de notas adhesivas, sudadera enorme y despertador a la espalda, de ese color. */
    despertador?: number;
    /** Trébol en la cabeza, gafas torcidas y cordón suelto. */
    trebol?: number;
    /** Gato que va detrás. */
    gato?: number;
    /** Corona de cartón, cera en la oreja, colador en el brazo y medalla; con `gorro`, la corona es un gorro de fiesta con confeti. */
    corona?: number;
    gorro?: boolean;
    /** Toalla atada al cuello: color y rayas. */
    toalla?: [number, number];
    /** Una bota de cada color. */
    botasDos?: [number, number];
    /** Agujero negro de compañía, atado con un cordel; el valor es el color de su anillo. */
    miga?: number;
    /** Lágrima pintada bajo un ojo, con sonrisa de función. */
    lagrima?: number;
    /** Rayas verticales del pantalón. */
    rayasPantalon?: number;
    /** Pinza de tender en la nariz y más pinzas en el cinturón. */
    pinzaNariz?: number;
    /** Parches de colores sobre el vestido. */
    retales?: number[];
    /** Una media de cada color: derecha e izquierda. */
    medias?: [number, number];
    /** Lunas estampadas en el pantalón. */
    lunas?: number;
    /** Escala de todo el muñeco; no cambia las colisiones. */
    tamano?: number;
    /** Cuadros y pompón sobre el calzado. */
    zapatillas?: number;
    pajarita?: number;
    /** Rayas del pantalón de cuadros. */
    cuadros?: number;
    mofletes?: number;
    tirita?: number;
    botones?: number;
    /** Peto con un tirante suelto. */
    peto?: number;
    /** Sombrero de colmena de paja. */
    colmena?: number;
    delantal?: number;
    /** Cucharón gigante en la mano derecha. */
    cucharon?: number;
    bufanda?: number;
    /** Cola de humo en lugar de piernas; `zapatilla` va en la punta. */
    cola?: { color: number; zapatilla: number };
    /** Farol encendido en el cinturón. */
    farol?: number;
    /** Percebes pegados a las botas. */
    percebes?: number;
    rodilleras?: number;
    emblema?: { tipo: 'rayo' | 'estrella' | 'discos'; color: number };
    barba?: boolean;
    capa?: number;
    espalda?: { tipo: 'tambor' | 'mochila' | 'cometa' | 'cuerda' | 'bombona' | 'aro' | 'campana' | 'timon' | 'almohada' | 'olla' | 'caja' | 'mecedora' | 'cesto' | 'fuego' | 'buzon' | 'tarro'; color: number; detalle: number };
    /** 1 = normal. Ensancha el cuerpo sin cambiar las colisiones. */
    corpulencia: number;
  };
  /** Multiplicadores alrededor de 1. */
  velocidad: number;
  fuerza: number;
  salto: number;
  dobleSalto?: boolean;
  /** Cuántas pompas puede pisar en el aire antes de volver a tocar suelo. */
  escalera?: number;
  poder?: 'gancho' | 'burbuja' | 'sombra' | 'onda' | 'timon' | 'susto' | 'fideo' | 'sello' | 'jersey' | 'aspiradora' | 'tendido' | 'aro' | 'paquete' | 'enjambre' | 'cambio' | 'producto' | 'eco' | 'puerta' | 'voltear' | 'pausa' | 'novale' | 'volado' | 'endosar' | 'truco';
  /** Los del 24 al 30: poder, segundo salto, ulti y ventaja van en trucos.ts. */
  truco?: IdTruco;
  /** Del 13 al 100: qué mezcla de poder, salto, ulti y rareza lleva. */
  receta?: Receta;
  /** Del 13 al 100: las piezas de su cuerpo y de lo que tira. */
  montaje?: { miembros: string; cuerpo: string[]; objetos: [string[], string[]] };
  /** El segundo salto se cuelga de un trapecio y sale lanzada. */
  trapecio?: boolean;
  /** Al flotar avanza más deprisa, colgada de una sábana. */
  planea?: boolean;
  /** Pega con una toalla mojada: multiplica el alcance. */
  latigo?: number;
  /** Tras el segundo salto cae de culo y el suelo tiembla. */
  culetazo?: boolean;
  /** El segundo salto la deja suspendida un momento. */
  ventiladores?: boolean;
  /** Brazos con muelle: multiplica el alcance de los golpes. */
  muelles?: number;
  /** Flota colgado de un paraguas. */
  paraguas?: boolean;
  /** El segundo salto suelta vapor que quema a quien esté debajo. */
  vapor?: boolean;
  /** El segundo salto es un brinco hacia atrás. */
  brinco?: boolean;
  /** Pide perdón cada vez que acierta. */
  disculpas?: boolean;
  /** El segundo salto lo deja flotando hasta tocar suelo. */
  flota?: boolean;
  /** El segundo salto lo da girando dentro del caparazón. */
  peonza?: boolean;
  /** Rotísimo a propósito: nivel desde el que sale de rival y por cuánto multiplica las monedas ganarle. */
  jefe?: { nivel: number; veces: number };
  /** El daño no le llega hasta unos segundos después, y acertando lo borra. Su segundo salto es una siesta. */
  aplaza?: boolean;
  /** Solo lo lleva quien juega: nunca sale de rival. */
  solo?: boolean;
  /** Probabilidad de que un golpe le pase por encima. */
  suerte?: number;
  /** En vez de dar patadas se le escapa una canica que acaba dando al rival. */
  canica?: boolean;
  /** El segundo salto lo hace una bandada de palomas, y mientras no le dan. */
  palomas?: boolean;
  /** Señala con el dedo y da desde cualquier distancia. */
  dedo?: boolean;
  /** La patada es un puño gigante dibujado: hasta dónde llega. */
  punoCera?: number;
  /** El segundo salto convierte el suelo en lava. */
  lava?: boolean;
  /** Cada tantos segundos, un golpe no le hace nada. */
  escudo?: number;
  /** Multiplica lo lejos que manda al rival con cada golpe. */
  empujon?: number;
  /** Tras el segundo salto vuela mientras se mantenga pulsado arriba. */
  vuela?: boolean;
  /** Se come lo que le lancen, y eso lo cura. */
  comilona?: boolean;
  /** El segundo salto lo borra y aparece detrás del rival. */
  borrado?: boolean;
  /** La patada deja caer los números del reloj encima del rival. */
  reloj?: boolean;
  /** La primera vez que cae en cada ronda, se levanta. */
  continuar?: boolean;
  /** El segundo salto entra por una puerta y sale por otra más arriba. */
  umbral?: boolean;
  /** En el segundo salto su eco lo lanza desde abajo. */
  aupa?: boolean;
  /** El segundo salto va a chorro de refresco. */
  chorro?: boolean;
  /** Da las gracias por cada golpe. */
  gracias?: boolean;
  /** Varios luchadores en uno: comparten vida y se relevan en este orden. */
  formas?: Personaje[];
  /** Nombre de cada uno dentro del grupo. */
  apodo?: string;
  /** El puñetazo son dos cortes seguidos. */
  dobleCorte?: boolean;
  /** El segundo salto es una voltereta hacia delante que corta. */
  voltereta?: boolean;
  /** Con el culetazo cae a plomo. */
  plomo?: boolean;
  /** Multiplica el alcance de los golpes. */
  alcance?: number;
  /** Bloquea de perfil: casi no le entra daño. Y se tambalea menos. */
  perfil?: boolean;
  /** En el segundo salto las abejas lo suben un poco más. */
  abejas?: boolean;
  /** La patada se da resbalando sobre baba. */
  resbala?: boolean;
  /** Cada puñetazo deja la marca de un sello. */
  estampa?: boolean;
  /** Divide el daño que recibe. */
  aguante?: number;
  /** S en el aire: cae en picado. */
  picado?: boolean;
  /** El segundo salto es un salto de humo. */
  humo?: boolean;
  /** Con poca vida y una vez por ronda. Relevo: pelea la sombra. Campanadas: tres sacudidas del suelo. Marea: inunda el escenario.
   *  Apagón: a oscuras, un grito empuja al rival y le da la vuelta a los controles.
   *  Sopa: una olla que cura y atrae rayos hasta que la vuelcan.
   *  Factura: apunta el daño recibido y devuelve la mitad al acabar.
   *  Merienda: el rival va a cámara lenta y llueven galletas.
   *  Cama: se esconde bajo el suelo y sale tres veces a dar un zarpazo.
   *  Colada: cruzan sábanas que la curan a ella y arrastran al rival.
   *  Cumbre: ganchos gratis que curan. Pompón: rebota dentro de una pompa gigante hasta que la pinchan.
   *  Público: un foco sigue al rival y le tiran tomates si se queda quieto.
   *  Entrega: cruza el mapa rodando dentro del caparazón tres veces y acaba mareado.
   *  Gigante: crece, llega más lejos y los golpes no lo tambalean, pero por la espalda duelen más.
   *  Duelo: se para la pelea y los dos se juegan un golpe a piedra, papel o tijera.
   *  Avería: dispara productos que rebotan; las chocolatinas las puede coger cualquiera.
   *  Rebobinar: vuelve cinco segundos atrás y salen tres ecos a dar una patada.
   *  Habitación: se esconde tras una de cinco puertas; el rival tiene que adivinar cuál. */
  ulti?: 'relevo' | 'campanadas' | 'marea' | 'apagon' | 'sopa' | 'factura' | 'merienda' | 'cama' | 'colada' | 'cumbre' | 'pompon' | 'publico' | 'entrega' | 'gigante' | 'duelo' | 'averia' | 'rebobinar' | 'habitacion' | 'festin' | 'creditos' | 'mama' | 'martes' | 'plazo' | 'truco';
  celebracion?: 'pino' | 'sombra' | 'campana' | 'timon' | 'almohada' | 'cuenco' | 'factura' | 'mecedora' | 'manta' | 'tender' | 'reverencia' | 'carta' | 'miel' | 'trofeo' | 'patatas' | 'cascos' | 'nomolestar' | 'siesta' | 'apagar' | 'ganoyo' | 'recoge' | 'cincominutos' | 'truco';
}

export const PERSONAJES: Personaje[] = [
  {
    id: 'mota', nombre: 'Mota', lema: 'ROTÍSIMA. Lo más pequeño del juego y lo que más pesa', velocidad: 1.02, fuerza: 0.78, salto: 1.04, aguante: 1,
    dobleSalto: true, vuela: true, comilona: true, empujon: 1.9, poder: 'voltear', ulti: 'festin', celebracion: 'siesta',
    aspecto: {
      piel: 0xe9c3a6, pelo: 0xdfe6f5, peinado: 'ingravido', ojos: 0x0a0814, miga: 0xff9a3a, mofletes: 0xe58a8a,
      torso: 0x1d2560, guantes: 0xe9c3a6, cinturon: 0x2f3a86, pantalon: 0x1d2560, espinillas: 0x1d2560, botas: 0xf3e6c8, corpulencia: 1, tamano: 0.74,
    },
  },
  {
    id: 'punto', nombre: 'Punto Final', lema: 'ROTÍSIMO. No es de este juego: es quien lo apaga', velocidad: 1.02, fuerza: 0.88, salto: 1.04, aguante: 0.95,
    dobleSalto: true, borrado: true, reloj: true, continuar: true, alcance: 1.2, poder: 'pausa', ulti: 'creditos', celebracion: 'apagar',
    aspecto: {
      piel: 0x08080c, pelo: 0x08080c, peinado: 'calvo', animal: 'punto', puntas: 0xffffff,
      torso: 0x08080c, guantes: 0x08080c, cinturon: 0x15151d, pantalon: 0x08080c, botas: 0x08080c, corpulencia: 0.9, tamano: 1.16,
    },
  },
  {
    id: 'novale', nombre: 'Novale', lema: 'LO MÁS ROTO. Se inventa las reglas mientras pelea', velocidad: 1.04, fuerza: 0.5, salto: 1.05, aguante: 0.65,
    dobleSalto: true, dedo: true, punoCera: 2.1, empujon: 1.8, lava: true, escudo: 7, poder: 'novale', ulti: 'mama', celebracion: 'ganoyo',
    aspecto: {
      piel: 0xa9714a, pelo: 0x3a2118, peinado: 'corto', ojos: 0x2a1a14, pecas: true, tirita: 0xffd9a8, corona: 0xe0b060, toalla: [0x35b8c9, 0xfff3df],
      torso: 0x8fd14f, camiseta: 0xffe45a, guantes: 0xa9714a, cinturon: 0xe8782f, pantalon: 0x5a5fc0, medias: [0xffd23f, 0xe8455a], botas: 0xffd23f, botasDos: [0xffd23f, 0xe8455a],
      corpulencia: 0.95, tamano: 0.84,
    },
  },
  {
    id: 'chiripa', nombre: 'Chiripa', lema: 'ROTÍSIMO. Toda la suerte del universo: gana sin querer', velocidad: 1, fuerza: 0.7, salto: 1.02, aguante: 0.85,
    dobleSalto: true, suerte: 0.25, canica: true, palomas: true, poder: 'volado', ulti: 'martes', celebracion: 'recoge',
    aspecto: {
      piel: 0xf0c6a4, pelo: 0xc9702e, peinado: 'corto', ojos: 0x3b7a57, pecas: true, trebol: 0x3fbf5a, gato: 0x1c1a24,
      torso: 0x2f9e58, gabardina: 0xf2d24a, capucha: 0x268049, botones: 0xf2d24a, munequeras: 0xf2d24a, guantes: 0xf0c6a4, cinturon: 0x268049,
      pantalon: 0x4b5a8a, espinillas: 0x4b5a8a, botas: 0xd9483b, corpulencia: 1, tamano: 0.98,
    },
  },
  {
    id: 'luego', nombre: 'Luego', lema: 'ROTÍSIMO. Lo deja todo para luego, hasta los golpes', velocidad: 1, fuerza: 0.65, salto: 1.04, aguante: 0.8,
    dobleSalto: true, aplaza: true, poder: 'endosar', ulti: 'plazo', celebracion: 'cincominutos',
    aspecto: {
      piel: 0xd9a27c, pelo: 0xffd83a, peinado: 'corto', ojos: 0x4a3524, despertador: 0xff7a2f,
      torso: 0x6fd6b4, capucha: 0x55bd9b, munequeras: 0x55bd9b, guantes: 0xd9a27c, cinturon: 0x55bd9b,
      pantalon: 0x4a5578, espinillas: 0x4a5578, botas: 0xff7a2f, corpulencia: 0.92, tamano: 1.08,
    },
  },
  {
    id: 'carrete', nombre: 'Carrete', lema: 'ROTÍSIMA. Una cámara con patas: le pega a tu foto y te duele a ti', velocidad: 1.06, fuerza: 0.93, salto: 1.02, aguante: 1.05,
    dobleSalto: true, truco: 'carrete', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xffffff, pelo: 0x22202c, peinado: 'calvo', traje: { claro: 0xe9dcc0, oscuro: 0x2a2634 },
      torso: 0xc8402f, guantes: 0xffffff, cinturon: 0xe9dcc0, pantalon: 0xc8402f, botas: 0x2a2634, corpulencia: 0.9, tamano: 1.02,
    },
  },
  {
    id: 'tramoya', nombre: 'Tramoya', lema: 'ROTÍSIMA. Un teatro que anda. Te pone hilos y te pegas tú solo', velocidad: 1, fuerza: 0.78, salto: 1, aguante: 1,
    dobleSalto: true, truco: 'tramoya', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xefe0d2, pelo: 0xb9b4d8, peinado: 'mono', ojos: 0x7a2fb0, traje: { claro: 0xf2c14e, oscuro: 0x8a5a34 },
      torso: 0x4a2470, camiseta: 0xf4ecff, gabardina: 0xe0457a, munequeras: 0xf2c14e, guantes: 0xf4ecff, cinturon: 0xf2c14e, pantalon: 0x2c1746, espinillas: 0x2c1746, botas: 0xe0457a, corpulencia: 0.84, tamano: 1.12,
    },
  },
  {
    id: 'polo', nombre: 'Polo', lema: 'ROTÍSIMO. Cabeza de imán y cuerpo a trozos: tus golpes te rebotan', velocidad: 0.98, fuerza: 0.86, salto: 1, aguante: 0.9,
    dobleSalto: true, truco: 'polo', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xb9c2d0, pelo: 0x3a3f55, peinado: 'calvo', traje: { claro: 0xe8344e, oscuro: 0x2f6fe0 },
      torso: 0xaeb8ca, cinturon: 0x3a3f55, pantalon: 0x4a5066, botas: 0x5a6074, corpulencia: 1, tamano: 1.02,
    },
  },
  {
    id: 'zarza', nombre: 'Zarza', lema: 'ROTÍSIMA. Planta carnívora fugada de su maceta. Se cura sola', velocidad: 1.02, fuerza: 0.88, salto: 1.04, aguante: 1,
    dobleSalto: true, truco: 'zarza', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x9ed67a, pelo: 0x2f8f4a, peinado: 'corto', ojos: 0xc22f6a, mofletes: 0xf08ab0, pecas: true, traje: { claro: 0xff5fa2, oscuro: 0x1f6a3a },
      torso: 0x7a4a2a, antebrazos: 0x9ed67a, guantes: 0x9ed67a, cinturon: 0x2f8f4a, falda: 0x3fa85a, pantalon: 0x1f6a3a, espinillas: 0x9ed67a, botas: 0x7a4a2a, corpulencia: 0.92, tamano: 0.98,
    },
  },
  {
    id: 'jaque', nombre: 'Jaque', lema: 'ROTÍSIMA. Reina de dos caras: cuando sale la negra, pega el doble', velocidad: 1, fuerza: 0.92, salto: 1.02, aguante: 1.05,
    dobleSalto: true, truco: 'jaque', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x7a4a34, pelo: 0xf6f1e6, peinado: 'mono', ojos: 0xd9a227, traje: { claro: 0xfaf6ea, oscuro: 0x1c1a26 },
      torso: 0x1c1a26, camiseta: 0xfaf6ea, gabardina: 0xfaf6ea, munequeras: 0xd9a227, guantes: 0xfaf6ea, cinturon: 0xd9a227, pantalon: 0xfaf6ea, cuadros: 0x1c1a26, espinillas: 0xfaf6ea, botas: 0x1c1a26, corpulencia: 0.92, tamano: 1.08,
    },
  },
  {
    id: 'tiriton', nombre: 'Tiritón', lema: 'ROTÍSIMO. Yeti friolero que vive en una nevera con patines', velocidad: 0.94, fuerza: 0.95, salto: 0.98, aguante: 1.12,
    dobleSalto: true, truco: 'tiriton', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x7fc4ea, pelo: 0xf4f8ff, peinado: 'calvo', ojos: 0x1c3a66, traje: { claro: 0xf4f8ff, oscuro: 0xff7a3a },
      torso: 0xf4f8ff, bufanda: 0xff7a3a, guantes: 0x7fc4ea, cinturon: 0xe3edfa, pantalon: 0xf4f8ff, espinillas: 0xf4f8ff, botas: 0x7fc4ea, corpulencia: 1.32, tamano: 1.12,
    },
  },
  {
    id: 'remiendo', nombre: 'Remiendo', lema: 'ROTÍSIMO. Cosido con trozos de todos… y los lleva en la cabeza', velocidad: 1.04, fuerza: 0.88, salto: 1.04, aguante: 1,
    dobleSalto: true, truco: 'remiendo', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xe6c79a, pelo: 0xe8553a, peinado: 'calvo', traje: { claro: 0xfff3df, oscuro: 0x2a2030 },
      torso: 0xc99a5f, mangas: 0x4a7fd0, antebrazos: 0xe6c79a, guantes: 0xe6c79a, cinturon: 0x8a4a2a, pantalon: 0x6a4a8a, medias: [0x3fa85a, 0xe0457a], botas: 0xe8553a, botasDos: [0xf2b632, 0x35b8c9], corpulencia: 1, tamano: 1.04,
    },
  },
  {
    id: 'vidriera', nombre: 'Vidriera', lema: 'ROTÍSIMA. Guerrera de cristal: cuanto más le pegas, peor para ti', velocidad: 1.04, fuerza: 0.66, salto: 1.05, aguante: 0.85,
    dobleSalto: true, truco: 'vidriera', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xdff4ff, pelo: 0x8a4fe8, peinado: 'calvo', ojos: 0x1c2f6a, traje: { claro: 0xfff3c4, oscuro: 0x1a1626 },
      tinte: [0xf0304e, 0x2f7bf0, 0xffc62e, 0x25b873, 0x9a55f2, 0x4fd8f0],
      torso: 0x2f7bf0, cinturon: 0xffc62e, pantalon: 0x9a55f2, botas: 0xf0304e, corpulencia: 0.86, tamano: 1.1,
    },
  },
  {
    id: 'pliegue', nombre: 'Pliegue', lema: 'ROTÍSIMO. Samurái de una sola hoja: dobla el campo y te dobla a ti', velocidad: 1.1, fuerza: 1.05, salto: 1.08, aguante: 1.15,
    dobleSalto: true, truco: 'pliegue', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xfbf7ee, pelo: 0xd8262f, peinado: 'calvo', ojos: 0xffc93a, traje: { claro: 0xf2b632, oscuro: 0x1c1420 },
      torso: 0xfbf7ee, cinturon: 0xf2b632, pantalon: 0xd8262f, botas: 0xfbf7ee, corpulencia: 0.9, tamano: 1.08,
    },
  },
  {
    id: 'cirio', nombre: 'Cirio', lema: 'ROTÍSIMO. Caballero de cera: mientras le quede una vela, no muere', velocidad: 1, fuerza: 0.85, salto: 1.02, aguante: 0.9,
    dobleSalto: true, truco: 'cirio', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xfff0d3, pelo: 0x3f9dff, peinado: 'calvo', ojos: 0xffffff, traje: { claro: 0xf2b632, oscuro: 0x2a2233 },
      torso: 0xfff0d2, cinturon: 0xf2b632, pantalon: 0xf3dcb0, botas: 0xfff0d2, corpulencia: 1.05, tamano: 1.12,
    },
  },
  {
    id: 'azogue', nombre: 'Azogue', lema: 'ROTÍSIMA. Guerrera de metal líquido: te devuelve los golpes y te cambia la vida', velocidad: 1.08, fuerza: 0.9, salto: 1.05, aguante: 0.95,
    dobleSalto: true, truco: 'azogue', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xf4f7fe, pelo: 0xf0f3ff, peinado: 'calvo', ojos: 0x14101c, traje: { claro: 0xf6f8ff, oscuro: 0x7f86d8 },
      torso: 0xf4f7ff, cinturon: 0x7f86d8, pantalon: 0x7f86d8, botas: 0xeef2ff, corpulencia: 0.88, tamano: 1.1,
    },
  },
  {
    id: 'calambre', nombre: 'Calambre', lema: 'ROTÍSIMO. Letrero de neón: lo que escribe se hace realidad, y pone las normas', velocidad: 1.06, fuerza: 0.85, salto: 1.04, aguante: 0.9,
    dobleSalto: true, truco: 'calambre', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x2a1d44, pelo: 0xff2f9e, peinado: 'calvo', ojos: 0xffe23f, traje: { claro: 0xffe23f, oscuro: 0x1b1430 },
      torso: 0x1fb4ff, cinturon: 0xffe23f, pantalon: 0xff2f9f, botas: 0x1fb4fe, corpulencia: 0.95, tamano: 1.1,
    },
  },
  {
    id: 'antifaz', nombre: 'Antifaz', lema: 'ROTÍSIMO. Ladrón de caras: cuatro máscaras, cuatro cuerpos y cuatro vidas', velocidad: 1, fuerza: 0.85, salto: 1.05, aguante: 0.6,
    dobleSalto: true, truco: 'antifaz', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x1c1530, pelo: 0x5a2f9e, peinado: 'calvo', ojos: 0xffffff, traje: { claro: 0x7b3fd0, oscuro: 0x1b1430 },
      tinte: [0xff8a1f, 0xd8202e, 0x3557d8, 0xf6f2e6],
      torso: 0x2a2044, cinturon: 0x7b3fd1, pantalon: 0x231a3a, botas: 0x2a2045, corpulencia: 0.95, tamano: 1.08,
    },
  },
  {
    id: 'eclipse', nombre: 'Eclipse', lema: 'ROTÍSIMO. Un agujero negro en el pecho: cuanto más le pegas, más traga', velocidad: 0.98, fuerza: 0.9, salto: 1, aguante: 1.05,
    dobleSalto: true, truco: 'eclipse', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x1a1722, pelo: 0xff7a1f, peinado: 'calvo', ojos: 0xffd98a, traje: { claro: 0xf2b134, oscuro: 0x1c1927 },
      torso: 0x35314a, cinturon: 0xf2b135, pantalon: 0x29253a, botas: 0x35314b, corpulencia: 1.1, tamano: 1.14,
    },
  },
  {
    id: 'pesadilla', nombre: 'Pesadilla', lema: 'ROTÍSIMO. Rey de los malos sueños: te duerme a golpes, y si lo tumbas… era un sueño', velocidad: 1.04, fuerza: 0.9, salto: 1.05, aguante: 0.95,
    dobleSalto: true, truco: 'pesadilla', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x2b1f55, pelo: 0xa06bff, peinado: 'calvo', ojos: 0xffe14a, traje: { claro: 0xffe9a8, oscuro: 0x1d1440 },
      torso: 0x1c1450, cinturon: 0xffe9a9, pantalon: 0x3a2678, botas: 0x1c1451, corpulencia: 0.9, tamano: 1.14,
    },
  },
  {
    id: 'error', nombre: 'Error', lema: 'ROTÍSIMO. Salió mal: te estropea los botones y cuelga el juego', velocidad: 1.1, fuerza: 0.9, salto: 1.08, aguante: 0.95,
    dobleSalto: true, truco: 'error', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x211d30, pelo: 0xff2f4f, peinado: 'calvo', ojos: 0xff2f4e, traje: { claro: 0x3a3452, oscuro: 0x181523 },
      tinte: [0x2fe0ff, 0xff3fb4, 0xffe23f, 0x5dff7a, 0x8a5cff],
      torso: 0x2a2540, cinturon: 0xff2f4d, pantalon: 0x231f36, botas: 0x2a2541, corpulencia: 0.95, tamano: 1.08,
    },
  },
  {
    id: 'bestia', nombre: 'Bestia', lema: 'ROTÍSIMO. Un cazador con un monstruo encadenado a la espalda. Que no se rompan las cadenas…', velocidad: 1, fuerza: 0.9, salto: 1.02, aguante: 0.95,
    dobleSalto: true, truco: 'bestia', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xe2c6a4, pelo: 0x2b2538, peinado: 'calvo', ojos: 0xffd62e, traje: { claro: 0xd9cdb8, oscuro: 0x4a4658 },
      tinte: [0x2a2438, 0x6a4fa8, 0xf4ead2, 0xc02848],
      torso: 0x7d8496, cinturon: 0x8a5a34, pantalon: 0x4d4a5e, botas: 0x5c3f2e, corpulencia: 0.85, tamano: 1.02,
    },
  },
  {
    id: 'jefe', nombre: 'Jefe Final', lema: 'ROTÍSIMO. El malo del final: tiene tres fases y hay que ganarle tres veces', velocidad: 0.95, fuerza: 0.95, salto: 1, aguante: 1,
    dobleSalto: true, truco: 'jefe', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x35323f, pelo: 0x2a2734, peinado: 'calvo', ojos: 0xff4a2a, traje: { claro: 0x6b6780, oscuro: 0x211f2b },
      tinte: [0xff3a24, 0xff7a1f, 0xe0ac46, 0xeaddc2],
      torso: 0x3a3747, cinturon: 0xa81f2e, pantalon: 0x2f2c3a, botas: 0x3b3848, corpulencia: 1.05, tamano: 1.1,
    },
  },
  {
    id: 'dragon', nombre: 'Dragón', lema: 'ROTÍSIMO. Empieza siendo un huevo con patas. Cada golpe lo hace crecer…', velocidad: 1, fuerza: 0.95, salto: 1.05, aguante: 1,
    dobleSalto: true, truco: 'dragon', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x343043, pelo: 0x2a2634, peinado: 'calvo', ojos: 0xffc21f, traje: { claro: 0xf1e3c4, oscuro: 0x1d1a27 },
      tinte: [0xe8b23a, 0xff7a1f, 0xa82a3a, 0xd9a55c],
      torso: 0x35314a, cinturon: 0xe8b23b, pantalon: 0x2c2838, botas: 0x36324a, corpulencia: 1, tamano: 1,
    },
  },
  {
    id: 'golem', nombre: 'Gólem', lema: 'ROTÍSIMO. Una piedrecita que se pone encima los trozos del campo', velocidad: 0.95, fuerza: 0.95, salto: 1, aguante: 1.05,
    dobleSalto: true, truco: 'golem', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x9794a3, pelo: 0x6fae3e, peinado: 'calvo', ojos: 0x3fe0fe, traje: { claro: 0xb9b6c4, oscuro: 0x596073 },
      tinte: [0x3fe0ff, 0x6fae3f, 0xe8b23a, 0x9a5f34],
      torso: 0x9693a4, cinturon: 0x6fae40, pantalon: 0x7b7889, botas: 0x7a778a, corpulencia: 1, tamano: 1,
    },
  },
  {
    id: 'arana', nombre: 'Doña Araña', lema: 'ROTÍSIMA. Muy fina y muy educada, hasta que abre los otros seis ojos', velocidad: 1, fuerza: 0.95, salto: 1.05, aguante: 1,
    dobleSalto: true, truco: 'arana', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xe9dcf2, pelo: 0x1f1830, peinado: 'calvo', ojos: 0xff2f55, traje: { claro: 0x8a3fd0, oscuro: 0x241b38 },
      tinte: [0xff2f56, 0xf6f2ff, 0xe8c15a, 0x5a2a92],
      torso: 0x251c39, cinturon: 0x8a3fd1, pantalon: 0x241b39, botas: 0x1f1831, corpulencia: 0.9, tamano: 1.17,
    },
  },
  {
    id: 'mimico', nombre: 'Mímico', lema: 'ROTÍSIMO. Parece un cofre. O una caja. O un barril. O el suelo que pisas', velocidad: 1, fuerza: 0.95, salto: 1, aguante: 1.1,
    dobleSalto: true, truco: 'mimico', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x6b4a86, pelo: 0x8f5530, peinado: 'calvo', ojos: 0xffd23e, traje: { claro: 0xfff3d8, oscuro: 0x4a4f63 },
      tinte: [0xffd23f, 0xff5a86, 0xe8b23b, 0x7a1030],
      torso: 0x8f5531, cinturon: 0xe8b23c, pantalon: 0x643820, botas: 0x6b4a87, corpulencia: 1, tamano: 1.12,
    },
  },
  {
    id: 'enterrador', nombre: 'Enterrador de Mundos', lema: 'ROTÍSIMO. Abre una puerta y cambian las reglas. Él ya sabe cuáles', velocidad: 0.98, fuerza: 0.95, salto: 1.05, aguante: 1.05,
    dobleSalto: true, truco: 'enterrador', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x4a5278, pelo: 0x1c2038, peinado: 'calvo', ojos: 0x7ff0fe, traje: { claro: 0xb4bfe2, oscuro: 0x1d2139 },
      tinte: [0x7ff0ff, 0xe8c25a, 0x7a5cff, 0x120e30],
      torso: 0x4a5279, cinturon: 0xe8c25b, pantalon: 0x272c48, botas: 0x3a4166, corpulencia: 1, tamano: 1.2,
    },
  },
  {
    id: 'tresmuertes', nombre: 'Tresmuertes', lema: 'ROTÍSIMO. Hay que matarlo tres veces, y cada vez se levanta peor', velocidad: 1, fuerza: 0.95, salto: 1.05, aguante: 0.72,
    dobleSalto: true, truco: 'tresmuertes', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xcfa98a, pelo: 0x241a22, peinado: 'calvo', ojos: 0xff4a3a, traje: { claro: 0xb8323e, oscuro: 0x2c222c },
      tinte: [0x86b86a, 0xf4ecd8, 0x7fe8ff, 0xe8b84a],
      torso: 0x4a3a48, cinturon: 0x8a4f2e, pantalon: 0x38303f, botas: 0x5e3a2a, corpulencia: 1, tamano: 1.12,
    },
  },
  {
    id: 'cuervo', nombre: 'Rey Cuervo', lema: 'ROTÍSIMO. Te roba el salto, la patada o el poder, y los usa él', velocidad: 1.06, fuerza: 0.95, salto: 1.08, aguante: 1.35,
    dobleSalto: true, truco: 'cuervo', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xd6cfe0, pelo: 0x1f2034, peinado: 'calvo', ojos: 0xff3d4a, traje: { claro: 0x5a4a9a, oscuro: 0x15162a },
      tinte: [0x20213a, 0x4b5fc0, 0xf0b63c, 0x7a2c48],
      torso: 0x33294e, cinturon: 0xe0a93a, pantalon: 0x1a1b2e, botas: 0xd89a30, corpulencia: 1, tamano: 1.2,
    },
  },
  {
    id: 'viboras', nombre: 'Mil Víboras', lema: 'ROTÍSIMO. No la mires: te haces de piedra, y luego la estatua trabaja para ella', velocidad: 1, fuerza: 0.95, salto: 1.02, aguante: 1.25,
    dobleSalto: true, truco: 'viboras', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xa9d3a4, pelo: 0x3f9a5c, peinado: 'calvo', ojos: 0xd4ff3a, traje: { claro: 0xc9cbd8, oscuro: 0x1d4a4a },
      tinte: [0x2f8f74, 0xf0dfa2, 0xf0b840, 0x6cc04a],
      torso: 0x7a2f5a, cinturon: 0xf0b841, pantalon: 0x2f8f75, botas: 0x24705c, corpulencia: 1, tamano: 1.12,
    },
  },
  {
    id: 'kraken', nombre: 'Kraken', lema: 'ROTÍSIMO. Cada golpe sube el agua. Cuando llega arriba, se sale del traje', velocidad: 0.92, fuerza: 0.95, salto: 0.98, aguante: 1.3,
    dobleSalto: true, truco: 'kraken', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0x7a3f8f, pelo: 0x3a2050, peinado: 'calvo', ojos: 0xffc22e, traje: { claro: 0xc98a4a, oscuro: 0x3d3a34 },
      tinte: [0x7a3f90, 0xffa8c0, 0xf0c050, 0x1f7fb8],
      torso: 0x9a8a5c, cinturon: 0x6a4028, pantalon: 0x8a7a50, botas: 0x4e5566, corpulencia: 1.2, tamano: 1.16,
    },
  },
  {
    id: 'caido', nombre: 'Caído', lema: 'ROTÍSIMO. Cada trozo de vida que le quitas le suelta un ala. Con seis, todo boca abajo', velocidad: 1.02, fuerza: 0.95, salto: 1.05, aguante: 1.1,
    dobleSalto: true, truco: 'caido', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xf6ece4, pelo: 0x1f1a2b, peinado: 'calvo', ojos: 0xff3a2b, traje: { claro: 0xf2eff6, oscuro: 0x3a3346 },
      tinte: [0x221d30, 0x7a2440, 0xe2b84e, 0xff4a2a],
      torso: 0xe6e2ec, cinturon: 0xe2b84f, pantalon: 0x4a4258, botas: 0xd8d3e0, corpulencia: 1.05, tamano: 1.17,
    },
  },
  {
    id: 'sinsol', nombre: 'Sin Sol', lema: 'ROTÍSIMO. Rey vampiro: cada mordisco apaga el cielo, y con luna de sangre no puede morir', velocidad: 1.06, fuerza: 0.95, salto: 1.06, aguante: 1.05,
    dobleSalto: true, truco: 'sinsol', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xbdb6cc, pelo: 0x17121f, peinado: 'calvo', ojos: 0xff2a3c, traje: { claro: 0xefe8f2, oscuro: 0x241c30 },
      tinte: [0x1c1628, 0xc4182f, 0xe0b257, 0xe8263b],
      torso: 0x6a1830, cinturon: 0xe0b258, pantalon: 0x2a2338, botas: 0x15111e, corpulencia: 0.9, tamano: 1.17,
    },
  },
  {
    id: 'tajo', nombre: 'Tajo', lema: 'ROTÍSIMO. Manda su espada, que está viva: corta el campo, tu barra de vida y hasta la pantalla', velocidad: 1.06, fuerza: 0.95, salto: 1.05, aguante: 1.05,
    dobleSalto: true, truco: 'tajo', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xc8463e, pelo: 0xf4eef0, peinado: 'calvo', ojos: 0xffd23c, traje: { claro: 0xf0e2c8, oscuro: 0x211a26 },
      tinte: [0x1e1a28, 0xff2f45, 0xdcae4a, 0xefe2cc],
      torso: 0x8a1c2c, cinturon: 0xdcae4b, pantalon: 0x2a2230, botas: 0x1b1622, corpulencia: 1.08, tamano: 1.16,
    },
  },
  {
    id: 'bufon', nombre: 'Bufón', lema: 'ROTÍSIMO. Convierte la pelea en juegos malditos, y encima hace trampas', velocidad: 1.1, fuerza: 0.92, salto: 1.1, aguante: 1.15,
    dobleSalto: true, truco: 'bufon', poder: 'truco', ulti: 'truco', celebracion: 'truco',
    aspecto: {
      piel: 0xf3eef6, pelo: 0x6a2cb2, peinado: 'calvo', ojos: 0xc8ff3c, traje: { claro: 0xf6ecff, oscuro: 0x1d1528 },
      tinte: [0x6b2db3, 0x231a30, 0xe9b63a, 0xe0264b, 0xfff2d2],
      torso: 0x6d2eb4, cinturon: 0xe9b73b, pantalon: 0x241b31, botas: 0x5b2498, corpulencia: 0.8, tamano: 1.24,
    },
  },
  {
    id: 'ciro', nombre: 'Ciro', lema: 'EL DUEÑO DEL JUEGO. Nadie más lo puede llevar', velocidad: 1.22, fuerza: 1.1, salto: 1.18, aguante: 1.7,
    dobleSalto: true, truco: 'ciro', poder: 'truco', ulti: 'truco', celebracion: 'truco', solo: true,
    aspecto: {
      piel: 0xf6cba8, pelo: 0x1c2a63, peinado: 'calvo', ojos: 0x2ad8ff, traje: { claro: 0xfffdf6, oscuro: 0x1a2350 },
      tinte: [0xfbf8ff, 0xffc93f, 0x39e6ff, 0x2a3aa0, 0x4fd8ff],
      torso: 0xfaf7fe, cinturon: 0xffc83e, pantalon: 0x1b2552, botas: 0xf9f6fd, corpulencia: 1, tamano: 1.2, aura: 0,
    },
  },
  ...FICHAS
];

/** Versión en sombra de un personaje: misma silueta, solo brillan los ojos y el aro. */
export function enSombra(p: Personaje): Personaje {
  const oscuro = 0x2b1a4d;
  const a = p.aspecto;
  const tintado = Object.fromEntries(
    Object.entries(a).map(([k, v]) => [k, typeof v === 'number' && k !== 'corpulencia' && k !== 'tamano' && k !== 'ojos' ? oscuro : v]),
  ) as unknown as Personaje['aspecto'];
  return { ...p, celebracion: undefined, aspecto: tintado };
}

/** El eco de quien graba: la misma figura, hecha de luz. */
export function enEco(p: Personaje): Personaje {
  const luz = p.aspecto.casete ?? 0xff7a62;
  const aspecto = Object.fromEntries(
    Object.entries(p.aspecto).map(([k, v]) => [k, typeof v === 'number' && k !== 'corpulencia' && k !== 'tamano' ? luz : v]),
  ) as unknown as Personaje['aspecto'];
  return { ...p, aspecto };
}
