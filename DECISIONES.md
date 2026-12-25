# Decisiones tomadas sin André

Cada una se puede revertir. Fecha: 22 de diciembre de 2026.

| Decisión | Por qué | Cómo revertirla |
|---|---|---|
| Nombre provisional: **Cien años luz** | Todos los autores murieron en 1925 o antes: su luz tardó al menos cien años en llegar a ser de todos. Es la primera propuesta de `revision/NOMBRES.md` | Cambiar el `h1` de `src/app/app.html`, el `title` de `src/index.html`, la etiqueta del lienzo en `src/motor/escena.ts` y el título del `README.md` |
| Texto neutral para los poemas cercanos («Poemas cercanos») | Las 50 parejas de `revision/PAREJAS_50.md` siguen sin marcar: no se promete que el parecido sea bueno | Cambiar el título de la sección en `src/app/app.html` |
| El motor 3D baja aparte y la página se ve antes | En celular lento la página se detenía hasta un segundo al abrir | `git revert` del commit «motor aparte, arranque por pasos» |
| Lighthouse como herramienta de desarrollo (Apache-2.0) | Para medir la nota A | `npm uninstall lighthouse` y borrar `herramientas/lighthouse.mjs` |
| Publicación preparada, sin ejecutar | Crear páginas públicas espera a André | Borrar `herramientas/publicar.ps1` y `.github/workflows/pages.yml` |
| Nombres de la portada rotan en cada visita, con autores mexicanos primero | Que no salgan siempre los mismos ni solo europeos | Quitar `turno()` en `src/app/app.ts` y usar el número de poemas |
| Ciudad, tercera versión: nueve siluetas de edificio, calles con banqueta, plaza con kiosco o pozo, iglesia, árboles, faroles y campo. Caserío, pueblo, ciudad y metrópoli tienen traza, altura y suelo propios | Se repetía la misma casa en hileras y las calles parecían cuadrícula | `git revert` de «Ciudad nueva: urbe con calles…». Tamaños y trazas en `src/motor/urbe.ts` (`TRAZAS`) |
| Arquitectura según el autor: mexicana (muros de color, parroquia con cúpula, papel picado, jacarandas y magueyes), china (pagoda) y europea para el resto | André pidió pueblos mexicanos con carácter. Es ambientación: no reproduce un lugar real | En `entrarCiudad` de `src/motor/escena.ts`, pasar siempre `'eu'` |
| Las letras del verso se forman con Alegreya Sans, no con Cormorant | Sus trazos parejos dejan lugar a casas enteras y se leen en 390 px | `src/motor/plano.ts` y la lista de fuentes de `obrero()` en `src/motor/ciudad.ts` |
| En un poema de 60 versos o más sin partes, la primera estrofa es un pueblo y las demás caseríos | Casi todos los poemas mexicanos van por estrofas cortas: nunca salía un pueblo | `cabecera` en `ciudadesDe()`, `src/app/app.ts` |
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
| El nombre legible del autor va siempre primero, también leyendo en «Original» | André: «me meto a un artista chino solo viene todo en chino hasta el nombre del autor y no entiendo nada» | `letrero` y `autor` en `src/app/lengua.ts` |
| Con «Original» los botones y las biografías quedan en español | Es la lengua de la página; solo los poemas cambian | `ui` en `src/app/lengua.ts` |
| Las traducciones se muestran primero solas; «Los dos» se recuerda para el siguiente poema | Quien entra a un poema chino quiere entenderlo; el original queda a un toque | `vista` en `src/app/app.ts` |
| Seis fechas de Wikidata corregidas con Wikipedia: Quevedo, Molina, Reina, Marot, Crawford y Ercilla | No coincidían; Quevedo aparecía nacido en 1584 | `VIDAS` en `herramientas/preparar_corpus.py` |
| José María Heredia y Gómez de Avellaneda cuentan como de Cuba; Wilde, de Irlanda; Bello, de Venezuela | Wikidata daba el Estado de su época. Se puede cambiar | `PAISES` en `herramientas/preparar_corpus.py` |
| 329 poemas traducidos enteros; quedan unos 1,500 | Se empezó por lo que nadie podía leer (chino y ruso) y por el poema con que abre cada autor. Los demás dicen «Todavía sin traducción» | Agregar bloques en `datos/idiomas/fuente/` y correr `herramientas/traducciones.py` |
| Las traducciones se revisaron contra el original solo en parte | Un revisor de solo lectura cotejó 20 poemas chinos: 11 sin error, 9 con alguno (6 claros). Se corrigieron y se releyeron los otros 118, con 12 arreglos más. El ruso y las otras lenguas solo los releyó quien los tradujo. Hace falta un especialista | No aplica |
| De 40 biografías cotejadas al azar, 25 salieron limpias y 15 con algún error, casi todos leves | Se corrigieron las 15. En las otras 212 solo se cotejaron por programa las edades y las fechas | Corregir en `datos/idiomas/fichas/` |
| Cinco retratos se quitaron a mano: Mera, Lu You, Carlos de Orleans, Daley y He Zhizhang | No eran su retrato o no se le veía la cara | `NO_SIRVEN` en `herramientas/retratos.py` |
| «Non sum qualis eram…» de Dowson lleva título en español y en inglés | Es un verso de Horacio en latín: nadie sabría qué dice | `datos/idiomas/titulos.tsv` |
| Rimbaud y Laforgue no tienen poema de entrada traducido | De Rimbaud solo hay «Poison perdu», de autoría discutida; de Laforgue, una dedicatoria. Se cambian en la entrega de más poetas | `datos/poemas.json` |
| Nueve poemas rusos se llamaban «ДО» y ahora llevan el título de su poema | «ДО» es la marca de Wikisource para la ortografía anterior a 1918, no un título | Donde dice «ДО» en `herramientas/preparar_corpus.py` |

## Publicar

André pidió publicar el 2026-12-22. Se sube una copia limpia, no la historia local: un commit por entrega, con el correo privado de GitHub y sin `ENCARGO.md`. El mismo comando sirve para la primera vez y para cada cambio:

```powershell
powershell -ExecutionPolicy Bypass -File herramientas/publicar.ps1 -Mensaje "Que cambio"
```

Con `-Ensayo` prepara y revisa la copia sin tocar GitHub. Repositorio y dirección: `caliope` (antes `cien-anos-luz`, cambiado el 2026-12-24).
