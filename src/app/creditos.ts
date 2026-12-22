import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild, afterNextRender } from '@angular/core';
import { Autor, IDIOMAS, Idioma, NOMBRE_IDIOMA, paisDeHoy } from '../motor/tipos';

const WIKI: Record<Idioma, string> = {
  es: 'es.wikisource.org', en: 'en.wikisource.org', fr: 'fr.wikisource.org', pt: 'pt.wikisource.org',
  it: 'it.wikisource.org', de: 'de.wikisource.org', ru: 'ru.wikisource.org', zh: 'zh.wikisource.org',
};

/** Pagina de creditos y fuentes: como se hizo, de donde salen los textos y quien hizo cada herramienta. */
@Component({
  selector: 'app-creditos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fondo" (click)="cerrar.emit()"></div>
    <article #hoja class="hoja" role="dialog" aria-modal="true" aria-labelledby="creditos-titulo" tabindex="-1" (keydown.escape)="cerrar.emit()">
      <button type="button" class="x" (click)="cerrar.emit()" aria-label="Cerrar créditos">×</button>
      <p class="sobre">Créditos y fuentes</p>
      <h2 id="creditos-titulo">Cómo está hecha esta galaxia</h2>

      <section>
        <p>
          {{ total() }} poemas de {{ autores().length }} autores, en {{ idiomas().length }} idiomas y de {{ paises() }} países, todos en dominio público:
          cada autor murió en 1925 o antes (México protege la obra durante la vida del autor más 100 años). Se lee siempre el texto original;
          ninguno trae traducción todavía: solo se incluirían traducciones antiguas, de dominio público y verificadas.
        </p>
        <p>
          Cada autor es un sector, con su estrella al centro, y los sectores están mezclados a propósito: ni por país, ni por siglo, ni por fama.
          Cada poema es un planeta. Su tamaño sale del número de versos y su color, del idioma. Las obras por partes son gigantes de gas con anillos;
          los poemas de catorce versos, mundos de cristal; los de sesenta o más, mundos de mar; los demás son de brasa, desierto o mármol.
          Cada luna es un poema cercano escrito en otro idioma, con el color de ese idioma. Las ciudades son sus cantos o sus estrofas.
        </p>
        <p>
          Los poemas cercanos y el camino de luz salen de otra cosa: cada poema se convirtió en un vector con un modelo de lenguaje que entiende
          muchos idiomas a la vez, y se guardaron los cinco vectores más próximos. Es una medida de una máquina, no una opinión sobre los poemas.
        </p>
        <p>Todo se calculó antes. La página no llama a ningún servicio externo ni guarda datos de quien la visita.</p>
      </section>

      <section>
        <h3>Textos</h3>
        <ul class="lista">
          <li>Poemas: Wikisource en {{ nombresIdiomas() }}. Cada poema enlaza a la revisión exacta que se leyó.</li>
          <li>Fechas y países de los autores: Wikidata (fecha de muerte, propiedad P570; nacionalidad, P27).</li>
          <li>Las transcripciones de Wikisource se publican con CC BY-SA 4.0; los poemas, por su edad, son de dominio público.</li>
        </ul>
      </section>

      <section>
        <h3>Autores</h3>
        @for (g of grupos(); track g.l) {
          <h4>{{ g.nombre }} <span>· {{ g.autores.length }} autores · {{ wiki[g.l] }}</span></h4>
          <ul class="autores">
            @for (a of g.autores; track a.id) {
              <li>
                @if (a.w) { <a [href]="a.w" target="_blank" rel="noopener">{{ a.nombre }}</a> } @else { {{ a.nombre }} }
                <span>{{ a.nac ?? '?' }}–{{ a.muerte }}{{ a.pais ? ', ' + a.pais : '' }}</span>
              </li>
            }
          </ul>
        }
      </section>

      <section>
        <h3>Herramientas</h3>
        <ul class="lista">
          <li>Modelo: <a href="https://huggingface.co/BAAI/bge-m3" target="_blank" rel="noopener">BAAI/bge-m3</a> (licencia MIT), corrido en una computadora local con sentence-transformers (Apache 2.0) y PyTorch (BSD).</li>
          <li>Mapa de la galaxia: espiral calculada con NumPy (BSD) y semilla fija. Viajes de cámara: el camino óptimo de Van Wijk y Nuij (2003), programado aquí.</li>
          <li>Página: Angular (MIT) y Three.js (MIT).</li>
          <li>Letras: Cormorant Garamond, IBM Plex Mono y Alegreya Sans, todas con licencia SIL Open Font License.</li>
          <li>
            Piezas de <a href="https://github.com/RemiH06" target="_blank" rel="noopener">iroFactory, de RemiH06</a> (MIT): lectura de poema verso a verso (iro-026),
            estrellas con halo en una sola textura (iro-013), girar arrastrando con deriva lenta (iro-014) y bucle que se detiene cuando no hace falta (iro-002).
          </li>
          <li>Color de estrella por época y destello de autor: del motor de «Mientras tanto, arriba» (MIT).</li>
          <li>Ideas de la baraja: polvo de fondo (dis-013), partículas por un camino 3D (dis-145).</li>
          <li>La idea de ordenar poemas por cercanía de sentido se inspiró en el proyecto shiyun; no se usó su código.</li>
        </ul>
      </section>

      <section>
        <h3>Licencia</h3>
        <p>Código con licencia MIT. Hecho por Andre-BHP.</p>
      </section>
    </article>
  `,
  styleUrl: './creditos.css',
})
export class Creditos {
  readonly autores = input.required<Autor[]>();
  readonly total = input.required<string>();
  readonly cerrar = output<void>();
  protected readonly wiki = WIKI;
  private readonly hoja = viewChild.required<ElementRef<HTMLElement>>('hoja');

  protected readonly idiomas = computed(() => IDIOMAS.filter((l) => this.autores().some((a) => a.idioma === l)));
  protected readonly nombresIdiomas = computed(() => {
    const n = this.idiomas().map((l) => NOMBRE_IDIOMA[l].toLowerCase());
    return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n.join('');
  });
  protected readonly paises = computed(() => new Set(this.autores().flatMap((a) => (a.pais ? [paisDeHoy(a.pais)] : []))).size);
  protected readonly grupos = computed(() =>
    this.idiomas().map((l) => ({
      l,
      nombre: NOMBRE_IDIOMA[l],
      autores: this.autores().filter((a) => a.idioma === l).sort((a, b) => a.muerte - b.muerte),
    })),
  );

  constructor() {
    afterNextRender(() => this.hoja().nativeElement.focus());
  }
}
