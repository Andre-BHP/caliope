"""Corrige en datos/poemas.json restos de la transcripción que no son del poema: números de estrofa y de verso pegados,
capitulares en dos mayúsculas («VErgine»), y en Corbière el medio verso que la fuente repite invisible para sangrar.
No toca palabras ni ortografía de época. Se puede correr las veces que sea; va después de olas.py."""
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RUTA = RAIZ / "datos" / "poemas.json"
ROMANOS = {"en-percy-bysshe-s-to-night", "en-percy-bysshe-s-stanzas-written-in-dej", "en-percy-bysshe-s-lines-far-far-away",
           "en-samuel-taylor--tell-s-birth-place", "en-samuel-taylor--a-christmas-carol", "en-john-milton-the-passion", "en-john-milton-sonnet-8"}
NUMEROS = {"en-phillis-wheatl-to-his-excellency-gene"}
ROMANO = re.compile(r"^(?:VIII|VII|VI|IV|IX|V|III|II|I)(?:\.\s*|(?=[A-Z][a-z]))(?=\S)")
CAPITULAR = re.compile(r"^([A-ZÀ-Þ])([A-ZÀ-Þ])(?=[a-zà-þ]+|-)")
# ortografía de Schiller («GOtt»), no capitular
SIN_CAPITULAR = {"de-friedrich-schi-der-abend"}
# no era suyo: es «The Morning Dream», de William Cowper, que venía dentro de un libro de Whittier
FUERA = {"en-john-greenleaf-poems-written-during-t"}
NUEVOS = RAIZ / "datos" / "erratas.json"


def limpia(i: str, texto: str) -> str:
    L = texto.split("\n")
    if i in ROMANOS:
        L = [ROMANO.sub("", x) for x in L]
        L = [x for x in L if x.strip() not in {"II", "III", "IV", "V"}]
    if i in NUMEROS:
        L = [re.sub(r"^\d+ +(?=[A-Z])", "", x) for x in L]
    if i.startswith(("it-", "en-john-milton")) and i not in SIN_CAPITULAR:
        L = [re.sub(r"^O D(?=olci sguardi)", "O d", re.sub(r"^OD(?=olci sguardi)", "O d", x)) for x in L]
        L = [CAPITULAR.sub(lambda m: m[1] + m[2].lower(), x) if k == 0 or not L[k - 1].strip() else x for k, x in enumerate(L)]
    if i.startswith("fr-tristan-corbie"):
        for k in range(len(L) - 1, 0, -1):
            antes = L[k - 1].strip()
            if len(antes) > 7 and L[k].startswith(antes) and L[k][len(antes):len(antes) + 1] not in ("", " ", ",", ";", ".", "!", "?", "…", ":", "»"):
                L[k] = L[k][len(antes):]
    return "\n".join(L)


def main() -> None:
    d = json.loads(RUTA.read_text(encoding="utf-8"))
    nuevos = json.loads(NUEVOS.read_text(encoding="utf-8"))
    ids = {p["id"] for p in d["poemas"]}
    k = next((k for k, p in enumerate(d["poemas"]) if p["id"] in FUERA), None)
    if k is not None:
        d["poemas"][k:k + 1] = [p for p in nuevos if p["id"] not in ids]
    n = 0
    for p in d["poemas"]:
        t = limpia(p["id"], p["texto"])
        n += t != p["texto"]
        if t != p["texto"]:
            print(" ", p["id"])
        p["texto"] = t
    RUTA.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    print(n, "textos corregidos;", len(d["poemas"]), "poemas")


if __name__ == "__main__":
    main()
