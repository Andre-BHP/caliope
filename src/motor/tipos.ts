/** Datos que carga la pagina (los escribe herramientas/posiciones.py). */
export interface Autor {
  id: string;
  nombre: string;
  nac: number | null;
  muerte: number;
  pais: string | null;
  idioma: Idioma;
  xyz: [number, number, number];
  n: number;
  r: number; // radio del sector
  w?: string; // pagina del autor en Wikisource
  o?: string; // nombre en su escritura original (ruso, chino)
}

export interface Poema {
  id: string;
  t: string; // titulo
  a: string; // id del autor
  l: Idioma;
  y: number | null; // anio, si se conoce
  xyz: [number, number, number];
  v: string[]; // vecinos mas cercanos (recomendaciones y camino de luz)
  n: number; // versos
  p?: [string, number][]; // partes (cantos, libros): nombre y versos
}

/** Radio del planeta segun su extension (el mismo que usa herramientas/posiciones.py). */
export const radioPlaneta = (versos: number) => 0.007 + 0.0045 * Math.log2(1 + versos / 14);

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
  partes?: Parte[];
}

export type Idioma = 'es' | 'en' | 'fr' | 'pt' | 'it' | 'de' | 'ru' | 'zh';

export interface Galaxia {
  autores: Autor[];
  poemas: Poema[];
}

export const NOMBRE_IDIOMA: Record<Idioma, string> = {
  es: 'Español', en: 'Inglés', fr: 'Francés', pt: 'Portugués', it: 'Italiano', de: 'Alemán', ru: 'Ruso', zh: 'Chino clásico',
};
export const IDIOMAS = Object.keys(NOMBRE_IDIOMA) as Idioma[];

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
