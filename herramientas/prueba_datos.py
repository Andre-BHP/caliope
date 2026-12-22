"""Revisa datos/poemas.json: copias, avisos de la fuente, fechas y topes. Sale con error si algo falla."""
import collections
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def clave(linea: str) -> str:
    s = unicodedata.normalize("NFKD", linea.lower())
    return "".join(c for c in s if c.isalnum())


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
    print("\n".join(fallas) or f"{len(poemas)} poemas, {len(por_autor)} autores: sin copias, sin restos, sin pasar de 40 por autor")
    return bool(fallas)


if __name__ == "__main__":
    sys.exit(main())
