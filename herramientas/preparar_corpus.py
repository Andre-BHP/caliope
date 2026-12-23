"""De lo recolectado al corpus final: ids, fuente, licencia, equilibrio y CORPUS.md.

Uso:  .venv/Scripts/python herramientas/preparar_corpus.py
Entrada: datos/crudo/recolectado.json
Salida:  datos/poemas.json, datos/CORPUS.md
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
import urllib.parse
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from autores import META  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
NOMBRE_IDIOMA = {"es": "español", "en": "inglés", "fr": "francés", "pt": "portugués", "it": "italiano",
                 "de": "alemán", "ru": "ruso", "zh": "chino clásico"}
CIRILICO = dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюяіѣѳѵ",
                    ["a", "b", "v", "g", "d", "e", "e", "zh", "z", "i", "i", "k", "l", "m", "n", "o", "p", "r", "s", "t", "u",
                     "f", "kh", "ts", "ch", "sh", "shch", "", "y", "", "e", "iu", "ia", "i", "e", "f", "i"]))


def slug(s: str) -> str:
    s = "".join(CIRILICO.get(c, c) for c in s.lower())
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    r = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:40]
    # titulos en chino: sin letras latinas, se usa una huella corta del titulo
    return r or "t" + hashlib.sha1(s.encode()).hexdigest()[:8]


ROMANO = re.compile(r"^(?:[IVXLCDM]+|[ivxlcdm]+)[.\s]*$")
RESTO_PLANTILLA = re.compile(r"^(?:x-grande|xx-grande|grande|menor|peque[nñ]o|smaller|larger|\d+(?:\.\d+)?\s*(?:em|px|%))$", re.I)


# Paginas que pasaron las reglas y no son un poema del autor (revisadas a mano el 2026-12-21)
NO_SON_POEMAS = {
    "El Gaucho Martín Fierro (1894)": "nota de la edición; el poema está completo como obra por partes",
    "Vigilias del estío": "índice de un libro", "Las novias pasadas son copas vacías": "el mismo poema que «Para un menú»",
    "Des Arztes Vermächtniß": "lista de páginas escaneadas, sin el poema",
    "The Monastery (1912)": "índice de una novela", "四明人鑑": "índice de un libro",
    "Inexhaustibility of the Subject of Christmas": "ensayo en prosa", "Après la lecture d’Indiana": "prosa del editor con el poema dentro",
    "Los heraldos negros (1918)": "índice de un libro", "Primeros poemas": "índice de un libro", "Poesías escogidas (Silva)": "índice de un libro",
    "Rimas sacras": "índice de un libro", "Poet Lore/Volume 4": "índice de una revista",
    "Notes to Birthday Ode": "notas en prosa", "Le Sanglot de la Terre": "índice de un libro",
    "Poems on Various Subjects (Coleridge)": "prólogo en prosa",
    # Cartas en verso que otros le escribieron a Dante: van en el libro de sus Rime, pero la propia pagina
    # de Wikisource dice de quien son (revisado el 2026-12-22, comparando el encabezado de todo el corpus).
    "Rime (Dante)/XLIII - Lo vostro fermo dir fino ed orrato": "de Dante da Maiano, dirigido a Dante",
    "Rime (Dante)/XLV - Lasso! lo dol che più mi dole e serra": "de Dante da Maiano, dirigido a Dante",
    "Rime (Dante)/XLVI - Amor mi fa sì fedelmente amare": "de Dante da Maiano, dirigido a Dante",
    "Rime (Dante)/XCII - Dante Alleghier, d'ogni senno pregiato": "de un amigo anónimo, dirigido a Dante",
    "Rime (Dante)/XCIV - Novellamente Amor mi giura e dice": "de Cino da Pistoia, dirigido a Dante",
    # La serie LXXVIII-XCVI de Wikisource no dice de que edicion sale y trae dos falsificaciones confesadas por Fernando
    # Iglesias Figueroa: LXXXV y XCIII, «A Elisa» (https://cvc.cervantes.es/el_rinconete/anteriores/diciembre_11/27122011_01.htm).
    # Solo se quedan las que estan impresas en Obras de Bécquer, vol. 3: XC, XCI y XCII.
    "Rima LXXXV": "falsificación de Fernando Iglesias Figueroa, no es de Bécquer",
    "Rima XCIII": "falsificación de Fernando Iglesias Figueroa, no es de Bécquer",
    "Rima LXXVIII": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXIX": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXX": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXII": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXIII": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXIV": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXVI": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXVII": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXVIII": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima LXXXIX": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima XCIV": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima XCV": "atribuida a Bécquer sin edición impresa que la respalde",
    "Rima XCVI": "atribuida a Bécquer sin edición impresa que la respalde",
    # Chino: revisado el 2026-12-22 todo lo de medida irregular o con titulo de genero en prosa.
    "李太白文集": "índice de un libro", "滿江紅 (蘇軾)": "lista de poemas con el mismo título, sin texto",
    "剛說": "ensayo en prosa", "放鶴亭記": "crónica en prosa", "投翰林學士綦崈禮啟": "carta en prosa",
    "議練民兵守淮疏": "memorial político en prosa", "去國帖": "carta en prosa",
    "Epitaph on Elias James": "atribución dudosa a Shakespeare",
    "Shall I die?": "atribución dudosa a Shakespeare",
    "To the Queen by the players": "atribución dudosa a Shakespeare",
    "Epitaphs on John Combe": "atribución dudosa a Shakespeare",
}
# Nombre con el que se conoce al autor cuando la etiqueta de Wikidata trae error o el segundo apellido.
# El identificador no cambia, para no romper enlaces.
NOMBRES = {"José Marti": "José Martí", "Manuel Acuña Narro": "Manuel Acuña", "Manuel Reina Montilla": "Manuel Reina",
           "Juana Inés de la Cruz": "Sor Juana Inés de la Cruz", "Wang Changlin": "Wang Changling"}
# Wikidata pone primero la nacionalidad colonial; nacio en La Habana.
PAISES = {"José Martí": ["Cuba"], "Sor Juana Inés de la Cruz": ["México"], "Gertrudis Gómez de Avellaneda": ["Cuba", "España"], "Oscar Wilde": ["Irlanda"],
          "José María Heredia": ["Cuba", "México"], "Andrés Bello": ["Venezuela", "Chile"],
          # sin nacionalidad en Wikidata, o con un estado que ahi no tiene nombre
          "Tao Yuanming": ["dinastía Jin del Este"], "Su Shi": ["dinastía Song del Norte"], "Cecco Angiolieri": ["República de Siena"],
          "Vittoria Colonna": ["Italia"], "Giuseppe Parini": ["Italia"], "Giuseppe Giusti": ["Italia"], "Annette von Droste-Hülshoff": ["Alemania"],
          "Henry Louis Vivian Derozio": ["India"],
          # hicieron su obra en Australia
          "James Brunton Stephens": ["Australia"], "Victor Daley": ["Australia"], "Barcroft Boake": ["Australia"], "Adam Lindsay Gordon": ["Australia"]}
# Anios que en Wikidata no coinciden con la entrada de Wikipedia (revisado el 2026-12-23): (nacimiento, muerte)
VIDAS = {"Francisco de Quevedo": (1580, 1645), "Juan Ramón Molina": (1875, 1908), "Manuel Reina": (1856, 1905), "Clément Marot": (1496, 1544),
         "Isabella Valancy Crawford": (1846, 1887), "Alonso de Ercilla": (1533, 1594)}
NO_SON_POEMAS_EN = {
    "Gramática de la lengua castellana": "capítulo de una gramática",
    "The Fair Maid of Perth/": "epígrafe de novela, varios de otros autores",
    "Записки кавалериста (Гумилёв)/": "cita suelta dentro de un libro en prosa",
    "Евгений Онегин (Пушкин)/Глава 1/": "borrador de una estrofa; la obra está completa por partes",
    "Есенин С. А., Герасимов М. П., Клычков С. А.": "obra de tres autores, uno murió después de 1925",
}
SOBRA = re.compile(r"\(UTC\)|https?://|^FI[MN]\b\.?$|^FIN DE[S]? [A-ZÉ]+", re.I)


def _clave(s: str) -> str:
    return re.sub(r"[^\w]", "", s.casefold())


def es_encabezado(linea: str, titulo: str) -> bool:
    """Primer renglon que repite el titulo o es un rotulo corto en mayusculas (SONETO, ODE XXXI.)."""
    letras = re.sub(r"[^A-Za-zÀ-ÿ]", "", linea)
    # el titulo repetido con punto final; si no lleva punto puede ser el primer verso y se queda
    if titulo and linea.rstrip().endswith(".") and _clave(linea) == _clave(titulo):
        return True
    return bool(letras) and letras.isupper() and len(linea.split()) <= 5


AVISO = re.compile(r"P[ÁA]GINA SER[ÁA] ELIMINADA|POR ESTAR DUPLICADA", re.I)


def sin_copias(texto: str) -> str:
    """Quita los tramos que la pagina de origen repite por error (Araucana XXX venia tres veces; varios
    poemas rusos, dos). Un tramo es copia si son 12 o mas versos seguidos ya vistos en el mismo orden, con a lo
    mas un verso distinto entre iguales, o si es la segunda mitad exacta. Los estribillos son mas cortos y se quedan."""
    L = [l for l in texto.split("\n") if not AVISO.search(l) and l.strip() != "px|right"]
    ix = [i for i, l in enumerate(L) if l.strip()]
    T = [_clave(L[i]) for i in ix]
    n, k, donde, fuera = len(T), 0, {}, set()
    while k < n:
        mejor = 0
        for j in donde.get(T[k], []):
            m = 0
            while k + m < n and j + m < k and (T[j + m] == T[k + m] or (k + m + 1 < n and j + m + 1 < k and T[j + m + 1] == T[k + m + 1])):
                m += 1
            if len({T[k + q] for q in range(m) if T[j + q] == T[k + q]}) >= 8:  # un estribillo que alterna con versos nuevos no es copia
                mejor = max(mejor, m)
        if mejor >= 12 or (mejor >= 8 and mejor * 2 == n):
            fuera.update(ix[k:k + mejor])
            k += mejor
        else:
            donde.setdefault(T[k], []).append(k)
            k += 1
    return re.sub(r"\n{3,}", "\n\n", "\n".join(l for i, l in enumerate(L) if i not in fuera)).strip()


# La pagina trae dos transcripciones del mismo poema: se queda la primera, hasta esta linea.
# Erratas del título en Wikisource que el propio poema desmiente (el identificador no cambia).
TITULOS = {"Un lacónito grito": "Un lacónico grito"}  # verso: «un lacónico grito»
# «ДО» (ortografia anterior a 1918) no es un titulo: es la subpagina de la edicion vieja; se usa el de su pagina madre.
# Paginas con varios poemas del mismo titulo: se queda el primero, desde donde empieza (INICIOS) hasta donde sigue otro (CORTES).
INICIOS = {"南鄉子 (辛棄疾)": "何處望神州"}
CORTES = {"南鄉子 (辛棄疾)": "南鄉子\n（舟中記夢）", "And his legs carried it like a long fork": "after 1809"}
# Cantos a los que la transcripcion les falta o les sobra un verso: largo del argumento contado a mano.
ARGUMENTOS = {"Canto XV": 5, "Canto XIX": 4, "Canto XXIX": 3, "Canto XXXVII": 4}


def separar_argumento(texto: str, canto: str) -> tuple[str, str]:
    """La Araucana abre cada canto con un resumen en prosa. Los cantos son octavas: lo que sobra al
    principio para que los versos sean multiplo de ocho es el argumento."""
    L = [l for l in texto.split("\n") if l.strip()]
    a = ARGUMENTOS.get(canto) or len(L) % 8 or 8
    return re.sub(r"\s+", " ", " ".join(L[:a])), "\n".join(L[a:])


def limpiar_texto(texto: str, titulo: str = "") -> str | None:
    """Ultima limpieza de lo que deja el wikitexto. Devuelve None si queda marcado o algo dudoso."""
    out, sobras = [], 0
    # con nombre de escaneo al inicio, el primer renglon es siempre el rotulo de la pagina, lleve o no punto final
    escaneo = re.match(r"\s*[^\n]*?\.(?:jpe?g|gif|png|svg|tiff?|djvu)\s*([^\n]*)", texto, flags=re.I)
    for l in texto.split("\n"):
        # nombre del archivo de escaneo pegado al verso (Wikisource en aleman): "... I 178.gifLocke und Lied."
        s = re.sub(r"^.*?\.(?:jpe?g|gif|png|svg|tiff?|djvu)\s*", "", l.strip(), flags=re.I)
        if re.fullmatch(r"center|left|right|(?:right|left|thumb)?\|?\.?\d*(?:\.\d+)?(?:em|px)", s):  # medidas de plantillas
            s = ""
        s = re.sub(r"^[xvil]+\.(?=[A-ZÀ-Þ])", "", s)  # numero de canto pegado al primer verso
        if s == "文本來源":  # el rotulo de la fuente, no un verso (Du Fu, «Suspiro de una noche de verano»)
            break
        if s.startswith(("{|", "|}", "|-", "|+")):
            continue
        if s.startswith(("|", "!")):
            s = s.split("|")[-1].strip()
        s = s.replace("<>", "").strip()
        if RESTO_PLANTILLA.match(s) or re.fullmatch(r"\d{1,4}\.?", s) or (s and not re.search(r"\w", s)):
            s = ""
        if re.fullmatch(r"(.)\1{2,}", s.replace(" ", "")):
            s = ""
        if s.startswith("[") and s.endswith("]"):
            s = ""
        # "]]" suelto: pie de imagen, firma o fuente del epigrafe que quedo de un enlace roto
        if "]]" in s or SOBRA.search(s):
            sobras += "]]" in s
            s = ""
        out.append(s)
    while out and (not out[0] or ROMANO.match(out[0]) or es_encabezado(out[0], titulo)):
        out.pop(0)
    if escaneo and len(out) > 1 and _clave(out[0]) and (
            (_clave(out[0]) == _clave(titulo) and not out[1]) or re.match(rf"{re.escape(titulo)}\.\s*{re.escape(titulo)}\b", out[0])):
        out.pop(0)
        while out and not out[0]:
            out.pop(0)
    while out and not out[-1]:
        out.pop()
    t = re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()
    # notas del editor: parrafos con renglones de mas de 150 letras en un poema de versos cortos
    largos = sorted(len(l) for l in t.split("\n") if l.strip())
    if largos and largos[len(largos) // 2] < 70:
        t = "\n\n".join(b for b in t.split("\n\n") if max(map(len, b.split("\n"))) <= 150)
    if sobras >= 3 or sum(l.startswith("/") for l in t.split("\n")) >= 3:  # indice de un libro
        return None
    if re.search(r"\b(?:of|a|the|this|precious|À|Ô) [.,](?:\s|$)", t):  # "The Birth-place, this, of ." : una plantilla se llevo la palabra
        return None
    if re.search(r"[{}|<>]", t) or re.search(r"^\d+[A-Za-zÀ-ÿ]", t, flags=re.M):
        return None
    versos = [l for l in t.split("\n") if l.strip()]
    if len(versos) > 5 and len(t.split("\n\n")) == len(versos):  # la pagina separa cada verso con un renglon vacio
        t = "\n".join(versos)
    if not (4 <= len(versos) <= 120) or sum(1 for l in versos if re.search(r"[^\W\d_]", l)) < len(versos) * 0.8:
        return None
    return t


def siglo(anio: int) -> str:
    n = (anio - 1) // 100 + 1
    romanos = {15: "XV", 16: "XVI", 17: "XVII", 18: "XVIII", 19: "XIX", 20: "XX"}
    return romanos.get(n, str(n))


# Segunda revision de traducciones con el almacen local de paginas (herramientas/volcados.py):
# la pagina y su pagina madre no deben declarar idioma original ni titulo original.
VERSOS_TRADUCIDOS = re.compile(r"versi latini|traduzion|traduc|translat|übersetz|перевод", re.I)


def es_traduccion(p: dict) -> bool:
    from recolectar import TRADUCCION, local  # noqa: E402
    if VERSOS_TRADUCIDOS.search(p["pagina"]):
        return True
    partes = p["pagina"].split("/")
    for i in range(len(partes), 0, -1):
        pag = local(p["idioma"], "/".join(partes[:i]))
        if pag and TRADUCCION.search(pag["wt"]):
            return True
    return False


def main():
    nombre = sys.argv[1] if len(sys.argv) > 1 else "recolectado.json"
    crudo = json.loads((RAIZ / "datos" / "crudo" / nombre).read_text(encoding="utf-8"))
    autores = {a["qid"]: a for a in crudo["autores"]}
    for a in autores.values():
        a["id"] = slug(a["nombre"])
        a["nombre"] = re.sub(r"\s*\(\d{3,4}[-–]\d{3,4}\)$", "", a["nombre"])
        a["nombre"] = NOMBRES.get(a["nombre"], a["nombre"])
        if a["nombre"] in PAISES:
            a["paises"] = PAISES[a["nombre"]]
        a["nacimiento"], a["muerte"] = VIDAS.get(a["nombre"], (a["nacimiento"], a["muerte"]))
        a.setdefault("paises", a.get("paises_qid", []))

    # Equilibrio: si un idioma pasa su meta, se recorta a los autores con mas poemas.
    por_idioma: dict[str, list] = {}
    descartados = 0
    traducciones = 0
    fuera: list[tuple[str, str]] = []
    repetidos: set = set()
    for p in crudo["poemas"]:
        if es_traduccion(p):
            traducciones += 1
            continue
        pag = p["pagina"].replace("’", "'")
        motivo = NO_SON_POEMAS.get(p["pagina"]) or next((m for k, m in {**NO_SON_POEMAS, **NO_SON_POEMAS_EN}.items() if pag.startswith(k.replace("’", "'")) and (k in NO_SON_POEMAS_EN or pag == k.replace("’", "'"))), None)
        if motivo:
            fuera.append((p["pagina"], motivo))
            continue
        limpio = limpiar_texto(p["texto"], p.get("titulo", ""))
        if limpio is None:
            descartados += 1
            continue
        if p["pagina"] in CORTES:
            limpio = limpio.split(CORTES[p["pagina"]])[0].strip()
        if p["pagina"] in INICIOS:
            limpio = limpio[limpio.index(INICIOS[p["pagina"]]):]
        p["texto"] = sin_copias(limpio)
        # el mismo poema en dos paginas: se queda la primera
        huella = (p["autor_qid"], tuple(_clave(l) for l in p["texto"].split("\n") if l.strip())[:4])
        if huella in repetidos:
            fuera.append((p["pagina"], "el mismo poema en otra página"))
            continue
        repetidos.add(huella)
        por_idioma.setdefault(p["idioma"], []).append(p)
    elegidos = []
    for l, lista in por_idioma.items():
        meta = META[l]
        cuenta = Counter(p["autor_qid"] for p in lista)
        while sum(cuenta.values()) > meta:
            # los poetas mexicanos no se recortan: el sitio es de aqui
            mayor = max((q for q in cuenta if "México" not in autores[q]["paises"]), key=lambda q: (cuenta[q], q))
            cuenta[mayor] -= 1
        usados: Counter = Counter()
        for p in lista:
            if usados[p["autor_qid"]] < cuenta[p["autor_qid"]]:
                usados[p["autor_qid"]] += 1
                elegidos.append(p)

    poemas = []
    vistos: Counter = Counter()
    for p in elegidos:
        a = autores[p["autor_qid"]]
        base = f"{p['idioma']}-{a['id'][:14]}-{slug(p['titulo'])[:22]}".strip("-")
        vistos[base] += 1
        pid = base if vistos[base] == 1 else f"{base}-{vistos[base]}"
        url = f"https://{p['idioma']}.wikisource.org/w/index.php?title={urllib.parse.quote(p['pagina'].replace(' ', '_'))}&oldid={p['revid']}"
        poemas.append({
            "id": pid,
            "titulo": TITULOS.get(p["titulo"], p["titulo"]) if p["titulo"] != "ДО" else re.sub(r"\s*\([^)]*\)", "", p["pagina"].split("/")[0]),
            "autor": a["id"],
            "idioma": p["idioma"],
            "anio": p["anio"],
            "texto": p["texto"],
            "fuente": url,
            "pagina_wikisource": p["pagina"],
            "escaneo": p.get("escaneo"),
            "licencia": f"Dominio público: el autor murió en {a['muerte']} (México: vida del autor más 100 años). Transcripción de Wikisource.",
        })
    # Poemas largos por partes (herramientas/largos.py): cada parte sera una ciudad del planeta.
    ruta_largos = RAIZ / "datos" / "crudo" / "largos.json"
    obras = [o for r in (ruta_largos, ruta_largos.with_name("agregados.json")) if r.exists() for o in json.loads(r.read_text(encoding="utf-8"))["obras"]]
    for o in obras:
        # las agregadas a mano nombran a un autor que ya esta en el corpus
        info = next(a for a in autores.values() if a["nombre"] == o["autor"]) if isinstance(o["autor"], str) else o["autor"]
        if info["qid"] not in autores:
            info = {**info, "id": slug(re.sub(r"\s*\(\d{3,4}[-–]\d{3,4}\)$", "", info["nombre"]))}
            info["nombre"] = re.sub(r"\s*\(\d{3,4}[-–]\d{3,4}\)$", "", info["nombre"])
            autores[info["qid"]] = info
        a = autores[info["qid"]]
        lineas, partes = [], []
        for parte in o["partes"]:
            texto, argumento = sin_copias(parte["texto"]), None
            if "Araucana" in o["titulo"]:
                argumento, texto = separar_argumento(texto, parte["nombre"])
            parte = {**parte, "texto": texto, "versos": len([l for l in texto.split("\n") if l.strip()])}
            if lineas:
                lineas.append("")
            partes.append({"nombre": parte["nombre"], "verso": len(lineas), "versos": parte["versos"], **({"argumento": argumento} if argumento else {}),
                           "fuente": f"https://{o['idioma']}.wikisource.org/w/index.php?title={urllib.parse.quote(parte['pagina'].replace(' ', '_'))}&oldid={parte['revid']}"})
            lineas += parte["texto"].split("\n")
        poemas.append({
            "id": f"{o['idioma']}-{a['id'][:14]}-{slug(o['titulo'])[:22]}".strip("-"),
            "titulo": o["titulo"], "autor": a["id"], "idioma": o["idioma"], "anio": None,
            "texto": "\n".join(lineas), "fuente": partes[0]["fuente"], "pagina_wikisource": o["partes"][0]["pagina"],
            "partes": partes,
            "licencia": f"Dominio público: el autor murió en {a['muerte']} (México: vida del autor más 100 años). Transcripción de Wikisource.",
        })
    usados_autores = {p["autor"] for p in poemas}
    salida_autores = [{
        "id": a["id"], "nombre": a["nombre"], "nacimiento": a["nacimiento"], "muerte": a["muerte"],
        "paises": a["paises"], "idioma": a["idioma"],
        **({"nombre_original": a["nombre_original"]} if a.get("nombre_original") not in (None, a["nombre"]) else {}),
        "wikidata": f"https://www.wikidata.org/wiki/{a['qid']}",
        "wikisource": f"https://{a['idioma']}.wikisource.org/wiki/{urllib.parse.quote(a['pagina'].replace(' ', '_'))}",
    } for a in autores.values() if a["id"] in usados_autores]
    (RAIZ / "datos" / "poemas.json").write_text(json.dumps({
        "descripcion": "Corpus de Cien años luz. Un poema por entrada, texto original, con fuente (enlace permanente a la revision de Wikisource) y licencia.",
        "autores": salida_autores, "excluidos": crudo["excluidos"], "poemas": poemas,
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    # ------------------------------------------------------------ CORPUS.md
    aut = {a["id"]: a for a in salida_autores}
    n_idioma = Counter(p["idioma"] for p in poemas)
    n_siglo = Counter(siglo(aut[p["autor"]]["muerte"]) for p in poemas)
    n_autor = Counter(p["autor"] for p in poemas)
    n_pais = Counter((aut[p["autor"]]["paises"] or ["sin dato"])[0] for p in poemas)
    con_anio = sum(1 for p in poemas if p["anio"])
    L = ["# Corpus", "",
         f"{len(poemas)} poemas, {len(salida_autores)} autores, {len(n_idioma)} idiomas, {len(n_pais)} países. Generado por `herramientas/preparar_corpus.py` a partir de `datos/crudo/recolectado.json`.", "",
         "## Reglas que se aplicaron", "",
         "- Fuente única: Wikisource en español, inglés, francés, portugués, italiano, alemán, ruso y chino. Cada poema guarda el enlace permanente a la revisión que se leyó (`fuente`).",
         "- Dominio público: autor con fecha de muerte en Wikidata (propiedad P570) en 1925 o antes. México protege la obra durante la vida del autor más 100 años. Sin fecha, fuera.",
         "- Solo el texto original. Se descartaron las páginas marcadas como traducción (parámetro de traductor, plantillas o leyendas de traducción). No hay traducciones en el corpus.",
         "- Solo lo que está dentro de `<poem>` (en la página o en las páginas escaneadas que transcluye). Entre 4 y 120 versos; prosa fuera (más de 90 caracteres por línea en promedio).",
         "- Autoría comprobada: la página está enlazada desde la del autor o su texto, su libro o su índice de escaneo nombran al autor.",
         "- Limpieza final: fuera numerales de sección al inicio, números de página sueltos, restos de tablas y plantillas y notas editoriales entre corchetes. Si queda cualquier marca de código, el poema se descarta.",
         "- Nombres de archivos de escaneo pegados a los versos, enlaces rotos y notas largas del editor: fuera. Los índices de libros que se colaron se descartan.",
         "- Idioma comprobado: palabras frecuentes para las lenguas de letra latina (fuera gallego, latín y las que no correspondan a su Wikisource); escritura cirílica o china para ruso y chino.",
         "- Chino clásico: un verso por cláusula terminada en 。！？；, como se lee en las ediciones con puntuación moderna.",
         "- Sin repetidos: se compara el inicio de cada poema entre ediciones.",
         "- Equilibrio: máximo 30 por autor (el encargo permite 40).",
         f"- Año del poema: solo cuando la página o su libro lo declaran ({con_anio} de {len(poemas)}). Si no, queda vacío; no se adivina.", "",
         "## Idiomas", "",
         "El 2026-12-19 André pidió autores de todas partes del mundo. Se sumaron poetas de Filipinas, India, Australia, Nueva Zelanda, Canadá, Haití, "
         "Reunión, Bélgica y Suiza en los tres idiomas iniciales, y cinco idiomas más con su propio Wikisource: portugués (Brasil y Portugal), italiano, "
         "alemán, ruso y chino clásico (poetas Tang y Song). Todos se leen en el original; no hay traducciones de dominio público en el corpus.", "",
         "### Por qué francés fue el tercer idioma", "",
         "Conteos de Wikisource del 2026-12-12 (páginas de contenido): francés 729,607; alemán 658,955; italiano 227,536; portugués 39,753. "
         "Francés tiene el acervo más grande después del inglés, todos sus poetas canónicos murieron antes de 1925 y el modernismo hispano (Darío, Nervo, Gutiérrez Nájera, Casal) "
         "dialogó directamente con el simbolismo francés, lo que hace más interesante ver vecinos entre idiomas. Alemán es la segunda opción (9,966 páginas en su categoría de poemas). "
         "Náhuatl no tiene un Wikisource propio con suficiente texto de dominio público y fuente verificable.", "",
         "## Por idioma", "", "| Idioma | Poemas | Meta |", "|---|---:|---:|"]
    L += [f"| {NOMBRE_IDIOMA[l]} | {n_idioma[l]} | {META[l]} |" for l in META if n_idioma[l]]
    largos = [p for p in poemas if p.get("partes")]
    if largos:
        L += ["", "## Poemas largos por partes", "",
              "Cada parte (canto, libro) es una ciudad del planeta. No cuentan para las metas por idioma.", "",
              "| Obra | Autor | Partes | Versos |", "|---|---|---|---|"]
        L += [f"| [{p['titulo']}]({p['fuente']}) | {aut[p['autor']]['nombre']} | {len(p['partes'])} | {sum(x['versos'] for x in p['partes'])} |" for p in largos]
    L += ["", "## Por siglo (de muerte del autor)", "", "| Siglo | Poemas |", "|---|---:|"]
    orden_siglo = ["XV", "XVI", "XVII", "XVIII", "XIX", "XX"]
    L += [f"| {s} | {n_siglo[s]} |" for s in orden_siglo if n_siglo[s]]
    L += ["", "## Por país (primera nacionalidad en Wikidata)", "", "| País | Poemas |", "|---|---:|"]
    L += [f"| {p} | {n} |" for p, n in n_pais.most_common()]
    L += ["", "## Por autor", "", "| Autor | Vida | País | Idioma | Poemas |", "|---|---|---|---|---:|"]
    for a in sorted(salida_autores, key=lambda a: (a["idioma"], a["muerte"])):
        L.append(f"| [{a['nombre']}]({a['wikisource']}) | {a['nacimiento'] or '?'}–{a['muerte']} | {', '.join(a['paises']) or 'sin dato'} | {NOMBRE_IDIOMA[a['idioma']]} | {n_autor[a['id']]} |")
    L += ["", "## Autores que quedaron fuera", "", "| Página | Motivo |", "|---|---|"]
    L += [f"| {e['pagina']} | {e['motivo']} |" for e in crudo["excluidos"]]
    L += ["", "## Páginas que quedaron fuera a mano", "", "Pasaron las reglas automáticas, pero al leerlas no son un poema del autor.", "", "| Página | Motivo |", "|---|---|"]
    L += [f"| {x} | {m} |" for x, m in fuera]
    L += ["", "## Licencia de los textos", "",
          "Los poemas son de dominio público. Las transcripciones vienen de Wikisource; el formato de Wikisource se publica con CC BY-SA 4.0, "
          "pero el texto de una obra en dominio público no adquiere derechos nuevos por transcribirse. Se conserva el enlace a cada revisión como crédito.", ""]
    (RAIZ / "datos" / "CORPUS.md").write_text("\n".join(L), encoding="utf-8")
    print(f"{len(poemas)} poemas, {len(salida_autores)} autores", dict(n_idioma), f"descartados en la limpieza final: {descartados}, traducciones: {traducciones}, fuera a mano: {len(fuera)}")


if __name__ == "__main__":
    main()
