"""Hechos de cada autor para escribir su biografia: datos de Wikidata y entrada de Wikipedia (es, en), con su revision.
Una peticion a la vez, con pausa, sin datos personales. Lo bajado queda en .cache/bio y no se publica."""
import hashlib
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / ".cache" / "bio" / "hechos.json"
UA = "GalaxiaDePoemas/1.0 (proyecto escolar sin fines de lucro)"


def pedir(base: str, **p) -> dict:
    p |= {"format": "json", "formatversion": "2", "maxlag": "5"}
    guardado = SALIDA.parent / (hashlib.sha1((base + repr(sorted(p.items()))).encode()).hexdigest() + ".json")
    if guardado.exists():
        return json.loads(guardado.read_text(encoding="utf-8"))
    guardado.parent.mkdir(parents=True, exist_ok=True)
    for intento in range(10):
        try:
            r = urllib.request.Request(base + "?" + urllib.parse.urlencode(p), headers={"User-Agent": UA})
            d = json.load(urllib.request.urlopen(r, timeout=60))
            if "error" not in d:
                guardado.write_text(json.dumps(d), encoding="utf-8")
                time.sleep(4)
                return d
            print(d["error"].get("code"), file=sys.stderr)
        except urllib.error.HTTPError as e:
            espera = int(e.headers.get("Retry-After") or 0)
            print(base.split("/")[2], e.code, "Retry-After", espera, file=sys.stderr, flush=True)
            time.sleep(max(espera, 60 * (intento + 1)))
            continue
        except Exception as e:  # noqa: BLE001
            print(type(e).__name__, e, file=sys.stderr, flush=True)
        time.sleep(5 * 2 ** intento)
    raise SystemExit("sin respuesta")


def trozos(l: list, n: int):
    for i in range(0, len(l), n):
        yield l[i:i + n]


def main() -> None:
    autores = json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf-8"))["autores"]
    q = {a["id"]: a["wikidata"].rsplit("/", 1)[1] for a in autores}
    ent: dict = {}
    for g in trozos(sorted(set(q.values())), 50):
        ent |= pedir("https://www.wikidata.org/w/api.php", action="wbgetentities", ids="|".join(g), props="sitelinks|claims|labels", languages="es|en", sitefilter="eswiki|enwiki")["entities"]
    lugares: set = set()

    def valores(e: dict, p: str) -> list:
        return [c["mainsnak"]["datavalue"]["value"] for c in e.get("claims", {}).get(p, []) if c["mainsnak"].get("datavalue")]
    fichas: dict = {}
    for a, k in q.items():
        e = ent[k]
        f = {"qid": k, "wiki": {l: e.get("sitelinks", {}).get(l + "wiki", {}).get("title") for l in ("es", "en")}, "nombre": {l: v["value"] for l, v in e.get("labels", {}).items()},
             "imagen": (valores(e, "P18") or [None])[0], "genero": [v["id"] for v in valores(e, "P21")], "nace": [v["id"] for v in valores(e, "P19")][:1], "muere": [v["id"] for v in valores(e, "P20")][:1]}
        lugares |= set(f["nace"] + f["muere"])
        fichas[a] = f
    nombres: dict = {}
    for g in trozos(sorted(lugares), 50):
        for k, e in pedir("https://www.wikidata.org/w/api.php", action="wbgetentities", ids="|".join(g), props="labels", languages="es|en")["entities"].items():
            nombres[k] = {l: v["value"] for l, v in e.get("labels", {}).items()}
    for f in fichas.values():
        f["nace"], f["muere"] = [nombres.get(x) for x in f["nace"]], [nombres.get(x) for x in f["muere"]]
    for l in ("es", "en"):
        titulos = {f["wiki"][l]: a for a, f in fichas.items() if f["wiki"][l]}
        for g in trozos(list(titulos), 20):
            d = pedir(f"https://{l}.wikipedia.org/w/api.php", action="query", prop="extracts|revisions", rvprop="ids", exintro="1", explaintext="1", exlimit="20", titles="|".join(g))["query"]
            for p in d["pages"]:
                if p.get("title") in titulos:
                    fichas[titulos[p["title"]]].setdefault("texto", {})[l] = p.get("extract", "")
                    fichas[titulos[p["title"]]].setdefault("rev", {})[l] = p.get("revisions", [{}])[0].get("revid")
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(fichas, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(fichas), "autores;", sum(1 for f in fichas.values() if f.get("texto", {}).get("en")), "con entrada en ingles;", sum(1 for f in fichas.values() if f.get("texto", {}).get("es")), "en espanol")


if __name__ == "__main__":
    main()
