import { Poema } from './tipos';

/* Reglas de la galaxia que no necesitan Three.js: la pagina las usa sin esperar al motor. */

export type TipoCiudad = 'caserío' | 'pueblo' | 'ciudad' | 'metrópoli';
/** Clase de poblacion segun los versos que tiene dentro. */
export const tipoCiudad = (versos: number): TipoCiudad => (versos < 18 ? 'caserío' : versos < 150 ? 'pueblo' : versos < 600 ? 'ciudad' : 'metrópoli');
/** Que tan grande es dentro de su clase, de 0 a 1: un pueblo de 140 versos no mide lo mismo que uno de 20. */
export const tamanoCiudad = (versos: number): number => {
  const [a, b] = versos < 18 ? [2, 18] : versos < 150 ? [18, 150] : versos < 600 ? [150, 600] : [600, 1400];
  return Math.max(0, Math.min(1, Math.log(versos / a) / Math.log(b / a)));
};

export const TIPO_EN: Record<TipoCiudad, string> = { caserío: 'hamlet', pueblo: 'town', ciudad: 'city', metrópoli: 'metropolis' };

/** Hash deterministico de un texto (para que cada planeta tenga siempre las mismas bandas). */
export function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

/**
 * Los nueve temas que cuenta herramientas/climas.py en el texto de cada poema, en el mismo orden.
 * `tinta`: tono de, tono a, saturacion, luz de, luz a. El primer tema decide el mundo; el segundo, su otro color.
 */
export const TEMAS: { nombre: string; mundo: string; name: string; world: string; tinta: [number, number, number, number, number] }[] = [
  { nombre: 'fuego', mundo: 'mundo de fuego', name: 'fire', world: 'fire world', tinta: [-0.05, 0.09, 0.88, 0.46, 0.6] },
  { nombre: 'agua', mundo: 'mundo de agua', name: 'water', world: 'water world', tinta: [0.5, 0.62, 0.72, 0.42, 0.54] },
  { nombre: 'noche', mundo: 'mundo de noche', name: 'night', world: 'night world', tinta: [0.63, 0.78, 0.55, 0.36, 0.52] },
  { nombre: 'luz', mundo: 'mundo de luz', name: 'light', world: 'world of light', tinta: [0.09, 0.15, 0.85, 0.6, 0.7] },
  { nombre: 'flor', mundo: 'mundo en flor', name: 'flower', world: 'world in bloom', tinta: [0.86, 0.98, 0.72, 0.6, 0.72] },
  { nombre: 'bosque', mundo: 'mundo de campo y bosque', name: 'forest', world: 'world of field and forest', tinta: [0.19, 0.38, 0.38, 0.32, 0.46] },
  { nombre: 'hielo', mundo: 'mundo de hielo', name: 'ice', world: 'ice world', tinta: [0.5, 0.6, 0.6, 0.66, 0.78] },
  { nombre: 'piedra', mundo: 'mundo de piedra', name: 'stone', world: 'stone world', tinta: [0.02, 0.1, 0.42, 0.42, 0.56] },
  { nombre: 'viento', mundo: 'mundo de viento', name: 'wind', world: 'wind world', tinta: [0.44, 0.74, 0.42, 0.54, 0.68] },
];
export const climaDe = (p: Poema): [number, number] => [Number(p.c[0]), Number(p.c[1])];

/** Lo que solo tiene una obra: 1 abismo de nueve gradas, 2 montana de siete terrazas en el mar, 3 nueve esferas de luz, 4 cordillera nevada, 5 el huerto de cuatro rios en medio del fuego, 6 la carpa. */
export const OBRAS: Record<string, number> = {
  'it-dante-alighier-inferno': 1, 'it-dante-alighier-purgatorio': 2, 'it-dante-alighier-paradiso': 3,
  'es-alonso-de-erci-la-araucana-primera-pa': 4, 'es-alonso-de-erci-la-araucana-segunda-pa': 4, 'es-alonso-de-erci-la-araucana-tercera-pa': 4,
  'en-john-milton-paradise-lost': 5, 'es-ramon-lopez-ve-memorias-del-circo': 6,
};

/** Generador con semilla (mismo dibujo en cada carga). */
export function sorteo(semilla: number): () => number {
  let s = semilla >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Camino mas corto por la red de poemas cercanos, en cualquier sentido. Vacio si no hay. */
export function caminoEntre(poemas: Poema[], desde: string, hasta: string): string[] {
  const vecinos = new Map(poemas.map((p) => [p.id, [...p.v]]));
  for (const p of poemas) for (const v of p.v) vecinos.get(v)?.push(p.id);
  const previo = new Map<string, string | null>([[desde, null]]);
  const cola = [desde];
  while (cola.length) {
    const x = cola.shift()!;
    if (x === hasta) break;
    for (const y of vecinos.get(x) ?? []) if (!previo.has(y)) { previo.set(y, x); cola.push(y); }
  }
  if (!previo.has(hasta)) return [];
  const res: string[] = [];
  for (let x: string | null = hasta; x; x = previo.get(x) ?? null) res.unshift(x);
  return res;
}
