"""Pinta el disco de la galaxia: luz de los brazos y, aparte, el polvo oscuro que la tapa. Sale public/estilos/disco.webp (izquierda luz, derecha polvo)."""
from pathlib import Path

import numpy as np
from PIL import Image

N, LADO = 1024, 13.0  # pixeles y medio ancho en unidades de la escena
rng = np.random.default_rng(1925)
TABLA = rng.random((256, 256))


def ruido(x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    f, g = x - i, y - j
    f, g = f * f * f * (f * (f * 6 - 15) + 10), g * g * g * (g * (g * 6 - 15) + 10)
    t = lambda a, b: TABLA[a & 255, b & 255]
    return (t(i, j) * (1 - f) + t(i + 1, j) * f) * (1 - g) + (t(i, j + 1) * (1 - f) + t(i + 1, j + 1) * f) * g


def nubes(x, y, oct=6):
    s, a, tot = 0.0, 0.5, 0.0
    for k in range(oct):
        s, tot = s + a * ruido(x * 2 ** k + 17.3 * k, y * 2 ** k + 9.1 * k), tot + a
        a *= 0.55
    return s / tot


def vetas(x, y, oct=5):
    s, a, tot = 0.0, 0.5, 0.0
    for k in range(oct):
        s, tot = s + a * (1 - abs(2 * ruido(x * 2 ** k + 31.7 * k, y * 2 ** k + 5.9 * k) - 1)) ** 2, tot + a
        a *= 0.6
    return s / tot


def pasa(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def main() -> None:
    e = (np.arange(N) + 0.5) / N * 2 * LADO - LADO
    X, Z = np.meshgrid(e, e)
    wx, wz = nubes(X * 0.5 + 40, Z * 0.5 + 40, 2) - 0.5, nubes(X * 0.5 + 90, Z * 0.5 + 10, 2) - 0.5
    x, z = X + wx * 0.8 + (nubes(X * 2 + 5, Z * 2 + 77, 3) - 0.5) * 0.4, Z + wz * 0.8 + (nubes(X * 2 + 33, Z * 2 + 51, 3) - 0.5) * 0.4
    r, th = np.hypot(x, z), np.arctan2(z, x)
    # los mismos brazos que siguen los sectores (escena.ts, enBrazo): r = 10.6 (0.1 + 0.9 t^0.85), giro 2.4 pi t
    t = (np.clip((r / 10.6 - 0.1) / 0.9, 0, None)) ** (1 / 0.85)
    fase = (th - 2.4 * np.pi * t + np.pi / 3) % (2 * np.pi / 3) - np.pi / 3
    d = -fase * 1.3  # distancia de lado al centro del brazo (van muy enrollados: 12 grados); hacia adentro es negativa
    largo = t * 26
    grano, fino = nubes(x * 0.9, z * 0.9), nubes(X * 3.1 + 7, Z * 3.1 + 3)
    ancho = 0.42 + 0.3 * np.clip(t, 0, 1)
    # orilla de adentro marcada, la de afuera se deshace
    perfil = np.where(d < 0, np.exp(-(d / (ancho * 0.62)) ** 2), np.exp(-(d / (ancho * 1.25)) ** 2))
    plumas = vetas(d * 1.1 + largo * 0.5 + 21, largo * 0.9 + 40, 4)
    brazo = (perfil * (0.25 + 1.5 * grano ** 1.5) * (0.5 + fino) * (0.45 + 0.95 * plumas)
             + 0.8 * np.exp(-(d / (ancho * 0.3)) ** 2) * (0.3 + 1.2 * fino ** 2))
    orilla = 1 - pasa(8.4, 12.2, r + (grano - 0.5) * 3)
    disco = np.exp(-r / 3.1)
    nucleo = np.exp(-(r / 0.55) ** 1.1) * 1.5 + np.exp(-(r / 1.7) ** 1.35) * 0.85
    luz = np.zeros((N, N, 3))
    joven, vieja, centro = np.array([0.56, 0.62, 0.98]), np.array([0.95, 0.72, 0.56]), np.array([1.0, 0.84, 0.6])
    tibio = np.exp(-t / 0.28)[..., None]
    luz += (brazo * orilla * (0.4 + 0.3 * np.exp(-t * 2)))[..., None] * (joven * (1 - tibio) + centro * tibio)
    luz += (disco * 0.55 * (0.6 + 0.6 * grano) * orilla)[..., None] * vieja
    luz += nucleo[..., None] * centro
    # nudos rosas de gas, sobre el lomo de los brazos
    nudo = pasa(0.64, 0.8, nubes(X * 2.3 + 60, Z * 2.3 + 21, 3)) * np.exp(-(d / (ancho * 0.8)) ** 2) * pasa(0.08, 0.2, t) * orilla
    luz += (nudo * 0.42)[..., None] * np.array([1.0, 0.32, 0.46])
    # polvo: una franja por la orilla de adentro de cada brazo, deshilachada, con ramas que la cruzan
    veta = vetas(d * 1.2 + 11, largo * 0.45 + 3, 4)
    franja = np.exp(-((d + ancho * 0.62 + (veta - 0.5) * 0.28) / (0.1 + 0.1 * np.clip(t, 0, 1))) ** 2)
    ramas = pasa(0.5, 0.85, vetas(d * 0.9 + largo * 0.7 + 3, largo * 0.8 + 8, 4)) * np.exp(-(d / (ancho * 1.5)) ** 2)
    polvo = np.clip(franja * (0.1 + 1.25 * veta) * (0.35 + 1.1 * grano) + ramas * 0.8, 0, 1) * orilla * pasa(0.35, 1.5, r) * (0.65 + 0.6 * fino)
    polvo = np.clip(polvo, 0, 1)
    luz *= np.exp(-polvo[..., None] * np.array([1.5, 2.1, 2.9]))  # tapa mas el azul que el rojo
    luz = 1 - np.exp(-luz * 1.25)
    borde = 1 - pasa(0.86, 0.99, np.hypot(X, Z) / LADO)
    salida = np.concatenate([luz * borde[..., None], np.repeat((polvo * borde)[..., None], 3, 2)], 1)
    ruta = Path(__file__).resolve().parent.parent / "public/estilos/disco.webp"
    im = Image.fromarray((np.clip(salida, 0, 1) * 255 + rng.random(salida.shape) * 0.9).astype(np.uint8))
    im.save(ruta, quality=72, method=6)
    print(ruta.name, ruta.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
