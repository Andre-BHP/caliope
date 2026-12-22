"""Recolecta poemas de dominio publico de Wikisource (es, en, fr, pt, it, de, ru, zh).

Uso:  .venv/Scripts/python herramientas/recolectar.py ["Autor:..." ...]
Salida: datos/crudo/recolectado.json (cache de respuestas en .cache/, fuera del repo)

Reglas (ENCARGO.md, etapa 1):
- Autor con fecha de muerte en Wikidata (P570) en 1925 o antes; sin fecha, fuera.
- Solo texto original: se descarta lo marcado como traduccion.
- Solo el texto dentro de <poem> (directo o en las paginas escaneadas que se transcluyen).
- No mas de 40 poemas por autor (cuotas en autores.py, todas <= 30).

Wikimedia limita mucho a los clientes sin datos de contacto, asi que se pide
en lotes de 50 paginas (wikitexto) y con pausa entre peticiones.
"""
from __future__ import annotations

import hashlib
import html
import json
import random
import re
import sqlite3
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from autores import AUTORES, META  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / ".cache" / "api"
CACHE.mkdir(parents=True, exist_ok=True)
UA = "GalaxiaPoemas/0.1 (proyecto escolar sin fines de lucro; uso local)"
LIMITE_MUERTE = 1925
SEMILLA = 20261212
PAUSA = 4.5  # segundos entre peticiones nuevas


# ---------------------------------------------------------------- red + cache
def api(url_base: str, params: dict) -> dict:
    params = {**params, "format": "json", "formatversion": "2"}
    url = f"{url_base}?{urllib.parse.urlencode(params)}"
    f = CACHE / f"{hashlib.sha1(url.encode()).hexdigest()}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    for intento in range(10):
        try:
            # con titulos en chino o ruso la direccion crece mucho: se manda por POST (misma cache)
            largo = len(url) > 3500
            req = urllib.request.Request(url_base if largo else url, headers={"User-Agent": UA},
                                         data=urllib.parse.urlencode(params).encode() if largo else None)
            with urllib.request.urlopen(req, timeout=90) as r:
                datos = json.loads(r.read().decode("utf-8"))
            f.write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
            time.sleep(PAUSA)
            return datos
        except urllib.error.HTTPError as e:
            if e.code in (400, 404, 414):
                print(f"  {e.code}: se omite", file=sys.stderr, flush=True)
                return {}
            espera = int(e.headers.get("Retry-After") or 30) + 5
            print(f"  espera {espera}s ({e.code})", file=sys.stderr, flush=True)
            time.sleep(espera)
        except Exception as e:  # noqa: BLE001
            print(f"  error {e}; reintento", file=sys.stderr, flush=True)
            time.sleep(10 * (intento + 1))
    return {}


def ws(w: str, params: dict) -> dict:
    return api(f"https://{w}.wikisource.org/w/api.php", params)


def wd(params: dict) -> dict:
    return api("https://www.wikidata.org/w/api.php", params)


# ---------------------------------------------------------------- almacen local de paginas
# Volcados oficiales (es, pt, it, de) y todo lo que ya trajo la API, pagina por pagina
# (herramientas/volcados.py). Asi un lote distinto no vuelve a pedir lo que ya se tiene.
_BD: sqlite3.Connection | None = None


def bd() -> sqlite3.Connection:
    global _BD
    if _BD is None:
        _BD = sqlite3.connect(RAIZ / ".cache" / "paginas.sqlite", timeout=120)
        _BD.execute("CREATE TABLE IF NOT EXISTS paginas (w TEXT, titulo TEXT, revid INTEGER, wt BLOB, PRIMARY KEY (w, titulo))")
        _BD.execute("CREATE TABLE IF NOT EXISTS redirecciones (w TEXT, desde TEXT, hacia TEXT, PRIMARY KEY (w, desde))")
        _BD.execute("CREATE TABLE IF NOT EXISTS volcados (w TEXT PRIMARY KEY, archivo TEXT)")
    return _BD


_VOLCADO: dict[str, bool] = {}


def con_volcado(w: str) -> bool:
    if w not in _VOLCADO:
        _VOLCADO[w] = bool(bd().execute("SELECT 1 FROM volcados WHERE w=?", (w,)).fetchone())
    return _VOLCADO[w]


def norm_titulo(t: str) -> str:
    t = re.sub(r"\s+", " ", t.replace("_", " ")).strip()
    return t[:1].upper() + t[1:]


def local(w: str, titulo: str) -> dict | None:
    t = norm_titulo(titulo)
    for _ in range(4):
        fila = bd().execute("SELECT revid, wt FROM paginas WHERE w=? AND titulo=?", (w, t)).fetchone()
        if fila:
            return {"titulo": t, "revid": fila[0], "wt": zlib.decompress(fila[1]).decode("utf-8")}
        r = bd().execute("SELECT hacia FROM redirecciones WHERE w=? AND desde=?", (w, t)).fetchone()
        if not r:
            return None
        t = norm_titulo(r[0])
    return None


def contenidos(w: str, titulos: list[str]) -> dict[str, dict]:
    """Wikitexto de muchas paginas: primero el almacen local; lo que falte, por la API (50 por peticion)."""
    res: dict[str, dict] = {}
    faltan = []
    for t in titulos:
        info = local(w, t)
        if info:
            res[t] = res[info["titulo"]] = info
        else:
            faltan.append(t)
    if con_volcado(w):  # el volcado ya tiene todo lo que existe
        return res
    titulos = faltan
    for i in range(0, len(titulos), 50):
        lote = titulos[i:i + 50]
        d = ws(w, {"action": "query", "prop": "revisions", "rvprop": "content|ids", "rvslots": "main",
                   "titles": "|".join(lote), "redirects": 1})
        q = d.get("query", {})
        alias = {}
        for r in q.get("normalized", []) + q.get("redirects", []):
            alias[r["to"]] = alias.get(r["from"], r["from"])
        for p in q.get("pages", []):
            if p.get("missing") or not p.get("revisions"):
                continue
            rev = p["revisions"][0]
            texto = rev.get("slots", {}).get("main", {}).get("content", "")
            info = {"titulo": p["title"], "revid": rev.get("revid"), "wt": texto}
            bd().execute("INSERT OR REPLACE INTO paginas VALUES (?,?,?,?)", (w, p["title"], info["revid"], zlib.compress(texto.encode("utf-8"))))
            res[p["title"]] = info
            origen = p["title"]
            while origen in alias:
                origen = alias[origen]
                res[origen] = info
    return res


def enlaces_de(w: str, titulos: list[str]) -> dict[str, int]:
    """Paginas (ns 0) enlazadas desde 'titulos', con su tamano en bytes."""
    res: dict[str, int] = {}
    if con_volcado(w):
        # del wikitexto local; las listas armadas por plantillas no salen, por eso tambien se usan categorias
        for t in titulos:
            pag = local(w, t)
            for enl in re.findall(r"\[\[([^\]|#{}]+)", pag["wt"] if pag else ""):
                enl = enl.strip()
                if enl.startswith("/"):
                    enl = pag["titulo"] + enl
                if not enl or enl.startswith(":") or re.match(r"^[^:/]{1,25}:", enl):
                    continue
                destino = local(w, enl)
                if destino and not re.match(r"^[^:/]{1,25}:", destino["titulo"]):
                    res[destino["titulo"]] = len(destino["wt"].encode("utf-8"))
        return res
    for i in range(0, len(titulos), 50):
        params = {"action": "query", "generator": "links", "titles": "|".join(titulos[i:i + 50]),
                  "gplnamespace": 0, "gpllimit": "max", "prop": "info", "redirects": 1}
        for _ in range(6):
            d = ws(w, params)
            for p in d.get("query", {}).get("pages", []):
                if not p.get("missing") and "length" in p:
                    res[p["title"]] = p["length"]
            cont = d.get("continue")
            if not cont:
                break
            params = {**params, **cont}
    return res


def subpaginas(w: str, titulo: str) -> dict[str, int]:
    if con_volcado(w):
        filas = bd().execute("SELECT titulo, wt FROM paginas WHERE w=? AND titulo > ? AND titulo < ?",
                             (w, titulo + "/", titulo + "/\uffff")).fetchall()
        return {t: len(zlib.decompress(b)) for t, b in filas}
    d = ws(w, {"action": "query", "generator": "allpages", "gapprefix": titulo + "/", "gaplimit": "max",
               "gapfilterredir": "nonredirects", "prop": "info"})
    return {p["title"]: p.get("length", 0) for p in d.get("query", {}).get("pages", [])}


def categoria(w: str, cat: str) -> list[str]:
    d = ws(w, {"action": "query", "list": "categorymembers", "cmtitle": cat, "cmlimit": "max", "cmnamespace": 0})
    return [p["title"] for p in d.get("query", {}).get("categorymembers", [])]


# ---------------------------------------------------------------- wikitexto -> verso
# Plantillas sin texto del poema: espacios, numeros de verso y pagina, notas, imagenes, titulos y separadores.
VACIAS = {"gap", "nop", "rule", "dhr", "ls", "hwe", "custom rule", "clear", "brn", "nobr", "pb", "mpb",
          "separator", "separador", "séparateur", "séparateur de points", "line", "ligne", "espacio", "esp", "interligne", "intervalle", "filet",
          "-", "--", "—", "…", "sep", "pagina", "page", "s", "ms", "lh", "sdp", "verso", "tracejado", "brecha", "np",
          "rigapunteggiata", "loop", "asterismo", "asterism", "=", "wsp1", "pt-br",
          "ref", "nota", "note", "nota separata", "ns", "cref", "注", "*", "reflist", "references", "pd-old", "textquality", "header", "encabe",
          "№", "nr", "ln", "pline", "numvers", "roman", "versículo/n", "r",
          "titre", "titre2", "navigateur", "personaje", "anchor", "ancre", "poem-section", "poem-title", "эпиграф", "ext", "re",
          "seite", "seitepr", "seitepr1", "zeile", "idt", "idt2", "blocksatzstart", "blocksatzend",
          "qualità", "includiintestazione", "centrato", "spazi", "poesias (bernardo guimarães, 1865) ref"}
# Primero va el destino, el codigo o la errata y al final el texto que se lee
AL_FINAL = {"autorecitato", "ac", "ec", "w", "§", "lang", "corr", "pt", "linesize", "hi", "поле слева", "lien", "link"}
SIGNOS = {"'": "'", "\" '": "\" '", "' \"": "' \"", "fqm": "“"}


def _sin_plantillas(s: str) -> str:
    """Quita plantillas de adentro hacia afuera. Las de formato dejan su texto: en casi todas es el primer
    parametro (versalitas, tamanos, letra capital); lo que sigue son opciones."""
    patron = re.compile(r"\{\{([^{}]*)\}\}")
    for _ in range(12):
        def reemplazo(m):
            partes = _partir_enlaces(m.group(1))
            nombre = partes[0].lower().strip()
            pos = [re.sub(r"^\s*\d\s*=", "", x).strip() for x in partes[1:] if not re.match(r"^\s*(?!\d)[\w-]+\s*=", x)]
            if m.group(1).strip() in SIGNOS or nombre in SIGNOS:
                return SIGNOS.get(m.group(1).strip()) or SIGNOS[nombre]
            if nombre == "...":  # en ingles, puntos suspensivos largos; en frances, un renglon de puntos
                n = int(pos[0]) if pos and pos[0].isdigit() else 3
                return "." * n if n <= 6 else ""
            if nombre in ("bar", "longdash"):
                return "——"
            if nombre in VACIAS or nombre.startswith("#") or ":" in nombre:
                return ""
            if nombre == "hws":
                return pos[1] if len(pos) > 1 else (pos[0] if pos else "")
            if nombre == "pm":
                return "".join(pos)
            con = [x for x in pos if x and not re.fullmatch(r"-?\d*(?:[.,]\d+)?\s*(?:em|pt|px|%)?", x)]
            if not con:
                return ""
            return con[-1] if nombre in AL_FINAL else con[0]
        nuevo = patron.sub(reemplazo, s)
        if nuevo == s:
            break
        s = nuevo
    return re.sub(r"\{\{|\}\}", "", s)


def _partir_enlaces(cuerpo: str) -> list[str]:
    """Parte por | sin romper los enlaces [[pagina|texto]]."""
    return re.split(r"\|(?![^\[\]]*\]\])", cuerpo)


def wikitexto_a_texto(s: str) -> str:
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<ref[^>/]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S | re.I)
    s = _sin_plantillas(s)
    s = re.sub(r"\[\[(?:File|Archivo|Fichier|Image|Imagen|Category|Categoría|Catégorie|Datei|Bild|Kategorie|Categoria|Immagine|Arquivo|Imagem|Файл|Категория):(?:[^\[\]]|\[\[[^\]]*\]\]|\[[^\[\]]*\])*\]\]", "", s, flags=re.I)
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", s)
    s = re.sub(r"<br\s*/?>[ \t]*\n?", "\n", s, flags=re.I)  # <br> y su salto son un solo fin de verso
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("'''", "").replace("''", "")
    s = html.unescape(s)
    lineas = []
    for l in s.split("\n"):
        l = re.sub(r"^[:;*#]+", "", l)  # sangrias
        l = l.replace(" ", " ").replace(" ", " ").replace(" ", " ")
        l = re.sub(r"[ \t]+", " ", l).strip()
        if re.fullmatch(r"[\-—_=~*.· ]{3,}|=+.*=+", l):  # separadores y titulos de seccion
            l = ""
        lineas.append(l)
    out = "\n".join(lineas)
    out = re.sub(r"\n{3,}", "\n\n", out).strip()
    return unicodedata.normalize("NFC", out)


def _parametros(cuerpo: str) -> list[str]:
    """Parametros de una plantilla, partiendo por | solo en el primer nivel."""
    partes, nivel, actual, i = [], 0, "", 0
    while i < len(cuerpo):
        dos = cuerpo[i:i + 2]
        if dos in ("{{", "[["):
            nivel += 1; actual += dos; i += 2; continue
        if dos in ("}}", "]]"):
            nivel -= 1; actual += dos; i += 2; continue
        if cuerpo[i] == "|" and nivel == 0:
            partes.append(actual); actual = ""
        else:
            actual += cuerpo[i]
        i += 1
    return partes + [actual]


def bloques_poema(wt: str) -> list[str]:
    bloques = re.findall(r"<poem[^>]*>(.*?)</poem>", wt, flags=re.S | re.I)
    # ruso: {{poemx|titulo|texto|fecha}}
    for m in re.finditer(r"\{\{\s*poemx?\s*\|", wt, flags=re.I):
        nivel, j = 1, m.end()
        while j < len(wt) and nivel:
            if wt.startswith("{{", j): nivel += 1; j += 2
            elif wt.startswith("}}", j): nivel -= 1; j += 2
            else: j += 1
        params = _parametros(wt[m.end():j - 2])
        if len(params) >= 2 and params[1].strip():
            bloques.append(params[1])
    return bloques


def cuerpo_pagina_escaneada(wt: str, desde: str | None, hasta: str | None) -> str:
    """Texto de una pagina escaneada, recortado a las secciones pedidas.
    Si se pide una seccion y no se encuentra, devuelve "" (mejor perder el poema que mezclar dos)."""
    wt = re.sub(r"<noinclude>.*?</noinclude>", "", wt, flags=re.S)
    def inicio(nombre):
        return re.search(rf'<section\s+begin\s*=\s*"?{re.escape(nombre)}"?\s*/>|^##\s*{re.escape(nombre)}\s*##\s*$', wt, flags=re.M)
    if desde:
        m = inicio(desde)
        if not m:
            return ""
        wt = wt[m.end():]
    if hasta:
        m = re.search(rf'<section\s+end\s*=\s*"?{re.escape(hasta)}"?\s*/>', wt)
        if m:
            wt = wt[:m.start()]
        else:
            m = None if desde == hasta else re.search(rf"^##\s*{re.escape(hasta)}\s*##\s*$", wt, flags=re.M)
            resto = wt[m.end():] if m else wt
            m2 = re.search(r"^##\s*\S.*##\s*$|<section\s+begin", resto, flags=re.M)
            if m:
                wt = wt[:m.end()] + (resto[:m2.start()] if m2 else resto)
            elif desde == hasta:
                wt = resto[:m2.start()] if m2 else resto
            else:
                return ""
    wt = re.sub(r"<section[^>]*/>", "", wt)
    return re.sub(r"^##\s*\S.*##\s*$", "", wt, flags=re.M)


ETIQ_PAGES = re.compile(r"<pages\s+([^>]*?)/?>", re.I)
PREFIJO_PAGINA = {"es": "Página", "en": "Page", "fr": "Page", "pt": "Página", "it": "Pagina", "de": "Seite",
                  "ru": "Страница", "zh": "Page"}
PREFIJO_INDICE = {"es": "Índice", "en": "Index", "fr": "Livre", "pt": "Galeria", "it": "Indice", "de": "Index",
                  "ru": "Индекс", "zh": "Index"}


def atributos(s: str) -> dict:
    return {k.lower(): (v1 or v2 or v3) for k, v1, v2, v3 in re.findall(r'(\w+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|(\S+))', s)}


def paginas_transcluidas(w: str, wt: str, tope: int = 12) -> list[tuple[str, str | None, str | None, str]]:
    """[(titulo de la pagina escaneada, desde, hasta, indice)] para cada <pages/>."""
    res = []
    for m in ETIQ_PAGES.finditer(wt):
        a = atributos(m.group(1))
        ind = a.get("index")
        if not ind:
            continue
        try:
            ini, fin = int(a.get("from", 0)), int(a.get("to", a.get("from", 0)))
        except ValueError:
            continue
        if not ini or fin < ini or fin - ini > tope:
            continue
        solo = a.get("onlysection")
        for n in range(ini, fin + 1):
            res.append((f"{PREFIJO_PAGINA[w]}:{ind}/{n}", solo or (a.get("fromsection") if n == ini else None),
                        solo or (a.get("tosection") if n == fin else None), f"{PREFIJO_INDICE[w]}:{ind}"))
    return res


# ---------------------------------------------------------------- idioma
PALABRAS = {
    "es": "el la los las que de y en un una por con para del al se no su sus como mas pero yo tu mi me te es fue era muy cuando donde sin sobre".split(),
    "en": "the and of to in that is was he she it with his her for as on be at by i you my not but are from or have this thy thou".split(),
    "fr": "le la les de des et en un une que qui je tu il elle nous vous ne pas dans sur pour par est au aux du mon ton son ses ces".split(),
    "gl": "o os as e non unha da do nas nos co coa xa nin ó á meu teu seu súa miña ten foi ao".split(),
    "pt": "o os as e não uma um da das do dos na nas no nos em com já nem ao aos à às meu teu seu sua minha tem foi pelo pela é são lhe vós".split(),
    "la": "et in est non ad cum quod qui quae sed ut nec per ex vel atque tibi mihi esse".split(),
    "it": "il lo gli e di che non una per con del della nel sono come più ma io tu mi ti".split(),
    "de": "der die das und ist nicht ich du er sie es wir ihr ein eine mit von zu den dem des im auf für sich mein dein".split(),
}
_PALABRAS = {k: set(v) for k, v in PALABRAS.items()}


def idioma_ok(texto: str, w: str) -> bool:
    """El texto es del idioma de su Wikisource. Entre lenguas vecinas (es/pt/gl, it/la) basta con quedar cerca del ganador."""
    gana = idioma(texto)
    if gana == w or w in ("zh", "ru") or gana in ("zh", "ru"):
        return gana == w
    toks = re.findall(r"[a-záéíóúñüàâçèêëîïôûœæäößãõìòù]+", texto.lower())
    puntos = {k: sum(1 for t in toks if t in v) for k, v in _PALABRAS.items()}
    return puntos.get(w, 0) >= 0.8 * max(puntos.values())


def idioma(texto: str) -> str:
    letras = [c for c in texto if c.isalpha()]
    if letras:
        cjk = sum(1 for c in letras if "\u4e00" <= c <= "\u9fff" or "\u3400" <= c <= "\u4dbf")
        cir = sum(1 for c in letras if "\u0400" <= c <= "\u04ff")
        if cjk / len(letras) > 0.5:
            return "zh"
        if cir / len(letras) > 0.5:
            return "ru"
    toks = re.findall(r"[a-záéíóúñüàâçèêëîïôûœæäößãõìòù]+", texto.lower())
    puntos = {k: sum(1 for t in toks if t in v) for k, v in _PALABRAS.items()}
    return max(puntos, key=puntos.get)


# ---------------------------------------------------------------- autores (Wikidata)
def fecha_wd(claims, prop):
    for c in claims.get(prop, []):
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
        if isinstance(v, dict) and "time" in v:
            m = re.match(r"([+-])(\d+)-", v["time"])
            if m:
                return int(m.group(2)) * (-1 if m.group(1) == "-" else 1), v.get("precision", 9)
    return None, None


def info_autor(w: str, pagina: str) -> dict:
    d = ws(w, {"action": "query", "prop": "pageprops", "titles": pagina, "redirects": 1})
    pags = d.get("query", {}).get("pages", [])
    if not pags or pags[0].get("missing"):
        return {"error": "pagina de autor no existe"}
    pagina_real = pags[0]["title"]
    qid = pags[0].get("pageprops", {}).get("wikibase_item")
    if not qid:
        return {"error": "sin Wikidata", "pagina": pagina_real}
    e = wd({"action": "wbgetentities", "ids": qid, "props": "claims|labels", "languages": "es|en|fr|pt|it|de|ru|zh"})
    ent = e.get("entities", {}).get(qid, {})
    claims = ent.get("claims", {})
    nac, _ = fecha_wd(claims, "P569")
    muerte, prec = fecha_wd(claims, "P570")
    paises = []
    for c in claims.get("P27", [])[:2]:
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
        if isinstance(v, dict) and v.get("id"):
            paises.append(v["id"])
    etiquetas = ent.get("labels", {})
    original = (etiquetas.get(w) or {}).get("value") or pagina_real.split(":", 1)[-1]
    # en ruso y chino la interfaz usa el nombre en letra latina; el original sirve para reconocer al autor
    nombre = (etiquetas.get("es") or etiquetas.get("en") or {}).get("value") if w in ("ru", "zh") else None
    nombre = nombre or (etiquetas.get(w) or etiquetas.get("es") or etiquetas.get("en") or {}).get("value") or original
    return {"pagina": pagina_real, "qid": qid, "nombre": nombre, "nombre_original": original, "nacimiento": nac, "muerte": muerte,
            "precision_muerte": prec, "paises_qid": paises}


def etiquetas_pais(qids: set[str]) -> dict:
    res = {}
    lista = sorted(qids)
    for i in range(0, len(lista), 50):
        e = wd({"action": "wbgetentities", "ids": "|".join(lista[i:i + 50]), "props": "labels", "languages": "es"})
        for q, ent in e.get("entities", {}).items():
            res[q] = ent.get("labels", {}).get("es", {}).get("value", q)
    return res


# ---------------------------------------------------------------- reglas
PREFIJOS_NO = ("Autor:", "Author:", "Auteur:", "Autore:", "Автор:", "作者:", "Categoría:", "Category:", "Catégorie:",
               "Categoria:", "Kategorie:", "Категория:", "Portal:", "Wikisource:", "Викитека:", "Índice:", "Index:",
               "Indice:", "Galeria:", "Индекс:", "Page:", "Página:", "Pagina:", "Seite:", "Страница:", "Ayuda:", "Help:",
               "Aide:", "Ajuda:", "Aiuto:", "Hilfe:", "Livre:", "Template:", "Plantilla:", "Vorlage:", "Шаблон:")
CAT_AUTOR = {  # categorias con las obras del autor
    "es": ["Categoría:Poesías de {n}", "Categoría:Poemas de {n}"], "en": ["Category:Poems by {n}"],
             "fr": ["Catégorie:Poèmes de {n}"], "pt": ["Categoria:Poemas de {n}", "Categoria:{n}"], "it": ["Categoria:Testi di {n}"], "de": ["Kategorie:{n}"], "ru": ["Категория:{n}"], "zh": []}
CAT_POESIA = {"de": "Kategorie:Gedicht", "ru": "Категория:Стихотворения"}
TRADUCCION = re.compile(r"\|\s*(?:translator|traductor|traducteur|traduction|trad|traduttore|tradutor|übersetzer|переводчик|譯者|译者)\s*=\s*[^|\s}]"
                        r"|\|\s*(?:ЯЗЫКОРИГИНАЛА|НАЗВАНИЕОРИГИНАЛА|ORIGINALTITEL|original_language)\s*=\s*[^|\s}]|translated by|traducci[oó]n de|traduit (?:par|de)|tradotto da|tradução de|übersetzt von|\{\{\s*(?:translation|traducción|traduction)",
                        re.I)
NO_ES_TEXTO = re.compile(r"\{\{\s*(?:versions|disambiguation|desambiguaci|homonymie|portal header|author\s*\||"
                         r"disambigua|begriffskl|неоднозначность|消歧義|消歧义)", re.I)
ANIO = re.compile(r"\|\s*(?:year|año|ano|annee|année|anno di pubblicazione|anno|jahr|erscheinungsjahr|ДАТАСОЗДАНИЯ|ДАТАПУБЛИКАЦИИ)\s*=\s*[^|\n]*?(\d{4})", re.I)


def sin_acentos(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    return re.sub(r"[^a-z ]", " ", "".join(c for c in s if not unicodedata.combining(c)))


def menciona_autor(wt: str, info: dict) -> bool:
    original = info.get("nombre_original") or ""
    if original and not re.search(r"[A-Za-z]", original):  # ruso, chino: se busca tal cual
        pagina = info["pagina"].split(":", 1)[-1]
        partes = [original, pagina] + ([original.split()[-1]] if " " in original else [])
        return any(len(x) >= 2 and x in wt for x in partes)
    plano = " ".join(sin_acentos(wt.replace("_", " ")).split())
    for n in {info["pagina"].split(":", 1)[-1], info["nombre"], original}:
        n = " ".join(sin_acentos(n).split())
        if n and n in plano:
            return True
        apellido = max(n.split(), key=len) if n.split() else ""
        if len(apellido) >= 6 and re.search(rf"\b{apellido}\b", plano):
            return True
    return False


def titulo_poema(titulo_pagina: str) -> str:
    partes = titulo_pagina.split("/")
    t = re.sub(r"\s*\((?:[^()]*\d{4}[^()]*|[^\W\d_][\w\.\-;, ]+)\)\s*$", "", partes[-1]).strip()
    if len(partes) > 1 and re.fullmatch(r"[IVXLCDM]+\.?|\d+\.?|[A-Z]\.?", t):
        libro = partes[0] if re.fullmatch(r"\d{4}", partes[-2]) else partes[-2]
        libro = re.sub(r"\s*\([^()]*\)\s*$", "", libro).strip()
        t = f"{libro}, {t.rstrip('.')}"
    return re.sub(r"^[IVXLCDM]+\.\s+(?=\S)", "", t)


def norm_clave(texto: str) -> str:
    lineas = [l for l in texto.split("\n") if len(l) > 4]
    s = " ".join(lineas[:2]).lower()
    s = re.sub(r"ъ\b", "", s).translate(str.maketrans("ѣіѳѵ", "еифи"))  # ortografia rusa anterior a 1918
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[\W\d_]", "", s)[:60]


# ---------------------------------------------------------------- recoleccion por autor
OBRA_DE_CONSULTA = re.compile(r"encyclop|dictionary|diccionario|dictionnaire|biograph|living age|magazine|review|revue|revista|"
                              r"cyclop|britannica|gazette|journal|anthology|antolog|anthologie|treasury|book of|library of|"
                              r"letters|cartas|lettres|life of|vida de|vie de|correspondance|obituar|necrolog|"
                              r"rivista|zeitschrift|lexikon|enciclopedia|dizionario|almanach|antologia|словарь|энциклопед|журнал|"
                              r"epistolario|zibaldone|pensieri di|lettere|operette|briefe|novelle|gartenlaube|mkl1888|adb:|blkö|"
                              r"meyers|pierer|brockhaus|contos|crônica|全唐文|全宋文|письм|pensieri|dissertazion|discorso|manuale|"
                              r"saggi|trattato|romanzo|racconti", re.I)
CAMPO_AUTOR = re.compile(r"\|\s*(?:author|autor|auteur|autore|nome e cognome dell'autore|автор|作者)\s*=\s*([^|\n}]*)", re.I)


def autor_declarado(wt: str) -> str | None:
    """Valor del campo autor de la cabecera, o None si no hay campo o esta vacio."""
    m = CAMPO_AUTOR.search(wt[:3000])
    if not m:
        return None
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", m.group(1)).strip()
    v = re.sub(r"\[\[|\]\]|^(?:Author|Autor|Auteur|Autore|Автор|作者):", "", v).strip()
    return v or None


def candidatos_autor(w: str, info: dict) -> tuple[list[str], set[str]]:
    nombre_pagina = info["pagina"].split(":", 1)[-1]
    rnd = random.Random(SEMILLA)
    primero: list[str] = []
    for plantilla in CAT_AUTOR[w]:
        primero += categoria(w, plantilla.format(n=nombre_pagina))
    n1 = {t: l for t, l in enlaces_de(w, [info["pagina"]]).items()
          if not t.startswith(PREFIJOS_NO) and not OBRA_DE_CONSULTA.search(t)}
    directos = set(n1)
    # colecciones: solo se abren las que declaran al autor (o no declaran a nadie y lo nombran)
    # con volcado, abrir una coleccion no cuesta: tambien las paginas indice cortas
    grandes = [t for t, l in n1.items() if l > (500 if con_volcado(w) else 1500)][:40]
    textos = contenidos(w, grandes) if grandes else {}
    n2: dict[str, int] = {}
    for t in grandes:
        wt = textos.get(t, {}).get("wt", "")
        dec = autor_declarado(wt)
        if (dec and menciona_autor(dec, info)) or (not dec and menciona_autor(wt[:4000], info)):
            n2.update(subpaginas(w, t))
            if con_volcado(w):  # indice con enlaces a cada poema
                n2.update({k: v for k, v in enlaces_de(w, [t]).items() if k != info["pagina"]})
    resto = [t for t, largo in {**n1, **n2}.items() if 150 <= largo <= 25000 and not t.startswith(PREFIJOS_NO)]
    # colecciones de poesia que vienen de la categoria del autor: se abren sus subpaginas (hasta tres)
    for t in [t for t in primero if POESIA.search(t)][:3]:
        primero += list(subpaginas(w, t))
    rnd.shuffle(primero)
    rnd.shuffle(resto)
    vistos, cands = set(), []
    for t in primero + resto:
        if t not in vistos and not OBRA_DE_CONSULTA.search(t):
            vistos.add(t)
            cands.append(t)
    # primero lo que se anuncia como poesia: por el titulo, o en de.wikisource por la categoria Gedicht
    poesia = {t for t in cands if POESIA.search(t)}
    if w in CAT_POESIA and con_volcado(w):
        poesia |= {t for t in cands if (pag := local(w, t)) and "[[" + CAT_POESIA[w] in pag["wt"]}
    elif w in CAT_POESIA:
        for i in range(0, min(len(cands), 400), 50):
            d = ws(w, {"action": "query", "prop": "categories", "clcategories": CAT_POESIA[w],
                       "titles": "|".join(cands[i:i + 50]), "cllimit": "max"})
            poesia |= {p["title"] for p in d.get("query", {}).get("pages", []) if p.get("categories")}
    cands = [t for t in cands if t in poesia] + [t for t in cands if t not in poesia]
    return cands, directos


POESIA = re.compile(r"\b(?:canti|rime|poesie|poes[ií]as?|poemas?|poems?|sonnets?|sonetti|sonetos|gedichte|lieder|balladen|"
                    r"стихотворени\w*|poésies|versos|versi|liriche|odi|idilli|rimas|cantares|baladas|odes|hymns|songs|"
                    r"elegie|chansons|fables|favole|f[aá]bulas|cancioneiro|lyrics|ballads|sonette|oden|elegien)\b", re.I)


OBRA = re.compile(r"\{\{\s*(?:Œuvre|Oeuvre|versions)\b", re.I)


def ediciones(w: str, titulos: list[str]) -> dict[str, str]:
    """Pagina de obra (lista de ediciones desde Wikidata) -> primera edicion con texto en este Wikisource."""
    res: dict[str, str] = {}
    for i in range(0, len(titulos), 50):
        d = ws(w, {"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "titles": "|".join(titulos[i:i + 50]), "redirects": 1})
        obra_qid = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in d.get("query", {}).get("pages", [])}
        qids = [q for q in obra_qid.values() if q]
        if not qids:
            continue
        e = wd({"action": "wbgetentities", "ids": "|".join(qids), "props": "claims"})
        eds: dict[str, list[str]] = {}
        for q, ent in e.get("entities", {}).items():
            for c in ent.get("claims", {}).get("P747", [])[:6]:
                v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
                if isinstance(v, dict) and v.get("id"):
                    eds.setdefault(q, []).append(v["id"])
        todas = sorted({x for l in eds.values() for x in l})
        enlace: dict[str, str] = {}
        for k in range(0, len(todas), 50):
            f = wd({"action": "wbgetentities", "ids": "|".join(todas[k:k + 50]), "props": "sitelinks", "sitefilter": f"{w}wikisource"})
            for q, ent in f.get("entities", {}).items():
                sl = ent.get("sitelinks", {}).get(f"{w}wikisource")
                if sl:
                    enlace[q] = sl["title"]
        for t, q in obra_qid.items():
            for ed in eds.get(q or "", []):
                if ed in enlace:
                    res[t] = enlace[ed]
                    break
    return res


TEATRO = re.compile(r"PERSONAGGI|PERSONNAGES|PERSONAJES|DRAMATIS PERSON|ATTO PRIMO|ACTE PREMIER|ACTO PRIMERO|\bACT I\b|"
                    r"ДЕЙСТВУЮЩИЕ ЛИЦА|versione diplomatica|\bScena I\b|\bScène I\b|\bEscena I\b")


def bloques_de(w: str, wt: str, trans: list, escaneadas: dict) -> list[str]:
    """Wikitexto del poema: <poem> en la pagina, en las paginas escaneadas o el cuerpo sin marcar."""
    bloques = bloques_poema(wt)
    if not bloques and trans:
        cuerpo = "\n".join(cuerpo_pagina_escaneada(escaneadas.get(t[0], {}).get("wt", ""), t[1], t[2]) for t in trans)
        if "<poem" in cuerpo.lower():
            bloques = [re.sub(r"</?poem[^>]*>", "\n", cuerpo, flags=re.I)]
    if not bloques and (w in ("zh", "de") or len(re.findall(r"<br\s*/?>\s*\n", wt)) >= 4):
        # en zh y de muchos poemas van sin <poem>, y en otros se corta el verso con <br>: el cuerpo despues de la cabecera
        cuerpo = re.sub(r"^\s*\{\{(?:[^{}]|\{\{[^{}]*\}\})*\}\}", "", wt, flags=re.S)
        cuerpo = re.split(r"\n==|\[\[(?:Category|Categoría|Catégorie|Categoria|Kategorie|Категория|分類|分类):", cuerpo)[0]
        if cuerpo.strip() and len(cuerpo) < 12000 and "{|" not in cuerpo:
            bloques = [cuerpo]
    return bloques


def texto_de(w: str, bloques: list[str]) -> str:
    texto = wikitexto_a_texto("\n\n".join(bloques))
    return re.sub(r"([，。！？；])(?=[^\n」』）])", r"\1\n", texto) if w == "zh" else texto


def evaluar(w, info, pagina, directos, padres, escaneadas, indices):
    wt = pagina["wt"]
    if NO_ES_TEXTO.search(wt):
        return None, "no es texto"
    if TRADUCCION.search(wt):
        return None, "traduccion"
    titulo = pagina["titulo"]
    padre = padres.get(titulo.rsplit("/", 1)[0]) if "/" in titulo else None
    trans = paginas_transcluidas(w, wt)
    dec = autor_declarado(wt) or (autor_declarado(padre["wt"]) if padre else None)
    if dec:
        ok = menciona_autor(dec, info)
    else:
        ok = titulo in directos or menciona_autor(wt, info) or bool(padre and menciona_autor(padre["wt"], info))
    if not ok and not dec and trans:
        ok = any(menciona_autor(indices.get(t[3], {}).get("wt", ""), info) for t in trans)
    if not ok:
        return None, "otro autor"
    # ru.wikisource titula "Poema (Autor)" o "Poema (Original; Traductor)": el parentesis manda
    par = re.search(r"\(([^()]*)\)\s*$", titulo.split("/")[0])
    if w == "ru" and par and not re.search(r"\d", par.group(1)) and not menciona_autor(par.group(1), info):
        return None, "otro autor"
    if padre and TRADUCCION.search(padre["wt"]):
        return None, "traduccion"
    bloques = bloques_de(w, wt, trans, escaneadas)
    if not bloques:
        return None, "sin poem"
    texto = texto_de(w, bloques)
    if w == "zh":
        if re.search(r"全唐文|全宋文|from\s*=\s*[^|\n]*文", wt[:600]):
            return None, "prosa"
        cortos = [l for l in texto.split("\n") if l.strip()]
        if cortos and sum(1 for l in cortos if len(re.sub(r"\W", "", l)) <= 9) / len(cortos) < 0.8:
            return None, "prosa"
    lineas = [l for l in texto.split("\n") if l.strip()]
    if TEATRO.search(texto):
        return None, "teatro"
    if sum(1 for l in lineas if l.strip().isupper() and len(l.strip()) > 2) > 3:
        return None, "varios poemas"
    if not (4 <= len(lineas) <= 120):
        return None, "largo"
    if sum(len(l) for l in lineas) / len(lineas) > (40 if w == "zh" else 90):
        return None, "prosa"
    if not idioma_ok(texto, w):
        return None, "otro idioma"
    anio = None
    for fuente in (wt, padre["wt"] if padre else ""):
        m = ANIO.search(fuente)
        if m and 1200 <= int(m.group(1)) <= info["muerte"] + 30:
            anio = int(m.group(1))
            break
    return {"idioma": w, "titulo": titulo_poema(pagina.get("titulo_mostrar", titulo)), "pagina": titulo, "revid": pagina["revid"],
            "anio": anio, "texto": texto, "autor_qid": info["qid"],
            "escaneo": sorted({t[3] for t in trans}) or None}, "ok"


def recolectar_autor(w, info, cuota, claves_vistas):
    cands, directos = candidatos_autor(w, info)
    confiables: set[str] = set()
    elegidos, motivos = [], {}
    titulos: set[str] = set()  # el mismo poema en otra edicion
    for i in range(0, min(len(cands), cuota * 5), 50):
        if len(elegidos) >= cuota:
            break
        lote = cands[i:i + 50]
        pags = contenidos(w, lote)
        obras = [t for t in lote if t in pags and OBRA.search(pags[t]["wt"])]
        if obras:
            mapa = ediciones(w, obras)
            for t in obras:  # paginas de versiones sin Wikidata: primer enlace de su lista
                if t not in mapa:
                    for enl in re.findall(r"^\*[^\n]*?\[\[([^\]|#]+)", pags[t]["wt"], flags=re.M):
                        enl = enl.strip()
                        if enl.startswith("/"):
                            enl = t + enl
                        if not enl.startswith(PREFIJOS_NO) and ":" not in enl.split("/")[0]:
                            mapa[t] = enl
                            break
            extra = contenidos(w, sorted(set(mapa.values()))) if mapa else {}
            for t in obras:
                if mapa.get(t) in extra:
                    pags[t] = extra[mapa[t]]
                    confiables.add(pags[t]["titulo"])
        # paginas de versiones (ruso): la que enlaza a sus ediciones como subpaginas; se prefiere la ortografia moderna (СО)
        versiones = {}
        for t in lote:
            p = pags.get(t)
            if p and not bloques_poema(p["wt"]) and not paginas_transcluidas(w, p["wt"]):
                subs = [x.strip() for x in re.findall(r"\[\[/([^\]|#]+)", p["wt"])]
                if subs:
                    versiones[t] = p["titulo"] + "/" + (next((x for x in subs if "СО" in x), None) or subs[0])
        if versiones:
            extra = contenidos(w, sorted(set(versiones.values())))
            for t, sub in versiones.items():
                if sub in extra:
                    pags[t] = {**extra[sub], "titulo_mostrar": pags[t]["titulo"]}
        padres_t = sorted({p["titulo"].rsplit("/", 1)[0] for p in pags.values() if "/" in p["titulo"]})
        padres = contenidos(w, padres_t) if padres_t else {}
        unicas = {p["titulo"]: p for p in pags.values()}.values()
        trans = [t for p in unicas if not bloques_poema(p["wt"]) for t in paginas_transcluidas(w, p["wt"])]
        escaneadas = contenidos(w, sorted({t[0] for t in trans})) if trans else {}
        indices = contenidos(w, sorted({t[3] for t in trans})) if trans else {}
        for t in lote:
            if len(elegidos) >= cuota:
                break
            p = pags.get(t)
            if not p:
                motivos["no existe"] = motivos.get("no existe", 0) + 1
                continue
            poema, motivo = evaluar(w, info, p, directos | confiables, padres, escaneadas, indices)
            if poema:
                clave = norm_clave(poema["texto"])
                tclave = sin_acentos(poema["titulo"].lower()).strip(" .")
                if clave in claves_vistas or (len(tclave) >= 10 and tclave in titulos):
                    motivo = "repetido"
                else:
                    claves_vistas.add(clave)
                    titulos.add(tclave)
                    elegidos.append(poema)
            motivos[motivo] = motivos.get(motivo, 0) + 1
    return elegidos, motivos


def guardar(ruta: Path, autores_ok, excluidos, poemas, con_paises=False):
    autores = [dict(a) for a in autores_ok]
    if con_paises:
        paises = etiquetas_pais({q for a in autores for q in a["paises_qid"]})
        for a in autores:
            a["paises"] = [paises.get(q, q) for q in a.pop("paises_qid")]
    ruta.write_text(json.dumps({"autores": autores, "excluidos": excluidos, "poemas": poemas}, ensure_ascii=False, indent=1), encoding="utf-8")


def main():
    """Un solo proceso y por turnos entre idiomas (es, en, fr, es...), para que un corte deje un corpus parejo.
    Guarda despues de cada autor en datos/crudo/parcial.json."""
    args = sys.argv[1:]
    solo = [a for a in args if not a.startswith("--")]  # paginas de autor sueltas: modo de prueba
    salida = RAIZ / "datos" / "crudo"
    salida.mkdir(parents=True, exist_ok=True)
    autores_ok, excluidos, poemas = [], [], []
    claves_vistas: set[str] = set()
    hechos: set[tuple[str, str]] = set()
    previo = salida / "parcial.json"
    if not solo and previo.exists() and "--de-cero" not in args:
        # se reanuda: lo ya recolectado no se vuelve a pedir
        d = json.loads(previo.read_text(encoding="utf-8"))
        autores_ok, excluidos, poemas = d["autores"], d["excluidos"], d["poemas"]
        # con volcado, volver a intentar a los que no dieron nada no cuesta peticiones
        excluidos = [e for e in excluidos if not (e["motivo"] == "ningun poema utilizable" and con_volcado(e["idioma"]))]
        hechos = {(a["idioma"], a.get("pedida", a["pagina"])) for a in autores_ok + excluidos}
        claves_vistas = {norm_clave(p["texto"]) for p in poemas}
        print(f"reanuda: {len(hechos)} autores ya vistos, {len(poemas)} poemas", flush=True)
    if "--cerrar" in args:  # cierra con lo que haya en parcial.json, sin pedir mas
        guardar(salida / "recolectado.json", autores_ok, excluidos, poemas, con_paises=True)
        print("cerrado con", len(poemas), "poemas", flush=True)
        return
    colas = {w: list(l) for w, l in AUTORES.items()}
    turnos = []
    while any(colas.values()):
        for w in colas:
            if colas[w]:
                turnos.append((w, *colas[w].pop(0)))
    # primero los idiomas con volcado (no piden casi nada a la API); luego el resto, por turnos
    turnos.sort(key=lambda t: (not con_volcado(t[0]), t[0] not in ("ru", "zh")))  # ruso y chino tienen menos
    totales = {w: sum(1 for p in poemas if p["idioma"] == w) for w in AUTORES}
    for w, pagina, cuota in turnos:
        if (solo and pagina not in solo) or (w, pagina) in hechos:
            continue
        info = info_autor(w, pagina)
        motivo = None
        if "error" in info:
            motivo = info["error"]
        elif info["muerte"] is None:
            motivo = "sin fecha de muerte en Wikidata"
        elif info["muerte"] > LIMITE_MUERTE:
            motivo = f"murio en {info['muerte']} (despues de {LIMITE_MUERTE})"
        if motivo:
            excluidos.append({"idioma": w, "pagina": pagina, "qid": info.get("qid"), "motivo": motivo})
            print(f"[{w}] FUERA {pagina}: {motivo}", flush=True)
            continue
        elegidos, motivos = recolectar_autor(w, info, cuota, claves_vistas)
        totales[w] += len(elegidos)
        print(f"[{w}] {info['nombre']} ({info['nacimiento']}-{info['muerte']}): {len(elegidos)}/{cuota} {motivos} | totales {totales}", flush=True)
        if elegidos:
            autores_ok.append({**info, "idioma": w, "pedida": pagina})
            poemas.extend(elegidos)
        else:
            excluidos.append({"idioma": w, "pagina": pagina, "qid": info["qid"], "motivo": "ningun poema utilizable"})
        bd().commit()
        guardar(salida / ("prueba_parcial.json" if solo else "parcial.json"), autores_ok, excluidos, poemas)
    guardar(salida / ("prueba.json" if solo else "recolectado.json"), autores_ok, excluidos, poemas, con_paises=True)
    print("poemas:", len(poemas), "autores:", len(autores_ok), totales, flush=True)


if __name__ == "__main__":
    main()
