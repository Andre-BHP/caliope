# De dónde sale la arquitectura de cada población

Es ambientación: ninguna población reproduce un lugar ni dice que el poema ocurra ahí. Cada una toma la forma general de edificios que existen, dibujada con pocas piezas propias. No se copiaron modelos, planos ni imágenes.

Quién decide qué se ve:

- **Cultura** (14): país y lengua del autor. `src/motor/culturas.ts`.
- **Época**: año de muerte del autor. Antigua, antes de 1700. Media, de 1700 a 1904. Moderna, desde 1905: solo entonces hay asfalto y autos. En China, Tang es antigua y Song es media.
- **Tamaño**: versos de la población. Caserío, menos de 18. Pueblo, menos de 150. Ciudad, menos de 600. Metrópoli, desde 600. Dentro de cada clase crece verso a verso. `src/motor/mundos.ts`.
- **Aire** (nieve, mar, lava, pétalos, hora): las palabras del poema. `herramientas/climas.py` y `src/motor/ambiente.ts`.

## Edificio mayor y su referencia

| Cultura | En el caserío y el pueblo | En la ciudad y la metrópoli | Fuente consultada |
|---|---|---|---|
| México | Parroquia barroca de una torre; en el pueblo, dos torres y cúpula de azulejo, a la manera de Santa Prisca, Taxco | La misma, mayor, con kiosco y papel picado | Sin artículo comprobado; ver «Sin comprobar» |
| Andes | Iglesia encalada con portada de piedra | San Francisco, Quito: conjunto conventual frente a su plaza | [Iglesia de San Francisco (Quito)](https://es.wikipedia.org/wiki/Iglesia_de_San_Francisco_(Quito)) |
| Río de la Plata | Pulpería: rancho largo con galería y palenque | Cabildo de Buenos Aires: arcos y torre al centro | [Pulpería](https://es.wikipedia.org/wiki/Pulpería), [Cabildo](https://es.wikipedia.org/wiki/Cabildo_de_Buenos_Aires) |
| Caribe, Centroamérica y Filipinas | Iglesia de una torre | Catedral de La Habana, siglo XVIII, torres desiguales | [Catedral de La Habana](https://es.wikipedia.org/wiki/Catedral_de_La_Habana) |
| España | Iglesia con espadaña y molino | Giralda de Sevilla: alminar del siglo XII y campanario del XVI | [Giralda](https://es.wikipedia.org/wiki/Giralda) |
| Portugal | Iglesia con zócalo de azulejo | Antigua: Torre de Belém, del reinado de Manuel I. Después: Torre dos Clérigos, Oporto, siglo XVIII | [Belém](https://pt.wikipedia.org/wiki/Torre_de_Belém), [Clérigos](https://pt.wikipedia.org/wiki/Igreja_e_Torre_dos_Clérigos), [azulejo](https://en.wikipedia.org/wiki/Azulejo) |
| Brasil | Iglesia de una torre redonda | São Francisco de Assis, Ouro Preto | [São Francisco de Assis](https://pt.wikipedia.org/wiki/Igreja_de_São_Francisco_de_Assis_(Ouro_Preto)) |
| Italia | Iglesia con campanario suelto | Santa Maria del Fiore: cúpula octogonal de Brunelleschi, y campanario de Giotto | [Catedral](https://en.wikipedia.org/wiki/Florence_Cathedral), [campanario](https://en.wikipedia.org/wiki/Giotto%27s_Campanile) |
| Francia | Iglesia con aguja de pizarra | Notre-Dame de París: dos torres, rosetón y arbotantes | [Notre-Dame](https://en.wikipedia.org/wiki/Notre-Dame_de_Paris) |
| Inglaterra | Torre cuadrada con almenas | Antigua: teatro del Globe, 1599. Después: torre del reloj de Westminster, 1859 | [Globe](https://en.wikipedia.org/wiki/Globe_Theatre), [Elizabeth Tower](https://en.wikipedia.org/wiki/Big_Ben) |
| Estados Unidos, Canadá, Australia, Nueva Zelanda | Capilla de tablas con aguja y granero | Independence Hall, Filadelfia: ladrillo y torre blanca | [Independence Hall](https://en.wikipedia.org/wiki/Independence_Hall), [steeple](https://en.wikipedia.org/wiki/Steeple) |
| Lengua alemana | Torre con bulbo, como en Baviera y Austria | Catedral de Colonia: dos agujas; y casa con hastial escalonado | [Colonia](https://en.wikipedia.org/wiki/Cologne_Cathedral), [bulbo](https://en.wikipedia.org/wiki/Onion_dome), [hastial](https://en.wikipedia.org/wiki/Stepped_gable) |
| Rusia | Iglesia de madera de varias cúpulas, como la de Kizhi (1714) | Catedral blanca de cinco cúpulas, como la de Vladímir, con campanario suelto, como el de Iván el Grande (1508) | [Kizhi](https://www.nationalgeographic.com/travel/article/kizhi-pogost-world-heritage-site), [Vladímir](https://en.wikipedia.org/wiki/Dormition_Cathedral,_Vladimir), [Iván el Grande](https://en.wikipedia.org/wiki/Ivan_the_Great_Bell_Tower) |
| China | Tang: pagoda cuadrada de ladrillo, como la Gran Pagoda del Ganso Salvaje (652). Song: pagoda octogonal de madera, como la de Yingxian (1056) | La misma, de siete pisos, con pailou | [Ganso Salvaje](https://en.wikipedia.org/wiki/Giant_Wild_Goose_Pagoda), [Yingxian](https://en.wikipedia.org/wiki/Pagoda_of_Fogong_Temple), [paifang](https://en.wikipedia.org/wiki/Paifang) |

## Casas, calles y árboles

- **Calles**: damero en América, a escuadra en China, sin plan en Europa y Rusia.
- **Muros**: vigas a la vista en Alemania y en la Inglaterra antigua ([timber framing](https://en.wikipedia.org/wiki/Timber_framing)); troncos en la aldea rusa ([izba](https://en.wikipedia.org/wiki/Izba)); ladrillo en Inglaterra después de 1700, tras el incendio de 1666 y la [ley de reconstrucción de Londres](https://en.wikipedia.org/wiki/Rebuilding_of_London_Act_1666).
- **Árboles**: jacaranda y maguey en México, [ombú](https://en.wikipedia.org/wiki/Phytolacca_dioica) en la pampa, palmera en el Caribe y Brasil, ciprés en Italia y España, abedul en Rusia, bambú y ciruelo en China, coníferas en Alemania y Norteamérica.

## Licencias que se tomaron

- El exterior de ladrillo que hoy tiene la pagoda del Ganso Salvaje es de la dinastía Ming. La forma cuadrada se usa para Tang porque es la que se reconoce.
- La torre de Westminster se terminó en 1859 y aquí acompaña también a poetas ingleses que murieron antes.
- Las agujas de Colonia se terminaron en el siglo XIX; la catedral estuvo siglos inconclusa.
- La catedral de Florencia se consagró en 1436, más de un siglo después de Dante.
- Rascacielos: ninguna población los tiene hoy. El código los deja para una metrópoli estadounidense de autor muerto desde 1905, y ningún poema llega a eso.

## Sin comprobar

Formas dibujadas de conocimiento general, sin fuente leída para este documento: detalles de Santa Prisca, la escalinata de Quito, la planta de los cabildos, el número de cúpulas de Vladímir, la espadaña española y los árboles sin enlace.

## Préstamos (2026-12-26)

Las lenguas que entraron al final no tienen modelos propios. Toman los más cercanos de esta lista (`PRESTADA` en `src/motor/culturas.ts`), y no son retratos de su lugar:

| Lenguas | Toman | Por qué |
|---|---|---|
| Japonés, coreano, vietnamita | China | pagoda y techo de teja sobre madera |
| Tamil, sánscrito, hindi, bengalí, urdu, y el inglés de la India | Persia | cúpula y patio, que llegaron con los mogoles; para el sur tamil y para antes del siglo XVI no corresponde |
| Malayo | Otomana | mezquita con cúpula y alminares |
| Hebreo de al-Ándalus | Arabia | casas de azotea |
| Griego moderno | Italia | teja mediterránea |
| Polaco, checo, esloveno, húngaro, lituano, estonio, danés | Alemania | ladrillo y aguja |
| Rumano, búlgaro, serbio, ucraniano, y el hebreo de Biálik | Rusia | cúpulas ortodoxas |
| Sueco, noruego, finés, islandés | Norteamérica | casas de tabla con torre |
| Yidis de Nueva York | Norteamérica | es su ciudad |
