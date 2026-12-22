# Muestras de estilo de la etapa 1

André eligió «Nebulosa» el 2026-12-20. Aquí queda lo demás, fuera de la página y del build
(Angular solo compila `src/` y solo copia `public/`):

- `src/`: el código completo de la página con las tres muestras (Nebulosa, Atlas de tinta, Tipos móviles), tal como estaba en el commit e4bd8b4.
- `fuentes/`: EB Garamond y Fraunces con sus licencias OFL, y la hoja `fuentes.css` de entonces.
- `capturas/`: capturas de Atlas y Tipos, la hoja con las tres y `MUESTRAS.md`.
- `herramientas/`: los scripts de captura y medición de tres muestras, y su última medición.

Para volver a verlas: `git worktree add ../galaxia-muestras e4bd8b4`, luego `npm ci` y `npx ng build` ahí.
