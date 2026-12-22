"""Poemas largos por partes (cantos, libros, capitulos): las ciudades de cada planeta.

Uso:  .venv/Scripts/python herramientas/largos.py
Salida: datos/crudo/largos.json

Cada obra se lee parte por parte de Wikisource (volcado local para es, pt, it;
API con cache para en y ru). Mismas reglas que el resto del corpus: autor muerto
en 1925 o antes (Wikidata P570) y solo texto original, sin traducciones.
Una obra muy larga en varias secciones (la Divina Comedia) se parte en un
planeta por seccion; cada canto es una ciudad.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import recolectar as R  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent


def romano(k: int) -> str:
    res = ""
    for v, l in [(40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]:
        while k >= v:
            res, k = res + l, k - v
    return res


def romanos(n: int) -> list[str]:
    return [romano(k) for k in range(1, n + 1)]


def partes(raiz: str, sufijos: list[str], nombre) -> list[tuple[str, str]]:
    return [(f"{raiz}/{s}", nombre(i, s)) for i, s in enumerate(sufijos, 1)]


# (idioma, pagina de autor, titulo del planeta, [(pagina de la parte, nombre de la ciudad)])
R_ = romanos
OBRAS = [
    ("it", "Autore:Dante Alighieri", "Inferno", partes("Divina Commedia (Guerri)/Inferno", [f"Canto {r}" for r in R_(34)], lambda i, s: s)),
    ("it", "Autore:Dante Alighieri", "Purgatorio", partes("Divina Commedia (Guerri)/Purgatorio", [f"Canto {r}" for r in R_(33)], lambda i, s: s)),
    ("it", "Autore:Dante Alighieri", "Paradiso", partes("Divina Commedia (Guerri)/Paradiso", [f"Canto {r}" for r in R_(33)], lambda i, s: s)),
    ("pt", "Autor:Luís Vaz de Camões", "Os Lusíadas", partes("Os Lusíadas (grafia atualizada)", R_(10), lambda i, s: f"Canto {s}")),
    ("es", "Autor:Alonso de Ercilla", "La Araucana, primera parte", partes("La araucana primera parte", R_(15), lambda i, s: f"Canto {s}")),
    ("es", "Autor:Alonso de Ercilla", "La Araucana, segunda parte", partes("La araucana segunda parte", R_(29)[15:], lambda i, s: f"Canto {s}")),
    ("es", "Autor:Alonso de Ercilla", "La Araucana, tercera parte", partes("La araucana tercera parte", R_(37)[29:], lambda i, s: f"Canto {s}")),
    ("es", "Autor:José Hernández", "El Gaucho Martín Fierro", partes("El Gaucho Martín Fierro (1894)", R_(13), lambda i, s: f"Canto {s}")),
    ("es", "Autor:José Hernández", "La vuelta de Martín Fierro", partes("La vuelta de Martín Fierro (1879)", [str(n) for n in range(1, 34)], lambda i, s: f"Canto {romano(int(s))}")),
    ("en", "Author:John Milton", "Paradise Lost", partes("Paradise Lost (1674)", [f"Book {r}" for r in R_(12)], lambda i, s: s)),
    ("ru", "Автор:Александр Сергеевич Пушкин", "Евгений Онегин",
     [(f"Евгений Онегин (Пушкин)/ПСС 1977 (СО)/Глава {n}", f"Глава {romano(n)}") for n in range(1, 9)]),
    # la primera edicion trae doce poemas sin titulo propio: cada uno se llama por su primer verso
    ("en", "Author:Walt Whitman", "Leaves of Grass", partes("Leaves of Grass (1855)", [
        "I celebrate myself", "Come closer to me", "To think of time", "I wander all night in my vision",
        "The bodies of men and women engirth me", "Sauntering the pavement or riding the country byroad here",
        "Suddenly out of its stale and drowsy lair", "Clear the way there Jonathan!", "There was a child went forth every day",
        "Who learns my lesson complete?", "Great are the myths", "A young man came to me"], lambda i, s: s)),
]


def tag_poem(wt: str) -> list[str]:
    """Bloque {{#tag:poem|...}} de la edicion de 1977 de Oneguin: fuera titulo, epigrafe (es de otros autores),
    notas y renglones de puntos; el numero de estrofa pasa a ser una linea en blanco."""
    ini = re.search(r"\{\{#tag:poem\|", wt)
    if not ini:
        return []
    wt = re.sub(r"<ref[^>/]*/>|<ref[^>]*>.*?</ref>", "", wt[ini.end():], flags=re.S | re.I)
    nivel, j = 1, 0
    while j < len(wt) and nivel:
        if wt.startswith("{{", j): nivel += 1; j += 2
        elif wt.startswith("}}", j): nivel -= 1; j += 2
        else: j += 1
    t = wt[:j - 2]
    plantilla = r"\{\{\s*%s\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}"
    t = re.sub(plantilla % "эпиграф", "", t, flags=re.I)
    t = re.sub(plantilla % "poem-(?:section|title)", "\n", t, flags=re.I)
    t = re.sub(plantilla % "ext", "", t, flags=re.I)
    t = re.sub(plantilla % "indent", "", t, flags=re.I)
    t = re.sub(plantilla % "(?:razr|re)", lambda m: m.group(1).split("|")[-1], t, flags=re.I)
    return [t]


def extraer(w: str, pagina: dict) -> str:
    """Texto en verso de una parte: <poem>, paginas escaneadas o cuerpo con <br>."""
    wt = pagina["wt"]
    bloques = tag_poem(wt) or R.bloques_poema(wt)
    if not bloques:
        trans = R.paginas_transcluidas(w, wt, 60)
        if trans:
            esc = R.contenidos(w, sorted({t[0] for t in trans}))
            cuerpo = "\n".join(R.cuerpo_pagina_escaneada(esc.get(t[0], {}).get("wt", ""), t[1], t[2]) for t in trans)
            bloques = R.bloques_poema(cuerpo) or [cuerpo]
    if not bloques:
        cuerpo = re.sub(r"^\s*\{\{(?:[^{}]|\{\{[^{}]*\}\})*\}\}", "", wt, flags=re.S)
        bloques = [re.split(r"\n==|\[\[(?:Category|Categoría|Categoria|Категория):", cuerpo)[0]]
    texto = R.wikitexto_a_texto("\n\n".join(bloques))
    lineas = []
    for l in texto.split("\n"):
        l = l.strip()
        # marcas de tabla wiki (La Araucana) y numeros de verso pegados (Paradise Lost: "5Restore")
        if re.fullmatch(r"\{\||\|\}|\|-", l):
            continue
        l = re.sub(r"^\|(?:colspan=\d+\|)?", "", l).strip()
        m = re.match(r"^(\d{1,4})(?=[^\d\s.,;:])", l)
        if m and int(m.group(1)) % 5 == 0:
            l = l[m.end():]
        if re.fullmatch(r"[\d\s.:]+|[IVXLC]+\.?", l):  # numeros de estrofa o de verso sueltos
            continue
        if re.fullmatch(r"(?:right|left|thumb)?\|?\.?\d*(?:em|px)", l):  # medidas de plantillas
            continue
        lineas.append(l)
    texto = re.sub(r"\n{3,}", "\n\n", "\n".join(lineas)).strip()
    return texto


def main():
    obras = []
    for w, autor, titulo, lista in OBRAS:
        info = R.info_autor(w, autor)
        if "error" in info or not info.get("muerte") or info["muerte"] > R.LIMITE_MUERTE:
            print(f"[{w}] FUERA {titulo}: {info.get('error') or info.get('muerte')}", flush=True)
            continue
        pags = R.contenidos(w, [p for p, _ in lista])
        hechas = []
        for p, nombre in lista:
            pag = pags.get(p)
            if not pag:
                print(f"  falta {p}", flush=True)
                continue
            if R.TRADUCCION.search(pag["wt"]):
                print(f"  traduccion {p}", flush=True)
                continue
            texto = extraer(w, pag)
            if titulo == "Leaves of Grass":  # seis de los doce repiten el titulo del libro como encabezado
                texto = re.sub(r"^Leaves of Grass\.\s*", "", texto)
            if "Martín Fierro" in titulo:  # parametro de una plantilla de tamano que quedo al final
                texto = re.sub(r"\n+grande\s*$", "", texto)
            texto = re.sub(r"^.*?\.(?:jpe?g|gif|png)\s*", "", texto, flags=re.I | re.M)
            n = len([l for l in texto.split("\n") if l.strip()])
            if n < 8 or not R.idioma_ok(texto, w):
                print(f"  sin texto util {p} ({n} versos)", flush=True)
                continue
            hechas.append({"nombre": nombre, "pagina": pag["titulo"], "revid": pag["revid"], "texto": texto, "versos": n})
        R.bd().commit()
        total = sum(h["versos"] for h in hechas)
        print(f"[{w}] {info['nombre']}: {titulo}, {len(hechas)}/{len(lista)} partes, {total} versos", flush=True)
        if len(hechas) >= max(2, len(lista) // 2) and total / len(hechas) >= 40:
            obras.append({"idioma": w, "autor": {**info, "idioma": w, "pedida": autor}, "titulo": titulo, "partes": hechas})
    paises = R.etiquetas_pais({q for o in obras for q in o["autor"]["paises_qid"]})
    for o in obras:
        o["autor"]["paises"] = [paises.get(q, q) for q in o["autor"].pop("paises_qid")]
    (RAIZ / "datos" / "crudo" / "largos.json").write_text(json.dumps({"obras": obras}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("obras:", len(obras), flush=True)


if __name__ == "__main__":
    main()
