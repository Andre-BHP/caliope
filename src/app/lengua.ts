import { computed, Injectable, signal } from '@angular/core';
import type { Autor, Idioma, Poema } from '../motor/tipos';

/** En que se lee la pagina: en espanol, en ingles, o cada poema como se escribio (con los botones en espanol). */
export type Lengua = 'es' | 'en' | 'original';
export const LENGUAS: Lengua[] = ['es', 'en', 'original'];
type Ui = 'es' | 'en';

/** public/datos/nombres-<l>.json (herramientas/traducciones.py). */
interface Nombres {
  a: Record<string, string>; // autores cuyo nombre cambia en este idioma
  c: Record<string, string>; // nombre corto en su escritura (ruso, chino)
  t: Record<string, string>; // titulos traducidos
  p: Record<string, string[]>; // partes con nombre propio
  k: Record<string, string>; // paises
  tr: string[]; // autores con alguna traduccion
  n: { enteros: number; empezados: number };
}
interface Traducido { texto?: string; partes?: Record<string, string>; resumen?: string[] }
/** Renglones traducidos, uno por renglon del original; donde aun no hay traduccion, undefined. */
export interface Traduccion { lineas: (string | undefined)[]; resumen: string[] | null; entera: boolean }

export interface Ficha {
  bio: string;
  nace: string;
  muere: string;
  pais: string;
  fuentes: { t: string; u: string }[];
  empezar?: string;
  retrato?: { autor: string; fecha: string; licencia: string; pagina: string; alto: number; ancho: number };
}

const IDIOMA_EN: Record<Idioma, string> = { es: 'Spanish', en: 'English', fr: 'French', pt: 'Portuguese', it: 'Italian', de: 'German', ru: 'Russian', zh: 'Classical Chinese' };
const IDIOMA_ES: Record<Idioma, string> = { es: 'Español', en: 'Inglés', fr: 'Francés', pt: 'Portugués', it: 'Italiano', de: 'Alemán', ru: 'Ruso', zh: 'Chino clásico' };
const PARTE: Record<string, Record<Ui, string>> = { Canto: { es: 'Canto', en: 'Canto' }, Book: { es: 'Libro', en: 'Book' }, Глава: { es: 'Capítulo', en: 'Chapter' }, Rima: { es: 'Rima', en: 'Rhyme' } };

const guardada = (): Lengua | null => {
  try {
    const l = (new URLSearchParams(location.hash.slice(1)).get('lengua') ?? localStorage.getItem('galaxia-lengua')) as Lengua | null;
    return l && LENGUAS.includes(l) ? l : null;
  } catch { return null; }
};

/** Nombres, titulos, textos y letreros en la lengua elegida. Cada archivo se baja solo cuando se pide. */
@Injectable({ providedIn: 'root' })
export class Lenguas {
  /** La que ya se ve; `elegida` cambia al tocar y esta la alcanza cuando llegan sus nombres. */
  readonly elegida = signal<Lengua>(guardada() ?? 'es');
  readonly actual = signal<Lengua>(this.elegida());
  readonly ui = computed<Ui>(() => (this.actual() === 'en' ? 'en' : 'es'));
  private readonly nombres = signal<Partial<Record<Ui, Nombres>>>({});
  private readonly n = computed(() => this.nombres()[this.ui()]);
  /** Cuenta cuantos juegos de nombres hay: el buscador rehace su indice al llegar otro. */
  readonly version = computed(() => Object.keys(this.nombres()).length);
  readonly traducidos = computed(() => this.n()?.n ?? { enteros: 0, empezados: 0 });

  constructor() { this.alDocumento(); }

  private bajados = new Map<string, Promise<unknown>>();
  private bajar<T>(ruta: string): Promise<T | null> {
    if (!this.bajados.has(ruta))
      this.bajados.set(ruta, fetch(`datos/${ruta}.json`).then((r) => { if (!r.ok) throw new Error(ruta); return r.json(); }).catch(() => { this.bajados.delete(ruta); return null; }));
    return this.bajados.get(ruta) as Promise<T | null>;
  }

  /** Nombres de una lengua; si no llegan, la pagina sigue con los originales. */
  async cargar(l: Ui = this.elegida() === 'en' ? 'en' : 'es') {
    if (this.nombres()[l]) return;
    const n = await this.bajar<Nombres>(`nombres-${l}`);
    if (n) this.nombres.update((x) => ({ ...x, [l]: n }));
  }
  /** Los de la otra lengua, para que la busqueda los encuentre tambien. */
  cargarOtra() { return this.cargar(this.ui() === 'es' ? 'en' : 'es'); }

  async poner(l: Lengua) {
    this.elegida.set(l);
    try { localStorage.setItem('galaxia-lengua', l); } catch { /* sin almacenamiento */ }
    await this.cargar();
    if (this.elegida() !== l) return false;
    this.actual.set(l);
    this.alDocumento();
    return true;
  }
  private alDocumento() {
    document.documentElement.lang = this.ui();
    document.title = this.tr('Cien años luz, una galaxia de poemas', 'Cien años luz, a galaxy of poems');
  }

  // ------------------------------------------------------------ letreros y nombres
  tr = (es: string, en: string) => (this.ui() === 'en' ? en : es);
  idioma = (l: Idioma) => (this.ui() === 'en' ? IDIOMA_EN : IDIOMA_ES)[l];
  /** El idioma a media frase: en ingles lleva mayuscula. */
  idiomaMenor = (l: Idioma) => (this.ui() === 'en' ? IDIOMA_EN[l] : IDIOMA_ES[l].toLowerCase());
  pais = (p: string) => this.n()?.k[p] ?? p;
  /** Siempre legible; el nombre en su escritura va aparte y mas chico. */
  autor = (a: Autor) => this.n()?.a[a.id] ?? a.nombre;
  enSuEscritura = (a: Autor) => this.n()?.c[a.id] ?? '';
  letrero = (a: Autor) => { const c = this.enSuEscritura(a); return this.autor(a) + (c ? ' · ' + c : ''); };
  private traducido = (p: Poema) => this.n()?.t[p.id];
  titulo = (p: Poema) => (this.actual() === 'original' ? p.t : (this.traducido(p) ?? p.t));
  langTitulo = (p: Poema): string => (this.actual() === 'original' || !this.traducido(p) ? p.l : this.ui());
  /** El titulo en la otra forma: el original o, leyendo en original, el traducido. */
  otroTitulo = (p: Poema) => { const t = this.traducido(p); return !t ? null : this.actual() === 'original' ? { t, l: this.ui() as string } : { t: p.t, l: p.l as string }; };
  parte = (p: Poema, k: number, nombre: string) => {
    if (this.actual() === 'original') return nombre;
    const propio = this.n()?.p[p.id]?.[k], [, clase, resto] = nombre.match(/^(\S+) (.+)$/) ?? [];
    return propio ?? (PARTE[clase] ? `${PARTE[clase][this.ui()]} ${resto}` : nombre);
  };
  langParte = (p: Poema, k: number, nombre: string): string => (this.parte(p, k, nombre) === nombre ? p.l : this.ui());
  /** Todas las formas conocidas de un titulo y de un nombre, para buscar. */
  aliasTitulo = (p: Poema) => [...new Set([p.t, ...Object.values(this.nombres()).map((n) => n.t[p.id] ?? p.t)])];
  aliasAutor = (a: Autor) => [...new Set([a.nombre, a.o ?? '', ...Object.values(this.nombres()).flatMap((n) => [n.a[a.id] ?? '', n.c[a.id] ?? ''])])].join(' ');

  // ------------------------------------------------------------ textos
  ficha(autor: string) { return this.bajar<Ficha>(`fichas/${this.ui()}/${autor}`); }
  async pinyin(p: Poema) { return (await this.bajar<Record<string, string>>(`pinyin/${p.a}`))?.[p.id]?.split('\n') ?? null; }
  async traduccion(p: Poema, texto: { texto: string; partes?: { verso: number }[] }): Promise<Traduccion | null> {
    if (p.l === this.ui() || !this.n()?.tr.includes(p.a)) return null;
    const x = (await this.bajar<Record<string, Traducido>>(`traducciones/${this.ui()}/${p.a}`))?.[p.id];
    if (!x) return null;
    if (x.texto) return { lineas: x.texto.split('\n'), resumen: x.resumen ?? null, entera: true };
    const lineas: (string | undefined)[] = new Array(texto.texto.split('\n').length);
    for (const [k, t] of Object.entries(x.partes ?? {})) t.split('\n').forEach((l, i) => (lineas[(texto.partes?.[+k]?.verso ?? 0) + i] = l));
    return { lineas, resumen: x.resumen ?? null, entera: false };
  }
}
