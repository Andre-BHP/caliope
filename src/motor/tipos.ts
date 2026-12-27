import { LENGUAS } from './lenguas';

/** Datos que carga la pagina (los escribe herramientas/posiciones.py). */
export interface Autor {
  id: string;
  nombre: string;
  nac: number | null;
  muerte: number;
  f?: [string, string]; // siglo, en espanol e ingles, cuando no hay anio de muerte: `muerte` es entonces aproximada y no se muestra
  pais: string | null;
  idioma: Idioma;
  g: Region;
  xyz: [number, number, number];
  n: number;
  r: number; // radio del sector
  w?: string; // pagina del autor en Wikisource
  e: Estilo; // como se viste la pagina con este autor: sale de su epoca (herramientas/epocas.py)
  o?: string; // nombre en su escritura original
  p?: 1; // poco conocido: pagina en menos de 15 Wikipedias
}

/** Atlas iluminado hasta 1600, observatorio antiguo hasta 1850, cabina de viaje despues. */
export type Estilo = 'atlas' | 'observatorio' | 'cabina';

/** Region del mundo segun su pais (herramientas/regiones.py). */
export type Region = 'af' | 'oc' | 'as' | 'am' | 'eu';
export const REGIONES: Record<Region, [string, string]> = { af: ['África', 'Africa'], oc: ['Oceanía', 'Oceania'], as: ['Asia', 'Asia'], am: ['América', 'Americas'], eu: ['Europa', 'Europe'] };

export interface Poema {
  id: string;
  t: string; // titulo
  a: string; // id del autor
  l: Idioma;
  y: number | null; // anio, si se conoce
  xyz: [number, number, number];
  v: string[]; // vecinos mas cercanos (recomendaciones y camino de luz)
  n: number; // versos
  c: string; // dos cifras: primer y segundo tema de sus palabras (herramientas/climas.py)
  m?: string; // lo que nombra: cifras de MOTIVOS (herramientas/motivos.py)
  p?: [string, number][]; // partes (cantos, libros): nombre y versos
}

/** Radio del planeta segun su extension (el mismo que usa herramientas/posiciones.py). */
export const radioPlaneta = (versos: number) => 0.0118 + 0.0045 * Math.log2(1 + versos / 14);

export interface Parte {
  argumento?: string; // resumen en prosa que abre el canto (La Araucana)
  nombre: string;
  verso: number; // linea donde empieza dentro del texto
  versos: number;
  fuente: string;
}

export interface Texto {
  id: string;
  t: string;
  texto: string;
  fuente: string;
  licencia: string;
  e?: string; // dedicatoria, epigrafe o fecha que va antes del primer verso
  c?: string[]; // palabras del poema que decidieron su mundo
  partes?: Parte[];
}

export type Idioma = keyof typeof LENGUAS;

export interface Galaxia {
  autores: Autor[];
  poemas: Poema[];
}

export const IDIOMAS = Object.keys(LENGUAS) as Idioma[];

/** Pais de hoy de los estados historicos que trae Wikidata: solo para contar paises sin repetirlos. */
const HOY: [RegExp, string][] = [
  [/^(Reino Unido|Reino de Inglaterra|Reino de Gran Bretaña|Inglaterra)/, 'Reino Unido'],
  [/^Reino de Francia/, 'Francia'], [/^(Reino de España|Corona de Castilla)/, 'España'], [/^Reino de Portugal/, 'Portugal'],
  [/^Imperio del Brasil/, 'Brasil'], [/^(Reino de Italia|República de (Florencia|Venecia|Siena)|Estados Pontificios)/, 'Italia'],
  [/^(Reino de (Prusia|Wurtemberg|Baviera)|Ducado de|Sacro Imperio|Hesse)/, 'Alemania'], [/^Imperio aust/, 'Austria'],
  [/^(Imperio ruso|Rusia|República Rusa|República Socialista)/, 'Rusia'], [/^dinastía/, 'China'], [/^Raj/, 'India'],
  [/^Virreinato del Perú/, 'Perú'], [/Filipinas/, 'Filipinas'], [/^Imperio español/, 'Cuba'],
];
export const paisDeHoy = (p: string) => HOY.find(([r]) => r.test(p))?.[1] ?? p;

/** 4720 -> 4,720 (toLocaleString tarda demasiado la primera vez en un celular). */
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
