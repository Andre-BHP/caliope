# Calificación (2026-12-22)

**Nota A (medida): 90 de 100; antes, 95. Nota B (gusto): 81 de 100, por debajo de la meta de 90.**

B usó las dos rondas de la tanda nueva. Lo que se corrigió después no lo volvió a calificar nadie: el 81 se queda.

## Nota A

La calculó quien construyó, con las medidas de abajo. Medido con turno (ninguna otra sesión midiendo), Edge sin ventana, GPU Intel UHD integrada, sitio construido, mediana de tres rondas en Lighthouse y fluidez. Respuesta: seis rondas. El procesador iba de 45 a 56 % de uso en celular y de 60 a 63 % en escritorio. Se midió el código y los datos de `c70e8e6`.

Baja cinco puntos porque ahora hay seis rondas de respuesta y no una: la mitad falla. El 120 ms de antes salió de una sola ronda, así que no se sabe si la falla es nueva.

| Rubro | Puntos | Evidencia |
|---|---|---|
| Carga | 20 / 20 | Lighthouse celular 98 (98, 97, 99); LCP 1.31 s; bloqueo 142 ms; CLS 0.005. Escritorio 100 |
| Fluidez | 10 / 20 | Escritorio 60 fps sin tareas de más de 50 ms. Celular 4x: 55.0 a 60.1 fps, ciudad a 59.7. **Fallan** dos de las cuatro metas, en celular: quedan tareas de más de 50 ms, y la peor respuesta pasa de 200 ms en tres de seis rondas (264, 288 y 288) |
| Funciona todo | 20 / 20 | 48 de 48 pruebas; consola limpia; ninguna petición fuera del sitio |
| Accesible | 15 / 15 | axe sin faltas en las 8 vistas revisadas; teclado; movimiento reducido; zoom 200 % |
| Se adapta | 15 / 15 | 360, 390, 768, 1024, 1440 y 1920 px en galaxia, planeta y ciudad |
| Orden | 10 / 10 | Pruebas y `prueba_datos.py` en verde; créditos en README; sin llaves ni emojis |

### Tareas largas en celular 4x

| Momento | Antes | Ahora |
|---|---|---|
| Galaxia | ninguna | 1, de 50 ms |
| Ciudad | ninguna al medir; una de 76 ms al entrar en 1 de 3 vueltas del perfil | ninguna al medir; hasta 63 ms al entrar en 2 de 3 vueltas |
| Viaje | 3, hasta 68 ms | 2, hasta 62 ms |
| Arranque | 3 a 6, hasta 216 ms | 5, hasta 182 ms |
| Abrir un autor | hasta 154 ms | hasta 169 ms |
| Abrir un poema | hasta 147 ms | hasta 97 ms |

### Qué subió el arranque de 179 a 216

Casi todo fue variación entre corridas. Se compararon la versión vieja y la nueva, alternadas siete veces en el mismo equipo: la tarea más larga, 174 ms la vieja y 181 la nueva (medianas). La tarea más pesada montaba la página, abría un worker y pedía el motor 3D de una sola vez; ahora va en dos. Repetida la comparación: 160 ms la vieja, 112 la nueva.

### Sin resolver: la primera búsqueda en celular

Al escribir «luna» recién abierta la página, la respuesta tarda 264 a 288 ms en tres de seis rondas y 48 a 80 en las otras. En escritorio no pasa.

Causa probable, sin comprobar: `calma()` en `src/motor/escena.ts` espera 1.5 s sin toques para compilar la ciudad, y eso cae justo cuando se empieza a escribir. Arreglo por probar: que tampoco compile mientras el buscador tenga el foco.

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
