import * as THREE from 'three';
import { NEBULOSA } from './estilos';
import { AMBIENTES } from './ambiente';
import { conAzotea, culturaDe, epocaDe, repartoDe } from './culturas';
import { estampaDe } from './estampa';
import { climaDe, OBRAS, semilla, tamanoCiudad, TEMAS, TipoCiudad } from './mundos';
import { Autor, Poema, radioPlaneta } from './tipos';

/*
 * Planetas, atmosferas, lunas, anillos y ciudades (nivel de detalle cercano).
 * - Una malla instanciada por cosa: esferas, atmosferas, lunas, anillos, edificios y
 *   resplandor de las ciudades. Seis llamadas de dibujo, sin importar cuantos haya.
 * - Hay nueve mundos y cada poema es uno segun sus palabras (herramientas/climas.py); el aire lleva el color de su idioma.
 * - La luz de cada planeta es la estrella de su autor, en el centro del sector:
 *   la cara que la mira es dia; la otra es noche, con las ciudades encendidas.
 * - Un planeta crece desde su punto de luz al acercarse y se encoge al alejarse
 *   (uReloj contra aVida): el cambio de nivel no se nota.
 */

/** Color tal cual (sin pasar a lineal): los sombreadores escriben sRGB directo. */
export const crudo = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);

/** Segundos que tarda un punto en volverse planeta (el mismo valor en escena.ts). */
export const TRANSICION = 0.7;
export const NUNCA = 1e7;

const VIDA = /* glsl */ `
uniform float uReloj; attribute vec2 aVida;
float vida() { return smoothstep(0.0, ${TRANSICION.toFixed(2)}, uReloj - aVida.x) * (1.0 - smoothstep(0.0, ${TRANSICION.toFixed(2)}, uReloj - aVida.y)); }`;

const RUIDO = /* glsl */ `
// azar por celda sin seno ni simetrias: con productos de ejes el dibujo salia en espejo, como roseton
float azar3(vec3 p) { p = fract(p * vec3(0.1031, 0.1137, 0.0973) + 0.17); p += dot(p, p.yzx + 31.32); return fract((p.x + p.y) * p.z); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(azar3(i), azar3(i + vec3(1,0,0)), f.x), mix(azar3(i + vec3(0,1,0)), azar3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(azar3(i + vec3(0,0,1)), azar3(i + vec3(1,0,1)), f.x), mix(azar3(i + vec3(0,1,1)), azar3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float nubes(vec3 p) { return ruido(p) * 0.55 + ruido(p * 2.1 + 7.0) * 0.28 + ruido(p * 4.3 + 19.0) * 0.17; }`;

/** El mismo ruido desde una textura de azar: la grafica mezcla las ocho esquinas en una sola lectura. */
const RUIDO_T = /* glsl */ `
uniform highp sampler3D uAzar;
float azar3(vec3 p) { p = fract(p * vec3(0.1031, 0.1137, 0.0973) + 0.17); p += dot(p, p.yzx + 31.32); return fract((p.x + p.y) * p.z); }
float ruido(vec3 p) { vec3 i = floor(p), f = p - i; return texture(uAzar, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 64.0).r; }
float nubes(vec3 p) { return ruido(p) * 0.55 + ruido(p * 2.1 + 7.0) * 0.28 + ruido(p * 4.3 + 19.0) * 0.17; }`;
function cuboDeAzar() {
  const d = new Uint32Array(64 * 64 * 64);
  for (let i = 0, x = 88172645; i < d.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = x; }
  const t = new THREE.Data3DTexture(new Uint8Array(d.buffer), 64, 64, 64);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** El mismo ruido con su pendiente (x = valor, yzw = hacia donde sube): el relieve sale liso, sin cuadritos. */
const RUIDO_D = /* glsl */ `
vec4 ruidoD(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = azar3(i), b = azar3(i + vec3(1,0,0)), c = azar3(i + vec3(0,1,0)), d = azar3(i + vec3(1,1,0)), e = azar3(i + vec3(0,0,1)), g = azar3(i + vec3(1,0,1)), h = azar3(i + vec3(0,1,1)), l = azar3(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = b + c + e + l - a - d - g - h;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + k7 * u.yzx * u.zxy));
}
vec4 octava(vec3 p, float f, float a) { vec4 r = ruidoD(p * f + f * 9.1); return vec4(r.x * a, r.yzw * a * f); }`;

/** Los surcos del anillo: los mismos en el anillo y en la sombra que deja sobre su planeta. */
const SURCOS = /* glsl */ `
float azar1(float x, float s) { return fract(sin(x * 127.1 + s * 311.7) * 43758.5453); }
float surco(float x, float s) { float i = floor(x), f = fract(x); return mix(azar1(i, s), azar1(i + 1.0, s), f * f * (3.0 - 2.0 * f)); }
float surcos(float u, float w, float s) {
  float d = mix(surco(u * 9.0, s), 0.5, smoothstep(0.05, 0.16, w)) * 0.6 + mix(surco(u * 46.0, s), 0.5, smoothstep(0.008, 0.03, w)) * 0.4;
  float hueco = 1.0 - 0.9 * smoothstep(0.03 + w, 0.0, abs(u - 0.62) - 0.012) * (1.0 - smoothstep(0.05, 0.2, w));
  return smoothstep(0.22, 0.85, d) * hueco * smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.93, u);
}`;

/** El color de la luz al cruzar el aire: con el sol alto, el del idioma; con el sol en el horizonte, naranja y luego rojo. */
const CIELO = /* glsl */ `
vec3 cielo(vec3 tinte, float mu) {
  vec3 ocaso = mix(vec3(0.75, 0.16, 0.08), vec3(1.0, 0.52, 0.24), smoothstep(-0.16, 0.06, mu));
  return mix(ocaso, mix(tinte, vec3(0.62, 0.78, 1.0), 0.35), smoothstep(0.0, 0.34, mu)) * smoothstep(-0.24, 0.16, mu);
}`;

const ESFERA_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aColor; attribute vec3 aColor2; attribute vec3 aColor3; attribute float aSemilla; attribute float aMundo; attribute vec3 aSol; attribute vec4 aRasgo; attribute vec4 aAro;
varying vec4 vAro; varying vec3 vN; varying vec3 vColor; varying vec3 vColor2; varying vec3 vColor3; varying float vSemilla; varying float vTenue; varying vec3 vPos; varying vec3 vL; varying vec4 vRasgo;
${VIDA}
void main() {
  vec3 p = aCentro + position * aRadio * vida();
  vN = normal; vColor = aColor; vColor2 = aColor2; vColor3 = aColor3; vSemilla = aSemilla; vTenue = aMundo > 9.5 ? 0.42 : 1.0; vPos = p; vL = normalize(aSol - aCentro); vRasgo = aRasgo; vAro = aAro;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

/**
 * Nueve mundos, uno por tema (mundos.ts): fuego, agua, noche, luz, flor, bosque, hielo, piedra y viento.
 * vColor es la tinta del primer tema, vColor2 la del segundo y vColor3 la del idioma.
 * vRasgo: eje (xyz) y clase (w) de lo que solo tiene una obra: 1 abismo, 2 montana en terrazas, 3 esferas de luz, 4 cordillera.
 */
const ESFERA_F = /* glsl */ `
uniform float uTiempo;
varying vec4 vAro; varying vec3 vN; varying vec3 vColor; varying vec3 vColor2; varying vec3 vColor3; varying float vSemilla; varying float vTenue; varying vec3 vPos; varying vec3 vL; varying vec4 vRasgo;
${RUIDO_T}
${RUIDO_D}
${SURCOS}
${CIELO}
vec3 azar33(vec3 p) { return texelFetch(uAzar, ivec3(p) & 63, 0).rgb; }
// celdas: x = distancia al centro mas cercano, y = al segundo, z = numero de la celda; centro = su lugar
vec3 celdas(vec3 p, out vec3 centro) {
  vec3 i = floor(p), f = fract(p); vec3 r = vec3(9.0, 9.0, 0.0), suya = i; centro = p;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)), o = azar33(i + g) * 0.86 + 0.07;
    float d = length(g + o - f);
    if (d < r.x) { r = vec3(d, r.x, 0.0); centro = i + g + o; suya = i + g; } else if (d < r.y) r.y = d;
  }
  r.z = texelFetch(uAzar, ivec3(suya) & 63, 0).a;
  return r;
}
// que tanto pasa v de t, con la orilla del ancho de un pixel: ni escalones ni borron
float pasa(float t, float v, float w) { return smoothstep(t - w, t + w, v); }
void main() {
  vec3 n = normalize(vN), V = normalize(cameraPosition - vPos), L = vL;
  float s = vSemilla * 61.0, nl0 = dot(n, L), T = uTiempo, px = length(fwidth(n)), fino = 1.0 - smoothstep(0.03, 0.14, px), cerca = 1.0 - smoothstep(0.006, 0.02, px);
  vec3 A = vColor, B = vColor2, hondo = A * A * 0.3 + vec3(0.012, 0.008, 0.035), crema = mix(A, vec3(1.0, 0.97, 0.92), 0.6);
  // Cada mundo tiene su programa (MUNDO): los nueve juntos en uno tardaban segundos en enlazarse, y aqui solo se prepara el que se va a ver.
  const bool fuego = MUNDO == 0, agua = MUNDO == 1, noche = MUNDO == 2, luzz = MUNDO == 3, flor = MUNDO == 4, bosque = MUNDO == 5, hielo = MUNDO == 6, piedra = MUNDO == 7, viento = MUNDO == 8;
  const bool gas = viento || luzz, suelo = !gas;
  // cada poema tiene su escala: unos con un continente, otros con archipielagos
  float esc = 1.5 + 1.5 * fract(vSemilla * 17.3), nivel = 0.47 + 0.1 * (fract(vSemilla * 43.7) - 0.5);

  // remolino de los mundos de gas
  vec3 q = n; float tor = 0.0, dl = 9.0;
  if (gas) {
    vec3 dd = n - normalize(vec3(sin(s) * 0.9, 0.34 * sign(sin(s * 1.7)), cos(s) * 0.9)); dd.y *= 1.8; dl = length(dd);
    tor = exp(-dl * dl * (luzz ? 5.0 : 14.0));
    float giro = tor * 5.0 + T * 0.02;
    q.xz = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * q.xz;
  }
  // alabeo: tuerce todo lo demas para que nada quede derecho
  float w = nubes(gas ? q * vec3(3.4, 6.0, 3.4) + s + vec3(T * 0.03, 0.0, 0.0) : n * 1.7 + s);
  // altura del terreno con su pendiente: cinco octavas; las finas solo de cerca
  vec3 p = gas ? vec3(q.x * 1.2, (n.y + (w - 0.5) * 0.2) * 3.4, q.z * 1.2) + s : n * esc + s * 1.7 + (w - 0.5) * 1.5;
  vec4 h4 = octava(p, 1.0, 0.5) + octava(p, 2.1, 0.26) + octava(p, 4.4, 0.13);
  if (fino > 0.0 && suelo) h4 += (octava(p, 9.3, 0.07) - vec4(0.035, vec3(0.0))) * fino;
  if (cerca > 0.0 && suelo) h4 += (octava(p, 21.0, 0.035) - vec4(0.0175, vec3(0.0))) * cerca;
  float h = h4.x / 0.89, g = 0.0; vec3 dh = h4.yzw * esc;
  // celdas: cascaras de hielo, crateres, prados y luces de la noche
  vec3 c = n, r = vec3(1.0, 2.0, 0.0);
  float escCelda = hielo ? 2.3 : piedra ? 2.7 : flor ? 5.5 : 8.0;
  if (hielo || piedra || flor || noche) r = celdas(n * escCelda + s + (hielo ? vec3((w - 0.5) * 1.6) : flor ? (w - 0.5) * 2.4 + h4.yzw * 0.55 + (vec3(ruido(n * 21.0 + s), ruido(n * 21.0 + 40.0), ruido(n * 21.0 + 80.0)) - 0.5) * 1.1 : vec3(0.0)), c);
  // segunda capa: nubes que pasan, grietas o estratos
  vec3 m = n; float a = T * 0.012; m.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * m.xz;
  g = nubes(fuego ? n * 3.4 + s * 1.3 + h * 1.2 : hielo ? n * 3.0 + s * 2.0 + h : gas ? vec3(q.x * 2.0, (n.y + (w - 0.5) * 0.14) * 11.0, q.z * 2.0) + s : m * vec3(2.4, 4.6, 2.4) + s * 2.0 + w * 1.3);

  // sombra de las nubes: la nube que esta entre este punto y su estrella
  float sombraNube = 0.0;
  if (agua || flor || bosque) {
    vec3 u = L - n * nl0; float vuelo = 0.03 / max(nl0, 0.28);
    vec3 ms = n + u * vuelo; ms.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * ms.xz;
    // jirones finos sobre las nubes grandes
    if (fino > 0.0) {
      vec3 mj = m * vec3(13.0, 20.0, 13.0) + w * 5.0 + h4.yzw * 0.6; float j = ruido(mj);
      g += (j - 0.5) * 0.17 * fino;
      if (cerca > 0.0) g += ((ruido(mj * 2.3 + j * 2.0) - 0.5) * 0.12 + (ruido(mj * 5.1 + 9.0) - 0.5) * 0.06) * cerca;
    }
    sombraNube = nubes(ms * vec3(2.4, 4.6, 2.4) + s * 2.0 + w * 1.3);
  }

  vec3 base = A, luz = vec3(0.0); float brillo = 0.0, k = 0.0, humedo = 0.0, W = max(fwidth(h), 0.004), nube = 0.0;
  if (fuego) {
    // corteza negra, rios de lava que laten y mares encendidos en lo mas bajo
    float x = 1.0 - abs(2.0 * g - 1.0), grieta = mix(0.16, smoothstep(0.93 - 0.09 * fract(vSemilla * 29.1), 0.99, x), fino), lago = 1.0 - pasa(0.24 + 0.16 * fract(vSemilla * 71.3), h, W * 1.5), viva = 0.45 + 0.55 * fract(vSemilla * 29.1), late = 0.74 + 0.26 * sin(T * 0.7 + h * 14.0 + s);
    base = mix(vec3(0.05, 0.03, 0.05) + B * 0.08, mix(A * 0.24, B * 0.5, 0.6) + 0.02, smoothstep(0.4, 0.66, h));
    base = mix(base, mix(vec3(0.46, 0.41, 0.42), B, 0.3), smoothstep(0.58, 0.72, h) * 0.75);
    luz = (mix(A, vec3(1.0, 0.45, 0.12), 0.5) * max(grieta * viva, lago * (0.45 + 0.5 * g)) + vec3(1.0, 0.85, 0.55) * smoothstep(0.95, 1.0, x) * 0.7 * fino) * late;
    luz += mix(A, vec3(1.0, 0.4, 0.15), 0.5) * smoothstep(0.5, 0.95, x) * 0.14;
    k = 0.75 * (1.0 - lago);
  } else if (agua) {
    // mar con hondura, bajos turquesa, islas con playa y nubes que pasan
    float cota = nivel + 0.07, tierra = pasa(cota, h, W), bajo = smoothstep(cota - 0.17, cota, h);
    base = mix(A * A * 0.22 + vec3(0.0, 0.012, 0.05), A * 0.62, smoothstep(0.25, cota - 0.05, h));
    base = mix(base, mix(A, vec3(0.3, 0.72, 0.72), 0.55) * 0.7, bajo * bajo * bajo * 0.75);
    vec3 isla = mix(mix(vec3(0.72, 0.64, 0.46), mix(B, vec3(0.42, 0.46, 0.28), 0.5) * 0.72, smoothstep(0.015, 0.05, h - cota)), B * 0.4 + 0.05, smoothstep(0.08, 0.2, h - cota));
    base = mix(base, isla, tierra);
    base += (1.0 - tierra) * smoothstep(cota - 0.012 - W, cota - 0.002, h) * 0.12 * cerca;
    nube = smoothstep(0.52, 0.7, g) * 0.92; sombraNube = smoothstep(0.52, 0.7, sombraNube);
    k = 0.85 * tierra; brillo = 1.1 * (1.0 - tierra);
  } else if (noche) {
    // de dia apenas azul; de noche se prenden hebras y puntos, como otro cielo en el suelo
    float hebra = 1.0 - abs(2.0 * g - 1.0);
    base = mix(hondo * 0.8, A * 0.5, smoothstep(0.35, 0.7, h));
    base = mix(base, B * 0.42, smoothstep(0.55, 0.8, w) * 0.5);
    float punto = step(0.45, r.z) * smoothstep(0.17 + px * 6.0, 0.02, r.x) * (0.55 + 0.45 * sin(T * (0.5 + r.z) + r.z * 40.0)) * mix(0.25, 1.0, fino);
    float osc = 1.0 - 0.72 * smoothstep(-0.05, 0.5, nl0);
    luz = (mix(B, vec3(0.75, 0.85, 1.0), 0.45) * smoothstep(0.86, 1.0, hebra) * 0.42 + mix(A, vec3(1.0, 0.95, 0.85), 0.7) * punto * 0.95) * osc;
    float x = (abs(n.y) - 0.78 - (w - 0.5) * 0.35) * 11.0;
    luz += mix(B, vec3(0.45, 1.0, 0.8), 0.6) * exp(-x * x) * (0.3 + 0.7 * g) * osc * 0.8;
    k = 0.6;
  } else if (luzz) {
    // velos de oro en capas suaves; el remolino es un sol dentro del planeta
    float t = h * 0.6 + g * 0.4;
    base = mix(A * A * 0.42, A * 0.74, smoothstep(0.26, 0.56, t));
    base = mix(base, mix(B, crema, 0.35) * 0.8, smoothstep(0.45, 0.72, g) * 0.6);
    base = mix(base, vec3(0.92, 0.88, 0.8), smoothstep(0.56, 0.78, t) * 0.62);
    luz = mix(A, vec3(1.0, 0.95, 0.8), 0.6) * (0.015 + 0.09 * smoothstep(0.55, 0.85, g) + 0.4 * tor * (0.7 + 0.3 * sin(dl * 26.0 - T * 0.5)));
  } else if (flor) {
    // praderas en flor: cada mancha, de su color, entre verdes y lagunas
    float agu = 1.0 - pasa(nivel - 0.1, h, W), prado = smoothstep(0.02, 0.34 + px * 3.0, r.y - r.x);
    vec3 verde = mix(vec3(0.16, 0.34, 0.2), vec3(0.4, 0.56, 0.26), smoothstep(0.42, 0.7, h)), petalo = mix(verde, r.z < 0.34 ? A : r.z < 0.46 ? mix(A, B, 0.6) : r.z < 0.66 ? crema : verde, 0.86);
    float mota = mix(1.0, 0.6 + 0.75 * ruido(n * 74.0 + s), fino);
    base = mix(verde * 0.85, petalo * mota, prado * smoothstep(0.35, 0.53, w + (r.z - 0.5) * 0.25 + (ruido(n * 34.0 + s) - 0.5) * 0.22) * 0.9);
    base = mix(base, vec3(0.1, 0.26, 0.42), agu);
    nube = smoothstep(0.58, 0.76, g) * 0.8; sombraNube = smoothstep(0.58, 0.76, sombraNube); k = 0.5 * (1.0 - agu); brillo = 0.7 * agu;
  } else if (bosque) {
    // selva cerrada, claros, rios delgados y sierra pelada arriba
    float x = abs(g - 0.5), rio = (1.0 - smoothstep(0.004, 0.012 + px * 0.6, x)) * (1.0 - smoothstep(0.6, 0.68, h)) * fino, agu = max(1.0 - pasa(nivel - 0.13, h, W), rio);
    base = mix(A * 0.3 + vec3(0.0, 0.02, 0.01), A * 0.78, smoothstep(0.38, 0.62, h));
    base *= mix(1.0, (0.66 + 0.64 * ruido(n * 46.0 + s)) * (0.8 + 0.4 * ruido(n * 104.0 + s)), fino * 0.9);
    base = mix(base, mix(B, vec3(0.75, 0.66, 0.42), 0.4) * 0.78, smoothstep(0.52, 0.66, w + (h - 0.5) * 0.3) * 0.8);
    base = mix(base, vec3(0.62, 0.58, 0.56), smoothstep(0.7, 0.78, h));
    base = mix(base, vec3(0.05, 0.17, 0.3), agu);
    nube = smoothstep(0.56, 0.74, g) * 0.8; sombraNube = smoothstep(0.56, 0.74, sombraNube); k = 0.95 * (1.0 - agu); brillo = 0.8 * agu;
  } else if (hielo) {
    // cascara partida: placas blancas, grietas azules y otras mas finas encima
    float raja = 1.0 - smoothstep(0.012, 0.05 + px * 2.0, r.y - r.x), x = abs(2.0 * g - 1.0), hilo = (1.0 - smoothstep(0.02, 0.06 + px, x)) * fino * smoothstep(0.4, 0.55, w);
    base = mix(vec3(0.6, 0.74, 0.86), vec3(0.96, 0.98, 1.0), smoothstep(0.35, 0.62, h + (r.z - 0.5) * 0.16));
    base = mix(base, A * 0.9, 0.24 + 0.3 * step(0.72, r.z));
    base = mix(base, mix(A * 0.32, vec3(0.06, 0.22, 0.42), 0.55), max(raja, hilo * 0.6));
    base = mix(base, B * 0.7, raja * 0.32);
    luz = mix(A, vec3(0.4, 0.85, 1.0), 0.5) * raja * 0.16;
    k = 0.42; brillo = 0.75;
  } else if (piedra) {
    // sierras, estratos y crateres con su borde
    float R0 = 0.14 + 0.3 * r.z * r.z, u = r.x / R0, x = (u - 1.0) * 5.0, borde = exp(-x * x) * step(0.35, r.z), hoyo = (u < 1.0 ? 1.0 - u * u : 0.0) * step(0.35, r.z), estrato = (ruido(vec3((h + w * 0.12) * 46.0, s, 2.0)) - 0.5) * 2.0 * fino * smoothstep(0.6, 2.2, length(dh));
    base = mix(hondo * 1.6 + 0.02, A * 0.72, smoothstep(0.3, 0.55, h));
    base = mix(base, mix(crema, B, 0.45) * 0.9, smoothstep(0.52, 0.74, h) * 0.85);
    base *= 1.0 + 0.2 * estrato;
    base = mix(base, crema * 0.9, borde * 0.4) * (1.0 - 0.45 * hoyo);
    vec3 radial = normalize(n - (c - s) / escCelda + 1e-5);
    dh += radial * (-borde * x * 1.8 + hoyo * u * 2.6) * 0.55;
    k = 1.15;
  } else {
    // viento: bandas revueltas con filos claros y una gran tormenta que gira
    float t = h * 0.5 + g * 0.5;
    base = mix(hondo * 1.5, A * 0.85, smoothstep(0.28, 0.48, t));
    base = mix(base, B * 0.9, smoothstep(0.47, 0.6, h) * 0.65);
    base = mix(base, crema, smoothstep(0.55, 0.72, g) * 0.8);
    base = mix(base, mix(B * 0.8, crema, 0.5 + 0.5 * sin(dl * 34.0 - T * 0.25)), smoothstep(0.32, 0.75, tor) * 0.85);
    // relampagos que asoman del lado de la noche
    luz = vec3(0.7, 0.8, 1.0) * smoothstep(0.62, 0.8, g) * step(0.92, sin(T * 0.9 + floor(n.x * 3.0) * 2.4 + floor(n.y * 4.0) * 5.1)) * (1.0 - smoothstep(-0.2, 0.1, nl0)) * 0.5;
  }

#ifdef OBRA
  // lo que solo tiene esta obra (las derivadas, fuera de la rama)
  float ce = dot(n, vRasgo.xyz), ang = acos(clamp(ce, -1.0, 1.0)), aa = fwidth(ang);
  if (vRasgo.w > 0.5) {
    vec3 e = vRasgo.xyz; vec3 fuera = normalize(n * ce - e + 1e-5);
    if (vRasgo.w < 1.5) {
      // abismo: nueve gradas que bajan hasta el fuego del centro
      float R = 0.72 + (w - 0.5) * 0.34 + (h - 0.5) * 0.16, u = ang / R, x = u * 9.0, i = floor(x), f = fract(x), dentro = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, u), filo = smoothstep(0.62, 0.8, f) * (1.0 - smoothstep(1.0 - aa * 12.0, 1.0, f));
      vec3 piso = mix(vec3(0.14, 0.06, 0.07), A * 0.42 + 0.04, u) * (0.75 + 0.5 * azar3(vec3(i, s, 1.0))) * (0.8 + 0.4 * h);
      base = mix(base, piso * (1.0 - 0.35 * filo), dentro); luz = mix(luz, mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.8, 0.45), 1.0 - u) * (exp(-u * u * 26.0) * 1.5 + smoothstep(0.1 + aa * 12.0, 0.0, f) * (1.05 - u) * 0.95), dentro);
      dh = mix(dh, fuera * filo * 3.4, dentro); k = mix(k, 1.0, dentro);
      float orla = exp(-pow((u - 1.03) * 16.0, 2.0)); base = mix(base, B * 0.55 + 0.1, orla * 0.7); dh -= fuera * orla * sign(u - 1.03) * 1.6;
    } else if (vRasgo.w < 2.5) {
      // montana sola en medio del mar: siete terrazas y, arriba, un jardin
      float u = ang / (0.56 + (w - 0.5) * 0.36 + (h - 0.5) * 0.2), x = u * 8.0, f = fract(x), dentro = 1.0 - smoothstep(1.0 - aa * 1.5, 1.0 + aa * 1.5, u), mar = 1.0 - smoothstep(1.75, 1.95, u + (h - 0.5) * 0.8), filo = smoothstep(0.55, 0.72, f) * (1.0 - smoothstep(1.0 - aa * 14.0, 1.0, f));
      vec3 agu = mix(vec3(0.03, 0.12, 0.24), vec3(0.16, 0.5, 0.58), exp(-max(u - 1.0, 0.0) * 9.0)) + exp(-pow((u - 1.02) * 40.0, 2.0)) * 0.35;
      base = mix(base, agu, mar); brillo = mix(brillo, 1.0, mar * (1.0 - dentro)); k = mix(k, 0.0, mar);
      vec3 roca = mix(mix(A, vec3(0.8, 0.72, 0.66), 0.5), crema, 1.0 - u) * (0.55 + 0.25 * azar3(vec3(floor(x), s, 4.0)) + 0.3 * h);
      base = mix(base, u < 0.125 ? vec3(0.32, 0.6, 0.3) : mix(roca, B * 0.35 + vec3(0.1, 0.14, 0.05), smoothstep(0.45, 0.62, h) * 0.55) * (1.0 - 0.3 * filo), dentro);
      dh = mix(dh * (1.0 - mar), -fuera * (0.9 + filo * 1.9) + dh * 0.6, dentro); k = mix(k, 1.0, dentro); brillo *= 1.0 - dentro;
      luz = mix(luz, vec3(1.0, 0.86, 0.55) * (exp(-u * u * 60.0) * 0.8 + smoothstep(aa * 14.0, 0.0, f) * 0.12), dentro);
    } else if (vRasgo.w < 3.5) {
      // esferas de luz que giran alrededor de una rosa
      float u = ang / 1.35, x = u * 9.0, f = fract(x + 0.5) - 0.5, i = floor(x + 0.5), dentro = 1.0 - smoothstep(0.98, 1.06, u);
      vec3 t = normalize(cross(e, vec3(0.31, 0.9, 0.2))), b2 = cross(e, t); float az = atan(dot(n, b2), dot(n, t)) + T * 0.03 * (2.0 - i * 0.2) + i * 1.7;
      float aro = smoothstep(0.03 + aa * 8.0, 0.0, abs(f)) * step(0.5, i), rosa = smoothstep(0.16, 0.0, u) + smoothstep(0.34, 0.1, u * (1.0 + 0.28 * cos(az * 8.0))) * 0.5;
      float astro = aro * smoothstep(0.985, 1.0, cos(az)) * 1.6;
      luz += (vec3(1.0, 0.94, 0.78) * (aro * 0.42 + rosa * 0.75) + vec3(1.0) * astro) * dentro; base = mix(base, base * 0.82 + 0.1 * B, dentro * (1.0 - aro));
    } else if (vRasgo.w > 5.5) {
      // la carpa: gajos de dos colores desde el mastil, con su faldon de ondas y focos en la orilla
      vec3 t = normalize(cross(e, vec3(0.31, 0.9, 0.2))), b2 = cross(e, t); float az = atan(dot(n, b2), dot(n, t)) / 6.28318, gajo = az * 24.0, orla = 0.86 + 0.035 * abs(sin(gajo * 3.14159)), dentro = 1.0 - smoothstep(orla - aa, orla + aa, ang), lado = abs(fract(gajo * 0.5) - 0.5) - 0.25, wg = max(aa * 24.0 / (6.28 * max(sin(ang), 0.02)) * 0.5, 0.004);
      vec3 tela = mix(vec3(0.72, 0.1, 0.13), vec3(0.98, 0.92, 0.8), smoothstep(-wg, wg, lado)) * (0.82 + 0.18 * abs(cos(gajo * 3.14159))) * (ang > 0.77 ? 0.72 : 1.0);
      base = mix(base, tela, dentro); luz *= 1.0 - dentro; k = mix(k, 0.9, dentro); dh = mix(dh, -fuera * 2.2, dentro);
      float foco = exp(-pow((ang - 0.77) / (0.012 + aa), 2.0)) * smoothstep(0.35, 0.05, abs(fract(gajo * 2.0) - 0.5)) + smoothstep(0.05, 0.0, ang);
      luz += vec3(1.0, 0.82, 0.45) * foco * 0.9; nube *= 1.0 - dentro;
    } else if (vRasgo.w > 4.5) {
      // el huerto: tierra verde y alta en medio del fuego; un rio que se parte en cuatro y un cerco de luz
      float u = ang / (0.62 + (w - 0.5) * 0.3 + (h - 0.5) * 0.16), dentro = 1.0 - smoothstep(1.0 - aa * 1.5, 1.0 + aa * 1.5, u);
      vec3 t = normalize(cross(e, vec3(0.31, 0.9, 0.2))), b2 = cross(e, t); vec2 q2 = vec2(dot(n, t), dot(n, b2)) + (vec2(w, h) - 0.5) * 0.22 * smoothstep(0.0, 0.4, ang);
      float rio = (1.0 - smoothstep(0.012, 0.02 + aa, min(abs(q2.x), abs(q2.y)))), lago = 1.0 - smoothstep(0.06, 0.07 + aa, length(q2));
      vec3 verde = mix(vec3(0.08, 0.26, 0.12), vec3(0.36, 0.62, 0.24), smoothstep(0.35, 0.65, h)) * (0.75 + 0.5 * ruido(n * 48.0 + s));
      verde = mix(verde, mix(vec3(0.95, 0.75, 0.8), vec3(1.0, 0.9, 0.55), step(0.5, w)), smoothstep(0.7, 0.78, ruido(n * 30.0 + s * 2.0)) * 0.8);
      base = mix(base, mix(verde, vec3(0.2, 0.55, 0.68), max(rio, lago)), dentro); luz = mix(luz, vec3(1.0, 0.95, 0.75) * exp(-dot(q2, q2) * 90.0) * 0.5, dentro);
      brillo = mix(brillo, max(rio, lago), dentro); k = mix(k, 0.7, dentro); dh = mix(dh, -fuera * smoothstep(0.7, 1.0, u) * 2.5 + dh * 0.5, dentro);
      luz += vec3(1.0, 0.86, 0.5) * exp(-pow((u - 1.03) * 26.0, 2.0)) * 0.9;
    } else {
      // cordillera: una sierra nevada que cruza el planeta
      float lat = dot(n, e) + (w - 0.5) * 0.34, sierra = exp(-lat * lat * 46.0), x = 1.0 - abs(2.0 * fract(h * 3.0) - 1.0);
      vec4 d1 = octava(n, 7.0, 0.72) + octava(n, 19.0, 0.28 * fino) + vec4(0.14 * (1.0 - fino), vec3(0.0)); float cima = sierra * (0.45 + 0.8 * d1.x);
      base = mix(base, mix(vec3(0.3, 0.24, 0.24), vec3(0.55, 0.48, 0.46), d1.x), smoothstep(0.25, 0.5, cima));
      base = mix(base, vec3(0.95, 0.97, 1.0), smoothstep(0.64, 0.69, cima + 0.16 * (x - 0.5) * fino));
      dh += (d1.yzw * 0.16 - e * lat * 9.0) * sierra * 0.6; k = max(k, sierra); nube *= 1.0 - sierra * 0.8;
      // al oriente de la sierra, los rios bajan al mar
    }
  }

#endif

  // normal con la pendiente del terreno, sin la parte que apunta hacia afuera
  dh -= n * dot(n, dh);
  vec3 nn = normalize(n - dh * k * 0.2 * (0.35 + 0.65 * fino));
  // luces de poblacion en la cara oscura: solo en tierra firme, mas juntas en los valles
  float oscuro = 1.0 - smoothstep(-0.16, 0.06, nl0);
  if (oscuro > 0.0 && fino > 0.0 && !gas && !noche && !fuego) {
    float gente = smoothstep(0.52, 0.72, ruido(n * 6.5 + s * 3.0)) * (1.0 - brillo) * (1.0 - smoothstep(0.62, 0.72, h));
    vec3 z = n * 58.0 + s; float foco = smoothstep(0.62, 0.86, ruido(z)) * (0.4 + 0.6 * ruido(z * 0.31));
    luz += vec3(1.0, 0.68, 0.34) * gente * (foco * 1.15 + 0.05) * oscuro * fino * (1.0 - nube * 0.8);
  }
  if (nube > 0.0) { nn = normalize(mix(nn, n, nube)); base = mix(base, vec3(0.97, 0.96, 1.0), nube); brillo *= 1.0 - nube; luz *= 1.0 - nube; }
  if (hielo) nn = normalize(mix(nn, normalize((c - s) / escCelda), 0.22 * fino));
  float nl = max(dot(nn, L), 0.0) * smoothstep(-0.06, 0.1, nl0), dia = smoothstep(-0.14, 0.38, nl0), nv = max(dot(n, V), 0.0);
  float sol = 1.0 - 0.55 * sombraNube * (1.0 - nube) * step(0.0, nl0);
  // sombra del anillo: el rayo que va a la estrella cruza el plano del anillo
  if (vAro.w > 0.5) {
    float ld = dot(L, vAro.xyz), tr = -dot(n, vAro.xyz) / (abs(ld) < 0.02 ? 0.02 : ld);
    float u = (length(n + L * tr) - 1.45) / 0.7;
    if (tr > 0.0 && u > 0.0 && u < 1.0) sol *= 1.0 - 0.72 * surcos(u, max(px * 2.0, 0.01), vSemilla);
  }
  // la luz que roza el suelo llega cada vez mas roja
  vec3 rayo = mix(vec3(1.0, 0.42, 0.2), vec3(1.0, 0.98, 0.94), smoothstep(0.0, 0.32, nl0)) * sol;
  // de lejos la noche no llega a negro: el mundo se sigue viendo entero en su sector
  c = base * (mix(0.17, 0.05, clamp(fino, 0.0, 1.0)) + 0.1 * dia) + vec3(0.006, 0.006, 0.016) + base * rayo * nl * 1.28;
  // el sol en el agua: un nucleo vivo y alrededor un brillo ancho, roto por el oleaje
  if (brillo > 0.0) {
    float nh = max(dot(nn, normalize(L + V)), 0.0), ola = mix(1.0, 0.6 + 0.8 * ruido(n * 90.0 + T * 0.2), cerca);
    c += rayo * brillo * (pow(nh, 220.0) * 1.5 + pow(nh, 34.0) * 0.34 * ola) * dia;
  }
  // aire: mientras mas de canto se mira, mas aire hay de por medio y mas tapa lo de atras
  float aire = piedra || noche ? 0.05 : gas ? 0.15 : 0.11, bruma = 1.0 - exp(-aire / max(nv, 0.07));
  c = mix(c, cielo(mix(vColor3, A, 0.35), nl0) * (0.55 + 0.45 * sol), bruma);
  gl_FragColor = vec4((c + luz) * vTenue, 1.0);
}`;

/**
 * El mismo mundo visto entre bruma: dos octavas y la misma luz. Se enlaza en un instante y se dibuja mientras
 * llega el programa de verdad; luego se desvanece encima de el (uVelo de 1 a 0).
 */
const PREVIO_F = /* glsl */ `
uniform float uVelo, uMundo;
varying vec4 vAro; varying vec3 vN; varying vec3 vColor; varying vec3 vColor2; varying vec3 vColor3; varying float vSemilla; varying float vTenue; varying vec3 vPos; varying vec3 vL; varying vec4 vRasgo;
${RUIDO}
${CIELO}
bool es(float k) { return abs(uMundo - k) < 0.5; }
void main() {
  vec3 n = normalize(vN), V = normalize(cameraPosition - vPos), A = vColor, B = vColor2, luz = vec3(0.0);
  float s = vSemilla * 61.0, nl0 = dot(n, vL), esc = 1.5 + 1.5 * fract(vSemilla * 17.3), nivel = 0.47 + 0.1 * (fract(vSemilla * 43.7) - 0.5);
  bool gas = es(3.0) || es(8.0);
  vec3 p = gas ? vec3(n.x * 1.2, n.y * 3.4, n.z * 1.2) + s : n * esc + s * 1.7;
  float h = ruido(p + 9.1) * 0.66 + ruido(p * 2.1 + 19.1) * 0.34, t = smoothstep(0.3, 0.7, h);
  vec3 a = A * 0.36 + 0.02, b = A * 0.76;
  if (es(0.0)) { a = vec3(0.05, 0.03, 0.05) + B * 0.08; b = mix(A * 0.24, B * 0.5, 0.6) + 0.06; luz = mix(A, vec3(1.0, 0.45, 0.12), 0.5) * (1.0 - smoothstep(0.22, 0.42, h)) * 0.6; }
  else if (es(1.0)) { a = A * 0.5; b = mix(B, vec3(0.42, 0.46, 0.28), 0.5) * 0.7; t = smoothstep(nivel - 0.02, nivel + 0.16, h); }
  else if (es(2.0)) { a = A * A * 0.24 + vec3(0.01, 0.006, 0.03); b = A * 0.5; }
  else if (es(4.0)) { a = vec3(0.16, 0.34, 0.2); b = mix(vec3(0.34, 0.5, 0.24), A, 0.55) * 0.9; }
  else if (es(6.0)) { a = mix(vec3(0.6, 0.74, 0.86), A * 0.9, 0.3); b = mix(vec3(0.96, 0.98, 1.0), A * 0.9, 0.24); }
  vec3 base = mix(a, b, t);
  float nl = max(nl0, 0.0) * smoothstep(-0.06, 0.1, nl0), dia = smoothstep(-0.14, 0.38, nl0), nv = max(dot(n, V), 0.0);
  vec3 c = base * (0.05 + 0.1 * dia) + vec3(0.006, 0.006, 0.016) + base * mix(vec3(1.0, 0.42, 0.2), vec3(1.0, 0.98, 0.94), smoothstep(0.0, 0.32, nl0)) * nl * 1.28;
  c = mix(c, cielo(mix(vColor3, A, 0.35), nl0), 1.0 - exp(-0.13 / max(nv, 0.07)));
  gl_FragColor = vec4((c + luz) * vTenue, uVelo);
}`;

/** Lunas: una por cada poema cercano que esta en otro idioma (a lo mas cuatro). La GPU las hace girar. */
const LUNA_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aEje; attribute vec3 aOrbita; attribute vec3 aColor; attribute vec3 aSol;
uniform float uTiempo; varying vec3 vN; varying vec3 vColor; varying vec3 vL; varying float vS;
${VIDA}
void main() {
  vec3 t = normalize(cross(aEje, vec3(1.0, 0.0, 0.0))), b = cross(aEje, t);
  float a = aOrbita.y + uTiempo * aOrbita.z;
  vec3 c = aCentro + (t * cos(a) + b * sin(a)) * aRadio * aOrbita.x * vida();
  vN = normal; vColor = aColor; vS = aOrbita.y; vL = normalize(aSol - c);
  gl_Position = projectionMatrix * viewMatrix * vec4(c + position * aRadio * (0.075 + 0.05 * fract(vS * 3.7)) * vida(), 1.0);
}`;
const LUNA_F = /* glsl */ `
varying vec3 vN; varying vec3 vColor; varying vec3 vL; varying float vS;
${RUIDO}
void main() {
  vec3 n = normalize(vN);
  float t = nubes(n * 3.0 + vS * 9.0), d = smoothstep(-0.1, 0.4, dot(n, vL));
  vec3 b = mix(vColor * 0.55, mix(vColor, vec3(1.0), 0.6), t);
  gl_FragColor = vec4(b * (0.14 + 0.95 * d * max(dot(n, vL), 0.25)), 1.0);
}`;

/** Atmosfera: un cuadro que siempre mira a la camara; brilla mas del lado de la estrella. */
const AIRE_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aColor; attribute vec3 aSol;
varying vec2 vP; varying vec3 vColor; varying vec3 vLv;
${VIDA}
void main() {
  vP = position.xy * 1.7; vColor = aColor; vLv = mat3(viewMatrix) * normalize(aSol - aCentro);
  vec4 mv = viewMatrix * vec4(aCentro, 1.0);
  // el contorno visible de una esfera cercana es un poco mayor que su radio
  float d = length(mv.xyz), r = aRadio * vida();
  mv.xy += vP * r * d / sqrt(max(d * d - r * r, d * d * 0.05));
  gl_Position = projectionMatrix * mv;
}`;
const AIRE_F = /* glsl */ `
varying vec2 vP; varying vec3 vColor; varying vec3 vLv;
${CIELO}
void main() {
  float r = length(vP);
  if (r < 0.97 || r > 1.7) discard;
  // el aire se adelgaza hacia arriba; solo brilla donde le da la estrella, y a contraluz se enciende el borde
  float alto = r - 1.0, mu = dot(vP / r, vLv.xy), contra = pow(max(-vLv.z, 0.0), 2.0);
  float a = exp(-max(alto, 0.0) / 0.035) * 0.85 + exp(-max(alto, 0.0) / 0.13) * 0.16;
  vec3 c = cielo(vColor, mu + 0.1 * contra) * (0.8 + 0.7 * contra);
  gl_FragColor = vec4(c, a * smoothstep(0.985, 1.005, r) * smoothstep(1.7, 1.45, r));
}`;

const ANILLO_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aEje; attribute vec3 aColor; attribute float aSemilla; attribute vec3 aSol;
varying float vR; varying vec3 vColor; varying float vSemilla; varying vec3 vRel; varying vec3 vL;
${VIDA}
void main() {
  vec3 t = normalize(cross(aEje, abs(aEje.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(aEje, t);
  vRel = t * position.x + b * position.y;
  vR = length(position.xy); vColor = aColor; vSemilla = aSemilla; vL = normalize(aSol - aCentro);
  gl_Position = projectionMatrix * viewMatrix * vec4(aCentro + vRel * aRadio * vida(), 1.0);
}`;
const ANILLO_F = /* glsl */ `
varying float vR; varying vec3 vColor; varying float vSemilla; varying vec3 vRel; varying vec3 vL;
${SURCOS}
void main() {
  float u = (vR - 1.45) / 0.7, w = fwidth(u);
  float d = surcos(u, w, vSemilla), borde = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.93, u);
  // sombra del planeta sobre el anillo
  float tras = dot(vRel, -vL);
  float sombra = tras > 0.0 ? smoothstep(0.97, 1.03, length(vRel + vL * tras)) : 1.0;
  // hielo y polvo: claros donde hay mas material; a contraluz brilla el polvo fino
  float polvo = surco(u * 5.0 + 3.0, vSemilla);
  vec3 c = mix(mix(vColor, vec3(0.62, 0.52, 0.44), 0.45), vec3(1.0, 0.95, 0.87), 0.25 + 0.5 * polvo);
  gl_FragColor = vec4(c * (0.05 + 0.95 * sombra) * (0.55 + 0.6 * d), (0.04 + 0.62 * d) * borde * (0.5 + 0.5 * sombra));
}`;

const EDIFICIO_V = /* glsl */ `
attribute vec3 aPos; attribute vec3 aArriba; attribute vec3 aTam; attribute vec2 aVentanas;
uniform float uCrece; uniform float uAguas;
varying vec3 vN; varying vec3 vLocal; varying vec3 vTam; varying float vVentanas; varying vec3 vUp;
void main() {
  vec3 up = aArriba;
  vec3 t = normalize(cross(abs(up.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up));
  vec3 b = cross(t, up); // (t, up, b) a derechas: al reves se veian las paredes de adentro
  float cg = cos(aVentanas.y), sg = sin(aVentanas.y); // cada barrio tiene su rumbo
  vec3 t2 = t * cg - b * sg; b = b * cg + t * sg; t = t2;
  // position.y = 2 es el lomo del tejado: sube segun lo ancho de la casa; con azotea, queda al ras
  float lomo = step(1.5, position.y), y = min(position.y, 1.0) * aTam.y + lomo * uAguas * aTam.x * 0.62;
  vec3 nl = normalize(vec3(normal.x, normal.y, normal.z)); if (nl.y > 0.1) nl = normalize(vec3(sign(position.x + nl.x) * uAguas * 1.1, 1.0, 0.0));
  vec3 p = aPos + t * position.x * aTam.x + up * y * uCrece + b * position.z * aTam.z;
  vN = t * nl.x + up * nl.y + b * nl.z;
  vLocal = position; vTam = aTam; vVentanas = aVentanas.x; vUp = up;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const EDIFICIO_F = /* glsl */ `
uniform vec3 uCuerpo; uniform vec3 uTecho; uniform vec3 uLuzVentana; uniform vec3 uL;
varying vec3 vN; varying vec3 vLocal; varying vec3 vTam; varying float vVentanas; varying vec3 vUp;
float azar(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 n = normalize(vN);
  float dif = max(dot(n, uL), 0.0), dia = smoothstep(-0.1, 0.35, dot(vUp, uL));
  bool techo = dot(n, vUp) > 0.35;
  vec2 cara = vec2(abs(vLocal.x) > 0.499 ? vLocal.z : vLocal.x, vLocal.y);
  vec2 q = vec2((cara.x + 0.5) * 3.0, cara.y * max(2.0, floor(vTam.y / vTam.x * 3.0))), f = fract(q);
  float v = step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75) * step(vLocal.y, 1.01) * step(0.45, azar(vec3(floor(q), vVentanas * 97.0)));
  v = mix(v, 0.16, smoothstep(0.35, 0.9, max(fwidth(q.x), fwidth(q.y))));
  float tono = fract(vVentanas * 31.7);
  vec3 c = (techo ? mix(uTecho * (0.5 + 0.6 * tono), uCuerpo * 1.3, step(0.62, fract(vVentanas * 57.3))) : uCuerpo) * (0.16 + 0.95 * dia * (0.35 + 0.65 * dif));
  c = mix(c, c * vec3(1.08, 0.9, 0.78), 0.5);
  // unas azoteas encendidas y el pie de cada casa banado por los faroles
  if (techo) c += uLuzVentana * (0.1 * (1.0 - dia) + 0.55 * step(0.84, tono) * (1.0 - 0.55 * dia));
  else c += uLuzVentana * (v * (1.0 - dia * 0.5) * 1.15 + 0.35 * (1.0 - smoothstep(0.0, 0.5, vLocal.y)) * (1.0 - 0.5 * dia));
  gl_FragColor = vec4(c, 1.0);
}`;

/**
 * Suelo urbano, pegado a la curva del planeta. Tres piezas: el resplandor de la poblacion (0), cada
 * barrio con su traza (1: damero, a escuadra o vieja, segun la cultura) y los caminos que los unen (2). Todo se dibuja con luces sueltas.
 */
const BRILLO_V = /* glsl */ `
attribute vec3 aPos; attribute vec3 aArriba; attribute vec4 aTam; attribute vec2 aForma;
uniform float uCrece; varying vec2 vP; varying float vNoche; varying vec2 vTraza; varying float vPieza; uniform vec3 uL; uniform float uRadio;
void main() {
  vec3 t = normalize(cross(abs(aArriba.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), aArriba)), b = cross(aArriba, t);
  float c = cos(aForma.x), s = sin(aForma.x);
  vP = position.xy; vTraza = aTam.zw; vPieza = aForma.y;
  vec3 d = normalize(aArriba * uRadio + (t * c + b * s) * vP.x * aTam.x * uCrece + (b * c - t * s) * vP.y * aTam.y * uCrece);
  vNoche = 1.0 - smoothstep(-0.15, 0.4, dot(d, uL));
  gl_Position = projectionMatrix * viewMatrix * vec4(aPos + d * uRadio * (1.004 + 0.001 * vPieza), 1.0);
}`;
const BRILLO_F = /* glsl */ `
uniform vec3 uLuzVentana; uniform vec3 uTierra; uniform vec3 uTecho; uniform vec3 uCuerpo; uniform vec3 uCampo; uniform float uReparto; uniform float uIsla; varying vec2 vP; varying float vNoche; varying vec2 vTraza; varying float vPieza;
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + vTraza.y * 57.0) * 43758.5453); }
float nube(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1.0, 0.0)), f.x), mix(azar(i + vec2(0.0, 1.0)), azar(i + 1.0), f.x), f.y); }
// una luz por celda, corrida de su centro; si ya no cabe en un pixel, queda su promedio
float luces(vec2 q, float corre, float cuantas) {
  vec2 i = floor(q), c = fract(q) - 0.5 - (vec2(azar(i), azar(i + 7.0)) - 0.5) * corre;
  float w = max(fwidth(q.x), fwidth(q.y)), on = step(1.0 - cuantas, azar(i + 13.0)) * (0.45 + 0.75 * azar(i + 29.0));
  return mix(on * smoothstep(0.24 + w * 0.5, 0.04, length(c)), cuantas * 0.16, smoothstep(0.45, 0.95, w));
}
void main() {
  float r = length(vP), fuerza = mix(0.62, 1.0, vNoche);
  vec3 suelo = uTierra, luz = vec3(0.0); float tapa = 0.0;
  vec3 ambar = mix(uLuzVentana, vec3(1.0, 0.62, 0.24), 0.75), blanca = vec3(1.0, 0.8, 0.5);
  if (vPieza < 0.5) {
    // resplandor: tierra ocupada de dia, halo calido de noche, y casitas sueltas en las afueras
    float f = r + (nube(vP * 3.2 + 9.0) - 0.5) * 0.75, d = 1.0 - smoothstep(0.1, 0.92, f);
    d *= 1.0 - smoothstep(0.82, 1.0, r);
    tapa = d * mix(0.45, 0.3, vNoche);
    // en un mundo de agua la poblacion se levanta en su isla
    float isla = uIsla * (1.0 - smoothstep(0.52, 0.545, f)); tapa = max(tapa, isla * 0.97); suelo = mix(uTierra, mix(vec3(0.82, 0.73, 0.52), uCampo * (0.7 + 0.6 * nube(vP * 9.0)), smoothstep(0.52, 0.45, f)), isla);
    luz = ambar * (d * d * mix(0.06, 0.2, vNoche) + luces(vP * vTraza.x * 1.4 + nube(vP * 3.0) * 2.0, 0.9, 0.3) * d * 0.8 * fuerza);
  } else if (vPieza < 1.5) {
    float orilla = r + (nube(vP * 2.6 + 3.0) - 0.5) * 0.55, d = 1.0 - smoothstep(0.55, 0.86, orilla);
    d *= 1.0 - smoothstep(0.88, 1.0, r);
    vec2 q = vP * vTraza.x; float w = max(fwidth(q.x), fwidth(q.y)), fino = smoothstep(0.35, 0.9, w), calle, faroles;
    if (uReparto > 1.5) {
      // traza vieja: las calles son las orillas de manzanas desiguales
      q += (vec2(nube(vP * 2.3), nube(vP * 2.3 + 40.0)) - 0.5) * 1.3;
      vec2 i = floor(q), f = fract(q); float d1 = 9.0, d2 = 9.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 o = vec2(float(x), float(y)); float e = length(o + 0.12 + 0.76 * vec2(azar(i + o), azar(i + o + 17.0)) - f); if (e < d1) { d2 = d1; d1 = e; } else d2 = min(d2, e); }
      calle = mix(1.0 - smoothstep(0.03, 0.05 + w * 1.4, d2 - d1), 0.12, fino);
      faroles = luces(q * 3.0, 0.7, 0.75) * calle * 1.6;
    } else {
      vec2 g = 0.5 - abs(fract(q) - 0.5), l = 1.0 - smoothstep(vec2(0.03), vec2(0.03) + w * 1.2, g);
      calle = mix(max(l.x, l.y), 0.12, fino);
      faroles = max(luces(vec2(q.x * 3.0, q.y + 0.5), 0.0, 0.8) * step(g.y, 0.2), luces(vec2(q.x + 0.5, q.y * 3.0), 0.0, 0.8) * step(g.x, 0.2));
    }
    // la plaza, en el centro de la poblacion
    float plaza = (1.0 - smoothstep(0.1, 0.12 + fwidth(r), max(abs(vP.x), abs(vP.y)))) * step(vPieza, 1.2);
    // azoteas y tejados vistos desde arriba: un mosaico fino, cada quien con su tono
    vec2 lote = floor(q * 3.0); float tono = azar(lote + 3.0);
    vec3 techos = mix(uTecho, uCuerpo, step(0.6, tono)) * (0.55 + 0.75 * azar(lote + 9.0));
    techos = mix(techos, uTierra * 1.4 + vec3(0.02, 0.05, 0.02), step(0.86, tono));
    techos = mix(techos, (uTecho + uCuerpo) * 0.45, smoothstep(0.3, 0.8, w * 3.0));
    tapa = d * 0.92;
    suelo = mix(techos, uTierra * 0.7, calle * 0.85);
    luz = (ambar * (calle * 0.2 + faroles * 1.5) + blanca * plaza * 0.5) * d * fuerza * (0.6 + 0.7 * (1.0 - r));
  } else {
    float ancho = 1.0 - smoothstep(0.0, 1.0, abs(vP.y)), punta = 1.0 - smoothstep(0.93, 1.0, abs(vP.x));
    tapa = ancho * punta * 0.3;
    luz = ambar * punta * (ancho * ancho * 0.14 + luces(vec2(vP.x * vTraza.x, vP.y * 0.5 + 0.5), 0.15, 0.85) * 0.75) * fuerza;
  }
  if (tapa + luz.r < 0.004) discard;
  gl_FragColor = vec4(suelo * tapa * mix(1.0, 0.16, vNoche) + luz, tapa); // color ya multiplicado: la luz suma
}`;

/** De lo mas chico a lo mas grande de cada clase; entre los dos manda el numero de versos (tamanoCiudad). */
const EDIFICIOS: Record<TipoCiudad, [number, number]> = { caserío: [10, 30], pueblo: [55, 130], ciudad: [170, 280], metrópoli: [330, 440] };
const BARRIOS: Record<TipoCiudad, [number, number]> = { caserío: [1, 1], pueblo: [2, 4], ciudad: [5, 7], metrópoli: [9, 11] };
const EXTENSION: Record<TipoCiudad, [number, number]> = { caserío: [0.11, 0.17], pueblo: [0.19, 0.27], ciudad: [0.29, 0.38], metrópoli: [0.42, 0.52] };
const ALTURA: Record<TipoCiudad, number> = { caserío: 0.02, pueblo: 0.03, ciudad: 0.052, metrópoli: 0.08 };
const entre = ([a, b]: [number, number], versos: number) => a + (b - a) * tamanoCiudad(versos);

export interface Ciudad {
  nombre: string;
  lang?: string;
  versos: number;
  tipo: TipoCiudad;
  direccion: THREE.Vector3; // desde el centro del planeta
  extension: number; // radio de su mancha urbana, en radios del planeta
}

function geometriaInstanciada(base: THREE.BufferGeometry, n: number, atributos: Record<string, [Float32Array, number]>) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k of Object.keys(base.attributes)) if (k !== 'uv') g.setAttribute(k, base.attributes[k]);
  for (const [k, [arr, tam]] of Object.entries(atributos)) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, tam));
  g.instanceCount = n;
  return g;
}

/** La bola que encierra todos los cuerpos de una malla, con sus lunas, anillos y aire. */
function acotar(g: THREE.BufferGeometry) {
  const c = g.getAttribute('aCentro'), r = g.getAttribute('aRadio'), o = g.getAttribute('aOrbita');
  if (!c || !r || !c.count) return false;
  const b = (g.boundingSphere = new THREE.Sphere()), p = new THREE.Vector3();
  for (let i = 0; i < c.count; i++) b.center.add(p.fromBufferAttribute(c, i));
  b.center.divideScalar(c.count);
  for (let i = 0; i < c.count; i++) b.radius = Math.max(b.radius, b.center.distanceTo(p.fromBufferAttribute(c, i)) + r.getX(i) * (o ? o.getX(i) + 0.2 : 2.3));
  return true;
}

const hsl = { h: 0, s: 0, l: 0 };
/** Tinta de un tema para este poema: el tono del tema, movido por su semilla. Dos poemas de mar no son el mismo azul. */
function tinta(tema: number, id: string): THREE.Color {
  const [h0, h1, sat, l0, l1] = TEMAS[tema].tinta, a = semilla(id + 't' + tema), b = (a * 37) % 1;
  return new THREE.Color().setHSL((h0 + (h1 - h0) * a + 1) % 1, sat, l0 + (l1 - l0) * b, THREE.LinearSRGBColorSpace);
}
/** Los dos colores del planeta: el de su primer tema, con algo del color de su idioma, y el del segundo. */
export function coloresDe(p: Poema): [THREE.Color, THREE.Color] {
  const [a, b] = climaDe(p), uno = tinta(a, p.id).lerp(crudo(NEBULOSA.idioma[p.l]), 0.12), dos = tinta(b, p.id);
  if (a === b) { dos.getHSL(hsl, THREE.LinearSRGBColorSpace); dos.setHSL((hsl.h + 0.09) % 1, hsl.s, Math.min(0.8, hsl.l + 0.12), THREE.LinearSRGBColorSpace); }
  return [uno, dos];
}
/** Casa de dos aguas: cuatro paredes y un lomo a lo largo de z (y = 2; el sombreador decide su alto). */
function casita(): THREE.BufferGeometry {
  const f = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.5, 1), new THREE.Vector2(0, 2), new THREE.Vector2(-0.5, 1)]);
  return new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}

interface Vivo { p: Poema; entra: number; sale: number }

export class Planetas {
  readonly grupo = new THREE.Group();
  private mallas: THREE.Mesh[] = [];
  private deCiudad: THREE.Mesh[] = [];
  private base: { esfera: THREE.SphereGeometry; cuadro: THREE.PlaneGeometry; disco: THREE.PlaneGeometry; anillo: THREE.RingGeometry; caja: THREE.BufferGeometry; luna: THREE.SphereGeometry };
  private mat: Record<'luna' | 'aire' | 'anillo' | 'edificio' | 'brillo', THREE.ShaderMaterial>;
  private vivos = new Map<string, Vivo>();
  private reloj = { value: 0 };
  private crece = { value: 1 };
  private tiempo = { value: 0 };
  private abierto = 0;
  /** Poemas que hoy se dibujan como esfera (sus puntos se apagan). */
  readonly activos = new Set<string>();
  ciudades: Ciudad[] = [];
  /** Autor cuyo sector esta abierto. */
  destacado: string | null = null;

  constructor(private autores: Map<string, Autor>, private idiomaDe: Map<string, string>, movil: boolean) {
    this.base = {
      esfera: new THREE.SphereGeometry(1, movil ? 30 : 44, movil ? 20 : 28), luna: new THREE.SphereGeometry(1, 22, 14), cuadro: new THREE.PlaneGeometry(2, 2),
      // aparte del anterior: al desechar una geometria three borra los buferes que comparte con otras
      disco: new THREE.PlaneGeometry(2, 2, 8, 8),
      anillo: new THREE.RingGeometry(1.45, 2.15, movil ? 72 : 120, 1), caja: casita(),
    };
    const luz = { value: crudo(NEBULOSA.ciudad.ventana) }, uL = { value: new THREE.Vector3(0, 1, 0) }, uReloj = this.reloj, uCrece = this.crece, uTiempo = this.tiempo, uCuerpo = { value: crudo('#2c2450') }, uTecho = { value: crudo('#6a5a9a') };
    const luces = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.mat = {
      luna: new THREE.ShaderMaterial({ vertexShader: LUNA_V, fragmentShader: LUNA_F, uniforms: { uReloj, uTiempo } }),
      aire: new THREE.ShaderMaterial({ vertexShader: AIRE_V, fragmentShader: AIRE_F, uniforms: { uReloj }, ...luces }),
      anillo: new THREE.ShaderMaterial({ vertexShader: ANILLO_V, fragmentShader: ANILLO_F, uniforms: { uReloj }, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      edificio: new THREE.ShaderMaterial({ vertexShader: EDIFICIO_V, fragmentShader: EDIFICIO_F, uniforms: { uCuerpo, uTecho, uLuzVentana: luz, uL, uCrece, uAguas: { value: 1 } } }),
      brillo: new THREE.ShaderMaterial({ vertexShader: BRILLO_V, fragmentShader: BRILLO_F, uniforms: { uLuzVentana: luz, uL, uCrece, uRadio: { value: 1 }, uReparto: { value: 0 }, uIsla: { value: 0 }, uCampo: { value: new THREE.Color() }, uTecho, uCuerpo, uTierra: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
    };
  }

  /** Direccion de la luz en un planeta: hacia la estrella de su autor. */
  luz(p: Poema): THREE.Vector3 {
    const l = new THREE.Vector3(...(this.autores.get(p.a)?.xyz ?? [0, 0, 0])).sub(new THREE.Vector3(...p.xyz));
    return l.lengthSq() < 1e-10 ? l.set(0.4, 0.8, 0.3).normalize() : l.normalize();
  }

  /** Planetas que deben verse como esferas. `ahora` en segundos; `deUna` = sin transicion. */
  mostrar(poemas: Poema[], ahora: number, deUna = false) {
    this.activos.clear();
    for (const p of poemas) {
      this.activos.add(p.id);
      const v = this.vivos.get(p.id);
      if (!v) this.vivos.set(p.id, { p, entra: deUna ? -10 : ahora, sale: NUNCA });
      else if (v.sale !== NUNCA) { v.sale = NUNCA; v.entra = deUna ? -10 : ahora; }
    }
    for (const [id, v] of this.vivos) if (!this.activos.has(id)) { if (deUna) this.vivos.delete(id); else if (v.sale === NUNCA) v.sale = ahora; }
    this.revisarFaltan();
    this.armar(deUna);
  }

  /** Por cuadro: adelanta el reloj y quita los planetas que ya terminaron de encogerse. */
  paso(ahora: number, deUna: boolean, tiempo: number): boolean {
    this.tiempo.value = tiempo;
    if (this.armando?.next().done) this.armando = null;
    this.reloj.value = ahora;
    if (this.obra && this.construir(deUna ? Infinity : 4)) this.abierto = ahora;
    this.crece.value = deUna ? 1 : Math.min(1, Math.max(0.001, 1 - (1 - Math.min(1, (ahora - this.abierto) / 0.9)) ** 3));
    let quitar = false, moviendo = this.crece.value < 1;
    // la bruma se va solo cuando el mundo de verdad ya esta dibujado debajo
    for (const [k, m] of this.previos) {
      const u = m.uniforms['uVelo'];
      if (!u.value || !this.mallas.some((x) => x.material === this.mundos.get(k))) continue;
      u.value = deUna ? 0 : Math.max(0, u.value - Math.min(0.05, ahora - this.antes) / 0.6);
      if (u.value) moviendo = true; else quitar = true;
    }
    this.antes = ahora;
    for (const [id, v] of this.vivos) {
      if (ahora - v.sale > TRANSICION) { this.vivos.delete(id); quitar = true; }
      else if (v.sale !== NUNCA || ahora - v.entra < TRANSICION) moviendo = true;
    }
    if (quitar) this.armar();
    return moviendo;
  }

  // Un programa por mundo (0 a 8) y otro, con 10 de mas, para las pocas obras que tienen un rasgo propio.
  private mundos = new Map<number, THREE.ShaderMaterial>();
  private azar?: { value: THREE.Data3DTexture };
  private listos = new Set<number>();
  private antes = 0;
  readonly clave = (p: Poema) => climaDe(p)[0] + (OBRAS[p.id] ? 10 : 0);
  private mundo(k: number) {
    let m = this.mundos.get(k);
    if (!m) this.mundos.set(k, (m = new THREE.ShaderMaterial({ vertexShader: ESFERA_V, fragmentShader: ESFERA_F, uniforms: { uReloj: this.reloj, uTiempo: this.tiempo, uAzar: (this.azar ??= { value: cuboDeAzar() }) }, defines: k > 9 ? { MUNDO: k - 10, OBRA: 1 } : { MUNDO: k } })));
    return m;
  }
  /** Los mundos que ya deberian verse y aun no tienen programa. */
  faltan: number[] = [];
  private revisarFaltan() { this.faltan = [...new Set([...this.vivos.values()].filter((v) => v.sale === NUNCA).map((v) => this.clave(v.p)))].filter((k) => !this.listos.has(k)); }
  muestraMundo(k: number) { return new THREE.Mesh(geometriaInstanciada(this.base.esfera, 0, {}), this.mundo(k)); }
  /** El programa de un mundo quedo listo: va debajo de su version entre bruma, que se desvanece. */
  estrenar(k: number) {
    this.listos.add(k);
    this.revisarFaltan();
    if ([...this.vivos.values()].some((v) => this.clave(v.p) === k)) this.armar();
    else this.previo(k).uniforms['uVelo'].value = 0; // nadie lo vio entre bruma
  }
  private previos = new Map<number, THREE.ShaderMaterial>();
  private previo(k: number) {
    let m = this.previos.get(k);
    if (!m) this.previos.set(k, (m = new THREE.ShaderMaterial({ vertexShader: ESFERA_V, fragmentShader: PREVIO_F, uniforms: { uReloj: this.reloj, uTiempo: this.tiempo, uVelo: { value: 1 }, uMundo: { value: k % 10 } }, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
    return m;
  }

  /** Todos los que estan a la vista empiezan a crecer ahora (cuando los sombreadores quedan listos). */
  nacer(ahora: number) {
    for (const v of this.vivos.values()) if (v.sale === NUNCA) v.entra = ahora;
    this.quitar(this.mallas); // las de antes ya median lo que miden: un cuadro suyo se veria como un destello
    this.armar(ahora < 0);
  }

  /** Una malla vacia por material, con la misma forma que se dibujara: el sombreador depende tambien de ella. */
  muestras(): THREE.Mesh[] {
    const { esfera, luna, cuadro, anillo, caja, disco } = this.base, m = this.mat;
    return ([[esfera, this.previo(0)], [luna, m.luna], [cuadro, m.aire], [anillo, m.anillo], [caja, m.edificio], [disco, m.brillo]] as [THREE.BufferGeometry, THREE.ShaderMaterial][]).map(([g, x]) => new THREE.Mesh(geometriaInstanciada(g, 0, {}), x));
  }

  get hay() {
    return this.vivos.size > 0;
  }

  vidaDe(id: string): [number, number] {
    const v = this.vivos.get(id);
    return v ? [v.entra, v.sale] : [NUNCA, NUNCA];
  }

  private malla(g: THREE.BufferGeometry, m: THREE.ShaderMaterial, orden: number, lista: THREE.Mesh[]) {
    const x = new THREE.Mesh(g, m);
    // lo que no cae en la pantalla no se manda a dibujar: en un celular cada orden cuesta mas que sus pixeles
    x.frustumCulled = lista !== this.deCiudad && acotar(g);
    x.layers.set(1);
    x.renderOrder = orden;
    if (lista === this.deCiudad) this.grupo.add(x);
    lista.push(x);
  }

  private quitar(lista: THREE.Mesh[]) {
    for (const m of lista) { this.grupo.remove(m); m.geometry.dispose(); }
    lista.length = 0;
  }

  /** Lo que nunca cambia de un planeta se calcula una sola vez. */
  private fijos = new Map<string, { radio: number; idioma: number[]; color: number[]; color2: number[]; mundo: number; semilla: number; sol: number[]; eje: number[]; rasgo: number[] }>();
  private fijo(p: Poema) {
    let f = this.fijos.get(p.id);
    if (!f) {
      const sp = semilla(p.id), c = crudo(NEBULOSA.idioma[p.l]), [c1, c2] = coloresDe(p), rasgo = OBRAS[p.id] ?? 0;
      // el abismo, la montana y la rosa quedan a la vista al llegar, arriba y del lado de su estrella; la sierra cruza en diagonal
      const eje = this.vistaDe(p).direccion.clone(), L = this.luz(p), lado = new THREE.Vector3(eje.z, 0, -eje.x).normalize();
      if (rasgo === 4) eje.crossVectors(eje, lado.multiplyScalar(0.8).add(new THREE.Vector3(0, 0.9, 0))).normalize();
      else eje.addScaledVector(lado, 0.42 * Math.sign(lado.dot(L) || 1)).add(new THREE.Vector3(0, 0.34, 0)).normalize();
      f = {
        radio: radioPlaneta(p.n), idioma: [c.r, c.g, c.b], color: [c1.r, c1.g, c1.b], color2: [c2.r, c2.g, c2.b], rasgo: [...eje.toArray(), rasgo], mundo: climaDe(p)[0], semilla: sp, sol: this.autores.get(p.a)?.xyz ?? [0, 0, 0],
        eje: new THREE.Vector3(Math.sin(sp * 6.28) * (0.75 + 0.6 * ((sp * 91) % 1)), 1, Math.cos(sp * 6.28) * (0.75 + 0.6 * ((sp * 91) % 1))).normalize().toArray(),
      };
      this.fijos.set(p.id, f);
    }
    return f;
  }

  /** Se arma una malla por cuadro y al final se cambian todas juntas: hacerlo de una vez se siente al abrir un autor en un celular. */
  private armando: Generator<void> | null = null;
  private armar(deUna = false) {
    this.armando = this.porMallas();
    if (deUna) { while (!this.armando.next().done); this.armando = null; }
  }

  private *porMallas(): Generator<void> {
    const nuevas: THREE.Mesh[] = [], cambiar = () => { this.quitar(this.mallas); this.mallas = nuevas; for (const m of nuevas) this.grupo.add(m); };
    const v = [...this.vivos.values()];
    if (!v.length) return cambiar();
    const datos = (lista: { v: Vivo; k: number }[], solido = true) => {
      const n = lista.length, aCentro = new Float32Array(n * 3), aRadio = new Float32Array(n), aColor = new Float32Array(n * 3), aSemilla = new Float32Array(n), aAro = new Float32Array(n * 4), aSol = new Float32Array(n * 3), aVida = new Float32Array(n * 2), aColor2 = new Float32Array(n * 3), aColor3 = new Float32Array(n * 3), aRasgo = new Float32Array(n * 4), aMundo = new Float32Array(n), aEje = new Float32Array(n * 3);
      lista.forEach(({ v: { p, entra, sale }, k }, i) => {
        const f = this.fijo(p);
        aCentro.set(p.xyz, i * 3);
        aRadio[i] = f.radio * (1 + k * 0.52);
        // los de otro autor se atenuan: no compiten con el sector abierto
        const tenue = !!this.destacado && p.a !== this.destacado;
        // el aire y los anillos llevan el color del idioma; la tierra, el de sus palabras
        aColor.set(solido ? f.color : f.idioma.map((x, c) => (tenue ? 0.4 : 1) * (x * 0.65 + f.color[c] * 0.35)), i * 3);
        aColor2.set(f.color2, i * 3);
        aColor3.set(f.idioma, i * 3);
        aRasgo.set(f.rasgo, i * 4);
        aMundo[i] = f.mundo + (tenue ? 10 : 0);
        aSemilla[i] = (f.semilla + k * 0.37) % 1;
        aSol.set(f.sol, i * 3);
        aVida.set([entra, sale], i * 2);
        aEje.set(f.eje, i * 3);
        aAro.set([...f.eje, p.p?.length ? 1 : 0], i * 4);
      });
      return { aAro: [aAro, 4], aCentro: [aCentro, 3], aRadio: [aRadio, 1], aColor: [aColor, 3], aColor2: [aColor2, 3], aColor3: [aColor3, 3], aRasgo: [aRasgo, 4], aSemilla: [aSemilla, 1], aMundo: [aMundo, 1], aSol: [aSol, 3], aVida: [aVida, 2], aEje: [aEje, 3] } as Record<string, [Float32Array, number]>;
    };
    const solo = (d: Record<string, [Float32Array, number]>, ...k: string[]) => Object.fromEntries(k.map((x) => [x, d[x]]));
    // el programa de una obra tambien sabe pintar los mundos comunes de su tipo: si los dos estan listos, van juntos
    const hay = new Set(v.map((x) => this.clave(x.p))), con = (p: Poema) => { const k = this.clave(p); return k < 10 && hay.has(k + 10) && this.listos.has(k + 10) && this.listos.has(k) && !this.previo(k).uniforms['uVelo'].value && !this.previo(k + 10).uniforms['uVelo'].value ? k + 10 : k; };
    for (const k of new Set(v.map((x) => con(x.p)))) {
      const suyos = v.filter((x) => con(x.p) === k), esferas = () => geometriaInstanciada(this.base.esfera, suyos.length, solo(datos(suyos.map((x) => ({ v: x, k: 0 }))), 'aCentro', 'aRadio', 'aColor', 'aColor2', 'aColor3', 'aRasgo', 'aSemilla', 'aMundo', 'aSol', 'aVida', 'aAro'));
      if (this.listos.has(k)) this.malla(esferas(), this.mundo(k), 0, nuevas);
      if (this.previo(k).uniforms['uVelo'].value) this.malla(esferas(), this.previo(k), 0.5, nuevas);
      yield;
    }
    yield;
    this.malla(geometriaInstanciada(this.base.cuadro, v.length, solo(datos(v.map((x) => ({ v: x, k: 0 })), false), 'aCentro', 'aRadio', 'aColor', 'aSol', 'aVida')), this.mat.aire, 1, nuevas);
    yield;
    const lunas = v.flatMap((x) => Array.from({ length: Math.min(4, x.p.v.filter((id) => this.idiomaDe.get(id) !== x.p.l).length) }, (_, k) => ({ v: x, k })));
    if (lunas.length) {
      const d = datos(lunas.map((x) => ({ v: x.v, k: 0 }))), orbita = new Float32Array(lunas.length * 3);
      lunas.forEach(({ v: { p }, k }, i) => {
        const sp = semilla(p.id + k), anillada = p.p?.length ? 1.1 : 0;
        orbita.set([1.75 + anillada + k * 0.42 + sp * 0.2, sp * 6.28, (0.16 - k * 0.025) * (sp > 0.5 ? 1 : -1)], i * 3);
        const e = new THREE.Vector3((sp - 0.5) * 0.9, 1, (((sp * 17) % 1) - 0.5) * 0.9).normalize();
        d['aEje'][0].set([e.x, e.y, e.z], i * 3);
        // la luna lleva el color del idioma de ese poema cercano
        const otro = p.v.filter((id) => this.idiomaDe.get(id) !== p.l)[k], c = crudo(NEBULOSA.idioma[this.idiomaDe.get(otro) as Poema['l']] ?? '#ffffff');
        d['aColor'][0].set([c.r, c.g, c.b], i * 3);
      });
      this.malla(geometriaInstanciada(this.base.luna, lunas.length, { ...solo(d, 'aCentro', 'aRadio', 'aEje', 'aColor', 'aSol', 'aVida'), aOrbita: [orbita, 3] }), this.mat.luna, 0, nuevas);
      yield;
    }
    // anillos: las obras por partes (cantos, libros) llevan anillos; mas de veinte partes, dos
    const anillos = v.flatMap((x) => (x.p.p?.length ? Array.from({ length: Math.min(2, Math.ceil(x.p.p.length / 20)) }, (_, k) => ({ v: x, k })) : []));
    if (anillos.length) this.malla(geometriaInstanciada(this.base.anillo, anillos.length, solo(datos(anillos, false), 'aCentro', 'aRadio', 'aEje', 'aColor', 'aSemilla', 'aSol', 'aVida')), this.mat.anillo, 3, nuevas);
    yield;
    cambiar();
  }

  /**
   * Ciudades en la superficie del planeta abierto. Cada parte (canto, libro) es una ciudad;
   * en los poemas cortos cada estrofa es un caserio. Se reparten con la espiral de Fibonacci.
   */
  abrir(p: Poema, partes: { nombre: string; lang?: string; versos: number; tipo: TipoCiudad }[], ahora = -10, frente = 0) {
    this.cerrar();
    this.abierto = ahora;
    const R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz), m = partes.length, sp = semilla(p.id), L = this.luz(p);
    const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(sp * 3, sp * 7, sp * 5));
    // si son pocas se reparten en la cara que se ve al llegar, no por todo el planeta
    const capa = Math.min(1, 0.2 + 0.065 * m);
    const dirs = partes.map((_, i) => {
      const y = 1 - ((i + 0.5) / m) * 2 * capa, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(giro);
    });
    if (m) {
      // la primera poblacion (o la del verso que se busco) queda de dia, de frente a la vista con que se llega
      const q = new THREE.Quaternion().setFromUnitVectors(dirs[frente] ?? dirs[0], this.vistaDe(p).direccion.lerp(L, 0.3).normalize());
      dirs.forEach((d) => d.applyQuaternion(q));
    }
    const maxAng = m > 1 ? Math.min(0.5, Math.sqrt((4 * Math.PI * capa) / m) * 0.42) : 0.6;
    this.ciudades = partes.map((x, i) => ({ nombre: x.nombre, lang: x.lang, versos: x.versos, tipo: x.tipo, direccion: dirs[i], extension: Math.min(entre(EXTENSION[x.tipo], x.versos), maxAng) * 0.85 }));
    const total = this.ciudades.reduce((s, c) => s + entre(EDIFICIOS[c.tipo], c.versos), 0), escala = total > 5000 ? 5000 / total : 1;
    const pos: number[] = [], arriba: number[] = [], tam: number[] = [], vent: number[] = [];
    let n0 = Math.floor(sp * 1e6) + 7;
    const azar = () => ((n0 = (n0 * 16807) % 2147483647) / 2147483647);
    const t = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    const brilloP: number[] = [], brilloA: number[] = [], brilloT: number[] = [];
    // el suelo y las casas se levantan por partes, unos milisegundos por cuadro (ver `paso`)
    const obra = function* (this: Planetas): Generator<void> {
    const cultura = culturaDe(p, this.autores.get(p.a)!), reparto = repartoDe(cultura), vieja = reparto === 'vieja', rumbo = reparto === 'escuadra' ? 0 : azar() * 0.6;
    this.mat.edificio.uniforms['uAguas'].value = conAzotea(cultura) ? 0 : 1;
    this.mat.brillo.uniforms['uIsla'].value = climaDe(p)[0] === 1 ? 1 : 0;
    this.mat.brillo.uniforms['uReparto'].value = vieja ? 2 : reparto === 'escuadra' ? 1 : 0;
    const traza: number[] = [], eje = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
    const marco = (v: THREE.Vector3) => { t.crossVectors(Math.abs(v.y) < 0.99 ? Y : X, v).normalize(); b.crossVectors(v, t); };
    const pieza = (v: THREE.Vector3, largo: number, ancho: number, celdas: number, giro: number, tipo: number) => {
      brilloP.push(C.x, C.y, C.z); brilloA.push(v.x, v.y, v.z); brilloT.push(largo * R, ancho * R, celdas, azar()); traza.push(giro, tipo);
    };
    const camino = (u: THREE.Vector3, v: THREE.Vector3, ancho: number) => {
      d.addVectors(u, v).normalize(); eje.subVectors(v, u).normalize(); marco(d);
      const ang = u.angleTo(v);
      pieza(d, Math.tan(ang / 2), ancho, Math.max(3, Math.round(ang / 0.016)), Math.atan2(eje.dot(b), eje.dot(t)), 2);
    };
    // caminos entre poblaciones vecinas: cada una con las dos mas cercanas
    const unidas = new Set<string>();
    this.ciudades.forEach((c, i) => {
      const cerca = this.ciudades.map((o, k) => [o.direccion.dot(c.direccion), k]).filter(([x, k]) => k !== i && x > 0.35).sort((x, y) => y[0] - x[0]).slice(0, 2);
      for (const [, k] of cerca) {
        const id = `${Math.min(i, k)}-${Math.max(i, k)}`;
        if (!unidas.has(id)) { unidas.add(id); camino(c.direccion, this.ciudades[k].direccion, 0.007); }
      }
    });
    yield;
    for (const c of this.ciudades) {
      const n = Math.max(6, Math.round(entre(EDIFICIOS[c.tipo], c.versos) * escala)), ext = c.extension, nb = Math.round(entre(BARRIOS[c.tipo], c.versos)), g0 = azar() * 6.28;
      marco(c.direccion);
      const T = t.clone(), B = b.clone();
      pieza(c.direccion, ext * 1.5, ext * 1.5, 15, azar() * 6.28, 0);
      // el centro y, alrededor, barrios mas chicos; ninguno repite rumbo
      const barrios = Array.from({ length: nb }, (_, k) => {
        const a = g0 + k * 2.4 + azar() * 0.5, lejos = k ? ext * (0.5 + 0.42 * Math.sqrt(k / nb) + 0.1 * azar()) : 0;
        return { v: c.direccion.clone().addScaledVector(T, Math.cos(a) * lejos).addScaledVector(B, Math.sin(a) * lejos).normalize(), radio: k ? ext * (0.2 + 0.14 * azar()) : ext * (nb > 1 ? 0.46 : 0.6), giro: vieja ? azar() * 1.57 : rumbo + (reparto === 'escuadra' ? 0 : k ? (azar() - 0.5) * 0.35 : 0), peso: k ? 0.5 : 1 };
      });
      for (const q of barrios.slice(1)) camino(c.direccion, q.v, 0.006);
      const area = barrios.reduce((s, q) => s + q.radio ** 2, 0), lado = ext / (c.tipo === 'caserío' ? 6 : c.tipo === 'pueblo' ? 8 : 11);
      for (const q of barrios) {
        const celdas = Math.max(2, Math.round((q.radio * 1.1) / lado)), paso = (q.radio * 1.1) / celdas, cg = Math.cos(q.giro), sg = Math.sin(q.giro);
        marco(q.v);
        pieza(q.v, q.radio * 1.1, q.radio * 1.1, celdas, q.giro, q.peso < 1 ? 1.3 : 1);
        // un campanario o una torre en la plaza
        if (q.peso === 1 && c.tipo !== 'caserío') { pos.push(C.x + q.v.x * R * 0.996, C.y + q.v.y * R * 0.996, C.z + q.v.z * R * 0.996); arriba.push(q.v.x, q.v.y, q.v.z); const a = paso * R * 0.3; tam.push(a, ALTURA[c.tipo] * 1.05 * R, a); vent.push(0.9, q.giro); }
        const usadas = new Set<number>();
        for (let k = Math.round((n * q.radio ** 2) / area); k > 0; k--) {
          // una celda de la traza, un edificio; mas juntos hacia el centro
          const rr = azar() ** 0.75 * q.radio * 0.86, a = azar() * Math.PI * 2, i = Math.floor((Math.cos(a) * rr) / paso), j = Math.floor((Math.sin(a) * rr) / paso);
          if (usadas.has(i * 64 + j)) continue;
          usadas.add(i * 64 + j);
          const suelta = vieja ? 0.55 : 0, x = (i + 0.5 + (azar() - 0.5) * suelta) * paso, z = (j + 0.5 + (azar() - 0.5) * suelta) * paso, centro = 1 - Math.min(1, Math.hypot(x, z) / q.radio);
          d.copy(q.v).addScaledVector(t, x * cg - z * sg).addScaledVector(b, x * sg + z * cg).normalize();
          const ancho = paso * R * (0.22 + 0.16 * azar());
          pos.push(C.x + d.x * R * 0.996, C.y + d.y * R * 0.996, C.z + d.z * R * 0.996);
          arriba.push(d.x, d.y, d.z);
          tam.push(ancho, ALTURA[c.tipo] * q.peso * (0.3 + 0.7 * azar()) * (0.3 + 0.9 * centro ** 1.6) * 0.75 * R, paso * R * (0.26 + 0.2 * azar()));
          vent.push(azar(), vieja ? Math.atan2(z, x) + q.giro + (azar() < 0.5 ? 1.57 : 0) + (azar() - 0.5) * 0.5 : q.giro + (azar() < 0.5 ? 1.57 : 0));
        }
        yield;
      }
    }
    // casas del color de su mundo: de dia claras, de noche sombra con ventanas
    const [tono, otro] = coloresDe(p);
    (this.mat.edificio.uniforms['uCuerpo'].value as THREE.Color).copy(tono).multiplyScalar(0.7).lerp(crudo('#c08a5c'), 0.4);
    // techos y muros de la cultura del poema; en un mundo de hielo, nevados: es lo mismo que se ve al bajar
    const autor = this.autores.get(p.a), e = autor && estampaDe(culturaDe(p, autor), epocaDe(autor), this.ciudades[0]?.tipo ?? 'caserío'), nieve = AMBIENTES[climaDe(p)[0]].nieve;
    (this.mat.edificio.uniforms['uTecho'].value as THREE.Color).copy(otro).lerp(crudo('#e8c9a4'), 0.55).multiplyScalar(0.72);
    if (e) {
      (this.mat.edificio.uniforms['uCuerpo'].value as THREE.Color).lerp(crudo(e.muros[0]), 0.55);
      (this.mat.edificio.uniforms['uTecho'].value as THREE.Color).lerp(crudo(e.tejas[0]), 0.7).multiplyScalar(1.15).lerp(crudo('#cfd8ea'), nieve * 0.75);
    }
    (this.mat.brillo.uniforms['uTierra'].value as THREE.Color).copy(tono).multiplyScalar(0.3).lerp(crudo('#24142c'), 0.45);
    (this.mat.brillo.uniforms['uCampo'].value as THREE.Color).copy(crudo('#4f7a48')).lerp(otro, 0.35);
    this.mat.brillo.uniforms['uRadio'].value = R;
    (this.mat.edificio.uniforms['uL'].value as THREE.Vector3).copy(L);
    const f = (a: number[]) => new Float32Array(a);
    this.malla(geometriaInstanciada(this.base.caja, vent.length / 2, { aPos: [f(pos), 3], aArriba: [f(arriba), 3], aTam: [f(tam), 3], aVentanas: [f(vent), 2] }), this.mat.edificio, 0, this.deCiudad);
    this.malla(geometriaInstanciada(this.base.disco, traza.length / 2, { aPos: [f(brilloP), 3], aArriba: [f(brilloA), 3], aTam: [f(brilloT), 4], aForma: [f(traza), 2] }), this.mat.brillo, 1, this.deCiudad);
    };
    if (m) this.obra = obra.call(this);
    if (ahora < 0) this.construir(Infinity);
    return this.ciudades;
  }

  private obra: Generator<void> | null = null;
  /** Adelanta la obra durante `ms`. Devuelve true si termino en esta vuelta. */
  private construir(ms: number): boolean {
    const t0 = performance.now();
    while (this.obra) { if (this.obra.next().done) { this.obra = null; return true; } if (performance.now() - t0 > ms) break; }
    return false;
  }

  /** Desde donde conviene mirar un planeta: con su estrella a un lado, para ver dia, amanecer y noche. */
  vistaDe(p: Poema): { yaw: number; pitch: number; direccion: THREE.Vector3 } {
    const L = this.luz(p), yaw = Math.atan2(L.x, L.z) + (semilla(p.id) > 0.5 ? 0.85 : -0.85), pitch = 0.32;
    return { yaw, pitch, direccion: new THREE.Vector3(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)) };
  }

  cerrar() {
    this.obra = null;
    this.quitar(this.deCiudad);
    this.ciudades = [];
  }

  destruir() {
    this.quitar(this.mallas);
    this.cerrar();
    for (const g of Object.values(this.base)) g.dispose();
    for (const m of [...Object.values(this.mat), ...this.mundos.values(), ...this.previos.values()]) m.dispose();
    this.azar?.value.dispose();
  }
}
