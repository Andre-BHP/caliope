import { computed, Injectable, signal } from '@angular/core';
import { LENGUAS as HABLAS } from '../motor/lenguas';
import type { Autor, Idioma, Poema } from '../motor/tipos';
import { miles } from '../motor/tipos';

/** En que se lee la pagina: en espanol, en ingles, o cada poema como se escribio (con los botones en espanol). */
export type Lengua = 'es' | 'en' | 'original';
export const LENGUAS: Lengua[] = ['es', 'en', 'original'];
type Ui = 'es' | 'en';

/** public/datos/nombres-<l>.json, y aparte titulos-<l>.json con `t` y `p` (herramientas/traducciones.py). */
interface Nombres {
  a: Record<string, string>; // autores cuyo nombre cambia en este idioma
  c: Record<string, string>; // nombre corto en su escritura (ruso, chino)
  t?: Record<string, string>; // titulos traducidos
  p?: Record<string, string[]>; // partes con nombre propio
  k: Record<string, string>; // paises
  tr: string[]; // autores con alguna traduccion
  n: { enteros: number; empezados: number };
}
interface Traducido { e?: string; texto?: string; partes?: Record<string, string>; resumen?: string[] }
/** Renglones traducidos, uno por renglon del original; donde aun no hay traduccion, undefined. */
export interface Traduccion { e?: string; lineas: (string | undefined)[]; resumen: string[] | null; entera: boolean }

export interface Ficha {
  bio: string;
  nace: string;
  muere: string;
  pais: string;
  fuentes: { t: string; u: string }[];
  empezar?: string;
  retrato?: { autor: string; fecha: string; licencia: string; pagina: string; alto: number; ancho: number };
}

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
  readonly version = computed(() => Object.values(this.nombres()).reduce((s, n) => s + (n.t ? 2 : 1), 0));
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
  /** Titulos de una lengua. La galaxia no los muestra: llegan ya pintada, o antes si el enlace abre un autor o un poema. */
  async cargarTitulos(l: Ui = this.elegida() === 'en' ? 'en' : 'es') {
    const [t] = await Promise.all([this.bajar<Pick<Nombres, 't' | 'p'>>(`titulos-${l}`), this.cargar(l)]), n = this.nombres()[l];
    if (t && n && !n.t) this.nombres.update((x) => ({ ...x, [l]: { ...n, ...t } }));
  }
  /** Todos, tambien los de la otra lengua, para que la busqueda los encuentre. */
  cargarOtra() { return Promise.all([this.cargarTitulos('es'), this.cargarTitulos('en')]); }

  async poner(l: Lengua) {
    this.elegida.set(l);
    try { localStorage.setItem('galaxia-lengua', l); } catch { /* sin almacenamiento */ }
    await this.cargarTitulos();
    if (this.elegida() !== l) return false;
    this.actual.set(l);
    this.alDocumento();
    return true;
  }
  private alDocumento() {
    document.documentElement.lang = this.ui();
    document.title = this.tr('Calíope, una galaxia de poemas', 'Calíope, a galaxy of poems');
  }

  // ------------------------------------------------------------ letreros y nombres
  tr = (es: string, en: string) => (this.ui() === 'en' ? en : es);
  versos = (n: number) => `${miles(n)} ${n === 1 ? this.tr('verso', 'line') : this.tr('versos', 'lines')}`;
  idioma = (l: Idioma) => HABLAS[l][this.ui()];
  /** Anios de vida, o el siglo cuando es lo unico que se sabe. */
  vida = (a: Autor) => a.f?.[this.ui() === 'en' ? 1 : 0] ?? `${a.nac ?? '?'}–${a.muerte}`;
  /** El idioma a media frase: en ingles lleva mayuscula. */
  idiomaMenor = (l: Idioma) => (this.ui() === 'en' ? HABLAS[l].en : HABLAS[l].es.toLowerCase());
  pais = (p: string) => this.n()?.k[p] ?? p;
  /** Siempre legible; el nombre en su escritura va aparte y mas chico. */
  autor = (a: Autor) => this.n()?.a[a.id] ?? a.nombre;
  enSuEscritura = (a: Autor) => this.n()?.c[a.id] ?? '';
  letrero = (a: Autor) => { const c = this.enSuEscritura(a); return this.autor(a) + (c ? ' · ' + c : ''); };
  private traducido = (p: Poema) => this.n()?.t?.[p.id];
  titulo = (p: Poema) => (this.actual() === 'original' ? p.t : (this.traducido(p) ?? p.t));
  langTitulo = (p: Poema): string => (this.actual() === 'original' || !this.traducido(p) ? p.l : this.ui());
  /** El titulo en la otra forma: el original o, leyendo en original, el traducido. */
  otroTitulo = (p: Poema) => { const t = this.traducido(p); return !t ? null : this.actual() === 'original' ? { t, l: this.ui() as string } : { t: p.t, l: p.l as string }; };
  parte = (p: Poema, k: number, nombre: string) => {
    if (this.actual() === 'original') return nombre;
    const propio = this.n()?.p?.[p.id]?.[k], [, clase, resto] = nombre.match(/^(\S+) (.+)$/) ?? [];
    return propio ?? (PARTE[clase] ? `${PARTE[clase][this.ui()]} ${resto}` : nombre);
  };
  langParte = (p: Poema, k: number, nombre: string): string => (this.parte(p, k, nombre) === nombre ? p.l : this.ui());
  /** Todas las formas conocidas de un titulo y de un nombre, para buscar. */
  aliasTitulo = (p: Poema) => [...new Set([p.t, ...Object.values(this.nombres()).map((n) => n.t?.[p.id] ?? p.t)])];
  aliasAutor = (a: Autor) => [...new Set([a.nombre, a.o ?? '', ...Object.values(this.nombres()).flatMap((n) => [n.a[a.id] ?? '', n.c[a.id] ?? ''])])].join(' ');

  // ------------------------------------------------------------ textos
  ficha(autor: string) { return this.bajar<Ficha>(`fichas/${this.ui()}/${autor}`); }
  async pinyin(p: Poema) { return (await this.bajar<Record<string, string>>(`pinyin/${p.a}`))?.[p.id]?.split('\n') ?? null; }
  async traduccion(p: Poema, texto: { texto: string; partes?: { verso: number }[] }): Promise<Traduccion | null> {
    if (p.l === this.ui() || !this.n()?.tr.includes(p.a)) return null;
    const x = (await this.bajar<Record<string, Traducido>>(`traducciones/${this.ui()}/${p.a}`))?.[p.id];
    if (!x) return null;
    if (x.texto) return { e: x.e, lineas: x.texto.split('\n'), resumen: x.resumen ?? null, entera: true };
    const lineas: (string | undefined)[] = new Array(texto.texto.split('\n').length);
    for (const [k, t] of Object.entries(x.partes ?? {})) t.split('\n').forEach((l, i) => (lineas[(texto.partes?.[+k]?.verso ?? 0) + i] = l));
    return { lineas, resumen: x.resumen ?? null, entera: false };
  }
}
