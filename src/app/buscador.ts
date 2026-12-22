import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild, OnDestroy, effect } from '@angular/core';
import { Autor, NOMBRE_IDIOMA, Poema } from '../motor/tipos';
import { porEtapas } from './porTandas';

export type Resultado = { tipo: 'poema'; poema: Poema; autor: string; donde: 'titulo' | 'verso' } | { tipo: 'autor'; autor: Autor };

/** Quita acentos y signos para comparar (igual que el indice de herramientas/posiciones.py). */
export const plano = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Busca por titulo, autor o palabra de un verso. El indice de versos se baja solo la primera vez que hace falta. */
@Component({
  selector: 'app-buscador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="caja" role="search">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4.5 4.5" /></svg>
      <input
        #campo
        type="search"
        [placeholder]="lugar()"
        aria-label="Buscar por título, autor o palabra"
        role="combobox"
        aria-autocomplete="list"
        aria-controls="resultados"
        [attr.aria-expanded]="abierto()"
        [attr.aria-activedescendant]="abierto() && resultados().length ? 'r-' + activo() : null"
        [value]="consulta()"
        (input)="escribir($any($event.target).value)"
        (focus)="enfocado.set(true)"
        (blur)="soltar()"
        (keydown)="tecla($event)"
      />
      @if (consulta()) {
        <button type="button" class="borrar" (mousedown)="$event.preventDefault()" (click)="limpiar()" aria-label="Borrar búsqueda">×</button>
      } @else {
        <kbd aria-hidden="true">/</kbd>
      }
    </div>
    @if (abierto()) {
      <ul id="resultados" class="lista" role="listbox" aria-label="Resultados">
        @for (r of filas(); track $index; let i = $index) {
          <li
            [id]="'r-' + i"
            role="option"
            [attr.aria-selected]="i === activo()"
            [class.activo]="i === activo()"
            (mousedown)="$event.preventDefault()"
            (click)="elegir(r)"
            (mouseenter)="activo.set(i)"
          >
            @if (r.tipo === 'autor') {
              <span class="tipo">Autor</span>
              <span class="t">{{ r.autor.nombre }}</span>
              <span class="m">{{ r.autor.nac ?? '?' }}–{{ r.autor.muerte }} · {{ r.autor.n }} poemas</span>
            } @else {
              <span class="tipo">{{ r.donde === 'verso' ? 'En el texto' : idioma(r.poema) }}</span>
              <span class="t" [attr.lang]="r.poema.l">{{ r.poema.t }}</span>
              <span class="m">{{ r.autor }}</span>
            }
          </li>
        } @empty {
          <li class="vacio" role="presentation">{{ cargando() ? 'Buscando en los versos…' : 'Nada con «' + consulta() + '».' }}</li>
        }
      </ul>
    }
  `,
  styleUrl: './buscador.css',
})
export class Buscador implements OnDestroy {
  readonly poemas = input.required<Poema[]>();
  readonly autores = input.required<Map<string, Autor>>();
  readonly lugar = input('Buscar título, autor o palabra');
  readonly elegido = output<Resultado>();
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  protected readonly consulta = signal('');
  protected readonly enfocado = signal(false);
  protected readonly activo = signal(0);
  protected readonly cargando = signal(false);
  /** Poemas con la frase en algun verso, del worker; q dice a que consulta responden. */
  private readonly enVersos = signal<{ q: string; ids: string[] }>({ q: '', ids: [] });
  private obrero: Worker | null = null;
  private readonly porId = computed(() => new Map(this.poemas().map((p) => [p.id, p])));

  /** Titulos sin acentos ni mayusculas. Se preparan de a pocos entre cuadro y cuadro: hacerlo todo en la primera letra la detenia. */
  private readonly memoria = new Map<string, string>();
  private readonly preparar = effect((alTerminar) => {
    const lista = this.poemas();
    let i = 0, vivo = true;
    alTerminar(() => (vivo = false));
    const tanda = () => {
      const t0 = performance.now();
      while (vivo && i < lista.length && performance.now() - t0 < 4) { this.limpio(lista[i]); i++; }
      if (vivo && i < lista.length) setTimeout(tanda, 24);
      else if (vivo) { this.planos(); this.autoresPlanos(); }
    };
    if (lista.length) setTimeout(tanda, 1200);
  });
  private limpio(p: Poema): string {
    let t = this.memoria.get(p.id);
    if (t === undefined) this.memoria.set(p.id, (t = plano(p.t)));
    return t;
  }
  private readonly planos = computed(() => this.poemas().map((p) => ({ p, t: this.limpio(p) })));
  private readonly autoresPlanos = computed(() => [...this.autores().values()].map((a) => ({ a, t: plano(a.nombre + ' ' + (a.o ?? '')) })));

  protected readonly resultados = computed<Resultado[]>(() => {
    const q = plano(this.buscada());
    if (!q) return [];
    const nombre = (p: Poema) => this.autores().get(p.a)?.nombre ?? '';
    const autores = this.autoresPlanos().filter((x) => x.t.includes(q)).slice(0, 3).map((x) => ({ tipo: 'autor' as const, autor: x.a }));
    const titulos = this.planos().filter((x) => x.t.includes(q));
    titulos.sort((a, b) => Number(!a.t.startsWith(q)) - Number(!b.t.startsWith(q)));
    const enTitulo = new Set(titulos.map((x) => x.p.id));
    const res: Resultado[] = [...autores, ...titulos.slice(0, 7).map((x) => ({ tipo: 'poema' as const, poema: x.p, autor: nombre(x.p), donde: 'titulo' as const }))];
    const v = this.enVersos();
    if (v.q === q)
      for (const id of v.ids) {
        const p = this.porId().get(id);
        if (res.length >= 12) break;
        if (p && !enTitulo.has(id)) res.push({ tipo: 'poema', poema: p, autor: nombre(p), donde: 'verso' });
      }
    return res;
  });

  protected readonly abierto = computed(() => this.enfocado() && !!this.consulta().trim() && !!this.buscada().trim());

  /** Al abrirse, la lista entra de tres en tres filas por cuadro: acomodarla entera la primera vez detenia la letra siguiente. */
  private readonly etapa = porEtapas(() => this.abierto(), 3);
  protected readonly filas = computed(() => this.resultados().slice(0, 3 * (this.etapa() + 1)));

  enfocar() {
    this.campo().nativeElement.focus();
  }

  protected idioma = (p: Poema) => NOMBRE_IDIOMA[p.l];

  /** Lo que ya se busco: va un poco detras de lo escrito, para que la letra aparezca sin esperar a la lista. */
  private readonly buscada = signal('');
  protected async escribir(v: string) {
    this.consulta.set(v);
    // espera una pausa corta al teclear: armar la lista con cada letra detiene la siguiente
    await new Promise((r) => setTimeout(r, 200));
    if (this.consulta() === v) this.buscar(v);
  }

  private buscar(v: string) {
    this.buscada.set(v);
    this.activo.set(0);
    const q = plano(v);
    if (q.length < (/\p{Script=Han}/u.test(q) ? 1 : 3)) return;
    if (!this.obrero) {
      this.obrero = new Worker(new URL('./busqueda.worker', import.meta.url), { type: 'module', name: 'busqueda' });
      this.obrero.onmessage = ({ data }) => {
        if (data.q !== plano(this.consulta())) return;
        this.enVersos.set(data);
        this.cargando.set(false);
      };
    }
    this.cargando.set(true);
    this.obrero.postMessage({ url: new URL('datos/busqueda.json', document.baseURI).href, q, tope: 24 });
  }

  protected soltar() {
    // un respiro para que el toque en un resultado cuente; si el foco ya volvio, la lista se queda
    setTimeout(() => document.activeElement !== this.campo().nativeElement && this.enfocado.set(false), 120);
  }

  ngOnDestroy() {
    this.obrero?.terminate();
  }

  protected limpiar() {
    this.consulta.set('');
    this.enfocar();
  }

  protected tecla(e: KeyboardEvent) {
    if (this.buscada() !== this.consulta() && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) this.buscar(this.consulta());
    const n = this.resultados().length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); this.activo.set((this.activo() + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); this.activo.set((this.activo() - 1 + n) % n); }
    else if (e.key === 'Enter' && n) { e.preventDefault(); this.elegir(this.resultados()[this.activo()]); }
    else if (e.key === 'Escape') { e.stopPropagation(); this.consulta() ? this.consulta.set('') : this.campo().nativeElement.blur(); }
  }

  protected elegir(r: Resultado) {
    this.elegido.emit(r);
    this.consulta.set('');
    this.campo().nativeElement.blur();
  }
}
