import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { Autor, NOMBRE_IDIOMA, Poema } from '../motor/tipos';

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
        @for (r of resultados(); track $index; let i = $index) {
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
export class Buscador {
  readonly poemas = input.required<Poema[]>();
  readonly autores = input.required<Map<string, Autor>>();
  readonly lugar = input('Buscar título, autor o palabra');
  readonly elegido = output<Resultado>();
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  protected readonly consulta = signal('');
  protected readonly enfocado = signal(false);
  protected readonly activo = signal(0);
  protected readonly cargando = signal(false);
  private readonly indice = signal<Record<string, string> | null>(null);
  private pedido = false;

  private readonly planos = computed(() => this.poemas().map((p) => ({ p, t: plano(p.t) })));
  private readonly autoresPlanos = computed(() => [...this.autores().values()].map((a) => ({ a, t: plano(a.nombre + ' ' + (a.o ?? '')) })));

  protected readonly resultados = computed<Resultado[]>(() => {
    const q = plano(this.consulta());
    if (!q) return [];
    const nombre = (p: Poema) => this.autores().get(p.a)?.nombre ?? '';
    const autores = this.autoresPlanos().filter((x) => x.t.includes(q)).slice(0, 3).map((x) => ({ tipo: 'autor' as const, autor: x.a }));
    const titulos = this.planos().filter((x) => x.t.includes(q));
    titulos.sort((a, b) => Number(!a.t.startsWith(q)) - Number(!b.t.startsWith(q)));
    const enTitulo = new Set(titulos.map((x) => x.p.id));
    const res: Resultado[] = [...autores, ...titulos.slice(0, 7).map((x) => ({ tipo: 'poema' as const, poema: x.p, autor: nombre(x.p), donde: 'titulo' as const }))];
    const ind = this.indice();
    if (ind && q.length >= 3) {
      const seguro = q.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
      const re = new RegExp((/\p{Script=Han}/u.test(q) ? '' : '(^| )') + seguro, 'u');
      for (const p of this.poemas()) {
        if (res.length >= 12) break;
        if (!enTitulo.has(p.id) && re.test(ind[p.id] ?? '')) res.push({ tipo: 'poema', poema: p, autor: nombre(p), donde: 'verso' });
      }
    }
    return res;
  });

  protected readonly abierto = computed(() => this.enfocado() && !!this.consulta().trim());

  enfocar() {
    this.campo().nativeElement.focus();
  }

  protected idioma = (p: Poema) => NOMBRE_IDIOMA[p.l];

  protected escribir(v: string) {
    this.consulta.set(v);
    this.activo.set(0);
    if (v.trim().length >= 3 && !this.pedido) {
      this.pedido = true;
      this.cargando.set(true);
      fetch('datos/busqueda.json')
        .then((r) => r.json())
        .then((d) => this.indice.set(d))
        .catch(() => (this.pedido = false))
        .finally(() => this.cargando.set(false));
    }
  }

  protected soltar() {
    setTimeout(() => this.enfocado.set(false), 120);
  }

  protected limpiar() {
    this.consulta.set('');
    this.enfocar();
  }

  protected tecla(e: KeyboardEvent) {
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
