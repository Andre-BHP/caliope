import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, viewChild, afterNextRender } from '@angular/core';
import { Autor, IDIOMAS, Idioma, miles, paisDeHoy } from '../motor/tipos';
import { Lenguas } from './lengua';

const wikiDe = (l: Idioma) => `${l}.wikisource.org`;

/** Pagina de creditos y fuentes: como se hizo, de donde salen los textos y quien hizo cada herramienta. */
@Component({
  selector: 'app-creditos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fondo" (click)="cerrar.emit()"></div>
    <article #hoja class="hoja" role="dialog" aria-modal="true" aria-labelledby="creditos-titulo" tabindex="-1" (keydown.escape)="cerrar.emit()">
      <button type="button" class="x" (click)="cerrar.emit()" [attr.aria-label]="L.tr('Cerrar créditos', 'Close credits')">×</button>
      <p class="sobre">{{ L.tr('Créditos y fuentes', 'Credits and sources') }}</p>
      <h2 id="creditos-titulo">{{ L.tr('Cómo está hecha esta galaxia', 'How this galaxy is made') }}</h2>

      @if (L.ui() === 'es') {
      <section>
        <p>
          {{ total() }} poemas de {{ autores().length }} autores, en {{ idiomas().length }} idiomas y de {{ paises() }} países, todos en dominio público.
          Casi todos los autores murieron en 1925 o antes (México protege la obra durante la vida del autor más 100 años).
          Unos pocos murieron después: sus poemas entran uno por uno, solo si ya son libres en el país del autor, en México y en Estados Unidos, y cada uno lo dice en su hoja.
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
        <h3>Traducciones y biografías</h3>
        <ul class="lista">
          <li>{{ L.traducidos().enteros }} poemas están traducidos enteros al español: todos los chinos, los rusos, los árabes, los persas, los turcos, los azeríes, los armenios, los georgianos, los griegos, los latinos y los escritos en afrikáans; los de Japón, Corea, Vietnam, la India, Indonesia y Filipinas; los hebreos, los yidis y los de las lenguas del norte y del este de Europa; y el poema de entrada de varios autores de otros idiomas. De Eugenio Oneguin va el primer capítulo, con un resumen de los ocho. Los otros {{ faltan() }} siguen en su idioma, con el título traducido. En hawaiano, maorí, suajili, xhosa y náhuatl la IA no es de fiar: esos poemas esperan a alguien que sepa la lengua.</li>
          <li>Las traducciones, los títulos y los resúmenes se hicieron con IA (Claude, de Anthropic) desde el original y ningún especialista los ha revisado. No copian ninguna traducción publicada. Pueden tener errores: el original está siempre a un toque.</li>
          <li>Las biografías se escribieron con IA a partir de Wikipedia y Wikidata; cada una enlaza la versión consultada.</li>
          <li>Los retratos vienen de Wikimedia Commons, todos marcados como dominio público; el crédito de cada uno está en la ficha del autor.</li>
          <li>El pinyin se generó con un diccionario: en palabras de varias lecturas puede fallar.</li>
        </ul>
      </section>
      <section>
        <h3>Textos</h3>
        <ul class="lista">
          <li>Poemas: Wikisource en {{ nombresIdiomas() }}, unos pocos textos citados en Wikipedia y el canto náhuatl del Proyecto Gutenberg. Cada poema enlaza a la revisión exacta que se leyó.</li>
          <li>Fechas y países de los autores: Wikidata (fecha de muerte, propiedad P570; nacionalidad, P27), corregidos con Wikipedia donde no coincidían.</li>
          <li>Estrellas por explorar: Wikidata (CC0), poetas muertos hasta 1925. Son datos sin revisar uno por uno. Pablo Neruda aparece como estrella roja, sin versos: su obra todavía tiene derechos.</li>
          <li>Las transcripciones de Wikisource se publican con CC BY-SA 4.0; los poemas, por su edad, son de dominio público.</li>
        </ul>
      </section>
      } @else {
      <section>
        <p>
          {{ total() }} poems by {{ autores().length }} authors, in {{ idiomas().length }} languages and from {{ paises() }} countries, all in the public domain.
          Almost every author died in 1925 or earlier (Mexico protects a work for the author's life plus 100 years).
          A few died later: their poems enter one by one, only if already free in the author's country, in Mexico and in the United States, and each one says so on its page.
        </p>
        <p>
          Each author is a sector with a star at its centre, and the sectors are mixed on purpose: not by country, century or fame.
          Each poem is a planet. Its size comes from the number of lines and its colour from the language. Works in parts are gas giants with rings;
          fourteen-line poems are crystal worlds; those of sixty lines or more, ocean worlds; the rest are ember, desert or marble.
          Each moon is a nearby poem written in another language, in the colour of that language. The cities are its cantos or stanzas.
        </p>
        <p>
          Nearby poems and the path of light come from something else: each poem was turned into a vector with a language model that understands
          many languages at once, and its five closest vectors were kept. It is a machine's measurement, not an opinion about the poems.
        </p>
        <p>Everything was computed beforehand. The page calls no external service and keeps no data about its visitors.</p>
      </section>
      <section>
        <h3>Translations and biographies</h3>
        <ul class="lista">
          <li>{{ L.traducidos().enteros }} poems are fully translated into English: all the Chinese, Russian, Arabic, Persian, Turkish, Azerbaijani, Armenian, Georgian, Greek, Latin and Afrikaans ones; those from Japan, Korea, Vietnam, India, Indonesia and the Philippines; the Hebrew and Yiddish ones and those in the languages of northern and eastern Europe; and the opening poem of several authors in other languages. Eugene Onegin has its first chapter, with a summary of all eight. The other {{ faltan() }} remain in their own language, with a translated title. In Hawaiian, Māori, Swahili, Xhosa and Nahuatl the AI cannot be trusted: those poems wait for someone who knows the language.</li>
          <li>Translations, titles and summaries were made with AI (Claude, by Anthropic) from the original, and no specialist has reviewed them. They copy no published translation. They may contain mistakes: the original is always one touch away.</li>
          <li>The biographies were written with AI from Wikipedia and Wikidata; each one links the version consulted.</li>
          <li>The portraits come from Wikimedia Commons, all marked as public domain; each one is credited on its author's page.</li>
          <li>The pinyin was generated with a dictionary: it may fail on words with several readings.</li>
        </ul>
      </section>
      <section>
        <h3>Texts</h3>
        <ul class="lista">
          <li>Poems: Wikisource in {{ nombresIdiomas() }}, a few texts quoted on Wikipedia and the Nahuatl song from Project Gutenberg. Each poem links to the exact revision that was read.</li>
          <li>Authors' dates and countries: Wikidata (date of death, property P570; citizenship, P27), corrected with Wikipedia where they disagreed.</li>
          <li>Stars to explore: Wikidata (CC0), poets who died by 1925. Their data was not checked one by one. Pablo Neruda appears as a red star, without verses: his work is still under copyright.</li>
          <li>Wikisource transcriptions are published under CC BY-SA 4.0; the poems, because of their age, are in the public domain.</li>
        </ul>
      </section>
      }

      <section>
        <h3>{{ L.tr('Autores', 'Authors') }}</h3>
        @for (g of grupos(); track g.l) {
          <h4>{{ L.idioma(g.l) }} <span>· {{ g.autores.length }} {{ L.tr('autores', 'authors') }} · {{ wiki(g.l) }}</span></h4>
          <ul class="autores">
            @for (a of g.autores; track a.id) {
              <li>
                @if (a.w) { <a [href]="a.w" target="_blank" rel="noopener">{{ L.letrero(a) }}</a> } @else { {{ L.letrero(a) }} }
                <span>{{ L.vida(a) }}{{ a.pais ? ', ' + L.pais(a.pais) : '' }}</span>
              </li>
            }
          </ul>
        }
      </section>

      <section>
        <h3>{{ L.tr('Herramientas', 'Tools') }}</h3>
        <ul class="lista">
          <li>{{ L.tr('Modelo:', 'Model:') }} <a href="https://huggingface.co/BAAI/bge-m3" target="_blank" rel="noopener">BAAI/bge-m3</a> {{ L.tr('(licencia MIT), corrido en una computadora local con sentence-transformers (Apache 2.0) y PyTorch (BSD).', '(MIT licence), run on a local computer with sentence-transformers (Apache 2.0) and PyTorch (BSD).') }}</li>
          <li>{{ L.tr('Mapa de la galaxia: espiral calculada con NumPy (BSD) y semilla fija. Viajes de cámara: el camino óptimo de Van Wijk y Nuij (2003), programado aquí.', 'Galaxy map: a spiral computed with NumPy (BSD) and a fixed seed. Camera journeys: the optimal path of Van Wijk and Nuij (2003), programmed here.') }}</li>
          <li>Pinyin: pypinyin (MIT) {{ L.tr('y', 'and') }} OpenCC (Apache 2.0). {{ L.tr('Retratos: Pillow (MIT-CMU).', 'Portraits: Pillow (MIT-CMU).') }}</li>
          <li>{{ L.tr('Página: Angular (MIT) y Three.js (MIT).', 'Page: Angular (MIT) and Three.js (MIT).') }}</li>
          <li>{{ L.tr('Letras: Cormorant Garamond, IBM Plex Mono, Alegreya Sans, Amiri (árabe, persa y urdu), EB Garamond (griego) y Noto Serif (armenio, georgiano, hebreo, devanagari, bengalí, tamil, japonés y coreano), todas con licencia SIL Open Font License.', 'Typefaces: Cormorant Garamond, IBM Plex Mono, Alegreya Sans, Amiri (Arabic, Persian and Urdu), EB Garamond (Greek) and Noto Serif (Armenian, Georgian, Hebrew, Devanagari, Bengali, Tamil, Japanese and Korean), all under the SIL Open Font License.') }}</li>
          <li>
            {{ L.tr('Piezas de', 'Pieces from') }} <a href="https://github.com/RemiH06" target="_blank" rel="noopener">iroFactory, {{ L.tr('de', 'by') }} RemiH06</a> {{ L.tr('(MIT): lectura de poema verso a verso (iro-026), estrellas con halo en una sola textura (iro-013), girar arrastrando con deriva lenta (iro-014) y bucle que se detiene cuando no hace falta (iro-002).', '(MIT): line-by-line poem reading (iro-026), haloed stars in a single texture (iro-013), drag to turn with a slow drift (iro-014) and a loop that stops when it is not needed (iro-002).') }}
          </li>
          <li>{{ L.tr('Color de estrella por época y destello de autor: del motor de «Mientras tanto, arriba» (MIT).', 'Star colour by period and author flare: from the engine of “Mientras tanto, arriba” (MIT).') }}</li>
          <li>{{ L.tr('Ideas de la baraja: polvo de fondo (dis-013), partículas por un camino 3D (dis-145).', 'Ideas from the card deck: background dust (dis-013), particles along a 3D path (dis-145).') }}</li>
          <li>{{ L.tr('La idea de ordenar poemas por cercanía de sentido se inspiró en el proyecto shiyun; no se usó su código.', 'The idea of arranging poems by closeness of meaning was inspired by the shiyun project; none of its code was used.') }}</li>
        </ul>
      </section>

      <section>
        <h3>{{ L.tr('Licencia', 'Licence') }}</h3>
        <p>{{ L.tr('Código con licencia MIT. Hecho por Andre-BHP.', 'Code under the MIT licence. Made by Andre-BHP.') }}</p>
      </section>
    </article>
  `,
  styleUrl: './creditos.css',
})
export class Creditos {
  protected readonly L = inject(Lenguas);
  readonly autores = input.required<Autor[]>();
  /** Poemas que aun no se pueden leer enteros en otra lengua (los que ya estan en la lengua de la pagina tambien cuentan). */
  protected readonly faltan = computed(() => { const t = this.L.traducidos(); return miles(this.autores().reduce((s, a) => s + a.n, 0) - t.enteros - t.empezados); });
  readonly total = input.required<string>();
  readonly cerrar = output<void>();
  protected readonly wiki = wikiDe;
  private readonly hoja = viewChild.required<ElementRef<HTMLElement>>('hoja');

  protected readonly idiomas = computed(() => IDIOMAS.filter((l) => this.autores().some((a) => a.idioma === l)));
  protected readonly nombresIdiomas = computed(() => {
    const n = this.idiomas().map((l) => this.L.idiomaMenor(l));
    return n.length > 1 ? n.slice(0, -1).join(', ') + this.L.tr(' y ', ' and ') + n[n.length - 1] : n.join('');
  });
  protected readonly paises = computed(() => new Set(this.autores().flatMap((a) => (a.pais ? [paisDeHoy(a.pais)] : []))).size);
  protected readonly grupos = computed(() =>
    this.idiomas().map((l) => ({
      l,
      autores: this.autores().filter((a) => a.idioma === l).sort((a, b) => a.muerte - b.muerte),
    })),
  );

  constructor() {
    afterNextRender(() => this.hoja().nativeElement.focus());
  }
}
