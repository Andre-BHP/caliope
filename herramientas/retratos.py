"""Retratos de los autores: solo imagenes de Wikimedia Commons marcadas como dominio publico (o CC0), con su credito.
Una peticion a la vez y con pausa. Deja public/datos/retratos/<autor>.webp y datos/idiomas/retratos.json."""
import html
import io
import json
import re
import sys
import time
import urllib.error
import urllib.request

from PIL import Image

sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent))
from hechos import RAIZ, SALIDA, UA, pedir, trozos  # noqa: E402

DESTINO = RAIZ / "public" / "datos" / "retratos"
FICHA = RAIZ / "datos" / "idiomas" / "retratos.json"
LIBRE = re.compile(r"public domain|^pd\b|^cc0", re.I)
# Revisados a mano: no son un retrato del autor o no se distingue la cara
NO_SIRVEN: set[str] = {  # vistos uno por uno: no se ve su cara, o no es su retrato
    "juan-leon-mera",  # la portada de un libro
    "lu-you",  # un parque con su estatua al fondo
    "charles-d-orleans",  # una letra miniada con muchas personas
    "victor-daley",  # dos hombres, sin decir cual es
    "he-zhizhang",  # un paisaje con una figura minima
    "abu-said-abuljair",  # una estatua vista de lejos
    "abu-talib",  # una escena con muchas personas, sin decir cual es
    "farroji-sistani",  # una escena con muchas personas, sin decir cual es
    "mahsati-ganyavi",  # una escena con muchas personas, sin decir cual es
    "naghash-hovnatan",  # una escena con muchas personas, sin decir cual es
    "naser-josrow",  # un timbre postal de 2003
    "siamanto",  # no se distingue la cara
    "al-jansa",  # dibujo de Kahlil Gibran, muerto en 1931: en Mexico aun no es libre
    "al-mutanabbi",  # dibujo de Kahlil Gibran, muerto en 1931: en Mexico aun no es libre
    "qays-ibn-al-mulawwah-majnun",  # dibujo de Kahlil Gibran, muerto en 1931: en Mexico aun no es libre
    "rumi",  # pintura de Hossein Behzad, muerto en 1968
    "rudaki",  # pintura de Hossein Behzad, muerto en 1968
    "farid-ud-din-attar",  # pintura de Hossein Behzad, muerto en 1968
    "fajruddin-iraqui",  # dibujo de Abbas Rassam Arjangi, muerto en 1975
    "hatef-isfahani",  # dibujo de Abbas Rassam Arjangi, muerto en 1975
    "naziri-nishapuri",  # dibujo de Abbas Rassam Arjangi, muerto en 1975
    "al-buhturi",  # dibujo moderno, imaginado y sin autor conocido
    "bashar-ibn-burd",  # dibujo moderno, imaginado y sin autor conocido
    "tarafa",  # dibujo moderno, imaginado y sin autor conocido
    "imru-al-qays",  # dibujo moderno, imaginado y sin autor conocido
    "vahshi-bafqui",  # dibujo moderno, imaginado y sin autor conocido
    "agabeyim-aga-yavanshir",  # dibujo moderno, imaginado y sin autor conocido
    "abu-al-atahiya",  # dibujo moderno, imaginado y sin autor conocido
    "ibn-al-rumi",  # dibujo moderno, imaginado y sin autor conocido
    "besiki",  # dibujo moderno, imaginado y sin autor conocido
    "aisha-taymur",  # la foto parece de otra epoca
}
# hojas de caligrafia con el poeta abajo: se guarda solo la figura (izquierda, arriba, derecha, abajo; en partes de la imagen)
RECORTE = {"cen-can": (.27, .56, .73, 1), "wang-changlin": (.27, .56, .73, 1)}


def limpio(t: str | None) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()


def bajar(url: str) -> bytes:
    for intento in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()
        except urllib.error.HTTPError as e:
            espera = max(int(e.headers.get("Retry-After") or 0), 60 * (intento + 1))
            print(e.code, "espero", espera, flush=True)
            time.sleep(espera)
    raise SystemExit("sin respuesta")


def main() -> None:
    hechos = json.loads(SALIDA.read_text(encoding="utf-8"))
    DESTINO.mkdir(parents=True, exist_ok=True)
    archivo = {"File:" + f["imagen"].replace("_", " "): a for a, f in hechos.items() if f.get("imagen")}
    salida, sin = {}, {}
    for g in trozos(sorted(archivo), 25):
        d = pedir("https://commons.wikimedia.org/w/api.php", action="query", prop="imageinfo", iiprop="url|extmetadata", iiurlwidth="330",
                  iiextmetadatafilter="LicenseShortName|Artist|DateTimeOriginal|ObjectName", titles="|".join(g))["query"]
        de = {n["to"]: n["from"] for n in d.get("normalized", [])}
        for p in d["pages"]:
            a = archivo.get(de.get(p["title"], p["title"]))
            if not a or not p.get("imageinfo"):
                sin[p["title"]] = "no esta"
                continue
            i = p["imageinfo"][0]
            m = {k: limpio(v.get("value")) for k, v in i.get("extmetadata", {}).items()}
            if a in NO_SIRVEN or not LIBRE.search(m.get("LicenseShortName", "")):
                sin[a] = m.get("LicenseShortName", "sin licencia")
                continue
            f = DESTINO / f"{a}.webp"
            if not f.exists():
                try:
                    im = Image.open(io.BytesIO(bajar(i["thumburl"]))).convert("RGB")
                except OSError as e:
                    sin[a] = str(e)
                    continue
                w, h = im.size
                if a in RECORTE:
                    x0, y0, x1, y1 = RECORTE[a]
                    im = im.crop((round(w * x0), round(h * y0), round(w * x1), round(h * y1)))
                elif h > w * 1.3:  # la cara queda arriba en los retratos altos
                    im = im.crop((0, 0, w, round(w * 1.3)))
                im.thumbnail((240, 312))
                im.save(f, "WEBP", quality=74)
                time.sleep(3)
            salida[a] = {"autor": m.get("Artist", "")[:90], "fecha": m.get("DateTimeOriginal", "")[:40], "licencia": m["LicenseShortName"], "pagina": i["descriptionurl"], "alto": Image.open(f).height, "ancho": Image.open(f).width}
        print(len(salida), "retratos", flush=True)
    FICHA.write_text(json.dumps(dict(sorted(salida.items())), ensure_ascii=False, indent=1), encoding="utf-8")
    print("sin retrato:", sin)


if __name__ == "__main__":
    main()
