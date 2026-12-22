"""Poemas elegidos a mano que las reglas generales dejan fuera por su formato.

Uso:  .venv/Scripts/python herramientas/agregados.py     (despues de recolectar.py: usa su cache de paginas)
Salida: datos/crudo/agregados.json

- «La suave patria» (Ramon Lopez Velarde, muerto en 1921): la pagina trae rotulos de acto y no usa <poem>.
  Cada parte (proemio, actos, intermedio) es una ciudad.
- «Rimas» I a LXXVI (Gustavo Adolfo Becquer, muerto en 1870): se copian de las paginas escaneadas de la edicion
  impresa de 1885 (Obras de Becquer, vol. 3), con su ortografia, y se cotejan verso por verso con otra edicion
  impresa, la de Editorial Claridad (1925). Las diferencias quedan en revision/COTEJO_BECQUER.md. Si una rima no
  aparece en las dos, el programa se detiene.
"""
from __future__ import annotations

import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import recolectar as R  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent


def romano(n: int) -> str:
    r = ""
    for v, l in ((50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")):
        while n >= v:
            r, n = r + l, n - v
    return r


def versos_de(trozos: list[str]) -> str:
    """Une los trozos de una rima repartida en varias paginas: «comienzo=seguir» continua la estrofa anterior."""
    res = ""
    for wt in trozos:
        wt = re.sub(r"<noinclude>.*?</noinclude>|<section[^>]*/>|\{\{t3\|[^{}]*\}\}|\[\[Archivo:[^\]]*\]\]", "", wt, flags=re.S)
        for cuerpo in re.split(r"(?=\{\{poema\|)", wt):
            t = re.sub(r"^(?:_\d+|<>|poema\|)|\{bastardilla\}", "", R.wikitexto_a_texto(cuerpo), flags=re.M)  # adornos y separadores
            t = re.sub(r"\n{3,}", "\n\n", t).strip()
            if t:
                res += ("" if not res else "\n" if re.match(r"\{\{poema\|[^\n]*comienzo=seguir", cuerpo) else "\n\n") + t
    return res.strip()


def por_rima(patron: str, desde: int, hasta: int) -> dict[str, dict]:
    """Rimas de una edicion escaneada, cortadas por su numero romano y con las paginas que ocupa cada una."""
    res: dict[str, dict] = {}
    actual = None
    for k in range(desde, hasta + 1):
        pag = R.local("es", patron.format(k))
        if not pag:
            continue
        wt = re.sub(r"<noinclude>.*?</noinclude>", "", pag["wt"], flags=re.S)
        wt = re.sub(r"\{\{t3\|\{\{corr\|[^|{}]*\|([IVXLC]+)\}\}\}\}", r"{{t3|\1}}", wt)  # numero mal impreso, ya corregido en la fuente
        corte = re.split(r"\{\{t3\|([IVXLC]+)\.?\}\}", wt)
        for n, trozo in zip([None] + corte[1::2], corte[::2]):
            if n:
                assert n not in res, f"rima {n} dos veces en {patron}"
                actual = res[n] = {"trozos": [], "paginas": [], "pag": pag}
            if actual and "{{poema" in trozo:
                actual["trozos"].append(trozo)
                actual["paginas"].append(k)
    return res


# Palabras cortadas o cambiadas por una letra en la transcripcion de 1885. Se leen con la edicion de 1925, que las trae enteras.
CORREGIDAS = {
    ("XIV", "en la noc"): "en la noche", ("XXI", "proguntas"): "preguntas", ("XXXVI", "de nuestros agravios en un libro"): "Si de nuestros agravios en un libro",
    ("XLII", "en las entrañ"): "en las entrañas;", ("XLII", "comprend por"): "comprendí por",
}


def rimas() -> dict:
    # se lee el tomo corrido y no las subpaginas «Rimas (Bécquer, 1885)/Rima N»: la de la L trae solo la mitad
    tomo = por_rima("Página:Obras de Bécquer - Vol. 3.djvu/{}", 141, 218)
    otra = por_rima("Página:Rimas - Los Poetas Vol. 32.pdf/{}", 3, 85)
    plano = lambda l: re.sub(r"\W+", "", "".join(c for c in unicodedata.normalize("NFKD", l.lower()) if not unicodedata.combining(c)))  # noqa: E731
    partes, informe = [], []
    for k in range(1, 77):
        n = romano(k)
        pag, t = tomo[n]["pag"], versos_de(tomo[n]["trozos"])
        for (rima, mal), bien in CORREGIDAS.items():
            if rima == n:
                assert len(re.findall(re.escape(mal) + r"(?!\w)", t)) == 1 and bien.strip(";") in versos_de(otra[n]["trozos"]), (n, mal)
                t = re.sub(re.escape(mal) + r"(?!\w)", bien, t)
        a, b = [l for l in t.split("\n") if l.strip()], [l for l in versos_de(otra[n]["trozos"]).split("\n") if l.strip()]
        igual = difflib.SequenceMatcher(None, [plano(x) for x in a], [plano(x) for x in b], autojunk=False)
        pa = difflib.SequenceMatcher(None, "".join(map(plano, a)), "".join(map(plano, b)), autojunk=False).ratio()
        assert a and b and pa > 0.8, f"Rima {n} sin respaldo en las dos ediciones ({pa:.2f})"
        informe.append((n, len(a), tomo[n]["paginas"], pa,
                        [(" / ".join(a[i:j]), " / ".join(b[x:y])) for o, i, j, x, y in igual.get_opcodes() if o != "equal"]))
        partes.append({"nombre": f"Rima {n}", "pagina": pag["titulo"], "revid": pag["revid"], "texto": t, "versos": len(a)})
    L = ["# Cotejo de las Rimas de Bécquer", "",
         "Texto de la página: *Obras de Gustavo A. Bécquer*, tomo tercero (Madrid, Librería de Fernando Fe, 1885), con su ortografía.",
         "Comparado con *Rimas* (Buenos Aires, Editorial Claridad, 1925). No se cuentan acentos, mayúsculas ni puntuación. Donde difieren manda la edición de 1885, salvo cinco palabras cortadas o con una letra cambiada en su transcripción, que se completaron con la de 1925: " + "; ".join(f"{r}, «{m}» por «{b}»" for (r, m), b in CORREGIDAS.items()) + ".",
         "Ambas ediciones se leyeron en la transcripción de Wikisource, página por página, no en la imagen escaneada. Lo genera `herramientas/agregados.py`.", "",
         f"Rimas idénticas en las dos: {sum(not d for *_, d in informe)} de {len(informe)}.", "",
         "| Rima | Versos | Página del escaneo | Edición de 1885 | Edición de 1925 |", "|---|---|---|---|---|"]
    for n, v, pp, _, dif in informe:
        L += [f"| {n} | {v} | {', '.join(map(str, pp))} | {x or '(falta)'} | {y or '(falta)'} |" for x, y in dif or [("igual", "igual")]]
    (RAIZ / "revision" / "COTEJO_BECQUER.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(L[6], "menor parecido:", sorted((round(p, 3), n) for n, _, _, p, _ in informe)[:5])
    return {"idioma": "es", "autor": "Gustavo Adolfo Bécquer", "titulo": "Rimas", "partes": partes}


def main():
    pag = R.contenidos("es", ["Suave patria"])["Suave patria"]
    cuerpo = pag["wt"].split("<div style='text-align:justify'>")[1].split("(De ''El son del coraz")[0]
    trozos = re.split(r"'''([^']+)'''", cuerpo)[1:]
    partes = []
    for nombre, wt in zip(trozos[::2], trozos[1::2]):
        t = re.sub(r"<br\s*/?>", "", wt)
        t = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]|''+|<[^>]+>", lambda m: m.group(1) or "", t)
        t = re.sub(r"\n{2,}", "\n\n", "\n".join(l.strip() for l in t.split("\n"))).strip()
        partes.append({"nombre": nombre.strip().capitalize(), "pagina": pag["titulo"], "revid": pag["revid"], "texto": t,
                       "versos": len([l for l in t.split("\n") if l.strip()])})
    obras = [{"idioma": "es", "autor": "Ramón López Velarde", "titulo": "La suave patria", "partes": partes}, rimas()]
    (RAIZ / "datos" / "crudo" / "agregados.json").write_text(json.dumps({"obras": obras}, ensure_ascii=False, indent=1), encoding="utf-8")
    print([(p["nombre"], p["versos"]) for p in partes])


if __name__ == "__main__":
    main()
