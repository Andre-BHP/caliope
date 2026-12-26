"""Baja de Wikidata (CC0) a los poetas muertos en 1925 o antes: las estrellas por explorar.
Una consulta a la vez, con pausa, y guarda cada respuesta en .cache/wd para no repetirla. La pagina nunca consulta a Wikidata.
Uso: python herramientas/explorar_bajar.py"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

SALIDA = Path(__file__).resolve().parent.parent / ".cache/wd"
AGENTE = "GalaxiaPoemas/0.1 (proyecto escolar sin fines de lucro; uso local)"
CORTES = [-4000, 900, 1200, 1400, 1500, 1560, 1600, 1630, 1660, 1690, 1720, 1750, 1775, 1795, 1810, 1822, 1833, 1842, 1850, 1857, 1864, 1870, 1876, 1881, 1886, 1890, 1894, 1898, 1902, 1905, 1908, 1911, 1914, 1917, 1919, 1921, 1923, 1926]


def anio(a):
    return f'"{"-" if a < 0 else ""}{abs(a):04d}-01-01T00:00:00Z"^^xsd:dateTime'


def base(a, b):
    return f"?p wdt:P106 wd:Q49757; wdt:P570 ?m . FILTER(?m >= {anio(a)} && ?m < {anio(b)}) hint:Prior hint:rangeSafe true . "


CONSULTAS = {
    "gente": lambda w: f"SELECT DISTINCT ?p ?f ?fp ?n ?np ?s ?k WHERE {{ {w} ?p wdt:P31 wd:Q5; wikibase:sitelinks ?k; p:P570/psv:P570 [ wikibase:timeValue ?f; wikibase:timePrecision ?fp ] . OPTIONAL {{ ?p p:P569/psv:P569 [ wikibase:timeValue ?n; wikibase:timePrecision ?np ] }} OPTIONAL {{ ?p wdt:P21 ?s }} }}",
    "nombre": lambda w: f'SELECT DISTINCT ?p ?l WHERE {{ {w} ?p rdfs:label ?l . FILTER(LANG(?l) IN ("es","en","mul")) }}',
    "propio": lambda w: f"SELECT DISTINCT ?p ?l WHERE {{ {w} ?p wdt:P1559 ?l }}",
    "lugar": lambda w: f'SELECT DISTINCT ?p ?q ?l ?c ?cl WHERE {{ {w} ?p wdt:P19 ?q . ?q rdfs:label ?l . FILTER(LANG(?l) IN ("es","en")) OPTIONAL {{ ?q wdt:P17 ?c . ?c rdfs:label ?cl . FILTER(LANG(?cl) = LANG(?l)) }} }}',
    "pais": lambda w: f'SELECT DISTINCT ?p ?q ?l WHERE {{ {w} ?p wdt:P27 ?q . ?q rdfs:label ?l . FILTER(LANG(?l) IN ("es","en")) }}',
    "lengua": lambda w: f'SELECT DISTINCT ?p ?q WHERE {{ {w} ?p wdt:P1412 ?q }}',
    "materna": lambda w: f'SELECT DISTINCT ?p ?q WHERE {{ {w} ?p wdt:P6886 ?q }}',
    "fuente": lambda w: f'SELECT DISTINCT ?p ?u WHERE {{ {w} ?u schema:about ?p . FILTER(CONTAINS(STR(?u), "wikisource.org/")) }}',
}


def pide(q):
    d = urllib.parse.urlencode({"query": q, "format": "json"}).encode()
    r = urllib.request.Request("https://query.wikidata.org/sparql", d, {"User-Agent": AGENTE, "Accept": "application/sparql-results+json"})
    for vez in range(5):
        try:
            with urllib.request.urlopen(r, timeout=90) as x:
                return json.load(x)["results"]["bindings"]
        except urllib.error.HTTPError as e:
            espera = int(e.headers.get("Retry-After") or 0) or 20 * (vez + 1)
            print("  ", e.code, "espera", espera, flush=True)
            if e.code == 403:
                raise
            time.sleep(min(espera, 300))
        except (TimeoutError, OSError, json.JSONDecodeError) as e:
            print("  ", type(e).__name__, flush=True)
            time.sleep(20 * (vez + 1))
    return None


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    for a, b in zip(CORTES, CORTES[1:]):
        for nombre, arma in CONSULTAS.items():
            f = SALIDA / f"{nombre}_{a}_{b}.json"
            if f.exists():
                continue
            t0 = time.time()
            filas = pide(arma(base(a, b)))
            if filas is None:
                print("FALLA", f.name, flush=True)
                continue
            f.write_text(json.dumps(filas, ensure_ascii=False), encoding="utf8")
            print(f.name, len(filas), f"{time.time() - t0:.1f}s", flush=True)
            time.sleep(max(2, time.time() - t0))
    # el nombre de cada lengua, una sola vez
    qs = sorted({x["q"]["value"].rsplit("/", 1)[1] for n in ("lengua", "materna") for f in SALIDA.glob(n + "_*.json") for x in json.loads(f.read_text(encoding="utf8")) if x["q"]["type"] == "uri"})
    filas = pide("SELECT ?q ?l WHERE { VALUES ?q { " + " ".join("wd:" + q for q in qs) + ' } ?q rdfs:label ?l . FILTER(LANG(?l) IN ("es","en")) }')
    (SALIDA / "nombres-de-lengua.json").write_text(json.dumps(filas, ensure_ascii=False), encoding="utf8")
    (SALIDA / "fecha.txt").write_text(time.strftime("%Y-%m-%d"), encoding="utf8")


if __name__ == "__main__":
    main()
