# De dónde sale la arquitectura de cada población

Es ambientación: ninguna población reproduce un lugar ni dice que el poema ocurra ahí. Cada una toma la forma general de edificios que existen, dibujada con pocas piezas propias. No se copiaron modelos, planos ni imágenes.

Quién decide qué se ve:

- **Cultura** (26): país y lengua del autor. `src/motor/culturas.ts`.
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
| Japón | Pagoda de madera de tres pisos, con aleros volados | La de cinco pisos de Hōryū-ji, con torii. El santuario y el templo convivieron hasta la separación legal de 1868 | [Hōryū-ji](https://en.wikipedia.org/wiki/H%C5%8Dry%C5%AB-ji), [torii](https://en.wikipedia.org/wiki/Torii), [sincretismo](https://en.wikipedia.org/wiki/Shinbutsu-sh%C5%ABg%C5%8D) |
| Corea | Puerta de muralla con un pabellón | Sungnyemun, Seúl, 1398: arco de piedra y pabellón de dos techos | [Namdaemun](https://en.wikipedia.org/wiki/Namdaemun) |
| Vietnam | Torre octogonal de cuatro pisos | Torre Phước Duyên de Thiên Mụ, Huế, 1844: octogonal, de ladrillo y siete pisos | [Thiên Mụ](https://en.wikipedia.org/wiki/Thi%C3%AAn_M%E1%BB%A5_Temple) |
| Norte de la India y Bengala | Templo de una torre curva | Kandariya Mahadeva, Khajuraho, 1025 a 1050: pórticos y torres que suben hasta la mayor | [Kandariya Mahadeva](https://en.wikipedia.org/wiki/Kandariya_Mahadeva_Temple) |
| Sur tamil | Gopuram de cuatro gradas | Gopuram de siete gradas con figuras pintadas, como los de Madurai | [Gopuram](https://en.wikipedia.org/wiki/Gopuram), [Madurai](https://en.wikipedia.org/wiki/Meenakshi_Temple) |
| Náhuatl | Basamento con un adoratorio | Templo Mayor de Tenochtitlan: dos adoratorios, de Tláloc y de Huitzilopochtli, cada uno con su escalinata | [Templo Mayor](https://en.wikipedia.org/wiki/Templo_Mayor) |
| Griego moderno | Iglesia de cruz inscrita con cúpula | Kapnikarea, Atenas, siglo XI, con campanario suelto | [Kapnikarea](https://en.wikipedia.org/wiki/Church_of_Panagia_Kapnikarea) |
| Noruega y Suecia | Iglesia de madera de techos escalonados, como la de Borgund, hacia 1200 | La misma, mayor | [Borgund](https://en.wikipedia.org/wiki/Borgund_Stave_Church) |

## Casas, calles y árboles

- **Calles**: damero en América, a escuadra en China, sin plan en Europa y Rusia.
- **Muros**: vigas a la vista en Alemania y en la Inglaterra antigua ([timber framing](https://en.wikipedia.org/wiki/Timber_framing)); troncos en la aldea rusa ([izba](https://en.wikipedia.org/wiki/Izba)); ladrillo en Inglaterra después de 1700, tras el incendio de 1666 y la [ley de reconstrucción de Londres](https://en.wikipedia.org/wiki/Rebuilding_of_London_Act_1666).
- **Casas de las ocho últimas**: [machiya](https://en.wikipedia.org/wiki/Machiya) de madera en Japón, [hanok](https://en.wikipedia.org/wiki/Hanok) en Corea, [casa tubo](https://en.wikipedia.org/wiki/Tube_house) en Vietnam (en Hanói, desde fines del siglo XIX) y tablas pintadas de [rojo de Falun](https://en.wikipedia.org/wiki/Falun_red) en Suecia y Noruega.
- **Árboles**: jacaranda y maguey en México, [ombú](https://en.wikipedia.org/wiki/Phytolacca_dioica) en la pampa, palmera en el Caribe y Brasil, ciprés en Italia y España, abedul en Rusia, bambú y ciruelo en China, coníferas en Alemania y Norteamérica.

## Licencias que se tomaron

- El exterior de ladrillo que hoy tiene la pagoda del Ganso Salvaje es de la dinastía Ming. La forma cuadrada se usa para Tang porque es la que se reconoce.
- La torre de Westminster se terminó en 1859 y aquí acompaña también a poetas ingleses que murieron antes.
- Las agujas de Colonia se terminaron en el siglo XIX; la catedral estuvo siglos inconclusa.
- La catedral de Florencia se consagró en 1436, más de un siglo después de Dante.
- Rascacielos: ninguna población los tiene hoy. El código los deja para una metrópoli estadounidense de autor muerto desde 1905, y ningún poema llega a eso.

## Sin comprobar

Las arquitecturas árabe, persa, otomana y del Cáucaso (alminar cuadrado, iván, cascada de cúpulas, iglesia de tambor), y en las ocho últimas los colores de los muros, las casas mexicas, griegas e indias y los árboles. Formas dibujadas de conocimiento general, sin fuente leída para este documento: detalles de Santa Prisca, la escalinata de Quito, la planta de los cabildos, el número de cúpulas de Vladímir, la espadaña española y los árboles sin enlace.

## Préstamos (2026-12-26)

Japón, Corea, Vietnam, India, el sur tamil, el náhuatl, Grecia, Noruega y Suecia ya tienen lo suyo. Estas lenguas todavía toman los modelos más cercanos de esta lista (`PRESTADA` en `src/motor/culturas.ts`), y no son retratos de su lugar:

| Lenguas | Toman | Por qué |
|---|---|---|
| Urdu | Persia | cúpula y patio, que llegaron con los mogoles |
| Malayo | Otomana | mezquita con cúpula y alminares |
| Hebreo de al-Ándalus | Arabia | casas de azotea |
| Polaco, checo, esloveno, húngaro, lituano, estonio, danés | Alemania | ladrillo y aguja |
| Rumano, búlgaro, serbio, ucraniano, y el hebreo de Biálik | Rusia | cúpulas ortodoxas |
| Finés e islandés | Norteamérica | casas de tabla con torre |
| Yidis de Nueva York | Norteamérica | es su ciudad |
