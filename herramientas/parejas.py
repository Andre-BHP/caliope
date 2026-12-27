"""Prueba de sentido: 50 parejas de vecinos cercanos para que Andre las marque.

Uso:  .venv/Scripts/python herramientas/parejas.py
Entrada: datos/poemas.json, datos/vecinos.json
Salida:  revision/PAREJAS_50.md

Seleccion (semilla fija): 35 parejas entre idiomas distintos y 15 del mismo idioma
pero de autores distintos, con un tope por combinacion de idiomas para que
aparezcan todos. Cada poema aparece en una sola pareja. Se toma el
vecino mas cercano que cumpla la condicion, entre los 10 mas cercanos.
"""
from __future__ import annotations

import json
import random
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SEMILLA = 20261212
NOMBRE = {"es": "español", "en": "inglés", "fr": "francés", "pt": "portugués", "it": "italiano",
          "de": "alemán", "ru": "ruso", "zh": "chino clásico", "ar": "árabe", "fa": "persa", "tr": "turco", "az": "azerí", "hy": "armenio", "ka": "georgiano",
          "haw": "hawaiano", "af": "afrikáans", "sw": "suajili", "xh": "xhosa", "mi": "maorí", "grc": "griego antiguo", "la": "latín",
          "vi": "vietnamita", "ko": "coreano", "ja": "japonés", "ta": "tamil", "sa": "sánscrito", "hi": "hindi", "bn": "bengalí", "ur": "urdu", "mr": "maratí", "ms": "malayo", "tl": "tagalo", "nah": "náhuatl", "quy": "quechua", "he": "hebreo", "yi": "yidis", "el": "griego moderno", "pl": "polaco", "hu": "húngaro", "ro": "rumano", "bg": "búlgaro", "uk": "ucraniano", "sl": "esloveno", "sr": "serbio", "cs": "checo", "sv": "sueco", "no": "noruego", "da": "danés", "is": "islandés", "et": "estonio", "lt": "lituano", "fi": "finés"}
POR_COMBINACION = 3  # como mucho 3 parejas por combinacion de idiomas, para que salgan los ocho


def extracto(texto: str, n: int = 4) -> str:
    lineas = [l for l in texto.split("\n") if l.strip()][:n]
    return "<br>".join(l.replace("|", "\\|").replace("*", "\\*") for l in lineas)


def main():
    datos = json.loads((RAIZ / "datos" / "poemas.json").read_text(encoding="utf-8"))
    vecinos = json.loads((RAIZ / "datos" / "vecinos.json").read_text(encoding="utf-8"))
    poemas = {p["id"]: p for p in datos["poemas"]}
    autores = {a["id"]: a for a in datos["autores"]}
    rnd = random.Random(SEMILLA)
    orden = list(poemas)
    rnd.shuffle(orden)
    usados: set[str] = set()
    cruzadas, mismas = [], []
    combinaciones: dict[tuple, int] = {}
    for pid in orden:
        if pid in usados:
            continue
        p = poemas[pid]
        for vid, sim in vecinos[pid][:10]:
            if vid in usados or vid == pid:
                continue
            q = poemas[vid]
            if q["autor"] == p["autor"]:
                continue
            comb = tuple(sorted((p["idioma"], q["idioma"])))
            if combinaciones.get(comb, 0) >= POR_COMBINACION:
                continue
            if q["idioma"] != p["idioma"] and len(cruzadas) < 35:
                cruzadas.append((p, q, sim))
            elif q["idioma"] == p["idioma"] and len(mismas) < 15:
                mismas.append((p, q, sim))
            else:
                continue
            usados.update({pid, vid})
            combinaciones[comb] = combinaciones.get(comb, 0) + 1
            break
        if len(cruzadas) >= 35 and len(mismas) >= 15:
            break
    parejas = cruzadas + mismas
    rnd.shuffle(parejas)

    sims = sorted(s for _, _, s in parejas)
    L = [
        "# Prueba de sentido: 50 parejas de vecinos", "",
        "Para André. Cada pareja son dos poemas que el modelo puso muy cerca. Marca con una `x` si te parece que hablan de algo parecido "
        "(tema, imagen, situación) aunque estén en idiomas distintos. Meta del plan: 35 de 50.", "",
        f"- 35 parejas de idiomas distintos y 15 del mismo idioma con autores distintos. Mismo autor nunca.",
        f"- Modelo: BAAI/bge-m3 (MIT), local. Similitud coseno después de restar el promedio de cada idioma (va de -1 a 1; aquí de {sims[0]:.2f} a {sims[-1]:.2f}).",
        "- Se muestran los primeros 4 versos; el enlace abre el poema completo en Wikisource.",
        "- Si la mayoría que tiene sentido coincide por tema y no por emoción, la interfaz dirá «por tema».", "",
        "Resultado: ___ de 50 tienen sentido.", "",
    ]
    for i, (p, q, sim) in enumerate(parejas, 1):
        ap, aq = autores[p["autor"]], autores[q["autor"]]
        L += [
            f"## {i}. {p['titulo']} / {q['titulo']}", "",
            f"Similitud {sim:.2f} · {NOMBRE[p['idioma']]} y {NOMBRE[q['idioma']]}", "",
            "| | |", "|---|---|",
            f"| **[{p['titulo']}]({p['fuente']})**<br>{ap['nombre']} ({ap['muerte']}) | **[{q['titulo']}]({q['fuente']})**<br>{aq['nombre']} ({aq['muerte']}) |",
            f"| {extracto(p['texto'])} | {extracto(q['texto'])} |", "",
            "- [ ] Tiene sentido", "- [ ] No tiene sentido", "- Nota: ", "",
        ]
    (RAIZ / "revision").mkdir(exist_ok=True)
    (RAIZ / "revision" / "PAREJAS_50.md").write_text("\n".join(L), encoding="utf-8")
    print(len(cruzadas), "entre idiomas,", len(mismas), "mismo idioma")


if __name__ == "__main__":
    main()
