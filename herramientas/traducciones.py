"""Arma lo que la pagina baja en cada idioma, desde datos/idiomas. Revisa que cada verso traducido caiga en su verso.

datos/idiomas/
  fuente/*.txt        `## id | titulo en espanol | titulo en ingles` y un renglon por verso: `espanol ¦ ingles` (hechas con IA).
                      `## id#k` traduce solo la parte k (0 es la primera) de una obra larga.
  resumenes/<id>.txt  un renglon por parte de una obra larga: `espanol ¦ ingles`
  titulos.tsv, nombres.tsv, lugares.tsv, paises.tsv, retratos.json, fichas/*.txt
public/datos/         nombres-<l>.json (con la galaxia), titulos-<l>.json (en cuanto se ve), y a pedido fichas/, traducciones/, pinyin/ y busqueda-<l>.json
"""
import collections
import json
import re
import shutil
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import fichas as F  # noqa: E402
from encabezados import clave, separar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
IDIOMAS = RAIZ / "datos" / "idiomas"
PUB = RAIZ / "public" / "datos"
LENGUAS = ("es", "en")
# Las partes de Hojas de hierba (1855) no llevan titulo: se nombran por su primer verso
PARTES_ES = {"en-walt-whitman-leaves-of-grass": ["Me celebro a mí mismo", "Acérquense más a mí", "Pensar en el tiempo", "Vago toda la noche en mi visión",
             "Los cuerpos de hombres y mujeres me ciñen", "Paseando por la acera o a caballo por este camino", "De pronto, de su guarida rancia y soñolienta",
             "¡Abran paso ahí, Jonathan!", "Había un niño que salía cada día", "¿Quién aprende completa mi lección?", "Grandes son los mitos", "Un joven vino a mí"]}
PARTES_EN = {"es-ramon-lopez-ve-la-suave-patria": ["Proem", "First Act", "Interlude", "Second Act"]}


def sin_nombre(autor):
    """Commons escribe de varias formas que no se sabe quien hizo el retrato; se quita y queda lo que si dice."""
    return re.sub(r"^((not applicable or|anonymous|unknown( author| artist)?)\s*)+[\s.,;]*(\(.*)?$|^((not applicable or|anonymous|unknown( author| artist)?)\s*)+[\s.,;]*", "", autor, flags=re.I).strip()


def tabla(nombre: str) -> dict:
    return {l.split("\t")[0]: l.split("\t")[1:] for l in (IDIOMAS / nombre).read_text(encoding="utf-8").splitlines() if l}


def leer_fuente() -> dict:
    """{id: {titulos: (es, en), es: [renglones], en: [renglones]}}; un renglon vacio separa estrofas.
    Un poema escrito en espanol o en ingles solo lleva la otra lengua, sin ¦."""
    todo: dict = {}
    for f in sorted((IDIOMAS / "fuente").glob("*.txt")):
        actual = None
        for k, l in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
            if l.startswith("## "):
                i, es, en = [x.strip() for x in l[3:].split(" | ")]
                if i in todo:
                    raise SystemExit(f"{f.name}:{k} repetido {i}")
                propias = [l for l in LENGUAS if not i.startswith(l + "-")]
                actual = todo[i] = {"titulos": (es, en), **{l: [] for l in propias}}
            elif actual is not None:
                partes = [x.strip() for x in l.split("¦")]
                if len(partes) != (len(propias) if l.strip() else 1):
                    raise SystemExit(f"{f.name}:{k} sin sus idiomas ({', '.join(propias)}): {l}")
                for n, x in enumerate(propias):
                    actual[x].append(partes[n if l.strip() else 0])
    for t in todo.values():
        for l in LENGUAS:
            while t.get(l) and not t[l][-1]:
                t[l].pop()
    return todo


def tramo(p: dict, k: int | None) -> str:
    """El texto original de la parte k, o el poema entero."""
    if k is None:
        return p["texto"].rstrip("\n")
    L, ps = p["texto"].split("\n"), p["partes"]
    return "\n".join(L[ps[k]["verso"]:ps[k + 1]["verso"] if k + 1 < len(ps) else None]).rstrip("\n")


def sin_cabeza(p: dict, tr: list[str]) -> tuple[str, list[str]]:
    """La pagina recibe los versos sin titulo repetido, dedicatoria ni epigrafe: a la traduccion se le quita lo mismo."""
    lineas, resto = p["texto"].rstrip("\n").split("\n"), separar(p)[1].rstrip("\n").split("\n")
    k = len(lineas) - len(resto)
    if lineas[k:] != resto:
        raise ValueError(f"{p['id']}: el encabezado no esta al principio")
    return " ".join(t for o, t in zip(lineas[:k], tr[:k]) if o.strip() and clave(o) != clave(p["titulo"])), tr[k:]


def desalineados(texto: str, tr: list[str]) -> str | None:
    """Que renglon no corresponde: cada verso con su verso y cada hueco con su hueco."""
    lineas = texto.split("\n")
    for k, (a, b) in enumerate(zip(lineas, tr), 1):
        if bool(a.strip()) != bool(b.strip()):
            return f"renglon {k}: «{a}» / «{b}»"
    return None if len(lineas) == len(tr) else f"{len(lineas)} renglones contra {len(tr)}"


def parte(i: str) -> tuple[str, int | None]:
    a, _, k = i.partition("#")
    return a, int(k) if k else None


def plano(t: str) -> str:
    """Igual que el indice de posiciones.py."""
    t = "".join(c for c in unicodedata.normalize("NFKD", t.lower()) if not unicodedata.combining(c))
    return re.sub(r"[^\w\u4e00-\u9fff]+", " ", t).strip()


# Lecturas del chino clasico que el diccionario, hecho para el moderno, elige mal
LECTURAS = {"还": "huán", "长": "cháng", "不": "bù", "一": "yī", "朝": "zhāo"}
FRASES = {"长": {"zhǎng": ["长大", "长老", "生长", "长成", "长幼", "长者", "长子", "长女", "兄长", "少长", "年长", "渐长", "长吏", "长官", "亭长", "队长", "消长", "滋长", "长养"]},
          "朝": {"cháo": ["朝廷", "朝中", "朝天", "朝士", "朝官", "朝臣", "朝野", "朝衣", "朝服", "朝市", "天朝", "圣朝", "汉朝", "六朝", "南朝", "前朝", "先朝", "两朝", "三朝", "满朝", "当朝", "早朝", "入朝", "上朝", "退朝", "罢朝", "归朝", "来朝", "朝贺", "朝谒", "朝拜", "本朝", "皇朝", "朝回", "朝班", "朝簪", "朝宗"]},
          "还": {"hái": []}}


def pinyin(texto: str) -> str:
    """Una silaba por letra, palabra por palabra del diccionario; se consulta en letra simplificada, que es la que trae frases."""
    from opencc import OpenCC
    from pypinyin import Style, pinyin as leer

    def silabas(s: str) -> list[str]:
        r = [x[0] for x in leer(s, style=Style.TONE, errors=lambda t: list(t))]
        for i, c in enumerate(s):
            if c in LECTURAS and len(r) == len(s):
                r[i] = next((otra for otra, fs in FRASES.get(c, {}).items() if any(s.startswith(f, i - f.index(c)) for f in fs if i >= f.index(c))), LECTURAS[c])
        return r
    signos = str.maketrans({"，": ",", "。": ".", "！": "!", "？": "?", "；": ";", "：": ":", "、": ",", "「": "«", "」": "»", "『": "«", "』": "»", "《": "«", "》": "»", "（": "(", "）": ")", "　": " "})
    a_simple, salida = OpenCC("t2s"), []
    for l in texto.split("\n"):
        s = " ".join(silabas(a_simple.convert(l))).translate(signos)
        s = re.sub(r"\s+([,.;:!?»)])", r"\1", re.sub(r"([«(])\s+", r"\1", re.sub(r"\s+", " ", s))).strip()
        salida.append(s[:1].upper() + s[1:])
    return "\n".join(salida)


def escribir(ruta: Path, dato) -> int:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(dato, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return ruta.stat().st_size


def main() -> int:
    d = json.loads((RAIZ / "datos/poemas.json").read_text(encoding="utf-8"))
    poemas = {p["id"]: p for p in d["poemas"]}
    autores = {a["id"]: a for a in d["autores"]}
    fuente, titulos, nombres, lugares, paises = leer_fuente(), F.titulos(), tabla("nombres.tsv"), tabla("lugares.tsv"), tabla("paises.tsv")
    fichas = F.leer()
    fallas = [f"sin titulo: {i}" for i in poemas if i not in titulos] + [f"sin nombre: {a}" for a in autores if a not in nombres] + [f"sin ficha: {a}" for a in autores if a not in fichas]
    for i, t in fuente.items():
        pid, k = parte(i)
        fallas += [f"{i}: {m}" for m in ["no existe"] if pid not in poemas] or [f"{i} ({l}): {m}" for l in LENGUAS if l in t and (m := desalineados(tramo(poemas[pid], k), t[l]))]
    resumenes = {}
    for f in (IDIOMAS / "resumenes").glob("*.txt"):
        r = [[x.strip() for x in l.split("¦")] for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]
        if len(r) != len(poemas[f.stem]["partes"]) or any(len(x) != 2 for x in r):
            fallas.append(f"resumen incompleto: {f.stem}")
        resumenes[f.stem] = r
    if fallas:
        print("\n".join(fallas))
        return 1

    for carpeta in ("fichas", "traducciones", "pinyin"):
        shutil.rmtree(PUB / carpeta, ignore_errors=True)
    hechos_ruta, retratos_ruta = IDIOMAS / "fuentes.json", IDIOMAS / "retratos.json"
    fuentes = json.loads(hechos_ruta.read_text(encoding="utf-8"))
    retratos = json.loads(retratos_ruta.read_text(encoding="utf-8")) if retratos_ruta.exists() else {}
    por_autor: dict = collections.defaultdict(list)
    for p in d["poemas"]:
        por_autor[p["autor"]].append(p)
    usados = {a["paises"][0] for a in autores.values()}
    for n, l in enumerate(LENGUAS):
        suyos = {i: t for i, t in fuente.items() if l in t}
        con_texto = sorted({poemas[parte(i)[0]]["autor"] for i in [*suyos, *resumenes]})
        # con la galaxia solo viaja lo que se lee en ella, los nombres; los titulos llegan despues o al abrir un enlace
        dato = {"a": {a: x[n] for a, x in nombres.items() if x[n] != autores[a]["nombre"]}, "c": {a: x[2] for a, x in nombres.items() if len(x) > 2 and x[2]},
                "k": {k: x[n] for k, x in paises.items() if k in usados and x[n] != k},
                "tr": con_texto, "n": {"enteros": sum("#" not in i for i in suyos), "empezados": len({parte(i)[0] for i in suyos if "#" in i})}}
        peso = escribir(PUB / f"nombres-{l}.json", dato)
        escribir(PUB / f"titulos-{l}.json", {"t": {i: titulos[i][n] for i, p in poemas.items() if titulos[i][n] != p["titulo"]}, "p": PARTES_ES if l == "es" else PARTES_EN})
        for a, x in fichas.items():
            lu, f = lugares[a], fuentes[a]
            inicial = F.poema_inicial(a, x["empezar"], por_autor[a], titulos)
            ficha = {"bio": x[l], "nace": lu[n], "muere": lu[2 + n], "pais": paises[autores[a]["paises"][0]][n], "fuentes": f,
                     **({"empezar": inicial} if inicial else {}), **({"retrato": {**retratos[a], "autor": sin_nombre(retratos[a]["autor"])}} if a in retratos else {})}
            escribir(PUB / "fichas" / l / f"{a}.json", ficha)
        busca = {}
        tr: dict = collections.defaultdict(dict)
        for i, t in suyos.items():
            pid, k = parte(i)
            epigrafe, renglones_tr = sin_cabeza(poemas[pid], t[l]) if k is None else ("", t[l])
            texto = "\n".join(renglones_tr)
            uno = tr[poemas[pid]["autor"]].setdefault(pid, {})
            if epigrafe:
                uno["e"] = epigrafe
            if k is None:
                uno["texto"] = texto
            else:
                uno.setdefault("partes", {})[str(k)] = texto
            # un renglon por verso, en su mismo lugar que en el original: asi se sabe a que verso llevar
            antes = 0 if not k else sum(bool(x.strip()) for x in poemas[pid]["texto"].split("\n")[: poemas[pid]["partes"][k]["verso"]])
            renglones = busca.setdefault(pid, [])
            renglones += [""] * (antes - len(renglones)) + [plano(x) for x in renglones_tr if x.strip()]
        busca = {i: "\n".join(r) for i, r in busca.items()}
        for i, r in resumenes.items():
            tr[poemas[i]["autor"]].setdefault(i, {})["resumen"] = [x[n] for x in r]
        for a, x in tr.items():
            escribir(PUB / "traducciones" / l / f"{a}.json", x)
        print(l, "nombres", peso // 1024, "KB; versos", escribir(PUB / f"busqueda-{l}.json", busca) // 1024, "KB")
    for a, ps in por_autor.items():
        if autores[a]["idioma"] == "zh":
            escribir(PUB / "pinyin" / f"{a}.json", {p["id"]: pinyin(separar(p)[1].rstrip("\n")) for p in ps})
    hechos = {parte(i)[0] for i, t in fuente.items()}
    print(len(hechos), "poemas traducidos; faltan", dict(collections.Counter(p["idioma"] for i, p in poemas.items() if i not in hechos)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
