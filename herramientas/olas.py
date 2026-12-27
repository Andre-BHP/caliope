"""Suma al corpus las olas del catalogo mundial (datos/olas/N.json). Se puede correr las veces que haga falta.

Uso:  .venv/Scripts/python herramientas/olas.py     (despues de preparar_corpus.py y antes de posiciones.py)
Entrada: datos/poemas.json, datos/olas/*.json, datos/investigacion/olaN.tsv
Salida:  datos/poemas.json y la seccion «Olas del catalogo mundial» de datos/CORPUS.md
"""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATOS = RAIZ / "datos"
LENGUA = {"es": "español", "en": "inglés", "fr": "francés", "pt": "portugués", "it": "italiano", "de": "alemán", "ru": "ruso", "zh": "chino clásico",
          "ar": "árabe", "fa": "persa", "tr": "turco", "az": "azerí", "hy": "armenio", "ka": "georgiano",
          "haw": "hawaiano", "af": "afrikáans", "sw": "suajili", "xh": "xhosa", "mi": "maorí", "grc": "griego antiguo", "la": "latín",
          "vi": "vietnamita", "ko": "coreano", "ja": "japonés", "ta": "tamil", "sa": "sánscrito", "hi": "hindi", "bn": "bengalí", "ur": "urdu", "mr": "maratí", "ms": "malayo", "tl": "tagalo", "nah": "náhuatl", "quy": "quechua", "he": "hebreo", "yi": "yidis", "el": "griego moderno", "pl": "polaco", "hu": "húngaro", "ro": "rumano", "bg": "búlgaro", "uk": "ucraniano", "sl": "esloveno", "sr": "serbio", "cs": "checo", "sv": "sueco", "no": "noruego", "da": "danés", "is": "islandés", "et": "estonio", "lt": "lituano", "fi": "finés"}
TITULO = "## Olas del catálogo mundial"


def main() -> None:
    ruta = DATOS / "poemas.json"
    d = json.loads(ruta.read_text(encoding="utf-8"))
    d["autores"] = [a for a in d["autores"] if "ola" not in a]
    d["poemas"] = [p for p in d["poemas"] if "ola" not in p]
    L = [TITULO, "", "Poetas buscados en Wikidata y Wikisource, región por región. Las fichas de todos los revisados, entren o no, están en `datos/investigacion/`.",
         "Los textos son la transcripción de Wikisource en su lengua y su escritura, sin la raya de alargar (tatweel) del árabe y el persa. Los hemistiquios van en renglones separados.",
         "Cuando no hay año de muerte sino siglo, la página muestra el siglo; el año aproximado solo sirve para ordenar.", ""]
    for f in sorted((DATOS / "olas").glob("*.json")):
        o = json.loads(f.read_text(encoding="utf-8"))
        ids = {a["id"] for a in d["autores"]} & {a["id"] for a in o["autores"]} | {p["id"] for p in d["poemas"]} & {p["id"] for p in o["poemas"]}
        if ids:
            raise SystemExit(f"{f.name}: ya estaban {sorted(ids)[:5]}")
        d["autores"] += o["autores"]
        d["poemas"] += o["poemas"]
        filas = [x.split("\t") for x in (DATOS / "investigacion" / f"ola{o['ola']}.tsv").read_text(encoding="utf-8").splitlines()]
        col = {n: k for k, n in enumerate(filas[0])}
        entra = [x for x in filas[1:] if x[col["estado"]] == "entra"]
        mujeres, pocos = sum(x[col["sexo_documentado"]] == "mujer" for x in entra), sum(int(x[col["wikipedias"]]) < 15 for x in entra)
        L += [f"### Ola {o['ola']}: {o['nombre']}", "", f"{len(o['autores'])} autores de {len(filas) - 1} revisados y {len(o['poemas'])} poemas. "
              f"{mujeres} mujeres ({round(100 * mujeres / len(entra))} %). {pocos} autores ({round(100 * pocos / len(entra))} %) tienen página en menos de 15 Wikipedias.", "",
              "| Lengua | Autores | Poemas |", "|---|---:|---:|"]
        au, po = collections.Counter(a["idioma"] for a in o["autores"]), collections.Counter(p["idioma"] for p in o["poemas"])
        L += [f"| {LENGUA[k]} | {n} | {po[k]} |" for k, n in au.most_common()] + [""]
    ruta.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    c = DATOS / "CORPUS.md"
    t = re.sub(rf"\n{re.escape(TITULO)}\n.*?(?=\n## (?!Olas)|\Z)", "", c.read_text(encoding="utf-8"), flags=re.S)
    t = re.sub(r"^\d+ poemas, \d+ autores, \d+ idiomas, \d+ países\.", f"{len(d['poemas'])} poemas, {len(d['autores'])} autores, {len({a['idioma'] for a in d['autores']})} idiomas, {len({a['paises'][0] for a in d['autores']})} países.", t, count=1, flags=re.M)
    c.write_text(t.replace("\n## Licencia de los textos", "\n" + "\n".join(L) + "\n## Licencia de los textos", 1), encoding="utf-8")
    print(len(d["poemas"]), "poemas;", len(d["autores"]), "autores")


if __name__ == "__main__":
    main()
