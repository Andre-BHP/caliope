import { ChangeDetectionStrategy, Component, computed, ElementRef, OnDestroy, signal, viewChild, afterNextRender, HostListener } from '@angular/core';
import { Blanco, caminoEntre, Escena, sorteo } from '../motor/escena';
import { ESTILOS, IdEstilo } from '../motor/estilos';
import { tipoCiudad, TipoCiudad } from '../motor/planetas';
import { Autor, Galaxia, IDIOMAS, Idioma, NOMBRE_IDIOMA, Poema, radioPlaneta, Texto } from '../motor/tipos';
import { Buscador, Resultado } from './buscador';
import { Creditos } from './creditos';
import { Lectura } from './lectura';

const FUENTE_GLIFOS: Record<IdEstilo, string> = { nebulosa: "'Cormorant Garamond'", atlas: "'EB Garamond'", tipos: "'Fraunces'" };
const ORDEN_ESTILOS: IdEstilo[] = ['nebulosa', 'atlas', 'tipos'];

/** Una ciudad del planeta abierto: una parte (canto, libro) o, en poemas cortos, una estrofa. */
export interface CiudadPoema {
  nombre: string;
  tipo: TipoCiudad;
  versos: string[]; // solo los renglones con texto
  inicio: number; // numero del primer verso dentro del poema
}

type ModoLectura = 'ciudad' | 'simple';
const sinMovimiento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Abierto =
  | { tipo: 'poema'; poema: Poema; autor: Autor; texto: Texto }
  | { tipo: 'autor'; autor: Autor; poemas: Poema[] };

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Lectura, Buscador, Creditos],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '[attr.data-estilo]': 'estilo().id', '[class.con-panel]': '!!abierto() && !enCiudad()', '[class.en-ciudad]': '!!enCiudad()' },
})
export class App implements OnDestroy {
  private readonly cielo = viewChild.required<ElementRef<HTMLElement>>('cielo');
  private readonly capaEtiquetas = viewChild.required<ElementRef<HTMLElement>>('etiquetas');
  private readonly buscador = viewChild(Buscador);
  private readonly params = new URLSearchParams(location.search);
  private readonly quieto = this.params.has('quieto');

  protected readonly estilos = ORDEN_ESTILOS.map((id) => ESTILOS[id]);
  protected readonly estilo = signal(ESTILOS[estiloInicial(this.params)]);
  protected readonly datos = signal<Galaxia | null>(null);
  protected readonly cargado = signal(false);
  protected readonly abierto = signal<Abierto | null>(null);
  protected readonly camino = signal<string[]>([]);
  protected readonly eligiendoDestino = signal<Poema | null>(null);
  protected readonly creditos = signal(false);
  protected readonly visibles = signal<Set<Idioma>>(new Set(IDIOMAS));
  protected readonly senal = signal<{ b: Blanco; x: number; y: number } | null>(null);
  protected readonly aviso = signal('');
  protected readonly ayuda = signal(!leer('galaxia-ayuda-vista'));
  protected readonly hojaGrande = signal(false);
  /** Ciudad que se reacomoda o lectura simple: lo elige quien lee; sin movimiento, empieza en simple. */
  protected readonly modo = signal<ModoLectura>((leer('galaxia-modo') as ModoLectura | null) ?? (sinMovimiento() ? 'simple' : 'ciudad'));
  protected readonly ciudades = signal<CiudadPoema[]>([]);
  protected readonly parte = signal(0);
  protected readonly enCiudad = signal<{ ciudad: number; verso: number } | null>(null);
  protected readonly ciudadActual = computed(() => { const c = this.enCiudad(); return c ? this.ciudades()[c.ciudad] : null; });
  protected readonly versoActual = computed(() => { const c = this.enCiudad(), x = this.ciudadActual(); return c && x ? x.versos[c.verso] ?? '' : ''; });

  protected autores = new Map<string, Autor>();
  private poemas = new Map<string, Poema>();
  private textos = new Map<string, Promise<Texto[]>>();
  private escena: Escena | null = null;

  protected readonly idiomas = computed(() => {
    const d = this.datos();
    return d ? IDIOMAS.filter((l) => d.poemas.some((p) => p.l === l)).map((l) => ({ l, nombre: NOMBRE_IDIOMA[l], n: d.poemas.filter((p) => p.l === l).length })) : [];
  });
  protected readonly total = computed(() => (this.datos()?.poemas.length ?? 0).toLocaleString('es-MX'));
  protected readonly conteo = computed(() => {
    const d = this.datos();
    if (!d) return '';
    const paises = new Set(d.autores.map((a) => a.pais).filter(Boolean)).size;
    return `${d.autores.length} autores · ${this.idiomas().length} idiomas · ${paises} países`;
  });
  protected readonly caminoPoemas = computed(() => this.camino().map((id) => this.poemas.get(id)!).filter(Boolean));
  protected readonly vecinos = computed(() => {
    const a = this.abierto();
    return a?.tipo === 'poema' ? a.poema.v.map((id) => this.poemas.get(id)!).filter(Boolean) : [];
  });
  protected readonly inicial = computed(() => {
    const a = this.abierto();
    if (a?.tipo !== 'poema') return '';
    return [...a.poema.t.normalize('NFD').replace(/\p{M}/gu, '')].find((c) => /\p{L}/u.test(c))?.toUpperCase() ?? '';
  });
  protected readonly todosVisibles = computed(() => this.visibles().size >= this.idiomas().length);

  constructor() {
    document.documentElement.dataset['estilo'] = this.estilo().id;
    afterNextRender(() => this.iniciar());
  }

  // ------------------------------------------------------------ arranque
  private async iniciar() {
    const datos: Galaxia = await (await fetch('datos/galaxia.json')).json();
    this.autores = new Map(datos.autores.map((a) => [a.id, a]));
    this.poemas = new Map(datos.poemas.map((p) => [p.id, p]));
    this.datos.set(datos);
    await this.montarEscena();
    this.cargado.set(true);
    await this.leerHash();
    window.addEventListener('popstate', this.alCambiarHash);
  }

  private async montarEscena() {
    const datos = this.datos()!;
    const fuente = FUENTE_GLIFOS[this.estilo().id];
    await Promise.all([document.fonts.load(`400 48px ${fuente}`), document.fonts.ready]).catch(() => null);
    this.escena?.destruir();
    const e = new Escena(this.cielo().nativeElement, this.capaEtiquetas().nativeElement, datos, this.estilo(), { quieto: this.quieto, fuenteGlifos: fuente });
    this.escena = e;
    e.alTocar = (b) => this.tocar(b);
    e.alAvanzar = (d) => this.avanzar(d);
    e.alPasar = (b, x, y) => this.senal.set(b ? { b, x, y } : null);
    this.encuadrar();
    if (!this.todosVisibles()) e.filtrar(this.visibles());
    const c = this.camino();
    if (c.length > 1) e.trazarCamino(c);
    const a = this.abierto();
    if (a?.tipo === 'poema') { e.fijarSector(a.poema.a); e.abrirPlaneta(a.poema, this.partesPlaneta()); e.marcar(a.poema.id); e.enfocar(a.poema.xyz, this.distPlaneta(a.poema)); }
    else if (a?.tipo === 'autor') { e.fijarSector(a.autor.id); e.enfocar(a.autor.xyz, this.distSector(a.autor)); }
    this.ponerEtiquetas();
    const c2 = this.enCiudad();
    if (c2) this.irA(c2.ciudad, c2.verso);
  }

  /** Corre el centro de la vista para que el panel no tape la galaxia. */
  private encuadrar() {
    const angosto = innerWidth < 760;
    const panel = !!this.abierto() && !this.enCiudad();
    if (this.enCiudad()) return this.escena?.encuadrar(0, angosto ? -0.16 : -0.04);
    this.escena?.encuadrar(angosto ? 0 : panel ? -0.17 : 0.02, angosto ? (panel ? -0.24 : 0.07) : 0);
  }

  private ponerEtiquetas() {
    const d = this.datos();
    if (!d || !this.escena) return;
    const fijos: { texto: string; clase: string; xyz: [number, number, number]; peso: number }[] = [];
    const c = this.caminoPoemas();
    if (c.length > 1) {
      fijos.push({ texto: c[0].t, clase: 'de-poema', xyz: c[0].xyz, peso: 1001 });
      fijos.push({ texto: c[c.length - 1].t, clase: 'de-poema fin', xyz: c[c.length - 1].xyz, peso: 1001 });
    }
    const a = this.abierto();
    if (a?.tipo === 'poema' && !c.some((p) => p.id === a.poema.id)) fijos.push({ texto: a.poema.t, clase: 'de-poema', xyz: a.poema.xyz, peso: 999 });
    const vis = this.visibles();
    this.escena.ponerEtiquetas([
      ...d.autores.filter((x) => vis.has(x.idioma)).map((x) => ({ texto: x.nombre, clase: 'de-autor', xyz: x.xyz, peso: x.n + (a?.tipo === 'autor' && a.autor.id === x.id ? 2000 : 0) + (a?.tipo === 'poema' && a.poema.a === x.id ? 400 : 0) })),
      ...fijos,
    ]);
  }

  // ------------------------------------------------------------ abrir
  private cargarTextos(autor: string) {
    if (!this.textos.has(autor)) this.textos.set(autor, fetch(`datos/textos/${autor}.json`).then((r) => r.json()));
    return this.textos.get(autor)!;
  }

  protected async abrirPoema(id: string, opciones: { hash?: boolean } = {}) {
    const poema = this.poemas.get(id);
    if (!poema) return;
    const texto = (await this.cargarTextos(poema.a)).find((t) => t.id === id);
    if (!texto) return;
    const origen = this.eligiendoDestino();
    if (origen) {
      this.eligiendoDestino.set(null);
      if (origen.id !== id) this.trazar(origen.id, id);
    }
    this.salirCiudad(false);
    this.abierto.set({ tipo: 'poema', poema, autor: this.autores.get(poema.a)!, texto });
    this.ciudades.set(ciudadesDe(poema, texto));
    this.parte.set(0);
    this.hojaGrande.set(false);
    this.visitar(poema.a);
    this.escena?.fijarSector(poema.a);
    this.escena?.abrirPlaneta(poema, this.partesPlaneta());
    this.escena?.marcar(id);
    this.encuadrar();
    this.escena?.enfocar(poema.xyz, this.distPlaneta(poema));
    this.ponerEtiquetas();
    if (opciones.hash !== false) this.escribirHash();
    this.verAyuda();
  }

  protected abrirAutor(id: string, opciones: { hash?: boolean } = {}) {
    const autor = this.autores.get(id);
    if (!autor) return;
    this.salirCiudad(false);
    this.abierto.set({ tipo: 'autor', autor, poemas: this.datos()!.poemas.filter((p) => p.a === id) });
    this.ciudades.set([]);
    this.hojaGrande.set(false);
    this.visitar(id);
    this.escena?.abrirPlaneta(null);
    this.escena?.fijarSector(id);
    this.escena?.marcar(null);
    this.encuadrar();
    this.escena?.enfocar(autor.xyz, this.distSector(autor));
    this.ponerEtiquetas();
    this.cargarTextos(id);
    if (opciones.hash !== false) this.escribirHash();
    this.verAyuda();
  }

  protected cerrar() {
    if (this.creditos()) return this.cerrarCreditos();
    if (this.eligiendoDestino()) return this.eligiendoDestino.set(null);
    if (this.enCiudad()) return this.salirCiudad();
    if (!this.abierto()) return;
    this.abierto.set(null);
    this.ciudades.set([]);
    this.escena?.abrirPlaneta(null);
    this.escena?.fijarSector(null);
    this.escena?.marcar(null);
    this.encuadrar();
    this.escena?.enfocar(null);
    this.ponerEtiquetas();
    this.escribirHash();
  }

  private tocar(b: Blanco | null) {
    this.senal.set(null);
    if (!b) return;
    if (b.tipo === 'ciudad') this.elegirCiudad(b.indice);
    else if (b.tipo === 'poema') this.abrirPoema(b.poema.id);
    else if (this.eligiendoDestino()) this.decir('Elige un poema, no un autor.');
    else this.abrirAutor(b.autor.id);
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
    if (a) { this.abrirAutor(a.id); this.decir(`Sector ${a.nombre}: ${a.n} ${a.n === 1 ? 'planeta' : 'planetas'}.`); }
  }

  private visitar(id: string) {
    const v = visitados();
    if (!v.includes(id)) guardarSesion('galaxia-visitados', JSON.stringify([...v, id]));
  }

  private distSector(a: Autor) {
    return Math.max(0.45, a.r * (innerWidth < 760 ? 4.6 : 3.4));
  }

  private distPlaneta(p: Poema) {
    return radioPlaneta(p.n) * (innerWidth < 760 ? 8.5 : 6.2);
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
    return this.ciudades().map((c) => ({ nombre: c.nombre, versos: c.versos.length }));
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
    this.escena?.entrarCiudad(c.versos[v] ?? '', a.poema.l);
    if (nueva) this.encuadrar();
    this.escribirHash();
  }

  protected avanzar(d: number) {
    const c = this.enCiudad();
    if (!c) return;
    const lista = this.ciudades();
    let { ciudad, verso } = c;
    verso += d;
    if (verso >= lista[ciudad].versos.length) { if (ciudad + 1 >= lista.length) return this.decir('Fin del poema.'); ciudad++; verso = 0; }
    if (verso < 0) { if (ciudad === 0) return; ciudad--; verso = lista[ciudad].versos.length - 1; }
    this.irA(ciudad, verso);
  }

  protected salirCiudad(enfocar = true) {
    if (!this.enCiudad()) return;
    this.enCiudad.set(null);
    this.escena?.entrarCiudad(null);
    this.encuadrar();
    if (enfocar) this.escribirHash();
    this.ponerEtiquetas();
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
    this.camino.set(ruta);
    this.escena?.trazarCamino(ruta);
    this.ponerEtiquetas();
    this.escribirHash();
    const a = this.poemas.get(desde)!, b = this.poemas.get(hasta)!;
    this.decir(`Camino de ${ruta.length - 1} saltos, del ${NOMBRE_IDIOMA[a.l].toLowerCase()} al ${NOMBRE_IDIOMA[b.l].toLowerCase()}.`);
  }

  protected borrarCamino() {
    this.camino.set([]);
    this.escena?.borrarCamino();
    this.ponerEtiquetas();
    this.escribirHash();
  }

  // ------------------------------------------------------------ filtros y estilos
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

  protected async cambiarEstilo(id: IdEstilo) {
    if (id === this.estilo().id) return;
    this.estilo.set(ESTILOS[id]);
    document.documentElement.dataset['estilo'] = id;
    guardar('galaxia-estilo', id);
    await this.montarEscena();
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
  private escribirHash() {
    const a = this.abierto(), c = this.camino();
    const partes: string[] = [];
    if (this.creditos()) partes.push('creditos');
    if (c.length > 1) partes.push(`camino=${c[0]},${c[c.length - 1]}`);
    if (a?.tipo === 'poema') partes.push(`poema=${a.poema.id}`);
    const ec = this.enCiudad();
    if (ec) partes.push(`ciudad=${ec.ciudad + 1}`, `verso=${ec.verso + 1}`);
    if (a?.tipo === 'autor') partes.push(`autor=${a.autor.id}`);
    const h = partes.length ? '#' + partes.join('&') : '';
    if (h === location.hash) return;
    history.pushState(null, '', h || location.pathname + location.search);
  }

  private alCambiarHash = () => this.leerHash();

  private async leerHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    this.creditos.set(h.has('creditos'));
    const camino = h.get('camino')?.split(',');
    if (camino?.length === 2 && this.poemas.has(camino[0]) && this.poemas.has(camino[1])) {
      const ruta = caminoEntre(this.datos()!.poemas, camino[0], camino[1]);
      this.camino.set(ruta);
      this.escena?.trazarCamino(ruta);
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
      this.abierto.set(null);
      this.escena?.abrirPlaneta(null);
      this.escena?.fijarSector(null);
      this.escena?.marcar(null);
      this.encuadrar();
      this.escena?.enfocar(null);
    }
    this.ponerEtiquetas();
  }

  protected async compartir() {
    try {
      await navigator.clipboard.writeText(location.href);
      this.decir('Enlace copiado. Quien lo abra llega a este mismo lugar.');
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
    else if (this.enCiudad() && !enCampo && (e.target as HTMLElement).tagName !== 'CANVAS' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      this.avanzar(e.key === 'ArrowRight' ? 1 : -1);
    }
  }

  protected color = (l: Idioma) => this.estilo().idioma[l];
  protected nombreAutor = (p: Poema) => this.autores.get(p.a)?.nombre ?? '';
  protected nombreIdioma = (l: Idioma) => NOMBRE_IDIOMA[l];
  protected esVisible = (l: Idioma) => this.visibles().has(l);

  ngOnDestroy() {
    window.removeEventListener('popstate', this.alCambiarHash);
    this.escena?.destruir();
    this.escena = null;
  }
}

/** Ciudades del poema: sus partes si es obra larga; si no, cada estrofa (nombrada por su primer verso). */
function ciudadesDe(p: Poema, t: Texto): CiudadPoema[] {
  const lineas = t.texto.split('\n');
  const bloques: { nombre: string; lineas: string[] }[] = [];
  if (t.partes?.length) {
    t.partes.forEach((x, k) => bloques.push({ nombre: x.nombre, lineas: lineas.slice(x.verso, t.partes![k + 1]?.verso ?? lineas.length) }));
  } else {
    let actual: string[] = [];
    for (const l of [...lineas, '']) {
      if (l.trim()) actual.push(l);
      else if (actual.length) { bloques.push({ nombre: '', lineas: actual }); actual = []; }
    }
    // estrofas muy cortas se juntan: a lo mas doce caserios por planeta
    while (bloques.length > 12) {
      let k = 0;
      for (let i = 1; i < bloques.length - 1; i++) if (bloques[i].lineas.length + bloques[i + 1].lineas.length < bloques[k].lineas.length + bloques[k + 1].lineas.length) k = i;
      bloques.splice(k, 2, { nombre: '', lineas: [...bloques[k].lineas, ...bloques[k + 1].lineas] });
    }
    if (bloques.length === 1) bloques[0].nombre = p.t;
    for (const b of bloques) if (!b.nombre) b.nombre = recortar(b.lineas[0].trim());
  }
  let n = 0;
  return bloques.map((b) => {
    const versos = b.lineas.filter((l) => l.trim());
    const c = { nombre: b.nombre, tipo: tipoCiudad(versos.length), versos, inicio: n + 1 };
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

function estiloInicial(params: URLSearchParams): IdEstilo {
  const pedido = params.get('estilo') ?? leer('galaxia-estilo');
  return pedido && pedido in ESTILOS ? (pedido as IdEstilo) : 'nebulosa';
}
