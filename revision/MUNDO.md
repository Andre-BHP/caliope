# El mundo que faltaba (rama `mundo-1`, 2026-12-26)

## Por región

| Región | Autores antes | Autores ahora | Poemas antes | Poemas ahora |
|---|---|---|---|---|
| África | 4 | 37 | 10 | 62 |
| Oceanía | 7 | 43 | 42 | 112 |
| Asia | 138 | 162 | 450 | 475 |
| América | 69 | 73 | 528 | 546 |
| Europa | 164 | 192 | 1,151 | 1,192 |
| Total | 382 | 507 | 2,181 | 2,387 |

Lenguas: de 14 a 50. Nueve de los 37 africanos son antiguos, de Egipto, Libia y Túnez, y escribieron en griego o latín; sin ellos África tiene 28. El número 37 es Cavafis, griego de Alejandría.

## Pruebas y medidas

200 de 200 pruebas (Edge, escritorio y celular, español e inglés, axe sin faltas); trece son nuevas y miran que cada letra nueva cargue la suya y se lea en su lado. `prueba_datos.py` en verde. No se probó en Firefox ni en un celular de verdad.

Contra la versión de 382 autores y 2,181 poemas (commit público 0734690, publicada hasta las 19:45 de ese día), alternadas el 2026-12-26, celular con el procesador 4 veces más lento:

| Medida | 382 autores | 507 autores |
|---|---|---|
| Lighthouse, rendimiento (tres corridas) | 73, 78, 94 | 97, 84, 73 |
| Lighthouse, tiempo de bloqueo | 1403, 856, 225 ms | 72, 551, 1326 ms |
| Primera pintura grande, mediana | 1.44 s | 1.45 s |
| Mayor bloqueo al arrancar, mediana de siete | 195 ms | 156 ms |
| Peor de las siete | 279 ms | 1348 ms (una; las otras seis, de 139 a 161) |
| Suma de bloqueos al arrancar, mediana | 1047 ms | 1166 ms |
| Mayor bloqueo al abrir autor | 163 ms | 156 ms |
| Mayor bloqueo al abrir poema | 200 ms | 212 ms |
| Mayor bloqueo al entrar a la ciudad | 64 ms | 62 ms |
| Galaxia, cuadros por segundo (tres rondas) | 49.2, 47.0, 50.2 | 47.9, 50.4, 51.0 |
| Planeta | 55.7, 55.1, 58.6 | 54.5, 57.5, 55.2 |
| Ciudad | 60.3, 59.7, 60.2 | 60.2, 60.1, 60.4 |
| Viaje | 52.3, 51.9, 51.4 | 51.7, 53.4, 50.0 |

Lectura: 125 autores más no la hicieron más lenta. El arranque se partió en tres tareas y la más larga bajó un quinto en la mediana, pero la suma no bajó. El tiempo de bloqueo de Lighthouse varía tanto entre corridas, en las dos versiones, que no dice cuál es mejor. El bloqueo ocasional al cargar sigue: salió uno de 1.3 s en siete cargas y no se encontró su causa.

Contra la de 454 autores (commit público 7b7502d), la que esta sustituyó; se midió después de publicar:

| Medida | 454 autores | 507 autores |
|---|---|---|
| Mayor bloqueo al arrancar, mediana de nueve | 230 ms | 163 ms |
| Peor de las nueve | 437 ms | 387 ms |
| Suma de bloqueos al arrancar, mediana | 935 ms | 864 ms |
| Mayor bloqueo al abrir autor | 145 ms | 164 ms |
| Mayor bloqueo al abrir poema | 207 ms | 191 ms |
| Mayor bloqueo al entrar a la ciudad | 74 ms | 55 ms |
| Primera pintura grande (dos rondas) | 908, 1000 ms | 972, 1056 ms |
| Galaxia, cuadros por segundo (dos rondas) | 51.7, 46.3 | 47.3, 49.8 |
| Planeta | 60.3, 54.3 | 55.4, 56.4 |
| Ciudad | 60.2, 60.2 | 58.1, 60.2 |
| Viaje | 52.7, 52.0 | 52.8, 54.4 |

Lo que salió peor: la primera pintura grande tarda unos 60 ms más (también en las tres rondas contra la de 382, de 28 a 52 ms más), y abrir autor, 19 ms más, dentro de lo que varía entre corridas.

La medida anterior, con 454 autores y sin partir el arranque: aparato lento (6x, sin tarjeta), mayor bloqueo al abrir el primer autor, de 441 a 692 ms contra 485 a 947 de la publicada. No se repitió con 507.

Recorrido de cinco minutos como visitante nuevo, sin buscador: 10 autores, 10 distintos, 5 regiones, 7 lenguas, 3 poco conocidos.

Capturas: `mundo/celular.jpg` y `mundo/escritorio.jpg`; letras nuevas en `mundo/letras-celular.jpg` y `mundo/letras-escritorio.jpg`.

## Más fluido (2026-12-26 a 2026-12-28)

Contra la versión publicada con 507 autores (commit público 042fb1b). Mismo equipo y mismo celular simulado, con el procesador 4 veces más lento:

| Medida | Publicada | Esta |
|---|---|---|
| Lighthouse, rendimiento (seis corridas, alternadas de tres en tres) | 76, 88, 97, 80, 80, 95 | 100 en las seis |
| Lighthouse, tiempo de bloqueo | 1078, 439, 130, 759, 767, 236 ms | 47, 15, 18, 4, 33, 33 ms |
| Primera pintura grande, mediana | 1.39 s | 1.40 s |
| Viaje a un autor, cuadros por segundo (tres vueltas) | 41.0 | 48.7 |
| Viaje a un autor, cuadros tarde / el peor | 15 / 267 ms | 8 / 200 ms |
| Viaje a un planeta, cuadros por segundo | 38.0 | 38.0 |
| Viaje a un planeta, el peor cuadro | 183 ms | 133 ms |
| Vuelta a la galaxia, cuadros por segundo | 51.0 | 57.3 |
| Galaxia recién llegada de vuelta, cuadros por segundo | 60.3 | 57.3 |
| Mayor bloqueo al arrancar, medianas de siete y de once cargas | 143, 212 ms | 155, 153 ms |
| El peor de esas dieciocho cargas | 389 ms | 480 ms |
| Mayor bloqueo al abrir autor | 173, 166 ms | 147, 161 ms |
| Suma de bloqueos al abrir autor | 678, 682 ms | 429, 450 ms |
| Mayor bloqueo al abrir poema | 215, 217 ms | 162, 161 ms |
| Mayor bloqueo al entrar a la ciudad | 65, 62 ms | 74, 67 ms |

Qué cambió: al entrar solo bajan las letras de los nombres que se ven (antes bajaban las de casi todas las escrituras); la cámara espera a que la hoja esté armada, hasta 0.65 s; durante el viaje los nombres se apagan juntos y vuelven al llegar.

Lo que quedó peor o igual: al volver a la galaxia, el cambio de estilo de la página cae ya con la cámara quieta y se pierden unos 4 cuadros; el viaje a un planeta tiene los mismos cuadros por segundo; entrar a la ciudad sube de 5 a 9 ms, dentro de lo que varía entre corridas. Al cargar sigue saliendo de vez en cuando un bloqueo largo; en el registro del navegador es una tarea interna de Edge, sin código de la página.

Pruebas: 206 de 206 el 2026-12-27. Después se quitó una barra maciza que salía en la hoja de los autores de Asia oriental y se corrieron solo cenefa, letras, movimiento reducido y celular: en verde. La prueba de letras falló una vez porque la visita empezó junto a un autor hebreo; ahora compara con los nombres que se ven y pasó ocho de ocho. No se probó en Firefox ni en un celular de verdad, y no se repitió la medida del aparato más lento.

También: ocho arquitecturas propias (`revision/ARQUITECTURA.md`), 34 textos sin restos de transcripción (`herramientas/erratas.py`) y un poema que era de William Cowper y estaba a nombre de Whittier, cambiado por «Barbara Frietchie».

## Vallejo, Lorca, Machado y Storni, poema por poema

Regla: libre en el país del autor, en México (murió antes de 1952) y en Estados Unidos (publicado antes de 1931). Plazos: Commons, [Perú](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Peru), [España](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Spain), [Argentina](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Argentina), [México](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Mexico).

| Autor | Poema | Edición y razón | Texto |
|---|---|---|---|
| César Vallejo | Los heraldos negros | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Los_heraldos_negros&oldid=1272894) |
| César Vallejo | Idilio muerto | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Idilio_muerto&oldid=1373512) |
| César Vallejo | A mi hermano Miguel | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=A_mi_hermano_Miguel&oldid=1639217) |
| César Vallejo | Los pasos lejanos | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Los_pasos_lejanos&oldid=1631939) |
| César Vallejo | Los dados eternos | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Los_dados_eternos&oldid=1633447) |
| César Vallejo | Espergesia | Dominio público: publicado en Los heraldos negros, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Espergesia&oldid=1636786) |
| César Vallejo | Trilce, III | Dominio público: publicado en Trilce, 1922 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Trilce/III&oldid=1294230) |
| César Vallejo | Trilce, XXVIII | Dominio público: publicado en Trilce, 1922 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Perú: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Trilce/XXVIII&oldid=1375443) |
| Federico García Lorca | Romance de la luna, luna | Dominio público: publicado en Romancero gitano, 1928 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Romance_de_la_luna%2C_luna&oldid=976767) |
| Federico García Lorca | Romance sonámbulo | Dominio público: publicado en Romancero gitano, 1928 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Romance_son%C3%A1mbulo&oldid=976817) |
| Federico García Lorca | Canción de jinete | Dominio público: publicado en Canciones, 1927 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Canci%C3%B3n_del_jinete&oldid=1199072) |
| Federico García Lorca | El lagarto está llorando | Dominio público: publicado en Canciones, 1927 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=El_lagarto_est%C3%A1_llorando&oldid=1199174) |
| Federico García Lorca | Paisaje | Dominio público: publicado en Canciones, 1927 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Paisaje_%28Lorca%2C_Canciones%29&oldid=1199142) |
| Federico García Lorca | Canción otoñal | Dominio público: publicado en Libro de poemas, 1921 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Canci%C3%B3n_oto%C3%B1al&oldid=1283068) |
| Federico García Lorca | Si mis manos pudieran deshojar | Dominio público: publicado en Libro de poemas, 1921 (Estados Unidos: antes de 1931); murió en 1936 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Si_mis_manos_pudieran_deshojar&oldid=1302672) |
| Antonio Machado | Recuerdo infantil | Dominio público: publicado en Soledades, galerías y otros poemas, 1919 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Recuerdo_infantil&oldid=1330860) |
| Antonio Machado | Anoche cuando dormía | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Anoche_cuando_dorm%C3%ADa...&oldid=1564355) |
| Antonio Machado | A un olmo seco | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=A_un_olmo_seco&oldid=1564295) |
| Antonio Machado | Retrato | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Retrato_%28Machado%29&oldid=1564235) |
| Antonio Machado | Una noche de verano | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Una_noche_de_verano&oldid=1564303) |
| Antonio Machado | Allá, en las tierras altas | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=All%C3%A1_en_las_tierras_altas&oldid=1564301) |
| Antonio Machado | Noche de verano | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Noche_de_verano_%28Machado%29&oldid=1564280) |
| Antonio Machado | Proverbios y cantares (fragmento) | Dominio público: publicado en Poesías completas, 1917 (Estados Unidos: antes de 1931); murió en 1939 (México: murió antes de 1952; España: vida más 80 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Proverbios_y_cantares_%28Campos_de_Castilla%29&oldid=1564324) |
| Alfonsina Storni | Peso ancestral | Dominio público: publicado en Irremediablemente..., 1919 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Peso_ancestral&oldid=1272196) |
| Alfonsina Storni | Hombre pequeñito | Dominio público: publicado en Irremediablemente..., 1919 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Hombre_peque%C3%B1ito...&oldid=1272181) |
| Alfonsina Storni | Alma desnuda | Dominio público: publicado en Irremediablemente..., 1919 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Alma_desnuda&oldid=1272180) |
| Alfonsina Storni | Dos palabras | Dominio público: publicado en El dulce daño, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Dos_palabras&oldid=1272560) |
| Alfonsina Storni | Cuadrados y ángulos | Dominio público: publicado en El dulce daño, 1918 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Cuadrados_y_%C3%A1ngulos&oldid=1302649) |
| Alfonsina Storni | Palabras a mi madre | Dominio público: publicado en Ocre, 1925 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Palabras_a_mi_madre&oldid=1273023) |
| Alfonsina Storni | Dolor | Dominio público: publicado en Ocre, 1925 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Dolor_%28Storni%29&oldid=1429836) |
| Alfonsina Storni | Soy | Dominio público: publicado en Ocre, 1925 (Estados Unidos: antes de 1931); murió en 1938 (México: murió antes de 1952; Argentina: vida más 70 años). Transcripción de Wikisource. | [Wikisource](https://es.wikisource.org/w/index.php?title=Soy&oldid=1273020) |

## Entraron

| Autor | Años | Lugar | Lengua | Wikipedias | Poemas |
|---|---|---|---|---|---|
| Anne Glenny Wilson | 1848-1930 | Greenvale, Nueva Zelanda | inglés | 1 | 2 |
| Mary Colborne-Veel | 1861-1923 | Christchurch, Nueva Zelanda | inglés | 1 | 2 |
| Jessie Mackay | 1864-1938 | Rakaia, Canterbury, Nueva Zelanda | inglés | 8 | 2 |
| Alfred Domett | 1811-1887 | Camberwell, Inglaterra, Nueva Zelanda | inglés | 18 | 1 |
| Hubert Church | 1857-1932 | Hobart, Tasmania, Nueva Zelanda | inglés | 1 | 2 |
| David McKee Wright | 1869-1928 | Condado de Down, Irlanda, Nueva Zelanda | inglés | 2 | 2 |
| Arthur Henry Adams | 1872-1936 | Lawrence, Nueva Zelanda | inglés | 6 | 1 |
| William Pember Reeves | 1857-1932 | Lyttelton, Nueva Zelanda | inglés | 4 | 1 |
| John Liddell Kelly | 1850-1925 | Airdrie, Escocia, Nueva Zelanda | inglés | 1 | 2 |
| Alexander Bathgate | 1845-1930 | Peebles, Escocia, Nueva Zelanda | inglés | 3 | 2 |
| Katherine Mansfield | 1888-1923 | Wellington, Nueva Zelanda | inglés | 53 | 5 |
| Henry Kendall | 1839-1882 | Yatte Yattah, Nueva Gales del Sur, Australia | inglés | 9 | 1 |
| A. B. «Banjo» Paterson | 1864-1941 | Orange, Nueva Gales del Sur, Australia | inglés | 26 | 1 |
| Ada Cambridge | 1844-1926 | Wiggenhall St Germans, Inglaterra, Australia | inglés | 11 | 3 |
| James Lister Cuthbertson | 1851-1910 | Glasgow, Escocia, Australia | inglés | 2 | 2 |
| George Essex Evans | 1863-1909 | Londres, Australia | inglés | 2 | 2 |
| Mary Hannay Foott | 1846-1918 | Glasgow, Escocia, Australia | inglés | 2 | 2 |
| John Le Gay Brereton | 1871-1933 | Sídney, Australia | inglés | 1 | 2 |
| Ethel Castilla | 1861-1937 | Kyneton, Australia | inglés | 1 | 1 |
| Agnes L. Storrie | 1864-1936 | Glenelg, Australia | inglés | 3 | 1 |
| Roderic Quinn | 1867-1949 | Surry Hills, Sídney, Australia | inglés | 1 | 1 |
| Louisa Lawson | 1848-1920 | Guntawang, Nueva Gales del Sur, Australia | inglés | 19 | 2 |
| John Shaw Neilson | 1872-1942 | Penola, Australia | inglés | 2 | 4 |
| Christopher Brennan | 1870-1932 | Sídney, Australia | inglés | 9 | 1 |
| Liliʻuokalani | 1838-1917 | Honolulu, Hawái | hawaiano | 66 | 3 |
| Kalākaua | 1836-1891 | Honolulu, Hawái | hawaiano | 41 | 3 |
| Likelike | 1851-1887 | Honolulu, Hawái | hawaiano | 12 | 3 |
| Leleiohoku II | 1855-1877 | Hawái, Hawái | hawaiano | 7 | 2 |
| Kapiʻolani | 1834-1899 | Hilo, Hawái | hawaiano | 16 | 1 |
| Ellen Wright Prendergast | 1865-1902 | Hawái, Hawái | hawaiano | 0 | 2 |
| Mary Jane Montano | 1842-1930 | Honolulu, Hawái | hawaiano | 3 | 3 |
| Mekia Kealakaʻi | 1867-1944 | Oʻahu, Hawái | hawaiano | 1 | 2 |
| Alfred Alohikea | 1884-1936 | Kauaʻi, Hawái | hawaiano | 1 | 2 |
| Lizzie Alohikea | -1939 | Hanalei, Kauaʻi, Hawái | hawaiano | 2 | 1 |
| Ibn al-Farid | 1181-1234 | El Cairo, Egipto | árabe | 25 | 1 |
| Afif al-Din al-Tilimsani | 1213-1291 | Tremecén, Argelia | árabe | 4 | 2 |
| Ibn Rashiq al-Qayrawani | 1000-1064 | Msila, Argelia | árabe | 7 | 3 |
| Al-Shabb al-Zarif | 1263-1289 | El Cairo, Egipto | árabe | 3 | 2 |
| Al-Busiri | 1212-1294 | Dalas, Beni Suef, Egipto | árabe | 20 | 1 |
| Ibn Nubata | 1287-1366 | El Cairo, Egipto | árabe | 10 | 3 |
| Ibn al-Nabih | 1164-1222 | Egipto, Egipto | árabe | 4 | 2 |
| Ali al-Husri al-Qayrawani | 1029-1095 | Cairuán, Túnez | árabe | 4 | 1 |
| José da Silva Maia Ferreira | 1827-1881 | Luanda, Angola | portugués | 1 | 3 |
| Antónia Pusich | 1805-1883 | São Nicolau, Cabo Verde | portugués | 5 | 1 |
| Auguste Lacaussade | 1815-1897 | Saint-Denis, Reunión | francés | 6 | 2 |
| C. Louis Leipoldt | 1880-1947 | Worcester, Sudáfrica | afrikáans | 10 | 2 |
| Jan F. E. Celliers | 1865-1940 | Wellington, Sudáfrica | afrikáans | 7 | 2 |
| A. G. Visser | 1878-1929 | Fraserburg, Sudáfrica | afrikáans | 6 | 1 |
| Thomas Pringle | 1789-1834 | Kelso, Escocia, Sudáfrica | inglés | 7 | 1 |
| John Fairbairn | 1794-1864 | Legerwood, Escocia, Sudáfrica | inglés | 3 | 1 |
| W. C. Scully | 1855-1943 | Dublín, Sudáfrica | inglés | 1 | 3 |
| E. B. Watermeyer | 1824-1867 | Colonia del Cabo, Sudáfrica | inglés | 2 | 1 |
| Fumo Liyongo | s. XIII-XVII | Isla de Pate, Kenia | suajili | 6 | 1 |
| Sayyid Abdallah bin Ali bin Nasir | s. XVIII-XIX | Isla de Pate, Kenia | suajili | 0 | 2 |
| Enoch Sontonga | 1873-1905 | Uitenhage, Sudáfrica | xhosa | 28 | 1 |
| S. E. K. Mqhayi | 1875-1945 | Gqumahashe, valle del Thyume, Sudáfrica | xhosa | 9 | 1 |
| Fanny Howie (Te Rangi Pai) | 1868-1916 | Tokomaru Bay, Nueva Zelanda | maorí | 4 | 1 |
| Paraire Tomoana | 1874-1946 | Hastings, Nueva Zelanda | maorí | 5 | 2 |
| César Vallejo | 1892-1938 | Santiago de Chuco, Perú | español | 55 | 8 |
| Federico García Lorca | 1898-1936 | Fuente Vaqueros, España | español | 110 | 7 |
| Antonio Machado | 1875-1939 | Sevilla, España | español | 55 | 8 |
| Alfonsina Storni | 1892-1938 | Sala Capriasca, Argentina | español | 46 | 8 |
| Calímaco de Cirene | s. III a. C. | Cirene, Libia | griego antiguo | 52 | 2 |
| Páladas | s. IV | Alejandría, Egipto | griego antiguo | 15 | 3 |
| Claudio Ptolomeo | s. II | lugar desconocido, Egipto | griego antiguo | 122 | 1 |
| Apolonio de Rodas | s. III a. C. | lugar en duda, Egipto | griego antiguo | 52 | 1 |
| Nono de Panópolis | s. V | Panópolis, Egipto | griego antiguo | 35 | 1 |
| Trifiodoro | s. III | Panópolis, Egipto | griego antiguo | 15 | 1 |
| Claudiano | 370-404 | Alejandría, Egipto | latín | 42 | 1 |
| Nemesiano | s. III | Cartago, Túnez | latín | 19 | 1 |
| Draconcio | 455-505 | Cartago, Túnez | latín | 17 | 1 |
| Ahmed Shawqi | 1868-1932 | El Cairo, Egipto | árabe | 35 | 1 |
| Hồ Xuân Hương | 1772-1822 | lugar en duda, Vietnam | vietnamita | 19 | 1 |
| Nguyễn Khuyến | 1835-1909 | Ý Yên, Vietnam | vietnamita | 3 | 1 |
| Trần Tế Xương | 1870-1907 | Nam Định, Vietnam | vietnamita | 2 | 1 |
| Bà Huyện Thanh Quan | 1805-1848 | Hanói, Vietnam | vietnamita | 4 | 1 |
| Tản Đà | 1889-1939 | Hanói, Vietnam | vietnamita | 5 | 1 |
| Nguyễn Du | 1766-1820 | Hà Tĩnh, Vietnam | vietnamita | 32 | 1 |
| Chŏng Mongju | 1337-1392 | Pohang, Corea | coreano | 22 | 1 |
| Hwang Jini | s. XVI | Kaesong, Corea | coreano | 29 | 1 |
| Kim Sowol | 1902-1934 | Kusong, Corea | coreano | 17 | 2 |
| Han Yong-un | 1879-1944 | Chungcheong del Sur, Corea | coreano | 15 | 1 |
| Ono no Komachi | 825-900 | lugar desconocido, Japón | japonés | 34 | 1 |
| Matsuo Bashō | 1644-1694 | Ueno, en Iga, Japón | japonés | 172 | 1 |
| Takuboku Ishikawa | 1886-1912 | Morioka, Japón | japonés | 27 | 1 |
| Tōson Shimazaki | 1872-1943 | Magome, Japón | japonés | 22 | 1 |
| Andal | s. VIII | Srivilliputhur, India | tamil | 23 | 1 |
| Avvaiyar | s. XII | lugar desconocido, India | tamil | 3 | 1 |
| Bhartrihari | s. V-VI | Ujjain, India | sánscrito | 32 | 1 |
| Rabindranath Tagore | 1861-1941 | Calcuta, India | bengalí | 171 | 1 |
| Ghalib | 1797-1869 | Agra, India | urdu | 68 | 1 |
| Toru Dutt | 1856-1877 | Calcuta, India | inglés | 19 | 1 |
| Sarojini Naidu | 1879-1949 | Hyderabad, India | inglés | 58 | 1 |
| Pauline Johnson | 1861-1913 | Seis Naciones, Ontario, Canadá | inglés | 18 | 1 |
| Raja Ali Haji | 1808-1873 | isla de Penyengat, Indonesia | malayo | 11 | 1 |
| Francisco Balagtas | 1788-1862 | Bigaa, Bulacán, Filipinas | tagalo | 20 | 1 |
| Anónimo (Cantares mexicanos) | s. XVI | Valle de México, México | náhuatl | 5 | 1 |
| Yehudá Haleví | 1075-1141 | Tudela, España | hebreo | 39 | 1 |
| Jaim Najman Biálik | 1873-1934 | Ivnytsia, Ucrania | hebreo | 32 | 1 |
| Salomón ibn Gabirol | 1021-1058 | Málaga, España | hebreo | 46 | 1 |
| Morris Rosenfeld | 1862-1923 | Stare Boksze, Polonia | yidis | 11 | 1 |
| Constantino Cavafis | 1863-1933 | Alejandría, Egipto | griego moderno | 57 | 2 |
| Dionisio Solomós | 1798-1857 | Zante, Grecia | griego moderno | 33 | 1 |
| Adam Mickiewicz | 1798-1855 | Zaosie, hoy Bielorrusia, Polonia | polaco | 93 | 1 |
| Juliusz Słowacki | 1809-1849 | Kremenets, hoy Ucrania, Polonia | polaco | 47 | 1 |
| Maria Konopnicka | 1842-1910 | Suwałki, Polonia | polaco | 45 | 1 |
| Sándor Petőfi | 1823-1849 | Kiskőrös, Hungría | húngaro | 69 | 1 |
| Mihai Eminescu | 1850-1889 | Botoșani, Rumania | rumano | 69 | 1 |
| Hristo Botev | 1848-1876 | Kalofer, Bulgaria | búlgaro | 41 | 1 |
| Tarás Shevchenko | 1814-1861 | Moryntsi, Ucrania | ucraniano | 111 | 1 |
| Lesia Ukrainka | 1871-1913 | Zviáhel, Ucrania | ucraniano | 82 | 1 |
| France Prešeren | 1800-1849 | Vrba, Eslovenia | esloveno | 67 | 1 |
| Vladislav Petković Dis | 1880-1917 | Zablaće, Serbia | serbio | 10 | 1 |
| Vítězslav Hálek | 1835-1874 | Dolínek, Chequia | checo | 16 | 1 |
| Edith Södergran | 1892-1923 | San Petersburgo, Finlandia | sueco | 39 | 1 |
| Gustaf Fröding | 1860-1911 | Alster, Värmland, Suecia | sueco | 25 | 1 |
| Henrik Wergeland | 1808-1845 | Kristiansand, Noruega | noruego | 37 | 1 |
| Sigbjørn Obstfelder | 1866-1900 | Stavanger, Noruega | noruego | 22 | 1 |
| Jens Peter Jacobsen | 1847-1885 | Thisted, Dinamarca | danés | 35 | 1 |
| Rósa Guðmundsdóttir | 1795-1855 | Ásgerðarstaðir, Islandia | islandés | 5 | 1 |
| Jónas Hallgrímsson | 1807-1845 | valle de Öxnadalur, Islandia | islandés | 24 | 1 |
| Lydia Koidula | 1843-1886 | Vändra, Estonia | estonio | 48 | 1 |
| Maironis | 1862-1932 | Pasandravys, Lituania | lituano | 23 | 1 |
| Eino Leino | 1878-1926 | Paltamo, Finlandia | finés | 47 | 1 |
| Kabir | s. XV | Benarés, India | hindi | 70 | 1 |

## No entraron

| Autor | Años | Lugar | Motivo |
|---|---|---|---|
| Jennings Carmichael | 1867-1904 | Australia | Wikisource solo trae un poema largo suyo, sin traducir todavía |
| Lunalilo | 1835-1874 | Hawái | la canción que se le da, «ʻAlekoki», también se le da a Kalākaua |
| Kamehameha II | 1797-1824 | Hawái | el único canto que trae Wikisource se le atribuye por tradición, sin edición |
| Kekupuohi | 1729-1782 | Hawái | fechas y atribución dudosas |
| Matthew Kāne | 1871-1920 | Hawái | hay dos canciones; no se encontró una fuente para su vida |
| Lot Kauwē | 1876-1922 | Hawái | hay dos canciones; no se encontró una fuente para su vida |
| William Joseph Coelho | 1870-1924 | Hawái | hay dos canciones; no se encontró una fuente para su vida |
| Joseph Kapaeau ʻAeʻa | ?-1911 | Hawái | hay una canción; no se encontró una fuente para su vida |
| Dora Wilcox | 1873-1953 | Nueva Zelanda | murió en 1953; en México sigue protegida |
| Mary Gilmore | 1865-1962 | Australia | murió en 1962; sigue protegida en México y en Australia |
| Hafez Ibrahim | 1871-1932 | Egipto | murió en 1932; falta probar, poema por poema, la edición anterior a 1931 |
| Mostafa Saadeq al-Rafei | 1880-1937 | Egipto | falta comprobar cada poema en su Diwan de 1903-1906 |
| Abu al-Qasim al-Shabbi | 1909-1934 | Túnez | su libro es póstumo (1955); falta probar la revista donde salió cada poema |
| Al-Tijani Yusuf Bashir | 1912-1937 | Sudán | su libro se publicó en 1942; en Estados Unidos sigue protegido |
| Tamim ibn al-Muizz | s. X | Túnez y Egipto | Wikisource no trae poemas suyos con texto usable |
| Abdullahi dan Fodio | 1766-1828 | Nigeria | no se encontró un texto libre con edición |
| Nana Asma'u | 1793-1864 | Nigeria | los textos localizados están en ediciones modernas protegidas |
| Mwana Kupona | ?-c. 1860 | Kenia | no se encontró una transcripción libre con edición |
| Muyaka bin Haji | s. XVIII-XIX | Kenia | la edición localizada es de 1940 |
| Mzee bin Ali bin Kidogo | s. XIX | Tanzania | poema de 1898 que celebra una campaña colonial alemana; pide una nota histórica antes de mostrarse |
| Mohammed Abdullah Hassan | 1856-1920 | Somalia | tradición oral; las transcripciones localizadas son modernas |
| Eugène Marais | 1871-1936 | Sudáfrica | «Winternag» es de 1905, pero no se encontró una transcripción con edición citada |
| C. J. Langenhoven | 1873-1932 | Sudáfrica | el único texto localizado es «Die Stem», himno del apartheid; lo decide André |
| Totius | 1877-1953 | Sudáfrica | murió en 1953; en México sigue protegido |
| Arthur Shearly Cripps | 1869-1952 | Zimbabue | murió en 1952; en México sigue protegido |
| Francis Carey Slater | 1876-1958 | Sudáfrica | murió en 1958; sigue protegido |
| William Rodger Thomson | ? | Sudáfrica | hay poemas en la antología de 1907; no se encontró una fuente para su vida |
| Amy Sutherland | ? | Sudáfrica | hay un poema en la antología de 1907; no se encontró una fuente para su vida |
| Cullen Gouldsbury | 1881-1916 | Zambia y Zimbabue | no se encontró una fuente para su vida |
| Alda Lara | 1930-1962 | Angola | murió en 1962; sigue protegida |
| Costa Alegre | 1864-1890 | Santo Tomé y Príncipe | Wikisource no trae sus Versos |
| Cordeiro da Matta | s. XIX | Angola | no se encontró una transcripción libre con edición |
| Eugénio Tavares | 1867-1930 | Cabo Verde | sus mornas se editaron en 1932; falta probar una edición anterior |
| Rui de Noronha | 1909-1943 | Mozambique | sus Sonetos son póstumos, de 1943 |
| Jean-Joseph Rabearivelo | 1901-1937 | Madagascar | sus primeros libros son anteriores a 1931, pero no se encontró una transcripción |
| Te Kooti | 1832-1893 | Nueva Zelanda | canto ligado a una iglesia maorí viva; hay que preguntar antes |
| Mihi-ki-te-kapua | ?-c. 1872 | Nueva Zelanda | canto de un iwi concreto; en duda, fuera hasta tener permiso o una edición que lo aclare |
| Rangiamoa | s. XIX | Nueva Zelanda | lamento de un iwi concreto; en duda, fuera hasta tener permiso o una edición que lo aclare |
| Pablo Neruda | 1904-1973 | Chile | murió en 1973; sigue protegido en Chile hasta fines de 2043 y en México hasta fines de 2073. Tiene su estrella, sin versos |
| Luxorio | s. VI | Túnez | el texto de Wikisource sigue la edición crítica de Rosenblum, 1961 |
| Coripo | s. VI | Túnez | el texto de Wikisource sigue la edición crítica de Diggle y Goodyear, 1970 |
| Terenciano Mauro | s. II-III | África romana | no se sabe en qué lugar de África nació |
| Juliano de Egipto | s. VI | Egipto | la transcripción de Wikisource tiene erratas |
| Keshavsut | 1866-1905 | India | la transcripción de Wikisource no dice de qué edición sale |
| Rachel Bluwstein | 1890-1931 | Israel | la fuente no da el año de publicación, y murió en 1931 |
| Yosano Akiko | 1878-1942 | Japón | no se halló el poema transcrito con su edición |
| Mirabai | s. XVI | India | solo se hallaron versos sueltos dentro de otros libros |
| Nezahualcóyotl | 1402-1472 | México | no hay prueba de que los cantos que llevan su nombre sean suyos; entra un canto anónimo |
| Anónimo quechua |  | Perú | no se halló texto libre con edición y enlace fijo |
