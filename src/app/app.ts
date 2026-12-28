import { NgTemplateOutlet } from '@angular/common';
import { GALAXIAS, type NombreVersion, recordarVersion, versionPedida } from '../motor/versiones';
import { ahorrarDatos } from '../motor/calidad';
import { Explorar, TarjetaEstrella, vida, type FichaEstrella } from './explorar';
import { ChangeDetectionStrategy, Component, computed, ElementRef, OnDestroy, signal, viewChild, afterNextRender, effect, HostListener, inject, linkedSignal } from '@angular/core';
import type { Blanco, DatoEtiqueta, Escena } from '../motor/escena';
import { NEBULOSA } from '../motor/estilos';
import { alLlegar, alTerminar, haceCuanto, MOTIVOS, siguiente, Sugerido } from './conocer';
import { caminoEntre, climaDe, sorteo, TEMAS, tipoCiudad, TipoCiudad, TIPO_EN } from '../motor/mundos';
import { REGIONES, Autor, Galaxia, IDIOMAS, Idioma, miles, paisDeHoy, Poema, radioPlaneta, Texto } from '../motor/tipos';
import { otroCuadro, porEtapas, porTandas } from './porTandas';
import { vestir } from './vestir';
import { Buscador, Resultado } from './buscador';
import { Autores } from './autores';
import { Creditos } from './creditos';
import { Biografia } from './biografia';
import { Lectura, Vista } from './lectura';
import { Ficha, Lengua, LENGUAS, Lenguas, Traduccion } from './lengua';

/** Una ciudad del planeta abierto: una parte (canto, libro) o, en poemas cortos, una estrofa. */
export interface CiudadPoema {
  nombre: string;
  lang: string; // en que lengua va el nombre
  tipo: TipoCiudad;
  versos: string[]; // solo los renglones con texto
  tr: string[] | null; // los mismos renglones, traducidos
  inicio: number; // numero del primer verso dentro del poema
}

/** Enciende la tarjeta grafica desde un worker; si algo falla o tarda, se sigue sin esperarlo. */
const despertarGrafica = () => new Promise<void>((listo) => {
  try {
    const w = new Worker(new URL('../motor/despertar.worker', import.meta.url), { type: 'module', name: 'despertar' });
    const fin = () => { clearTimeout(t); w.terminate(); listo(); }, t = setTimeout(fin, 1500);
    w.onmessage = w.onerror = fin;
  } catch { listo(); }
});

type ModoLectura = 'ciudad' | 'simple';
const sinMovimiento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Abierto =
  | { tipo: 'poema'; poema: Poema; autor: Autor; texto: Texto }
  | { tipo: 'autor'; autor: Autor; poemas: Poema[] };

/** Ancho de la ventana, leido solo al cambiar: preguntarlo despues de tocar la pagina obliga a acomodarla de inmediato. */
let anchoVisto = typeof window === 'undefined' ? 1440 : window.innerWidth;
if (typeof window !== 'undefined') window.addEventListener('resize', () => (anchoVisto = window.innerWidth));
const ancho = () => anchoVisto;
/** Celular de lado: la hoja va a la derecha y no abajo (mismas medidas que en app.css). */
const acostado = () => { const m = matchMedia('(orientation: landscape) and (max-height: 500px)'); return m.matches; };

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Lectura, Biografia, Buscador, Autores, Creditos, TarjetaEstrella],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '[class.con-panel]': '!!abierto() && !enCiudad()', '[class.en-ciudad]': '!!enCiudad()', '[class.buscando]': 'buscando()', '[class.sin-grafica]': 'sinGrafica()', '[class.dos-textos]': 'dosTextos()' },
})
export class App implements OnDestroy {
  private readonly cielo = viewChild.required<ElementRef<HTMLElement>>('cielo');
  private readonly capaEtiquetas = viewChild.required<ElementRef<HTMLElement>>('etiquetas');
  private readonly buscador = viewChild(Buscador);
  private readonly params = new URLSearchParams(location.search);
  private readonly quieto = this.params.has('quieto');
  protected readonly L = inject(Lenguas);
  protected readonly lenguas = LENGUAS;

  protected readonly datos = signal<Galaxia | null>(null);
  protected readonly cargado = signal(false);
  /** La portada se arma en dos tareas: primero el nombre, luego los botones. */
  protected readonly puesta = signal(false);
  protected readonly conIdiomas = signal(false);
  protected readonly abierto = signal<Abierto | null>(null);
  protected readonly topeObras = porTandas(() => this.abierto(), () => { const a = this.abierto(); return a?.tipo === 'autor' ? a.poemas.length : 0; }, 10, 8);
  /** La hoja del poema se arma en cuatro cuadros: cabeza, ciudades, texto y lo de abajo. */
  protected readonly etapa = porEtapas(() => this.abierto(), 3);
  protected readonly camino = signal<string[]>([]);
  protected readonly eligiendoDestino = signal<Poema | null>(null);
  protected readonly creditos = signal(false);
  protected readonly listando = signal(false); // la lista de autores
  /** En el celular, con una hoja abierta, el buscador sale al tocar la lupa. */
  protected readonly buscando = signal(false);
  protected readonly visibles = signal<Set<Idioma>>(new Set(IDIOMAS));
  protected readonly senal = signal<{ b: Blanco; x: number; y: number } | null>(null);
  protected readonly aviso = signal('');
  protected readonly ayuda = signal(!leer('galaxia-ayuda-vista'));
  protected readonly hojaGrande = signal(false);
  /** Ciudad que se reacomoda o lectura simple: lo elige quien lee; sin movimiento, empieza en simple. */
  protected readonly modo = signal<ModoLectura>((leer('galaxia-modo') as ModoLectura | null) ?? (sinMovimiento() ? 'simple' : 'ciudad'));
  protected readonly ciudades = signal<CiudadPoema[]>([]);
  protected readonly topeCiudades = porTandas(() => this.ciudades(), () => this.ciudades().length, 6, 4);
  protected readonly parte = signal(0);
  /** Verso que se busco: en que poblacion cae y cual es dentro de ella. */
  protected readonly destino = signal<{ ciudad: number; verso: number } | null>(null);
  protected readonly versoDeEntrada = computed(() => { const d = this.destino(); return d && d.ciudad === this.indiceCiudadDeParte() ? d.verso : 0; });
  /** El mismo verso, contado como lo numera la hoja: desde 1 dentro de la parte, o de todo el poema si no tiene partes. */
  protected readonly versoHallado = computed(() => {
    const d = this.destino(), a = this.abierto(), c = d && this.ciudades()[d.ciudad];
    if (!d || !c || a?.tipo !== 'poema') return 0;
    return a.texto.partes ? (this.parte() === d.ciudad ? d.verso + 1 : 0) : c.inicio + d.verso;
  });
  protected readonly enCiudad = signal<{ ciudad: number; verso: number } | null>(null);
  protected readonly ciudadActual = computed(() => { const c = this.enCiudad(); return c ? this.ciudades()[c.ciudad] : null; });
  /** La ciudad forma el verso en la lengua que se lee; un boton cambia al original y de regreso. */
  protected readonly ciudadOriginal = linkedSignal(() => this.L.actual() === 'original');
  protected readonly versoActual = computed(() => { const c = this.enCiudad(); return c ? this.versoDe(c.ciudad, c.verso) : null; });
  private versoDe(ciudad: number, k: number) {
    const x = this.ciudades()[ciudad], a = this.abierto(), l = a?.tipo === 'poema' ? a.poema.l : 'es';
    const o = { t: x?.versos[k] ?? '', l: l as string }, t = x?.tr?.[k] ? { t: x.tr[k], l: this.L.ui() as string } : null;
    return t && !this.ciudadOriginal() ? { ...t, otro: o } : { ...o, otro: t };
  }

  /** Renglones traducidos del poema abierto, si ya los hay. */
  protected readonly traduccion = signal<Traduccion | null>(null);
  private vistaGuardada = leer('galaxia-vista') === 'ambos' ? 'ambos' as const : 'traduccion' as const;
  protected readonly vista = linkedSignal<Vista>(() => (this.L.actual() === 'original' ? 'original' : this.vistaGuardada));
  protected readonly dosTextos = computed(() => { const a = this.abierto(); return a?.tipo === 'poema' && this.vista() === 'ambos' && !!this.traduccion(); });
  protected cambiarVista(v: Vista) {
    this.vista.set(v);
    if (v !== 'original') guardar('galaxia-vista', (this.vistaGuardada = v));
    this.encuadrar();
  }
  protected readonly ficha = signal<Ficha | null>(null);

  protected autores = new Map<string, Autor>();
  private poemas = new Map<string, Poema>();
  private textos = new Map<string, Promise<Texto[]>>();
  private escena: Escena | null = null;

  protected readonly idiomas = computed(() => {
    const d = this.datos();
    if (!d) return [];
    const n = new Map<string, number>(); // de una pasada: contar lengua por lengua eran cientos de miles de vueltas al arrancar
    for (const p of d.poemas) n.set(p.l, (n.get(p.l) ?? 0) + 1);
    return IDIOMAS.filter((l) => n.has(l)).map((l) => ({ l, nombre: this.L.idioma(l), n: n.get(l)! }));
  });
  /** En la leyenda van las ocho primeras lenguas (seis en tableta); las demas, al pedirlas o si estan filtradas. En celular se desliza y van todas. */
  protected readonly todasLasLenguas = signal(false);
  /** Las que no caben de entrada en la tira del celular esperan a que la galaxia ya se mueva. */
  private readonly tiraEntera = (() => { const s = signal(false); setTimeout(() => s.set(true), 3500); return s; })();
  protected readonly idiomasALaVista = computed(() => {
    const t = this.idiomas();
    if (ancho() <= 760 && !this.tiraEntera() && this.todosVisibles()) return t.slice(0, 9);
    return t.length <= 9 || ancho() <= 760 || this.todasLasLenguas() ? t : t.filter((i, k) => k < (ancho() < 1000 ? 6 : 8) || (!this.todosVisibles() && this.esVisible(i.l)));
  });
  protected readonly total = computed(() => miles(this.datos()?.poemas.length ?? 0));
  protected readonly conteo = computed(() => {
    const d = this.datos();
    if (!d) return '';
    if (this.conocidos().length) return this.cuantos();
    const paises = new Set(d.autores.flatMap((a) => (a.pais ? [paisDeHoy(a.pais)] : []))).size;
    const mas = this.explorar.total();
    if (mas && ancho() > 1150 && !this.abierto()) return this.L.tr(`${d.autores.length} autores con poemas · ${miles(mas)} por explorar`, `${d.autores.length} authors with poems · ${miles(mas)} to explore`);
    const corto = ancho() < 960 || !!this.abierto(); // junto a los botones solo cabe un renglon
    return this.L.tr(`${d.autores.length} autores · ${this.idiomas().length} idiomas`, `${d.autores.length} authors · ${this.idiomas().length} languages`) + (corto ? '' : this.L.tr(` · ${paises} países`, ` · ${paises} countries`));
  });
  /** Autores que se han abierto en este aparato, del primero al mas reciente. Solo vive aqui: no se manda a ningun lado. */
  protected readonly conocidos = signal<string[]>([]);
  protected readonly cuantos = computed(() => this.L.tr(`Has conocido a ${this.conocidos().length} de ${this.datos()?.autores.length ?? 0}`, `You have met ${this.conocidos().length} of ${this.datos()?.autores.length ?? 0}`));
  /** Junto a quien se abre la galaxia esta vez. */
  protected readonly cerca = signal<Autor | null>(null);
  protected readonly caminoPoemas = computed(() => this.camino().map((id) => this.poemas.get(id)!).filter(Boolean));
  protected readonly vecinos = computed(() => {
    const a = this.abierto();
    return a?.tipo === 'poema' ? a.poema.v.map((id) => this.poemas.get(id)!).filter(Boolean) : [];
  });
  protected readonly todosVisibles = computed(() => this.visibles().size >= this.idiomas().length);

  constructor() {
    effect(() => { const i = this.abierto() ? this.indiceCiudadDeParte() : 0; this.escena?.senalarCiudad(i); });
    // en tarea aparte: montar la pagina, abrir el worker y pedir el motor en una sola detenia un celular lento
    afterNextRender(() => setTimeout(() => { this.iniciar(); setTimeout(() => this.puesta.set(true)); }));
  }

  // ------------------------------------------------------------ arranque
  private async iniciar() {
    // el motor (Three.js) baja aparte, a la vez que los datos: la pagina se pinta sin esperarlo
    this.motor = import('../motor/escena');
    const grafica = despertarGrafica();
    const conTitulos = /(autor|poema|ruta|desde)=/.test(location.hash), nombres = conTitulos ? this.L.cargarTitulos() : this.L.cargar();
    const datos: Galaxia = await (await fetch('datos/galaxia.json')).json();
    await nombres; // antes de pintar: que nadie aparezca un momento en una escritura que no lee
    // «XCIV - Novellamente…» se escribe «XCIV. Novellamente…»; el titulo de la fuente no se toca en los datos
    for (const p of datos.poemas) p.t = p.t.replace(/^([IVXLCDM]+) - /, '$1. ');
    this.autores = new Map(datos.autores.map((a) => [a.id, a]));
    this.poemas = new Map(datos.poemas.map((p) => [p.id, p]));
    this.conocidos.set(leerConocidos().filter((id) => this.autores.has(id)));
    if (!/(autor|poema|camino)=/.test(location.hash)) this.cerca.set(alLlegar(datos.autores, this.conocidos(), this.suerte));
    this.datos.set(datos);
    otroCuadro().then(() => this.conIdiomas.set(true));
    await grafica;
    // sin WebGL 2 no hay cielo, pero si estan todos los autores y todos los poemas
    try { await this.montarEscena(); } catch (e) { console.info('Sin gráfica:', e); this.quedarSinGrafica(); }
    this.cargado.set(true);
    if (!conTitulos) setTimeout(() => this.L.cargarTitulos(), 700);
    await this.leerHash();
    window.addEventListener('popstate', this.alCambiarHash);
    if (!ahorrarDatos()) setTimeout(() => this.traerExplorar(), 2600); // cuando la galaxia ya se ve
  }

  /** El aparato no puede dibujar la galaxia: la pagina queda como lista de autores con sus poemas, completa. */
  protected readonly sinGrafica = signal(false);
  private quedarSinGrafica() {
    this.salirCiudad(false);
    this.escena?.destruir(); this.escena = null;
    this.modo.set('simple');
    this.sinGrafica.set(true);
  }

  private motor!: Promise<typeof import('../motor/escena')>;
  private async montarEscena() {
    const datos = this.datos()!;
    await document.fonts.ready.catch(() => null);
    this.escena?.destruir();
    const { Escena } = await this.motor;
    const e = await Escena.crear(this.cielo().nativeElement, this.capaEtiquetas().nativeElement, datos, this.L, { quieto: this.quieto, vistos: this.conocidos, cerca: this.cerca()?.id });
    this.escena = e;
    e.alTocar = (b) => this.tocar(b);
    e.alAvanzar = (d) => this.avanzar(d);
    e.alPasar = (b, x, y) => {
      // el planeta abierto y la ciudad ya dicen su nombre: sin letrero encima
      const a = this.abierto(), propio = b?.tipo === 'poema' && a?.tipo === 'poema' && a.poema.id === b.poema.id;
      this.senal.set(b && !propio && !this.enCiudad() ? { b, x, y } : null);
    };
    e.alAcercar = (b) => this.llegar(b);
    e.alPerderse = () => this.quedarSinGrafica();
    e.alAlejar = (de) => this.alejar(de);
    this.encuadrar();
    if (!this.todosVisibles()) e.filtrar(this.visibles());
    this.ponerEtiquetas();
  }

  /** Corre el centro de la vista para que el panel no tape la galaxia. */
  private aparato: HTMLElement | null = null;
  private encuadrar() {
    const angosto = ancho() < 760 && !acostado();
    const panel = !!this.abierto() && !this.enCiudad();
    if (this.enCiudad()) return this.escena?.encuadrar(0, angosto ? -0.13 : -0.07);
    const dx = angosto ? (panel ? 0 : -0.05) : acostado() ? (panel ? -Math.min(0.26, 220 / ancho()) : 0) : panel ? (this.dosTextos() ? -0.22 : -0.15) : 0.05, dy = angosto ? (panel ? -0.215 : 0.02) : acostado() ? 0.04 : panel ? (this.abierto()?.tipo === 'autor' ? 0.055 : 0.02) : -0.015; // el sector baja un poco: el buscador no tapa sus planetas
    this.escena?.encuadrar(dx, dy);
    // ahi queda la estrella del autor: los circulos del fondo se centran en ella
    const s = (this.aparato ??= document.querySelector<HTMLElement>('.aparato'))?.style;
    s?.setProperty('--sol-x', `${(50 + dx * 100).toFixed(1)}%`);
    s?.setProperty('--sol-y', `${(50 + dy * 100).toFixed(1)}%`);
  }

  /**
   * Que nombres se leen en la portada: cambian en cada visita, sin preferir a los famosos. Siempre hay alguien
   * de cada region del mundo y alguien de Mexico, y el primero es el autor junto al que se abre la galaxia.
   */
  private readonly suerte = sorteo((Date.now() % 99991) + 1);
  private turnos = new Map<string, number>();
  private turno(x: Autor): number {
    if (!this.turnos.size) {
      const lista = [...this.autores.values()].map((a) => ({ a, s: this.suerte() })).sort((p, q) => q.s - p.s);
      lista.forEach(({ a, s }) => this.turnos.set(a.id, s * 60));
      const suben = (f: (a: Autor) => boolean, n: number, desde: number) => lista.filter(({ a }) => f(a)).slice(0, n).forEach(({ a, s }) => this.turnos.set(a.id, desde + s * 20));
      for (const g of Object.keys(REGIONES)) suben((a) => a.g === g, 2, 70);
      // con 100 o mas, el nombre puede ir encima de alguna estrella: sin eso, a los que son pocos casi nunca les tocaba
      suben((a) => a.g === 'af', 1, 100); suben((a) => a.g === 'oc', 1, 100);
      suben((a) => a.pais === 'México', 2, 100);
      if (this.cerca()) this.turnos.set(this.cerca()!.id, 900);
    }
    return this.turnos.get(x.id) ?? 0;
  }

  private ponerEtiquetas() {
    const d = this.datos();
    if (!d || !this.escena) return;
    const fijos: DatoEtiqueta[] = [];
    const c = this.caminoPoemas();
    if (c.length > 1) {
      for (const [p, clase] of [[c[0], 'de-poema'], [c[c.length - 1], 'de-poema fin']] as const)
        fijos.push({ texto: this.L.titulo(p), clase, xyz: p.xyz, peso: 1001, radio: radioPlaneta(p.n), lang: this.L.langTitulo(p) });
    }
    const a = this.abierto();
    if (a?.tipo === 'poema' && !c.some((p) => p.id === a.poema.id)) fijos.push({ texto: this.L.titulo(a.poema), clase: 'de-poema', xyz: a.poema.xyz, peso: 1000, radio: radioPlaneta(a.poema.n), lang: this.L.langTitulo(a.poema) });
    const es = !a && this.estrella(), donde = es && this.escena.dondeEstrella(es.i);
    if (es && donde) fijos.push({ texto: es.nombre, clase: 'de-autor grande por-ver', xyz: donde, peso: 1100 });
    const vis = this.visibles(), enGalaxia = !a, ya = new Set(this.conocidos()), cerca = enGalaxia ? this.cerca()?.id : '';
    this.escena.ponerEtiquetas([
      ...d.autores.filter((x) => vis.has(x.idioma)).map((x) => ({ texto: this.L.letrero(x), clase: 'de-autor' + (x.id === cerca ? ' grande' : '') + (ya.has(x.id) ? ' visto' : ''), xyz: x.xyz, peso: (enGalaxia ? this.turno(x) : x.n) + (a?.tipo === 'autor' && a.autor.id === x.id ? 2000 : 0) + (a?.tipo === 'poema' && a.poema.a === x.id ? 400 : 0) })),
      ...fijos,
    ]);
  }

  // ------------------------------------------------------------ abrir
  private cargarTextos(autor: string) {
    if (!this.textos.has(autor)) this.textos.set(autor, fetch(`datos/textos/${autor}.json`).then((r) => r.json()));
    return this.textos.get(autor)!;
  }

  protected async abrirPoema(id: string, opciones: { hash?: boolean; viaje?: boolean; verso?: number; ciudad?: number } = {}) {
    const poema = this.poemas.get(id);
    if (!poema) return;
    const texto = (await this.cargarTextos(poema.a)).find((t) => t.id === id);
    if (!texto) return;
    const traduccion = await this.L.traduccion(poema, texto);
    const origen = this.eligiendoDestino();
    if (origen) {
      this.eligiendoDestino.set(null);
      if (origen.id !== id) this.trazar(origen.id, id);
    }
    this.salirCiudad(false);
    this.traduccion.set(traduccion);
    vestir(this.autores.get(poema.a)!);
    this.abierto.set({ tipo: 'poema', poema, autor: this.autores.get(poema.a)!, texto });
    const lista = ciudadesDe(poema, texto, traduccion, this.L), v = opciones.verso, k = v === undefined ? -1 : lista.filter((c) => c.inicio <= v + 1).length - 1;
    this.ciudades.set(lista);
    this.destino.set(k < 0 ? null : { ciudad: k, verso: v! + 1 - lista[k].inicio });
    this.parte.set(k > 0 && texto.partes ? k : 0);
    this.hojaGrande.set(false);
    this.visitar(poema.a);
    this.sigue.set(alTerminar(poema, this.datos()!.autores, this.datos()!.poemas, this.conocidos(), this.autores.get(poema.a)!, this.suerte));
    if (opciones.hash !== false) this.escribirHash();
    this.verAyuda();
    // la hoja, los planetas y los nombres entran en cuadros distintos: juntos detenian el viaje
    const sigue = () => { const a = this.abierto(); return a?.tipo === 'poema' && a.poema === poema; };
    this.abriendo = id;
    await otroCuadro();
    if (this.abriendo === id) this.abriendo = '';
    if (!sigue()) return;
    this.escena?.fijarSector(poema.a);
    this.escena?.abrirPlaneta(poema, this.partesPlaneta(), Math.max(0, k, Math.min(opciones.ciudad ?? 0, lista.length - 1)));
    await otroCuadro();
    if (!sigue()) return;
    this.escena?.marcar(id);
    this.encuadrar();
    if (opciones.viaje !== false) { this.escena?.enfocarPlaneta(poema, this.distPlaneta(poema)); this.escena?.retener(this.hojaLista()); }
    await otroCuadro();
    if (sigue()) this.ponerEtiquetas();
  }

  protected abrirAutor(id: string, opciones: { hash?: boolean; viaje?: boolean } = {}) {
    const autor = this.autores.get(id);
    if (!autor) return;
    this.estrella.set(null);
    this.escena?.encenderEstrella(null);
    this.salirCiudad(false);
    vestir(autor);
    this.abierto.set({ tipo: 'autor', autor, poemas: this.datos()!.poemas.filter((p) => p.a === id).sort((a, b) => +!!b.p - +!!a.p) });
    this.traduccion.set(null);
    this.presentar(autor);
    this.ciudades.set([]);
    this.hojaGrande.set(false);
    this.visitar(id);
    if (opciones.hash !== false) this.escribirHash();
    this.verAyuda();
    const sigue = () => { const a = this.abierto(); return a?.tipo === 'autor' && a.autor.id === id; };
    otroCuadro().then(() => {
      if (!sigue()) return;
      this.escena?.abrirPlaneta(null);
      this.escena?.fijarSector(id);
      this.escena?.marcar(null);
      this.encuadrar();
      if (opciones.viaje !== false) { this.escena?.enfocar(autor.xyz, this.distSector(autor)); this.escena?.retener(this.hojaLista()); }
      return otroCuadro().then(() => { if (sigue()) this.ponerEtiquetas(); });
    });
  }

  /** Cuando la hoja abierta ya esta vestida y armada. */
  private async hojaLista() {
    for (let i = 0; i < 40 && (this.etapa() < 3 || document.documentElement.classList.contains('vistiendo')); i++) await otroCuadro();
    await otroCuadro();
  }

  /** Su biografia y unos versos suyos para recibir a quien llega; los versos cambian en cada visita. */
  private presentar(autor: Autor) {
    const l = this.L.actual(), sigue = () => { const a = this.abierto(); return a?.tipo === 'autor' && a.autor.id === autor.id && this.L.actual() === l; };
    this.ficha.set(null);
    this.muestra.set(null);
    this.L.ficha(autor.id).then((f) => { if (sigue()) { this.ficha.set(f); this.escena?.recomendar(f?.empezar ?? null); } });
    this.cargarTextos(autor.id).then(async (t) => {
      const k = t[Math.floor(Math.random() * t.length)], p = this.poemas.get(k?.id);
      if (!p) return;
      const tr = l === 'original' ? null : await this.L.traduccion(p, k), hasta = tr ? tr.lineas.findIndex((x) => x === undefined) : -1;
      const lineas = tr ? (tr.lineas as string[]).slice(0, hasta < 0 ? undefined : hasta) : k.texto.split('\n');
      const versos = lineas.join('\n').split(/\n\s*\n/).map((e) => e.split('\n').filter((x) => x.trim())).find((e) => e.length > 1)?.slice(0, 4) ?? [];
      if (sigue()) this.muestra.set({ id: k.id, versos, lang: tr ? this.L.ui() : p.l });
    }).catch(() => {});
  }

  /** Escape y el boton de cerrar suben un nivel: ciudad, planeta, sector, galaxia. */
  /** Botones de volver y cerrar: primero se pinta el toque y en el cuadro siguiente se arma lo demas. */
  protected async volver() { await otroCuadro(); this.salirCiudad(); }
  protected async cerrarLuego() { await otroCuadro(); this.cerrar(); }
  protected cerrar() {
    if (this.listando()) return this.listando.set(false);
    if (this.creditos()) return this.cerrarCreditos();
    if (this.eligiendoDestino()) return this.eligiendoDestino.set(null);
    if (this.enCiudad()) return this.salirCiudad();
    const a = this.abierto();
    if (!a) return this.soltarEstrella();
    if (a.tipo === 'poema') return this.abrirAutor(a.autor.id);
    this.soltarTodo();
    this.escena?.enfocar(null);
  }

  /** Cierra la ficha y vuelve a la galaxia, sin mover la camara. */
  protected soltarTodo() {
    this.abierto.set(null);
    // ya sin el panel: cambiar de epoca con mil renglones puestos detiene la vuelta
    otroCuadro().then(() => { if (!this.abierto()) vestir(null); });
    this.ciudades.set([]);
    this.escena?.abrirPlaneta(null);
    this.escena?.fijarSector(null);
    this.escena?.marcar(null);
    this.encuadrar();
    this.ponerEtiquetas();
    this.escribirHash();
  }

  /** Se llego a un planeta o a una ciudad solo con acercarse: se abre donde esta, sin otro viaje. */
  private abriendo = '';
  private llegar(b: Blanco) {
    if (b.tipo === 'poema') { if (this.abriendo !== b.poema.id) this.abrirPoema(b.poema.id, { viaje: false }); }
    else if (b.tipo === 'ciudad' && this.modo() === 'ciudad') this.irA(b.indice, 0);
  }

  private alejar(de: 'ciudad' | 'planeta' | 'sector') {
    const a = this.abierto();
    if (de === 'ciudad') this.salirCiudad();
    else if (de === 'planeta' && a?.tipo === 'poema') this.abrirAutor(a.autor.id, { viaje: false });
    else if (de === 'sector') this.soltarTodo();
  }

  // ------------------------------------------------------------ tres maneras de ver la galaxia
  protected readonly galaxias = GALAXIAS;
  protected readonly galaxia = signal(versionPedida().nombre);
  protected readonly escogiendo = signal(false);
  protected cambiarGalaxia(n: NombreVersion) {
    this.escogiendo.set(false);
    const e = this.escena;
    if (!e || n === this.galaxia()) return;
    this.galaxia.set(n);
    recordarVersion(n);
    // un enlace con ?galaxia= mandaria sobre lo escogido al recargar
    const u = new URL(location.href);
    if (u.searchParams.has('galaxia')) { u.searchParams.delete('galaxia'); history.replaceState(history.state, '', u); }
    e.vestir(n, this.explorar.tenir(e.dibujoExplorar(n)));
    const g = GALAXIAS.find((x) => x.id === n)!;
    this.decir(this.L.tr(`Galaxia ${g.es}.`, `${g.en} galaxy.`));
  }

  // ------------------------------------------------------------ estrellas por explorar
  protected readonly explorar = inject(Explorar);
  protected readonly estrella = signal<FichaEstrella | null>(null);
  private traerExplorar() {
    const e = this.escena;
    if (!e) return;
    const con = e.vestida;
    this.explorar.abrir(e.dibujoExplorar()).then(async (x) => {
      if (!x) return;
      e.ponerExplorar(x);
      if (this.galaxia() !== con) { const col = await this.explorar.tenir(e.dibujoExplorar(this.galaxia())); if (col) e.tenirExplorar(col); } // cambiaron de galaxia mientras bajaban
      const q = Number(new URLSearchParams(location.hash.slice(1)).get('estrella'));
      if (q) this.explorar.porQid(q).then((f) => f && this.verEstrella(f, false));
    });
  }
  protected async verEstrella(f: FichaEstrella, hash = true) {
    if (this.abierto()) this.soltarTodo();
    this.estrella.set(f);
    if (hash) this.escribirHash();
    this.verAyuda();
    await otroCuadro();
    if (this.estrella() !== f) return;
    this.escena?.irAEstrella(f.i);
    this.ponerEtiquetas();
  }
  protected soltarEstrella() {
    if (!this.estrella()) return;
    this.estrella.set(null);
    this.escena?.encenderEstrella(null);
    this.escribirHash();
    this.ponerEtiquetas();
  }

  private async tocar(b: Blanco | null) {
    this.senal.set(null);
    if (!b) return this.soltarEstrella();
    if (b.tipo === 'estrella') {
      if (this.eligiendoDestino()) return;
      const f = await this.explorar.ficha(b.indice);
      if (f) this.verEstrella(f);
      return;
    }
    if (b.tipo === 'ciudad') this.elegirCiudad(b.indice);
    else if (b.tipo === 'poema') this.abrirPoema(b.poema.id);
    else if (this.eligiendoDestino()) this.decir(this.L.tr('Elige un poema, no un autor.', 'Choose a poem, not an author.'));
    else this.abrirAutor(b.autor.id);
  }

  protected readonly miles = miles;
  /** Primeros versos de un poema del autor abierto. */
  protected readonly muestra = signal<{ id: string; versos: string[]; lang: string } | null>(null);
  /** Autores a los que llevan los poemas parecidos del autor abierto. */
  protected readonly parientes = computed(() => {
    const a = this.abierto();
    if (a?.tipo !== 'autor') return [];
    const cuenta = new Map<string, number>();
    for (const p of a.poemas) for (const v of p.v) { const q = this.poemas.get(v); if (q && q.a !== a.autor.id) cuenta.set(q.a, (cuenta.get(q.a) ?? 0) + 1); }
    return [...cuenta].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([id]) => this.autores.get(id)!);
  });
  protected poblaciones(): string {
    const c = this.ciudades(), t = c[0]?.tipo;
    if (this.L.ui() === 'en') {
      const igual = c.every((x) => x.tipo === t), varias = { caserío: 'hamlets', pueblo: 'towns', ciudad: 'cities', metrópoli: 'metropolises' };
      return c.length === 1 ? `Its ${TIPO_EN[t]}` : `${c.length} ${igual ? varias[t] : 'settlements'} on this planet`;
    }
    const plural = { caserío: 'caseríos', pueblo: 'pueblos', ciudad: 'ciudades', metrópoli: 'metrópolis' };
    if (c.length === 1) return `Su ${t}`;
    return `${c.length} ${c.every((x) => x.tipo === t) ? plural[t!] : 'poblaciones'} en este planeta`;
  }

  protected abrirBuscador() {
    this.buscando.update((x) => !x);
    if (this.buscando()) requestAnimationFrame(() => this.buscador()?.enfocar());
  }

  protected elegirResultado(r: Resultado) {
    if (r.tipo === 'estrella') { if (!this.eligiendoDestino()) this.verEstrella(r.ficha); }
    else if (r.tipo === 'autor' && !this.eligiendoDestino()) this.abrirAutor(r.autor.id);
    else if (r.tipo === 'poema') this.abrirPoema(r.poema.id, { verso: r.verso });
  }

  private aQuien() {
    const d = this.datos()!, previo = this.abierto()?.autor ?? this.autores.get(this.conocidos().at(-1) ?? '') ?? null;
    return siguiente(d.autores.filter((a) => this.visibles().has(a.idioma)), this.conocidos(), previo, this.suerte);
  }

  /** Un poema de alguien nuevo: primero se sortea el autor, para que no gane quien tiene mas poemas. */
  protected alAzar() {
    const a = this.datos() && this.aQuien();
    if (!a) return;
    const suyos = this.datos()!.poemas.filter((p) => p.a === a.id);
    this.abrirPoema(suyos[Math.floor(this.suerte() * suyos.length)].id);
  }

  /** «Llévame con alguien nuevo». Viajar carga luz antes de salir (carta dis-140: la respuesta del boton dice lo que hace). */
  protected readonly cargandoLuz = signal(false);
  protected async alguienNuevo() {
    if (!this.datos() || this.cargandoLuz()) return;
    if (!this.quieto) { this.cargandoLuz.set(true); await new Promise((r) => setTimeout(r, 420)); this.cargandoLuz.set(false); }
    const a = this.aQuien();
    if (!a) return;
    this.abrirAutor(a.id);
    this.decir(`${this.L.autor(a)} · ${this.L.idioma(a.idioma)} · ${this.L.tr(...REGIONES[a.g])}. ${this.cuantos()}.`);
  }

  private visitar(id: string) {
    const v = this.conocidos();
    if (v.at(-1) === id) return;
    this.conocidos.set([...v.filter((x) => x !== id), id]);
    if (!v.includes(id)) otroCuadro().then(() => this.escena?.encender([id]));
    // con la pagina ya quieta: escribir en el almacenamiento puede detener un celular
    setTimeout(() => guardar(CONOCIDOS, JSON.stringify(this.conocidos())), 1500);
  }

  protected olvidar() {
    this.conocidos.set([]);
    try { localStorage.removeItem(CONOCIDOS); } catch { /* sin almacenamiento */ }
    this.escena?.apagar();
    this.ponerEtiquetas();
    this.decir(this.L.tr('Lista borrada de este aparato.', 'List cleared from this device.'));
  }

  /** Con quien seguir al terminar el poema abierto. Se decide una vez por poema. */
  protected readonly sigue = signal<Sugerido<Autor> | null>(null);
  protected razon(s: Sugerido<Autor>): string {
    if (s.motivo === null) return this.L.tr('Nadie te lo recomendó: salió al azar.', 'Nobody recommended this one: it came up at random.');
    const [es, en] = MOTIVOS[s.motivo], n = haceCuanto(s.autor.muerte);
    return this.L.tr(`También nombró ${es}, en ${this.L.idioma(s.poema.l).toLowerCase()}, hace unos ${miles(n)} años.`, `Also named ${en}, in ${this.L.idioma(s.poema.l)}, some ${miles(n)} years ago.`);
  }

  private distSector(a: Autor) {
    return Math.max(0.4, a.r * (ancho() < 760 && !acostado() ? 4.9 : 2.9));
  }

  private distPlaneta(p: Poema) {
    return radioPlaneta(p.n) * (ancho() < 760 && !acostado() ? 6.6 : 4.9);
  }

  // ------------------------------------------------------------ ciudades
  protected cambiarModo(m: ModoLectura) {
    this.modo.set(m);
    guardar('galaxia-modo', m);
    const c = this.enCiudad();
    if (m === 'simple' && c) { this.parte.set(this.indiceParte(c.ciudad)); this.salirCiudad(); }
  }

  /** En las obras por partes la ciudad es la parte; en los poemas cortos, la estrofa. */
  private indiceParte(ciudad: number) {
    const a = this.abierto();
    return a?.tipo === 'poema' && a.texto.partes ? ciudad : 0;
  }

  private partesPlaneta() {
    return this.ciudades().map((c) => ({ nombre: c.nombre, lang: c.lang, versos: c.versos.length, tipo: c.tipo }));
  }

  /** Ciudad que corresponde a la parte que se esta leyendo (para «Entrar a…»). */
  protected indiceCiudadDeParte() {
    const a = this.abierto();
    return a?.tipo === 'poema' && a.texto.partes ? this.parte() : this.destino()?.ciudad ?? 0;
  }

  protected elegirCiudad(k: number) {
    if (this.modo() === 'ciudad') this.irA(k, 0);
    else {
      this.parte.set(this.indiceParte(k));
      if (ancho() < 760) this.hojaGrande.set(true);
    }
  }

  protected irA(ciudad: number, verso: number) {
    if (this.sinGrafica()) return this.parte.set(this.indiceParte(ciudad));
    const c = this.ciudades()[ciudad];
    const a = this.abierto();
    if (!c || a?.tipo !== 'poema') return;
    const v = Math.max(0, Math.min(c.versos.length - 1, verso));
    const nueva = !this.enCiudad();
    this.enCiudad.set({ ciudad, verso: v });
    if (nueva) this.encuadrar();
    this.senal.set(null);
    this.formar();
    this.escribirHash();
  }

  /** La ciudad forma el verso elegido, en la lengua elegida. */
  private formar() {
    const c = this.enCiudad(), v = this.versoActual();
    if (c && v) this.escena?.entrarCiudad(v.t, v.l, c.ciudad);
  }
  protected alternarOriginal() {
    this.ciudadOriginal.update((x) => !x);
    this.formar();
  }

  /** Se llego al ultimo verso en la ciudad: en lugar del verso sale con quien seguir. */
  protected readonly finDelPoema = linkedSignal<unknown, boolean>({ source: () => this.enCiudad(), computation: () => false });
  protected avanzar(d: number) {
    const c = this.enCiudad();
    if (!c) return;
    const lista = this.ciudades();
    let { ciudad, verso } = c;
    verso += d;
    if (verso >= lista[ciudad].versos.length) { if (ciudad + 1 >= lista.length) { this.finDelPoema.set(true); return; } ciudad++; verso = 0; }
    if (verso < 0) { if (ciudad === 0) return; ciudad--; verso = lista[ciudad].versos.length - 1; }
    this.irA(ciudad, verso);
  }

  protected salirCiudad(enfocar = true) {
    const c = this.enCiudad();
    if (!c) return;
    // la hoja y el planeta quedan en la poblacion que se acaba de dejar, no en la primera
    if (enfocar) this.parte.set(this.indiceParte(c.ciudad));
    this.enCiudad.set(null);
    this.escena?.entrarCiudad(null);
    if (!enfocar) { this.encuadrar(); this.ponerEtiquetas(); return; }
    this.escribirHash();
    // primero responde el toque; el viaje de regreso y los nombres entran en los cuadros siguientes
    const a = this.abierto(), sigue = () => !this.enCiudad() && this.abierto() === a;
    otroCuadro().then(() => {
      if (!sigue()) return;
      this.encuadrar();
      if (a?.tipo === 'poema') this.escena?.enfocarPlaneta(a.poema, this.distPlaneta(a.poema));
      return otroCuadro().then(() => { if (sigue()) this.ponerEtiquetas(); });
    });
  }

  // ------------------------------------------------------------ camino de luz
  protected empezarCamino(p: Poema) {
    this.eligiendoDestino.set(p);
    if (ancho() < 760) this.hojaGrande.set(false);
  }

  /** Camino sorpresa: hacia un poema de otro idioma, a entre 4 y 7 saltos. */
  protected caminoSorpresa(p: Poema) {
    const d = this.datos()!;
    const azar = sorteo((Date.now() % 100000) + 1);
    const otros = d.poemas.filter((x) => x.l !== p.l && this.visibles().has(x.l));
    for (let i = 0; i < 80 && otros.length; i++) {
      const x = otros[Math.floor(azar() * otros.length)];
      const c = caminoEntre(d.poemas, p.id, x.id);
      if (c.length >= 5 && c.length <= 8) return this.trazar(p.id, x.id);
    }
    if (otros.length) this.trazar(p.id, otros[0].id);
  }

  private trazar(desde: string, hasta: string) {
    const ruta = caminoEntre(this.datos()!.poemas, desde, hasta);
    if (ruta.length < 2) return this.decir(this.L.tr('No hay camino entre esos dos poemas.', 'There is no path between those two poems.'));
    this.camino.set(ruta);
    this.escena?.trazarCamino(ruta);
    this.ponerEtiquetas();
    this.escribirHash();
    const a = this.poemas.get(desde)!, b = this.poemas.get(hasta)!;
    const s = ruta.length - 1, de = this.L.idiomaMenor(a.l), al = this.L.idiomaMenor(b.l);
    this.decir(this.L.tr(`Camino de ${s} ${s === 1 ? 'salto' : 'saltos'}, del ${de} al ${al}.`, `Path of ${s} ${s === 1 ? 'leap' : 'leaps'}, from ${de} to ${al}.`));
  }

  /** Se aleja hasta ver el camino entero. */
  protected verCamino() {
    this.salirCiudad(false);
    if (this.abierto()) this.soltarTodo();
    this.escena?.verCamino(this.camino());
  }

  protected borrarCamino() {
    this.camino.set([]);
    this.escena?.borrarCamino();
    this.ponerEtiquetas();
    this.escribirHash();
  }

  // ------------------------------------------------------------ lengua
  /** Cambia en que se lee, sin mover la camara ni cerrar lo abierto. */
  protected async cambiarLengua(l: Lengua, enlace = true) {
    if (!(await this.L.poner(l))) return;
    const a = this.abierto(), sigue = () => this.abierto() === a && this.L.actual() === l;
    if (a?.tipo === 'poema') {
      const t = await this.L.traduccion(a.poema, a.texto);
      if (!sigue()) return;
      this.traduccion.set(t);
      this.ciudades.set(ciudadesDe(a.poema, a.texto, t, this.L));
      if (this.enCiudad()) this.formar();
    } else if (a) this.presentar(a.autor);
    if (enlace) this.escribirHash(true);
    await otroCuadro();
    if (!sigue()) return;
    this.escena?.cambiarLengua(this.ciudades());
    this.encuadrar();
    if (!this.enCiudad()) this.ponerEtiquetas();
  }

  // ------------------------------------------------------------ filtros
  protected alternarIdioma(l: Idioma) {
    const v = new Set(this.visibles());
    if (this.todosVisibles()) { v.clear(); v.add(l); }
    else if (v.has(l)) { v.delete(l); if (!v.size) IDIOMAS.forEach((x) => v.add(x)); }
    else v.add(l);
    this.visibles.set(v);
    this.escena?.filtrar(v);
    this.ponerEtiquetas();
  }

  protected verTodos() {
    const v = new Set(IDIOMAS);
    this.visibles.set(v);
    this.escena?.filtrar(v);
    this.ponerEtiquetas();
  }

  protected abrirCreditos() {
    this.creditos.set(true);
    this.escribirHash();
  }

  protected cerrarCreditos() {
    this.creditos.set(false);
    this.escribirHash();
  }

  // ------------------------------------------------------------ enlaces (#)
  private escribirHash(reemplazar = false) {
    const a = this.abierto(), c = this.camino();
    const partes: string[] = [];
    if (this.creditos()) partes.push('creditos');
    if (c.length > 1) partes.push(`camino=${c[0]},${c[c.length - 1]}`);
    if (a?.tipo === 'poema') partes.push(`poema=${a.poema.id}`);
    const ec = this.enCiudad();
    const d = this.destino(), cd = d && this.ciudades()[d.ciudad];
    if (a?.tipo === 'poema' && !ec && d && cd) partes.push(`linea=${cd.inicio + d.verso}`);
    if (ec) partes.push(`ciudad=${ec.ciudad + 1}`, `verso=${ec.verso + 1}`);
    if (a?.tipo === 'autor') partes.push(`autor=${a.autor.id}`);
    if (!a && this.estrella()) partes.push(`estrella=${this.estrella()!.q}`);
    if (this.L.actual() !== 'es') partes.push(`lengua=${this.L.actual()}`);
    const h = partes.length ? '#' + partes.join('&') : '';
    if (h === location.hash) return;
    history[reemplazar ? 'replaceState' : 'pushState'](null, '', h || location.pathname + location.search);
  }

  private alCambiarHash = () => this.leerHash();

  private async leerHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const lengua = h.get('lengua') as Lengua | null;
    if (lengua && LENGUAS.includes(lengua) && lengua !== this.L.actual()) await this.cambiarLengua(lengua, false);
    this.creditos.set(h.has('creditos'));
    const camino = h.get('camino')?.split(',');
    if (camino?.length === 2 && this.poemas.has(camino[0]) && this.poemas.has(camino[1])) {
      const ruta = caminoEntre(this.datos()!.poemas, camino[0], camino[1]);
      this.camino.set(ruta);
      if (ruta.length > 1) this.escena?.trazarCamino(ruta);
    } else if (this.camino().length) {
      this.camino.set([]);
      this.escena?.borrarCamino();
    }
    const poema = h.get('poema'), autor = h.get('autor');
    const ciudad = Number(h.get('ciudad')), verso = Number(h.get('verso') ?? 1);
    if (poema && this.poemas.has(poema)) {
      const ya = this.abierto()?.tipo === 'poema' && (this.abierto() as { poema: Poema }).poema.id === poema;
      // linea: verso del poema entero contado desde 1; abre la hoja y el planeta en ese lugar
      const linea = Number(h.get('linea'));
      if (!ya || linea) await this.abrirPoema(poema, { hash: false, verso: linea > 0 ? linea - 1 : undefined, ciudad: ciudad > 0 ? ciudad - 1 : 0 });
      if (ciudad > 0) this.irA(ciudad - 1, verso - 1);
      else this.salirCiudad(false);
    }
    else if (autor && this.autores.has(autor)) this.abrirAutor(autor, { hash: false });
    else if (this.abierto()) {
      this.salirCiudad(false);
      this.soltarTodo();
      this.escena?.enfocar(null);
    }
    if (this.camino().length > 1 && !this.abierto()) this.escena?.verCamino(this.camino());
    this.ponerEtiquetas();
  }

  protected async compartir() {
    try {
      await navigator.clipboard.writeText(location.href);
      this.decir(this.L.tr('Enlace copiado. Quien lo abra llega a este mismo lugar.', 'Link copied. Whoever opens it arrives at this same place.'));
    } catch {
      this.decir(location.href);
    }
  }

  // ------------------------------------------------------------ varios
  private reloj = 0;
  private decir(t: string) {
    this.aviso.set(t);
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => this.aviso.set(''), 4200);
  }

  private verAyuda() {
    if (!this.ayuda()) return;
    this.ayuda.set(false);
    guardar('galaxia-ayuda-vista', '1');
  }

  @HostListener('document:keydown', ['$event'])
  protected tecla(e: KeyboardEvent) {
    const enCampo = (e.target as HTMLElement).closest('input, textarea');
    if (e.key === '/' && !enCampo) { e.preventDefault(); this.buscador()?.enfocar(); }
    else if (e.key === 'Escape' && !enCampo) this.cerrar();
    else if (e.key === '?' && !enCampo) this.ayuda.set(!this.ayuda());
    else if (this.enCiudad() && !enCampo && (e.target as HTMLElement).tagName !== 'CANVAS' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      this.avanzar(e.key === 'ArrowRight' ? 1 : -1);
    }
  }

  protected color = (l: Idioma) => NEBULOSA.idioma[l];
  protected nombreAutor = (p: Poema) => { const a = this.autores.get(p.a); return a ? this.L.autor(a) : ''; };
  protected mundo = (p: Poema) => { const t = TEMAS[climaDe(p)[0]]; return this.L.tr(t.mundo, t.world); };
  protected temas = (p: Poema) => [...new Set(climaDe(p))].map((i) => this.L.tr(TEMAS[i].nombre, TEMAS[i].name)).join(this.L.tr(' y ', ' and '));
  protected tipo = (t?: TipoCiudad) => (t ? this.L.tr(t, TIPO_EN[t]) : '');
  protected poema = (id?: string) => (id ? this.poemas.get(id) : undefined);
  protected lunas = (p: Poema) => Math.min(4, p.v.filter((id) => this.poemas.get(id)?.l !== p.l).length);
  protected esVisible = (l: Idioma) => this.visibles().has(l);

  ngOnDestroy() {
    window.removeEventListener('popstate', this.alCambiarHash);
    this.escena?.destruir();
    this.escena = null;
  }
}

interface Renglon { o: string; t: string }
/** Ciudades del poema: sus partes si es obra larga; si no, cada estrofa (nombrada por su primer verso). */
function ciudadesDe(p: Poema, t: Texto, tr: Traduccion | null, L: Lenguas): CiudadPoema[] {
  // cada renglon con su traduccion, para que las estrofas se corten igual en todas las lenguas
  const lineas = t.texto.split('\n').map((o, i): Renglon => ({ o, t: tr?.lineas[i] || '' }));
  const bloques: { nombre: string; lang?: string; lineas: Renglon[] }[] = [];
  if (t.partes?.length) {
    t.partes.forEach((x, k) => bloques.push({ nombre: L.parte(p, k, x.nombre), lang: L.langParte(p, k, x.nombre), lineas: lineas.slice(x.verso, t.partes![k + 1]?.verso ?? lineas.length) }));
  } else {
    let actual: Renglon[] = [];
    for (const l of [...lineas, { o: '', t: '' }]) {
      if (l.o.trim()) actual.push(l);
      else if (actual.length) { bloques.push({ nombre: '', lineas: actual }); actual = []; }
    }
    // Cada poblacion mide lo que tiene dentro. En un poema corto cada estrofa es un caserio; desde 40 versos
    // las estrofas seguidas se juntan en pueblos de unos 28, para que lo grande del poema se vea en el lugar.
    if (p.n >= 40 && bloques.length > 1) {
      const meta = p.n / Math.max(1, Math.min(12, Math.round(p.n / 28))), juntos: typeof bloques = [];
      for (const b of bloques) {
        const u = juntos[juntos.length - 1];
        if (u && u.lineas.length + b.lineas.length / 2 <= meta) u.lineas.push(...b.lineas);
        else juntos.push({ nombre: '', lineas: [...b.lineas] });
      }
      // lo que sobra al final no alcanza para otro pueblo
      if (juntos.length > 1 && juntos[juntos.length - 1].lineas.length < 18) juntos[juntos.length - 2].lineas.push(...juntos.pop()!.lineas);
      bloques.splice(0, bloques.length, ...juntos);
    }
    if (bloques.length === 1) { bloques[0].nombre = L.titulo(p); bloques[0].lang = L.langTitulo(p); }
    for (const b of bloques) if (!b.nombre) {
      const { o, t: x } = b.lineas[0], traducido = !!x && L.actual() !== 'original';
      b.nombre = recortar((traducido ? x : o).trim());
      b.lang = traducido ? L.ui() : p.l;
    }
  }
  let n = 0;
  return bloques.map((b) => {
    const llenos = b.lineas.filter((l) => l.o.trim()), versos = llenos.map((l) => l.o);
    const c = { nombre: b.nombre, lang: b.lang ?? p.l, tr: llenos.some((l) => l.t) ? llenos.map((l) => l.t) : null, tipo: tipoCiudad(versos.length), versos, inicio: n + 1 };
    n += versos.length;
    return c;
  });
}

function recortar(t: string) {
  const s = t.replace(/[,;:.]+$/, '');
  return s.length > 38 ? s.slice(0, 36).replace(/\s+\S*$/, '') + '…' : s;
}

const CONOCIDOS = 'caliope-conocidos';
function leerConocidos(): string[] {
  try { const v = JSON.parse(leer(CONOCIDOS) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function leer(k: string) {
  try { return localStorage.getItem(k); } catch { return null; }
}

function guardar(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ }
}
