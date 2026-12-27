/** Lo que se guarda en este navegador: monedas, copas de cada luchador, combates jugados, skins y mascotas. */
import { PRECIO_MASCOTA, mascotasDe } from './mascotas';
import { SKINS, type IdSkin } from './skins';

const CLAVE = 'peleas-progreso';
export const NIVEL_MAXIMO = 10;
/** Los rivales suben un nivel cada tantas copas del luchador con el que se juega. */
const COPAS_POR_NIVEL = 30;

const datos = leer();

function leer() {
  const vacio = { monedas: 0, partidas: 0, compradas: [] as string[], puestas: {} as Record<string, IdSkin>, mascotas: [] as string[], enCasa: [] as string[], copas: {} as Record<string, number>, camara: 'arriba' as 'arriba' | 'primera' };
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (!d) return vacio;
    return {
      monedas: Math.max(0, Math.floor(Number(d.monedas) || 0)),
      partidas: Math.max(0, Math.floor(Number(d.partidas) || 0)),
      compradas: Array.isArray(d.compradas) ? d.compradas.map(String) : [],
      puestas: d.puestas && typeof d.puestas === 'object' ? d.puestas : {},
      mascotas: Array.isArray(d.mascotas) ? d.mascotas.map(String) : [],
      enCasa: Array.isArray(d.enCasa) ? d.enCasa.map(String) : [],
      camara: d.camara === 'primera' ? 'primera' as const : 'arriba' as const,
      copas: Object.fromEntries(Object.entries(d.copas && typeof d.copas === 'object' ? d.copas : {}).map(([id, n]) => [id, Math.max(0, Math.floor(Number(n) || 0))])) as Record<string, number>,
    };
  } catch {
    return vacio; // navegación privada o datos rotos: se empieza de cero
  }
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch { /* sin almacenamiento, el progreso dura hasta cerrar la pestaña */ }
}

const clave = (personaje: string, skin: IdSkin) => `${personaje}:${skin}`;

/** Copas que se pierden según las que ya tenga ese luchador: empezar no castiga y arriba cuesta mantenerse. */
const copasAlPerder = (tiene: number) => (tiene < 50 ? 0 : tiene < 100 ? 3 : tiene < 300 ? 5 : 8);

export const progreso = {
  /** Las de estos luchadores juntas. */
  copasTotales: (personajes: string[]): number => personajes.reduce((n, id) => n + progreso.copasDe(id), 0),
  copasDe: (personaje: string) => datos.copas[personaje] ?? 0,
  /** Las copas son del luchador con el que se juega: 10 por un 2-0, 8 por un 2-1. Devuelve el cambio real. */
  anotarCopas(personaje: string, mias: number, suyas: number) {
    const antes = progreso.copasDe(personaje);
    datos.copas[personaje] = Math.max(0, antes + (mias > suyas ? (suyas === 0 ? 10 : 8) : -copasAlPerder(antes)));
    guardar();
    return datos.copas[personaje] - antes;
  },
  get monedas() { return datos.monedas; },
  /** Lo buenos que son los rivales, de 1 a 10. */
  nivelDe: (personaje: string) => Math.min(NIVEL_MAXIMO, 1 + Math.floor(progreso.copasDe(personaje) / COPAS_POR_NIVEL)),
  /** 2-0 da 10, 2-1 da 5 y perder quita 5, sin bajar nunca de cero. `veces`: los rotísimos valen más. Devuelve el cambio real. */
  anotar(mias: number, suyas: number, veces = 1) {
    const premio = mias > suyas ? (suyas === 0 ? 10 : 5) * veces : -5;
    const antes = datos.monedas;
    datos.monedas = Math.max(0, antes + premio);
    datos.partidas++;
    guardar();
    return datos.monedas - antes;
  },
  /** Un combate que ni da ni quita: quedar a media tabla en el todos contra todos. */
  anotarEmpate() {
    datos.partidas++;
    guardar();
  },
  /** Desde dónde se ve el todos contra todos. */
  get camara() { return datos.camara; },
  set camara(c: 'arriba' | 'primera') { datos.camara = c; guardar(); },
  /** Devuelve lo gastado en skins y mascotas de personajes que ya no están en el juego. */
  reembolsar(quedan: string[]) {
    const fuera = (id: string) => !quedan.includes(id) && !quedan.includes(id.split('-')[0]);
    let vuelve = 0;
    for (const c of datos.compradas) if (fuera(c.split(':')[0])) vuelve += SKINS[c.split(':')[1] as IdSkin]?.precio ?? 0;
    vuelve += datos.mascotas.filter(fuera).length * PRECIO_MASCOTA;
    if (!vuelve) return;
    datos.monedas += vuelve;
    datos.compradas = datos.compradas.filter((c: string) => !fuera(c.split(':')[0]));
    datos.mascotas = datos.mascotas.filter((id: string) => !fuera(id));
    guardar();
  },
  tiene: (personaje: string, skin: IdSkin) => skin === 'original' || datos.compradas.includes(clave(personaje, skin)),
  puesta(personaje: string): IdSkin {
    const s = datos.puestas[personaje];
    return s && progreso.tiene(personaje, s) ? s : 'original';
  },
  poner(personaje: string, skin: IdSkin) {
    if (!progreso.tiene(personaje, skin)) return;
    datos.puestas[personaje] = skin;
    guardar();
  },
  tieneMascota: (personaje: string) => datos.mascotas.includes(personaje),
  /** Comprada y sin dejarla en casa. */
  llevaMascota: (personaje: string) => datos.mascotas.includes(personaje) && !datos.enCasa.includes(personaje),
  /** La que acompaña a ese personaje, si lleva alguna. */
  mascotaDe: (personaje: string) => mascotasDe(personaje).find((id) => progreso.llevaMascota(id)) ?? null,
  /** Solo puede ir una: las demás del mismo personaje se quedan en casa. */
  apartar(id: string) {
    for (const x of mascotasDe(id.split('-')[0])) if (x !== id && datos.mascotas.includes(x) && !datos.enCasa.includes(x)) datos.enCasa.push(x);
  },
  llevarMascota(personaje: string, si: boolean) {
    if (si) progreso.apartar(personaje);
    datos.enCasa = datos.enCasa.filter((x: string) => x !== personaje);
    if (!si) datos.enCasa.push(personaje);
    guardar();
  },
  comprarMascota(personaje: string) {
    if (datos.mascotas.includes(personaje) || datos.monedas < PRECIO_MASCOTA) return false;
    datos.monedas -= PRECIO_MASCOTA;
    datos.mascotas.push(personaje);
    progreso.apartar(personaje);
    guardar();
    return true;
  },
  comprar(personaje: string, skin: IdSkin) {
    const precio = SKINS[skin].precio;
    if (progreso.tiene(personaje, skin) || datos.monedas < precio) return false;
    datos.monedas -= precio;
    datos.compradas.push(clave(personaje, skin));
    datos.puestas[personaje] = skin;
    guardar();
    return true;
  },
};
