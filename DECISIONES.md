# Decisiones tomadas sin André

Cada una se puede revertir. Fecha: 22 de diciembre de 2026.

| Decisión | Por qué | Cómo revertirla |
|---|---|---|
| Nombre: **Calíope**, «Una galaxia de poemas» | André pidió nombres nuevos y dejó la elección a Arthemis (2026-12-24). Calíope es la musa griega de la poesía y también el asteroide 22. Antes: «Cien años luz». Repositorio y dirección: `caliope`. Las claves guardadas (`galaxia-…`) no cambian. |
| Texto neutral para los poemas cercanos («Poemas cercanos») | Las 50 parejas de `revision/PAREJAS_50.md` siguen sin marcar: no se promete que el parecido sea bueno | Cambiar el título de la sección en `src/app/app.html` |
| El motor 3D baja aparte y la página se ve antes | En celular lento la página se detenía hasta un segundo al abrir | `git revert` del commit «motor aparte, arranque por pasos» |
| Lighthouse como herramienta de desarrollo (Apache-2.0) | Para medir la nota A | `npm uninstall lighthouse` y borrar `herramientas/lighthouse.mjs` |
| Publicación preparada, sin ejecutar | Crear páginas públicas espera a André | Borrar `herramientas/publicar.ps1` y `.github/workflows/pages.yml` |
| Nombres de la portada rotan en cada visita, con autores mexicanos primero | Que no salgan siempre los mismos ni solo europeos | Quitar `turno()` en `src/app/app.ts` y usar el número de poemas |
| Ciudad, tercera versión: nueve siluetas de edificio, calles con banqueta, plaza con kiosco o pozo, iglesia, árboles, faroles y campo. Caserío, pueblo, ciudad y metrópoli tienen traza, altura y suelo propios | Se repetía la misma casa en hileras y las calles parecían cuadrícula | `git revert` de «Ciudad nueva: urbe con calles…». Tamaños y trazas en `src/motor/urbe.ts` (`TRAZAS`) |
| Catorce arquitecturas, según el país del autor, en tres épocas según su muerte. Es ambientación: no reproduce un lugar real. Un poema sobre otro país lleva la arquitectura de su autor | Pushkin y Ercilla compartían metrópoli. Referencias en `revision/ARQUITECTURA.md` | `culturaDe()` y `epocaDe()` en `src/motor/culturas.ts` |
| Las letras del verso se forman con Alegreya Sans, no con Cormorant | Sus trazos parejos dejan lugar a casas enteras y se leen en 390 px | `src/motor/plano.ts` y la lista de fuentes de `obrero()` en `src/motor/ciudad.ts` |
| Clase de población solo por sus versos: caserío hasta 17, pueblo hasta 149, ciudad hasta 599, metrópoli de ahí en adelante. En poemas sin partes de 40 versos o más, las estrofas se juntan en grupos de unos 28 | Una estrofa de 5 versos salía pueblo y un acto de 56, caserío | `tipoCiudad` en `src/motor/mundos.ts` y `ciudadesDe()` en `src/app/app.ts` |
| Poblaciones en los planetas por barrios, cada uno con su rumbo, unidos por caminos con luces | La mancha cuadriculada parecía textura pegada | `git revert` de «Planetas: poblaciones por barrios…» |
| Países contados como hoy (30), no como entidades históricas (52) | «República de Florencia» y «Reino de Italia» inflaban la cuenta. La ficha del autor conserva el nombre histórico | Quitar `paisDeHoy()` en `src/motor/tipos.ts` |
| Los autores mexicanos no se recortan al repartir cupos (tope de 40 por autor, como todos) | Faltaban poemas centrales para el público de aquí | `herramientas/preparar_corpus.py`, donde se excluye a México del recorte |
| «La suave patria» se agregó aparte | Su página en Wikisource tiene otra forma y el recolector no la veía | Quitar su entrada de `herramientas/agregados.py` y volver a armar los datos |
| Fuera del corpus: 5 sonetos dirigidos a Dante que no son suyos, 4 atribuidos con duda a Shakespeare, un índice de libro de Zorrilla y poemas repetidos | Autoría falsa o texto que no es poema. Lista completa en `datos/CORPUS.md` | Quitar su línea en `herramientas/preparar_corpus.py` |
| Las Rimas I a LXXVI de Bécquer salen de *Obras de Gustavo A. Bécquer*, tomo 3 (Madrid, 1885), con la ortografía de esa edición | Es una edición impresa, con página para cada rima. Se cotejó línea por línea con la de Claridad (1925): 43 de 76 iguales; donde difieren manda 1885, salvo cinco palabras cortadas o alteradas en su transcripción. Todo en `revision/COTEJO_BECQUER.md` | Quitar `rimas()` de `herramientas/agregados.py` y volver a armar los datos |
| Las 76 Rimas son un solo planeta con 76 poblaciones | Son un libro, y así se respeta el tope de 40 poemas por autor. XC, XCI y XCII siguen aparte | La misma entrada de `rimas()` |
| Fuera las demás rimas de la serie LXXVIII a XCVI | Wikisource no dice de qué edición salen. LXXXV y XCIII, «A Elisa», son falsificaciones confesadas por Fernando Iglesias Figueroa ([Centro Virtual Cervantes](https://cvc.cervantes.es/el_rinconete/anteriores/diciembre_11/27122011_01.htm)) | Quitar sus líneas de `NO_SON_POEMAS` en `herramientas/preparar_corpus.py` |
| Fuera siete textos chinos que no son poemas (el índice de un libro, una lista sin texto y cinco prosas: ensayo, crónica, dos cartas y un memorial); de 南鄉子, de Xin Qiji, queda el primer poema de la página | El recolector los tomó por su autor, no por su forma | `NO_SON_POEMAS` y `CORTES` en `herramientas/preparar_corpus.py` |
| En celular, una palabra larga se parte con guion por sílaba, solo en español, portugués e italiano | «trashumantes» salía chico y era el verso que peor se leía. En los otros idiomas las reglas son distintas y se partiría mal | `partir()` en `src/motor/plano.ts` |
| Con un sector o planeta abierto, los planetas de otros autores se quedan en estrellas | Se cruzaban con los del autor abierto | `revisarSectores()` en `src/motor/escena.ts` |
| El chino se escribe con trazo fino, casas más chicas, el verso centrado y sin cursiva | Los caracteres de muchos trazos se volvían una mancha; el chino no tiene cursiva y el navegador la fingía | `han` en `src/motor/plano.ts` y `:lang(zh)` en `src/styles.css` |
| El título «Un lacónito grito» se muestra «Un lacónico grito» | Errata del título en Wikisource: el verso del propio poema dice «un lacónico grito» | `TITULOS` en `herramientas/preparar_corpus.py` |
| «Primero acto» y «Segundo acto» en «La suave patria» se dejan así | Es lo que dice la página fuente | No aplica |
| El verso se levanta sobre el suelo de su población; al cambiar, primero se abre el lote y luego cruzan las casas | Parecía escrito en una losa negra y las casas atravesaban a sus vecinas | `git revert` de «Ciudad y planetas: el verso sobre suelo del lugar…» |
| Los mundos de mar son azules, sin importar el idioma del poema | En español salían de color olivo | `segundoColor()` en `src/motor/planetas.ts` |
| Copias dentro de un mismo canto recortadas; el argumento en prosa de La Araucana va como nota y no como verso | La fuente traía cantos duplicados y triplicados | `sin_copias()` y `separar_argumento()` en `herramientas/preparar_corpus.py` |
| El mundo de cada planeta sale de contar palabras de nueve temas en el texto, no del modelo | Se puede explicar: la hoja dice qué palabras fueron. Cuenta palabras, no entiende metáforas | `herramientas/climas.py` |
| *Leaves of Grass* es mundo de campo aunque la cuenta daba otro tema | Lo dice su título | La excepción está en `herramientas/climas.py` |
| Inferno, Purgatorio, Paradiso y La Araucana tienen relieve propio | Su geografía está en el poema: abismo, montaña, esferas, sierra | `OBRAS` en `src/motor/mundos.ts` |
| En celular, los planetas de un sector entran cuatro cuadros después que la hoja | Juntos detenían el viaje; la cámara apenas arranca y no se nota | `espera` en `src/motor/escena.ts` |
| El nombre legible del autor va siempre primero, también leyendo en «Original» | André: «me meto a un artista chino solo viene todo en chino hasta el nombre del autor y no entiendo nada» | `letrero` y `autor` en `src/app/lengua.ts` |
| Con «Original» los botones y las biografías quedan en español | Es la lengua de la página; solo los poemas cambian | `ui` en `src/app/lengua.ts` |
| Las traducciones se muestran primero solas; «Los dos» se recuerda para el siguiente poema | Quien entra a un poema chino quiere entenderlo; el original queda a un toque | `vista` en `src/app/app.ts` |
| Seis fechas de Wikidata corregidas con Wikipedia: Quevedo, Molina, Reina, Marot, Crawford y Ercilla | No coincidían; Quevedo aparecía nacido en 1584 | `VIDAS` en `herramientas/preparar_corpus.py` |
| José María Heredia y Gómez de Avellaneda cuentan como de Cuba; Wilde, de Irlanda; Bello, de Venezuela | Wikidata daba el Estado de su época. Se puede cambiar | `PAISES` en `herramientas/preparar_corpus.py` |
| 383 poemas traducidos enteros; quedan unos 1,500 | Se empezó por lo que nadie podía leer (chino y ruso) y por el poema con que abre cada autor. Los demás dicen «Todavía sin traducción» | Agregar bloques en `datos/idiomas/fuente/` y correr `herramientas/traducciones.py` |
| Las traducciones se revisaron contra el original solo en parte | Un revisor de solo lectura cotejó 20 poemas chinos: 11 sin error, 9 con alguno (6 claros). Se corrigieron y se releyeron los otros 118, con 12 arreglos más. El ruso y las otras lenguas solo los releyó quien los tradujo. Hace falta un especialista | No aplica |
| De 40 biografías cotejadas al azar, 25 salieron limpias y 15 con algún error, casi todos leves | Se corrigieron las 15. En las otras 212 solo se cotejaron por programa las edades y las fechas | Corregir en `datos/idiomas/fichas/` |
| Cinco retratos se quitaron a mano: Mera, Lu You, Carlos de Orleans, Daley y He Zhizhang | No eran su retrato o no se le veía la cara | `NO_SIRVEN` en `herramientas/retratos.py` |
| «Non sum qualis eram…» de Dowson lleva título en español y en inglés | Es un verso de Horacio en latín: nadie sabría qué dice | `datos/idiomas/titulos.tsv` |
| Rimbaud y Laforgue no tienen poema de entrada traducido | De Rimbaud solo hay «Poison perdu», de autoría discutida; de Laforgue, una dedicatoria. Se cambian en la entrega de más poetas | `datos/poemas.json` |
| Nueve poemas rusos se llamaban «ДО» y ahora llevan el título de su poema | «ДО» es la marca de Wikisource para la ortografía anterior a 1918, no un título | Donde dice «ДО» en `herramientas/preparar_corpus.py` |
| Una sola luz por sector: la estrella del autor alumbra sus planetas, sus lunas, sus anillos y sus nubes | Antes cada planeta estaba iluminado de frente, como una calcomanía; ahora tiene día, crepúsculo rojizo, noche con luces de poblados y sombra del anillo | `luz()` y `CIELO` en `src/motor/planetas.ts` |
| El disco de la galaxia se dibuja con `herramientas/disco.py`, no es una foto | Las fotos de galaxias no coinciden con los tres brazos de esta; la forma sale de la misma cuenta que coloca a los autores | Volver a correr `herramientas/disco.py` |
| 29,014 estrellas por explorar, de 30,114 leídas en Wikidata | Fuera: 723 sin nombre en letra latina, 248 que ya tienen poemas, 58 con edad imposible, 49 con alguna fecha posterior a 1925, 20 con muerte imprecisa y 2 más. Se leyeron 200 al azar: los datos cuadran; se corrigieron países que venían en inglés. Del centro a la orilla van por año de muerte | `herramientas/explorar.py` |
| Método de la carta dis-110: capturar, anotar las cinco cosas más falsas, corregir y repetir | Ronda 1, planetas: mosaico de flores, veta de madera en la piedra, doble costa, mundo de luz lavado, centro quemado. Ronda 2, ciudades: campo de tablero, caminos rectos, tejas rojas chillonas, lava pareja como jirafa, nieve lisa | Commits de la rama `aspecto` del 2026-12-23 |
| En la ciudad la luz del sol y la del cielo son de distinto color, y la sombra sigue al sol | Con una sola luz gris todo parecía maqueta | `sol` y `cielo` en `src/motor/ambiente.ts` |
| El verso no recibe esa luz | Tiene que leerse igual en los nueve climas | `letra` en `EDIFICIO_F`, `src/motor/ciudad.glsl.ts` |

## Tres estilos y sus adornos

Cada autor abre con el estilo de su época: Atlas iluminado hasta 1600, Observatorio antiguo de 1601 a 1850, Cabina de viaje de 1851 a 1925. La regla y los cambios a mano están en `herramientas/epocas.py`. La estructura de la página es la misma en los tres.

Todo adorno está dibujado aquí con curvas (`herramientas/ornamentos.py`); nada se calcó. Cada uno sigue una forma que existe:

| Adorno | Dónde sale | De dónde viene |
|---|---|---|
| Vid con hojas azules y rojas y bezantes de oro | Atlas: Francia, Inglaterra, Portugal | Orlas de los libros de horas de los siglos XIV y XV |
| Tallo blanco sobre azul, rojo y verde | Atlas: Italia | [*Bianchi girari*](https://en.wikipedia.org/wiki/White_vine-stem) de los códices humanistas florentinos del siglo XV |
| Lazo de ocho | Atlas y cenefa: España | Lacería mudéjar de techos, zócalos y encuadernaciones |
| Nubes de bermellón, papel amarillo con pauta, nombre como sello | Atlas: China | Rollos de la dinastía Tang |
| Estrellas como círculos unidos por líneas | Fondo del Atlas chino | [Carta celeste de Dunhuang](https://arxiv.org/abs/0906.3034), del siglo VII; las posiciones son las reales de Beidou y de Orión |
| Nueve esferas | Fondo del Atlas europeo | Diagramas de *De sphaera*, de Sacrobosco |
| Limbo graduado, almucantarates y eclíptica | Fondo del Observatorio | Láminas de los astrolabios |
| Greca escalonada | Cenefa: México | [Muros de Mitla](https://exhibits.tulane.edu/exhibit/fretwork-and-friezes/fantastic-friezes/), Oaxaca |
| Escalonado | Cenefa: Perú, Ecuador, Colombia, Venezuela, Chile | Frisos de Tiahuanaco |
| Guarda de rombos | Cenefa: Argentina, Uruguay | [Ponchos pampas y mapuches](https://surdoc.cl/registro/76-431/pdf) |
| Losa de cuatro pétalos | Cenefa: Caribe y Centroamérica | [Pisos de mosaico hidráulico de La Habana](https://oncubanews.com/cuba/sociedad-cuba/historia/la-cubana-de-pequena-empresa-a-gran-industria-del-mosaico), desde 1886 |
| Olas | Cenefa: Portugal y Brasil | [Empedrado «Mar Largo»](https://getlisbon.com/discovering/origins-of-the-portuguese-pavement/) del Rossio de Lisboa (1848-1849), llevado a Copacabana en 1906 |
| Postas | Cenefa: Francia | Molduras y muebles estilo Luis XVI |
| Meandro | Cenefa: Italia | Pisos y muros de Pompeya |
| Ovos y dardos | Cenefa: Inglaterra, Escocia, Irlanda | Molduras de las casas georgianas |
| Triángulos en fila | Cenefa: Estados Unidos, Canadá, Australia, Nueva Zelanda | [Colchas de retazos «gansos en vuelo»](https://www.metmuseum.org/art/collection/search/13881), desde los años 1840 |
| Perlas y carretes | Cenefa: Alemania, Austria | Molduras del neoclásico alemán |
| Almenas escalonadas | Cenefa: poetas árabes | Remate de mezquitas y muros del mundo árabe |
| Boteh | Cenefa: poetas persas | La gota curva de chales y alfombras de Persia |
| Tulipanes | Cenefa: poetas turcos | Azulejos otomanos de Iznik |
| Trenza | Cenefa: Azerbaiyán, Armenia, Georgia | Entrelazos de piedra de iglesias y lápidas del Cáucaso |
| Rombos con punto | Cenefa: Rusia | El rombo con punto, «campo sembrado», de los [bordados campesinos](https://en.gallerix.ru/lib/russkaya-narodnaya-vyshivka-simvolika-i-texnika) |

La cenefa es ambientación, como la arquitectura: dice de qué región es el autor, no que él la usara. Las formas con enlace se confirmaron el 2026-12-23; las demás son repertorio común de los manuales de ornamento y quedan sin fuente enlazada. Ninguna lámina se descargó ni se copió.

El cometa sigue una parábola alrededor de la estrella del autor (ecuación de Barker) y su cola de gas apunta al lado contrario de la estrella. Pasa uno cada minuto, por detrás de los planetas. Con movimiento reducido no sale.

## Catálogo mundial, ola 1 (2026-12-24)

Lenguas: árabe, persa, turco, azerí, armenio y georgiano. Las reglas valen para las olas que siguen.

- Entra solo quien tiene en Wikisource un poema con texto limpio. Los demás quedan en `datos/investigacion/ola1.tsv` con el motivo.
- Las traducciones son de IA y así se rotulan. Otra IA, sin ver el trabajo de la primera, leyó los 343 poemas contra el original y 40 biografías. Se corrigieron unos cien versos; siguen sin revisión de un especialista.
- Siete poemas salieron en esa lectura: por firma o atribución de otro poeta, o por texto roto en la página. Con ellos salieron dos autores (Kalender Çelebi y Majnún). A un poema de Bashar se le quitó un verso que es de al-Mutanabbi.
- Las cuartetas de Mahsatí, Baba Taher y Abu Said, y los hairenes de Kuchak, son de atribución tradicional.
- Las letras cambiadas a la vista (cirílicas dentro de palabras azeríes) y siete erratas de lectura se corrigieron; la lista está en la ola.
- «Poco conocido» quiere decir página en menos de 15 Wikipedias, contadas en Wikidata el 2026-12-24.
- Retratos: solo de dominio público y donde se vea la cara. No entran pinturas de autores muertos después de 1925 ni escenas.

## Descubrir a alguien nuevo (2026-12-26)

André pidió que Calíope sirva para descubrir autores y que todo esté repartido al azar.

- Reparto: sorteo con semilla fija y después 60 cambios por autor, solo si los vecinos se parecen menos. De los seis vecinos de cada autor comparte región el 26 % (un sorteo da 35 %) y lengua el 3 % (un sorteo da 9 %). Siglo y fama quedan como en un sorteo. Se decide al construir: durante la visita nadie se mueve, y los enlaces van por nombre.
- Elegir al siguiente vive en `src/app/conocer.ts` y se prueba con `herramientas/descubrir.mjs`. Mil visitantes hasta conocer a los 382: ningún repetido, ninguna región seguida y 43 lenguas seguidas en 381,000 pasos, siempre al final, cuando ya no quedaba otra.
- Las regiones con pocos autores pesan más de lo que suman (raíz cuadrada), y los poco conocidos el doble.
- El brillo de cada estrella ya no dice cuántos poemas tiene: se sortea en cada visita. Antes, en 25 visitas nuevas en celular, el nombre más llamativo era siempre uno de tres autores; ahora fueron 22 distintos.
- La razón sale de contar palabras (`herramientas/motivos.py`), solo las que no significan otra cosa en su lengua. Sin razón, la página dice que salió al azar.
- Conocer a un autor es abrir su hoja o un poema suyo. Se guarda en el navegador (`caliope-conocidos`), sin rachas ni puntos.

## El mundo que faltaba (2026-12-26)

André pidió más poetas de África y de Oceanía, y a Vallejo, Lorca, Machado, Storni y Neruda.

- África pasó de 4 a 36 autores y Oceanía de 7 a 43. La meta de África era 40: no se rellenó. Los que faltan no tienen un texto libre con edición, o siguen con derechos; el motivo de cada uno está en `datos/investigacion/ola2.tsv`.
- Nueve de los 36 africanos son antiguos: nacieron o vivieron en lo que hoy es Egipto, Libia y Túnez, y escribieron en griego o en latín. Se cuentan aparte en los informes para que la cifra no engañe.
- Quien nació en Reunión y se cuenta como francés en Wikidata (Leconte de Lisle, Parny, Dierx) sigue en Francia.
- Autores muertos después de 1925: el poema entra solo si es libre en su país (Perú, Argentina, Sudáfrica, Egipto, Nueva Zelanda y España con sus plazos), en México (murió antes de 1952) y en Estados Unidos (publicado antes de 1931). La hoja del poema dice la edición y la razón.
- De Vallejo no entran los poemas póstumos; de Lorca, ni *Poema del cante jondo* (1931) ni *Poeta en Nueva York*.
- Cantos maoríes ligados a un iwi o a una iglesia viva: fuera hasta tener permiso o una edición que lo aclare.
- Hawaiano, maorí, suajili y xhosa: sin traducción de IA. Se dice y se espera a quien sepa la lengua.
- «Die Stem» (Langenhoven), himno del apartheid: fuera; lo decide André.
- Griego antiguo: EB Garamond, partida en dos archivos (18 KB) que solo se bajan si hay griego a la vista.

### Lo que quedaba (2026-12-26)

- Entran Vietnam, Corea, Japón, India (tamil, sánscrito, hindi, bengalí, urdu e inglés), Indonesia, Filipinas, un canto náhuatl, una autora mohawk, y poetas en hebreo, yidis, griego moderno y quince lenguas más de Europa. Un autor o unos pocos por lengua, con uno o dos poemas: es una puerta, no una muestra completa.
- De los *Cantares mexicanos* entra un canto que habla de cómo se hace un canto. Va como «Anónimo» y no se atribuye a Nezahualcóyotl. Sin traducción: la de Brinton (1890) está superada y la IA no es de fiar en náhuatl. Texto: Proyecto Gutenberg, que transcribe a Brinton.
- Cuando el poema es largo entra un fragmento y el título lo dice.
- Ciudades: Japón, Corea, Vietnam, el norte y el sur de la India, el náhuatl, Grecia, Noruega y Suecia tienen arquitectura propia, con sus fuentes en `revision/ARQUITECTURA.md`. Las demás lenguas nuevas toman prestada la más cercana (Indonesia la otomana; Finlandia e Islandia las casas de tabla; Europa central la alemana; los Balcanes y Ucrania la rusa; los judíos de al-Ándalus la árabe). Es un préstamo, no un retrato: faltan modelos propios.
- Mundos y motivos de estas lenguas se cuentan en la traducción al español, porque no hay lista de palabras propia; por eso la hoja del poema no enseña palabras. El náhuatl sí tiene lista, corta.
- Letras: `herramientas/letras.py` recorta cada fuente a los signos del corpus. Hay que correrlo si entran textos nuevos en esas lenguas. Las sílabas coreanas antiguas (ᄒᆞᆫ) piden la Noto Serif CJK, no la de Google.
- En Obstfelder se corrigió «Jer ser» por «Jeg ser», errata de la transcripción.

## Tres galaxias (2026-12-24)

André no se decidía entre tres aspectos y pidió conservarlos y que abriera la más linda y original. Abre **Pintada**; **Real** y **Joya** se eligen en el selector, con lámina y nombre.

- Por qué Pintada: es la única que no se parece a una foto de telescopio ni a un fondo de pantalla. El color va por radio (ámbar, coral, violeta, azul), y deja ver los tres brazos de lejos.
- La pintura de cada disco es propia: la genera `herramientas/disco_versiones.py` sin fotos ajenas. Solo se baja la que se mira.
- Cambiar no recarga ni mueve la cámara. Se recuerda en el equipo; `?galaxia=real|pintada|joya` manda sobre lo recordado.
- De lejos cada autor es una estrella; los poemas son chispas y crecen al acercarse.

## Publicar

André pidió publicar el 2026-12-22. Se sube una copia limpia, no la historia local: un commit por entrega, con el correo privado de GitHub y sin `ENCARGO.md`. El mismo comando sirve para la primera vez y para cada cambio:

```powershell
powershell -ExecutionPolicy Bypass -File herramientas/publicar.ps1 -Mensaje "Que cambio"
```

Con `-Ensayo` prepara y revisa la copia sin tocar GitHub. Repositorio y dirección: `caliope` (antes `cien-anos-luz`); cambiarlo cambia la dirección.
