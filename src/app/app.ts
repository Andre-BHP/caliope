import { ChangeDetectionStrategy, Component, computed, ElementRef, OnDestroy, signal, viewChild, afterNextRender, effect, HostListener, inject, linkedSignal } from '@angular/core';
import type { Blanco, DatoEtiqueta, Escena } from '../motor/escena';
import { NEBULOSA } from '../motor/estilos';
import { caminoEntre, familiaDe, MUNDOS, MUNDOS_EN, sorteo, tipoCiudad, TipoCiudad, TIPO_EN } from '../motor/mundos';
import { Autor, Galaxia, IDIOMAS, Idioma, miles, paisDeHoy, Poema, radioPlaneta, Texto } from '../motor/tipos';
import { otroCuadro, porEtapas, porTandas } from './porTandas';
import { Buscador, Resultado } from './buscador';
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
  cabecera: boolean; // la primera estrofa de un poema largo: el pueblo entre caserios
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

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Lectura, Biografia, Buscador, Creditos],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '[class.con-panel]': '!!abierto() && !enCiudad()', '[class.en-ciudad]': '!!enCiudad()', '[class.buscando]': 'buscando()', '[class.dos-textos]': 'dosTextos()' },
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
  protected readonly abierto = signal<Abierto | null>(null);
  protected readonly topeObras = porTandas(() => this.abierto(), () => { const a = this.abierto(); return a?.tipo === 'autor' ? a.poemas.length : 0; }, 10, 8);
  /** La hoja del poema se arma en cuatro cuadros: cabeza, ciudades, texto y lo de abajo. */
  protected readonly etapa = porEtapas(() => this.abierto(), 3);
  protected readonly camino = signal<string[]>([]);
  protected readonly eligiendoDestino = signal<Poema | null>(null);
  protected readonly creditos = signal(false);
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
    return d ? IDIOMAS.filter((l) => d.poemas.some((p) => p.l === l)).map((l) => ({ l, nombre: this.L.idioma(l), n: d.poemas.filter((p) => p.l === l).length })) : [];
  });
  protected readonly total = computed(() => miles(this.datos()?.poemas.length ?? 0));
  protected readonly conteo = computed(() => {
    const d = this.datos();
    if (!d) return '';
    const paises = new Set(d.autores.flatMap((a) => (a.pais ? [paisDeHoy(a.pais)] : []))).size;
    return this.L.tr(`${d.autores.length} autores · ${this.idiomas().length} idiomas · ${paises} países`, `${d.autores.length} authors · ${this.idiomas().length} languages · ${paises} countries`);
  });
  protected readonly caminoPoemas = computed(() => this.camino().map((id) => this.poemas.get(id)!).filter(Boolean));
  protected readonly vecinos = computed(() => {
    const a = this.abierto();
    return a?.tipo === 'poema' ? a.poema.v.map((id) => this.poemas.get(id)!).filter(Boolean) : [];
  });
  protected readonly todosVisibles = computed(() => this.visibles().size >= this.idiomas().length);

  constructor() {
    effect(() => { const i = this.abierto() ? this.indiceCiudadDeParte() : 0; this.escena?.senalarCiudad(i); });
    // en tarea aparte: montar la pagina, abrir el worker y pedir el motor en una sola detenia un celular lento
    afterNextRender(() => setTimeout(() => this.iniciar()));
  }

  // ------------------------------------------------------------ arranque
  private async iniciar() {
    // el motor (Three.js) baja aparte, a la vez que los datos: la pagina se pinta sin esperarlo
    this.motor = import('../motor/escena');
    const grafica = despertarGrafica();
    const nombres = this.L.cargar();
    const datos: Galaxia = await (await fetch('datos/galaxia.json')).json();
    await nombres; // antes de pintar: que nadie aparezca un momento en una escritura que no lee
    // «XCIV - Novellamente…» se escribe «XCIV. Novellamente…»; el titulo de la fuente no se toca en los datos
    for (const p of datos.poemas) p.t = p.t.replace(/^([IVXLCDM]+) - /, '$1. ');
    this.autores = new Map(datos.autores.map((a) => [a.id, a]));
    this.poemas = new Map(datos.poemas.map((p) => [p.id, p]));
    this.datos.set(datos);
    await grafica;
    await this.montarEscena();
    this.cargado.set(true);
    await this.leerHash();
    window.addEventListener('popstate', this.alCambiarHash);
  }

  private motor!: Promise<typeof import('../motor/escena')>;
  private async montarEscena() {
    const datos = this.datos()!;
    await document.fonts.ready.catch(() => null);
    this.escena?.destruir();
    const { Escena } = await this.motor;
    const e = await Escena.crear(this.cielo().nativeElement, this.capaEtiquetas().nativeElement, datos, this.L, { quieto: this.quieto });
    this.escena = e;
    e.alTocar = (b) => this.tocar(b);
    e.alAvanzar = (d) => this.avanzar(d);
    e.alPasar = (b, x, y) => {
      // el planeta abierto y la ciudad ya dicen su nombre: sin letrero encima
      const a = this.abierto(), propio = b?.tipo === 'poema' && a?.tipo === 'poema' && a.poema.id === b.poema.id;
      this.senal.set(b && !propio && !this.enCiudad() ? { b, x, y } : null);
    };
    e.alAcercar = (b) => this.llegar(b);
    e.alAlejar = (de) => this.alejar(de);
    this.encuadrar();
    if (!this.todosVisibles()) e.filtrar(this.visibles());
    this.ponerEtiquetas();
  }

  /** Corre el centro de la vista para que el panel no tape la galaxia. */
  private encuadrar() {
    const angosto = innerWidth < 760;
    const panel = !!this.abierto() && !this.enCiudad();
    if (this.enCiudad()) return this.escena?.encuadrar(0, angosto ? -0.13 : -0.07);
    this.escena?.encuadrar(angosto ? 0 : panel ? (this.dosTextos() ? -0.22 : -0.15) : 0.05, angosto ? (panel ? -0.215 : 0.02) : panel ? 0.02 : -0.015);
  }

  /**
   * Que nombres se leen en la portada: cambian en cada visita, sin preferir a los famosos,
   * y siempre hay alguien de Mexico y de otros paises de lengua espanola.
   */
  private readonly suerte = sorteo((Date.now() % 99991) + 1);
  private turnos = new Map<string, number>();
  private turno(x: Autor): number {
    if (!this.turnos.size) {
      const lista = [...this.autores.values()].map((a) => ({ a, s: this.suerte() })).sort((p, q) => q.s - p.s);
      lista.forEach(({ a, s }) => this.turnos.set(a.id, s * 60));
      const suben = (f: (a: Autor) => boolean, n: number) => lista.filter(({ a }) => f(a)).slice(0, n).forEach(({ a, s }) => this.turnos.set(a.id, 70 + s * 20));
      suben((a) => a.idioma === 'es' && a.pais !== 'México', 2);
      // los de Mexico quedan entre muchas estrellas: con 100 o mas, su nombre puede ir encima de alguna
      lista.filter(({ a }) => a.pais === 'México').slice(0, 4).forEach(({ a, s }) => this.turnos.set(a.id, 100 + s * 20));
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
    const vis = this.visibles(), enGalaxia = !a;
    this.escena.ponerEtiquetas([
      ...d.autores.filter((x) => vis.has(x.idioma)).map((x) => ({ texto: this.L.letrero(x), clase: x.n >= 25 ? 'de-autor grande' : 'de-autor', xyz: x.xyz, peso: (enGalaxia ? this.turno(x) : x.n) + (a?.tipo === 'autor' && a.autor.id === x.id ? 2000 : 0) + (a?.tipo === 'poema' && a.poema.a === x.id ? 400 : 0) })),
      ...fijos,
    ]);
  }

  // ------------------------------------------------------------ abrir
  private cargarTextos(autor: string) {
    if (!this.textos.has(autor)) this.textos.set(autor, fetch(`datos/textos/${autor}.json`).then((r) => r.json()));
    return this.textos.get(autor)!;
  }

  protected async abrirPoema(id: string, opciones: { hash?: boolean; viaje?: boolean } = {}) {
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
    this.abierto.set({ tipo: 'poema', poema, autor: this.autores.get(poema.a)!, texto });
    this.ciudades.set(ciudadesDe(poema, texto, traduccion, this.L));
    this.parte.set(0);
    this.hojaGrande.set(false);
    this.visitar(poema.a);
    if (opciones.hash !== false) this.escribirHash();
    this.verAyuda();
    // la hoja, los planetas y los nombres entran en cuadros distintos: juntos detenian el viaje
    const sigue = () => { const a = this.abierto(); return a?.tipo === 'poema' && a.poema === poema; };
    this.abriendo = id;
    await otroCuadro();
    if (this.abriendo === id) this.abriendo = '';
    if (!sigue()) return;
    this.escena?.fijarSector(poema.a);
    this.escena?.abrirPlaneta(poema, this.partesPlaneta());
    await otroCuadro();
    if (!sigue()) return;
    this.escena?.marcar(id);
    this.encuadrar();
    if (opciones.viaje !== false) this.escena?.enfocarPlaneta(poema, this.distPlaneta(poema));
    await otroCuadro();
    if (sigue()) this.ponerEtiquetas();
  }

  protected abrirAutor(id: string, opciones: { hash?: boolean; viaje?: boolean } = {}) {
    const autor = this.autores.get(id);
    if (!autor) return;
    this.salirCiudad(false);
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
      if (opciones.viaje !== false) this.escena?.enfocar(autor.xyz, this.distSector(autor));
      return otroCuadro().then(() => { if (sigue()) this.ponerEtiquetas(); });
    });
  }

  /** Su biografia y unos versos suyos para recibir a quien llega; los versos cambian en cada visita. */
  private presentar(autor: Autor) {
    const l = this.L.actual(), sigue = () => { const a = this.abierto(); return a?.tipo === 'autor' && a.autor.id === autor.id && this.L.actual() === l; };
    this.ficha.set(null);
    this.muestra.set(null);
    this.L.ficha(autor.id).then((f) => { if (sigue()) this.ficha.set(f); });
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
    if (this.creditos()) return this.cerrarCreditos();
    if (this.eligiendoDestino()) return this.eligiendoDestino.set(null);
    if (this.enCiudad()) return this.salirCiudad();
    const a = this.abierto();
    if (!a) return;
    if (a.tipo === 'poema') return this.abrirAutor(a.autor.id);
    this.soltarTodo();
    this.escena?.enfocar(null);
  }

  /** Cierra la ficha y vuelve a la galaxia, sin mover la camara. */
  protected soltarTodo() {
    this.abierto.set(null);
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

  private tocar(b: Blanco | null) {
    this.senal.set(null);
    if (!b) return;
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
    if (r.tipo === 'autor' && !this.eligiendoDestino()) this.abrirAutor(r.autor.id);
    else if (r.tipo === 'poema') this.abrirPoema(r.poema.id);
  }

  protected alAzar() {
    const d = this.datos();
    if (!d) return;
    const vis = d.poemas.filter((p) => this.visibles().has(p.l));
    const p = vis[Math.floor(Math.random() * vis.length)];
    if (p) this.abrirPoema(p.id);
  }

  /** Viaja a un sector que no se ha visitado en esta sesion (nada se guarda fuera del navegador). */
  protected sectorDesconocido() {
    const d = this.datos();
    if (!d) return;
    const vistos = new Set(visitados());
    const actual = this.abierto()?.autor.id;
    let candidatos = d.autores.filter((a) => !vistos.has(a.id) && a.id !== actual && this.visibles().has(a.idioma));
    if (!candidatos.length) { guardarSesion('galaxia-visitados', '[]'); candidatos = d.autores.filter((a) => a.id !== actual); }
    const a = candidatos[Math.floor(Math.random() * candidatos.length)];
    if (a) { this.abrirAutor(a.id); this.decir(this.L.tr(`Sector ${this.L.autor(a)}: ${a.n} ${a.n === 1 ? 'planeta' : 'planetas'}.`, `${this.L.autor(a)} sector: ${a.n} ${a.n === 1 ? 'planet' : 'planets'}.`)); }
  }

  private visitar(id: string) {
    const v = visitados();
    if (!v.includes(id)) guardarSesion('galaxia-visitados', JSON.stringify([...v, id]));
  }

  private distSector(a: Autor) {
    return Math.max(0.4, a.r * (innerWidth < 760 ? 4.9 : 2.9));
  }

  private distPlaneta(p: Poema) {
    return radioPlaneta(p.n) * (innerWidth < 760 ? 8 : 6.4);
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
    return a?.tipo === 'poema' && a.texto.partes ? this.parte() : 0;
  }

  protected elegirCiudad(k: number) {
    if (this.modo() === 'ciudad') this.irA(k, 0);
    else {
      this.parte.set(this.indiceParte(k));
      if (innerWidth < 760) this.hojaGrande.set(true);
    }
  }

  protected irA(ciudad: number, verso: number) {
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

  protected avanzar(d: number) {
    const c = this.enCiudad();
    if (!c) return;
    const lista = this.ciudades();
    let { ciudad, verso } = c;
    verso += d;
    if (verso >= lista[ciudad].versos.length) { if (ciudad + 1 >= lista.length) return this.decir(this.L.tr('Fin del poema.', 'End of the poem.')); ciudad++; verso = 0; }
    if (verso < 0) { if (ciudad === 0) return; ciudad--; verso = lista[ciudad].versos.length - 1; }
    this.irA(ciudad, verso);
  }

  protected salirCiudad(enfocar = true) {
    if (!this.enCiudad()) return;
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
    if (innerWidth < 760) this.hojaGrande.set(false);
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
    if (ec) partes.push(`ciudad=${ec.ciudad + 1}`, `verso=${ec.verso + 1}`);
    if (a?.tipo === 'autor') partes.push(`autor=${a.autor.id}`);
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
      if (!ya) await this.abrirPoema(poema, { hash: false });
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
  protected mundo = (p: Poema) => (this.L.ui() === 'en' ? MUNDOS_EN : MUNDOS)[familiaDe(p)];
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
    // estrofas muy cortas se juntan: a lo mas doce caserios por planeta
    while (bloques.length > 12) {
      let k = 0;
      for (let i = 1; i < bloques.length - 1; i++) if (bloques[i].lineas.length + bloques[i + 1].lineas.length < bloques[k].lineas.length + bloques[k + 1].lineas.length) k = i;
      bloques.splice(k, 2, { nombre: '', lineas: [...bloques[k].lineas, ...bloques[k + 1].lineas] });
    }
    if (bloques.length === 1) { bloques[0].nombre = L.titulo(p); bloques[0].lang = L.langTitulo(p); }
    for (const b of bloques) if (!b.nombre) {
      const { o, t: x } = b.lineas[0], traducido = !!x && L.actual() !== 'original';
      b.nombre = recortar((traducido ? x : o).trim());
      b.lang = traducido ? L.ui() : p.l;
    }
  }
  let n = 0;
  // en un poema de 60 versos o mas la primera estrofa es la cabecera: un pueblo entre caserios
  const cabecera = !t.partes?.length && p.n >= 60;
  return bloques.map((b, i) => {
    const llenos = b.lineas.filter((l) => l.o.trim()), versos = llenos.map((l) => l.o);
    const c = { cabecera: cabecera && i === 0, nombre: b.nombre, lang: b.lang ?? p.l, tr: llenos.some((l) => l.t) ? llenos.map((l) => l.t) : null, tipo: tipoCiudad(cabecera && i === 0 ? Math.max(60, versos.length) : versos.length), versos, inicio: n + 1 };
    n += versos.length;
    return c;
  });
}

function recortar(t: string) {
  const s = t.replace(/[,;:.]+$/, '');
  return s.length > 38 ? s.slice(0, 36).replace(/\s+\S*$/, '') + '…' : s;
}

function visitados(): string[] {
  try { return JSON.parse(sessionStorage.getItem('galaxia-visitados') ?? '[]'); } catch { return []; }
}

function guardarSesion(k: string, v: string) {
  try { sessionStorage.setItem(k, v); } catch { /* sin almacenamiento */ }
}

function leer(k: string) {
  try { return localStorage.getItem(k); } catch { return null; }
}

function guardar(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ }
}
