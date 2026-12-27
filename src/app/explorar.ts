import { ChangeDetectionStrategy, Component, inject, Injectable, input, output, signal } from '@angular/core';
import type { Estrellas, FichaEstrella } from './explorar.worker';
import { Lenguas } from './lengua';
export type { Estrellas, FichaEstrella };

/** Los poetas que aun no tienen poemas aqui: una estrella tenue cada uno. El catalogo vive en su worker. */
@Injectable({ providedIn: 'root' })
export class Explorar {
  readonly total = signal(0);
  private obrero: Worker | null = null;
  private turno = 0;
  private readonly esperan = new Map<number, (d: never) => void>();

  abrir(dibujo: { rampa: number[][]; verdad: number; brillo: number; sectores: number[][] }): Promise<Estrellas | null> {
    this.obrero = new Worker(new URL('./explorar.worker', import.meta.url), { type: 'module', name: 'explorar' });
    return new Promise((r) => {
      this.obrero!.onmessage = ({ data }) => {
        if ('estrellas' in data) { this.total.set(data.estrellas?.total ?? 0); r(data.estrellas); return; }
        this.esperan.get(data.pide)?.(data as never);
        this.esperan.delete(data.pide);
      };
      this.obrero!.postMessage({ url: new URL('datos/explorar.json', document.baseURI).href, ...dibujo });
    });
  }
  private pedir<T>(m: object): Promise<T> {
    const pide = ++this.turno;
    return new Promise((r) => { this.esperan.set(pide, r as (d: never) => void); this.obrero!.postMessage({ ...m, pide }); });
  }
  /** Los colores de las mismas estrellas en otra version de la galaxia. */
  async tenir(d: { rampa: number[][]; verdad: number; brillo: number }) { return this.total() ? (await this.pedir<{ col: Float32Array }>({ rampa: d.rampa, verdad: d.verdad, brillo: d.brillo })).col : null; }
  async ficha(i: number) { return this.total() ? (await this.pedir<{ ficha: FichaEstrella | null }>({ ver: i })).ficha : null; }
  async porQid(qid: number) { return this.total() ? (await this.pedir<{ ficha: FichaEstrella | null }>({ qid })).ficha : null; }
  async buscar(q: string, tope: number) { return this.total() ? this.pedir<{ lista: FichaEstrella[]; cuantas: number }>({ busca: q, tope }) : { lista: [], cuantas: 0 }; }
}

const ROMANO = (n: number) => { let s = ''; for (const [v, r] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as [number, string][]) while (n >= v) { s += r; n -= v; } return s; };
const ORDINAL = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));

/** «1810», «década de 1820», «siglo XII a. C.» */
export function cuando(f: number | [number, number], en: boolean): string {
  if (!f) return '';
  const [a, p] = Array.isArray(f) ? f : [f, 9], n = Math.abs(a), ac = a < 0 ? (en ? ' BC' : ' a. C.') : '';
  if (p === 7) return (en ? `${ORDINAL(n)} century` : `siglo ${ROMANO(n)}`) + ac;
  if (p === 8) return (en ? `${n}s` : `década de ${n}`) + ac;
  return n + ac;
}
export const vida = (e: FichaEstrella, en: boolean) => (e.nac ? `${cuando(e.nac, en)} – ${cuando(e.muerte, en)}` : (en ? 'Died: ' : 'Muere: ') + cuando(e.muerte, en));

@Component({
  selector: 'app-estrella',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = estrella();
    @let en = L.ui() === 'en';
    <section class="tarjeta" data-reservada [class.aparte]="!!e.aparte" [attr.aria-label]="rotulo()">
      <button type="button" class="cerrar-e" (click)="cerrar.emit()" [attr.aria-label]="L.tr('Cerrar', 'Close')"><svg class="ic" aria-hidden="true"><use href="#i-cerrar" /></svg></button>
      <p class="rotulo">{{ rotulo() }}</p>
      <h2>{{ e.nombre }}@if (e.original) { <span dir="auto">{{ e.original }}</span> }</h2>
      <p class="datos">{{ vida(e, en) }}@if (e.lugar) { <br />{{ e.lugar[en ? 1 : 0] }} }@if (e.lenguas.length) { <br />{{ L.tr('Lengua: ', 'Language: ') }}{{ lenguas() }} }</p>
      @if (e.aparte; as x) {
        <p class="vida">{{ en ? x.en : x.es }}</p>
        <p class="falta">{{ x.libre[en ? 1 : 0] }}</p>
      } @else {
        <p class="falta">{{ L.tr('Todavía no tenemos sus poemas.', 'We do not have their poems yet.') }}</p>
      }
      <p class="enlaces">@for (x of e.aparte?.enlaces; track x[1]) { <a [href]="x[1]" target="_blank" rel="noopener">{{ x[0] }}</a> }<a [href]="'https://www.wikidata.org/wiki/Q' + e.q" target="_blank" rel="noopener">Wikidata</a>@if (e.wikisource) { <a [href]="e.wikisource" target="_blank" rel="noopener">Wikisource</a> }</p>
    </section>
  `,
  styles: `
    .tarjeta { position: relative; padding: 16px 18px 14px; border: 1px solid var(--borde); border-radius: 10px; background: rgba(9, 10, 20, 0.9); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5); }
    h2 { font: 500 1.6875rem/1.12 var(--letra-titulo); padding-right: 36px; text-wrap: balance; }
    h2 span { display: block; font-size: 1.25rem; color: var(--suave); }
    .datos { margin-top: 8px; font: 400 0.9375rem/1.45 var(--letra-ui); color: var(--suave); }
    .vida { margin-top: 10px; font: 400 1.0625rem/1.5 var(--letra-texto); color: var(--tinta); }
    .aparte { max-height: min(74dvh, 620px); overflow-y: auto; }
    .aparte .rotulo { color: #ff9a80; }
    .falta { margin-top: 8px; font: italic 500 1.125rem/1.3 var(--letra-texto); color: var(--tinta); }
    .enlaces { display: flex; flex-wrap: wrap; gap: 0 18px; margin-top: 4px; }
    .enlaces a { display: inline-flex; align-items: center; min-height: 40px; font: 500 0.9375rem/1 var(--letra-ui); color: var(--acento); }
    .cerrar-e { position: absolute; top: 6px; right: 6px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--suave); background: none; border: 0; cursor: pointer; }
    .cerrar-e:hover { color: var(--tinta); }
    .ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; }
    .rotulo { font: 500 0.875rem/1.3 var(--letra-ui); color: var(--acento); margin-bottom: 4px; }
  `,
})
export class TarjetaEstrella {
  protected readonly L = inject(Lenguas);
  readonly estrella = input.required<FichaEstrella>();
  readonly cerrar = output<void>();
  protected readonly vida = vida;
  protected rotulo() { return this.estrella().aparte ? this.L.tr('Todavía no se puede leer aquí', 'Cannot be read here yet') : this.L.tr('Estrella por explorar', 'Star to explore'); }
  protected lenguas() { return this.estrella().lenguas.map((x) => x[this.L.ui() === 'en' ? 1 : 0]).join(', '); }
}
