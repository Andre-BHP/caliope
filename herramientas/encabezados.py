"""Lo que va antes del primer verso (titulo repetido, dedicatoria, epigrafe, fecha) no es verso: no se cuenta ni se vuelve ciudad."""
import re
import unicodedata

# Primeras lineas sueltas que si son verso, o que no se pueden separar sin partir una cita de dos lineas.
SI_ES_VERSO = {
    "es-ramon-lopez-ve-a-una-palida", "es-san-juan-de-la-coplas-hechas-sobre-un", "en-william-blake-plate-59", "fr-stephane-malla-toast-funebre",
    "fr-stephane-malla-sur-les-bois-oublies-q", "fr-germain-nouvea-aphorismes", "fr-william-chapma-retour-de-chasse", "fr-victor-hugo-a-prince-prince-et-dem",
    "pt-castro-alves-fe-esperanca-e-caridad", "pt-machado-de-ass-magalhaes-de-azeredo-p", "ru-aleksandr-push-nasilu-vyekhat-reshili", "ru-serguei-yeseni-otchee-slovo",
    "pt-casimiro-de-ab-minha-mae", "it-giosue-carducc-dai-carmina-di-ludovic",
}


def clave(t: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))
    return re.sub(r"[\W_]+", " ", s).strip()


def separar(p: dict) -> tuple[str, str]:
    """(epigrafe, versos). El titulo repetido se quita; lo demas se conserva como epigrafe."""
    if p.get("partes") or p["id"] in SI_ES_VERSO:
        return "", p["texto"]
    bloques, epigrafe = p["texto"].strip("\n").split("\n\n"), []
    while len(bloques) > 1 and len(epigrafe) < 3:
        f = bloques[0].strip()
        titulo = clave(f) == clave(p["titulo"])
        if "\n" in f or (not titulo and (epigrafe or bloques[0] == "")) or re.fullmatch(r"[IVX]+\.?", f):
            break
        if not titulo:
            epigrafe.append(f)
        bloques.pop(0)
    return " ".join(epigrafe), "\n\n".join(bloques).lstrip("\n")
