"""Revisa las biografias de datos/idiomas/fichas y las une con sus fuentes (paginas fijas de Wikipedia) y su retrato.

`## autor | titulo en espanol del poema para empezar` y dos renglones: espanol e ingles. De 80 a 120 palabras; menos si se sabe poco.
"""
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FICHAS = RAIZ / "datos" / "idiomas" / "fichas"


def leer() -> dict:
    todo: dict = {}
    for f in sorted(FICHAS.glob("*.txt")):
        l = [x for x in f.read_text(encoding="utf-8").split("\n") if x.strip()]
        for k in range(0, len(l), 3):
            if not l[k].startswith("## ") or any(x.startswith("## ") for x in l[k + 1:k + 3]):
                raise SystemExit(f"{f.name}: ficha incompleta cerca de «{l[k][:60]}»")
            a, _, empezar = l[k][3:].partition("|")
            if a.strip() in todo:
                raise SystemExit("repetida " + a)
            todo[a.strip()] = {"empezar": empezar.strip(), "es": l[k + 1].strip(), "en": l[k + 2].strip()}
    return todo


def titulos() -> dict:
    return {i: (es, en) for i, es, en in (l.split("\t") for l in (RAIZ / "datos/idiomas/titulos.tsv").read_text(encoding="utf-8").splitlines())}


def poema_inicial(autor: str, empezar: str, poemas: list, tit: dict) -> str | None:
    """El poema cuyo titulo (en espanol u original) empieza asi."""
    if not empezar:
        return None
    if empezar in tit:
        return empezar
    limpio = lambda s: re.sub(r"[«»“”\"¡¿]", "", s).lower().strip()  # noqa: E731
    for p in poemas:
        if p["autor"] == autor and (limpio(tit[p["id"]][0]).startswith(limpio(empezar)) or limpio(p["titulo"]).startswith(limpio(empezar))):
            return p["id"]
    raise SystemExit(f"{autor}: no hay poema «{empezar}»")


if __name__ == "__main__":
    d = json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf-8"))
    f, t = leer(), titulos()
    autores = [a["id"] for a in d["autores"]]
    for a, x in f.items():
        if a not in autores:
            print("no existe", a)
            continue
        poema_inicial(a, x["empezar"], d["poemas"], t)
        n = [len(x[l].split()) for l in ("es", "en")]
        if min(n) < 80 or max(n) > 120:
            print(a, n)
    print(len(f), "fichas; faltan", len([a for a in autores if a not in f]))
