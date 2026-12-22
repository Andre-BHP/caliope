# Etapa 2: evidencia (2026-12-22)

| Encargo | Estado | Evidencia |
|---|---|---|
| Un solo estilo, Nebulosa; Atlas y Tipos archivados | Hecho | `archivo/muestras-etapa1/` |
| Zoom continuo galaxia, sector, planeta, ciudad | Hecho | prueba «Zoom continuo con la rueda, ida y vuelta» |
| Planetas más interesantes de cerca y de lejos | Hecho, falta el visto bueno de André | seis mundos, lunas, anillos; `nebulosa/` |
| Cambio de verso en worker, menos de 50 ms en celular 4x | Hecho | ciudad: 0 tareas largas en tres rondas |
| Ciudad más legible | Hecho | hasta 2,600 casas por verso, letra de trazo parejo, avenida entre renglones |
| Búsqueda, camino de luz, enlace, créditos, teclado, movimiento reducido, `lang` | Hecho | `PRUEBAS.json`, 48 de 48 |
| AA | axe sin faltas en 8 vistas (automático; sin lector de pantalla real) | `PRUEBAS.json` |
| «Poemas cercanos» neutro | Hecho; las 50 parejas siguen sin marcar | `PAREJAS_50.md` |
| Leaves of Grass y Oneguin con fuente | Hecho | `datos/CORPUS.md` |
| 60 fps escritorio, 30 o más celular 4x | Cumple | tabla de abajo |
| Ninguna tarea de más de 50 ms | Cumple en escritorio tras la carga; **no cumple** en celular 4x (galaxia y viajes) | tabla de abajo |

Capturas: `nebulosa/hoja-escritorio.png` y `nebulosa/hoja-celular.png`.

## Rendimiento

Medido el 2026-12-22 con `herramientas/rendimiento.mjs`: Edge sin ventana, GPU Intel UHD integrada, sitio construido, tres rondas por equipo (mediana). El procesador iba de 60 a 63 % de uso en escritorio y de 45 a 56 % en celular. Datos completos en `revision/RENDIMIENTO.json`; las seis rondas de respuesta, en `revision/INP_RONDAS.txt` (`INP.json` guarda solo la última).

| Nivel | Escritorio 1440x900: fps / tareas de más de 50 ms | Celular 390x844, procesador 4x más lento: fps / tareas de más de 50 ms / la más larga |
|---|---|---|
| Galaxia (rueda) | 60.1 / 0 | 55.0 / 1 / 50 ms |
| Sector (rueda) | 59.8 / 0 | 60.1 / 0 / ninguna |
| Planeta (rueda) | 60.1 / 0 | 60.1 / 0 / ninguna |
| Ciudad (cambio de verso) | 60.2 / 0 | 59.7 / 0 / ninguna |
| Viaje completo ida y vuelta | 59.9 / 0 | 56.0 / 2 / 62 ms |
| Peor respuesta a un toque o tecla, seis rondas | 48 a 72 ms | 104, 120 y 120 ms en tres; **264, 288 y 288 ms** en las otras tres |
| Lighthouse, rendimiento | 100 | 98 (LCP 1.31 s, bloqueo 142 ms, CLS 0.005) |

Lo que no cumple, todo en celular 4x:
- «Ninguna tarea de más de 50 ms» falla al viajar entre niveles (hasta 62 ms), al arrancar (hasta 182 ms) y al abrir un autor (hasta 169 ms) o un poema (hasta 97 ms).
- «Respuesta de menos de 200 ms» falla en tres de seis rondas, siempre al escribir la primera búsqueda. Sin resolver; detalle en `CALIFICACION.md`.

## Pendiente

- Celular 4x: la primera búsqueda tarda hasta 288 ms en responder, una de cada dos rondas; arranque con tareas de hasta 182 ms; abrir autor, hasta 169 ms.
- Defectos de diseño que quedan: `CALIFICACION.md`.
- Probar en un celular de verdad: aquí solo se simuló.
- André: marcar `PAREJAS_50.md`.
- Una errata de Wikisource en Leaves («it 1s») se dejó tal cual. Emily Dickinson no está: ningún poema utilizable.
