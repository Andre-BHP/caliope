import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { Autor, IDIOMAS, paisDeHoy, Region, REGIONES } from '../motor/tipos';
import { Lenguas } from './lengua';

type Por = 'poco' | 'lengua' | 'lugar' | 'epoca';
/** Por anio de muerte: el ultimo tramo que lo alcanza. */
const EPOCAS: [number, string, string][] = [
  [-Infinity, 'Antes del año 1000', 'Before the year 1000'], [1000, 'De 1000 a 1499', '1000 to 1499'], [1500, 'Siglo XVI', '16th century'], [1600, 'Siglo XVII', '17th century'],
  [1700, 'Siglo XVIII', '18th century'], [1800, 'De 1800 a 1849', '1800 to 1849'], [1850, 'De 1850 a 1899', '1850 to 1899'], [1900, 'De 1900 a 1925', '1900 to 1925'], [1926, 'De 1926 en adelante', '1926 onwards'],
];

/** Todos los autores con poemas, para recorrerlos por lengua, lugar o epoca, o ver primero a los poco conocidos. */
@Component({
  selector: 'app-autores',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!fija()) { <div class="fondo" (click)="cerrar.emit()"></div> }
    <article #hoja class="hoja" [attr.role]="fija() ? 'region' : 'dialog'" [attr.aria-modal]="fija() ? null : true" aria-labelledby="autores-titulo" tabindex="-1" (keydown.escape)="cerrar.emit()">
      <header>
        @if (!fija()) { <button type="button" class="x" (click)="cerrar.emit()" [attr.aria-label]="L.tr('Cerrar la lista de autores', 'Close the list of authors')">×</button> }
        <h2 id="autores-titulo">{{ autores().length }} {{ L.tr('autores', 'authors') }}</h2>
        <div class="por" role="group" [attr.aria-label]="L.tr('Ordenar por', 'Arrange by')">
          @for (p of formas; track p.id) { <button type="button" [attr.aria-pressed]="por() === p.id" (click)="por.set(p.id)">{{ L.tr(p.es, p.en) }}</button> }
        </div>
        @if (por() === 'poco') { <p>{{ L.tr('Tienen página en menos de 15 Wikipedias. Son la mejor puerta para encontrar a alguien nuevo.', 'They have a page in fewer than 15 Wikipedias. The best way in to someone new.') }}</p> }
        @if (por() === 'lugar') {
          <div class="por regiones" role="group" [attr.aria-label]="L.tr('Región del mundo', 'Region of the world')">
            <button type="button" [attr.aria-pressed]="!region()" (click)="region.set(null)">{{ L.tr('Todo el mundo', 'Whole world') }} <i>{{ autores().length }}</i></button>
            @for (r of regiones(); track r.g) { <button type="button" [attr.aria-pressed]="region() === r.g" (click)="region.set(r.g)">{{ r.nombre }} <i>{{ r.n }}</i></button> }
          </div>
        }
        @if (conocidos().length) { <p class="conocidos"><span>{{ L.tr('Has conocido a ' + conocidos().length + ' de ' + autores().length + '. La lista vive solo en este aparato.', 'You have met ' + conocidos().length + ' of ' + autores().length + '. The list lives only on this device.') }}</span> <button type="button" (click)="olvidar.emit()">{{ L.tr('Borrarla', 'Clear it') }}</button></p> }
        @if (por() === 'epoca') { <p>{{ L.tr('Según el año en que murieron.', 'By the year of their death.') }}</p> }
      </header>
      @for (g of grupos(); track por() + g.nombre) {
        <details [open]="$first">
          <summary>{{ g.nombre }} <span>{{ g.autores.length }}</span></summary>
          <ul>
            @for (a of g.autores; track a.id) {
              <li><button type="button" (click)="elegido.emit(a.id)">
                @if (vistos().has(a.id)) { <em>{{ L.tr('Visto', 'Met') }}</em> }<b>{{ L.autor(a) }}</b>@if (L.enSuEscritura(a); as o) { <i dir="auto" [attr.lang]="a.idioma">{{ o }}</i> }
                <span>{{ L.vida(a) }}{{ por() !== 'lugar' && a.pais ? ' · ' + L.pais(a.pais) : por() === 'lugar' ? ' · ' + L.idioma(a.idioma) : '' }} · {{ a.n }} {{ a.n === 1 ? L.tr('poema', 'poem') : L.tr('poemas', 'poems') }}</span>
              </button></li>
            }
          </ul>
        </details>
      }
    </article>
  `,
  styleUrl: './autores.css',
})
export class Autores {
  protected readonly L = inject(Lenguas);
  readonly autores = input.required<Autor[]>();
  /** Es la pagina entera y no una hoja que se abre encima (cuando no hay grafica). */
  readonly fija = input(false);
  readonly conocidos = input<readonly string[]>([]);
  protected readonly vistos = computed(() => new Set(this.conocidos()));
  readonly olvidar = output<void>();
  readonly cerrar = output<void>();
  readonly elegido = output<string>();
  private readonly hoja = viewChild.required<ElementRef<HTMLElement>>('hoja');
  protected readonly por = signal<Por>('poco');
  protected readonly formas: { id: Por; es: string; en: string }[] = [
    { id: 'poco', es: 'Poco conocidos', en: 'Little known' }, { id: 'lengua', es: 'Lengua', en: 'Language' }, { id: 'lugar', es: 'Lugar', en: 'Place' }, { id: 'epoca', es: 'Época', en: 'Period' },
  ];
  protected readonly region = signal<Region | null>(null);
  protected readonly regiones = computed(() => (Object.keys(REGIONES) as Region[]).map((g) => ({ g, nombre: this.L.tr(...REGIONES[g]), n: this.autores().filter((a) => a.g === g).length })));
  protected readonly grupos = computed(() => {
    const por = this.por(), en = this.L.ui() === 'en', orden = new Intl.Collator(this.L.ui()).compare, g = new Map<string, Autor[]>();
    const nombre = (a: Autor) => por === 'lugar' ? (a.pais ? this.L.pais(paisDeHoy(a.pais)) : this.L.tr('Sin lugar conocido', 'Place unknown')) : por === 'epoca' ? EPOCAS.filter(([d]) => a.muerte >= d).at(-1)![en ? 2 : 1] : this.L.idioma(a.idioma);
    for (const a of this.autores()) if ((por !== 'poco' || a.p) && (por !== 'lugar' || !this.region() || a.g === this.region())) { const n = nombre(a); (g.get(n) ?? g.set(n, []).get(n)!).push(a); }
    const fijo = por === 'epoca' ? EPOCAS.map((e) => e[en ? 2 : 1]) : IDIOMAS.map((l) => this.L.idioma(l));
    return [...g].map(([n, autores]) => ({ nombre: n, autores: autores.sort((a, b) => por === 'epoca' ? a.muerte - b.muerte : orden(this.L.autor(a), this.L.autor(b))) }))
      .sort((a, b) => por === 'lugar' ? orden(a.nombre, b.nombre) : por === 'poco' ? b.autores.length - a.autores.length : fijo.indexOf(a.nombre) - fijo.indexOf(b.nombre));
  });

  constructor() {
    afterNextRender(() => { if (!this.fija()) this.hoja().nativeElement.focus(); });
  }
}
