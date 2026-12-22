"""Volcados oficiales de Wikisource -> almacen local de paginas (.cache/paginas.sqlite).

Uso:  .venv/Scripts/python herramientas/volcados.py [es pt it de]

Para no depender de la API (que limita con 429), se bajan los volcados
pages-articles de dumps.wikimedia.org y se guardan pagina por pagina.
Solo caben los de espanol, portugues, italiano y aleman (1.4 GB entre los
cuatro); los de ingles (3.5 GB), frances (2.6 GB), ruso (2.1 GB) y chino
(12.8 GB) pasan el limite de 2 GB del encargo, asi que esos idiomas siguen
por la API, con cache por pagina.

Tambien vuelca al almacen las paginas que ya estaban en la cache de la API
(.cache/api), para no volver a pedirlas aunque cambie el lote.
"""
from __future__ import annotations

import bz2
import json
import re
import sqlite3
import subprocess
import sys
import zlib
from pathlib import Path
from xml.etree.ElementTree import iterparse

RAIZ = Path(__file__).resolve().parent.parent
DIR = RAIZ / ".cache" / "volcados"
BD = RAIZ / ".cache" / "paginas.sqlite"
UA = "GalaxiaPoemas/0.1 (proyecto escolar sin fines de lucro; uso local)"
CABEN = ["es", "pt", "it", "de"]


def abrir() -> sqlite3.Connection:
    c = sqlite3.connect(BD)
    c.execute("CREATE TABLE IF NOT EXISTS paginas (w TEXT, titulo TEXT, revid INTEGER, wt BLOB, PRIMARY KEY (w, titulo))")
    c.execute("CREATE TABLE IF NOT EXISTS redirecciones (w TEXT, desde TEXT, hacia TEXT, PRIMARY KEY (w, desde))")
    c.execute("CREATE TABLE IF NOT EXISTS volcados (w TEXT PRIMARY KEY, archivo TEXT)")
    return c


def bajar(w: str) -> Path:
    DIR.mkdir(parents=True, exist_ok=True)
    f = DIR / f"{w}wikisource-latest-pages-articles.xml.bz2"
    url = f"https://dumps.wikimedia.org/{w}wikisource/latest/{f.name}"
    # curl reanuda si el archivo quedo a medias
    subprocess.run(["curl", "-sS", "-L", "-C", "-", "-A", UA, "-o", str(f), url], check=True)
    return f


REDIR = re.compile(r"^\s*#\s*(?:redirect|redirecci[oó]n|redirecionamento|rinvia|weiterleitung)\s*\[\[([^\]|#]+)", re.I)


def cargar(c: sqlite3.Connection, w: str, f: Path):
    if c.execute("SELECT 1 FROM volcados WHERE w=?", (w,)).fetchone():
        print(f"[{w}] ya cargado", flush=True)
        return
    c.execute("DELETE FROM paginas WHERE w=?", (w,))
    c.execute("DELETE FROM redirecciones WHERE w=?", (w,))
    n = 0
    titulo = ns = revid = texto = None
    with bz2.open(f, "rb") as fh:
        for ev, el in iterparse(fh, events=("end",)):
            tag = el.tag.rsplit("}", 1)[-1]
            if tag == "title":
                titulo = el.text
            elif tag == "ns":
                ns = int(el.text)
            elif tag == "revision":
                for h in el:
                    t = h.tag.rsplit("}", 1)[-1]
                    if t == "id":
                        revid = int(h.text)
                    elif t == "text":
                        texto = h.text or ""
            elif tag == "page":
                # principal, autor y paginas escaneadas/indices (espacios de nombres >= 100)
                if titulo and texto is not None and (ns == 0 or ns >= 100):
                    m = REDIR.match(texto)
                    if m:
                        c.execute("INSERT OR REPLACE INTO redirecciones VALUES (?,?,?)", (w, titulo, m.group(1).strip().replace("_", " ")))
                    else:
                        c.execute("INSERT OR REPLACE INTO paginas VALUES (?,?,?,?)", (w, titulo, revid, zlib.compress(texto.encode("utf-8"))))
                    n += 1
                    if n % 50000 == 0:
                        c.commit()
                        print(f"[{w}] {n} paginas", flush=True)
                titulo = ns = revid = texto = None
                el.clear()
    c.execute("INSERT OR REPLACE INTO volcados VALUES (?,?)", (w, f.name))
    c.commit()
    print(f"[{w}] listo: {n} paginas", flush=True)


def idioma_lote(textos: list[str]) -> str | None:
    """De que Wikisource salio un lote viejo de la cache (la cache no guarda la direccion)."""
    sys.path.insert(0, str(Path(__file__).parent))
    from recolectar import idioma  # noqa: E402
    t = "\n".join(textos)[:200000]
    return idioma(t) if t.strip() else None


def importar_cache(c: sqlite3.Connection):
    """Paginas ya bajadas por la API de en, fr, ru y zh (las otras vienen del volcado)."""
    n = 0
    for f in sorted((RAIZ / ".cache" / "api").glob("*.json")):
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            continue
        paginas = [p for p in d.get("query", {}).get("pages", []) if p.get("revisions")]
        if not paginas or "slots" not in paginas[0]["revisions"][0]:
            continue
        textos = [p["revisions"][0].get("slots", {}).get("main", {}).get("content", "") for p in paginas]
        w = idioma_lote(textos)
        if w not in ("en", "fr", "ru", "zh"):
            continue
        for p, wt in zip(paginas, textos):
            c.execute("INSERT OR IGNORE INTO paginas VALUES (?,?,?,?)", (w, p["title"], p["revisions"][0].get("revid"), zlib.compress(wt.encode("utf-8"))))
            n += 1
        for r in d["query"].get("redirects", []):
            c.execute("INSERT OR IGNORE INTO redirecciones VALUES (?,?,?)", (w, r["from"], r["to"]))
    c.commit()
    print(f"cache de la API: {n} paginas importadas", flush=True)


def main():
    pedidos = sys.argv[1:] or CABEN
    c = abrir()
    importar_cache(c)
    for w in pedidos:
        if w not in CABEN:
            print(f"[{w}] no cabe en el limite de 2 GB; sigue por la API", flush=True)
            continue
        cargar(c, w, bajar(w))


if __name__ == "__main__":
    main()
