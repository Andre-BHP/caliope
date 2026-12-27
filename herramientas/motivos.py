"""Que nombra de verdad cada poema: mar, luna, estrellas, sol, nieve, viento, fuego, flores, lluvia o vino.

Uso:  .venv/Scripts/python -X utf8 herramientas/motivos.py     # despues de climas.py
Sirve para decir por que se sugiere al siguiente autor («También nombra el mar»). Escribe el campo m de cada poema
en galaxia.json: hasta tres cifras, primero lo que mas repite. Es mas estricto que climas.py a proposito: solo palabras que
no significan otra cosa en su lengua («sole» en italiano es sol y solas: solo cuenta «il sole»), y han de salir
al menos una vez por cada 400 palabras. Una lengua que no este aqui no da razones, y la pagina lo dice: salio al azar.
"""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

from climas import VOCALES, en_espanol, plano

RAIZ = Path(__file__).resolve().parent.parent
MOTIVOS = ["mar", "luna", "estrellas", "sol", "nieve", "viento", "fuego", "flores", "lluvia", "vino"]
# un renglon por lengua, en el orden de MOTIVOS y separados por «/»; * es cualquier terminacion y _ un espacio
LISTAS = {
    "es": "mar mares/luna lunas/estrella estrellas/sol/nieve nieves nevad*/viento vientos/fuego fuegos hoguera*/flor flores rosa rosas/lluvia lluvias/vinos del_vino de_vino con_vino",
    "en": "sea seas ocean/moon moons moonlight/star stars/sun sunshine sunlight/snow snows snowy/wind winds/fire fires/flower flowers roses blossoms/rain rains/wine wines",
    "fr": "mer mers/lune lunes/etoile etoiles/soleil soleils/neige neiges/vent vents/feu feux/fleur fleurs rose roses/pluie pluies/vin vins",
    "pt": "mar mares/lua luas luar/estrela estrelas/sol/neve neves/vento ventos/fogo fogos fogueira*/flor flores rosa rosas/chuva chuvas/vinho vinhos",
    "it": "mare mari/luna/stella stelle/il_sole del_sole al_sole nel_sole dal_sole col_sole/neve nevi/vento/fuoco foco fuochi/fiore fiori fior rose/pioggia pioggie/vino vini",
    "de": "meer meere meeres/mond mondes mondenschein mondschein/stern sterne sternen/sonne sonnen/schnee schnees/wind winde winden windes/feuer feuers/blume blumen rose rosen/regen regens/wein weine weines",
    "ru": "море моря морю морем/луна луны луну луною луной/звезда звезды звезд звезду звездами/солнце солнца солнцем солнцу/снег снега снегом снегу снегов/ветер ветра ветром ветры/огонь огня огнем огни/цветы цветов цветок роза розы роз/дождь дождя дождем дожди/вино вином",
    "ar": "بحر البحر بحار البحار/قمر القمر اقمار/نجوم النجوم نجم النجم كواكب الكواكب/شمس الشمس شموس/ثلج الثلج ثلوج/ريح الريح رياح الرياح/نار النار نيران/زهر الزهر ازهار الازهار زهور/مطر المطر امطار/خمر الخمر خمرة",
    "fa": "دریا دریای دریاها/مهتاب ماهتاب قمر/ستاره ستارگان اختر اختران/خورشید افتاب/برف برفها/نسیم/اتش/لاله لاله‌ها گلستان گلزار گلها/باران بارانی/شراب باده",
    "tr": "deniz* derya*/mehtap mehtab* kamer hilal/yıldız*/güneş*/karlar karlı karlar*/rüzgar* rüzgâr*/ateş*/çiçek* güller* gülşen*/yağmur*/şarap* şarab*",
    "az": "dəniz* dərya*/məhtab* qəmər*/ulduz*/günəş*/qarlar qarlı/külək*/atəş* od odu oduna/çiçək* güllər* gülşən*/yağış* yağmur*/şərab*",
    "hy": "ծով ծովը ծովի ծովու ծովուն ծովեր/լուսին լուսինը լուսնի լուսնին/աստղ աստղը աստղեր* աստղի/արև արևը արևի արեւ արեւը արեւի արեւուն/ձյուն ձյունը ձիւն ձիւնը ձիւնի/քամի քամին հով հովը հողմ հողմը/կրակ կրակը կրակի հուր հուրը/ծաղիկ ծաղիկը ծաղիկներ* վարդ վարդը վարդի վարդեր*/անձրև անձրևը անձրեւ անձրեւը անձրեւի/գինի գինին գինու գինով",
    "ka": "ზღვა ზღვის ზღვას ზღვაში ზღვად ზღვაო/მთვარე მთვარის მთვარეს მთვარემ მთვარეო/ვარსკვლავ*/მზე მზის მზეს მზეო მზემ/თოვლი თოვლის თოვლს თოვლი*/ქარი ქარის ქარს ქარმა ნიავი/ცეცხლი ცეცხლის ცეცხლს ცეცხლ*/ვარდი ვარდის ვარდს ვარდო ვარდთ* ყვავილ*/წვიმა წვიმის წვიმას/ღვინო ღვინის ღვინით ღვინოს",
    "haw": "kai moana/mahina/hoku hōkū/ka_lā_nui/hau_kea/makani/ahi/pua lehua loke/ka_ua/waina",
    "mi": "moana/marama/whetū/rā/huka/hau matangi/ahi/puāwai putiputi/ua/waina",
    "la": "mare maris mari pontus ponto pelagus pelago/luna lunae/stella* sidera sidus astra astris/sol solis sole/nix nives nivibus/ventus ventis ventos noto noti/ignis ignes ignem flamma*/flos flores floribus rosa rosae rosas/imber imbres/vinum vina",
    "grc": "ποντος ποντου ποντοιο ποντω αλος θαλασσ*/σεληνη*/αστηρ αστρων αστρα/ηλιος ηλιον ηελιο*/χιων χιονος/ανεμο* αυραις/πυρ πυρος/ανθος ανθεα ροδα ροδοις/ομβρος ομβρω/οινος οινον",
    "af": "see seë/maan/ster sterre sterretjie*/son/sneeu/wind winde/vuur/blom blomme* roos rose/reën reëns/wyn",
    "sw": "bahari/mwezi/nyota/jua/theluji/upepo/moto/maua/mvua/mvinyo",
    "zh": "海/明月 月光 月明 新月 秋月/星/夕陽 夕阳 斜陽 斜阳 白日 落日/雪/風 风/火/花/雨/酒",
}


def patrones(l: str) -> list[re.Pattern]:
    sale = []
    for g in LISTAS[l].split("/"):
        partes = [re.escape(plano(r.rstrip("*")).replace("_", " ")) + (r"\w*" if r.endswith("*") else "") for r in g.split()]
        sale.append(re.compile("|".join(partes) if l == "zh" else rf"(?<!\w)(?:{'|'.join(partes)})(?!\w)"))
    assert len(sale) == len(MOTIVOS), l
    return sale


def nombra(texto: str, l: str, _p={}) -> str:
    if l not in LISTAS:
        return ""
    if l not in _p:
        _p[l] = patrones(l)
    if l in ("ar", "fa"):
        texto = VOCALES.sub("", texto)
    texto = re.sub(r"\s+", " ", plano(texto))
    palabras = len(re.findall(r"[\u4e00-\u9fff]", texto)) / 1.5 if l == "zh" else texto.count(" ") + 1
    c = {k: len(p.findall(texto)) for k, p in enumerate(_p[l])}
    minimo = max(1, palabras / 400)
    return "".join(str(k) for k in sorted(c, key=lambda k: -c[k]) if c[k] >= minimo)[:3]


def main() -> None:
    pub = RAIZ / "public" / "datos"
    g = json.loads((pub / "galaxia.json").read_text(encoding="utf-8"))
    texto = {t["id"]: t["texto"] for a in g["autores"] for t in json.loads((pub / "textos" / f"{a['id']}.json").read_text(encoding="utf-8"))}
    traducido = en_espanol()
    cuenta, autores = collections.Counter(), collections.defaultdict(set)
    for p in g["poemas"]:
        p.pop("m", None)
        m = nombra(texto[p["id"]], p["l"]) if p["l"] in LISTAS else nombra(traducido.get(p["id"], ""), "es")
        if m:
            p["m"] = m
        for k in m:
            cuenta[MOTIVOS[int(k)]] += 1
            autores[MOTIVOS[int(k)]].add(p["a"])
    (pub / "galaxia.json").write_text(json.dumps(g, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    con = sum("m" in p for p in g["poemas"])
    print(f"{con} de {len(g['poemas'])} poemas nombran algo; por lengua:", dict(collections.Counter(p["l"] for p in g["poemas"] if "m" in p)))
    print(", ".join(f"{m} {n} ({len(autores[m])} autores)" for m, n in cuenta.most_common()))


if __name__ == "__main__":
    main()
