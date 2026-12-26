# Calificación (2026-12-26, versión para Pages: Calíope, tres galaxias, 382 autores)

Sin nota de gusto nueva: la última ronda de jueces a ciegas sobre la Pintada dio 80 y 79 contra 58 de la publicada, antes del nombre, el logo y los arreglos de celular. Falta un juez nuevo.

| Medida, celular 4x | Publicada | Esta |
|---|---|---|
| Galaxia, tres rondas | 52.9, 52.1, 59.3 | 50.1, 42.5, 53.5 |
| Sector | 55.9, 60.2, 60.2 | 58.7, 50.8, 59.7 |
| Planeta | 49.9, 59.4, 59.8 | 54.8, 53.9, 59.7 |
| Ciudad | 60.2, 60.3, 60.3 | 60.2, 59.4, 59.9 |
| Viaje | 49.4, 57.4, 55.6 | 51.3, 57.1, 55.3 |
| Tarea más larga del viaje | 300, 50, 84 ms | 118, 72, 68 ms |
| Lighthouse, cinco corridas | 100, 99, 98, 100, 100 | 99, 100, 98, 99, 87 |
| Bloqueo al arrancar | 66, 102, 155, 76, 61 ms | 47, 43, 76, 74, 487 ms |

El equipo estaba ocupado entre 23 y 81 % durante las rondas. Pruebas: 162 de 162; Chromium y WebKit, 7 de 7 casos cada uno; Firefox no se pudo abrir en este equipo.

**Peor que lo publicado:** la galaxia pierde unos 3 cuadros por segundo y el planeta unos 5, con 130 autores más; y en una de cinco cargas queda un bloqueo al arrancar.

# Entrega anterior: `aspecto` (2026-12-23)

**Nota A (medida): 95 de 100. Nota B (gusto): 84 de 100, por debajo de la meta de 90.** Dos rondas con jueces nuevos de solo lectura: 83 y 84.

## Esta entrega contra lo publicado (`idiomas`)

Mismo equipo, alternadas, celular con procesador 4x más lento. OneDrive sincronizaba durante parte de la tanda, así que las cifras absolutas son bajas en las dos.

| Medida | Publicada | `aspecto` |
|---|---|---|
| Lighthouse celular, cuatro corridas | 98, 99, 99, 99 | 100, 99, 99, 97 |
| LCP (mediana) | 1.41 s | 1.39 s |
| Bloqueo (mediana) | 109 ms | 66 ms |
| Galaxia, fps (tres corridas) | 53.6, 51.1, 51.5 | 53.8, 54.1, 54.2 |
| Sector | 60.2, 59.8, 60.1 | 59.4, 59.8, 58.8 |
| Planeta | 60.2, 58.3, 60.2 | 56.6, 57.8, 55.4 |
| Ciudad | 60.2, 60.3, 59.9 | 59.7, 60.1, 60.2 |
| Viaje | 55.1, 49, 55 | 53, 54.3, 53.4 |
| Tarea más larga del viaje | 60, 86, 55 ms | 188, 88, 96 ms |
| Pruebas, con axe | | 79 de 79 |

**Peor que lo publicado:** el planeta pierde unos 3 fps y el viaje conserva tareas de cerca de 90 ms, con una de 188. Todo pasa de 50 fps, pero no cumple «ninguna medida peor».

## Nota B por punto

| Ronda | Total | Impacto | Vivo | Hermoso | Terminado | Original | Detalle | Contenido | Legible |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 83 | 88 | 80 | 86 | 77 | 93 | 87 | 82 | 75 |
| 2 | 84 | 88 | 78 | 86 | 77 | 93 | 87 | 84 | 79 |

Corregido después de la ronda 2, sin volver a calificar: «Verso anterior» es una flecha en celular; el polvo, el cometa y el humo se compilan antes del primer viaje.

Pendiente de la ronda 2: al entrar a la ciudad el planeta queda casi quieto más de dos segundos; planetas sin nombre en celular (Darío, Goethe); rótulos lejos de su planeta en Dante y Goethe; un planeta tapado por el buscador en Goethe; el poema empieza muy abajo en la ficha de «Infierno».

# Entrega anterior: `idiomas` (2026-12-23)

**Nota A (medida): 95 de 100. Nota B (gusto): 81 de 100, por debajo de la meta de 90.** La nota B es del 2026-12-22: esta entrega no cambia el diseño y no la calificó nadie de nuevo.

## Esta entrega contra lo publicado

Las dos versiones se midieron en el mismo equipo y alternadas, celular con procesador 4x más lento. La máquina no siempre estaba sola: por eso van todas las corridas y no solo la mejor.

| Medida | Publicada | `idiomas` |
|---|---|---|
| Lighthouse celular, cinco corridas | 99, 96, 93, 100, 99 | 99, 90, 99, 96, 96 |
| Primer contenido y LCP (mediana) | 1.31 s | 1.45 s (11 % más; el tope acordado es 15 %) |
| Bloqueo (mediana) | 129 ms | 203 ms |
| Tarea más larga al arrancar, siete vueltas alternadas en dos órdenes (medianas) | 167 y 155 ms | 182 y 200 ms |
| Suma de tareas largas al arrancar | 650 y 606 ms | 593 y 648 ms |
| Fluidez: galaxia, sector, planeta, ciudad, viaje | 55.8, 60.2, 59.7, 60.3, 56.4 fps | 52.6 a 59.1, 59.7 a 60.2, 55.6 a 60.3, 60.2 a 60.4, 53.9 a 56.9 fps |
| Escritorio | Lighthouse 100, 60 fps | Lighthouse 100, 59 a 60 fps |
| Pruebas | 48 de 48 | 65 de 65, en corrida completa |
| Accesibilidad, buenas prácticas, SEO | 100, 100, 100 | 100, 100, 100 |

Lo que sube: 0.14 s de carga y unos 70 ms de bloqueo, por los nombres en español que ahora viajan al abrir. Todo queda dentro de las metas (LCP menor a 2.5 s, 50 fps o más en celular), pero no es igual que antes y se dice.

Corregido al medir: el nombre doble de un autor («Yakov Polonsky · Яков Полонский») era a veces el texto más grande de la página y, pintado tarde, contaba como una carga de 4.7 s. El nombre original va ahora en su propia caja.

# Medida anterior (2026-12-22)

## Nota A

La calculó quien construyó, con las medidas de abajo. Medido con turno (ninguna otra sesión midiendo), Edge sin ventana, GPU Intel UHD integrada, sitio construido, mediana de tres rondas en Lighthouse y fluidez. Respuesta: seis rondas. El procesador iba de 46 a 56 % de uso en celular y de 54 a 69 % en escritorio. Las tareas del arranque y de abrir autor, poema y ciudad son de la medida anterior (`c70e8e6`); ese código no cambió.

En la medida anterior bajó a 90, porque la primera búsqueda pasaba de 200 ms en tres de seis rondas. Ya se corrigió.

| Rubro | Puntos | Evidencia |
|---|---|---|
| Carga | 20 / 20 | Lighthouse celular 99 (99, 99, 98); LCP 1.31 s; bloqueo 128 ms; CLS 0.005. Escritorio 100 |
| Fluidez | 15 / 20 | Escritorio 60 fps sin tareas de más de 50 ms. Celular 4x: 54.2 a 60.3 fps, ciudad a 60.1; peor respuesta de seis rondas, 176 ms. **Falla** una de las cuatro metas: en celular quedan tareas de más de 50 ms |
| Funciona todo | 20 / 20 | 48 de 48 pruebas; consola limpia; ninguna petición fuera del sitio |
| Accesible | 15 / 15 | axe sin faltas en las 8 vistas revisadas; teclado; movimiento reducido; zoom 200 % |
| Se adapta | 15 / 15 | 360, 390, 768, 1024, 1440 y 1920 px en galaxia, planeta y ciudad |
| Orden | 10 / 10 | Pruebas y `prueba_datos.py` en verde; créditos en README; sin llaves ni emojis |

### Tareas largas en celular 4x

| Momento | Antes | Ahora |
|---|---|---|
| Galaxia | ninguna | 1, de 73 ms |
| Ciudad | ninguna al medir; una de 76 ms al entrar en 1 de 3 vueltas del perfil | ninguna al medir; hasta 63 ms al entrar en 2 de 3 vueltas |
| Viaje | 3, hasta 68 ms | ninguna |
| Arranque | 3 a 6, hasta 216 ms | 5, hasta 182 ms |
| Abrir un autor | hasta 154 ms | hasta 169 ms |
| Abrir un poema | hasta 147 ms | hasta 97 ms |

### Qué subió el arranque de 179 a 216

Casi todo fue variación entre corridas. Se compararon la versión vieja y la nueva, alternadas siete veces en el mismo equipo: la tarea más larga, 174 ms la vieja y 181 la nueva (medianas). La tarea más pesada montaba la página, abría un worker y pedía el motor 3D de una sola vez; ahora va en dos. Repetida la comparación: 160 ms la vieja, 112 la nueva.

### Resuelto: la primera búsqueda en celular

Escribir «luna» recién abierta la página tardaba 264 a 288 ms en tres de seis rondas. Ahora, 40 a 80 ms en las seis.

La causa anotada antes era falsa: la ciudad termina de compilarse a los 3 o 4 segundos, mucho antes de escribir. Lo que chocaba era la lista de resultados. Se armaba completa 140 ms después de la primera letra, justo al entrar la segunda.

Arreglo, en `src/app/buscador.ts` y `buscador.css`: la lista espera 200 ms, entra de tres en tres filas por cuadro al abrirse, y en celular ya no lleva un desenfoque que su fondo sólido tapaba. La ciudad abre en lo mismo: 1.51 s contra 1.49 (medianas de cuatro).

## Nota B

Cada ronda la calificó un subagente nuevo, de solo lectura, que no construyó nada y no leyó las notas anteriores.

| Punto | Primera tanda: 1 | 2 | 3 | Tanda nueva: 1 | 2 |
|---|---|---|---|---|---|
| **Total** | **73** | **78** | **72** | **82** | **81** |
| Impacto | | 86 | 86 | 87 | 84 |
| Vivo | | 78 | 72 | 84 | 84 |
| Hermoso | | 80 | 72 | 80 | 80 |
| Terminado | | 77 | 66 | 83 | 78 |
| Original | | 90 | 85 | 94 | 92 |
| Detalle | | 69 | 64 | 72 | 72 |
| Contenido | | 66 | 62 | 88 | 83 |

El desglose de la primera ronda no quedó guardado. La tanda nueva existe porque la ciudad es otro diseño. Entre sus dos rondas se corrigieron cinco defectos y la nota no subió: el segundo evaluador halló otros.

### Corregido después de la última ronda, sin volver a calificar

- «Un lacónito grito», errata del título en Wikisource: ahora «Un lacónico grito».
- Bécquer: Rimas I a LXXVI desde el tomo impreso de 1885, con página por rima y cotejo. Fuera las que no tienen edición impresa; dos eran falsificaciones conocidas.
- Fuera siete textos chinos que no eran poemas.
- Sectores: ya no se cruzan planetas de otros autores (era el defecto 1).
- Celular: las palabras largas se parten con guion y el verso sale grande (era el defecto 2).
- Ciudad china: los caracteres de muchos trazos eran una mancha y el verso estaba corrido a la izquierda. Ya se leen y va centrado.

### Defectos que quedan, del más grave al menos

1. Planetas de cerca por debajo de las ciudades: Inferno, Purgatorio y Paradiso casi iguales, costas pixeladas y poblaciones que aún parecen rejilla.
2. Todas las poblaciones usan la misma toma. Fuera de México y China, ninguna cultura tiene edificio propio: Pushkin y Ercilla comparten metrópoli.
3. «La suave patria» (56 versos en su primer acto) es caserío y una estrofa de 5 versos es pueblo.
4. Palabras que no coinciden: «estrella» y «ciudades» en la portada, «sector» y «poblaciones» adentro; «cabecera» en el panel y «pueblo» al entrar.
5. En celular, la portada no explica qué es.

## Sin verificar

- Celular de verdad: solo simulado.
- Lector de pantalla de verdad: solo axe.
- El movimiento: los evaluadores vieron fotos, no la página andando.
- La ciudad china y los demás cambios de esta tanda: solo los revisó quien los hizo, en capturas a 1440 y 390.
- El cotejo de Bécquer: se hizo sobre las transcripciones de Wikisource, no sobre la imagen escaneada.
- Palabras largas en inglés, francés, alemán y ruso: no se parten.
- Las 50 parejas de `revision/PAREJAS_50.md` siguen sin marcar.
