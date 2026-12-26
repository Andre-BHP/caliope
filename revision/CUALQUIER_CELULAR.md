# Calíope en cualquier celular (2026-12-26)

La calidad la decide lo que el aparato puede, medido mientras se mueve, nunca su modelo. Hay seis niveles; el último, «quieto», cambia los viajes por cortes y deja la imagen fija cuando nadie la toca.

Cómo se midió: Edge 390x844 y similares en este equipo (Intel UHD). «Aparato lento» es 360x740 con el procesador 6 veces más lento, 4G lenta y la gráfica por programa (SwiftShader, sin tarjeta). **Ningún teléfono real se probó aquí.** Las pruebas se repiten con `herramientas/pruebas.mjs` y `herramientas/navegadores.mjs`.

| Caso | Resultado | Dato |
|---|---|---|
| Aparato lento, galaxia Pintada | pasa | baja sola al nivel 5 en unos 9 s; quieta 60 cuadros por segundo; planeta 39, ciudad 31, regreso 48 |
| Aparato lento, galaxia Real | pasa | nivel 5 en unos 9 s; quieta 60; planeta 42, ciudad 39, regreso 52 |
| Aparato lento, galaxia Joya | pasa | nivel 5 al empezar; quieta 60; planeta 32, ciudad 24, regreso 48 |
| Aparato lento, primeros nombres a la vista | pasa | 9 a 15 s con 4G lenta, 0.8 MB |
| Aparato lento, abrir un autor por primera vez | **no pasa** | la página se detiene de 0.9 a 1.9 s; después responde bien |
| Aparato lento, cerrar la hoja | pasa | 0.33 a 0.42 s |
| Vertical 320x568, 360x640, 390x844, 412x915, 600x960, 820x1180 | pasa | galaxia, planeta y ciudad en cada una, sin desborde ni textos encimados |
| Horizontal 568x320, 640x360, 740x360, 844x390, 932x430 | pasa | galaxia, planeta y ciudad en cada una |
| Letra al 200 % (390x844, 844x390, 1440x900) | pasa | la letra crece 2.0 veces y nada se sale |
| Zoom al 200 % | pasa | sin desborde |
| Movimiento reducido | pasa | la galaxia queda quieta: dos capturas iguales |
| Sin WebGL (celular, acostado, escritorio) | pasa | lista de los 382 autores, sus poemas y la lectura completa |
| Ahorro de datos, 360x740 | pasa | Chromium y WebKit |
| Chromium | pasa | 7 de 7 casos |
| WebKit (el motor de Safari) | pasa | 7 de 7 casos; aquí corre sin tarjeta y se queda en el nivel 5 |
| Firefox | no se pudo probar aquí | el Firefox de pruebas de este equipo está dañado y no abre |
| iPhone o Android de verdad | no se pudo probar aquí | falta abrirla en teléfonos reales |
