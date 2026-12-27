"""Revisa datos/poemas.json: copias, avisos de la fuente, fechas y topes. Sale con error si algo falla."""
import collections
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import epocas  # noqa: E402
from encabezados import separar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def clave(linea: str) -> str:
    s = unicodedata.normalize("NFKD", linea.lower())
    return "".join(c for c in s if c.isalnum())


def idiomas(poemas: list) -> list[str]:
    """Lo que baja la pagina: nada que se lea solo en chino o en cirilico, y cada verso traducido en su renglon."""
    pub, fallas = RAIZ / "public" / "datos", []
    ajeno, legible = re.compile(r"[\u0370-\u06ff\u0750-\u077f\u0900-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]"), re.compile(r"[A-Za-z\u00c0-\u024f]")

    def leer(f: Path) -> dict:
        return json.loads(f.read_text(encoding="utf-8"))
    autores, por_id = leer(pub / "galaxia.json")["autores"], {p["id"]: p for p in poemas}
    for l in ("es", "en"):
        n = leer(pub / f"nombres-{l}.json") | leer(pub / f"titulos-{l}.json")
        for p in poemas:
            t = n["t"].get(p["id"], p["titulo"])
            if ajeno.search(t) or not legible.search(t):
                fallas.append(f"título ilegible ({l}): {p['id']} {t}")
        for a in autores:
            nombre, f = n["a"].get(a["id"], a["nombre"]), pub / "fichas" / l / f"{a['id']}.json"
            if ajeno.search(nombre):
                fallas.append(f"nombre ilegible ({l}): {a['id']} {nombre}")
            if not f.exists() or not leer(f)["bio"]:
                fallas.append(f"sin biografía ({l}): {a['id']}")
        for f in (pub / "traducciones" / l).glob("*.json"):
            for i, t in leer(f).items():
                renglones, cortes = separar(por_id[i])[1].split("\n"), [x["verso"] for x in por_id[i].get("partes") or []] + [None]
                tramos = [(renglones, t["texto"])] if "texto" in t else [(renglones[cortes[int(k)]:cortes[int(k) + 1]], x) for k, x in t.get("partes", {}).items()]
                for a, b in tramos:
                    a, b = "\n".join(a).rstrip("\n").split("\n"), b.split("\n")
                    if len(a) != len(b) or any(bool(x.strip()) != bool(y.strip()) for x, y in zip(a, b)):
                        fallas.append(f"traducción desalineada ({l}): {i}")
    # cada autor abre con el estilo de su epoca, y siempre con el mismo
    g = leer(pub / "galaxia.json")
    antes = {a["id"]: a.get("e") for a in g["autores"]}
    fallas += [f"estilo que no sigue la regla: {a['id']} {antes[a['id']]} / {a['e']}" for a in epocas.aplicar(g)["autores"] if a["e"] != antes[a["id"]]]
    for a in ("dante-alighieri", "atlas"), ("li-bai", "atlas"), ("johann-wolfgang-von-goethe", "observatorio"), ("ruben-dario", "cabina"):
        if antes.get(a[0]) != a[1]:
            fallas.append(f"estilo: {a[0]} es {antes.get(a[0])}, no {a[1]}")
    return fallas


def explorar():
    """Las estrellas por explorar: columnas parejas, nadie repetido, nadie muerto despues de 1925, y ningun autor que ya tenga poemas."""
    ruta = RAIZ / "public/datos/explorar.json"
    if not ruta.exists():
        return []
    e, malas = json.loads(ruta.read_text(encoding="utf8")), []
    if len({len(e[k]) for k in "qnoabpl"}) != 1:
        malas.append("explorar: columnas de distinto largo")
    if len(set(e["q"])) != len(e["q"]):
        malas.append("explorar: alguien se repite")
    fin = lambda f: f if isinstance(f, int) else f[0] + 9 if f[1] == 8 else f[0] * 100
    malas += [f"explorar: {n} muere en {b}" for q, n, b in zip(e["q"], e["n"], e["b"]) if fin(b) > 1925 and str(q) not in e["aparte"]]
    malas += [f"explorar: Q{q} es aparte y tiene poemas o le falta algo" for q, x in e["aparte"].items() if f"Q{q}" in {(a.get("wikidata") or "").rsplit("/", 1)[-1] for a in json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf8"))["autores"]} or not (x["es"] and x["en"] and len(x["libre"]) == 2 and x["enlaces"])]
    con = {a["wikidata"].rsplit("/", 1)[1] for a in json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf8"))["autores"] if a.get("wikidata")}
    malas += [f"explorar: Q{q} ya tiene poemas" for q in e["q"] if f"Q{q}" in con]
    malas += [f"explorar: {n} sin lugar valido" for n, p in zip(e["n"], e["p"]) if not 0 <= p <= len(e["lugares"])]
    return malas


def main() -> int:
    poemas = json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf-8"))["poemas"]
    fallas: list[str] = []
    ids = collections.Counter(p["id"] for p in poemas)
    fallas += [f"id repetido: {i}" for i, n in ids.items() if n > 1]
    por_autor = collections.Counter(p["autor"] for p in poemas)
    fallas += [f"más de 40 poemas: {a} ({n})" for a, n in por_autor.items() if n > 40]
    vistos: dict = {}
    for p in poemas:
        lineas, partes = p["texto"].split("\n"), p.get("partes") or [{"nombre": "", "verso": 0}]
        cortes = [x["verso"] for x in partes] + [len(lineas)]
        for k, parte in enumerate(partes):
            nombre, texto = f"{p['id']} {parte['nombre']}".strip(), "\n".join(lineas[cortes[k]:cortes[k + 1]])
            versos = [clave(x) for x in texto.split("\n") if clave(x)]
            if not versos:
                fallas.append(f"vacío: {nombre}")
                continue
            # copia: la segunda aparicion de un bloque de 12 versos seguidos con 8 distintos o mas
            bloques: dict = {}
            for i in range(len(versos) - 11):
                b = tuple(versos[i:i + 12])
                if len(set(b)) >= 8 and i - bloques.setdefault(b, i) >= 12:
                    fallas.append(f"bloque repetido: {nombre}, verso {i + 1}")
                    break
            if re.search(r"\{\{|\]\]|<ref|ELIMINADA|px\|", texto):
                fallas.append(f"resto de la fuente: {nombre}")
        inicio = (p["autor"], tuple(clave(x) for x in p["texto"].split("\n") if clave(x))[:4])
        if inicio in vistos:
            fallas.append(f"mismo arranque: {p['id']} y {vistos[inicio]}")
        vistos[inicio] = p["id"]
    # falsificaciones confesadas por Iglesias Figueroa que Wikisource numera entre las rimas de Bécquer
    falsas = ("paraquelosleasconlosojosgrises", "paraquelosleascontusojosgrises", "nohassentidoenlanoche")
    fallas += [f"falso Bécquer: {p['id']}" for p in poemas if p["autor"] == "gustavo-adolfo-becquer" and clave(p["texto"].split("\n")[0]) in falsas]
    fallas += idiomas(poemas)
    fallas += explorar()
    cuantas = json.loads((RAIZ / "datos/idiomas/wikipedias.json").read_text(encoding="utf-8"))["autores"]
    fallas += [f"sin contar en cuántas Wikipedias está: {a}" for a in por_autor if a not in cuantas]  # sin eso no se sabe si es poco conocido
    print("\n".join(fallas) or f"{len(poemas)} poemas, {len(por_autor)} autores: sin copias, sin restos, sin pasar de 40 por autor; nombres, títulos y biografías en español e inglés; traducciones verso con verso")
    return bool(fallas)


if __name__ == "__main__":
    sys.exit(main())
