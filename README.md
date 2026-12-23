# Cien años luz

1,845 poemas de dominio público de 252 autores, escritos en español, inglés, francés, portugués, italiano, alemán, ruso y chino clásico, como una galaxia que se explora con zoom.

**Página: https://andre-bhp.github.io/cien-anos-luz/**

«Cien años luz» es nombre de trabajo (ver `revision/NOMBRES.md`). Cómo está hecha:

- **Sector = autor.** Tres brazos en espiral. Los sectores están mezclados a propósito, sin orden alfabético, por región ni por siglo: junto a un autor con muchos poemas va uno con pocos, y dos vecinos no comparten lengua si se puede.
- **Planeta = poema.** Tamaño según la extensión (versos), color según el idioma, anillos si la obra va por partes (cantos, libros).
- **Seis mundos.** Gigantes de gas con anillos (obras por partes), cristal (14 versos), mar (60 versos o más) y brasa, desierto o mármol para los demás. Cada luna es un poema cercano en otro idioma.
- **Ciudades = partes.** Cada canto, libro o capítulo es una ciudad en la superficie del planeta; en los poemas cortos, cada estrofa es un caserío con el nombre de su primer verso. En un poema de 60 versos o más sin partes, la primera estrofa es el pueblo cabecera. Tipo por extensión: caserío (menos de 60 versos), pueblo (menos de 150), ciudad (menos de 600), metrópoli.
- **Ciudad que se reacomoda.** Dentro de una ciudad, los edificios forman las palabras del verso y se reacomodan al avanzar, mientras el barrio les hace lugar (botones, flechas o rueda). Cada tamaño tiene su traza: caserío de terracería con pozo y capilla, pueblo empedrado con kiosco e iglesia, ciudad de manzanas con autos, metrópoli de torres. Los poemas de autores mexicanos tienen parroquia con cúpula, muros de color, papel picado, jacarandas y magueyes. Se alterna con «Lectura simple», que siempre tiene el texto real, seleccionable y con `lang`. Con `prefers-reduced-motion` empieza en lectura simple y la ciudad no se anima.
- **Se lee en español, en inglés o como se escribió.** «Leer en» está siempre a la vista, se recuerda y viaja en el enlace (`&lengua=en`). Ningún autor ni título queda solo en chino o en ruso: el nombre legible va primero y el original al lado, más chico. En la lectura hay traducción, original o los dos, verso con verso; en chino, también pinyin. La ciudad forma el verso en la lengua elegida, con «Ver original».
- **Traducciones.** 329 poemas enteros en español e inglés (todos los chinos y los rusos, y el poema de entrada de 78 autores de otros idiomas; los escritos en inglés solo necesitan el español), y de Eugenio Oneguin el primer capítulo con el resumen de los ocho. **Hechas con IA desde el original, sin revisión de un especialista**, y así lo dice la página en cada una. Los títulos de los 1,845 poemas también. Los demás textos dicen «Todavía sin traducción».
- **Biografías.** Los 252 autores, de 80 a 120 palabras en las dos lenguas, escritas con IA a partir de Wikipedia y Wikidata, con enlace a la versión consultada, línea de vida, poema para empezar y retrato de dominio público (230 autores) o emblema (22).
- **Recomendaciones.** Los vectores del modelo solo sirven para «Poemas cercanos», las lunas y para el camino de luz; no deciden dónde queda nada.
- **Sector desconocido.** Lleva a un sector que no se ha visitado en la sesión (se guarda en `sessionStorage`; nada sale del navegador).

Obras por partes (14): las Rimas de Bécquer (I a LXXVI, según el tomo impreso de 1885), La suave patria (proemio, dos actos e intermedio), Divina Commedia (tres planetas, 100 cantos), Os Lusíadas, La Araucana (tres partes), Martín Fierro (ida y vuelta), Paradise Lost, Evgeni Oneguin (8 capítulos, 5,256 versos, edición de 1977 en Wikisource) y Leaves of Grass (edición de 1855, 12 poemas, 2,315 versos).

Estado: publicada, con un solo estilo («Nebulosa»). Las muestras «Atlas de tinta» y «Tipos móviles» están en `archivo/muestras-etapa1/` y no entran en la página. Se navega arrastrando, con la rueda (de la galaxia a la ciudad sin cortes) o con el teclado (flechas, + y -, Enter abre, Escape sube un nivel); se busca por título, autor o palabra; «Trazar camino» une dos poemas de idiomas distintos saltando entre vecinos; el enlace en `#` guarda el lugar (`#poema=…&ciudad=1&verso=1`). Pruebas, medidas y capturas en `revision/ETAPA2.md`.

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
.venv/Scripts/python herramientas/hechos.py           # datos y entradas para las biografías -> .cache/bio (no se publica)
.venv/Scripts/python herramientas/retratos.py         # retratos de dominio público de Commons -> public/datos/retratos/
.venv/Scripts/python herramientas/fichas.py           # revisa extensión y poema inicial de las biografías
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
```

Notas de cálculo: cada poema se corta a 320 tokens antes del modelo (los poemas largos pesan por su arranque); los vectores se guardan por poema en `.cache/emb/` para no recalcular. Se resta el promedio de cada idioma antes de buscar vecinos para que el idioma no domine la cercanía. El mapa (espiral, orden mezclado, planetas en girasol dentro de cada sector, sectores separados a empujones) usa semilla fija (20261212).

## Rendimiento

Medido el 2026-12-22 con `herramientas/rendimiento.mjs`: Edge sin ventana, GPU Intel UHD integrada, sitio construido, tres rondas por equipo (mediana). El procesador iba de 54 a 69 % de uso en escritorio y de 46 a 56 % en celular. Datos completos en `revision/RENDIMIENTO.json`; las seis rondas de respuesta, en `revision/INP_RONDAS.txt` (`INP.json` guarda solo la última).

| Nivel | Escritorio 1440x900: fps / tareas de más de 50 ms | Celular 390x844, procesador 4x más lento: fps / tareas de más de 50 ms / la más larga |
|---|---|---|
| Galaxia (rueda) | 60.3 / 0 | 54.2 / 1 / 73 ms |
| Sector (rueda) | 60.3 / 0 | 60.3 / 0 / ninguna |
| Planeta (rueda) | 60.1 / 0 | 59.4 / 0 / ninguna |
| Ciudad (cambio de verso) | 60.3 / 0 | 60.1 / 0 / ninguna |
| Viaje completo ida y vuelta | 60.0 / 0 | 56.1 / 0 / ninguna |
| Peor respuesta a un toque o tecla, seis rondas | 64 a 120 ms | 136 a 176 ms |
| Lighthouse, rendimiento | 100 | 99 (LCP 1.31 s, bloqueo 128 ms, CLS 0.005) |

Lo que no cumple, todo en celular 4x:
- «Ninguna tarea de más de 50 ms» falla en la galaxia (una de 73 ms), al arrancar (hasta 182 ms) y al abrir un autor (hasta 169 ms) o un poema (hasta 97 ms).

Cómo se logra:
- Una sola escena WebGL en un solo lienzo. Galaxia: todos los poemas en una llamada de dibujo (puntos), autores en otra, polvo en otra.
- Niveles de detalle por distancia: de lejos, puntos; cerca de un sector, sus poemas pasan a esferas instanciadas (una malla para todas, otra para los anillos); las ciudades solo existen en el planeta abierto (una malla instanciada para todos sus edificios).
- Dos pasadas con planos de recorte distintos (lo lejano y lo cercano), sin pelear por la precisión de profundidad.
- La ciudad que se reacomoda: casas y gente del verso son dos mallas instanciadas que caminan de un lugar a otro, y el barrio de alrededor (`urbe.ts`) es otra que le hace lugar. Calles, plaza y campo se dibujan en el sombreador del suelo; el paso de un verso a otro lo interpola la GPU (cada instancia guarda origen, destino y retraso). El plano del verso y la población entera se arman en un worker. La búsqueda por palabra corre en otro worker.
- Planetas y ciudad se precompilan sin detener la página y no se dibujan hasta estar listos; cada nombre se crea la primera vez que se ve y se mide con un lienzo, sin acomodar la página; las listas largas se dibujan por tandas; el DOM de etiquetas se toca solo si cambia algo; nubes y polvo se apagan al pasar junto a ellos.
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
- Poemas: [Wikisource](https://wikisource.org) en español, inglés, francés, portugués, italiano, alemán, ruso y chino. Cada poema guarda el enlace permanente a la revisión leída. Solo autores muertos en 1925 o antes (fecha de [Wikidata](https://www.wikidata.org), propiedad P570). Detalle en `datos/CORPUS.md`.

### Traducciones, biografías y retratos
- Traducciones, títulos, resúmenes y biografías: hechos con IA (Claude, de Anthropic), sin revisión de un especialista. No se copió ninguna traducción publicada.
- Datos de las biografías: [Wikipedia](https://www.wikipedia.org) en español e inglés (CC BY-SA 4.0; se usaron los hechos, no el texto) y [Wikidata](https://www.wikidata.org) (CC0).
- Retratos: [Wikimedia Commons](https://commons.wikimedia.org), solo los marcados como dominio público; crédito de cada uno en `datos/idiomas/retratos.json` y en la ficha del autor.
- Pinyin: [pypinyin](https://github.com/mozillazg/python-pinyin) (MIT) y [OpenCC](https://github.com/yichen0831/opencc-python) (Apache 2.0). Retratos recortados con [Pillow](https://python-pillow.org) (MIT-CMU).

### Modelo y cálculo
- [BAAI/bge-m3](https://huggingface.co/BAAI/bge-m3), licencia MIT, corrido en local con [sentence-transformers](https://github.com/UKPLab/sentence-transformers) (Apache 2.0) y [PyTorch](https://pytorch.org) (BSD).
- [scikit-learn](https://scikit-learn.org) (BSD 3), [NumPy](https://numpy.org) (BSD).
- Capturas y pruebas: [puppeteer-core](https://pptr.dev) (Apache 2.0) con Microsoft Edge del sistema y [axe-core](https://github.com/dequelabs/axe-core) (MPL 2.0) para la accesibilidad, [Lighthouse](https://github.com/GoogleChrome/lighthouse) (Apache 2.0) para la carga; solo para la revisión, no van en la página.
- Viajes de cámara: camino óptimo de zoom y desplazamiento de Van Wijk y Nuij (2003), programado en `src/motor/escena.ts`.

### Página
- [Angular](https://angular.dev) (MIT) y [Three.js](https://threejs.org) (MIT). Sin bibliotecas nuevas para la galaxia por zoom: mallas instanciadas, sombreadores y lienzo 2D son de Three.js y del navegador.
- Letras (SIL Open Font License, archivos `public/fuentes/OFL-*.txt`): Cormorant Garamond, IBM Plex Mono (vía [Fontsource](https://fontsource.org)) y Alegreya Sans, en latino y cirílico. El chino usa la letra del sistema.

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
