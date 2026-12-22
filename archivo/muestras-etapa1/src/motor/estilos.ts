import { Idioma } from './tipos';

export type IdEstilo = 'nebulosa' | 'atlas' | 'tipos';

/** Lo que cambia entre las tres muestras. La escena y los datos son los mismos. */
export interface Estilo {
  id: IdEstilo;
  nombre: string;
  idioma: Record<Idioma, string>; // color de los poemas por idioma
  aditivo: boolean; // luz que se suma (fondo oscuro) o tinta que tapa (papel)
  autor: 'destello' | 'grabado' | 'letra';
  poema: 'halo' | 'tinta' | 'glifo';
  camino: string;
  polvo: string | null;
  rejilla: string | null; // circulos de carta celeste
  lineasAutor: string | null; // constelacion de cada autor (arbol minimo entre sus poemas)
  opLineas: number;
  nube: string | null; // color de mezcla de la nebulosa
  tamPoema: number;
  tamAutor: number;
}

export const ESTILOS: Record<IdEstilo, Estilo> = {
  nebulosa: {
    id: 'nebulosa',
    nombre: 'Nebulosa',
    idioma: { es: '#ffc27a', en: '#9fd0ff', fr: '#ff9ec4', pt: '#a6f0a8', it: '#ff8f6b', de: '#bca8ff', ru: '#7fe6dc', zh: '#e9f27a' },
    aditivo: true,
    autor: 'destello',
    poema: 'halo',
    camino: '#fff1c9',
    polvo: '#8f8cff',
    rejilla: null,
    lineasAutor: '#b6a6ff',
    opLineas: 0.09,
    nube: '#6a4fd8',
    tamPoema: 13,
    tamAutor: 40,
  },
  atlas: {
    id: 'atlas',
    nombre: 'Atlas de tinta',
    idioma: { es: '#7a3b1d', en: '#1f3a63', fr: '#5b2a4e', pt: '#2f5a3a', it: '#8a5a12', de: '#3c3c6e', ru: '#1f5b5e', zh: '#7c1d2a' },
    aditivo: false,
    autor: 'grabado',
    poema: 'tinta',
    camino: '#b3261e',
    polvo: null,
    rejilla: '#6b5a43',
    lineasAutor: '#4a3c2c',
    opLineas: 0.2,
    nube: null,
    tamPoema: 9,
    tamAutor: 40,
  },
  tipos: {
    id: 'tipos',
    nombre: 'Tipos móviles',
    idioma: { es: '#efe7d6', en: '#b4d0da', fr: '#ecc0b4', pt: '#c3dcb8', it: '#ead1a0', de: '#cbc3ea', ru: '#addcd4', zh: '#e9b0a8' },
    aditivo: false,
    autor: 'letra',
    poema: 'glifo',
    camino: '#ff5a36',
    polvo: '#efe7d6',
    rejilla: null,
    lineasAutor: '#efe7d6',
    opLineas: 0.1,
    nube: null,
    tamPoema: 17,
    tamAutor: 30,
  },
};

/**
 * Color de estrella segun el indice B-V (formula de Ballesteros, 2012).
 * Copiado de «Mientras tanto, arriba» (src/motor/dibujo/base.ts, MIT, Andre-BHP).
 */
export function colorEstrella(bv: number): [number, number, number] {
  const b = Math.max(-0.4, Math.min(2, bv));
  const t = (4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62))) / 100;
  const lim = (x: number) => Math.max(0, Math.min(255, x));
  return [
    t <= 66 ? 255 : lim(329.7 * (t - 60) ** -0.1332),
    t <= 66 ? lim(99.47 * Math.log(t) - 161.12) : lim(288.12 * (t - 60) ** -0.0755),
    t >= 66 ? 255 : t <= 19 ? 0 : lim(138.52 * Math.log(t - 10) - 305.04),
  ];
}

/** Autores mas antiguos, estrellas mas rojas; los mas cercanos a 1925, mas azules. */
export const bvDeAutor = (muerte: number): number => {
  const t = Math.max(0, Math.min(1, (muerte - 1450) / (1925 - 1450)));
  return 1.55 - t * 1.7;
};
