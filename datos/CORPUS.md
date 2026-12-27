# Corpus

2387 poemas, 507 autores, 50 idiomas, 103 países. Generado por `herramientas/preparar_corpus.py` a partir de `datos/crudo/recolectado.json`.

## Reglas que se aplicaron

- Fuente única: Wikisource en español, inglés, francés, portugués, italiano, alemán, ruso y chino. Cada poema guarda el enlace permanente a la revisión que se leyó (`fuente`).
- Dominio público: autor con fecha de muerte en Wikidata (propiedad P570) en 1925 o antes. México protege la obra durante la vida del autor más 100 años. Sin fecha, fuera.
- Solo el texto original. Se descartaron las páginas marcadas como traducción (parámetro de traductor, plantillas o leyendas de traducción). No hay traducciones en el corpus.
- Solo lo que está dentro de `<poem>` (en la página o en las páginas escaneadas que transcluye). Entre 4 y 120 versos; prosa fuera (más de 90 caracteres por línea en promedio).
- Autoría comprobada: la página está enlazada desde la del autor o su texto, su libro o su índice de escaneo nombran al autor.
- Limpieza final: fuera numerales de sección al inicio, números de página sueltos, restos de tablas y plantillas y notas editoriales entre corchetes. Si queda cualquier marca de código, el poema se descarta.
- Nombres de archivos de escaneo pegados a los versos, enlaces rotos y notas largas del editor: fuera. Los índices de libros que se colaron se descartan.
- Idioma comprobado: palabras frecuentes para las lenguas de letra latina (fuera gallego, latín y las que no correspondan a su Wikisource); escritura cirílica o china para ruso y chino.
- Chino clásico: un verso por cláusula terminada en 。！？；, como se lee en las ediciones con puntuación moderna.
- Sin repetidos: se compara el inicio de cada poema entre ediciones.
- Equilibrio: máximo 30 por autor (el encargo permite 40).
- Año del poema: solo cuando la página o su libro lo declaran (518 de 1845). Si no, queda vacío; no se adivina.

## Idiomas

El 2026-12-19 André pidió autores de todas partes del mundo. Se sumaron poetas de Filipinas, India, Australia, Nueva Zelanda, Canadá, Haití, Reunión, Bélgica y Suiza en los tres idiomas iniciales, y cinco idiomas más con su propio Wikisource: portugués (Brasil y Portugal), italiano, alemán, ruso y chino clásico (poetas Tang y Song). Todos se leen en el original; no hay traducciones de dominio público en el corpus.

### Por qué francés fue el tercer idioma

Conteos de Wikisource del 2026-12-12 (páginas de contenido): francés 729,607; alemán 658,955; italiano 227,536; portugués 39,753. Francés tiene el acervo más grande después del inglés, todos sus poetas canónicos murieron antes de 1925 y el modernismo hispano (Darío, Nervo, Gutiérrez Nájera, Casal) dialogó directamente con el simbolismo francés, lo que hace más interesante ver vecinos entre idiomas. Alemán es la segunda opción (9,966 páginas en su categoría de poemas). Náhuatl no tiene un Wikisource propio con suficiente texto de dominio público y fuente verificable.

## Por idioma

| Idioma | Poemas | Meta |
|---|---:|---:|
| español | 407 | 400 |
| inglés | 362 | 360 |
| francés | 320 | 320 |
| portugués | 171 | 170 |
| italiano | 163 | 160 |
| alemán | 170 | 170 |
| ruso | 114 | 150 |
| chino clásico | 138 | 150 |

## Poemas largos por partes

Cada parte (canto, libro) es una ciudad del planeta. No cuentan para las metas por idioma.

| Obra | Autor | Partes | Versos |
|---|---|---|---|
| [Inferno](https://it.wikisource.org/w/index.php?title=Divina_Commedia_%28Guerri%29/Inferno/Canto_I&oldid=3800130) | Dante Alighieri | 34 | 4720 |
| [Purgatorio](https://it.wikisource.org/w/index.php?title=Divina_Commedia_%28Guerri%29/Purgatorio/Canto_I&oldid=3800200) | Dante Alighieri | 33 | 4755 |
| [Paradiso](https://it.wikisource.org/w/index.php?title=Divina_Commedia_%28Guerri%29/Paradiso/Canto_I&oldid=3800166) | Dante Alighieri | 33 | 4758 |
| [Os Lusíadas](https://pt.wikisource.org/w/index.php?title=Os_Lus%C3%ADadas_%28grafia_atualizada%29/I&oldid=509045) | Luís Vaz de Camões | 10 | 8817 |
| [La Araucana, primera parte](https://es.wikisource.org/w/index.php?title=La_araucana_primera_parte/I&oldid=1300113) | Alonso de Ercilla | 15 | 9090 |
| [La Araucana, segunda parte](https://es.wikisource.org/w/index.php?title=La_araucana_segunda_parte/XVI&oldid=1306536) | Alonso de Ercilla | 14 | 7744 |
| [La Araucana, tercera parte](https://es.wikisource.org/w/index.php?title=La_araucana_tercera_parte/XXX&oldid=1306542) | Alonso de Ercilla | 8 | 4202 |
| [El Gaucho Martín Fierro](https://es.wikisource.org/w/index.php?title=El_Gaucho_Mart%C3%ADn_Fierro_%281894%29/I&oldid=1615106) | José Hernández | 13 | 2321 |
| [La vuelta de Martín Fierro](https://es.wikisource.org/w/index.php?title=La_vuelta_de_Mart%C3%ADn_Fierro_%281879%29/1&oldid=1338601) | José Hernández | 33 | 4895 |
| [Paradise Lost](https://en.wikisource.org/w/index.php?title=Paradise_Lost_%281674%29/Book_I&oldid=3753735) | John Milton | 12 | 10563 |
| [Евгений Онегин](https://ru.wikisource.org/w/index.php?title=%D0%95%D0%B2%D0%B3%D0%B5%D0%BD%D0%B8%D0%B9_%D0%9E%D0%BD%D0%B5%D0%B3%D0%B8%D0%BD_%28%D0%9F%D1%83%D1%88%D0%BA%D0%B8%D0%BD%29/%D0%9F%D0%A1%D0%A1_1977_%28%D0%A1%D0%9E%29/%D0%93%D0%BB%D0%B0%D0%B2%D0%B0_1&oldid=5059920) | Aleksandr Pushkin | 8 | 5256 |
| [Leaves of Grass](https://en.wikisource.org/w/index.php?title=Leaves_of_Grass_%281855%29/I_celebrate_myself&oldid=11581266) | Walt Whitman | 12 | 2315 |
| [La suave patria](https://es.wikisource.org/w/index.php?title=Suave_patria&oldid=1288819) | Ramón López Velarde | 4 | 154 |
| [Rimas](https://es.wikisource.org/w/index.php?title=P%C3%A1gina%3AObras_de_B%C3%A9cquer_-_Vol._3.djvu/141&oldid=1602763) | Gustavo Adolfo Bécquer | 76 | 1380 |

## Por siglo (de muerte del autor)

| Siglo | Poemas |
|---|---:|
| XV | 25 |
| XVI | 72 |
| XVII | 110 |
| XVIII | 11 |
| XIX | 920 |
| XX | 531 |

## Por país (primera nacionalidad en Wikidata)

| País | Poemas |
|---|---:|
| Francia | 260 |
| Reino Unido de Gran Bretaña e Irlanda | 151 |
| México | 132 |
| España | 116 |
| Imperio ruso | 114 |
| Brasil | 107 |
| Estados Unidos | 104 |
| dinastía Tang | 102 |
| Reino de Prusia | 63 |
| Reino de Italia | 57 |
| Reino de Inglaterra | 46 |
| Reino de Portugal | 43 |
| Australia | 41 |
| República de Florencia | 38 |
| Argentina | 36 |
| Italia | 25 |
| Ecuador | 23 |
| Canadá | 23 |
| Cuba | 22 |
| Reino de Wurtemberg | 21 |
| Colombia | 18 |
| Imperio del Brasil | 18 |
| Reino de Baviera | 18 |
| dinastía Song | 17 |
| Reino de Gran Bretaña | 16 |
| República de Venecia | 15 |
| Bélgica | 14 |
| Alemania | 13 |
| Uruguay | 12 |
| Corona de Castilla | 12 |
| Irlanda | 12 |
| Suiza | 12 |
| Ducado de Sajonia-Weimar-Eisenach | 12 |
| Imperio austrohúngaro | 12 |
| Venezuela | 10 |
| Reino de Francia | 10 |
| República de Siena | 10 |
| Estados Pontificios | 10 |
| Ducado de Holstein | 10 |
| Sacro Imperio Romano Germánico | 8 |
| dinastía Song del Norte | 8 |
| dinastía Song meridional | 7 |
| Nicaragua | 6 |
| Virreinato del Perú | 6 |
| Imperio austríaco | 6 |
| Honduras | 5 |
| Perú | 5 |
| Capitanía General de las Filipinas | 4 |
| Ducado de Wurtemberg | 4 |
| dinastía Jin del Este | 4 |
| Portugal | 3 |
| India | 1 |
| Raj británico | 1 |
| Nueva Zelanda | 1 |
| Haití | 1 |

## Por autor

| Autor | Vida | País | Idioma | Poemas |
|---|---|---|---|---:|
| [Friedrich Schiller](https://de.wikisource.org/wiki/Friedrich_Schiller) | 1759–1805 | Ducado de Wurtemberg, Ducado de Sajonia-Weimar | alemán | 4 |
| [Karoline von Günderrode](https://de.wikisource.org/wiki/Karoline_von_G%C3%BCnderrode) | 1780–1806 | Alemania | alemán | 1 |
| [Matthias Claudius](https://de.wikisource.org/wiki/Matthias_Claudius) | 1740–1815 | Ducado de Holstein | alemán | 10 |
| [Johann Wolfgang von Goethe](https://de.wikisource.org/wiki/Johann_Wolfgang_von_Goethe) | 1749–1832 | Ducado de Sajonia-Weimar-Eisenach | alemán | 12 |
| [Clemens Brentano](https://de.wikisource.org/wiki/Clemens_Brentano) | 1778–1842 | Reino de Prusia | alemán | 4 |
| [Friedrich Hölderlin](https://de.wikisource.org/wiki/Friedrich_H%C3%B6lderlin) | 1770–1843 | Reino de Wurtemberg | alemán | 12 |
| [Annette von Droste-Hülshoff](https://de.wikisource.org/wiki/Annette_von_Droste-H%C3%BClshoff) | 1797–1848 | Alemania | alemán | 4 |
| [Nikolaus Lenau](https://de.wikisource.org/wiki/Nikolaus_Lenau) | 1802–1850 | Imperio austríaco | alemán | 6 |
| [Heinrich Heine](https://de.wikisource.org/wiki/Heinrich_Heine) | 1797–1856 | Reino de Prusia, Francia | alemán | 12 |
| [Joseph von Eichendorff](https://de.wikisource.org/wiki/Joseph_von_Eichendorff) | 1788–1857 | Reino de Prusia | alemán | 12 |
| [Ludwig Uhland](https://de.wikisource.org/wiki/Ludwig_Uhland) | 1787–1862 | Reino de Wurtemberg | alemán | 2 |
| [Friedrich Rückert](https://de.wikisource.org/wiki/Friedrich_R%C3%BCckert) | 1788–1866 | Reino de Baviera | alemán | 8 |
| [Eduard Mörike](https://de.wikisource.org/wiki/Eduard_M%C3%B6rike) | 1804–1875 | Reino de Wurtemberg | alemán | 7 |
| [Theodor Storm](https://de.wikisource.org/wiki/Theodor_Storm) | 1817–1888 | Reino de Prusia, Ducado de Schleswig | alemán | 10 |
| [Gottfried Keller](https://de.wikisource.org/wiki/Gottfried_Keller) | 1819–1890 | Suiza | alemán | 1 |
| [Theodor Fontane](https://de.wikisource.org/wiki/Theodor_Fontane) | 1819–1898 | Reino de Prusia | alemán | 10 |
| [Conrad Ferdinand Meyer](https://de.wikisource.org/wiki/Conrad_Ferdinand_Meyer) | 1825–1898 | Suiza | alemán | 10 |
| [Detlev von Liliencron](https://de.wikisource.org/wiki/Detlev_von_Liliencron) | 1844–1909 | Reino de Prusia | alemán | 5 |
| [Georg Heym](https://de.wikisource.org/wiki/Georg_Heym) | 1887–1912 | Reino de Prusia | alemán | 10 |
| [Christian Morgenstern](https://de.wikisource.org/wiki/Christian_Morgenstern) | 1871–1914 | Reino de Baviera | alemán | 10 |
| [Georg Trakl](https://de.wikisource.org/wiki/Georg_Trakl) | 1887–1914 | Imperio austrohúngaro, Austria | alemán | 12 |
| [Richard Dehmel](https://de.wikisource.org/wiki/Richard_Dehmel) | 1863–1920 | Alemania | alemán | 8 |
| [William Shakespeare](https://en.wikisource.org/wiki/Author%3AWilliam_Shakespeare_%281564-1616%29) | 1564–1616 | Reino de Inglaterra | inglés | 2 |
| [John Donne](https://en.wikisource.org/wiki/Author%3AJohn_Donne) | 1572–1631 | Reino de Inglaterra | inglés | 13 |
| [Ben Jonson](https://en.wikisource.org/wiki/Author%3ABen_Jonson) | 1572–1637 | Reino de Inglaterra, Inglaterra | inglés | 12 |
| [Anne Bradstreet](https://en.wikisource.org/wiki/Author%3AAnne_Bradstreet) | 1612–1672 | Reino de Inglaterra | inglés | 6 |
| [John Milton](https://en.wikisource.org/wiki/Author%3AJohn_Milton) | 1608–1674 | Reino de Inglaterra | inglés | 11 |
| [Henry Vaughan](https://en.wikisource.org/wiki/Author%3AHenry_Vaughan) | 1621–1695 | Reino de Inglaterra | inglés | 2 |
| [Phillis Wheatley](https://en.wikisource.org/wiki/Author%3APhillis_Wheatley) | 1753–1784 | Estados Unidos | inglés | 2 |
| [John Keats](https://en.wikisource.org/wiki/Author%3AJohn_Keats) | 1795–1821 | Reino Unido de Gran Bretaña e Irlanda | inglés | 12 |
| [Percy Bysshe Shelley](https://en.wikisource.org/wiki/Author%3APercy_Bysshe_Shelley) | 1792–1822 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 7 |
| [William Blake](https://en.wikisource.org/wiki/Author%3AWilliam_Blake) | 1757–1827 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 12 |
| [Henry Louis Vivian Derozio](https://en.wikisource.org/wiki/Author%3AHenry_Louis_Vivian_Derozio) | 1809–1831 | India | inglés | 1 |
| [Walter Scott](https://en.wikisource.org/wiki/Author%3AWalter_Scott) | 1771–1832 | Reino de Gran Bretaña, Reino Unido | inglés | 4 |
| [Samuel Taylor Coleridge](https://en.wikisource.org/wiki/Author%3ASamuel_Taylor_Coleridge) | 1772–1834 | Reino de Gran Bretaña, Reino Unido de Gran Bretaña e Irlanda | inglés | 12 |
| [Felicia Hemans](https://en.wikisource.org/wiki/Author%3AFelicia_Dorothea_Hemans) | 1793–1835 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 12 |
| [Edgar Allan Poe](https://en.wikisource.org/wiki/Author%3AEdgar_Allan_Poe) | 1809–1849 | Estados Unidos | inglés | 13 |
| [William Wordsworth](https://en.wikisource.org/wiki/Author%3AWilliam_Wordsworth) | 1770–1850 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 12 |
| [Leigh Hunt](https://en.wikisource.org/wiki/Author%3AJames_Henry_Leigh_Hunt) | 1784–1859 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 2 |
| [Elizabeth Barrett Browning](https://en.wikisource.org/wiki/Author%3AElizabeth_Barrett_Browning) | 1806–1861 | Reino Unido de Gran Bretaña e Irlanda | inglés | 4 |
| [Arthur Hugh Clough](https://en.wikisource.org/wiki/Author%3AArthur_Hugh_Clough) | 1819–1861 | Reino Unido de Gran Bretaña e Irlanda | inglés | 10 |
| [John Clare](https://en.wikisource.org/wiki/Author%3AJohn_Clare) | 1793–1864 | Reino Unido de Gran Bretaña e Irlanda, Reino de Gran Bretaña | inglés | 5 |
| [Charles Harpur](https://en.wikisource.org/wiki/Author%3ACharles_Harpur) | 1813–1868 | Australia, Reino Unido de Gran Bretaña e Irlanda | inglés | 9 |
| [Adam Lindsay Gordon](https://en.wikisource.org/wiki/Author%3AAdam_Lindsay_Gordon) | 1833–1870 | Australia | inglés | 3 |
| [Michael Madhusudan Dutt](https://en.wikisource.org/wiki/Author%3AMichael_Madhusudan_Dutt) | 1824–1873 | Raj británico | inglés | 1 |
| [William Cullen Bryant](https://en.wikisource.org/wiki/Author%3AWilliam_Cullen_Bryant) | 1794–1878 | Estados Unidos | inglés | 12 |
| [Sidney Lanier](https://en.wikisource.org/wiki/Author%3ASidney_Clopton_Lanier) | 1842–1881 | Estados Unidos | inglés | 12 |
| [Henry Wadsworth Longfellow](https://en.wikisource.org/wiki/Author%3AHenry_Wadsworth_Longfellow) | 1807–1882 | Estados Unidos | inglés | 13 |
| [Dante Gabriel Rossetti](https://en.wikisource.org/wiki/Author%3ADante_Gabriel_Rossetti) | 1828–1882 | Reino Unido de Gran Bretaña e Irlanda, Reino Unido | inglés | 1 |
| [Emma Lazarus](https://en.wikisource.org/wiki/Author%3AEmma_Lazarus) | 1849–1887 | Estados Unidos | inglés | 1 |
| [Isabella Valancy Crawford](https://en.wikisource.org/wiki/Author%3AIsabella_Valancy_Crawford) | 1846–1887 | Canadá | inglés | 1 |
| [Robert Browning](https://en.wikisource.org/wiki/Author%3ARobert_Browning) | 1812–1889 | Reino Unido de Gran Bretaña e Irlanda, Reino Unido | inglés | 12 |
| [Gerard Manley Hopkins](https://en.wikisource.org/wiki/Author%3AGerard_Manley_Hopkins) | 1844–1889 | Reino Unido de Gran Bretaña e Irlanda, Reino Unido | inglés | 1 |
| [James Russell Lowell](https://en.wikisource.org/wiki/Author%3AJames_Russell_Lowell) | 1819–1891 | Estados Unidos | inglés | 10 |
| [Walt Whitman](https://en.wikisource.org/wiki/Author%3AWalt_Whitman) | 1819–1892 | Estados Unidos | inglés | 3 |
| [Alfred Tennyson](https://en.wikisource.org/wiki/Author%3AAlfred_Tennyson) | 1809–1892 | Reino Unido de Gran Bretaña e Irlanda | inglés | 13 |
| [John Greenleaf Whittier](https://en.wikisource.org/wiki/Author%3AJohn_Greenleaf_Whittier) | 1807–1892 | Estados Unidos | inglés | 1 |
| [Barcroft Boake](https://en.wikisource.org/wiki/Author%3ABarcroft_Henry_Thomas_Boake) | 1866–1892 | Australia | inglés | 6 |
| [Christina Rossetti](https://en.wikisource.org/wiki/Author%3AChristina_Georgina_Rossetti) | 1830–1894 | Reino Unido de Gran Bretaña e Irlanda | inglés | 6 |
| [Thomas Bracken](https://en.wikisource.org/wiki/Author%3AThomas_Bracken) | 1843–1898 | Nueva Zelanda, Reino Unido de Gran Bretaña e Irlanda | inglés | 1 |
| [Stephen Crane](https://en.wikisource.org/wiki/Author%3AStephen_Crane) | 1871–1900 | Estados Unidos | inglés | 13 |
| [Oscar Wilde](https://en.wikisource.org/wiki/Author%3AOscar_O%27Flahertie_Wills_Wilde) | 1854–1900 | Irlanda | inglés | 12 |
| [Ernest Dowson](https://en.wikisource.org/wiki/Author%3AErnest_Christopher_Dowson) | 1867–1900 | Reino Unido de Gran Bretaña e Irlanda | inglés | 2 |
| [Lionel Pigot Johnson](https://en.wikisource.org/wiki/Author%3ALionel_Pigot_Johnson) | 1867–1902 | Reino Unido de Gran Bretaña e Irlanda | inglés | 1 |
| [James Brunton Stephens](https://en.wikisource.org/wiki/Author%3AJames_Brunton_Stephens) | 1835–1902 | Australia | inglés | 6 |
| [Victor Daley](https://en.wikisource.org/wiki/Author%3AVictor_James_William_Patrick_Daley) | 1858–1905 | Australia | inglés | 5 |
| [Algernon Charles Swinburne](https://en.wikisource.org/wiki/Author%3AAlgernon_Charles_Swinburne) | 1837–1909 | Reino Unido de Gran Bretaña e Irlanda | inglés | 5 |
| [Frances Ellen Watkins Harper](https://en.wikisource.org/wiki/Author%3AFrances_Ellen_Watkins_Harper) | 1825–1911 | Estados Unidos | inglés | 2 |
| [Rupert Brooke](https://en.wikisource.org/wiki/Author%3ARupert_Chawner_Brooke) | 1887–1915 | Reino Unido de Gran Bretaña e Irlanda | inglés | 3 |
| [James Whitcomb Riley](https://en.wikisource.org/wiki/Author%3AJames_Whitcomb_Riley) | 1849–1916 | Estados Unidos | inglés | 10 |
| [Wilfred Owen](https://en.wikisource.org/wiki/Author%3AWilfred_Owen) | 1893–1918 | Reino Unido de Gran Bretaña e Irlanda | inglés | 13 |
| [Isaac Rosenberg](https://en.wikisource.org/wiki/Author%3AIsaac_Rosenberg) | 1890–1918 | Reino Unido de Gran Bretaña e Irlanda | inglés | 6 |
| [Ella Wheeler Wilcox](https://en.wikisource.org/wiki/Author%3AElla_Wheeler_Wilcox) | 1850–1919 | Estados Unidos | inglés | 12 |
| [Henry Lawson](https://en.wikisource.org/wiki/Author%3AHenry_Lawson) | 1867–1922 | Australia, Reino Unido de Gran Bretaña e Irlanda | inglés | 12 |
| [Jorge Manrique](https://es.wikisource.org/wiki/Autor%3AJorge_Manrique) | 1440–1479 | Corona de Castilla | español | 6 |
| [Teresa de Jesús](https://es.wikisource.org/wiki/Autor%3ASanta_Teresa_de_Jes%C3%BAs) | 1515–1582 | España, Corona de Castilla | español | 3 |
| [San Juan de la Cruz](https://es.wikisource.org/wiki/Autor%3AJuan_de_la_Cruz) | 1542–1591 | Corona de Castilla | español | 6 |
| [Fray Luis de León](https://es.wikisource.org/wiki/Autor%3AFray_Luis_de_Le%C3%B3n) | 1527–1591 | España | español | 6 |
| [Alonso de Ercilla](https://es.wikisource.org/wiki/Autor%3AAlonso_de_Ercilla) | 1533–1595 | España | español | 3 |
| [Baltasar del Alcázar](https://es.wikisource.org/wiki/Autor%3ABaltasar_del_Alc%C3%A1zar) | 1530–1606 | España | español | 6 |
| [Luis de Góngora](https://es.wikisource.org/wiki/Autor%3ALuis_de_G%C3%B3ngora_y_Argote) | 1561–1627 | España | español | 6 |
| [Lope de Vega](https://es.wikisource.org/wiki/Autor%3AF%C3%A9lix_Lope_de_Vega_y_Carpio) | 1562–1635 | España | español | 6 |
| [Francisco de Quevedo](https://es.wikisource.org/wiki/Autor%3AFrancisco_de_Quevedo) | 1580–1645 | España | español | 6 |
| [Sor Juana Inés de la Cruz](https://es.wikisource.org/wiki/Autor%3ASor_Juana_In%C3%A9s_de_la_Cruz) | 1651–1695 | México | español | 27 |
| [Tomás de Iriarte](https://es.wikisource.org/wiki/Autor%3ATom%C3%A1s_de_Iriarte) | 1750–1791 | España | español | 2 |
| [Félix María de Samaniego](https://es.wikisource.org/wiki/Autor%3AF%C3%A9lix_Mar%C3%ADa_Samaniego) | 1745–1801 | España | español | 6 |
| [Mariano Melgar](https://es.wikisource.org/wiki/Autor%3AMariano_Melgar) | 1790–1815 | Virreinato del Perú | español | 6 |
| [Juan Meléndez Valdés](https://es.wikisource.org/wiki/Autor%3AJuan_Mel%C3%A9ndez_Vald%C3%A9s) | 1754–1817 | España | español | 6 |
| [José María Heredia](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Mar%C3%ADa_Heredia) | 1803–1839 | Cuba, México | español | 4 |
| [José de Espronceda](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_de_Espronceda) | 1808–1842 | España | español | 6 |
| [José Joaquín de Olmedo](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Joaqu%C3%ADn_de_Olmedo) | 1780–1847 | Ecuador, Provincia Libre de Guayaquil | español | 5 |
| [Esteban Echeverría](https://es.wikisource.org/wiki/Autor%3AEsteban_Echeverr%C3%ADa) | 1805–1851 | Argentina | español | 6 |
| [Dolores Veintimilla](https://es.wikisource.org/wiki/Autor%3ADolores_Veintimilla) | 1829–1857 | Ecuador | español | 5 |
| [Andrés Bello](https://es.wikisource.org/wiki/Autor%3AAndr%C3%A9s_Bello) | 1781–1865 | Venezuela, Chile | español | 6 |
| [Duque de Rivas](https://es.wikisource.org/wiki/Autor%3A%C3%81ngel_de_Saavedra) | 1791–1865 | España | español | 6 |
| [Gustavo Adolfo Bécquer](https://es.wikisource.org/wiki/Autor%3AGustavo_Adolfo_B%C3%A9cquer) | 1836–1870 | España | español | 4 |
| [Juan Clemente Zenea](https://es.wikisource.org/wiki/Autor%3AJuan_Clemente_Zenea) | 1832–1871 | Cuba | español | 6 |
| [Manuel Ascencio Segura](https://es.wikisource.org/wiki/Autor%3AManuel_Ascencio_Segura) | 1805–1871 | Perú | español | 1 |
| [Manuel Acuña](https://es.wikisource.org/wiki/Autor%3AManuel_Acu%C3%B1a) | 1849–1873 | México | español | 20 |
| [Gertrudis Gómez de Avellaneda](https://es.wikisource.org/wiki/Autor%3AGertrudis_G%C3%B3mez_de_Avellaneda) | 1814–1873 | Cuba, España | español | 6 |
| [Olegario Víctor Andrade](https://es.wikisource.org/wiki/Autor%3AOlegario_V%C3%ADctor_Andrade) | 1839–1882 | Argentina | español | 6 |
| [José Rosas Moreno](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Rosas_Moreno) | 1838–1883 | México | español | 5 |
| [Rosalía de Castro](https://es.wikisource.org/wiki/Autor%3ARosal%C3%ADa_de_Castro) | 1837–1885 | España | español | 6 |
| [José Hernández](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Hern%C3%A1ndez) | 1834–1886 | Argentina | español | 5 |
| [Juan Antonio Pérez Bonalde](https://es.wikisource.org/wiki/Autor%3AJuan_Antonio_P%C3%A9rez_Bonalde) | 1846–1892 | Venezuela | español | 4 |
| [Ignacio Manuel Altamirano](https://es.wikisource.org/wiki/Autor%3AIgnacio_Manuel_Altamirano) | 1834–1893 | México | español | 3 |
| [José Zorrilla](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Zorrilla) | 1817–1893 | España, México | español | 11 |
| [Juan León Mera](https://es.wikisource.org/wiki/Autor%3AJuan_Le%C3%B3n_Mera) | 1832–1894 | Ecuador | español | 3 |
| [Manuel Gutiérrez Nájera](https://es.wikisource.org/wiki/Autor%3AManuel_Guti%C3%A9rrez_N%C3%A1jera) | 1859–1895 | México | español | 26 |
| [José Martí](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Mart%C3%AD) | 1853–1895 | Cuba | español | 6 |
| [José Asunción Silva](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Asunci%C3%B3n_Silva) | 1865–1896 | Colombia | español | 6 |
| [José Rizal](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Rizal) | 1861–1896 | Capitanía General de las Filipinas, Filipinas | español | 4 |
| [Ricardo Gutiérrez](https://es.wikisource.org/wiki/Autor%3ARicardo_Guti%C3%A9rrez) | 1836–1896 | Argentina | español | 5 |
| [Ramón de Campoamor](https://es.wikisource.org/wiki/Autor%3ARam%C3%B3n_de_Campoamor) | 1817–1901 | España | español | 5 |
| [Gaspar Núñez de Arce](https://es.wikisource.org/wiki/Autor%3AGaspar_N%C3%BA%C3%B1ez_de_Arce) | 1832–1903 | España | español | 2 |
| [Manuel Reina](https://es.wikisource.org/wiki/Autor%3AManuel_Reina) | 1856–1905 | España | español | 5 |
| [Federico Balart](https://es.wikisource.org/wiki/Autor%3AFederico_Balart) | 1831–1905 | España | español | 5 |
| [José María Gabriel y Galán](https://es.wikisource.org/wiki/Autor%3AJos%C3%A9_Mar%C3%ADa_Gabriel_y_Gal%C3%A1n) | 1870–1905 | España | español | 6 |
| [Manuel del Palacio](https://es.wikisource.org/wiki/Autor%3AManuel_del_Palacio) | 1831–1906 | España | español | 5 |
| [Numa Pompilio Llona](https://es.wikisource.org/wiki/Autor%3ANuma_Pompilio_Llona) | 1832–1907 | Ecuador, Perú | español | 5 |
| [Juan Ramón Molina](https://es.wikisource.org/wiki/Autor%3AJuan_Ram%C3%B3n_Molina) | 1875–1908 | Honduras | español | 5 |
| [Julio Herrera y Reissig](https://es.wikisource.org/wiki/Autor%3AJulio_Herrera_y_Reissig) | 1875–1910 | Uruguay | español | 6 |
| [Carolina Coronado](https://es.wikisource.org/wiki/Autor%3ACarolina_Coronado) | 1820–1911 | España | español | 5 |
| [Rafael Pombo](https://es.wikisource.org/wiki/Autor%3ARafael_Pombo) | 1833–1912 | Colombia | español | 6 |
| [Delmira Agustini](https://es.wikisource.org/wiki/Autor%3ADelmira_Agustini) | 1886–1914 | Uruguay | español | 6 |
| [Rubén Darío](https://es.wikisource.org/wiki/Autor%3ARub%C3%A9n_Dar%C3%ADo) | 1867–1916 | Nicaragua | español | 6 |
| [Pedro Bonifacio Palacios](https://es.wikisource.org/wiki/Autor%3APedro_Bonifacio_Palacios) | 1854–1917 | Argentina | español | 6 |
| [Manuel González Prada](https://es.wikisource.org/wiki/Autor%3AManuel_Gonz%C3%A1lez_Prada) | 1844–1918 | Perú | español | 2 |
| [Carlos Guido y Spano](https://es.wikisource.org/wiki/Autor%3ACarlos_Guido_y_Spano) | 1827–1918 | Argentina | español | 6 |
| [Amado Nervo](https://es.wikisource.org/wiki/Autor%3AAmado_Nervo) | 1870–1919 | México | español | 30 |
| [Ricardo Palma](https://es.wikisource.org/wiki/Autor%3ARicardo_Palma) | 1833–1919 | Perú | español | 2 |
| [Medardo Ángel Silva](https://es.wikisource.org/wiki/Autor%3AMedardo_%C3%81ngel_Silva) | 1898–1919 | Ecuador | español | 5 |
| [Rafael Obligado](https://es.wikisource.org/wiki/Autor%3ARafael_Obligado) | 1851–1920 | Argentina | español | 2 |
| [Ramón López Velarde](https://es.wikisource.org/wiki/Autor%3ARam%C3%B3n_L%C3%B3pez_Velarde) | 1888–1921 | México | español | 21 |
| [Julio Flórez](https://es.wikisource.org/wiki/Autor%3AJulio_Fl%C3%B3rez) | 1867–1923 | Colombia | español | 6 |
| [François Villon](https://fr.wikisource.org/wiki/Auteur%3AFran%C3%A7ois_Villon) | 1431–1463 | Reino de Francia | francés | 6 |
| [Charles d'Orléans](https://fr.wikisource.org/wiki/Auteur%3ACharles_d%E2%80%99Orl%C3%A9ans) | 1394–1465 | Reino de Francia | francés | 3 |
| [Clément Marot](https://fr.wikisource.org/wiki/Auteur%3ACl%C3%A9ment_Marot) | 1496–1544 | Reino de Francia | francés | 1 |
| [Joachim du Bellay](https://fr.wikisource.org/wiki/Auteur%3AJoachim_du_Bellay) | 1522–1560 | Francia | francés | 6 |
| [Louise Labé](https://fr.wikisource.org/wiki/Auteur%3ALouise_Lab%C3%A9) | 1524–1566 | Francia | francés | 12 |
| [Pierre de Ronsard](https://fr.wikisource.org/wiki/Auteur%3APierre_de_Ronsard) | 1524–1585 | Francia | francés | 12 |
| [Philippe Desportes](https://fr.wikisource.org/wiki/Auteur%3APhilippe_Desportes) | 1546–1606 | Francia | francés | 10 |
| [Jean de La Fontaine](https://fr.wikisource.org/wiki/Auteur%3AJean_de_La_Fontaine) | 1621–1695 | Francia, Reino de Francia | francés | 2 |
| [Évariste de Parny](https://fr.wikisource.org/wiki/Auteur%3A%C3%89variste_de_Parny) | 1753–1814 | Francia | francés | 1 |
| [Gérard de Nerval](https://fr.wikisource.org/wiki/Auteur%3AG%C3%A9rard_de_Nerval) | 1808–1855 | Francia | francés | 12 |
| [Alfred de Musset](https://fr.wikisource.org/wiki/Auteur%3AAlfred_de_Musset) | 1810–1857 | Francia | francés | 4 |
| [Marceline Desbordes-Valmore](https://fr.wikisource.org/wiki/Auteur%3AMarceline_Desbordes-Valmore) | 1786–1859 | Francia | francés | 12 |
| [Alfred de Vigny](https://fr.wikisource.org/wiki/Auteur%3AAlfred_de_Vigny) | 1797–1863 | Francia | francés | 5 |
| [Charles Baudelaire](https://fr.wikisource.org/wiki/Auteur%3ACharles_Baudelaire) | 1821–1867 | Francia | francés | 12 |
| [Alphonse de Lamartine](https://fr.wikisource.org/wiki/Auteur%3AAlphonse_de_Lamartine) | 1790–1869 | Francia | francés | 12 |
| [Théophile Gautier](https://fr.wikisource.org/wiki/Auteur%3ATh%C3%A9ophile_Gautier) | 1811–1872 | Francia | francés | 13 |
| [Tristan Corbière](https://fr.wikisource.org/wiki/Auteur%3ATristan_Corbi%C3%A8re) | 1845–1875 | Francia | francés | 12 |
| [Juste Olivier](https://fr.wikisource.org/wiki/Auteur%3AJuste_Olivier) | 1807–1876 | Suiza | francés | 1 |
| [Victor Hugo](https://fr.wikisource.org/wiki/Auteur%3AVictor_Hugo) | 1802–1885 | Francia, Bélgica | francés | 12 |
| [Jules Laforgue](https://fr.wikisource.org/wiki/Auteur%3AJules_Laforgue) | 1860–1887 | Francia, Uruguay | francés | 1 |
| [Charles Cros](https://fr.wikisource.org/wiki/Auteur%3ACharles_Cros) | 1842–1888 | Francia | francés | 12 |
| [Arthur Rimbaud](https://fr.wikisource.org/wiki/Auteur%3AArthur_Rimbaud) | 1854–1891 | Francia | francés | 1 |
| [Joséphin Soulary](https://fr.wikisource.org/wiki/Auteur%3AJos%C3%A9phin_Soulary) | 1815–1891 | Francia | francés | 10 |
| [Leconte de Lisle](https://fr.wikisource.org/wiki/Auteur%3ALeconte_de_Lisle) | 1818–1894 | Francia | francés | 12 |
| [Paul Verlaine](https://fr.wikisource.org/wiki/Auteur%3APaul_Verlaine) | 1844–1896 | Francia | francés | 12 |
| [Stéphane Mallarmé](https://fr.wikisource.org/wiki/Auteur%3ASt%C3%A9phane_Mallarm%C3%A9) | 1842–1898 | Francia | francés | 12 |
| [Georges Rodenbach](https://fr.wikisource.org/wiki/Auteur%3AGeorges_Rodenbach) | 1855–1898 | Bélgica | francés | 12 |
| [Albert Samain](https://fr.wikisource.org/wiki/Auteur%3AAlbert_Samain) | 1858–1900 | Francia | francés | 1 |
| [José-Maria de Heredia](https://fr.wikisource.org/wiki/Auteur%3AJos%C3%A9-Maria_de_Heredia) | 1842–1905 | Francia, España | francés | 12 |
| [Oswald Durand](https://fr.wikisource.org/wiki/Auteur%3AOswald_Durand) | 1840–1906 | Haití | francés | 1 |
| [Sully Prudhomme](https://fr.wikisource.org/wiki/Auteur%3ASully_Prudhomme) | 1839–1907 | Francia | francés | 12 |
| [Charles Van Lerberghe](https://fr.wikisource.org/wiki/Auteur%3ACharles_Van_Lerberghe) | 1861–1907 | Bélgica | francés | 1 |
| [Louis-Honoré Fréchette](https://fr.wikisource.org/wiki/Auteur%3ALouis_Fr%C3%A9chette) | 1839–1908 | Canadá | francés | 12 |
| [Renée Vivien](https://fr.wikisource.org/wiki/Auteur%3ARen%C3%A9e_Vivien) | 1877–1909 | Reino Unido de Gran Bretaña e Irlanda | francés | 12 |
| [Jean Moréas](https://fr.wikisource.org/wiki/Auteur%3AJean_Mor%C3%A9as) | 1856–1910 | Francia, Grecia | francés | 4 |
| [Léon Dierx](https://fr.wikisource.org/wiki/Auteur%3AL%C3%A9on_Dierx) | 1838–1912 | Francia | francés | 10 |
| [Emile Verhaeren](https://fr.wikisource.org/wiki/Auteur%3AEmile_Verhaeren) | 1855–1916 | Bélgica | francés | 1 |
| [William Chapman](https://fr.wikisource.org/wiki/Auteur%3AWilliam_Chapman) | 1850–1917 | Canadá | francés | 10 |
| [Guillaume Apollinaire](https://fr.wikisource.org/wiki/Auteur%3AGuillaume_Apollinaire) | 1880–1918 | Francia | francés | 13 |
| [Germain Nouveau](https://fr.wikisource.org/wiki/Auteur%3AGermain_Nouveau) | 1851–1920 | Francia | francés | 10 |
| [Paul-Jean Toulet](https://fr.wikisource.org/wiki/Auteur%3APaul-Jean_Toulet) | 1867–1920 | Francia | francés | 1 |
| [Guido Cavalcanti](https://it.wikisource.org/wiki/Autore%3AGuido_Cavalcanti) | 1258–1300 | República de Florencia | italiano | 10 |
| [Cecco Angiolieri](https://it.wikisource.org/wiki/Autore%3ACecco_Angiolieri) | 1260–1312 | República de Siena | italiano | 10 |
| [Dante Alighieri](https://it.wikisource.org/wiki/Autore%3ADante_Alighieri) | 1265–1321 | República de Florencia | italiano | 7 |
| [Francesco Petrarca](https://it.wikisource.org/wiki/Autore%3AFrancesco_Petrarca) | 1304–1374 | República de Florencia | italiano | 11 |
| [Lorenzo de' Medici](https://it.wikisource.org/wiki/Autore%3ALorenzo_de%27_Medici) | 1449–1492 | República de Florencia | italiano | 10 |
| [Vittoria Colonna](https://it.wikisource.org/wiki/Autore%3AVittoria_Colonna) | 1490–1547 | Italia | italiano | 10 |
| [Gaspara Stampa](https://it.wikisource.org/wiki/Autore%3AGaspara_Stampa) | 1523–1554 | República de Venecia | italiano | 5 |
| [Torquato Tasso](https://it.wikisource.org/wiki/Autore%3ATorquato_Tasso) | 1544–1595 | Reino de Italia | italiano | 1 |
| [Giuseppe Parini](https://it.wikisource.org/wiki/Autore%3AGiuseppe_Parini) | 1729–1799 | Italia | italiano | 7 |
| [Ugo Foscolo](https://it.wikisource.org/wiki/Autore%3AUgo_Foscolo) | 1778–1827 | República de Venecia | italiano | 10 |
| [Giacomo Leopardi](https://it.wikisource.org/wiki/Autore%3AGiacomo_Leopardi) | 1798–1837 | Estados Pontificios | italiano | 10 |
| [Giuseppe Giusti](https://it.wikisource.org/wiki/Autore%3AGiuseppe_Giusti) | 1809–1850 | Italia | italiano | 8 |
| [Alessandro Manzoni](https://it.wikisource.org/wiki/Autore%3AAlessandro_Manzoni) | 1785–1873 | Sacro Imperio Romano Germánico, Imperio austríaco | italiano | 8 |
| [Emilio Praga](https://it.wikisource.org/wiki/Autore%3AEmilio_Praga) | 1839–1875 | Reino de Italia | italiano | 2 |
| [Giosuè Carducci](https://it.wikisource.org/wiki/Autore%3AGiosu%C3%A8_Carducci) | 1835–1907 | Reino de Italia | italiano | 10 |
| [Sergio Corazzini](https://it.wikisource.org/wiki/Autore%3ASergio_Corazzini) | 1886–1907 | Reino de Italia | italiano | 10 |
| [Giovanni Pascoli](https://it.wikisource.org/wiki/Autore%3AGiovanni_Pascoli) | 1855–1912 | Reino de Italia | italiano | 10 |
| [Olindo Guerrini](https://it.wikisource.org/wiki/Autore%3AOlindo_Guerrini) | 1845–1916 | Reino de Italia | italiano | 8 |
| [Guido Gozzano](https://it.wikisource.org/wiki/Autore%3AGuido_Gozzano) | 1883–1916 | Reino de Italia | italiano | 10 |
| [Arrigo Boito](https://it.wikisource.org/wiki/Autore%3AArrigo_Boito) | 1842–1918 | Reino de Italia | italiano | 6 |
| [Luís Vaz de Camões](https://pt.wikisource.org/wiki/Autor%3ALu%C3%ADs_Vaz_de_Cam%C3%B5es) | 1524–1580 | Reino de Portugal | portugués | 7 |
| [Gregório de Matos](https://pt.wikisource.org/wiki/Autor%3AGreg%C3%B3rio_de_Matos) | 1636–1696 | Brasil | portugués | 1 |
| [Manuel Maria Barbosa du Bocage](https://pt.wikisource.org/wiki/Autor%3ABocage) | 1765–1805 | Reino de Portugal | portugués | 9 |
| [Tomás António Gonzaga](https://pt.wikisource.org/wiki/Autor%3ATom%C3%A1s_Ant%C3%B4nio_Gonzaga) | 1744–1810 | Reino de Portugal | portugués | 9 |
| [Álvares de Azevedo](https://pt.wikisource.org/wiki/Autor%3A%C3%81lvares_de_Azevedo) | 1831–1852 | Imperio del Brasil | portugués | 9 |
| [Almeida Garrett](https://pt.wikisource.org/wiki/Autor%3AAlmeida_Garrett) | 1799–1854 | Reino de Portugal | portugués | 1 |
| [Junqueira Freire](https://pt.wikisource.org/wiki/Autor%3AJunqueira_Freire) | 1832–1855 | Brasil | portugués | 8 |
| [Casimiro de Abreu](https://pt.wikisource.org/wiki/Autor%3ACasimiro_de_Abreu) | 1839–1860 | Brasil | portugués | 8 |
| [Gonçalves Dias](https://pt.wikisource.org/wiki/Autor%3AGon%C3%A7alves_Dias) | 1823–1864 | Imperio del Brasil | portugués | 9 |
| [Castro Alves](https://pt.wikisource.org/wiki/Autor%3ACastro_Alves) | 1847–1871 | Brasil | portugués | 3 |
| [Fagundes Varela](https://pt.wikisource.org/wiki/Autor%3AFagundes_Varela) | 1841–1875 | Brasil | portugués | 9 |
| [Bernardo Guimarães](https://pt.wikisource.org/wiki/Autor%3ABernardo_Guimar%C3%A3es) | 1825–1884 | Brasil | portugués | 8 |
| [Cesário Verde](https://pt.wikisource.org/wiki/Autor%3ACes%C3%A1rio_Verde) | 1855–1886 | Reino de Portugal | portugués | 8 |
| [Antero de Quental](https://pt.wikisource.org/wiki/Autor%3AAntero_de_Quental) | 1842–1891 | Reino de Portugal | portugués | 9 |
| [Cruz e Sousa](https://pt.wikisource.org/wiki/Autor%3ACruz_e_Sousa) | 1861–1898 | Brasil | portugués | 9 |
| [Auta de Souza](https://pt.wikisource.org/wiki/Autor%3AAuta_de_Sousa) | 1876–1901 | Brasil | portugués | 9 |
| [Machado de Assis](https://pt.wikisource.org/wiki/Autor%3AMachado_de_Assis) | 1839–1908 | Brasil | portugués | 9 |
| [Raimundo Correia](https://pt.wikisource.org/wiki/Autor%3ARaimundo_Correia) | 1859–1911 | Brasil | portugués | 9 |
| [Augusto dos Anjos](https://pt.wikisource.org/wiki/Autor%3AAugusto_dos_Anjos) | 1884–1914 | Brasil | portugués | 9 |
| [Olavo Bilac](https://pt.wikisource.org/wiki/Autor%3AOlavo_Bilac) | 1865–1918 | Brasil | portugués | 8 |
| [Francisca Júlia da Silva](https://pt.wikisource.org/wiki/Autor%3AFrancisca_J%C3%BAlia) | 1871–1920 | Brasil | portugués | 9 |
| [Alphonsus de Guimaraens](https://pt.wikisource.org/wiki/Autor%3AAlphonsus_de_Guimaraens) | 1870–1921 | Brasil | portugués | 8 |
| [Guerra Junqueiro](https://pt.wikisource.org/wiki/Autor%3AGuerra_Junqueiro) | 1850–1923 | Portugal, Reino de Portugal | portugués | 3 |
| [Aleksandr Pushkin](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80_%D0%A1%D0%B5%D1%80%D0%B3%D0%B5%D0%B5%D0%B2%D0%B8%D1%87_%D0%9F%D1%83%D1%88%D0%BA%D0%B8%D0%BD) | 1799–1837 | Imperio ruso | ruso | 11 |
| [Mijaíl Lérmontov](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9C%D0%B8%D1%85%D0%B0%D0%B8%D0%BB_%D0%AE%D1%80%D1%8C%D0%B5%D0%B2%D0%B8%D1%87_%D0%9B%D0%B5%D1%80%D0%BC%D0%BE%D0%BD%D1%82%D0%BE%D0%B2) | 1814–1841 | Imperio ruso | ruso | 1 |
| [Vasili Zhukovski](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%92%D0%B0%D1%81%D0%B8%D0%BB%D0%B8%D0%B9_%D0%90%D0%BD%D0%B4%D1%80%D0%B5%D0%B5%D0%B2%D0%B8%D1%87_%D0%96%D1%83%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B8%D0%B9) | 1783–1852 | Imperio ruso | ruso | 1 |
| [Konstantin Nikoláevich Batiushkov](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9A%D0%BE%D0%BD%D1%81%D1%82%D0%B0%D0%BD%D1%82%D0%B8%D0%BD_%D0%9D%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0%D0%B5%D0%B2%D0%B8%D1%87_%D0%91%D0%B0%D1%82%D1%8E%D1%88%D0%BA%D0%BE%D0%B2) | 1787–1855 | Imperio ruso | ruso | 1 |
| [Fiódor Tiútchev](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%A4%D1%91%D0%B4%D0%BE%D1%80_%D0%98%D0%B2%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%87_%D0%A2%D1%8E%D1%82%D1%87%D0%B5%D0%B2) | 1803–1873 | Imperio ruso | ruso | 15 |
| [Alekséi Konstantínovich Tolstói](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B5%D0%B9_%D0%9A%D0%BE%D0%BD%D1%81%D1%82%D0%B0%D0%BD%D1%82%D0%B8%D0%BD%D0%BE%D0%B2%D0%B8%D1%87_%D0%A2%D0%BE%D0%BB%D1%81%D1%82%D0%BE%D0%B9) | 1817–1875 | Imperio ruso | ruso | 4 |
| [Nikolái Nekrásov](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9D%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0%D0%B9_%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B5%D0%B5%D0%B2%D0%B8%D1%87_%D0%9D%D0%B5%D0%BA%D1%80%D0%B0%D1%81%D0%BE%D0%B2) | 1821–1878 | Imperio ruso | ruso | 5 |
| [Afanasi Fet](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%90%D1%84%D0%B0%D0%BD%D0%B0%D1%81%D0%B8%D0%B9_%D0%90%D1%84%D0%B0%D0%BD%D0%B0%D1%81%D1%8C%D0%B5%D0%B2%D0%B8%D1%87_%D0%A4%D0%B5%D1%82) | 1820–1892 | Imperio ruso, Hesse-Darmstadt | ruso | 15 |
| [Karolina Pavlova](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9A%D0%B0%D1%80%D0%BE%D0%BB%D0%B8%D0%BD%D0%B0_%D0%9A%D0%B0%D1%80%D0%BB%D0%BE%D0%B2%D0%BD%D0%B0_%D0%9F%D0%B0%D0%B2%D0%BB%D0%BE%D0%B2%D0%B0) | 1807–1893 | Imperio ruso | ruso | 8 |
| [Yakov Polonsky](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%AF%D0%BA%D0%BE%D0%B2_%D0%9F%D0%B5%D1%82%D1%80%D0%BE%D0%B2%D0%B8%D1%87_%D0%9F%D0%BE%D0%BB%D0%BE%D0%BD%D1%81%D0%BA%D0%B8%D0%B9) | 1819–1898 | Imperio ruso | ruso | 6 |
| [Mirra Lokhvitskaya](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9C%D0%B8%D1%80%D1%80%D0%B0_%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80%D0%BE%D0%B2%D0%BD%D0%B0_%D0%9B%D0%BE%D1%85%D0%B2%D0%B8%D1%86%D0%BA%D0%B0%D1%8F) | 1869–1905 | Imperio ruso | ruso | 8 |
| [Innokienti Ánnienski](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%98%D0%BD%D0%BD%D0%BE%D0%BA%D0%B5%D0%BD%D1%82%D0%B8%D0%B9_%D0%A4%D1%91%D0%B4%D0%BE%D1%80%D0%BE%D0%B2%D0%B8%D1%87_%D0%90%D0%BD%D0%BD%D0%B5%D0%BD%D1%81%D0%BA%D0%B8%D0%B9) | 1855–1909 | Imperio ruso | ruso | 10 |
| [Aleksandr Blok](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80_%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80%D0%BE%D0%B2%D0%B8%D1%87_%D0%91%D0%BB%D0%BE%D0%BA) | 1880–1921 | Imperio ruso, República Socialista Federativa Soviética de Rusia | ruso | 2 |
| [Nikolái Gumiliov](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%9D%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0%D0%B9_%D0%A1%D1%82%D0%B5%D0%BF%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%87_%D0%93%D1%83%D0%BC%D0%B8%D0%BB%D1%91%D0%B2) | 1886–1921 | Imperio ruso, República Socialista Federativa Soviética de Rusia | ruso | 7 |
| [Velimir Jlébnikov](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%92%D0%B5%D0%BB%D0%B8%D0%BC%D0%B8%D1%80_%D0%A5%D0%BB%D0%B5%D0%B1%D0%BD%D0%B8%D0%BA%D0%BE%D0%B2) | 1885–1922 | Imperio ruso, Rusia Soviética | ruso | 8 |
| [Serguéi Yesenin](https://ru.wikisource.org/wiki/%D0%90%D0%B2%D1%82%D0%BE%D1%80%3A%D0%A1%D0%B5%D1%80%D0%B3%D0%B5%D0%B9_%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80%D0%BE%D0%B2%D0%B8%D1%87_%D0%95%D1%81%D0%B5%D0%BD%D0%B8%D0%BD) | 1895–1925 | Imperio ruso, República Rusa | ruso | 12 |
| [Tao Yuanming](https://zh.wikisource.org/wiki/Author%3A%E9%99%B6%E6%B7%B5%E6%98%8E) | 365–427 | dinastía Jin del Este | chino clásico | 4 |
| [Meng Haoran](https://zh.wikisource.org/wiki/Author%3A%E5%AD%9F%E6%B5%A9%E7%84%B6) | 690–740 | dinastía Tang | chino clásico | 12 |
| [Wang Zhihuan](https://zh.wikisource.org/wiki/Author%3A%E7%8E%8B%E4%B9%8B%E6%B8%99) | 688–742 | dinastía Tang | chino clásico | 4 |
| [He Zhizhang](https://zh.wikisource.org/wiki/Author%3A%E8%B3%80%E7%9F%A5%E7%AB%A0) | 659–744 | dinastía Tang | chino clásico | 1 |
| [Wang Changling](https://zh.wikisource.org/wiki/Author%3A%E7%8E%8B%E6%98%8C%E9%BD%A1) | 698–756 | dinastía Tang | chino clásico | 10 |
| [Wang Wei](https://zh.wikisource.org/wiki/Author%3A%E7%8E%8B%E7%B6%AD) | 699–759 | dinastía Tang | chino clásico | 4 |
| [Li Bai](https://zh.wikisource.org/wiki/Author%3A%E6%9D%8E%E7%99%BD) | 701–762 | dinastía Tang | chino clásico | 19 |
| [Du Fu](https://zh.wikisource.org/wiki/Author%3A%E6%9D%9C%E7%94%AB) | 712–770 | dinastía Tang | chino clásico | 19 |
| [Cen Can](https://zh.wikisource.org/wiki/Author%3A%E5%B2%91%E5%8F%83) | 715–770 | dinastía Tang | chino clásico | 8 |
| [Wei Yingwu](https://zh.wikisource.org/wiki/Author%3A%E9%9F%8B%E6%87%89%E7%89%A9) | 737–792 | dinastía Tang | chino clásico | 8 |
| [Liu Yuxi](https://zh.wikisource.org/wiki/Author%3A%E5%8A%89%E7%A6%B9%E9%8C%AB) | 772–842 | dinastía Tang | chino clásico | 1 |
| [Du Mu](https://zh.wikisource.org/wiki/Author%3A%E6%9D%9C%E7%89%A7) | 803–852 | dinastía Tang | chino clásico | 8 |
| [Yu Xuanji](https://zh.wikisource.org/wiki/Author%3A%E9%AD%9A%E7%8E%84%E6%A9%9F) | 844–869 | dinastía Tang | chino clásico | 8 |
| [Su Shi](https://zh.wikisource.org/wiki/Author%3A%E8%98%87%E8%BB%BE) | 1037–1101 | dinastía Song del Norte | chino clásico | 8 |
| [Li Qingzhao](https://zh.wikisource.org/wiki/Author%3A%E6%9D%8E%E6%B8%85%E7%85%A7) | 1084–1155 | dinastía Song | chino clásico | 9 |
| [Xin Qiji](https://zh.wikisource.org/wiki/Author%3A%E8%BE%9B%E6%A3%84%E7%96%BE) | 1140–1207 | dinastía Song | chino clásico | 8 |
| [Lu You](https://zh.wikisource.org/wiki/Author%3A%E9%99%B8%E6%B8%B8) | 1125–1210 | dinastía Song meridional | chino clásico | 7 |

## Autores que quedaron fuera

| Página | Motivo |
|---|---|
| Autor:Manuel José Othón | pagina de autor no existe |
| Автор:Евгений Абрамович Боратынский | ningun poema utilizable |
| Autor:Salvador Díaz Mirón | murio en 1928 (despues de 1925) |
| Autor:Manuel María Flores | pagina de autor no existe |
| Author:George Gordon Byron | ningun poema utilizable |
| Author:Emily Dickinson | ningun poema utilizable |
| Author:白居易 | ningun poema utilizable |
| Autor:Julián del Casal | pagina de autor no existe |
| Novalis | ningun poema utilizable |
| Autore:Michelangelo Buonarroti | ningun poema utilizable |
| Autor:Juan de Dios Peza | ningun poema utilizable |
| Autor:Antonio Plaza | ningun poema utilizable |
| Autor:Guillermo Prieto | ningun poema utilizable |
| Autor:Joaquín Arcadio Pagaza | ningun poema utilizable |
| Autor:António Cândido Gonçalves Crespo | ningun poema utilizable |
| Max Dauthendey | ningun poema utilizable |
| Autor:Sousândrade | ningun poema utilizable |
| Autor:Narcisa Amália | ningun poema utilizable |
| Autor:Garcilaso de la Vega | ningun poema utilizable |
| Autor:Vicente Riva Palacio | ningun poema utilizable |
| Autor:José Joaquín Pesado | pagina de autor no existe |
| Autor:Manuel Carpio | ningun poema utilizable |
| Autor:Ignacio Ramírez | ningun poema utilizable |
| Autor:José Batres Montúfar | pagina de autor no existe |
| Autor:Juan Nicasio Gallego | ningun poema utilizable |
| Autor:Fernando de Herrera | ningun poema utilizable |
| Autor:Gabriel de la Concepción Valdés | ningun poema utilizable |
| Autor:Luisa Pérez de Zambrana | ningun poema utilizable |
| Autor:Leopoldo Díaz | murio en 1947 (despues de 1925) |
| Autor:Clorinda Matto de Turner | ningun poema utilizable |
| Autor:Fernando Velarde | ningun poema utilizable |
| Autor:Adolfo Berro | ningun poema utilizable |
| Author:柳宗元 | ningun poema utilizable |
| Author:李商隱 | ningun poema utilizable |
| Author:Edward Thomas | ningun poema utilizable |
| Author:Paul Laurence Dunbar | ningun poema utilizable |
| Author:Robert Herrick (1591-1674) | ningun poema utilizable |
| Author:Andrew Marvell | ningun poema utilizable |
| Author:Robert Louis Stevenson | ningun poema utilizable |
| Auteur:Anna de Noailles | murio en 1933 (despues de 1925) |
| Author:Amy Lowell | ningun poema utilizable |
| Auteur:Octave Crémazie | ningun poema utilizable |
| Auteur:Léon Pamphile LeMay | ningun poema utilizable |
| Auteur:Albert Lozeau | ningun poema utilizable |
| Author:Emily Jane Brontë | ningun poema utilizable |
| Author:Thomas Hardy | murio en 1928 (despues de 1925) |
| Author:Matthew Arnold | ningun poema utilizable |
| Auteur:Auguste Lacaussade | ningun poema utilizable |
| Author:George Herbert | sin fecha de muerte en Wikidata |
| Author:Thomas Gray | sin fecha de muerte en Wikidata |
| Author:Alexander Pope | ningun poema utilizable |
| Auteur:Iwan Gilkin | ningun poema utilizable |
| Author:William Cowper | sin fecha de muerte en Wikidata |
| Author:Thomas Moore | sin fecha de muerte en Wikidata |
| Auteur:Henri-Frédéric Amiel | ningun poema utilizable |
| Author:George Meredith | ningun poema utilizable |
| Author:Francis Thompson | ningun poema utilizable |
| Author:Alice Meynell | ningun poema utilizable |
| Author:Joyce Kilmer | ningun poema utilizable |
| Author:John McCrae | sin fecha de muerte en Wikidata |
| Author:Adelaide Crapsey | ningun poema utilizable |
| Author:Thomas Hood | sin fecha de muerte en Wikidata |
| Author:Toru Dutt | ningun poema utilizable |
| Author:Manmohan Ghose | ningun poema utilizable |
| Author:Henry Kendall | sin fecha de muerte en Wikidata |
| Author:Thomas Pringle | ningun poema utilizable |
| Author:Emily Pauline Johnson | ningun poema utilizable |
| Author:Archibald Lampman | ningun poema utilizable |
| Author:Charles Sangster | sin fecha de muerte en Wikidata |

## Páginas que quedaron fuera a mano

Pasaron las reglas automáticas, pero al leerlas no son un poema del autor.

| Página | Motivo |
|---|---|
| Epitaph on Elias James | atribución dudosa a Shakespeare |
| Shall I die? | atribución dudosa a Shakespeare |
| To the Queen by the players | atribución dudosa a Shakespeare |
| Poet Lore/Volume 4 | índice de una revista |
| Epitaphs on John Combe | atribución dudosa a Shakespeare |
| Rime (Dante)/XCIV - Novellamente Amor mi giura e dice | de Cino da Pistoia, dirigido a Dante |
| Rime (Dante)/XLIII - Lo vostro fermo dir fino ed orrato | de Dante da Maiano, dirigido a Dante |
| Rime (Dante)/XLVI - Amor mi fa sì fedelmente amare | de Dante da Maiano, dirigido a Dante |
| Rime (Dante)/XCII - Dante Alleghier, d'ogni senno pregiato | de un amigo anónimo, dirigido a Dante |
| Rime (Dante)/XLV - Lasso! lo dol che più mi dole e serra | de Dante da Maiano, dirigido a Dante |
| 四明人鑑 | índice de un libro |
| Las novias pasadas son copas vacías | el mismo poema que «Para un menú» |
| Евгений Онегин (Пушкин)/Глава 1/IX | borrador de una estrofa; la obra está completa por partes |
| Napoléon et Talma/Napoléon | el mismo poema en otra página |
| Après la lecture d'Indiana | prosa del editor con el poema dentro |
| 李太白文集 | índice de un libro |
| Poems on Various Subjects (Coleridge) | prólogo en prosa |
| Des Arztes Vermächtniß | lista de páginas escaneadas, sin el poema |
| Gramática de la lengua castellana destinada al uso de los americanos/Capítulo V | capítulo de una gramática |
| Gramática de la lengua castellana destinada al uso de los americanos/Capítulo XXIII | capítulo de una gramática |
| Gramática de la lengua castellana destinada al uso de los americanos/Capítulo XIV | capítulo de una gramática |
| Rima LXXXVIII | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXIX | atribuida a Bécquer sin edición impresa que la respalde |
| Rima XCIV | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXVII | atribuida a Bécquer sin edición impresa que la respalde |
| Rima XCVI | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXVIII | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXVI | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXII | atribuida a Bécquer sin edición impresa que la respalde |
| Rima XCV | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXX | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXV | falsificación de Fernando Iglesias Figueroa, no es de Bécquer |
| Rima LXXIX | atribuida a Bécquer sin edición impresa que la respalde |
| Rima XCIII | falsificación de Fernando Iglesias Figueroa, no es de Bécquer |
| Rima LXXXIII | atribuida a Bécquer sin edición impresa que la respalde |
| Rima LXXXIV | atribuida a Bécquer sin edición impresa que la respalde |
| Vigilias del estío | índice de un libro |
| Rimas sacras | índice de un libro |
| Los heraldos negros (1918) | índice de un libro |
| El Gaucho Martín Fierro (1894) | nota de la edición; el poema está completo como obra por partes |
| Primeros poemas | índice de un libro |
| Poesías escogidas (Silva) | índice de un libro |
| Записки кавалериста (Гумилёв)/Глава X | cita suelta dentro de un libro en prosa |
| Коварная десятка (Гумилёв) | el mismo poema en otra página |
| Есенин С. А., Герасимов М. П., Клычков С. А. Кантата («Сквозь туман кровавый смерти...») (Есенин) | obra de tres autores, uno murió después de 1925 |
| 滿江紅 (蘇軾) | lista de poemas con el mismo título, sin texto |
| 剛說 | ensayo en prosa |
| 放鶴亭記 | crónica en prosa |
| 投翰林學士綦崈禮啟 | carta en prosa |
| 議練民兵守淮疏 | memorial político en prosa |
| 去國帖 | carta en prosa |
| Le Sanglot de la Terre | índice de un libro |
| The Monastery (1912) | índice de una novela |
| The Fair Maid of Perth/Chapter V | epígrafe de novela, varios de otros autores |
| The Fair Maid of Perth/Chapter XXVIII | epígrafe de novela, varios de otros autores |
| The Fair Maid of Perth/Chapter XXXVI | epígrafe de novela, varios de otros autores |
| The Fair Maid of Perth/Chapter IX | epígrafe de novela, varios de otros autores |
| The Fair Maid of Perth/Chapter IV | epígrafe de novela, varios de otros autores |

## Olas del catálogo mundial

Poetas buscados en Wikidata y Wikisource, región por región. Las fichas de todos los revisados, entren o no, están en `datos/investigacion/`.
Los textos son la transcripción de Wikisource en su lengua y su escritura, sin la raya de alargar (tatweel) del árabe y el persa. Los hemistiquios van en renglones separados.
Cuando no hay año de muerte sino siglo, la página muestra el siglo; el año aproximado solo sirve para ordenar.

### Ola 1: Mundo árabe, Persia, Turquía, Asia Central y Cáucaso

130 autores de 168 revisados y 336 poemas. 13 mujeres (10 %). 75 autores (58 %) tienen página en menos de 15 Wikipedias.

| Lengua | Autores | Poemas |
|---|---:|---:|
| árabe | 41 | 123 |
| azerí | 27 | 60 |
| persa | 27 | 76 |
| armenio | 17 | 42 |
| georgiano | 10 | 19 |
| turco | 8 | 16 |

### Ola 2: África, Oceanía, Asia, Europa y pueblos originarios

125 autores de 174 revisados y 206 poemas. 32 mujeres (26 %). 58 autores (46 %) tienen página en menos de 15 Wikipedias.

| Lengua | Autores | Poemas |
|---|---:|---:|
| inglés | 31 | 54 |
| hawaiano | 10 | 22 |
| árabe | 9 | 16 |
| griego antiguo | 6 | 9 |
| vietnamita | 6 | 6 |
| español | 4 | 31 |
| coreano | 4 | 5 |
| japonés | 4 | 4 |
| afrikáans | 3 | 5 |
| latín | 3 | 3 |
| hebreo | 3 | 3 |
| polaco | 3 | 3 |
| portugués | 2 | 4 |
| suajili | 2 | 3 |
| xhosa | 2 | 2 |
| maorí | 2 | 3 |
| tamil | 2 | 2 |
| griego moderno | 2 | 3 |
| ucraniano | 2 | 2 |
| sueco | 2 | 2 |
| noruego | 2 | 2 |
| islandés | 2 | 2 |
| francés | 1 | 2 |
| sánscrito | 1 | 1 |
| hindi | 1 | 1 |
| bengalí | 1 | 1 |
| urdu | 1 | 1 |
| malayo | 1 | 1 |
| tagalo | 1 | 1 |
| náhuatl | 1 | 1 |
| yidis | 1 | 1 |
| húngaro | 1 | 1 |
| rumano | 1 | 1 |
| búlgaro | 1 | 1 |
| esloveno | 1 | 1 |
| serbio | 1 | 1 |
| checo | 1 | 1 |
| danés | 1 | 1 |
| estonio | 1 | 1 |
| lituano | 1 | 1 |
| finés | 1 | 1 |

## Licencia de los textos

Los poemas son de dominio público. Las transcripciones vienen de Wikisource; el formato de Wikisource se publica con CC BY-SA 4.0, pero el texto de una obra en dominio público no adquiere derechos nuevos por transcribirse. Se conserva el enlace a cada revisión como crédito.
