"""Ornamentos de los tres estilos, dibujados aqui con curvas (nada se calca). Escribe public/estilos/*.svg.

Referencias de forma (ver DECISIONES.md): roleo de vid con bezantes de los codices italianos y franceses
de los siglos XIV y XV; nubes y papel pautado de los rollos Tang; limbo graduado y arana del astrolabio;
caratula de cronometro del siglo XIX.
"""
import math
from pathlib import Path

SAL = Path(__file__).resolve().parent.parent / "public" / "estilos"
SAL.mkdir(parents=True, exist_ok=True)
f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
# aire a los lados para que ninguna hoja quede cortada; a lo largo no, o no casaria la repeticion
caja = lambda w, h, horizontal: f"0 {f(-h * .07)} {w} {f(h * 1.14)}" if horizontal else f"{f(-w * .07)} 0 {f(w * 1.14)} {h}"
linea = lambda pts: "M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts)


def suave(pts):
    """Curva de Catmull-Rom hecha bezier: pocos puntos y trazo continuo."""
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        d += "C" + " ".join(f"{f(x)} {f(y)}" for x, y in (((p1[0] + (p2[0] - p0[0]) / 6), p1[1] + (p2[1] - p0[1]) / 6), (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6), p2))
    return d


def hoja(x, y, ang, l, a):
    """Hoja de vid simplificada: tres lobulos y una nervadura."""
    c, s = math.cos(ang), math.sin(ang)
    g = lambda u, v: f"{f(x + u * c - v * s)} {f(y + u * s + v * c)}"
    return (f"M{g(0, 0)}C{g(l * .1, a * .9)} {g(l * .35, a * 1.1)} {g(l * .45, a * .55)}C{g(l * .6, a * .95)} {g(l * .85, a * .5)} {g(l, 0)}"
            f"C{g(l * .85, -a * .5)} {g(l * .6, -a * .95)} {g(l * .45, -a * .55)}C{g(l * .35, -a * 1.1)} {g(l * .1, -a * .9)} {g(0, 0)}Z")


def roleo(ancho, paso, vertical=True):
    """Tallo ondulado que se repite sin costura; en cada seno, una voluta que cierra en flor."""
    A = ancho * .2
    tallo = [(ancho / 2 + A * math.sin(2 * math.pi * i / 12), paso * i / 12) for i in range(-2, 15)]
    s = {"tallo": suave(tallo), "volutas": "", "hojas": ["", ""], "oro": []}
    for k, lado in ((0, 1), (1, -1)):
        yc = paso * (.25 + .5 * k)
        cx = ancho / 2 - lado * ancho * .13
        R = ancho * .335
        # la voluta nace del tallo, medio paso antes, y gira hacia dentro
        pts = [(ancho / 2 - lado * A * .5, yc - paso * .32), (ancho / 2 - lado * A * .1, yc - paso * .25)][1:]
        for i in range(19):
            t = i / 18
            ang = -math.pi / 2 - lado * (.1 + t * 2 * math.pi * 1.3)
            r = R * (1 - .74 * t)
            pts.append((cx + r * math.cos(ang), yc + r * math.sin(ang)))
        s["volutas"] += suave(pts)
        fx, fy = pts[-1]
        for j in range(5):
            an = j * 2 * math.pi / 5 + .3
            s["hojas"][k] += hoja(cx, yc, an, ancho * .15, ancho * .055)
        s["oro"].append((cx, yc, ancho * .032))
        for t, l in ((3, .27), (6, .25), (9, .22), (12, .15)):
            (x0, y0), (x1, y1) = pts[t], pts[t + 1]
            an = math.atan2(y1 - y0, x1 - x0) + lado * .95
            s["hojas"][1 - k if t in (6, 12) else k] += hoja(x0, y0, an, ancho * l, ancho * .075)
        s["oro"] += [(ancho * (.5 + lado * .4), yc - paso * .1, ancho * .036), (ancho * (.5 + lado * .42), yc + paso * .06, ancho * .026), (ancho * (.5 - lado * .42), yc + paso * .2, ancho * .03)]
    return s


def vid(nombre, ancho, paso, horizontal=False):
    s = roleo(ancho, paso)
    oro = "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}"/>' for x, y, r in s["oro"])
    pelos = "".join(linea([(x + r * 1.2 * math.cos(q), y + r * 1.2 * math.sin(q)), (x + r * 2 * math.cos(q), y + r * 2 * math.sin(q))]) for x, y, r in s["oro"][1:4] + s["oro"][5:] for q in [i * math.pi / 3 for i in range(6)])
    g = (f'<path d="{s["tallo"]}{s["volutas"]}" fill="none" stroke="#2e5a3a" stroke-width="{f(ancho * .034)}" stroke-linecap="round"/>'
         f'<path d="{s["hojas"][0]}" fill="#1f4e96"/><path d="{s["hojas"][1]}" fill="#a8321f"/>'
         f'<path d="{pelos}" stroke="#6b4a1c" stroke-width=".7"/><g fill="#d9a53a" stroke="#7a5313" stroke-width=".8">{oro}</g>')
    w, h = (paso, ancho) if horizontal else (ancho, paso)
    if horizontal:
        g = f'<g transform="matrix(0 1 1 0 0 0)">{g}</g>'
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" preserveAspectRatio="none" viewBox="{caja(w, h, horizontal)}">{g}</svg>', encoding="utf-8")


def nubes(nombre, ancho, paso, horizontal=False):
    """Nube Tang: cabeza de tres rizos y cola larga que se vuelve la siguiente."""
    d, finos = "", ""
    rizo = lambda cx, cy, r, a0, giro, v=1.35: [(cx + r * (1 - .8 * i / 14) * math.cos(a0 + giro * v * 2 * math.pi * i / 14), cy + r * (1 - .8 * i / 14) * math.sin(a0 + giro * v * 2 * math.pi * i / 14)) for i in range(15)]
    for k, m in ((0, 1), (1, -1)):
        x = lambda u: ancho * (.5 + m * (u - .5))
        y0 = paso * (.27 + .5 * k)
        for cx, cy, r, a0, g in ((.34, 0, .2, math.pi / 2, 1), (.66, -.1, .16, math.pi, 1), (.6, .24, .13, -math.pi / 2, 1)):
            pts = [(x(cx + r * 0) + m * (px - ancho * cx), y0 + py) for px, py in [(p[0], p[1]) for p in rizo(ancho * cx, ancho * cy, ancho * r, a0, g)]]
            d += suave(pts)
        cola = [(x(.34 + .18 * math.sin(t * 2.4)), y0 + ancho * .2 + t * (paso * .5 - ancho * .42)) for t in [i / 6 for i in range(7)]]
        d += suave(cola)
        finos += suave([(px + m * ancho * .07, py + 2) for px, py in cola[:-1]]) + suave([(px + m * ancho * .13, py + 5) for px, py in cola[:-2]])
    g = f'<path d="{d}" fill="none" stroke="#a5301c" stroke-width="{f(ancho * .045)}" stroke-linecap="round"/><path d="{finos}" fill="none" stroke="#a5301c" stroke-width="{f(ancho * .02)}" stroke-linecap="round" opacity=".7"/>'
    w, h = (paso, ancho) if horizontal else (ancho, paso)
    if horizontal:
        g = f'<g transform="matrix(0 1 1 0 0 0)">{g}</g>'
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{caja(w, h, horizontal)}">{g}</svg>', encoding="utf-8")


def limbo(nombre, lado, color, tenue):
    """Limbo graduado del astrolabio y carta celeste: circulos, grados, ecliptica descentrada y horas."""
    c = lado / 2
    rayas = {1: "", 5: "", 10: ""}
    for g in range(0, 360, 1):
        q = math.radians(g)
        k = 10 if g % 10 == 0 else 5 if g % 5 == 0 else 1
        r0, r1 = lado * .47, lado * (.47 - {1: .012, 5: .02, 10: .03}[k])
        rayas[k] += f"M{f(c + r0 * math.cos(q))} {f(c + r0 * math.sin(q))}L{f(c + r1 * math.cos(q))} {f(c + r1 * math.sin(q))}"
    circ = "".join(f'<circle cx="{f(c + dx * lado)}" cy="{f(c + dy * lado)}" r="{f(r * lado)}"/>' for r, dx, dy in ((.485, 0, 0), (.47, 0, 0), (.435, 0, 0), (.32, 0, 0), (.2, 0, 0), (.27, .07, -.1), (.255, .07, -.1)))
    horas = "".join(f"M{f(c)} {f(c)}L{f(c + lado * .435 * math.cos(math.radians(h)))} {f(c + lado * .435 * math.sin(math.radians(h)))}" for h in range(0, 360, 30))
    # almucantarates: circulos de altura, cada uno con su centro
    alm = "".join(f'<circle cx="{f(c)}" cy="{f(c - lado * (.05 + .035 * i))}" r="{f(lado * (.36 - .055 * i))}"/>' for i in range(5))
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado}" fill="none" stroke="{color}"><g stroke-width="1">{circ}</g><g stroke="{tenue}" stroke-width=".7">{alm}<path d="{horas}"/></g><path d="{rayas[1]}" stroke-width=".5"/><path d="{rayas[5]}" stroke-width=".8"/><path d="{rayas[10]}" stroke-width="1.3"/></svg>', encoding="utf-8")


def esquina(nombre, l, giro=""):
    """Cantonera de laton calada: roleo grabado dentro de un cuarto, con su tornillo."""
    a = [(l * .27, l * .3), (l * .33, l * .12)] + [(l * .5 + l * .11 * (1 - .8 * i / 16) * math.cos(-math.pi * .75 + 2.7 * math.pi * i / 16), l * .19 + l * .11 * (1 - .8 * i / 16) * math.sin(-math.pi * .75 + 2.7 * math.pi * i / 16)) for i in range(17)]
    b = [(y, x) for x, y in a]
    placa = f"M0 0H{l}C{f(l * .96)} {f(l * .1)} {f(l * .8)} {f(l * .1)} {f(l * .74)} {f(l * .2)}C{f(l * .7)} {f(l * .5)} {f(l * .5)} {f(l * .46)} {f(l * .47)} {f(l * .47)}C{f(l * .46)} {f(l * .5)} {f(l * .5)} {f(l * .7)} {f(l * .2)} {f(l * .74)}C{f(l * .1)} {f(l * .8)} {f(l * .1)} {f(l * .96)} 0 {l}Z"
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {l} {l}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc9d"/><stop offset=".35" stop-color="#b98a3c"/><stop offset=".6" stop-color="#7c5620"/><stop offset="1" stop-color="#d6ae62"/></linearGradient><radialGradient id="t" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fdf0c4"/><stop offset="1" stop-color="#6b4818"/></radialGradient></defs><g transform="{giro}"><path d="{placa}" fill="url(#g)" stroke="#3a270c" stroke-width=".8"/><g fill="none" stroke="#4a3210" stroke-width="1.1" stroke-linecap="round"><path d="{suave(a)}{suave(b)}"/></g><circle cx="{f(l * .17)}" cy="{f(l * .17)}" r="{f(l * .08)}" fill="url(#t)" stroke="#3a270c" stroke-width=".7"/><path d="M{f(l * .115)} {f(l * .2)}L{f(l * .225)} {f(l * .14)}" stroke="#3a270c" stroke-width="1.4"/></g></svg>', encoding="utf-8")




def esferas(nombre, lado):
    """Las esferas del cielo, como en los diagramas de De sphaera de Sacrobosco: nueve circulos y sus astros."""
    c, g = lado / 2, ""
    for i in range(9):
        r = lado * (.12 + .04 * i)
        g += f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(r)}"/><circle cx="{f(c)}" cy="{f(c)}" r="{f(r + 3)}" stroke-width=".4"/>'
        if i < 7:
            q = i * 2.4 + .6
            g += f'<circle cx="{f(c + (r + lado * .02) * math.cos(q))}" cy="{f(c + (r + lado * .02) * math.sin(q))}" r="5" fill="#e0b352" stroke="none"/>'
    r = lado * .47
    est = "".join((lambda q, x, y: linea([(x + (6 if j % 2 else 2.4) * math.cos(j * math.pi / 6 + q), y + (6 if j % 2 else 2.4) * math.sin(j * math.pi / 6 + q)) for j in range(12)]) + "Z")(k, c + r * math.cos(k * math.pi / 18), c + r * math.sin(k * math.pi / 18)) for k in range(36))
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado}" fill="none" stroke="#e0b352">{g}<path d="{est}" fill="#e0b352" stroke="none"/></svg>', encoding="utf-8")


def carta_tang(nombre):
    """Estrellas como circulos unidos por lineas, a la manera de la carta de Dunhuang.
    Posiciones reales (ascension recta en horas, declinacion en grados): Beidou; Shen y Zi (Orion)."""
    grupos = [
        ([(11.06, 61.75), (11.03, 56.38), (11.9, 53.69), (12.26, 57.03), (12.9, 55.96), (13.4, 54.93), (13.79, 49.31)], [(0, 1), (1, 2), (2, 3), (3, 0), (3, 4), (4, 5), (5, 6)], 34, (12.4, 55), (250, 170)),
        ([(5.92, 7.41), (5.42, 6.35), (5.53, -.3), (5.6, -1.2), (5.68, -1.94), (5.8, -9.67), (5.24, -8.2), (5.59, 9.93)], [(0, 3), (1, 3), (2, 3), (3, 4), (3, 5), (3, 6)], 17, (5.58, -1), (690, 420)),
    ]
    g = ""
    for est, uniones, e, (h0, d0), (cx, cy) in grupos:
        k = math.cos(math.radians(d0)) * 15
        pts = [(cx - (h - h0) * k * e * .62, cy - (d - d0) * e * .62) for h, d in est]
        g += f'<path d="{"".join(linea([pts[a], pts[b]]) for a, b in uniones)}"/>' + "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" fill="#0a0912"/>' for x, y in pts)
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 640" fill="none" stroke="#e8c98a" stroke-width="1.6">{g}</svg>', encoding="utf-8")


def girari(nombre, ancho, paso):
    """Bianchi girari: tallo blanco sobre campos azul, rojo y verde, de los codices humanistas de Florencia (siglo XV)."""
    s = roleo(ancho, paso)
    campos = "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(ancho * .3)}" fill="{c}"/>' for (x, y, _), c in zip((s["oro"][0], s["oro"][4]), ("#8c2a1c", "#2c6a43")))
    puntos = "".join(f'<circle cx="{f(x + r * 1.5 * math.cos(q))}" cy="{f(y + r * 1.5 * math.sin(q))}" r="{f(ancho * .014)}"/>' for x, y, r in s["oro"][1:4] + s["oro"][5:] for q in (0, 2.1, 4.2))
    d = s["tallo"] + s["volutas"]
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{ancho}" height="{paso}" preserveAspectRatio="none" viewBox="0 0 {ancho} {paso}"><path d="M0 0H{ancho}V{paso}H0Z" fill="#214a92"/>{campos}'
        f'<g fill="none" stroke-linecap="round"><path d="{d}" stroke="#23160a" stroke-width="{f(ancho * .115)}"/><path d="{d}" stroke="#f6edd6" stroke-width="{f(ancho * .082)}"/></g>'
        f'<path d="{s["hojas"][0]}{s["hojas"][1]}" fill="#f6edd6" stroke="#23160a" stroke-width=".7"/><g fill="#f6edd6">{puntos}</g><path d="M.8 0V{paso}M{f(ancho - .8)} 0V{paso}" stroke="#c8952f" stroke-width="1.6"/></svg>', encoding="utf-8")


def poligono(cx, cy, r, n, giro):
    return linea([(cx + r * math.cos(giro + 2 * math.pi * i / n), cy + r * math.sin(giro + 2 * math.pi * i / n)) for i in range(n)]) + "Z"


def laceria(nombre, ancho):
    """Lazo de ocho: dos cuadros girados y las cintas que los unen, como en los zocalos y encuadernaciones mudejares."""
    c, r = ancho / 2, ancho * .4
    d = poligono(c, c, r, 4, 0) + poligono(c, c, r, 4, math.pi / 4) + f"M{f(c - r * .29)} 0V{f(c - r * .71)}M{f(c + r * .29)} 0V{f(c - r * .71)}M{f(c - r * .29)} {ancho}V{f(c + r * .71)}M{f(c + r * .29)} {ancho}V{f(c + r * .71)}"
    d += f"M0 {f(ancho * .1)}L{f(c - r * .29)} 0M{ancho} {f(ancho * .1)}L{f(c + r * .29)} 0M0 {f(ancho * .9)}L{f(c - r * .29)} {ancho}M{ancho} {f(ancho * .9)}L{f(c + r * .29)} {ancho}"
    (SAL / nombre).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{ancho}" height="{ancho}" viewBox="0 0 {ancho} {ancho}"><path d="M0 0H{ancho}V{ancho}H0Z" fill="#6f2415"/><path d="{poligono(c, c, r * .54, 8, math.pi / 8)}" fill="#1f5a49"/>'
        f'<g fill="none" stroke-linejoin="round"><path d="{d}" stroke="#2a1508" stroke-width="{f(ancho * .085)}"/><path d="{d}" stroke="#e2b04c" stroke-width="{f(ancho * .05)}"/></g><path d="{poligono(c, c, r * .2, 4, 0)}{poligono(c, c, r * .2, 4, math.pi / 4)}" fill="#e2b04c"/></svg>', encoding="utf-8")


# ---- Cenefas: una tira por cultura, en un solo color (la pagina la usa de mascara y le pone el metal o la tinta del estilo)
TEJIDAS = {
    # greca escalonada de los muros de Mitla, Oaxaca
    "mx": ["......#######.", ".....##.....#.", "....###.###.#.", "...####.#...#.", "..#####.#####.", ".######.......", "##############"],
    # escalonado de los frisos de Tiahuanaco
    "andes": ["......##......", "....######....", "..####..####..", "####......####", "##....##....##", "....######....", "..##########.."],
    # guarda pampa de los ponchos mapuches y pampas
    "pampa": ["#......#......", "##....###....#", "###..#####..##", "####..###..###", "###..#####..##", "##....###....#", "#......#......"],
    # rombo con su punto, «campo sembrado», de los bordados campesinos rusos
    "ru": ["#.....#.....", ".#...#.#...#", "..#.#...#.#.", "#..#..#..#..", "..#.#...#.#.", ".#...#.#...#", "#.....#....."],
}


def cenefas():
    alto = 14
    def guarda(n, ancho, cuerpo):
        (SAL / f"cenefa-{n}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{f(ancho)}" height="{alto}" viewBox="0 0 {f(ancho)} {alto}">{cuerpo}</svg>', encoding="utf-8")
    raya = lambda d, g=1.5: f'<path d="{d}" fill="none" stroke="#000" stroke-width="{g}"/>'
    for n, filas in TEJIDAS.items():
        d = ""
        for y, fila in enumerate(filas):
            x = 0
            while x < len(fila):
                k = x
                while k < len(fila) and fila[k] == "#": k += 1
                if k > x: d += f"M{x * 2} {y * 2}h{(k - x) * 2}v2H{x * 2}z"
                x = max(k, x + 1)
        guarda(n, len(filas[0]) * 2, f'<path d="{d}" shape-rendering="crispEdges"/>')
    # olas de «Mar Largo», el empedrado del Rossio de Lisboa (1848-1849), y luego de Copacabana
    onda = lambda y0, a: "C".join([f"M0 {y0}", f"7 {y0 - a} 9 {y0 - a} 14 {y0}", f"19 {y0 + a} 21 {y0 + a} 28 {y0}"])
    ola = lambda y0: f"M0 {y0}C6 {y0 - 7} 8 {y0 - 7} 14 {y0}S22 {y0 + 7} 28 {y0}V{y0 + 3.4}C22 {y0 + 10.4 - 3} 20 {y0 + 10.4 - 3} 14 {y0 + 3.4 - 1.6}S6 {y0 - 3.2} 0 {y0 + 3.4}Z"
    guarda("pt", 28, f'<path d="{ola(3)}{ola(8.4)}"/>')
    # postas del mobiliario Luis XVI
    p = [(0, 12)] + [(12 + 5.2 * (1 - .8 * i / 16) * math.cos(math.pi + 2.9 * math.pi * i / 16), 7 + 5.2 * (1 - .8 * i / 16) * math.sin(math.pi + 2.9 * math.pi * i / 16)) for i in range(17)]
    guarda("fr", 22, raya(suave(p) + "M0 12C6 13 16 13 22 12", 1.6))
    # meandro de los pisos y muros de Pompeya
    guarda("it", 20, raya("M0 12.5H17V2H5V9H11V5.6M17 12.5H20", 1.7))
    # lazo de ocho de los alicatados que grabo Owen Jones en la Alhambra (1842)
    guarda("es", 20, raya(poligono(10, 7, 5.8, 4, 0) + poligono(10, 7, 5.8, 4, math.pi / 4) + "M0 5L4 5M0 9L4 9M16 5L20 5M16 9L20 9", 1.2) + '<circle cx="10" cy="7" r="1.5"/>')
    # ovos y dardos de las casas georgianas
    guarda("en", 18, raya("M3.4 1C2.6 9 5.4 12.6 9 12.6S15.4 9 14.6 1M0 1V9.6M18 1V9.6", 1.4) + '<path d="M6 1C5.6 7 7 10 9 10S12.4 7 12 1ZM-2 9L0 13L2 9ZM16 9L18 13L20 9Z"/>')
    # «gansos en vuelo», de las colchas de retazos del siglo XIX
    guarda("us", 10, '<path d="M0 1L9 7L0 13Z"/>')
    # perlas y carretes del neoclasico aleman
    guarda("de", 22, '<circle cx="6" cy="7" r="4.4"/><path d="M12.4 2.6h1.8v8.8h-1.8zM15.6 4.4h1.8v5.2h-1.8zM18.8 2.6h1.8v8.8h-1.8z"/>')
    # losa hidraulica de La Habana: cuatro petalos por losa
    guarda("caribe", 14, '<path d="M0 0C6 0 7 3 7 7C3 7 0 6 0 0ZM14 0C14 6 11 7 7 7C7 3 8 0 14 0ZM14 14C8 14 7 11 7 7C11 7 14 8 14 14ZM0 14C0 8 3 7 7 7C7 11 6 14 0 14Z"/>')
    # almenas escalonadas, las que rematan los muros de Samarra y de la mezquita de Ibn Tulun
    guarda("arabe", 24, '<path d="M0 13V9.6H3V6.4H6V3.2H9V0.6H15V3.2H18V6.4H21V9.6H24V13ZM9.6 9.8L12 12L14.4 9.8L12 5Z" fill-rule="evenodd"/>')
    # la gota que se dobla (boteh) de los tejidos de Kerman, una hacia cada lado
    gota = "M7 13C2.6 13 1.6 9 3.6 6.2C5 4.2 7.4 3.8 7.6 1C10.6 3 12.2 6 11.4 9.4C10.9 11.6 9.4 13 7 13Z"
    guarda("persa", 30, raya(gota, 1.3) + f'<g transform="translate(30 14) rotate(180)">{raya(gota, 1.3)}</g><circle cx="7" cy="9" r="1.7"/><circle cx="23" cy="5" r="1.7"/>')
    # tulipanes de los azulejos de Iznik
    guarda("otomana", 22, '<path d="M11 13C6.4 11.6 5.4 7 7.6 1.4C8.4 4 9.2 5 9.6 5.4C9.8 3.4 10.4 1.8 11 0.6C11.6 1.8 12.2 3.4 12.4 5.4C12.8 5 13.6 4 14.4 1.4C16.6 7 15.6 11.6 11 13Z"/>' + raya("M0 12.6C3 12.6 4.6 10.6 4.4 7.6M22 12.6C19 12.6 17.4 10.6 17.6 7.6", 1.4) + '<circle cx="0" cy="4" r="1.8"/><circle cx="22" cy="4" r="1.8"/>')
    # trenza de dos cabos de las cruces de piedra (jachkar) y de los marcos de las iglesias georgianas
    guarda("caucaso", 24, raya("M0 7C4 1 8 1 12 7S20 13 24 7", 2.2) + raya("M0 7C2 10 3.4 11.4 5 11.8M8 10.8C9.4 9.8 10.6 8.6 12 7M12 7C14 4 15.4 2.6 17 2.2M20 3.2C21.4 4.2 22.6 5.4 24 7", 2.2) + '<circle cx="6" cy="7" r="1.5"/><circle cx="18" cy="7" r="1.5"/>')


girari("girari-v.svg", 46, 104)
laceria("lazo-v.svg", 46)
cenefas()
vid("vid-v.svg", 46, 104)
vid("vid-h.svg", 28, 64, True)
nubes("nube-v.svg", 46, 118)
nubes("nube-h.svg", 28, 74, True)
limbo("limbo.svg", 720, "#d8b56c", "#7fa39c")
for n, giro in (("si", ""), ("sd", "matrix(-1 0 0 1 64 0)"), ("ii", "matrix(1 0 0 -1 0 64)"), ("id", "matrix(-1 0 0 -1 64 64)")):
    esquina(f"cantonera-{n}.svg", 64, giro)
esferas("esferas.svg", 900)
carta_tang("carta-tang.svg")
print({p.name: p.stat().st_size for p in SAL.glob("*.svg")})
