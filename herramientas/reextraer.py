"""Vuelve a sacar el texto de cada poema de las paginas ya guardadas en .cache, sin red.

Uso:  .venv/Scripts/python herramientas/reextraer.py
Sirve cuando cambia la limpieza del wikitexto en recolectar.py: misma pagina y misma revision, texto mejor sacado.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import recolectar as R  # noqa: E402

RUTA = Path(__file__).resolve().parent.parent / "datos" / "crudo" / "recolectado.json"
crudo = json.loads(RUTA.read_text(encoding="utf-8"))
cambian = sin_pagina = 0
for p in crudo["poemas"]:
    pag = R.local(p["idioma"], p["pagina"])
    if not pag or pag["revid"] != p["revid"]:
        sin_pagina += 1
        continue
    trans = R.paginas_transcluidas(p["idioma"], pag["wt"])
    escaneadas = {t[0]: R.local(p["idioma"], t[0]) or {} for t in trans}
    bloques = R.bloques_de(p["idioma"], pag["wt"], trans, escaneadas)
    texto = R.texto_de(p["idioma"], bloques) if bloques else p["texto"]
    cambian += texto != p["texto"]
    p["texto"] = texto
RUTA.write_text(json.dumps(crudo, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(crudo['poemas'])} poemas, {cambian} con texto corregido, {sin_pagina} sin su revision guardada")
