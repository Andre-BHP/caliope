"""Embeddings multilingues, reduccion a 3D y archivos para la pagina.

Uso:  .venv/Scripts/python herramientas/posiciones.py
Entrada: datos/poemas.json (de preparar_corpus.py)
Salida:
  datos/embeddings.npy        vectores normalizados (no se sirven a la pagina)
  datos/vecinos.json          10 vecinos mas cercanos por poema (coseno)
  public/datos/galaxia.json   lo que carga la pagina: autores y poemas con x,y,z
  public/datos/textos/*.json  textos por autor (se cargan al abrir un poema)
Despues hay que correr climas.py, que agrega el mundo de cada poema.

Modelo: BAAI/bge-m3 (licencia MIT), corre local con sentence-transformers.
Mapa: galaxia espiral con un sector por autor, mezclada a proposito (no por tema,
idioma, siglo ni pais). Los vectores sirven para los vecinos y el camino de luz.
"""
from __future__ import annotations

import collections
import json
import re
import unicodedata
import os
import sys
from pathlib import Path

import epocas  # el estilo de cada autor
from regiones import region
import numpy as np

from encabezados import separar

RAIZ = Path(__file__).resolve().parent.parent
os.environ.setdefault("HF_HOME", str(RAIZ / ".cache" / "hf"))  # el modelo se guarda fuera del repo
MODELO = "BAAI/bge-m3"
SEMILLA = 20261212
MAX_TOKENS = 320  # titulo y primeros versos: basta para el tema y cabe en CPU


def base(k: int, n: int, brazos: int = 3) -> tuple[float, float]:
    """Lugar k de n en la espiral, sin el temblor: que tan afuera (0 a 1) y su angulo."""
    t = (k // brazos + 0.5) / ((n + brazos - 1) // brazos)
    return t, (k % brazos) * 2 * np.pi / brazos + 2.4 * t * np.pi


def revolver(ids: list[str], idioma: dict, region_de: dict) -> list[str]:
    """Sorteo de verdad (semilla fija) y despues miles de cambios de lugar entre dos autores, solo si asi los vecinos
    se parecen menos en lengua y region. No mira la fama, el siglo ni cuantos poemas hay. Al crecer el catalogo se
    sortea todo otra vez: los nuevos caen entre los demas. Los enlaces van por nombre y no cambian."""
    azar = np.random.default_rng(SEMILLA + len(ids))
    orden, n = [ids[i] for i in azar.permutation(len(ids))], len(ids)
    xy = np.array([[(0.1 + 0.9 * t ** 0.85) * f(ang) for f in (np.cos, np.sin)] for t, ang in (base(k, n) for k in range(n))])
    d = np.linalg.norm(xy[:, None] - xy[None], axis=2) + np.eye(n) * 9
    cerca = [set() for _ in range(n)]
    for k, fila in enumerate(np.argsort(d, axis=1)[:, :6]):
        for j in fila:
            cerca[k].add(int(j)); cerca[int(j)].add(k)
    igual = lambda a, b: (idioma[a] == idioma[b]) + (region_de[a] == region_de[b])
    costo = lambda k: sum(igual(orden[k], orden[j]) for j in cerca[k])
    for _ in range(60 * n):
        i, j = (int(x) for x in azar.integers(0, n, 2))
        antes = costo(i) + costo(j)
        orden[i], orden[j] = orden[j], orden[i]
        if costo(i) + costo(j) > antes:
            orden[i], orden[j] = orden[j], orden[i]
    return orden


def main():
    datos = json.loads((RAIZ / "datos" / "poemas.json").read_text(encoding="utf-8"))
    poemas, autores = datos["poemas"], datos["autores"]
    textos = [f"{p['titulo']}\n{p['texto']}" for p in poemas]

    # Cache por poema (huella del texto): solo se calcula lo nuevo o lo que cambio.
    import hashlib
    cache_dir = RAIZ / ".cache" / "emb"
    cache_dir.mkdir(parents=True, exist_ok=True)
    huellas = [hashlib.sha1(f"{MODELO}|{MAX_TOKENS}|{t}".encode()).hexdigest() for t in textos]
    faltan = [i for i, h in enumerate(huellas) if not (cache_dir / f"{h}.npy").exists()]
    if "--provisional" in sys.argv:
        # Solo para probar el diseno mientras el modelo calcula: n-gramas de letras. No se publica.
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.decomposition import TruncatedSVD
        x = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4), max_features=40000, sublinear_tf=True).fit_transform(textos)
        emb = TruncatedSVD(128, random_state=SEMILLA).fit_transform(x)
        emb /= np.linalg.norm(emb, axis=1, keepdims=True)
        faltan = []
    elif faltan:
        from sentence_transformers import SentenceTransformer
        import torch
        torch.manual_seed(SEMILLA)
        torch.set_num_threads(os.cpu_count() or 4)
        modelo = SentenceTransformer(MODELO, device="cpu")
        modelo.max_seq_length = MAX_TOKENS
        print(f"calculando {len(faltan)} de {len(textos)}", flush=True)
        for k in range(0, len(faltan), 32):
            lote = faltan[k:k + 32]
            vec = modelo.encode([textos[i] for i in lote], batch_size=8, normalize_embeddings=True)
            for i, v in zip(lote, vec):
                np.save(cache_dir / f"{huellas[i]}.npy", v.astype(np.float32))
            print(f"  {min(k + 32, len(faltan))}/{len(faltan)}", flush=True)
    if "--provisional" not in sys.argv:
        emb = np.stack([np.load(cache_dir / f"{h}.npy") for h in huellas])
        np.save(RAIZ / "datos" / "embeddings.npy", emb.astype(np.float32))

    # Centrar por idioma: se resta el promedio de cada idioma para que la
    # lengua pese menos que el tema. Se vuelve a normalizar.
    idiomas = np.array([p["idioma"] for p in poemas])
    # Con menos de ocho poemas ese promedio son los poemas mismos (con uno solo queda en ceros): esas lenguas comparten uno.
    cuantos = collections.Counter(idiomas.tolist())
    idiomas = np.array([l if cuantos[l] >= 8 else "pocas" for l in idiomas])
    centrado = emb.copy()
    for l in np.unique(idiomas):
        m = idiomas == l
        centrado[m] -= centrado[m].mean(axis=0)
    centrado /= np.linalg.norm(centrado, axis=1, keepdims=True)

    # Vecinos (coseno) sobre el vector centrado
    sim = centrado @ centrado.T
    np.fill_diagonal(sim, -1)
    orden = np.argsort(-sim, axis=1)[:, :10]
    vecinos = {poemas[i]["id"]: [[poemas[j]["id"], round(float(sim[i, j]), 4)] for j in orden[i]] for i in range(len(poemas))}
    (RAIZ / "datos" / "vecinos.json").write_text(json.dumps(vecinos, ensure_ascii=False), encoding="utf-8")

    # Mapa: una galaxia espiral de tres brazos. Cada autor es un sector; sus poemas, planetas en orbita.
    # El orden es un sorteo: no sale del tema, el idioma, el siglo, el pais, la fama ni la cantidad de poemas.
    # Los vectores quedan para los vecinos (recomendaciones) y el camino de luz.
    rnd = np.random.default_rng(SEMILLA)
    ids_autor = np.array([p["autor"] for p in poemas])
    versos = np.array([sum(1 for l in p["texto"].split("\n") if l.strip()) for p in poemas])
    por_autor_i = {a: np.where(ids_autor == a)[0] for a in dict.fromkeys(ids_autor)}
    idioma_autor = {a["id"]: a["idioma"] for a in autores}
    region_autor = {a["id"]: region(next((x for x in a["paises"] if not re.fullmatch(r"Q\d+", x)), None)) for a in autores}
    sin = [a for a in por_autor_i if not region_autor[a]]
    if sin:
        raise SystemExit(f"sin region (herramientas/regiones.py): {sin}")
    orden_autores = revolver(sorted(por_autor_i), idioma_autor, region_autor)
    n_s = len(orden_autores)
    BRAZOS, RADIO = 3, 10.0
    # Planetas de cada sector: girasol (angulo aureo), chicos adentro y grandes afuera.
    radio_planeta = 0.007 + 0.0045 * np.log2(1 + versos / 14)
    final = np.zeros((len(poemas), 3))
    locales, radios_s = {}, {}
    aureo = np.pi * (3 - np.sqrt(5))
    for a, idx in por_autor_i.items():
        idx = sorted(idx, key=lambda i: (radio_planeta[i], rnd.random()))
        r_s, pos = 0.0, []
        for k, i in enumerate(idx):
            rr = 0.05 + 0.052 * np.sqrt(k + 0.6) + (0.05 if radio_planeta[i] > 0.035 else 0)
            ang = k * aureo + rnd.random() * 0.3
            pos.append((i, np.array([rr * np.cos(ang), rnd.normal(0, 0.008), rr * np.sin(ang)])))
        # espacio alrededor de cada planeta (mas si es obra larga, que lleva anillos): al abrirlo, ningun vecino lo tapa
        q = np.array([[p[0], p[2]] for _, p in pos])
        aire = np.array([radio_planeta[i] * ((3.8 if len(poemas[i]["partes"]) > 20 else 2.7) if poemas[i].get("partes") else 1.7) for i, _ in pos])
        for _ in range(600):
            # la estrella del autor sigue despejada
            lejos = np.linalg.norm(q, axis=1)
            q *= np.maximum(1, (0.05 + aire) / np.maximum(lejos, 1e-6))[:, None]
            d = q[:, None] - q[None, :]
            dist = np.linalg.norm(d, axis=2) + np.eye(len(q))
            falta = np.clip(aire[:, None] + aire[None, :] - dist, 0, None)
            np.fill_diagonal(falta, 0)
            if falta.max() < 1e-4:
                break
            q += (d / dist[:, :, None] * falta[:, :, None] * 0.45).sum(axis=1)
        pos = [(i, np.array([q[k][0], p[1], q[k][1]])) for k, (i, p) in enumerate(pos)]
        r_s = max(float(np.linalg.norm(q[k])) + radio_planeta[i] for k, (i, _) in enumerate(pos))
        # el plano del sector se inclina un poco: de lejos no parecen monedas iguales
        eje = rnd.normal(0, 0.3, 3) + np.array([0, 1, 0])
        eje /= np.linalg.norm(eje)
        u = np.cross(eje, [1, 0, 0]); u /= np.linalg.norm(u)
        v = np.cross(eje, u)
        locales[a] = [(i, p[0] * u + p[1] * eje + p[2] * v) for i, p in pos]
        radios_s[a] = round(float(r_s + 0.03), 3)
    centros_s = {}
    for k, a in enumerate(orden_autores):
        t, giro = base(k, n_s, BRAZOS)
        r = RADIO * (0.1 + 0.9 * t ** 0.85) + rnd.normal(0, 0.35)
        ang = giro + rnd.normal(0, 0.06)
        y = rnd.normal(0, 0.3 * (1.15 - t))
        centros_s[a] = np.array([r * np.cos(ang), y, r * np.sin(ang)])
    # separar sectores que se tocan (empujones en el plano)
    claves = list(centros_s)
    C = np.array([centros_s[a] for a in claves])
    Rr = np.array([radios_s[a] for a in claves])
    for _ in range(300):
        d = C[:, None, [0, 2]] - C[None, :, [0, 2]]
        dist = np.linalg.norm(d, axis=2) + np.eye(len(C))
        minimo = Rr[:, None] + Rr[None, :] + 0.12
        solape = np.clip(minimo - dist, 0, None)
        np.fill_diagonal(solape, 0)
        if solape.max() < 1e-3:
            break
        emp = (d / dist[:, :, None] * solape[:, :, None] * 0.5).sum(axis=1)
        C[:, [0, 2]] += emp
    centros_s = {a: C[k] for k, a in enumerate(claves)}
    for a, lista_l in locales.items():
        for i, p in lista_l:
            final[i] = centros_s[a] + p
    print(f"sectores: {n_s}, radio de la galaxia: {np.linalg.norm(C[:, [0, 2]], axis=1).max():.1f}")
    centros = centros_s

    # Archivos para la pagina
    pub = RAIZ / "public" / "datos"
    (pub / "textos").mkdir(parents=True, exist_ok=True)
    salida_autores = []
    wikis = json.loads((RAIZ / "datos/idiomas/wikipedias.json").read_text(encoding="utf-8"))["autores"]  # poco conocido: pagina en menos de 15
    for a in autores:
        c = centros.get(a["id"])
        if c is None:
            continue
        salida_autores.append({
            "id": a["id"], "nombre": a["nombre"], "nac": a["nacimiento"], "muerte": a["muerte"],
            **({"f": a["vida"]} if a.get("vida") else {}), "pais": next((x for x in a["paises"] if not re.fullmatch(r"Q\d+", x)), None), "idioma": a["idioma"], "g": region_autor[a["id"]],
            "xyz": [round(float(v), 4) for v in c],
            "n": int((ids_autor == a["id"]).sum()), "r": round(float(radios_s[a["id"]]), 3),
            "w": a.get("wikisource"),
            **({"p": 1} if wikis.get(a["id"], 99) < 15 else {}),
            **({"o": a["nombre_original"]} if a.get("nombre_original") and a["nombre_original"] != a["nombre"] else {}),
        })
    # el modelo y el mapa usan el texto entero; la pagina recibe los versos sin titulo repetido ni dedicatoria
    cabezas = [separar(p) for p in poemas]
    versos = [int(v) - sum(1 for l in p["texto"].split("\n") if l.strip()) + sum(1 for l in t.split("\n") if l.strip()) for v, p, (_, t) in zip(versos, poemas, cabezas)]
    print(f"{sum(1 for e, _ in cabezas if e)} epigrafes, {sum(1 for p, (_, t) in zip(poemas, cabezas) if t != p['texto'])} textos sin encabezado")
    poemas = [{**p, "texto": t, "e": e} for p, (e, t) in zip(poemas, cabezas)]
    salida_poemas = []
    for i, p in enumerate(poemas):
        salida_poemas.append({
            "id": p["id"], "t": p["titulo"], "a": p["autor"], "l": p["idioma"],
            "y": p.get("anio"), "xyz": [round(float(v), 4) for v in final[i]],
            "v": [poemas[j]["id"] for j in orden[i][:5]], "n": int(versos[i]),
            **({"p": [[x["nombre"], x["versos"]] for x in p["partes"]]} if p.get("partes") else {}),
        })
    (pub / "galaxia.json").write_text(json.dumps(epocas.aplicar({"autores": salida_autores, "poemas": salida_poemas}), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    por_autor: dict[str, list] = {}
    for p in poemas:
        por_autor.setdefault(p["autor"], []).append({"id": p["id"], "t": p["titulo"], "texto": p["texto"], "fuente": p["fuente"], "licencia": p["licencia"], **({"e": p["e"]} if p["e"] else {}),
                                                     **({"partes": p["partes"]} if p.get("partes") else {})})
    for a, lista in por_autor.items():
        (pub / "textos" / f"{a}.json").write_text(json.dumps(lista, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # indice para buscar por palabra: texto en minusculas, sin acentos ni signos (se carga solo al buscar)
    def plano(t: str) -> str:
        t = unicodedata.normalize("NFKD", t.lower())
        t = "".join(c for c in t if not unicodedata.combining(c))
        return re.sub(r"[^\w\u4e00-\u9fff]+", " ", t).strip()

    def por_verso(t: str) -> str:  # un renglon por verso (los que tienen texto): asi se sabe en cual esta la palabra
        return "\n".join(plano(l) for l in t.split("\n") if l.strip())
    (pub / "busqueda.json").write_text(json.dumps({p["id"]: por_verso(p["texto"]) for p in poemas}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(salida_poemas)} poemas, {len(salida_autores)} autores. galaxia.json: {(pub / 'galaxia.json').stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
