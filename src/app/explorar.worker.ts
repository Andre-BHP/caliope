/// <reference lib="webworker" />
/**
 * Las estrellas por explorar: baja el catalogo de Wikidata ya preparado (herramientas/explorar.py), lo guarda aqui
 * y manda a la pagina solo lo que se dibuja y lo que se pide. Asi 30 mil poetas no detienen la animacion.
 */
import { colorEstrella } from '../motor/estilos';

type Fecha = number | [number, number]; // anio, o [anio, precision]: 8 decada, 7 siglo
interface Catalogo {
  fecha: string; q: number[]; n: string[]; o: (string | 0)[]; a: Fecha[]; b: Fecha[]; p: number[]; l: (number | number[])[];
  lugares: [string, string][]; lenguas: [string, string][]; wikisource: [number, string, string][];
  aparte: Record<string, Aparte>;
}
/** Quien no se puede leer aqui por derechos: biografia propia, desde cuando sera libre y a donde ir. Ningun verso. */
export interface Aparte { es: string; en: string; libre: [string, string]; enlaces: [string, string][] }
export interface FichaEstrella { i: number; q: number; nombre: string; original: string; nac: Fecha; muerte: Fecha; lugar: [string, string] | null; lenguas: [string, string][]; wikisource: string | null; aparte: Aparte | null }
export interface Estrellas { total: number; pos: Float32Array; col: Float32Array; tam: Float32Array; fase: Float32Array }

const plano = (s: string) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
let c: Catalogo, nombres: string[] | null = null, pos: Float32Array, sectores: number[][] = [];
const enlaces = new Map<number, string>();

function sorteo(s: number) {
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function ficha(i: number): FichaEstrella {
  const l = c.l[i];
  return { i, q: c.q[i], nombre: c.n[i], original: c.o[i] || '', nac: c.a[i], muerte: c.b[i], lugar: c.p[i] ? c.lugares[c.p[i] - 1] : null, lenguas: (Array.isArray(l) ? l : [l]).map((k) => c.lenguas[k]), wikisource: enlaces.get(i) ?? null, aparte: c.aparte?.[c.q[i]] ?? null };
}

/** Del centro a la orilla van de los que murieron primero a los mas cercanos a 1925. El lugar sale de su numero: siempre es el mismo. */
function colocar(rampa: number[][], verdad: number, brillo: number, sectores: number[][]): Estrellas {
  const n = c.q.length, col = new Float32Array(n * 3), tam = new Float32Array(n), fase = new Float32Array(n);
  pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const azar = sorteo(c.q[i]), gauss = () => (azar() + azar() + azar() - 1.5) / 1.5, b = Math.floor(azar() * 3), fino = azar() < 0.62;
    const t = Math.max(0.02, Math.min(1.1, 0.03 + (i / n) ** 0.72 * 1.02 + gauss() * 0.05)), ancho = fino ? 0.24 + 0.36 * t : 0.8 + 1.2 * t;
    const r = 10.6 * (0.1 + 0.9 * t ** 0.85), a = (b * 2 * Math.PI) / 3 + 2.4 * t * Math.PI;
    let x = Math.cos(a) * r + gauss() * ancho, z = Math.sin(a) * r + gauss() * ancho;
    // fuera de los sectores: ahi viven los planetas de quien si tiene poemas
    for (const [sx, sz, sr] of sectores) {
      const dx = x - sx, dz = z - sz, d = Math.hypot(dx, dz);
      if (d < sr) { const k = sr / Math.max(d, 0.01); x = sx + (d < 0.01 ? sr : dx * k); z = sz + dz * k; }
    }
    pos.set([x, gauss() * 0.3 * (1.2 - Math.min(t, 1)), z], i * 3);
    // casi todas tenues; unas pocas mas claras
    const m = azar() ** -0.4 - 1, s = Math.min(11, 3.6 + m * 1.7), k = (0.5 + azar() * 0.4) * brillo;
    const u = Math.min(0.999, Math.max(0, t)) * (rampa.length - 1), e = Math.floor(u), f = u - e, v = verdad * (0.5 + azar() * 0.5), real = colorEstrella(0.1 + azar() * 1.2);
    for (let q = 0; q < 3; q++) col[i * 3 + q] = ((rampa[e][q] * (1 - f) + rampa[e + 1][q] * f) * (1 - v) + (real[q] / 255) * v) * k;
    tam[i] = s; fase[i] = azar() * 10;
    if (c.aparte?.[c.q[i]]) { tam[i] = 17; col.set([1, 0.42, 0.3], i * 3); } // la que no se puede leer: roja y grande, no se confunde con las demas
  }
  return { total: n - Object.keys(c.aparte ?? {}).length, pos: pos.slice(), col, tam, fase };
}

addEventListener('message', async ({ data }: MessageEvent) => {
  if (data.url) {
    const r = await fetch(data.url).catch(() => null);
    if (!r?.ok) return postMessage({ estrellas: null });
    c = await r.json();
    for (const [i, w, t] of c.wikisource) enlaces.set(i, `https://${w ? w + '.' : ''}wikisource.org/wiki/${encodeURIComponent(t.replace(/ /g, '_')).replace(/%3A/g, ':').replace(/%2F/g, '/')}`);
    sectores = data.sectores;
    const estrellas = colocar(data.rampa, data.verdad, data.brillo, data.sectores);
    postMessage({ estrellas }, [estrellas.pos.buffer, estrellas.col.buffer, estrellas.tam.buffer, estrellas.fase.buffer] as Transferable[]);
  } else if (data.rampa) {
    const { col } = colocar(data.rampa, data.verdad, data.brillo, sectores); // mismos lugares, otros colores
    postMessage({ pide: data.pide, col }, [col.buffer] as Transferable[]);
  } else if (data.ver !== undefined) postMessage({ pide: data.pide, ficha: data.ver < c.q.length ? ficha(data.ver) : null });
  else if (data.qid) { const i = c.q.indexOf(data.qid); postMessage({ pide: data.pide, ficha: i < 0 ? null : ficha(i) }); }
  else if (data.busca) {
    nombres ??= c.n.map((n, i) => '\n' + plano(n) + (c.o[i] ? '\n' + plano(c.o[i] as string) : ''));
    const q = data.busca as string, primero: number[] = [], luego: number[] = [];
    for (let i = 0; i < nombres.length; i++) { const k = nombres[i].indexOf(q); if (k >= 0) (nombres[i][k - 1] === '\n' ? primero : luego).push(i); }
    postMessage({ pide: data.pide, q, lista: [...primero, ...luego].slice(0, data.tope).map(ficha), cuantas: primero.length + luego.length });
  }
});
