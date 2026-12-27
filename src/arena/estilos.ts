/** Cómo ataca cada luchador en la arena: sale de los mismos poderes que tiene en las peleas de lado. */
import type { Personaje } from '../personajes';

export type Forma = 'recto' | 'abanico' | 'rafaga' | 'bomba' | 'busca' | 'bumeran' | 'ola' | 'punos';
export type FormaUlti = 'lluvia' | 'terremoto' | 'gigante' | 'canon' | 'tropa' | 'salto';
export type Castigo = '' | 'frena' | 'aturde' | 'empuja' | 'atrae' | 'quema' | 'cura';

export interface Ataque { alcance: number; dano: number; v: number; r: number; texto: string }
/** Daño de cada disparo, sobre 100 de vida. */
export const ATAQUE: Record<Forma, Ataque> = {
  recto: { alcance: 15, dano: 21, v: 19, r: 0.5, texto: 'disparo largo' },
  abanico: { alcance: 8.5, dano: 8.5, v: 17, r: 0.45, texto: 'cinco de golpe, mejor de cerca' },
  rafaga: { alcance: 12.5, dano: 6, v: 18, r: 0.4, texto: 'ráfaga de cuatro' },
  bomba: { alcance: 12, dano: 17, v: 0, r: 2.1, texto: 'cae por encima de los muros' },
  busca: { alcance: 13, dano: 17, v: 12, r: 0.6, texto: 'persigue al rival' },
  bumeran: { alcance: 10, dano: 13, v: 16, r: 0.65, texto: 'va y vuelve, pega dos veces' },
  ola: { alcance: 9.5, dano: 23, v: 13, r: 1.25, texto: 'ola ancha que atraviesa' },
  punos: { alcance: 3.4, dano: 34, v: 0, r: 1.5, texto: 'puñetazo fortísimo de cerca' },
};

const PODER: Record<string, Forma> = {
  recto: 'recto', lanzas: 'rafaga', rayo: 'recto', cae: 'bomba', lluvia: 'bomba', bota: 'rafaga', mina: 'bomba', nube: 'bomba', geiser: 'bomba', cepo: 'bomba',
  abanico: 'abanico', cono: 'abanico', sorteo: 'abanico', espiral: 'rafaga', torreta: 'rafaga', busca: 'busca', lapa: 'busca', vecino: 'busca',
  bumeran: 'bumeran', lengua: 'bumeran', rueda: 'bumeran', ola: 'ola', muro: 'ola', orbita: 'ola', chupa: 'ola', embiste: 'punos', detras: 'punos', sorbo: 'punos', columpio: 'punos', replica: 'busca',
};
const ULTI: Record<string, FormaUlti> = {
  diluvio: 'lluvia', columnas: 'lluvia', prensa: 'lluvia', ruleta: 'lluvia', cuenta: 'lluvia', terremoto: 'terremoto', agujero: 'terremoto', camaraLenta: 'terremoto', torbellino: 'terremoto', locura: 'terremoto', miniatura: 'terremoto',
  mastodonte: 'gigante', coloso: 'gigante', santuario: 'gigante', marea: 'canon', cañon: 'canon', estampida: 'canon', apisona: 'canon', tropa: 'tropa', enjambre: 'tropa', cambiazo: 'salto', fantasmada: 'salto',
};
const EFECTO: Record<string, Castigo> = {
  aturde: 'aturde', levanta: 'aturde', empuja: 'empuja', atrae: 'atrae', quema: 'quema', hielo: 'frena', lento: 'frena', plomo: 'frena', encoge: 'frena', reves: 'frena', mudo: 'frena', cura: 'cura', energia: 'cura',
};
/** Los primeros no llevan receta: van a mano. */
const A_MANO: Record<string, [Forma, FormaUlti, Castigo]> = {
  mota: ['ola', 'terremoto', 'atrae'], punto: ['recto', 'lluvia', 'aturde'], novale: ['bumeran', 'lluvia', ''], chiripa: ['rafaga', 'lluvia', 'aturde'], luego: ['busca', 'terremoto', 'frena'], carrete: ['abanico', 'canon', 'aturde'],
  tramoya: ['busca', 'tropa', 'frena'], polo: ['bumeran', 'terremoto', 'atrae'], zarza: ['punos', 'gigante', 'cura'], jaque: ['recto', 'tropa', 'empuja'], tiriton: ['bomba', 'canon', 'frena'], remiendo: ['abanico', 'gigante', 'quema'], vidriera: ['recto', 'tropa', 'frena'], pliegue: ['bumeran', 'canon', 'frena'], cirio: ['ola', 'canon', 'quema'], azogue: ['bumeran', 'lluvia', ''], calambre: ['rafaga', 'terremoto', 'aturde'], antifaz: ['abanico', 'tropa', ''], eclipse: ['recto', 'terremoto', 'atrae'], pesadilla: ['busca', 'terremoto', 'aturde'], error: ['rafaga', 'terremoto', 'aturde'], bestia: ['bumeran', 'gigante', 'atrae'], jefe: ['ola', 'lluvia', 'aturde'], dragon: ['recto', 'gigante', 'quema'], golem: ['bomba', 'gigante', 'empuja'], arana: ['recto', 'gigante', 'atrae'], mimico: ['recto', 'gigante', 'atrae'], enterrador: ['recto', 'lluvia', 'frena'], tresmuertes: ['rafaga', 'canon', 'aturde'], cuervo: ['busca', 'tropa', 'frena'], viboras: ['abanico', 'terremoto', 'aturde'], kraken: ['bomba', 'lluvia', 'frena'], caido: ['abanico', 'canon', 'quema'], sinsol: ['busca', 'terremoto', 'cura'], tajo: ['recto', 'canon', 'empuja'], bufon: ['bomba', 'tropa', 'empuja'], ciro: ['busca', 'tropa', 'aturde'],
};

/** Lo que gritan en su ulti los que no llevan receta. */
const GRITO: Record<string, string> = { vidriera: '¡Mil pedazos!', pliegue: '¡Mil pliegues!', cirio: '¡Mil velas!', azogue: '¡Lluvia de plata!', calambre: '¡Cartelazo!', antifaz: '¡Tu cara es mía!', eclipse: '¡Eclipse total!', pesadilla: 'No despiertes…', error: '¡No responde!', bestia: '¡SUELTA!', jefe: '¡Arrodillaos!', dragon: '¡GRAAAUR!', golem: '¡Me lo llevo todo!', arana: '¡La cena está servida!', mimico: '¡Siempre fui yo!', enterrador: '¡Fin del mundo!', tresmuertes: '¡A la tercera va la vencida!', cuervo: '¡Todo esto es mío!', viboras: '¡Mírame a los ojos!', kraken: '¡Al fondo del mar!', caido: '¡El Juicio!', sinsol: '¡Noche eterna!', tajo: '¡Mil cortes!', bufon: '¡Que empiece la función!', ciro: '¡TODOS CONMIGO!', jaque: '¡Jaque mate!', remiendo: '¡TODOS A UNA!', carrete: '¡Decid patata!' };

export interface Estilo { forma: Forma; ulti: FormaUlti; castigo: Castigo; castigoUlti: Castigo; ataque: Ataque; grito: string }

export function estiloDe(p: Personaje): Estilo {
  const mano = A_MANO[p.id];
  const r = p.receta;
  const forma = mano?.[0] ?? PODER[r?.poder[0] ?? ''] ?? 'recto';
  const castigo = mano?.[2] ?? EFECTO[r?.poder[2] ?? ''] ?? '';
  return { forma, castigo, ulti: mano?.[1] ?? ULTI[r?.ulti[0] ?? ''] ?? 'terremoto', castigoUlti: EFECTO[r?.ulti[2] ?? ''] ?? castigo, ataque: ATAQUE[forma], grito: r?.ulti[1] ?? GRITO[p.id] ?? '¡ULTI!' };
}
