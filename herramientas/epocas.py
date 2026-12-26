"""Estilo de cada autor segun su epoca, y la cultura de sus adornos. Se escribe en public/datos/galaxia.json.

Regla:
1. Anio de su obra: la mediana de los anios de sus poemas, si hay tres o mas fechados en vida
   (las ediciones postumas no dicen cuando escribio).
2. Si no, la mitad de su vida adulta: entre los 20 anios y su muerte. Sin nacimiento conocido,
   se toma la muerte menos 22.
3. Hasta 1600, atlas; de 1601 a 1850, observatorio; de 1851 en adelante, cabina.
4. Sin ninguna fecha: uno fijo, sacado de su id.
5. A_MANO cambia a quien le quede claramente mejor otro, con su motivo.
"""
import json, statistics, zlib
from pathlib import Path

RUTA = Path(__file__).resolve().parent.parent / "public" / "datos" / "galaxia.json"
ESTILOS = ("atlas", "observatorio", "cabina")
A_MANO: dict[str, tuple[str, str]] = {}



def anio_de_obra(a: dict, anios: list[int]) -> float | None:
    en_vida = [y for y in anios if a["muerte"] is None or y <= a["muerte"]]
    if len(en_vida) >= 3:
        return statistics.median(en_vida)
    if a["muerte"] is None:
        return None
    return (a["nac"] + 20 + a["muerte"]) / 2 if a["nac"] is not None else a["muerte"] - 22


def estilo(a: dict, anios: list[int]) -> str:
    if a["id"] in A_MANO:
        return A_MANO[a["id"]][0]
    y = anio_de_obra(a, anios)
    if y is None:
        return ESTILOS[zlib.crc32(a["id"].encode()) % 3]
    return "atlas" if y <= 1600 else "observatorio" if y <= 1850 else "cabina"


def aplicar(g: dict) -> dict:
    anios: dict[str, list[int]] = {}
    for p in g["poemas"]:
        if p["y"]:
            anios.setdefault(p["a"], []).append(p["y"])
    for a in g["autores"]:
        a["e"] = estilo(a, anios.get(a["id"], []))
    return g


if __name__ == "__main__":
    g = aplicar(json.loads(RUTA.read_text(encoding="utf-8")))
    RUTA.write_text(json.dumps(g, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print({e: sum(a["e"] == e for a in g["autores"]) for e in ESTILOS})
