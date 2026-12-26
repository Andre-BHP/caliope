import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';
import type { Autor } from '../motor/tipos';
import { Ficha, Lenguas } from './lengua';

/** Quien fue, donde y cuando, y con que poema empezar. Va antes de la lista de poemas. */
@Component({
  selector: 'app-biografia',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ficha(); as f) {
      <div class="cuerpo">
        @if (f.retrato; as r) {
          <figure>
            <span class="marco"><img [src]="'datos/retratos/' + autor().id + '.webp'" [width]="r.ancho" [height]="r.alto" [alt]="L.tr('Retrato de ', 'Portrait of ') + L.autor(autor())" decoding="async" /></span>
            <figcaption><a [href]="r.pagina" target="_blank" rel="noopener">{{ L.tr('Dominio público', 'Public domain') }}</a></figcaption>
          </figure>
        } @else {
          <div class="emblema marco" aria-hidden="true" [style.--c]="color()"><span>{{ L.autor(autor()).charAt(0) }}</span></div>
        }
        <dl class="linea">
          <div><dt>{{ L.tr('Nace', 'Born') }}</dt><dd><b>{{ autor().f ? L.vida(autor()) : (autor().nac ?? L.tr('fecha desconocida', 'date unknown')) }}</b> {{ f.nace || L.tr('lugar desconocido', 'place unknown') }}</dd></div>
          <div><dt>{{ L.tr('Muere', 'Died') }}</dt><dd><b>{{ autor().f ? L.tr('fecha desconocida', 'date unknown') : autor().muerte }}</b> {{ f.muere || L.tr('lugar desconocido', 'place unknown') }}</dd></div>
          <div class="pais"><dt>{{ L.tr('Lugar', 'Place') }}</dt><dd>{{ f.pais }}</dd></div>
        </dl>
      </div>
      <p class="bio" [class.corta]="!entera()">{{ f.bio }}</p>
      <button type="button" class="mas" (click)="entera.set(!entera())" [attr.aria-expanded]="entera()">{{ entera() ? L.tr('Leer menos', 'Read less') : L.tr('Leer más', 'Read more') }}</button>
      @if (f.empezar && titulo()) {
        <button type="button" class="empezar" (click)="abrir.emit(f.empezar)"><svg class="ic" aria-hidden="true"><use href="#i-planeta" /></svg><span>{{ L.tr('Empieza por', 'Start with') }}</span> <b [attr.lang]="langTitulo()">{{ titulo() }}</b></button>
      }
      <p class="fuentes">{{ L.tr('Escrita con IA a partir de', 'Written with AI from') }}
        @for (x of f.fuentes; track x.u; let u = $last) { <a [href]="x.u" target="_blank" rel="noopener">{{ x.t }}</a>{{ u ? '.' : ', ' }} }
        @if (f.retrato; as r) { {{ L.tr('Retrato: ', 'Portrait: ') }}{{ r.autor || L.tr('autor desconocido', 'unknown artist') }}, Wikimedia Commons. }
      </p>
    }
  `,
  styleUrl: './biografia.css',
})
export class Biografia {
  protected readonly L = inject(Lenguas);
  readonly autor = input.required<Autor>();
  readonly ficha = input.required<Ficha | null>();
  readonly color = input('');
  readonly titulo = input('');
  readonly langTitulo = input('');
  readonly abrir = output<string>();
  /** En el celular se ven dos renglones hasta tocar «Leer mas»; en pantalla grande, siempre entera. */
  protected readonly entera = linkedSignal({ source: () => this.autor().id, computation: () => false });
}
