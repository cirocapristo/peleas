import { animal, ficha, type Crudo } from './tipos';

/** Aquí van los personajes escritos en la forma corta de `crear`. Ahora no hay ninguno. */
export const ELENCO: Crudo[] = [];
export const FICHAS = ELENCO.map(ficha);
export const MASCOTAS_ELENCO = Object.fromEntries(ELENCO.map((c, i) => [c.id, animal(c, i)]));
export const ESPECIALES_ELENCO: Record<string, [string, number]> = Object.fromEntries(ELENCO.map((c) => [c.id, c.especial]));
export const deElenco = (id: string) => ELENCO.find((c) => c.id === id);
