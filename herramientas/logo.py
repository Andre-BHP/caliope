"""El logo de Caliope: una C que se enrosca como brazo de galaxia y guarda una estrella en el centro.
Escribe public/logo.svg y public/favicon.svg; con --simbolo imprime el que va dentro de app.html."""
import math
import sys
from pathlib import Path


def brazo(r0, r1, a0, a1, ancho, pico=0.3, n=64):
    """Espiral logaritmica de a0 a a1 (grados), del radio r0 al r1: gruesa cerca del principio y afilada en las puntas."""
    fuera, dentro = [], []
    for i in range(n + 1):
        t = i / n
        a, r = math.radians(a0 + (a1 - a0) * t), r0 * (r1 / r0) ** t
        w = ancho * math.sin(math.pi * t ** (math.log(0.5) / math.log(pico))) ** 0.8 * (r / r0) ** 0.6
        fuera.append((r + w / 2, a)); dentro.append((r - w / 2, a))
    return 'M' + 'L'.join(f'{32 + r * math.cos(a):.1f} {32 + r * math.sin(a):.1f}' for r, a in fuera + dentro[::-1]) + 'Z'


def estrella(x, y, r, k=0.16):
    q = r * k
    return f'M{x} {y - r}Q{x + q:.1f} {y - q:.1f} {x + r} {y}Q{x + q:.1f} {y + q:.1f} {x} {y + r}Q{x - q:.1f} {y + q:.1f} {x - r} {y}Q{x - q:.1f} {y - q:.1f} {x} {y - r}Z'


BRAZO, ESTRELLA = brazo(26, 9, -38, -400, 8.5), estrella(32, 32, 9)
TINTA = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd59a"/><stop offset=".5" stop-color="#f2799b"/><stop offset="1" stop-color="#8f8cf5"/></linearGradient></defs>'
MARCA = f'<path d="{BRAZO}" fill="url(#g)"/><path d="{ESTRELLA}" fill="#fff3dc"/>'

if __name__ == '__main__':
    pub = Path(__file__).resolve().parent.parent / 'public'
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{}</svg>\n'
    (pub / 'logo.svg').write_text(svg.format(TINTA + MARCA), encoding='utf8')
    (pub / 'favicon.svg').write_text(svg.format(TINTA + '<rect width="64" height="64" rx="14" fill="#0b0918"/>' + MARCA), encoding='utf8')
    if '--simbolo' in sys.argv:
        print(f'<symbol id="i-logo" viewBox="3 3 58 58"><path class="brazo" d="{BRAZO}"/><path class="nucleo" d="{ESTRELLA}"/></symbol>')
