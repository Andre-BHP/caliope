# Tres estilos

Los tres están en la página y se eligen arriba a la derecha (se recuerda la elección; por omisión, Nebulosa). Cambian color, letra y textura; la galaxia, los sectores, los planetas y las ciudades son los mismos.

Para verlos en vivo: `npx ng build`, `python -m http.server 4310 -d dist/galaxia/browser` y abrir `http://127.0.0.1:4310/?estilo=nebulosa`, `?estilo=atlas` o `?estilo=tipos`. Con `&quieto=1` se apagan la deriva, el titileo y la animación de la ciudad (así se tomaron las capturas).

Capturas en `revision/vision/`, escritorio 1440x900, cuatro por estilo (la visión pide tres; se agregó el planeta abierto):
- `<estilo>-galaxia-…png`: la galaxia entera.
- `<estilo>-sector-…png`: el sector de Dante Alighieri con sus planetas (`#autor=dante-alighieri`).
- `<estilo>-planeta-…png`: el planeta Inferno con sus 34 ciudades, una por canto (`#poema=it-dante-alighier-inferno`).
- `<estilo>-ciudad-…png`: la ciudad del Canto I formando «Nel mezzo del cammin di nostra vita» (`…&ciudad=1&verso=1`).
- `hoja.png`: las doce en una sola imagen (filas: Nebulosa, Atlas, Tipos).

Propuesta para los planetas (igual en los tres estilos): tamaño por extensión, color por idioma, anillos si la obra va por partes (uno por cada 20 partes, hasta dos). La luz sale del núcleo de la galaxia: la cara que mira al centro es de día; la otra, de noche, con ventanas encendidas.

## A · Nebulosa
Luz sobre negro violáceo. Galaxia: veinte mil granos de polvo en tres brazos, bulbo cálido al centro, una nube tenue por sector del color de su idioma; cada autor es un destello cuyo color sale de su época (los más antiguos, rojizos; los cercanos a 1925, azulados). Planetas con bandas de nubes, borde luminoso y brillo especular. Ciudades: bloques violeta con ventanas ámbar en el lado de noche. Dentro de la ciudad, las letras son edificios ámbar sobre una cuadrícula violeta y el horizonte se pierde en niebla.
- Letras: Cormorant Garamond y Alegreya Sans. Panel de vidrio esmerilado.
- Cartas: `iro-013`, `iro-014`, `iro-002`, `iro-026`, `dis-013`, `dis-145`.
- Riesgo: la más esperada; la mezcla aditiva gasta más batería.

## B · Atlas de tinta
Carta celeste impresa en papel crema. Galaxia: círculos y radios punteados, los tres brazos como trazo de grabado, poemas en tinta por idioma y autores como estrellas de ocho puntas. Planetas grabados: sombra con rayado cruzado en pantalla y contorno de tinta; anillos como líneas finas. Ciudades de papel con filete y ventanas en tinta. Dentro de la ciudad, los techos de las letras van en rojo de imprenta sobre papel, con calles finas.
- Letras: EB Garamond. Panel de papel con filete interior.
- Cartas: `iro-014`, `iro-002`, `iro-026`, `dis-145`.
- Riesgo: el rayado depende del tamaño de pixel; en pantallas muy densas se ve más fino.

## C · Tipos móviles
Cada poema lejano es su letra inicial y cada autor un asterisco. Planetas con sombreado en tres tonos y contorno negro, como grabado sobre metal. Ciudades de grafito con techos color hueso y ventanas bermellón. Dentro de la ciudad, los edificios son tipos de imprenta: el verso se lee en sus caras superiores color hueso.
- Letras: Fraunces e IBM Plex Mono. Panel plano con filete bermellón.
- Cartas: `dis-121`, `iro-013`, `iro-014`, `iro-002`, `iro-026`, `dis-145`.
- Riesgo: la más literaria; de lejos las letras se vuelven ruido.

## Igual en las tres
- Una sola escena WebGL. Rendimiento medido en `revision/RENDIMIENTO.json` (ver README).
- Con `prefers-reduced-motion`: sin deriva, sin titileo, viajes sin animación y lectura simple por omisión.
- La lectura simple es texto real con `lang`; en obras largas se lee una parte a la vez. El verso de la ciudad también está escrito debajo, con `aria-live`.
