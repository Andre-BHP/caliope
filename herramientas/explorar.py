"""Arma las estrellas por explorar con lo bajado de Wikidata (.cache/wd). Sale public/datos/explorar.json, por columnas para que pese poco.
Dato que falta, no se pone. Fuera: duplicados, fechas imposibles, siglo XX sin anio y quien ya tiene poemas aqui."""
import gzip
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
WD = RAIZ / ".cache/wd"

# Poetas que no se pueden leer aqui por derechos: una estrella distinta, al final de la lista. Ni un verso suyo, tampoco en la biografia.
APARTE = {34189: {
    "nombre": "Pablo Neruda", "vida": (1904, 1973), "lugar": ("Parral, Chile", "Parral, Chile"), "lengua": "español",
    "es": "Nació en Parral en 1904 y creció en Temuco. Su nombre de nacimiento era Ricardo Eliécer Neftalí Reyes Basoalto. En 1924 publicó el libro de amor que lo hizo famoso. Fue cónsul en Asia, en España y en México, y senador en Chile. En 1939 organizó el viaje del Winnipeg, el barco que llevó a Chile a unos 2,000 refugiados españoles. Recibió el Premio Nobel de Literatura en 1971. Murió en Santiago el 23 de septiembre de 1973, doce días después del golpe militar.",
    "en": "He was born in Parral in 1904 and grew up in Temuco. His birth name was Ricardo Eliécer Neftalí Reyes Basoalto. In 1924 he published the book of love poems that made him famous. He was a consul in Asia, Spain and Mexico, and a senator in Chile. In 1939 he organised the voyage of the Winnipeg, the ship that took some 2,000 Spanish refugees to Chile. He received the Nobel Prize in Literature in 1971. He died in Santiago on 23 September 1973, twelve days after the military coup.",
    "libre": ["Sus poemas tienen derechos: serán libres en Chile en 2044 (vida del autor más 70 años) y en México en 2074 (más 100).", "His poems are under copyright: they will be free in Chile in 2044 (life of the author plus 70 years) and in Mexico in 2074 (plus 100)."],
    "enlaces": [["Fundación Pablo Neruda", "https://fundacionneruda.org/"], ["Wikipedia (es)", "https://es.wikipedia.org/w/index.php?oldid=176880094"]],
}}


def filas(nombre):
    for f in sorted(WD.glob(f"{nombre}_*.json")):
        yield from json.loads(f.read_text(encoding="utf8"))


def qid(x):
    return x["value"].rsplit("/", 1)[1]


def fecha(v, p):
    """(anio, precision): 9 o mas, anio; 8, decada; 7, siglo. None si no sirve."""
    if not v or v["type"] != "literal":
        return None
    m = re.match(r"(-?)(\d+)-", v["value"])
    if not m:
        return None
    a, p = int(m[2]) * (-1 if m[1] else 1), int(p["value"])
    if p >= 9:
        return a, 9
    if p == 8:
        return a // 10 * 10, 8
    if p == 7:
        return ((abs(a) + 99) // 100) * (1 if a > 0 else -1), 7
    return None


def ultimo(f):
    a, p = f
    return a if p == 9 else a + 9 if p == 8 else a * 100 if a > 0 else (a + 1) * 100


def primero(f):
    a, p = f
    return a if p != 7 else (a - 1) * 100 + 1 if a > 0 else a * 100


def liso(s):
    s = unicodedata.normalize("NFKD", s.lower())
    return re.sub(r"[^\w]+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip()


def dos(nombre, campo="q"):
    """por persona, lista de (qid, {lengua: nombre})"""
    r = defaultdict(dict)
    for x in filas(nombre):
        r[qid(x["p"])].setdefault(qid(x[campo]), {})[x["l"]["xml:lang"]] = x["l"]["value"]
    return r


def en_espanol(lugares: list) -> None:
    """Muchos lugares sin nombre en espanol traen tambien el pais en ingles («Lutynia, Poland»): se toma el que usan los demas."""
    formas = defaultdict(Counter)
    for es, en in lugares:
        if ", " in es and ", " in en:
            formas[en.rsplit(", ", 1)[1]][es.rsplit(", ", 1)[1]] += 1
    pais = {en: max((x for x in c if x != en), key=c.get) for en, c in formas.items() if any(x != en for x in c)}
    pais |= {"United Arab Emirates": "Emiratos Árabes Unidos", "Kingdom of Hungary": "Reino de Hungría", "Ethiopia": "Etiopía", "Mughal Empire": "Imperio mogol", "British India": "India británica"}
    for x in lugares:
        x[1] = x[1].replace("Kazerun7kj", "Kazerun")  # una travesura en Wikidata
        if ", " in x[0]:
            sitio, p = x[0].rsplit(", ", 1)
            x[0] = f"{sitio}, {re.sub(r'^(.+) dynasty$', r'dinastía \1', pais.get(p, p))}"


def main():
    gente = {}
    for x in filas("gente"):
        g = gente.setdefault(qid(x["p"]), {"m": [], "n": [], "k": 0, "s": set()})
        g["k"] = max(g["k"], int(x["k"]["value"]))
        if (f := fecha(x["f"], x["fp"])):
            g["m"].append(f)
        if "n" in x and (f := fecha(x["n"], x["np"])):
            g["n"].append(f)
        if "s" in x and x["s"]["type"] == "uri":
            g["s"].add(qid(x["s"]))
    nombres, propio = defaultdict(dict), {}
    for x in filas("nombre"):
        nombres[qid(x["p"])][x["l"]["xml:lang"]] = x["l"]["value"]
    for x in filas("propio"):
        propio.setdefault(qid(x["p"]), x["l"]["value"])
    lugares, paises, lenguas, de_lengua = dos("lugar"), dos("pais"), defaultdict(dict), defaultdict(dict)
    if (WD / "nombres-de-lengua.json").exists():
        for x in json.loads((WD / "nombres-de-lengua.json").read_text(encoding="utf8")):
            de_lengua[qid(x["q"])][x["l"]["xml:lang"]] = x["l"]["value"]
    pais_de = {}
    for x in filas("lugar"):
        if "cl" in x:
            pais_de.setdefault(qid(x["q"]), {})[x["l"]["xml:lang"]] = x["cl"]["value"]
    materna = {(qid(x["p"]), qid(x["q"])) for x in filas("materna")}
    for x in [*filas("lengua"), *filas("materna")]:
        if qid(x["q"]) in de_lengua:
            lenguas[qid(x["p"])][qid(x["q"])] = de_lengua[qid(x["q"])]
    fuente = defaultdict(list)
    for x in filas("fuente"):
        fuente[qid(x["p"])].append(x["u"]["value"])

    fuera, vistos, salen = Counter(), {}, []
    ya = json.loads((RAIZ / "public/datos/galaxia.json").read_text(encoding="utf8"))["autores"]
    tenemos = {(liso(a["nombre"]), a["muerte"]) for a in ya}
    q_tenemos = {a["wikidata"].rsplit("/", 1)[1] for a in json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf8"))["autores"] if a.get("wikidata")}
    for q, g in gente.items():
        n = nombres.get(q, {})
        nombre = n.get("es") or n.get("mul") or n.get("en")
        latino = nombre and sum(c.isascii() or unicodedata.name(c, "").startswith("LATIN") for c in nombre) > len(nombre) * 0.6
        if not latino:
            fuera["sin nombre en letra latina"] += 1
            continue
        if re.fullmatch(r"Q\d+", nombre) or re.search(r"an[oó]nim|anonymous|unknown|desconocid", nombre, re.I):
            fuera["sin nombre propio"] += 1
            continue
        if not g["m"]:
            fuera["muerte imprecisa"] += 1
            continue
        # la fecha mas precisa; si hay varias, la ultima: todas deben ser de 1925 o antes
        m = max(g["m"], key=lambda f: (f[1], ultimo(f)))
        if max(ultimo(f) for f in g["m"]) > 1925:
            fuera["alguna fecha pasa de 1925"] += 1
            continue
        nac = max(g["n"], key=lambda f: (f[1], f[0])) if g["n"] else None
        if nac and not (0 <= ultimo(m) - primero(nac) and (nac[1] < 9 or m[1] < 9 or 8 <= m[0] - nac[0] <= 112)):
            fuera["edad imposible"] += 1
            continue
        if q in q_tenemos or (liso(nombre), m[0]) in tenemos or (n.get("en") and (liso(n["en"]), m[0]) in tenemos):
            fuera["ya tiene poemas aqui"] += 1
            continue
        g.update(nombre=nombre, m=m, nac=nac)
        if ultimo(m) < -800 and g["k"] < 5:
            fuera["mas leyenda que persona: antes de 800 a. C. y casi sin fuentes"] += 1
            continue
        clave = (liso(nombre), nac, m)
        if nac and clave in vistos:
            fuera["duplicado"] += 1
            if g["k"] > gente[vistos[clave]]["k"]:
                salen.remove(vistos[clave])
                salen.append(q)
                vistos[clave] = q
            continue
        vistos[clave] = q
        salen.append(q)
    # los mas viejos primero: asi los anios van en diferencias chicas
    salen.sort(key=lambda q: (ultimo(gente[q]["m"]), int(q[1:])))

    tabla, orden = {"lugar": {}, "lengua": {}}, {"lugar": [], "lengua": []}

    def indice(cual, par):
        if par not in tabla[cual]:
            tabla[cual][par] = len(orden[cual])
            orden[cual].append(par)
        return tabla[cual][par]

    def bilingue(d):
        es, en = d.get("es") or d.get("en"), d.get("en") or d.get("es")
        return es, en

    col = {k: [] for k in ("q", "n", "o", "a", "b", "p", "l", "w")}
    wikis = []
    for q in salen:
        g = gente[q]
        col["q"].append(int(q[1:]))
        col["n"].append(g["nombre"])
        o = propio.get(q, "")
        col["o"].append(o if o and liso(o) != liso(g["nombre"]) and not all(unicodedata.name(c, "").startswith("LATIN") or not c.isalpha() for c in o) else 0)
        col["a"].append(0 if not g["nac"] else g["nac"][0] if g["nac"][1] == 9 else [g["nac"][0], g["nac"][1]])
        col["b"].append(g["m"][0] if g["m"][1] == 9 else [g["m"][0], g["m"][1]])
        lug = 0
        if lugares.get(q):
            ql, d = next(iter(sorted(lugares[q].items())))
            es, en = bilingue(d)
            pes, pen = bilingue(pais_de.get(ql, {})) if ql in pais_de else (None, None)
            lug = 1 + indice("lugar", (f"{es}, {pes}" if pes and pes != es else es, f"{en}, {pen}" if pen and pen != en else en))
        elif paises.get(q):
            lug = 1 + indice("lugar", bilingue(next(iter(sorted(paises[q].items())))[1]))
        col["p"].append(lug)
        ls = sorted(lenguas.get(q, {}).items(), key=lambda x: ((q, x[0]) not in materna, x[0]))
        # con varias lenguas y ninguna materna no se sabe en cual escribio: se dicen todas (hasta tres)
        ls = ls[:1] if ls and (q, ls[0][0]) in materna else ls[:3]
        col["l"].append([indice("lengua", bilingue(d)) for _, d in ls] if len(ls) != 1 else indice("lengua", bilingue(ls[0][1])))
        w = sorted(fuente.get(q, []))
        if w:
            m = re.match(r"https://([\w-]*)\.?wikisource\.org/wiki/(.+)", w[0])
            wikis.append([len(col["q"]) - 1, m[1], m[2].replace("_", " ")] if m else None)
    del col["w"]
    orden["lugar"] = [list(x) for x in orden["lugar"]]
    en_espanol(orden["lugar"])
    vanos = {k + 1 for k, x in enumerate(orden["lugar"]) if re.match(r"siglo |\d+$", x[0])}  # siglos y años puestos como lugar
    col["p"] = [0 if k in vanos else k for k in col["p"]]
    datos = {"fecha": (WD / "fecha.txt").read_text() if (WD / "fecha.txt").exists() else None, **col, "lugares": orden["lugar"], "lenguas": orden["lengua"], "wikisource": [w for w in wikis if w]}
    from urllib.parse import unquote
    for w in datos["wikisource"]:
        w[2] = unquote(w[2])
    datos["aparte"] = {}
    for q, x in APARTE.items():
        datos["lugares"].append(list(x["lugar"]))
        for k, v in zip("qnoabpl", (q, x["nombre"], 0, *x["vida"], len(datos["lugares"]), next(i for i, y in enumerate(datos["lenguas"]) if y[0] == x["lengua"]))):
            datos[k].append(v)
        datos["aparte"][q] = {k: x[k] for k in ("es", "en", "libre", "enlaces")}
    t = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    (RAIZ / "public/datos/explorar.json").write_text(t, encoding="utf8", newline="")
    print(len(gente), "bajados;", len(salen), "salen;", dict(fuera))
    print(len(orden["lugar"]), "lugares;", len(orden["lengua"]), "lenguas;", len(datos["wikisource"]), "con Wikisource;", round(len(t.encode()) / 1e6, 2), "MB;", len(gzip.compress(t.encode(), 9)) // 1024, "KB comprimido")


if __name__ == "__main__":
    main()
