import { Poema } from './tipos';

/* Reglas de la galaxia que no necesitan Three.js: la pagina las usa sin esperar al motor. */

export type TipoCiudad = 'caserío' | 'pueblo' | 'ciudad' | 'metrópoli';
export const tipoCiudad = (versos: number): TipoCiudad => (versos < 60 ? 'caserío' : versos < 150 ? 'pueblo' : versos < 600 ? 'ciudad' : 'metrópoli');

export const TIPO_EN: Record<TipoCiudad, string> = { caserío: 'hamlet', pueblo: 'town', ciudad: 'city', metrópoli: 'metropolis' };

/** Hash deterministico de un texto (para que cada planeta tenga siempre las mismas bandas). */
export function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

/** Que mundo es cada poema. Sale de sus datos: partes, numero de versos y, en lo demas, su semilla. */
export const MUNDOS = ['gigante de gas', 'mundo de cristal', 'mundo de mar', 'mundo de brasa', 'desierto', 'mármol con auroras'] as const;
export const MUNDOS_EN = ['gas giant', 'crystal world', 'ocean world', 'ember world', 'desert', 'marble with auroras'] as const;
export function familiaDe(p: Poema): number {
  if (p.p?.length) return 0;
  if (p.n === 14) return 1; // catorce versos, la medida del soneto
  if (p.n >= 60) return 2;
  if (p.n <= 10) return 3;
  return 3 + Math.floor(semilla(p.id + 'm') * 2.999);
}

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
