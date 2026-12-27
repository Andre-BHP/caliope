"""Recorta las letras de las lenguas que las de la pagina no traen, solo con los signos que usa el corpus.

    python herramientas/letras.py <carpeta con las letras enteras>

La carpeta lleva los archivos de github.com/google/fonts (licencia OFL): he, hi, bn, ta, ja (Noto Serif), cg y cgi
(Cormorant Garamond derecha y cursiva) y amiri, todos .ttf. El coreano es ko.otf, la Noto Serif CJK KR Medium de
github.com/notofonts/noto-cjk: la de Google no arma las silabas antiguas («ᄒᆞᆫ»). Deja los .woff2 en public/fuentes y rehace su bloque en fuentes.css.
Hay que correrlo cada vez que entren textos en estas lenguas.
"""
import json
import re
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

RAIZ = Path(__file__).resolve().parent.parent
FUENTES = RAIZ / "public" / "fuentes"
MARCA = "/* == letras.py: de aqui al final se genera == */"
FUERA = set("ʕ̲ḳẕẖ\u202f─\u2009‛")  # signos sueltos de una nota, no de una lengua
# archivo entero -> (nombre del recorte, rangos que cubre, peso)
ESCRITURAS = {
    "he": ("noto-serif-hebreo", [(0x591, 0x5F4), (0xFB1D, 0xFB4F)], 500),
    "hi": ("noto-serif-devanagari", [(0x900, 0x97F)], 500),
    "bn": ("noto-serif-bengali", [(0x980, 0x9FF)], 500),
    "ta": ("noto-serif-tamil", [(0xB80, 0xBFF)], 500),
}
CARAS = [("Cormorant Garamond", p, i) for p in (400, 500, 600) for i in (False, True) if (p, i) != (600, True)] + [("Alegreya Sans", 400, False), ("Alegreya Sans", 400, True), ("Alegreya Sans", 500, False)]


def usados() -> dict[str, set[str]]:
    """Signos por lengua del corpus; en «*», los de nombres, titulos, traducciones y biografias."""
    d = json.loads((RAIZ / "datos" / "poemas.json").read_text(encoding="utf-8"))
    s: dict[str, set[str]] = {"*": set()}
    for p in d["poemas"]:
        s.setdefault(p["idioma"], set()).update(p["texto"] + p["titulo"])
    for a in d["autores"]:
        s.setdefault(a["idioma"], set()).update(a.get("nombre_original") or "")
        s["*"].update(a["nombre"])
    for f in [*(RAIZ / "datos" / "idiomas").glob("*.tsv"), *(RAIZ / "datos" / "idiomas" / "fuente").glob("*.txt"), *(RAIZ / "datos" / "idiomas" / "fichas").glob("*.txt")]:
        s["*"].update(f.read_text(encoding="utf-8"))
    return s


def recorta(entera: Path, signos: set[int], sale: str, peso: int | None = None) -> int:
    f = TTFont(entera)
    if peso and "fvar" in f:
        ejes = {e.axisTag: e.defaultValue for e in f["fvar"].axes} | {"wght": peso}
        f = instantiateVariableFont(f, ejes)
    faltan = signos - set(f.getBestCmap())
    if faltan:
        print("  sin dibujo en", entera.name, "".join(map(chr, sorted(faltan))))
    o = Options(flavor="woff2", layout_features=["*"], hinting=False, notdef_outline=True, name_IDs=[0, 1, 2, 13, 14])
    r = Subsetter(o)
    r.populate(unicodes=signos)
    r.subset(f)
    f.flavor = "woff2"
    f.save(FUENTES / sale)
    n = (FUENTES / sale).stat().st_size
    print(f"  {sale} {n / 1024:.1f} KB, {len(signos)} signos")
    return n


def rango(signos) -> str:
    s, partes = sorted(signos), []
    for c in s:
        if partes and c == partes[-1][1] + 1:
            partes[-1][1] = c
        else:
            partes.append([c, c])
    return ", ".join(f"U+{a:04X}" + (f"-{b:04X}" if b != a else "") for a, b in partes)


def cara(familia: str, archivo: str, peso: int, cursiva: bool, donde: str) -> str:
    return f"@font-face {{ font-family: '{familia}'; src: url('{archivo}') format('woff2'); font-weight: {peso};{' font-style: italic;' if cursiva else ''} font-display: swap; unicode-range: {donde}; }}"


def main() -> None:
    D, s = Path(sys.argv[1]), usados()
    todos = {ord(c) for l in s.values() for c in l}
    L = [MARCA, "/* Noto Serif hebrea, devanagari, bengali y tamil, con el nombre de las letras de la pagina: se bajan solo si hay texto suyo a la vista. */"]
    for k, (nombre, tramos, peso) in ESCRITURAS.items():
        dentro = lambda c: any(a <= c <= b for a, b in tramos)  # noqa: E731
        suyos = {c for c in todos if dentro(c)}
        if k == "bn":
            suyos |= {0x964, 0x965}  # la barra del verso es del bloque devanagari: en la ciudad se dibuja con esta
        recorta(D / f"{k}.ttf", suyos | {0x20, 0xA0, 0x200C, 0x200D, 0x25CC} & set(TTFont(D / f"{k}.ttf").getBestCmap()), f"{nombre}-500-normal.woff2", peso)
        L += [cara(fam, f"{nombre}-500-normal.woff2", p, i, ", ".join(f"U+{a:04X}-{b:04X}" for a, b in tramos)) for fam, p, i in CARAS]
    L.append("/* Japones y coreano: con nombre propio, porque comparten caracteres con el chino, que usa la letra del sistema. */")
    for k, l, nombre, familia in (("ja", "ja", "noto-serif-japones", "Letra Japonesa"), ("ko", "ko", "noto-serif-coreano", "Letra Coreana")):
        suyos = {ord(c) for c in s.get(l, set()) if ord(c) > 0x2000 or 0x1100 <= ord(c) < 0x1200}
        recorta(D / ("ko.otf" if k == "ko" else "ja.ttf"), suyos | {0x20}, f"{nombre}-500-normal.woff2", 500)
        L.append(f"@font-face {{ font-family: '{familia}'; src: url('{nombre}-500-normal.woff2') format('woff2'); font-display: swap; }}")
    L.append("/* Mas letras latinas: vietnamita, polaco, hungaro, rumano, checo, lituano... */")
    previas = (FUENTES / "fuentes.css").read_text(encoding="utf-8").split(MARCA)[0].rstrip()
    ya = set(TTFont(FUENTES / "cormorant-garamond-latin-400-normal.woff2").getBestCmap())
    for x in re.search(r"cormorant-garamond-ext-400-normal[^}]*unicode-range: ([^;]+);", previas)[1].split(", "):
        a, _, b = x[2:].partition("-")
        ya |= set(range(int(a, 16), int(b or a, 16) + 1))
    tiene = set(TTFont(D / "cg.ttf").getBestCmap())
    mas = {ord(c) for l in s.values() for c in l if c not in FUERA and (0x100 <= ord(c) < 0x370 or 0x1E00 <= ord(c) < 0x1F00 or 0x2010 <= ord(c) < 0x2030)} - ya
    print("  latinas sin dibujo:", "".join(map(chr, sorted(mas - tiene))))
    mas &= tiene
    for p in (400, 500, 600):
        for i in (False, True):
            if (p, i) == (600, True):
                continue
            a = f"cormorant-garamond-mas-{p}-{'italic' if i else 'normal'}.woff2"
            recorta(D / ("cgi.ttf" if i else "cg.ttf"), mas, a, p)
            L.append(cara("Cormorant Garamond", a, p, i, rango(mas)))
    (FUENTES / "fuentes.css").write_text(previas + "\n" + "\n".join(L) + "\n", encoding="utf-8", newline="\n")
    # el arabe y el persa ya estaban: se suma lo que falte (el urdu)
    amiri = set(TTFont(FUENTES / "amiri-arabe-400-normal.woff2").getBestCmap())
    if faltan := {c for c in todos if 0x600 <= c < 0x700} - amiri:
        recorta(D / "amiri.ttf", amiri | faltan, "amiri-arabe-400-normal.woff2")


if __name__ == "__main__":
    main()
