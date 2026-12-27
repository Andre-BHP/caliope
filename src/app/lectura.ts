import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Autor, miles, Poema, Texto } from '../motor/tipos';
import { Lenguas, Traduccion } from './lengua';
import { porEtapas, porTandas } from './porTandas';

export type Vista = 'original' | 'ambos' | 'traduccion';

/**
 * Lectura de un poema verso a verso: carta iro-026 (iroFactory de RemiH06, MIT,
 * shared/components/doc-edition), pasada a Angular con signals.
 * - Numeros de verso: cada 5 a la vista; tocar uno copia la cita.
 * - Traduccion, original o los dos, verso con verso; en chino, el pinyin encima si se pide.
 * - Notas al margen alineadas con su verso (aqui: fuente y licencia).
 */
@Component({
  selector: 'app-lectura',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="lectura" [attr.data-modo]="ver()" [attr.aria-labelledby]="'titulo-' + poema().id">
      <header>
        <p class="sobre">{{ L.idioma(poema().l) }}@if (poema().y) { · {{ poema().y }} }</p>
        <h2 [id]="'titulo-' + poema().id" [attr.lang]="L.langTitulo(poema())">{{ L.titulo(poema()) }}</h2>
        @if (L.otroTitulo(poema()); as o) { <p class="otro-titulo" [attr.lang]="o.l">{{ o.t }}</p> }
        <p class="autor">
          <button type="button" class="enlace" (click)="verAutor.emit()">{{ L.autor(autor()) }}</button>
          @if (L.enSuEscritura(autor()); as o) { <span class="original" [attr.lang]="poema().l">{{ o }}</span> }
          <span>({{ L.vida(autor()) }}){{ autor().pais ? ', ' + L.pais(autor().pais!) : '' }}</span>
        </p>
        @if (mundo()) { <p class="mundo">{{ L.tr('Un ', 'A ') }}{{ mundo() }}@if (texto().c; as c) {{{ c.length < 3 ? L.tr(', apenas por lo que nombra: ', ', though barely, for what it names: ') : L.tr(', por lo que nombra: ', ', for what it names: ') }}@if (L.ui() !== poema().l) { <span>{{ temas() }}</span> }<i [class.menor]="L.ui() !== poema().l" [attr.lang]="poema().l">{{ c.join(', ') }}</i>}.{{ lunas() ? ' ' + lunas() + (lunas() === 1 ? L.tr(' luna.', ' moon.') : L.tr(' lunas.', ' moons.')) : '' }}</p> }
      </header>

      @if (hay()) {
        <div class="barra">
          <div class="vistas" role="group" [attr.aria-label]="L.tr('Texto visible', 'Visible text')">
            <button type="button" [attr.aria-pressed]="ver() === 'traduccion'" (click)="elegir('traduccion')">{{ L.tr('Traducción', 'Translation') }}</button>
            <button type="button" [attr.aria-pressed]="ver() === 'ambos'" (click)="elegir('ambos')">{{ L.tr('Los dos', 'Both') }}</button>
            <button type="button" [attr.aria-pressed]="ver() === 'original'" (click)="elegir('original')">Original</button>
          </div>
          @if (poema().l === 'zh' && ver() !== 'traduccion') {
            <button type="button" class="suelto" [attr.aria-pressed]="conPinyin()" (click)="conPinyin.set(!conPinyin())">Pinyin</button>
          }
          <span class="estado" role="status">{{ estado() }}</span>
        </div>
        @if (ver() !== 'original') { <p class="aviso">{{ L.tr('Traducción hecha con IA, sin revisión de un especialista.', 'Translation made with AI, not reviewed by a specialist.') }}</p> }
      } @else {
        <p class="aviso">
          @if (poema().l === L.ui()) { {{ L.tr('Original en español.', 'Original in English.') }} }
          @else if (traduccion()) { {{ L.tr('Esta parte todavía no tiene traducción', 'This part has no translation yet') }} ({{ L.tr('hay ', '') }}{{ traducidas() }} {{ L.tr('de', 'of') }} {{ partes()?.length }}{{ L.tr('', ' done') }}). {{ L.tr('Se muestra el original en ', 'Shown in the original ') }}{{ L.idiomaMenor(poema().l) }}. }
          @else { {{ L.tr('Todavía sin traducción: se muestra el original en ', 'No translation yet: shown in the original ') }}{{ L.idiomaMenor(poema().l) }}.@if (L.otroTitulo(poema())) { {{ L.tr(' El título está traducido con IA.', ' The title was translated with AI.') }} } }
          <span class="estado" role="status">{{ estado() }}</span>
        </p>
      }

      @if (partes(); as ps) {
        <nav class="partes" [attr.aria-label]="L.tr('Partes de la obra', 'Parts of the work')">
          <button type="button" class="mini" [disabled]="parte() === 0" (click)="cambiarParte.emit(parte() - 1)" [attr.aria-label]="L.tr('Parte anterior', 'Previous part')">‹</button>
          <p><strong [attr.lang]="L.langParte(poema(), parte(), ps[parte()].nombre)">{{ L.parte(poema(), parte(), ps[parte()].nombre) }}</strong> <span>{{ parte() + 1 }} {{ L.tr('de', 'of') }} {{ ps.length }} · {{ miles(ps[parte()].versos) }} {{ L.tr('versos', 'lines') }}</span></p>
          <button type="button" class="mini" [disabled]="parte() >= ps.length - 1" (click)="cambiarParte.emit(parte() + 1)" [attr.aria-label]="L.tr('Parte siguiente', 'Next part')">›</button>
        </nav>
      }
      @if (texto().e; as e) {
        @if (traduccion()?.e && ver() !== 'original') { <p class="argumento" [attr.lang]="L.ui()">{{ traduccion()!.e }}</p> } @else { <p class="argumento" [attr.lang]="poema().l">{{ e }}</p> }
      }
      @if (traduccion()?.resumen?.[parte()]; as r) { <p class="argumento" [attr.lang]="L.ui()"><b>{{ L.tr('Qué pasa.', 'What happens.') }}</b> {{ r }}</p> }
      @if (partes()?.[parte()]?.argumento; as arg) { <p class="argumento" [attr.lang]="poema().l"><b>{{ L.tr('Argumento.', 'Argument.') }}</b> {{ arg }}</p> }
      <ol class="versos" [class.larga]="todos().length > 160">
        @for (v of versos(); track $index) {
          @if (v.texto) {
            <li [class.marca]="v.n % 5 === 0" [class.hallado]="v.n === hallado()" [attr.data-v]="v.n">
              <button type="button" class="n" (click)="citar(v.n)" [attr.aria-label]="L.tr('Copiar la cita del verso ', 'Copy the citation of line ') + v.n">{{ v.n }}</button>
              <span class="par">
                @if (ver() !== 'original') { <span class="tra" [attr.lang]="L.ui()">{{ v.tr }}</span> }
                @if (ver() !== 'traduccion') {
                  <span class="src">
                    @if (silabas()?.[v.i]; as s) { <span class="pinyin" lang="zh-Latn">{{ s }}</span> }
                    <span [attr.lang]="poema().l">{{ v.texto }}</span>
                  </span>
                }
              </span>
            </li>
          } @else {
            <li class="hueco" aria-hidden="true"></li>
          }
        }
      </ol>

      <footer class="nota">
        <p>{{ L.tr('Fuente: ', 'Source: ') }}<a [href]="fuente()" rel="noopener" target="_blank">{{ /wikipedia/.test(fuente()) ? 'Wikipedia' : 'Wikisource' }}</a>. {{ L.tr(texto().licencia, licenciaEn()) }}</p>
      </footer>
    </article>
  `,
  styleUrl: './lectura.css',
})
export class Lectura {
  protected readonly L = inject(Lenguas);
  readonly poema = input.required<Poema>();
  readonly autor = input.required<Autor>();
  readonly texto = input.required<Texto>();
  readonly traduccion = input<Traduccion | null>(null);
  /** Lo que se eligio ver, para todos los poemas; quien lee en original empieza por el original. */
  readonly vista = input<Vista>('traduccion');
  readonly cambiarVista = output<Vista>();
  protected readonly miles = miles;
  readonly verAutor = output<void>();
  /** Que mundo es su planeta y cuantas lunas tiene (poemas cercanos en otro idioma). */
  readonly mundo = input('');
  /** Los dos temas que mandan, en la lengua que se lee. */
  readonly temas = input('');
  readonly lunas = input(0);
  /** Verso que se busco: se resalta y la hoja baja hasta el. Cuenta desde 1 dentro de la parte; 0 si no hay. */
  readonly hallado = input(0);
  /** Obras largas: solo se dibuja la parte elegida (un canto, no los catorce mil versos). */
  readonly parte = input(0);
  readonly cambiarParte = output<number>();
  protected readonly partes = computed(() => (this.texto().partes?.length ? this.texto().partes! : null));
  // La licencia en ingles sale de la misma ficha: quien murio despues de 1925 lleva el año de publicacion y la regla de cada pais
  protected readonly licenciaEn = computed(() => {
    const a = this.autor(), l = this.texto().licencia, de = / Transcripción de (\w+)\./.exec(l)?.[1] ?? 'Wikisource';
    if (!a.f && a.muerte > 1925) return [['Dominio público: publicado', 'Public domain: published'], [' en los libros de Visser,', ' in Visser’s books,'], ['Estados Unidos: antes de', 'United States: before'], ['murió en', 'died in'], ['México: murió antes de', 'Mexico: died before'],
      ['Nueva Zelanda: vida más', 'New Zealand: life plus'], ['Sudáfrica: vida más', 'South Africa: life plus'], ['Egipto: vida más', 'Egypt: life plus'], ['Australia: murió antes de', 'Australia: died before'], ['Perú: vida más', 'Peru: life plus'], ['España: vida más', 'Spain: life plus'], ['Argentina: vida más', 'Argentina: life plus'], [' años', ' years'], ['published en ', 'published in '], [/ Transcripción de \w+\./, ` ${de} transcription.`]]
      .reduce((t, [x, y]) => t.replace(x, y as string), l);
    return `Public domain: the author ${a.f ? `lived ${/c\./.test(a.f[1]) ? 'in the ' : ''}${a.f[1]}` : `died in ${a.muerte}`} (Mexico: life of the author plus 100 years). ${de} transcription.`;
  });
  protected readonly fuente = computed(() => this.partes()?.[this.parte()]?.fuente ?? this.texto().fuente);
  protected readonly estado = signal('');

  /** Hay traduccion de lo que se esta leyendo (de esta parte, si es obra larga). */
  protected readonly hay = computed(() => this.todos().some((v) => v.tr));
  protected readonly ver = computed<Vista>(() => (this.hay() ? this.vista() : 'original'));
  protected readonly traducidas = computed(() => { const t = this.traduccion(); return t ? (this.partes() ?? []).filter((p) => t.lineas[p.verso] !== undefined || t.lineas[p.verso + 1] !== undefined).length : 0; });
  protected elegir(v: Vista) { this.cambiarVista.emit(v); }

  protected readonly conPinyin = signal(false);
  protected readonly silabas = linkedSignal<string, string[] | null>({ source: () => this.poema().id, computation: () => null });
  private readonly pedirPinyin = effect(() => {
    const p = this.poema();
    if (p.l !== 'zh' || !this.conPinyin()) return this.silabas.set(null);
    this.L.pinyin(p).then((s) => { if (this.poema() === p && this.conPinyin()) this.silabas.set(s); });
  });

  private readonly cuantos = porTandas(() => this.todos(), () => this.todos().length, 16, 6, () => this.hallado());
  /** Primero el encabezado; el texto, en el cuadro siguiente. */
  private readonly etapa = porEtapas(() => this.texto(), 1);
  protected readonly versos = computed(() => (this.etapa() ? this.todos().slice(0, this.cuantos()) : []));
  protected readonly todos = computed(() => {
    let n = 0;
    const lineas = this.texto().texto.split('\n'), tr = this.traduccion()?.lineas;
    const ps = this.partes(), k = this.parte(), desde = ps?.[k]?.verso ?? 0, hasta = ps?.[k + 1]?.verso ?? lineas.length;
    return lineas.slice(desde, hasta).map((l, j) => (l.trim() ? { n: ++n, i: desde + j, texto: l, tr: tr?.[desde + j] ?? '' } : { n: 0, i: 0, texto: '', tr: '' }));
  });

  private readonly hoja = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bajar = effect(() => {
    const n = this.hallado();
    // el verso puede llegar varias tandas despues que la hoja
    if (n && this.versos().some((v) => v.n === n)) requestAnimationFrame(() => this.hoja.querySelector(`[data-v='${n}']`)?.scrollIntoView({ block: 'center' }));
  });

  private reloj = 0;
  protected async citar(n: number) {
    const ps = this.partes(), p = this.poema();
    const cita = `${this.L.autor(this.autor())}, «${this.L.titulo(p)}»${ps ? ', ' + this.L.parte(p, this.parte(), ps[this.parte()].nombre) : ''}, v. ${n}`;
    try {
      await navigator.clipboard.writeText(cita);
      this.estado.set(this.L.tr('Copiado: v. ', 'Copied: l. ') + n);
    } catch {
      this.estado.set(cita);
    }
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => this.estado.set(''), 2400);
  }
}
