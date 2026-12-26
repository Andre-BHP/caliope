"""Pinta el disco de la galaxia en tres versiones: real, pintada y joya. Sale public/estilos/disco-<version>.webp
Izquierda: luz (RGB). Derecha: R polvo oscuro, G filamentos de gas que flotan encima, B cumulos.
Uso: python herramientas/disco_versiones.py [real pintada joya]"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from disco import LADO, nubes, pasa, rng, vetas

N = 1152
VUELTA, RADIO = 2.4 * np.pi, 10.6  # los brazos que siguen los sectores (escena.ts, enBrazo)

# de adentro hacia afuera: color de la luz en t = 0, .25, .5, .8, 1.1
VERSIONES = {
    "real": dict(rampa=["#ffd7a2", "#f7cba2", "#c9c0d2", "#8fb0f6", "#6f9bff"], vieja="#eeae7c", rosa="#ff5f7a", gas="#7fc4d6", ancho=1.0, disco=0.5, brazo=1.0, filo=0.6, rosas=0.55, polvo=1.0, trazo=0.0, luz=1.85, nucleo=1.0),
    "pintada": dict(rampa=["#ffcf86", "#ff9a5c", "#ec6474", "#4f78dc", "#2fb0b6"], vieja="#c9604f", rosa="#ff4f86", gas="#46d0c4", ancho=1.18, disco=0.5, brazo=1.15, filo=0.8, rosas=0.7, polvo=0.8, trazo=1.0, luz=1.6, nucleo=0.95),
    "joya": dict(rampa=["#ffd898", "#f2bd6c", "#d89c52", "#8290b8", "#4a86b8"], vieja="#7a5230", rosa="#d9566a", gas="#3fb6ac", ancho=0.62, disco=0.2, brazo=0.75, filo=1.7, rosas=0.3, polvo=0.9, trazo=0.0, luz=1.6, nucleo=0.8),
}


def hexa(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 1.35


def rampa(t, colores):
    p = np.array([0, 0.25, 0.5, 0.8, 1.1])
    c = np.array([hexa(x) for x in colores])
    return np.stack([np.interp(t, p, c[:, k]) for k in range(3)], -1)


def lado(th, t, corrida=0.0):
    """Distancia de lado al brazo mas cercano y cual es."""
    a = th - VUELTA * t - corrida + np.pi / 3
    k = np.floor(a / (2 * np.pi / 3))
    return -((a - k * 2 * np.pi / 3) - np.pi / 3) * 1.27, k.astype(int) % 3


def pinta(nombre: str) -> None:
    v = VERSIONES[nombre]
    e = ((np.arange(N) + 0.5) / N * 2 * LADO - LADO).astype(np.float32)
    X, Z = np.meshgrid(e, e)
    # deformacion en tres tamanos: brazos que serpentean, orillas rotas, hilos
    A, B = nubes(X * 0.28 + 40, Z * 0.28 + 40, 2) - 0.5, nubes(X * 0.28 + 90, Z * 0.28 + 10, 2) - 0.5
    C, D = nubes(X * 1.3 + 5, Z * 1.3 + 77, 4) - 0.5, nubes(X * 1.3 + 33, Z * 1.3 + 51, 4) - 0.5
    x, z = X + A * 1.5 + C * 0.75, Z + B * 1.5 + D * 0.75
    r, th = np.hypot(x, z), np.arctan2(z, x)
    R = np.hypot(X, Z)
    t = np.clip((r / RADIO - 0.1) / 0.9, 0, None) ** (1 / 0.85)
    d, brazo_n = lado(th, t)
    largo = t * 26 + brazo_n * 41.0
    # ancho y densidad cambian a lo largo; hay huecos
    grueso = 0.55 + 0.95 * nubes(largo * 0.16 + 3, brazo_n * 7.3 + 1.5, 3)
    hueco = pasa(0.24, 0.5, nubes(largo * 0.3 + 60, brazo_n * 5.1 + 9.5, 2))
    fuerza = np.array([1.0, 0.72, 0.88])[brazo_n]
    ancho = (0.4 + 0.42 * np.clip(t, 0, 1.2)) * grueso * v["ancho"]
    grano, fino, menudo = nubes(x * 0.9, z * 0.9), nubes(X * 3.1 + 7, Z * 3.1 + 3), nubes(X * 9 + 2, Z * 9 + 8, 4)
    perfil = np.where(d < 0, np.exp(-(d / (ancho * 0.6)) ** 2), np.exp(-(d / (ancho * 1.35)) ** 2))
    hilos = 0.55 * vetas(d * 1.7 + C * 2.4 + 21, largo * 0.34 + 40, 4) + 0.45 * nubes(d * 2.6 + C * 3 + 8, largo * 0.6 + 17, 5)
    if v["trazo"]:  # pinceladas largas que siguen el brazo
        hilos = 0.35 * hilos + 0.65 * nubes(d * 7 + C * 3 + 4, largo * 0.42 + 13, 4) ** 0.8
    # ramas: brazos cortos que se abren de los grandes
    rama = np.zeros_like(r)
    for i, (n, t0, t1, abre) in enumerate([(0, 0.3, 0.72, 1.5), (1, 0.22, 0.55, 1.9), (2, 0.45, 0.95, 1.3), (0, 0.66, 1.05, 1.7), (1, 0.6, 0.98, 1.2)]):
        a = th - VUELTA * t - n * 2 * np.pi / 3 + abre * np.clip(t - t0, 0, None) * 2.6
        q = ((a + np.pi) % (2 * np.pi) - np.pi) * 1.27
        rama += np.exp(-(q / (0.2 + 0.2 * t)) ** 2) * pasa(t0, t0 + 0.06, t) * (1 - pasa(t1 - 0.2, t1, t)) * (0.35 + 0.65 * fino)
    cresta = np.exp(-(d / (ancho * 0.24)) ** 2) * (0.2 + 1.3 * fino ** 2)
    brazo = fuerza * (0.22 + 0.78 * hueco) * (perfil * (0.2 + 1.5 * grano ** 1.5) * (0.35 + 1.15 * hilos) * (0.6 + 0.8 * fino) + cresta * 0.7 * v["filo"]) + rama * 0.42 * v["filo"] ** 0.4
    orilla = 1 - pasa(6.6, 12.4, R + (grano - 0.5) * 5.5 + (fino - 0.5) * 2)
    abre = pasa(0.02, 0.16, t)
    # barra y nucleo: calidos, sin llegar a blanco
    bx, bz = X * np.cos(0.6) + Z * np.sin(0.6), -X * np.sin(0.6) + Z * np.cos(0.6)
    barra = np.exp(-((bx / 1.75) ** 2 + (bz / 0.52) ** 2) ** 0.75)
    bulbo = np.exp(-(R / 1.05) ** 1.15)
    lejos = np.exp(-(R / 2.7) ** 1.05)
    luz = rampa(t, v["rampa"]) * (brazo * orilla * abre * v["brazo"] * (0.52 + 0.35 * np.exp(-t * 2)))[..., None]
    luz += hexa(v["vieja"]) * (np.exp(-R / 3.4) * v["disco"] * (0.45 + 0.85 * grano) * orilla)[..., None]
    luz += hexa(v["rampa"][0]) * ((bulbo * 0.62 + barra * 0.45 + lejos * 0.2) * v["nucleo"])[..., None]
    # nubes donde nacen estrellas: rosadas, en racimo sobre el lomo, con centro claro
    semillero = nubes(X * 1.9 + 60, Z * 1.9 + 21, 4)
    nudo = pasa(0.55, 0.78, semillero) * np.exp(-((d + 0.1 * ancho) / (ancho * 0.75)) ** 2) * pasa(0.12, 0.26, t) * (1 - 0.8 * pasa(0.62, 0.95, t)) * orilla * (0.3 + 0.7 * hueco)  # lejos del brazo serian petalos sueltos
    luz += hexa(v["rosa"]) * (nudo * v["rosas"] * (0.5 + menudo))[..., None]
    # polvo: franja en la orilla de adentro, deshilachada, con plumas que cruzan el brazo; entra hasta la barra
    veta = vetas(d * 1.3 + C * 1.6 + 11, largo * 0.4 + 3, 5)
    franja = np.exp(-((d + ancho * 0.66 + (veta - 0.5) * 0.36) / (0.1 + 0.13 * np.clip(t, 0, 1))) ** 2)
    plumas = pasa(0.5, 0.82, vetas(d * 1.0 + largo * 0.55 + 3, largo * 0.7 + 8, 5)) * np.exp(-(d / (ancho * 1.6)) ** 2)
    anillo = pasa(0.5, 0.95, vetas(x * 1.7 + 4, z * 1.7 + 9, 4)) * np.exp(-((R - 1.85) / 0.7) ** 2) * 0.5
    polvo = np.clip(franja * (0.15 + 1.35 * veta) * (0.4 + 1.1 * grano) + plumas * 0.75, 0, 1) * orilla * pasa(0.5, 1.7, R) + anillo
    polvo = np.clip(polvo * (0.6 + 0.75 * fino) * v["polvo"], 0, 1)
    luz *= np.exp(-polvo[..., None] * np.array([1.5, 2.1, 2.9]))  # tapa mas el azul que el rojo
    # orilla encendida del polvo: donde termina la sombra, la luz se nota mas
    gx, gz = np.gradient(polvo)
    canto = np.clip(np.hypot(gx, gz) * 6, 0, 1) * perfil * orilla * fino
    luz += rampa(t, v["rampa"]) * (canto * 0.16)[..., None]
    luz = 1 - np.exp(-luz * v["luz"])
    # gas: hilos finos que flotan arriba del plano y corren con el brazo; sobre el nucleo no hay
    red = 0.6 * vetas(d * 1.5 + C * 3.4 + 31, largo * 0.3 + D * 2.2 + 12, 5) + 0.4 * vetas(d * 3.2 + D * 3 + 5, largo * 0.7 + C * 2 + 47, 4)
    gas = pasa(0.5, 0.86, red) * np.exp(-(d / (ancho * 2.1)) ** 2) * orilla * pasa(0.28, 0.5, t) * (0.25 + 1.0 * semillero)
    borde = 1 - pasa(0.84, 0.985, R / LADO)
    der = np.stack([polvo, np.clip(gas, 0, 1), nudo], -1)
    salida = np.concatenate([luz, der], 1) * np.concatenate([borde, borde], 1)[..., None]
    ruta = Path(__file__).resolve().parent.parent / f"public/estilos/disco-{nombre}.webp"
    im = Image.fromarray((np.clip(salida, 0, 1) * 255 + rng.random(salida.shape) * 0.9).astype(np.uint8))
    im.save(ruta, quality=70, method=6)
    im.resize((1536, 768), Image.LANCZOS).save(ruta.with_name(f"disco-{nombre}-chico.webp"), quality=82, method=6)  # la de celular
    print(ruta.name, ruta.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    for n in sys.argv[1:] or VERSIONES:
        pinta(n)
