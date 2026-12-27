/** Skins: el mismo luchador con otros colores. No cambian cómo pelea. */
import * as THREE from 'three';
import type { Personaje } from './personajes';
import { ESPECIALES_ELENCO } from './elenco';

export type IdSkin = 'original' | 'negra' | 'blanca' | 'especial' | 'fuego' | 'hielo' | 'leyenda';
export const SKINS: Record<IdSkin, { nombre: string; precio: number }> = {
  original: { nombre: 'Original', precio: 0 },
  negra: { nombre: 'Negra', precio: 30 },
  blanca: { nombre: 'Blanca', precio: 30 },
  especial: { nombre: 'Especial', precio: 50 },
  // Estas tres, solo para Ciro
  fuego: { nombre: 'Emperador de Fuego', precio: 60 },
  hielo: { nombre: 'Rey del Hielo', precio: 60 },
  leyenda: { nombre: 'LEYENDA', precio: 100 },
};
const DE_TODOS: IdSkin[] = ['original', 'negra', 'blanca', 'especial'];
/** Las que hay para ese personaje. */
export const skinsDe = (personaje: string) => (personaje === 'ciro' ? (Object.keys(SKINS) as IdSkin[]) : DE_TODOS);
const NOMBRES_CIRO: Partial<Record<IdSkin, string>> = { negra: 'Señor de las Sombras', blanca: 'Luz Divina' };
/** Las de Ciro no salen de girar colores: van enteras a mano y cada una tiene su aura. */
const DE_CIRO: Record<Exclude<IdSkin, 'original'>, Partial<Personaje['aspecto']>> = {
  negra: { aura: 1, pelo: 0x17131f, ojos: 0xc04bff, tinte: [0x1d1829, 0xb9a7ff, 0xb04bff, 0x4a1a80, 0xa03cff], torso: 0x1c1728, cinturon: 0xb8a6ff, pantalon: 0x120e1a, botas: 0x1b1627, traje: { claro: 0x2e2640, oscuro: 0x0d0a14 } },
  blanca: { aura: 2, pelo: 0xfff4d2, ojos: 0xffc21f, tinte: [0xffffff, 0xffdc7a, 0xfff0a0, 0xffd98a, 0xffffff], torso: 0xfffefd, cinturon: 0xffdb79, pantalon: 0xf2e8d6, botas: 0xfffdfb, traje: { claro: 0xffffff, oscuro: 0xd9b45a } },
  especial: { aura: 3, pelo: 0x6a34e0, ojos: 0xff7ae0, tinte: [0x1b1450, 0xe3ccff, 0xff6ad5, 0x5a2ad0, 0xff8ae2], torso: 0x1a134f, cinturon: 0xe2cbfe, pantalon: 0x120d38, botas: 0x19124e, traje: { claro: 0x3a2a9a, oscuro: 0x0c0828 } },
  fuego: { aura: 4, pelo: 0xe0301a, ojos: 0xffa01f, tinte: [0x2a1016, 0xffb52e, 0xff7a1f, 0xd9281e, 0xffd23f], torso: 0x290f15, cinturon: 0xffb42d, pantalon: 0x1c0a0e, botas: 0x280e14, traje: { claro: 0x6a1a1a, oscuro: 0x140608 } },
  hielo: { aura: 5, pelo: 0xeaf8ff, ojos: 0x3ac8ff, tinte: [0xcfeaff, 0xf4fbff, 0x5fe0ff, 0x3a86d8, 0x7fdcff], torso: 0xceE9fe, cinturon: 0xf3fafe, pantalon: 0x2a5a9a, botas: 0xcde8fd, traje: { claro: 0xffffff, oscuro: 0x1f4a86 } },
  leyenda: { aura: 6, pelo: 0xffffff, ojos: 0xff4fa0, tinte: [0xfffdfa, 0xffd34f, 0xff5ab0, 0x7a4aff, 0x5ae8ff], torso: 0xfffcf9, cinturon: 0xffd24e, pantalon: 0x2c2350, botas: 0xfffbf8, traje: { claro: 0xffffff, oscuro: 0x2b224f } },
};

/** Nombre de la skin especial y cuántos grados gira el color. */
const ESPECIALES: Record<string, [string, number]> = {
  ...ESPECIALES_ELENCO,
  mota: ['Supernova', 40], punto: ['Pantallazo', 220], novale: ['Cumpleaños', 290], chiripa: ['Trébol de Oro', 290], luego: ['Lunes', 200], carrete: ['Cuarto Oscuro', 200], tramoya: ['Teatro Verde', 180], polo: ['Alto Voltaje', 60], zarza: ['Otoño', 290], jaque: ['Rubí', 200], tiriton: ['Helado de Fresa', 130], remiendo: ['Caramelo', 200], vidriera: ['Atardecer', 40], pliegue: ['Medianoche', 220], cirio: ['Cera de Dragón', 200], azogue: ['Oro Líquido', 180], calambre: ['Tóxico', 100], antifaz: ['Carnaval', 300], eclipse: ['Supernova', 190], pesadilla: ['Sueño Dulce', 60], error: ['Consola Vieja', 120], bestia: ['Yeti', 200], jefe: ['Rey de Oro', 40], dragon: ['Dragón de Jade', 150], golem: ['Gólem de Lava', 10], arana: ['Viuda de Hielo', 200], mimico: ['Cofre Maldito', 130], enterrador: ['Guardián del Sol', 40], tresmuertes: ['Muerte Blanca', 200], cuervo: ['Rey Paloma', 20], viboras: ['Coral Venenoso', 210], kraken: ['Tesoro Hundido', 30], caido: ['Antes de Caer', 30], sinsol: ['Rey del Amanecer', 30], tajo: ['Filo de Luna', 30], bufon: ['Bufón de Oro', 30], ciro: ['Galaxia', 0],
};
export const nombreSkin = (personaje: string, skin: IdSkin) =>
  (personaje === 'ciro' ? NOMBRES_CIRO[skin] : undefined) ?? (skin === 'especial' ? ESPECIALES[personaje]?.[0] : undefined) ?? SKINS[skin].nombre;

/** No son colores, o dan personalidad a la cara: no se tocan. */
const FIJOS = new Set(['corpulencia', 'tamano', 'ojos', 'lagrima', 'mofletes', 'tirita', 'pinzaNariz', 'lentes', 'casete', 'luz', 'miga', 'gato']);
/** Detalles que brillan sobre el negro o el blanco. */
const ADORNOS = new Set(['detalle', 'botones', 'cinturon', 'pajarita', 'lunas', 'puntas', 'munequeras', 'cinta', 'rayas', 'rayasPantalon', 'cuadros', 'zapatillas']);

/** Colores elegidos a mano donde girar el tono no basta: metal, roca y papel apenas tienen. */
const A_MANO: Partial<Record<string, Partial<Personaje['aspecto']>>> = {
  mota: { torso: 0xfaf3e0, pantalon: 0xfaf3e0, espinillas: 0xfaf3e0, pelo: 0xffd23f, cinturon: 0xf2b632, botas: 0xf2b632, miga: 0xffe14d },
  punto: { piel: 0x1240c8, pelo: 0x1240c8, torso: 0x1240c8, guantes: 0xffffff, cinturon: 0xffffff, pantalon: 0x1240c8, botas: 0xffffff },
  novale: { gorro: true, corona: 0xff4fa0, toalla: [0xff8ac4, 0xffe14d], torso: 0xfff3fa, camiseta: 0x7a5cff, pantalon: 0x7a5cff, cinturon: 0xffe14d, medias: [0x59d8ff, 0xff4fa0], botas: 0x59d8ff, botasDos: [0x59d8ff, 0xff4fa0], pelo: 0x3a2118 },
  chiripa: { torso: 0xf2b632, gabardina: 0xfff6d8, capucha: 0xd9962a, botones: 0xffffff, munequeras: 0xfff6d8, cinturon: 0xd9962a, trebol: 0xffd23f, gato: 0xfaf7f0, pantalon: 0xfff6d8, espinillas: 0xfff6d8, botas: 0xd9962a, pelo: 0x7a4a1c },
  luego: { torso: 0x7a5cff, capucha: 0x5f42e0, munequeras: 0x5f42e0, cinturon: 0x5f42e0, pelo: 0xff8ac4, despertador: 0xffd23f, pantalon: 0x2c2748, espinillas: 0x2c2748, botas: 0xffd23f },
  carrete: { torso: 0x3a1f6a, pantalon: 0x3a1f6a, traje: { claro: 0xff4a6a, oscuro: 0x1a0f2a } },
  polo: { torso: 0x3a3f55, traje: { claro: 0xffe14d, oscuro: 0x9a4fff } },
  zarza: { piel: 0xf2a03a, pelo: 0xb5702a, torso: 0x6a3a2a, mofletes: 0xffe08a, traje: { claro: 0xe8452f, oscuro: 0x7a2f1f } },
  jaque: { torso: 0xb01e3a, gabardina: 0xffe0a0, camiseta: 0xffe0a0, guantes: 0xffe0a0, pantalon: 0xffe0a0, espinillas: 0xffe0a0, cuadros: 0xb01e3a, botas: 0xb01e3a, pelo: 0x2a1016, traje: { claro: 0xffe0a0, oscuro: 0xb01e3a } },
  tiriton: { torso: 0xffb3cf, piel: 0xff8ab8, guantes: 0xfff3df, bufanda: 0x7a4a34, traje: { claro: 0xffe3ee, oscuro: 0x7a4a34 } },
  remiendo: { piel: 0xffd0e4, torso: 0xff8ac4, mangas: 0x8fe0ff, pantalon: 0xfff08a, pelo: 0xb79aff, traje: { claro: 0xffffff, oscuro: 0x7a2f6a } },
  vidriera: { piel: 0xffe9d8, tinte: [0xff5a3c, 0xff8a3a, 0xffd34a, 0xff4f8f, 0xb03ac8, 0xffb08a], traje: { claro: 0xfff0b0, oscuro: 0x3a1030 }, torso: 0xff5a3c, pantalon: 0xb03ac8, pelo: 0xff4f8f },
  pliegue: { piel: 0x23346e, torso: 0x23346e, botas: 0x23346e, pelo: 0x59d8ff, pantalon: 0x59d8ff, cinturon: 0xffffff, traje: { claro: 0xffffff, oscuro: 0x0c1230 } },
  cirio: { piel: 0xb3202e, torso: 0xb3202e, botas: 0xb3202e, pantalon: 0x7d1522, pelo: 0xff7a1a, cinturon: 0xffd23f, traje: { claro: 0xffd23f, oscuro: 0x1d0a10 } },
  azogue: { piel: 0xffcb45, torso: 0xffcf4d, botas: 0xffcf4e, pelo: 0xffe08a, pantalon: 0xe0662a, cinturon: 0xe0662a, traje: { claro: 0xffe9a8, oscuro: 0xe0662a } },
  calambre: { piel: 0x12301c, torso: 0x4dff4a, botas: 0x4dff4b, pelo: 0xffc21f, pantalon: 0xffc21e, cinturon: 0xffffff, traje: { claro: 0xffffff, oscuro: 0x0c2014 } },
  antifaz: { piel: 0x6a0f2c, torso: 0x9c1740, botas: 0x9c1741, pelo: 0xffc93a, pantalon: 0x7a1234, cinturon: 0xffc93b, tinte: [0xffc93a, 0xff4fa0, 0x22c7b8, 0xffffff], traje: { claro: 0xffc93a, oscuro: 0x5a0d26 } },
  eclipse: { piel: 0x1c2740, torso: 0xeef2ff, botas: 0xeef2fe, pelo: 0x2fa8ff, pantalon: 0xc9d4ee, cinturon: 0x35d6ff, traje: { claro: 0x35d6fe, oscuro: 0x33508f } },
  pesadilla: { piel: 0xc9508f, torso: 0xb8438c, botas: 0xb8438d, pelo: 0xffd1ec, ojos: 0x4fe0ff, pantalon: 0xff8cc6, cinturon: 0xfff3c4, traje: { claro: 0xfff3c5, oscuro: 0x8a2f74 } },
  error: { piel: 0x24381f, torso: 0x2f4a26, botas: 0x2f4a27, pelo: 0xd8f07a, ojos: 0xd8f07b, pantalon: 0x29411f, cinturon: 0xa8c84a, tinte: [0x9bbc0f, 0x8bac0f, 0x306230, 0xd8f07a, 0x5f8f2a], traje: { claro: 0x4a6e36, oscuro: 0x1a2a16 } },
  bestia: { piel: 0xe2c6a5, torso: 0x2f6f9e, botas: 0x7a4a2a, ojos: 0x35d6ff, pantalon: 0x24506f, cinturon: 0xffc93a, tinte: [0xf2f6ff, 0x9fd0f5, 0x6fa8d8, 0x3f6fc0], traje: { claro: 0xfff3dc, oscuro: 0x1d3f5c } },
  jefe: { piel: 0xe8e2d2, torso: 0xf3ecda, botas: 0xf3ecdb, pelo: 0xd8cfb8, ojos: 0x2fd0ff, pantalon: 0xd8cfb9, cinturon: 0x2a5fc0, tinte: [0x2fd0ff, 0x4aa8ff, 0xffc93a, 0xfff6e0], traje: { claro: 0xfff3c9, oscuro: 0xb8995a } },
  dragon: { piel: 0x2f9d72, torso: 0x2f9d73, botas: 0x2f9d74, pelo: 0x1f6f52, ojos: 0xff5fa2, pantalon: 0x237a59, cinturon: 0xfff0b8, tinte: [0xfff0b8, 0x3fe0ff, 0xf28ab8, 0xfff6de], traje: { claro: 0xffffff, oscuro: 0x145a40 } },
  golem: { piel: 0x4a3238, torso: 0x4a3239, botas: 0x35232a, pelo: 0xff7a1e, ojos: 0xffd23e, pantalon: 0x35232b, cinturon: 0xff7a20, tinte: [0xffd23f, 0xff7a1f, 0xffc93a, 0x7a3f2a], traje: { claro: 0x6a4850, oscuro: 0x3f4354 } },
  arana: { piel: 0xcfe9f7, torso: 0x2f5f8f, botas: 0x24507c, pelo: 0xf2fbff, ojos: 0x2fd8ff, pantalon: 0x2f5f90, cinturon: 0x9fe8ff, tinte: [0x2fd9ff, 0xffffff, 0xd9e6f2, 0x3f8fd0], traje: { claro: 0x8fd8f5, oscuro: 0x2f5f8e } },
  mimico: { piel: 0x3f8f6a, torso: 0x2c2a3a, botas: 0x3f8f6b, pelo: 0x2c2a3b, ojos: 0x8fff5a, pantalon: 0x1a1824, cinturon: 0x7fe0b0, tinte: [0x8fff5b, 0x7fe36a, 0x9fd8c0, 0x123a2a], traje: { claro: 0xe8ffe0, oscuro: 0x14121c } },
  enterrador: { piel: 0xf2ead8, torso: 0xf2ead9, botas: 0xd9c9a8, pelo: 0x7a2a1a, ojos: 0xffb03e, pantalon: 0x8a3a24, cinturon: 0xffc93b, tinte: [0xffb03f, 0xffc93a, 0xff7a3a, 0x4a1408], traje: { claro: 0xfff6e0, oscuro: 0x7a2a1b } },
  tresmuertes: { piel: 0xe0c0a8, torso: 0xe9e4ee, botas: 0x8f8aa0, pelo: 0x3a3550, ojos: 0x3affc0, pantalon: 0xb9b2c8, cinturon: 0x5a5470, tinte: [0x6ad0b0, 0xfffaf0, 0xc79bff, 0x8fe8d0], traje: { claro: 0x2fb89a, oscuro: 0xf6f3fa } },
  cuervo: { piel: 0xf6d9c8, torso: 0x4f8fc9, botas: 0xff8a6a, pelo: 0xf2f4fb, ojos: 0xff5a8a, pantalon: 0xdfe4f2, cinturon: 0xffd25a, tinte: [0xf2f4fc, 0xa9c4ff, 0xff9a5a, 0x3f7fc0], traje: { claro: 0x9fc4ff, oscuro: 0xd5dcf0 } },
  viboras: { piel: 0xffd0c0, torso: 0x2a3a7a, botas: 0xc23a5a, pelo: 0xff6a5a, ojos: 0x5affea, pantalon: 0xe8486a, cinturon: 0xffe08a, tinte: [0xe8486b, 0xfff0d8, 0xffd35a, 0xff9a4a], traje: { claro: 0xf6e8f0, oscuro: 0x5a1a4a } },
  kraken: { piel: 0xff7a6a, torso: 0xf0c24a, botas: 0xb8822a, pelo: 0x8a2a3a, ojos: 0x5affd8, pantalon: 0xd9a83a, cinturon: 0xc23a4a, tinte: [0xff7a6b, 0xffe0c8, 0xfff0a0, 0x1fb89a], traje: { claro: 0xffd75a, oscuro: 0x7a3a2a } },
  caido: { piel: 0xffefe0, torso: 0xfff8e8, botas: 0xffd75c, pelo: 0xffe9b0, ojos: 0x3ab8ff, pantalon: 0xf0dca0, cinturon: 0xffc93a, tinte: [0xffffff, 0xffe08a, 0xffd23f, 0x4ac8ff], traje: { claro: 0xfffcf0, oscuro: 0xd9a83a } },
  sinsol: { piel: 0xffe9d2, torso: 0xffd45a, botas: 0xc98a2a, pelo: 0xfff4d0, ojos: 0xff8a1f, pantalon: 0xf4e6c8, cinturon: 0xff9a3a, tinte: [0xfffaf0, 0xffc23a, 0xffd23e, 0xff8a2a], traje: { claro: 0xfffdf6, oscuro: 0xd9a24a } },
  tajo: { piel: 0xa8c4e8, torso: 0xe8f2ff, botas: 0x8aa4c8, pelo: 0x5a8ae0, ojos: 0x4affff, pantalon: 0xc8d8f0, cinturon: 0xb8c8e0, tinte: [0xf4faff, 0x4ac8ff, 0xc0d4ee, 0xffffff], traje: { claro: 0xffffff, oscuro: 0x6a86b4 } },
  bufon: { piel: 0xfff6dc, torso: 0xf2b21e, botas: 0xc98410, pelo: 0xf0b01c, ojos: 0x3cf0ff, pantalon: 0x7a4a08, cinturon: 0xfff0a8, tinte: [0xf4b41f, 0x7c4c0a, 0xfff2ac, 0xf07a12, 0xffffff], traje: { claro: 0xfffbe8, oscuro: 0x6a3e06 } },
};

const c = new THREE.Color();
const hsl = { h: 0, s: 0, l: 0 };

function tenir(color: number, clave: string, skin: IdSkin, giro: number) {
  c.setHex(color).getHSL(hsl, THREE.SRGBColorSpace);
  // A los blancos y grises se les da color: si no, la especial no se notaría.
  if (skin === 'especial' && clave === 'tinte' && hsl.s < 0.4 && hsl.l > 0.3) c.setHSL(giro / 360, 0.75, Math.min(0.78, hsl.l), THREE.SRGBColorSpace);
  else if (skin === 'especial') c.setHSL((hsl.h + giro / 360) % 1, Math.min(1, hsl.s * 1.1), hsl.l < 0.4 ? hsl.l * 0.75 + 0.13 : hsl.l, THREE.SRGBColorSpace);
  else if (ADORNOS.has(clave)) return skin === 'negra' ? 0xd9a83a : 0x7fa6d6;
  else if (skin === 'negra') c.setHSL(hsl.h, hsl.s * 0.3, 0.07 + hsl.l * 0.2, THREE.SRGBColorSpace);
  else c.setHSL(hsl.h, hsl.s * 0.18, 0.64 + hsl.l * 0.33, THREE.SRGBColorSpace);
  return c.getHex();
}

export function conSkin(p: Personaje, skin: IdSkin): Personaje {
  if (skin === 'original') return p;
  const a = p.aspecto;
  if (p.id === 'ciro') return { ...p, aspecto: { ...a, ...DE_CIRO[skin] } };
  const giro = ESPECIALES[p.id]?.[1] ?? 180;
  // En los humanos cambia la ropa y el pelo, nunca la piel.
  const humano = !a.animal && !a.cola;
  const recorrer = (v: unknown, clave: string): unknown => {
    if (FIJOS.has(clave)) return v;
    if (typeof v === 'number') return humano && v === a.piel ? v : tenir(v, clave, skin, giro);
    if (Array.isArray(v)) return v.map((x) => recorrer(x, clave));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, recorrer(x, k)]));
    return v;
  };
  const aspecto = { ...(recorrer(a, '') as Personaje['aspecto']), ...(skin === 'especial' ? A_MANO[a.animal ?? p.id] : undefined) };
  return { ...p, aspecto, ...(p.formas && { formas: p.formas.map((f) => conSkin(f, skin)) }) };
}
