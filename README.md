# Calíope

Una galaxia de poemas. 2,387 poemas de dominio público de 507 autores en 50 lenguas, del náhuatl al japonés y del islandés al xhosa, como una galaxia que se explora con zoom.

**Página: https://andre-bhp.github.io/caliope/**

En construcción, para probarla en un teléfono de verdad: **https://andre-bhp.github.io/caliope/camina/** (el mundo que camina: el poema se lee en el lugar y cada verso está hecho de lo que hay ahí). Al final de cada poema hay un botón que mide la fluidez en el aparato; no manda nada.

Antes se llamaba «Cien años luz». Calíope es la musa griega de la poesía. Cómo está hecha:

- **Sector = autor.** Tres brazos en espiral. Los sectores están mezclados a propósito, sin orden alfabético, por región ni por siglo: junto a un autor con muchos poemas va uno con pocos, y dos vecinos no comparten lengua si se puede.
- **Planeta = poema.** Tamaño según la extensión (versos), aire del color de su idioma, anillos si la obra va por partes (cantos, libros).
- **Hecha para descubrir.** Los autores están repartidos por sorteo, sin zonas de país, lengua, siglo ni fama. Cada visita empieza junto a alguien distinto y poco conocido. «Llévame con alguien nuevo» viaja sin repetir a nadie hasta agotarlos y no da dos seguidos de la misma lengua o región. Al terminar un poema hay con quien seguir, con una razón que se puede comprobar en el texto («También nombró la nieve, en persa, hace unos 800 años») o el aviso de que salió al azar. Los que ya conociste quedan encendidos; la lista vive solo en tu aparato y se puede borrar.
- **Nueve mundos, por lo que el poema nombra.** `herramientas/climas.py` cuenta en cada poema las palabras de nueve temas (fuego, agua, noche, luz, flor, campo, hielo, piedra y viento) en su idioma. El tema que manda decide el mundo y el segundo tiñe su relieve; la hoja dice cuáles palabras fueron. Cuatro obras tienen además su propio relieve: el abismo del Inferno, la montaña del Purgatorio, las esferas del Paradiso y la sierra de La Araucana. Cada luna es un poema cercano en otro idioma.
- **Poblaciones = partes.** Cada canto, libro o capítulo es una población en la superficie del planeta; en los poemas sin partes, cada estrofa, y si son 40 versos o más se juntan en grupos de unos 28. Tipo por extensión: caserío (menos de 18 versos), pueblo (menos de 150), ciudad (menos de 600), metrópoli. Dentro de cada tipo, el tamaño crece con los versos.
- **Dieciocho arquitecturas.** México, Andes, Pampa, Caribe, España, Portugal, Brasil, Italia, Francia, Inglaterra, Estados Unidos, tierras alemanas, Rusia, China, árabe, persa (también para el azerí), otomana y del Cáucaso (armenio y georgiano), cada una con sus casas, su traza, sus árboles y su edificio mayor, en tres épocas. Los que llegaron después usan la más cercana, sin tener una propia: griegos y latinos antiguos, la de Italia; suajili, la árabe; Hawái, Australia, Nueva Zelanda y Sudáfrica, la de casas de tablas de Estados Unidos. Referencias en `revision/ARQUITECTURA.md`. El clima del poema pone lo de alrededor (campo, mar, lava, nieve o roca) y la hora; la toma de cámara cambia de una población a otra.
- **Ciudad que se reacomoda.** Dentro de una ciudad, los edificios forman las palabras del verso y se reacomodan al avanzar, mientras el barrio les hace lugar (botones, flechas o rueda). Se alterna con «Lectura simple», que siempre tiene el texto real, seleccionable y con `lang`. Con `prefers-reduced-motion` empieza en lectura simple y la ciudad no se anima.
- **Tres galaxias.** Abre la Pintada; el selector con láminas cambia a Real o a Joya sin recargar ni perder el lugar, y se recuerda.
- **Se lee en español, en inglés o como se escribió.** «Leer en» está siempre a la vista, se recuerda y viaja en el enlace (`&lengua=en`). Ningún autor ni título queda solo en chino o en ruso: el nombre legible va primero y el original al lado, más chico. En la lectura hay traducción, original o los dos, verso con verso; en chino, también pinyin. La ciudad forma el verso en la lengua elegida, con «Ver original».
- **Traducciones.** 841 poemas enteros en español e inglés (todos los chinos, rusos, árabes, persas, turcos, azeríes, armenios, georgianos, griegos antiguos, latinos y en afrikáans, y el poema de entrada de muchos autores de otros idiomas; los escritos en inglés solo necesitan el español), y de Eugenio Oneguin el primer capítulo con el resumen de los ocho. **Hechas con IA desde el original, sin revisión de un especialista**, y así lo dice la página en cada una. Los títulos de los 1,894 poemas que no están en español, también. Los demás textos dicen «Todavía sin traducción».
- **Autores para explorar.** El botón «Autores» los recorre por lengua, lugar y época, y abre con los poco conocidos (página en menos de 15 Wikipedias). «Llévame con alguien nuevo» también los prefiere.
- **Biografías.** Los 507 autores, de 50 a 120 palabras (menos cuando se sabe poco) en las dos lenguas, escritas con IA a partir de Wikipedia y Wikidata, con enlace a la versión consultada, línea de vida, poema para empezar y retrato de dominio público (261 autores) o emblema (193).
- **Para cualquier celular.** La página mide cuánto tarda cada cuadro y ajusta sola la nitidez y los efectos hasta que el movimiento sea fluido (`src/motor/calidad.ts`); nunca mira el modelo del aparato. Si no hay WebGL 2 queda la lista completa de autores con sus poemas, biografías y traducciones. Con ahorro de datos no baja las estrellas por explorar.
- **Recomendaciones.** Los vectores del modelo solo sirven para «Poemas cercanos», las lunas y para el camino de luz; no deciden dónde queda nada.
- **Estrellas por explorar.** 28,854 poetas de Wikidata muertos hasta 1925 que aún no tienen poemas aquí: cada uno es una estrella tenue que se puede tocar y buscar, con su nombre, sus años, su lugar, su lengua y los enlaces a Wikidata y Wikisource. Lo más antiguo queda cerca del centro. Los datos se leyeron de Wikidata el 2026-12-23 sin corregirlos uno por uno: puede haber errores de origen.
- **África y Oceanía.** 36 autores de África y 43 de Oceanía (antes, 4 y 7). Nueve de los africanos son antiguos, del norte, y escribieron en griego o en latín. Los poemas en hawaiano, maorí, suajili y xhosa van con su ficha y su título en español, y dicen «Todavía sin traducción»: en esas lenguas la IA no es de fiar. Quién se quedó fuera y por qué: `datos/investigacion/ola2.tsv`.
- **Neruda, sin versos.** Su obra tiene derechos en Chile hasta fines de 2043 y en México hasta fines de 2073. Tiene una estrella roja que dice «Todavía no se puede leer aquí», con una biografía corta y el enlace a su fundación.

Obras por partes (14): las Rimas de Bécquer (I a LXXVI, según el tomo impreso de 1885), La suave patria (proemio, dos actos e intermedio), Divina Commedia (tres planetas, 100 cantos), Os Lusíadas, La Araucana (tres partes), Martín Fierro (ida y vuelta), Paradise Lost, Evgeni Oneguin (8 capítulos, 5,256 versos, edición de 1977 en Wikisource) y Leaves of Grass (edición de 1855, 12 poemas, 2,315 versos).

Tres estilos según la época del autor (atlas iluminado, observatorio antiguo y cabina de viaje). Las muestras «Atlas de tinta» y «Tipos móviles» están en `archivo/muestras-etapa1/` y no entran en la página. Se navega arrastrando, con la rueda (de la galaxia a la ciudad sin cortes) o con el teclado (flechas, + y -, Enter abre, Escape sube un nivel); se busca por título, autor o palabra, y una palabra lleva al verso donde está («golondrinas» abre la Rima LIII); «Trazar camino» une dos poemas de idiomas distintos saltando entre vecinos; el enlace en `#` guarda el lugar (`#poema=…&ciudad=1&verso=1`, o `&linea=877` para un verso del poema). Pruebas, medidas y capturas en `revision/ETAPA2.md`.

## Cómo se arma

Todo se calcula antes; la página solo lee archivos estáticos y no llama a ninguna API.

```bash
python -m venv .venv
.venv/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/python -m pip install sentence-transformers scikit-learn pillow pypinyin opencc-python-reimplemented
.venv/Scripts/python herramientas/volcados.py         # volcados oficiales es, pt, it, de -> .cache/paginas.sqlite
.venv/Scripts/python herramientas/recolectar.py       # Wikisource -> datos/crudo/recolectado.json (se reanuda si se corta)
.venv/Scripts/python herramientas/recolectar.py --cerrar   # cierra con lo que haya en datos/crudo/parcial.json
.venv/Scripts/python herramientas/reextraer.py    # opcional: vuelve a sacar los textos del almacén local, sin red
.venv/Scripts/python herramientas/largos.py          # obras largas por partes -> datos/crudo/largos.json
.venv/Scripts/python herramientas/agregados.py        # poemas con página de otra forma («La suave patria») -> datos/crudo/agregados.json
.venv/Scripts/python herramientas/preparar_corpus.py  # -> datos/poemas.json y datos/CORPUS.md
.venv/Scripts/python herramientas/prueba_datos.py     # copias, restos de la fuente, tope por autor
.venv/Scripts/python herramientas/posiciones.py       # modelo local y mapa de sectores -> public/datos/
.venv/Scripts/python herramientas/climas.py           # mundo de cada poema según sus palabras (siempre después de posiciones.py)
.venv/Scripts/python herramientas/motivos.py          # qué nombra cada poema, para decir por qué se sugiere al siguiente autor (después de climas.py)
.venv/Scripts/python herramientas/regiones.py         # autores por región y qué tan revueltos quedaron, contra 200 sorteos
node herramientas/descubrir.mjs                       # mil visitantes simulados: repetidos, regiones y poco conocidos
.venv/Scripts/python herramientas/hechos.py           # datos y entradas para las biografías -> .cache/bio (no se publica)
.venv/Scripts/python herramientas/retratos.py         # retratos de dominio público de Commons -> public/datos/retratos/
.venv/Scripts/python herramientas/fichas.py           # revisa extensión y poema inicial de las biografías
.venv/Scripts/python herramientas/olas.py             # suma las olas del catálogo (datos/olas); va antes de posiciones.py
.venv/Scripts/python herramientas/erratas.py          # quita restos de la transcripción; va justo después de olas.py
.venv/Scripts/python herramientas/traducciones.py     # datos/idiomas -> nombres, fichas, traducciones, pinyin y búsqueda por lengua
.venv/Scripts/python herramientas/parejas.py          # -> revision/PAREJAS_50.md
npm install
npx ng serve --port 4300                              # http://localhost:4300/
npx ng build && node herramientas/servir.mjs 4310     # http://127.0.0.1:4310/
node herramientas/capturas.mjs                        # capturas de los cuatro niveles -> revision/nebulosa/ (Edge instalado, GPU real)
node herramientas/pruebas.mjs                         # búsqueda, camino, enlace, teclado, accesibilidad -> revision/PRUEBAS.json
node herramientas/rendimiento.mjs                     # fps, tareas largas y LCP -> revision/RENDIMIENTO.json
node herramientas/inp.mjs                             # respuesta a cada toque -> revision/INP.json
node herramientas/lighthouse.mjs celular 3            # Lighthouse
node herramientas/tareas.mjs 5 http://127.0.0.1:4310/ # tareas largas en celular; con dos direcciones, las compara alternadas
node herramientas/tiras.mjs .cache/tiras 4310         # tiras de cuadros en movimiento, desde el cuadro cero
```

Notas de cálculo: cada poema se corta a 320 tokens antes del modelo (los poemas largos pesan por su arranque); los vectores se guardan por poema en `.cache/emb/` para no recalcular. Se resta el promedio de cada idioma antes de buscar vecinos para que el idioma no domine la cercanía. El mapa (espiral, orden mezclado, planetas en girasol dentro de cada sector, sectores separados a empujones) usa semilla fija (20261212).

## Rendimiento

Medido el 2026-12-26 con `herramientas/rendimiento.mjs` y `herramientas/lighthouse.mjs`: Edge sin ventana, GPU Intel UHD integrada, sitio construido, celular 390x844 con el procesador 4 veces más lento, tres rondas alternadas (mediana) contra la versión publicada antes, que tenía 252 autores.

| Medida, celular 4x | Antes, 252 autores | Ahora, 382 autores |
|---|---|---|
| Galaxia (rueda), cuadros por segundo | 52.9 | 50.1 |
| Sector (rueda) | 60.2 | 58.7 |
| Planeta (rueda) | 59.4 | 54.8 |
| Ciudad (cambio de verso) | 60.3 | 59.9 |
| Viaje completo ida y vuelta | 55.6 | 55.3 |
| Lighthouse, rendimiento (cinco corridas) | 100 | 99 |
| Primera pintura grande | 1.40 s | 0.76 s |
| Bloqueo al arrancar | 76 ms | 74 ms |
| Aparato lento de verdad (6x, sin tarjeta, 4G lenta): galaxia quieta | 6 | 60 |
| El mismo aparato, primeros nombres | 20.5 s | 9.2 s |

Con 507 autores: pruebas, medidas contra la versión publicada y capturas en `revision/MUNDO.md`.

Lo que no cumple: al cargar en celular siempre hay una tarea de unos 0.16 s, y de vez en cuando una más larga (hasta 0.48 s en dieciocho cargas), que es trabajo interno de Edge; al volver a la galaxia se pierden unos cuatro cuadros ya con la cámara quieta; y en el aparato más lento, abrir el primer autor detiene la página cerca de medio segundo. La tabla completa por aparato y tamaño está en `revision/CUALQUIER_CELULAR.md`.

Cómo se logra:
- Una sola escena WebGL en un solo lienzo. Galaxia: todos los poemas en una llamada de dibujo (puntos), autores en otra, polvo en otra.
- Niveles de detalle por distancia: de lejos, puntos; cerca de un sector, sus poemas pasan a esferas instanciadas (una malla para todas, otra para los anillos); las ciudades solo existen en el planeta abierto (una malla instanciada para todos sus edificios).
- Dos pasadas con planos de recorte distintos (lo lejano y lo cercano), sin pelear por la precisión de profundidad.
- La ciudad que se reacomoda: casas y gente del verso son dos mallas instanciadas que caminan de un lugar a otro, y el barrio de alrededor (`urbe.ts`) es otra que le hace lugar. Calles, plaza y campo se dibujan en el sombreador del suelo; el paso de un verso a otro lo interpola la GPU (cada instancia guarda origen, destino y retraso). El plano del verso y la población entera se arman en un worker. La búsqueda por palabra corre en otro worker.
- Planetas y ciudad se precompilan sin detener la página y no se dibujan hasta estar listos: cada tipo de mundo tiene su programa y solo espera el que se va a ver; cada nombre se crea la primera vez que se ve y se mide con un lienzo, sin acomodar la página; las listas largas se dibujan por tandas; el DOM de etiquetas se toca solo si cambia algo; nubes y polvo se apagan al pasar junto a ellos.
- Textos cargados por autor al abrir su sector o planeta (`public/datos/textos/<autor>.json`); las obras largas se dibujan parte por parte.

Volcados y API: el límite del encargo es 2 GB de descargas. Caben los volcados oficiales de Wikisource en español (253 MB), portugués (89 MB), italiano (448 MB) y alemán (580 MB): 1.4 GB. No caben inglés (3.5 GB), francés (2.6 GB), ruso (2.1 GB) ni chino (12.8 GB); esos se piden a la API, una petición a la vez, y cada página queda guardada en el almacén local para no pedirla dos veces. Project Gutenberg no se usó: sus libros no separan los poemas ni dicen quién tradujo, y hacerlo a mano rompería la regla de no inventar.

## Carpetas

- `herramientas/`: Python de preparación (una sola vez).
- `datos/idiomas/`: traducciones (`fuente/`, un renglón por verso: `español ¦ inglés`), títulos, nombres, biografías, lugares, países, resúmenes y crédito de cada retrato.
- `datos/`: corpus completo con fuente y licencia por poema, conteos en `CORPUS.md`, vecinos.
- `public/datos/`: lo que carga la página (`galaxia.json` y un archivo de textos por autor).
- `src/`: Angular (standalone, signals) y Three.js.
- `revision/`: evidencia de la etapa 2, parejas para marcar, nombres propuestos y capturas.
- `archivo/`: las tres muestras de estilo de la etapa 1.

## Herramientas y créditos

### Textos
- Poemas: [Wikisource](https://wikisource.org) en español, inglés, francés, portugués, italiano, alemán, ruso, chino, árabe, persa, turco, azerí, armenio, georgiano, griego, latín, hawaiano, afrikáans, maorí, suajili, xhosa, vietnamita, coreano, japonés, tamil, sánscrito, hindi, bengalí, urdu, malayo, tagalo, hebreo, yidis, polaco, húngaro, rumano, búlgaro, ucraniano, esloveno, serbio, checo, sueco, noruego, danés, islandés, estonio, lituano y finés; dos textos citados en [Wikipedia](https://www.wikipedia.org), y el canto náhuatl de la edición de D. G. Brinton (1890) en el [Proyecto Gutenberg](https://www.gutenberg.org/ebooks/12219). Cada poema guarda el enlace permanente a la revisión leída. Autores muertos en 1925 o antes (fecha de [Wikidata](https://www.wikidata.org), propiedad P570); los que murieron después entran poema por poema, solo si ya es libre en el país del autor, en México y en Estados Unidos (publicado antes de 1931). Detalle en `datos/CORPUS.md`.

### Traducciones, biografías y retratos
- Traducciones, títulos, resúmenes y biografías: hechos con IA (Claude, de Anthropic), sin revisión de un especialista. No se copió ninguna traducción publicada.
- Datos de las biografías: [Wikipedia](https://www.wikipedia.org) en español e inglés (CC BY-SA 4.0; se usaron los hechos, no el texto) y [Wikidata](https://www.wikidata.org) (CC0).
- Estrellas por explorar: [Wikidata](https://www.wikidata.org) (CC0), con `herramientas/explorar_bajar.py` y `herramientas/explorar.py`.
- Retratos: [Wikimedia Commons](https://commons.wikimedia.org), solo los marcados como dominio público; crédito de cada uno en `datos/idiomas/retratos.json` y en la ficha del autor.
- Pinyin: [pypinyin](https://github.com/mozillazg/python-pinyin) (MIT) y [OpenCC](https://github.com/yichen0831/opencc-python) (Apache 2.0). Retratos recortados con [Pillow](https://python-pillow.org) (MIT-CMU).

### Modelo y cálculo
- [BAAI/bge-m3](https://huggingface.co/BAAI/bge-m3), licencia MIT, corrido en local con [sentence-transformers](https://github.com/UKPLab/sentence-transformers) (Apache 2.0) y [PyTorch](https://pytorch.org) (BSD).
- [scikit-learn](https://scikit-learn.org) (BSD 3), [NumPy](https://numpy.org) (BSD).
- Capturas y pruebas: [puppeteer-core](https://pptr.dev) (Apache 2.0) con Microsoft Edge del sistema y [axe-core](https://github.com/dequelabs/axe-core) (MPL 2.0) para la accesibilidad, [Lighthouse](https://github.com/GoogleChrome/lighthouse) (Apache 2.0) para la carga; solo para la revisión, no van en la página.
- Viajes de cámara: camino óptimo de zoom y desplazamiento de Van Wijk y Nuij (2003), programado en `src/motor/escena.ts`.

### Página
- [Angular](https://angular.dev) (MIT) y [Three.js](https://threejs.org) (MIT). Sin bibliotecas nuevas para la galaxia por zoom: mallas instanciadas, sombreadores y lienzo 2D son de Three.js y del navegador.
- **Blender** (GPL), con Cycles: modelado y grabado de los lugares de `public/camina/`. Las formas de varias letras hechas de materia parten de fuentes de Windows (Arial Black, Bahnschrift, Arial Rounded, Georgia y las chinas del sistema), solo como imagen; esas fuentes no se incluyen.
- Relieve de `public/camina/`: modelo digital de elevación de **Copernicus** (GLO-90), producido con Copernicus WorldDEM-90 © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado bajo COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados. Las organizaciones a cargo del programa Copernicus no se hacen responsables del uso que aquí se le da. El repositorio lleva solo las imágenes ya grabadas, no los datos.
- Cara de estrellas de Mihai Eminescu en `public/camina/`: fotografía de Jan Tomas, 1869, dominio público, por [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Eminescu.jpg).
- Retrato de Sor Juana en `public/camina/`: fray Miguel de Herrera, 1732, dominio público, por Wikimedia Commons.
- Letras (SIL Open Font License, archivos `public/fuentes/OFL-*.txt`): Cormorant Garamond, IBM Plex Mono (vía [Fontsource](https://fontsource.org)) y Alegreya Sans, en latino y cirílico; Amiri para árabe, persa y urdu; EB Garamond para griego; [Noto Serif](https://fonts.google.com/noto) para armenio, georgiano, hebreo, devanagari, bengalí, tamil, japonés y coreano, partidas a lo que usan los poemas (`herramientas/letras.py`, con [fontTools](https://github.com/fonttools/fonttools), MIT) y bajadas solo al abrir a esos autores. El chino usa la letra del sistema.

### Piezas reutilizadas
- **iroFactory**, de [RemiH06](https://github.com/RemiH06) (MIT). Se tomaron ideas y se reescribieron en Angular y Three.js:
  - `iro-026` lectura verso a verso con traducción y notas (`shared/components/doc-edition`): `src/app/lectura.ts`.
  - `iro-013` estrellas con halo en una sola textura y titileo en el shader (`shared/components/shui/bio-particles.js`): `src/motor/escena.ts`.
  - `iro-014` girar arrastrando y deriva lenta (`shared/components/odysseus/sky-3d.js`): `src/motor/escena.ts`.
  - `iro-002` bucle que solo corre si hace falta (`core/core.js`, `makeLoop`): `src/motor/escena.ts` y `src/motor/ciudad.ts`.
- **Mientras tanto, arriba** ([Andre-BHP/mientras-tanto-arriba](https://github.com/Andre-BHP/mientras-tanto-arriba), MIT): color de estrella por índice B-V (fórmula de Ballesteros, 2012) y paradas del destello. Copiado con crédito en `src/motor/estilos.ts` y `src/motor/escena.ts`.
- Cartas de la baraja de diseño de André: `dis-013` fondo de partículas, `dis-145` partículas que viajan por un camino 3D.
- La idea de una galaxia de poemas viene de `shiyun` (PolyForm Noncommercial). No se copió nada de su código.

## Licencia

Código: MIT. Poemas: dominio público. Letras: OFL.
