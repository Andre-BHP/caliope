import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { Autor, miles, NOMBRE_IDIOMA, Poema, Texto } from '../motor/tipos';

type Modo = 'original' | 'ambos' | 'traduccion';

/**
 * Lectura de un poema verso a verso: carta iro-026 (iroFactory de RemiH06, MIT,
 * shared/components/doc-edition), pasada a Angular con signals.
 * - Numeros de verso: cada 5 a la vista; tocar uno copia la cita.
 * - Traduccion en paralelo solo si existe una de dominio publico. Si no, se dice.
 * - Notas al margen alineadas con su verso (aqui: fuente y licencia).
 */
import { porTandas } from './porTandas';

@Component({
  selector: 'app-lectura',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="lectura" [attr.data-modo]="modo()" [attr.aria-labelledby]="'titulo-' + poema().id">
      <header>
        <p class="sobre">{{ idioma() }}@if (poema().y) { · {{ poema().y }} }</p>
        <h2 [id]="'titulo-' + poema().id" [attr.lang]="poema().l">{{ poema().t }}</h2>
        <p class="autor">
          <button type="button" class="enlace" (click)="verAutor.emit()">{{ autor().nombre }}</button>
          @if (autor().o) { <span class="original" [attr.lang]="poema().l">{{ autor().o }}</span> }
          <span>({{ autor().nac ?? '?' }}–{{ autor().muerte }}){{ autor().pais ? ', ' + autor().pais : '' }}</span>
        </p>
        @if (mundo()) { <p class="mundo">Este planeta: {{ mundo() }}{{ lunas() ? ', con ' + lunas() + (lunas() === 1 ? ' luna' : ' lunas') : '' }}.</p> }
      </header>

      @if (traduccion()) {
      <div class="barra">
        <div class="vistas" role="radiogroup" aria-label="Texto visible">
          <button type="button" role="radio" [attr.aria-checked]="modo() === 'original'" (click)="modo.set('original')">Original</button>
          <button type="button" role="radio" [attr.aria-checked]="modo() === 'ambos'" [disabled]="!traduccion()" (click)="modo.set('ambos')">Ambos</button>
          <button type="button" role="radio" [attr.aria-checked]="modo() === 'traduccion'" [disabled]="!traduccion()" (click)="modo.set('traduccion')">Traducción</button>
        </div>
        <span class="estado" role="status">{{ estado() }}</span>
      </div>
      } @else {
        <p class="aviso">Original en {{ idioma().toLowerCase() }}.{{ poema().l === 'es' ? '' : ' Aún no incluimos traducción.' }} <span class="estado" role="status">{{ estado() }}</span></p>
      }

      @if (partes(); as ps) {
        <nav class="partes" aria-label="Partes de la obra">
          <button type="button" class="mini" [disabled]="parte() === 0" (click)="cambiarParte.emit(parte() - 1)" aria-label="Parte anterior">‹</button>
          <p><strong>{{ ps[parte()].nombre }}</strong> <span>{{ parte() + 1 }} de {{ ps.length }} · {{ miles(ps[parte()].versos) }} versos</span></p>
          <button type="button" class="mini" [disabled]="parte() >= ps.length - 1" (click)="cambiarParte.emit(parte() + 1)" aria-label="Parte siguiente">›</button>
        </nav>
      }
      @if (partes()?.[parte()]?.argumento; as arg) { <p class="argumento" [attr.lang]="poema().l"><b>Argumento.</b> {{ arg }}</p> }
      <ol class="versos">
        @for (v of versos(); track $index) {
          @if (v.texto) {
            <li [class.marca]="v.n % 5 === 0">
              <button type="button" class="n" (click)="citar(v.n)" [attr.aria-label]="'Copiar la cita del verso ' + v.n">{{ v.n }}</button>
              <span class="src" [attr.lang]="poema().l">{{ v.texto }}</span>
            </li>
          } @else {
            <li class="hueco" aria-hidden="true"></li>
          }
        }
      </ol>

      <footer class="nota">
        <p>Fuente: <a [href]="fuente()" rel="noopener" target="_blank">Wikisource</a>. {{ texto().licencia }}</p>
      </footer>
    </article>
  `,
  styleUrl: './lectura.css',
})
export class Lectura {
  readonly poema = input.required<Poema>();
  readonly autor = input.required<Autor>();
  readonly texto = input.required<Texto>();
  protected readonly miles = miles;
  readonly traduccion = input<string[] | null>(null);
  readonly verAutor = output<void>();
  /** Que mundo es su planeta y cuantas lunas tiene (poemas cercanos en otro idioma). */
  readonly mundo = input('');
  readonly lunas = input(0);
  /** Obras largas: solo se dibuja la parte elegida (un canto, no los catorce mil versos). */
  readonly parte = input(0);
  readonly cambiarParte = output<number>();
  protected readonly partes = computed(() => (this.texto().partes?.length ? this.texto().partes! : null));
  protected readonly fuente = computed(() => this.partes()?.[this.parte()]?.fuente ?? this.texto().fuente);
  protected readonly modo = signal<Modo>('original');
  protected readonly estado = signal('');
  protected readonly idioma = computed(() => NOMBRE_IDIOMA[this.poema().l]);

  private readonly cuantos = porTandas(() => this.todos(), () => this.todos().length, 16, 6);
  protected readonly versos = computed(() => this.todos().slice(0, this.cuantos()));
  private readonly todos = computed(() => {
    let n = 0;
    let lineas = this.texto().texto.split('\n');
    const ps = this.partes(), k = this.parte();
    if (ps?.[k]) lineas = lineas.slice(ps[k].verso, ps[k + 1]?.verso ?? lineas.length);
    return lineas.map((l) => (l.trim() ? { n: ++n, texto: l } : { n: 0, texto: '' }));
  });

  private reloj = 0;
  protected async citar(n: number) {
    const ps = this.partes();
    const cita = `${this.autor().nombre}, «${this.poema().t}»${ps ? ', ' + ps[this.parte()].nombre : ''}, v. ${n}`;
    try {
      await navigator.clipboard.writeText(cita);
      this.estado.set(`Copiado: v. ${n}`);
    } catch {
      this.estado.set(cita);
    }
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => this.estado.set(''), 2400);
  }
}
