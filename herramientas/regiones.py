"""Region del mundo de cada autor, segun el pais que trae Wikidata, y que tan revueltos quedaron en la galaxia.

Uso:  .venv/Scripts/python -X utf8 herramientas/regiones.py     # cuenta por region y compara los vecinos con un sorteo
La region es la del pais que trae su ficha; quien nacio en otra lo dice su biografia.
Turquia, Armenia, Azerbaiyan y Georgia van con Asia; Rusia, con Europa.
"""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
REGIONES = {"af": "África", "oc": "Oceanía", "as": "Asia", "am": "América", "eu": "Europa"}
PAISES = {
    "af": "Egipto|Túnez|Argelia|Marruecos|Libia|Sudán|Etiopía|Eritrea|Somalia|Kenia|Tanzania|Zanzíbar|Uganda|Nigeria|Níger|Ghana|Senegal|Malí|Mauritania|Angola|Mozambique|Cabo Verde|Santo Tomé|Guinea|Madagascar|Mauricio|Reunión|Sudáfrica|Lesoto|Botsuana|Namibia|Zimbabue|Camerún|Congo|Ruanda|Burundi|Gambia|Sierra Leona|Liberia|Benín|Togo|Imperio etíope|Califato de Sokoto|Colonia del Cabo|Comoras|Yibuti",
    "oc": "Australia|Nueva Zelanda|Hawái|Reino de Hawái|Samoa|Tonga|Fiyi|Papúa|Tahití|Polinesia|Islas Cook|Kiribati|Tuvalu|Micronesia",
    "as": "Irán|Azerbaiyán|Arabia|Turquía|Imperio otomano|Georgia|Irak|Armenia|Siria|Líbano|Palestina|Israel|Jordania|Yemen|Omán|Baréin|Catar|Kuwait|Emiratos|Afganistán|Pakistán|India|Raj|Bangladés|Nepal|Sri Lanka|Birmania|Tailandia|Camboya|Laos|Vietnam|Dai Viet|Malasia|Indonesia|Singapur|Filipinas|Capitanía General de las Filipinas|China|dinastía|Taiwán|Mongolia|Corea|Joseon|Japón|Kazajistán|Uzbekistán|Turkmenistán|Tayikistán|Kirguistán|Imperio mogol|Califato",
    "am": "México|Nueva España|Virreinato|Guatemala|Honduras|El Salvador|Nicaragua|Costa Rica|Panamá|Cuba|Haití|República Dominicana|Puerto Rico|Jamaica|Trinidad|Barbados|Martinica|Guadalupe|Colombia|Venezuela|Ecuador|Perú|Bolivia|Chile|Argentina|Uruguay|Paraguay|Brasil|Imperio del Brasil|Guyana|Surinam|Estados Unidos|Canadá|Terranova|Imperio español",
    "eu": "España|Corona de|Portugal|Francia|Bélgica|Países Bajos|Luxemburgo|Suiza|Italia|República de|Estados Pontificios|Alemania|Reino de|Ducado de|Gran Ducado|Electorado|Sacro Imperio|Hesse|Austria|Imperio austr|Hungría|Chequia|Bohemia|Eslovaquia|Polonia|Ucrania|Bielorrusia|Lituania|Letonia|Estonia|Finlandia|Suecia|Noruega|Dinamarca|Islandia|Irlanda|Reino Unido|Inglaterra|Escocia|Gales|Rusia|Imperio ruso|República Rusa|República Socialista|Rumania|Moldavia|Bulgaria|Serbia|Croacia|Eslovenia|Bosnia|Montenegro|Macedonia|Albania|Grecia|Chipre|Malta|Principado|Mancomunidad",
}
# primero lo particular: «Reino de Hawai» antes que «Reino de», «Virreinato del Peru» antes que nada
_REGLAS = [(g, re.compile(rf"^(?:{PAISES[g]})")) for g in ("af", "oc", "as", "am", "eu")]


def region(pais: str | None) -> str | None:
    return next((g for g, r in _REGLAS if pais and r.search(pais)), None)


def parecidos(xyz, clave, k: int = 6) -> float:
    """De los k vecinos mas cercanos de cada autor, que parte comparte `clave` con el."""
    import numpy as np
    d = np.linalg.norm(xyz[:, None, [0, 2]] - xyz[None, :, [0, 2]], axis=2)
    np.fill_diagonal(d, 1e9)
    v = np.argsort(d, axis=1)[:, :k]
    return float((clave[v] == clave[:, None]).mean())


def main():
    import sys

    import numpy as np
    ruta = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "public/datos/galaxia.json"
    A = json.loads(ruta.read_text(encoding="utf-8"))["autores"]
    c = collections.Counter(a["g"] for a in A)
    print(", ".join(f"{REGIONES[g]} {c[g]}" for g in REGIONES), f"= {len(A)}")
    xyz, rnd = np.array([a["xyz"] for a in A]), np.random.default_rng(7)
    r = np.linalg.norm(xyz[:, [0, 2]], axis=1)
    for nombre, clave in (("región", [a["g"] for a in A]), ("lengua", [a["idioma"] for a in A]), ("siglo", [a["muerte"] // 100 for a in A]), ("poco conocido", [a.get("p", 0) for a in A])):
        clave = np.array(clave)
        azar = [parecidos(xyz, rnd.permutation(clave)) for _ in range(200)]
        print(f"vecinos con igual {nombre}: {parecidos(xyz, clave):.1%}; en 200 sorteos, {np.mean(azar):.1%} (de {min(azar):.1%} a {max(azar):.1%})")
    n = np.array([a["n"] for a in A])
    print(f"cuantos poemas tiene contra distancia al centro: correlación {np.corrcoef(n.argsort().argsort(), r.argsort().argsort())[0, 1]:+.2f} (0 es sin orden)")


if __name__ == "__main__":
    main()
