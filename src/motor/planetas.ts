import * as THREE from 'three';
import { NEBULOSA } from './estilos';
import { familiaDe, semilla, TipoCiudad } from './mundos';
import { Autor, Poema, radioPlaneta } from './tipos';

/*
 * Planetas, atmosferas, lunas, anillos y ciudades (nivel de detalle cercano).
 * - Una malla instanciada por cosa: esferas, atmosferas, lunas, anillos, edificios y
 *   resplandor de las ciudades. Seis llamadas de dibujo, sin importar cuantos haya.
 * - Hay seis mundos y cada poema es uno segun sus datos (familiaDe); el color sale de su idioma.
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
float azar3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(azar3(i), azar3(i + vec3(1,0,0)), f.x), mix(azar3(i + vec3(0,1,0)), azar3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(azar3(i + vec3(0,0,1)), azar3(i + vec3(1,0,1)), f.x), mix(azar3(i + vec3(0,1,1)), azar3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float nubes(vec3 p) { return ruido(p) * 0.55 + ruido(p * 2.1 + 7.0) * 0.28 + ruido(p * 4.3 + 19.0) * 0.17; }`;

const ESFERA_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aColor; attribute vec3 aColor2; attribute float aSemilla; attribute float aMundo; attribute vec3 aSol;
varying vec3 vN; varying vec3 vColor; varying vec3 vColor2; varying float vSemilla; varying float vMundo; varying float vTenue; varying vec3 vPos; varying vec3 vL;
${VIDA}
void main() {
  vec3 p = aCentro + position * aRadio * vida();
  vN = normal; vColor = aColor; vColor2 = aColor2; vSemilla = aSemilla; vMundo = mod(aMundo, 10.0); vTenue = aMundo > 9.0 ? 0.42 : 1.0; vPos = p; vL = normalize(aSol - aCentro);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

/** Seis mundos (familiaDe): gigante de gas, cristal, oceano, brasa, desierto y marmol con auroras. */
const ESFERA_F = /* glsl */ `
uniform float uTiempo;
varying vec3 vN; varying vec3 vColor; varying vec3 vColor2; varying float vSemilla; varying float vMundo; varying float vTenue; varying vec3 vPos; varying vec3 vL;
${RUIDO}
vec3 azar33(vec3 p) { return vec3(azar3(p), azar3(p + 31.7), azar3(p + 73.1)); }
// celdas: x = distancia al centro mas cercano, y = al segundo, z = numero de la celda; centro = su lugar
vec3 celdas(vec3 p, out vec3 centro) {
  vec3 i = floor(p), f = fract(p); vec3 r = vec3(9.0, 9.0, 0.0), suya = i; centro = p;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)), o = azar33(i + g) * 0.86 + 0.07;
    float d = length(g + o - f);
    if (d < r.x) { r = vec3(d, r.x, 0.0); centro = i + g + o; suya = i + g; } else if (d < r.y) r.y = d;
  }
  r.z = azar3(suya + 5.0);
  return r;
}
// normal con relieve a partir de una altura (derivadas en pantalla)
vec3 relieve(vec3 n, float h, float k) {
  vec3 a = dFdx(vPos), b = dFdy(vPos), r1 = cross(b, n), r2 = cross(n, a);
  float det = dot(a, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  vec3 m = abs(det) * n - k * length(a) * g;
  return dot(m, m) > 0.0 ? normalize(m) : n;
}
void main() {
  vec3 n = normalize(vN), V = normalize(cameraPosition - vPos), L = vL;
  float s = vSemilla * 61.0, nl0 = dot(n, L), T = uTiempo;
  vec3 hondo = vColor * vColor * 0.34 + vec3(0.02, 0.01, 0.05), crema = mix(vColor, vec3(1.0, 0.97, 0.92), 0.55);
  vec3 base, luz = vec3(0.0), nn = n;
  // detalle: 1 de cerca, 0 cuando el planeta mide pocos pixeles (lo fino se promedia, no chispea)
  float px = length(fwidth(n)), fino = 1.0 - smoothstep(0.03, 0.14, px);
  float brillo = 0.0;
  // Los seis mundos comparten los calculos caros (nubes, ruido, celdas) y cada uno solo pone sus medidas:
  // repetidos en cada rama, el sombreador tardaba seis segundos en compilarse en Windows.
  bool gas = vMundo < 0.5, cristal = vMundo > 0.5 && vMundo < 1.5, mar = vMundo > 1.5 && vMundo < 2.5, brasa = vMundo > 2.5 && vMundo < 3.5, desierto = vMundo > 3.5 && vMundo < 4.5, marmol = vMundo > 4.5;
  float w = 0.0, h = 0.0, g = 0.0, r1 = 0.0, r2 = 0.0, tor = 0.0, lat = 0.0, dl = 0.0, alto = 0.0, k = 0.0;
  vec3 c = n, r = vec3(0.0), q = n, m = n, p = n * 2.0 + s;
  if (gas) {
    vec3 dd = n - normalize(vec3(sin(s) * 0.9, 0.34 * sign(sin(s * 1.7)), cos(s) * 0.9)); dd.y *= 2.0; dl = length(dd);
    tor = exp(-dl * dl * 16.0);
    float giro = tor * 5.0 + T * 0.02;
    q.xz = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * q.xz;
    p = q * vec3(3.4, 7.0, 3.4) + s + vec3(T * 0.03, 0.0, 0.0);
  } else if (mar) p = n * 1.7 + s;
  else if (marmol) p.y += T * 0.012;
  if (gas || mar || brasa || marmol) w = nubes(p);
  if (cristal || desierto) r = celdas(n * (cristal ? 2.7 : 3.1) + s, c);
  lat = n.y + (w - 0.5) * 0.17;
  p = gas ? vec3(lat * 8.0 + s, s, 1.0) : mar ? n * 19.0 + s : desierto ? n * 3.0 + s : vec3(n.x * 4.0, T * 0.15, n.z * 4.0) + s;
  if (!cristal && !brasa) r1 = ruido(p);
  p = gas ? vec3(lat * 23.0, s * 0.7, q.x * 1.6 + 4.0) : vec3(n.x * 17.0, T * 0.4, n.z * 17.0);
  if (gas || marmol) r2 = ruido(p);
  p = mar ? n * 2.3 + s + w * 0.9 : brasa ? n * 2.6 + s + w * 1.2 : desierto ? vec3(n.x * 2.0, n.y * 5.0 + r1 * 3.0, n.z * 2.0) + s : n * 1.8 + s + vec3(w * 3.2, w * 2.1, -w * 2.6);
  if (!gas && !cristal) h = nubes(p);
  float a = T * 0.012; m.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * m.xz;
  p = mar ? m * vec3(2.6, 5.0, 2.6) + s * 2.0 + w * 1.1 : n * 3.4 + s * 1.3 + h;
  if (mar || brasa) g = nubes(p);

  if (gas) {
    // gigante de gas: bandas revueltas y una gran tormenta que gira
    float t = r1 * 0.68 + r2 * 0.32;
    base = mix(hondo * 1.5, vColor * 0.92, smoothstep(0.22, 0.48, t));
    base = mix(base, vColor2, smoothstep(0.46, 0.6, r1) * 0.55);
    base = mix(base, crema, smoothstep(0.56, 0.8, t));
    base = mix(base, mix(vColor2 * 0.8, crema, 0.5 + 0.5 * sin(dl * 34.0 - T * 0.25)), smoothstep(0.32, 0.75, tor) * 0.85);
  } else if (cristal) {
    // cristal: facetas planas que destellan, con luz por las aristas
    nn = normalize(mix(n, normalize(c - s), 0.62 * (0.35 + 0.65 * fino)));
    float arista = mix(0.12, 1.0 - smoothstep(0.0, 0.05 + px * 2.0, r.y - r.x), fino);
    base = mix(mix(hondo * 1.6, vColor2 * 0.85, r.z), vColor, 0.35 + 0.4 * r.z);
    base = mix(base, crema, step(0.8, r.z) * 0.6);
    luz = mix(vColor, vec3(1.0), 0.45) * arista * (0.22 + 0.1 * sin(T * 0.6 + r.z * 20.0));
    brillo = 1.3 * fino;
  } else if (mar) {
    // oceano: mar que refleja su estrella, tierras, hielo en los polos y nubes que pasan
    float tierra = smoothstep(0.5, 0.53, h), nube = smoothstep(0.53, 0.74, g);
    vec3 agua = mix(vColor2 * vColor2 * 0.34 + vec3(0.0, 0.02, 0.07), vColor2 * 0.72, smoothstep(0.34, 0.5, h));
    vec3 suelo = mix(vColor * 0.62, crema, smoothstep(0.55, 0.72, h + (r1 - 0.5) * 0.12));
    base = mix(agua, suelo, tierra);
    base = mix(base, vec3(0.95, 0.97, 1.0), smoothstep(0.76, 0.86, abs(n.y) + (h - 0.5) * 0.4));
    base = mix(base, vec3(0.97, 0.96, 1.0), nube * 0.82);
    alto = h * tierra; k = 2.4 * fino * (1.0 - nube);
    brillo = 0.95 * (1.0 - tierra) * (1.0 - nube);
  } else if (brasa) {
    // brasa: corteza oscura con grietas que laten; se ve encendida de noche
    g = 1.0 - abs(2.0 * g - 1.0);
    float grieta = mix(0.16, smoothstep(0.86, 0.985, g), fino);
    base = mix(hondo * 0.7, vColor * 0.42 + vec3(0.05, 0.03, 0.05), smoothstep(0.35, 0.7, h));
    alto = h - grieta * 0.25; k = 3.2 * fino;
    float late = 0.72 + 0.28 * sin(T * 0.7 + h * 14.0 + s);
    luz = (mix(vColor, vec3(1.0, 0.5, 0.2), 0.45) * grieta + vec3(1.0, 0.9, 0.7) * smoothstep(0.965, 1.0, g) * 0.6 * fino) * late;
    luz += mix(vColor, vec3(1.0, 0.4, 0.15), 0.5) * smoothstep(0.62, 0.95, g) * 0.16;
  } else if (desierto) {
    // desierto: dunas, mesetas y crateres con su borde
    float R0 = 0.16 + 0.3 * r.z * r.z, u = r.x / R0, x = (u - 1.0) * 5.0;
    float crater = u < 1.0 ? u * u * 0.9 - 0.9 : 0.0, borde = exp(-x * x);
    base = mix(hondo * 1.7, vColor * 0.8, smoothstep(0.25, 0.55, h));
    base = mix(base, mix(crema, vColor2, 0.3), smoothstep(0.52, 0.78, h) * 0.85);
    base = mix(base, crema, borde * 0.35) * (1.0 + crater * 0.35);
    alto = h * 0.7 + crater * 0.24 + borde * 0.13; k = 3.6 * fino;
  } else {
    // marmol: tres tintas que se arremolinan despacio, con auroras en los polos
    float v = abs(sin((h + w * 0.6) * 15.0));
    base = mix(hondo * 1.4, vColor * 0.95, smoothstep(0.25, 0.6, h));
    base = mix(base, vColor2, smoothstep(0.45, 0.75, w) * 0.75);
    base = mix(base, crema, (1.0 - smoothstep(0.0, 0.22, v)) * 0.6);
    float x = (abs(n.y) - 0.80 - (r1 - 0.5) * 0.18) * 13.0, aurora = exp(-x * x) * (0.45 + 0.55 * r2);
    luz = mix(vColor2, vec3(0.55, 1.0, 0.8), 0.45) * aurora * 0.95 * (1.0 - smoothstep(-0.1, 0.5, nl0) * 0.75);
  }
  // fuera de las ramas: usa derivadas
  vec3 conRelieve = relieve(n, alto, k);
  if (!cristal) nn = conRelieve;
  float nl = dot(nn, L), dia = smoothstep(-0.14, 0.38, nl0);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  c = mix(base * 0.13 + vec3(0.018, 0.014, 0.045), base * (0.26 + 0.92 * max(nl, 0.0)), dia);
  // la linea del amanecer se calienta y el borde de dia brilla con el aire
  c += vColor * vec3(1.0, 0.6, 0.42) * exp(-pow((nl0 - 0.05) * 5.5, 2.0)) * 0.15;
  c += mix(vColor, vec3(1.0), 0.25) * fres * (0.12 + 0.7 * dia);
  c += vec3(1.0, 0.95, 0.85) * brillo * pow(max(dot(nn, normalize(L + V)), 0.0), 46.0) * dia * 0.75;
  gl_FragColor = vec4((c + luz) * vTenue, 1.0);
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
void main() {
  float r = length(vP);
  if (r < 0.97 || r > 1.7) discard;
  float a = pow(max(0.0, 1.0 - (r - 1.0) / 0.7), 3.2);
  float lado = dot(vP / r, vLv.xy) + vLv.z * 0.35;
  a *= 0.10 + 0.62 * smoothstep(-0.45, 0.9, lado);
  gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.18), a * smoothstep(0.97, 1.01, r));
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
float h(float x) { return fract(sin(x * 127.1 + vSemilla * 311.7) * 43758.5453); }
float linea(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float u = (vR - 1.45) / 0.7, w = fwidth(u);
  // surcos finos que se promedian cuando ya no caben en un pixel
  float d = mix(linea(u * 9.0), 0.5, smoothstep(0.05, 0.16, w)) * 0.6 + mix(linea(u * 46.0), 0.5, smoothstep(0.008, 0.03, w)) * 0.4;
  d = smoothstep(0.22, 0.85, d);
  float hueco = 1.0 - 0.9 * smoothstep(0.03 + w, 0.0, abs(u - 0.62) - 0.012) * (1.0 - smoothstep(0.05, 0.2, w));
  float borde = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.93, u);
  // sombra del planeta sobre el anillo
  float tras = dot(vRel, -vL);
  float sombra = tras > 0.0 ? smoothstep(0.9, 1.06, length(vRel + vL * tras)) : 1.0;
  gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.9), 0.35) * (0.25 + 0.75 * sombra), (0.08 + 0.4 * d) * hueco * borde * (0.35 + 0.65 * sombra));
}`;

const EDIFICIO_V = /* glsl */ `
attribute vec3 aPos; attribute vec3 aArriba; attribute vec3 aTam; attribute vec2 aVentanas;
uniform float uCrece;
varying vec3 vN; varying vec3 vLocal; varying vec3 vTam; varying float vVentanas; varying vec3 vUp;
void main() {
  vec3 up = aArriba;
  vec3 t = normalize(cross(abs(up.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up));
  vec3 b = cross(t, up); // (t, up, b) a derechas: al reves se veian las paredes de adentro
  float cg = cos(aVentanas.y), sg = sin(aVentanas.y); // cada barrio tiene su rumbo
  vec3 t2 = t * cg - b * sg; b = b * cg + t * sg; t = t2;
  vec3 p = aPos + t * position.x * aTam.x + up * position.y * aTam.y * uCrece + b * position.z * aTam.z;
  vN = t * normal.x + up * normal.y + b * normal.z;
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
  bool techo = dot(n, vUp) > 0.5;
  vec2 cara = vec2(abs(vLocal.x) > 0.499 ? vLocal.z : vLocal.x, vLocal.y);
  vec2 q = vec2((cara.x + 0.5) * 3.0, cara.y * max(2.0, floor(vTam.y / vTam.x * 3.0))), f = fract(q);
  float v = step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75) * step(0.45, azar(vec3(floor(q), vVentanas * 97.0)));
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
 * barrio con su propia traza girada (1) y los caminos que los unen (2). Todo se dibuja con luces sueltas.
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
uniform vec3 uLuzVentana; uniform vec3 uTierra; varying vec2 vP; varying float vNoche; varying vec2 vTraza; varying float vPieza;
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
    luz = ambar * (d * d * mix(0.06, 0.2, vNoche) + luces(vP * vTraza.x, 0.7, 0.3) * d * 0.8 * fuerza);
  } else if (vPieza < 1.5) {
    float orilla = r + (nube(vP * 2.6 + 3.0) - 0.5) * 0.55, d = 1.0 - smoothstep(0.55, 0.86, orilla);
    d *= 1.0 - smoothstep(0.88, 1.0, r);
    vec2 q = vP * vTraza.x, g = 0.5 - abs(fract(q) - 0.5), w = max(fwidth(q), vec2(1e-4));
    vec2 l = 1.0 - smoothstep(vec2(0.03), vec2(0.03) + w * 1.2, g);
    float fino = smoothstep(0.35, 0.9, max(w.x, w.y)), calle = mix(max(l.x, l.y), 0.12, fino);
    // faroles sobre las calles: tres por cuadra
    float faroles = max(luces(vec2(q.x * 3.0, q.y + 0.5), 0.0, 0.8) * step(g.y, 0.2), luces(vec2(q.x + 0.5, q.y * 3.0), 0.0, 0.8) * step(g.x, 0.2));
    float mayor = (1.0 - smoothstep(0.05, 0.05 + w.x * 1.5, abs(q.x - 1.0))) * (1.0 - fino * 0.6);
    tapa = d * 0.5;
    suelo = mix(uTierra, uTierra * 1.9 + 0.03, calle * 0.6);
    luz = (ambar * (calle * 0.2 + faroles * 1.5) + blanca * mayor * 0.4) * d * fuerza * (0.6 + 0.7 * (1.0 - r));
  } else {
    float ancho = 1.0 - smoothstep(0.0, 1.0, abs(vP.y)), punta = 1.0 - smoothstep(0.93, 1.0, abs(vP.x));
    tapa = ancho * punta * 0.3;
    luz = ambar * punta * (ancho * ancho * 0.14 + luces(vec2(vP.x * vTraza.x, vP.y * 0.5 + 0.5), 0.15, 0.85) * 0.75) * fuerza;
  }
  if (tapa + luz.r < 0.004) discard;
  gl_FragColor = vec4(suelo * tapa * mix(1.0, 0.45, vNoche) + luz, tapa); // color ya multiplicado: la luz suma
}`;

const EDIFICIOS: Record<TipoCiudad, number> = { caserío: 26, pueblo: 90, ciudad: 200, metrópoli: 380 };
const BARRIOS: Record<TipoCiudad, number> = { caserío: 1, pueblo: 3, ciudad: 6, metrópoli: 10 };
const EXTENSION: Record<TipoCiudad, number> = { caserío: 0.19, pueblo: 0.24, ciudad: 0.32, metrópoli: 0.46 };
const ALTURA: Record<TipoCiudad, number> = { caserío: 0.02, pueblo: 0.034, ciudad: 0.07, metrópoli: 0.13 };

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

/** Segundo color del planeta: vecino del color de su idioma, a un lado u otro del circulo. */
export function segundoColor(p: Poema): THREE.Color {
  const h = { h: 0, s: 0, l: 0 }, s = semilla(p.id + 'c');
  const c = crudo(NEBULOSA.idioma[p.l]);
  c.getHSL(h, THREE.LinearSRGBColorSpace);
  const giro = (s < 0.5 ? -1 : 1) * (0.05 + 0.12 * ((s * 7) % 1));
  // en los mundos de mar el segundo color es el agua
  if (familiaDe(p) === 2) return c.setHSL(0.52 + 0.1 * s, 0.62, 0.36 + 0.1 * ((s * 13) % 1), THREE.LinearSRGBColorSpace);
  return c.setHSL((h.h + giro + 1) % 1, Math.min(0.72, h.s * 0.72), 0.44 + 0.2 * ((s * 13) % 1), THREE.LinearSRGBColorSpace);
}

interface Vivo { p: Poema; entra: number; sale: number }

export class Planetas {
  readonly grupo = new THREE.Group();
  private mallas: THREE.Mesh[] = [];
  private deCiudad: THREE.Mesh[] = [];
  private base: { esfera: THREE.SphereGeometry; cuadro: THREE.PlaneGeometry; disco: THREE.PlaneGeometry; anillo: THREE.RingGeometry; caja: THREE.BoxGeometry; luna: THREE.SphereGeometry };
  private mat: Record<'esfera' | 'luna' | 'aire' | 'anillo' | 'edificio' | 'brillo', THREE.ShaderMaterial>;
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
      esfera: new THREE.SphereGeometry(1, movil ? 30 : 44, movil ? 20 : 28), luna: new THREE.SphereGeometry(1, 12, 8), cuadro: new THREE.PlaneGeometry(2, 2),
      // aparte del anterior: al desechar una geometria three borra los buferes que comparte con otras
      disco: new THREE.PlaneGeometry(2, 2, 8, 8),
      anillo: new THREE.RingGeometry(1.45, 2.15, movil ? 72 : 120, 1), caja: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    };
    const luz = { value: crudo(NEBULOSA.ciudad.ventana) }, uL = { value: new THREE.Vector3(0, 1, 0) }, uReloj = this.reloj, uCrece = this.crece, uTiempo = this.tiempo;
    const luces = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.mat = {
      esfera: new THREE.ShaderMaterial({ vertexShader: ESFERA_V, fragmentShader: ESFERA_F, uniforms: { uReloj, uTiempo } }),
      luna: new THREE.ShaderMaterial({ vertexShader: LUNA_V, fragmentShader: LUNA_F, uniforms: { uReloj, uTiempo } }),
      aire: new THREE.ShaderMaterial({ vertexShader: AIRE_V, fragmentShader: AIRE_F, uniforms: { uReloj }, ...luces }),
      anillo: new THREE.ShaderMaterial({ vertexShader: ANILLO_V, fragmentShader: ANILLO_F, uniforms: { uReloj }, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      edificio: new THREE.ShaderMaterial({ vertexShader: EDIFICIO_V, fragmentShader: EDIFICIO_F, uniforms: { uCuerpo: { value: crudo('#2c2450') }, uTecho: { value: crudo('#6a5a9a') }, uLuzVentana: luz, uL, uCrece } }),
      brillo: new THREE.ShaderMaterial({ vertexShader: BRILLO_V, fragmentShader: BRILLO_F, uniforms: { uLuzVentana: luz, uL, uCrece, uRadio: { value: 1 }, uTierra: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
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
    this.armar();
  }

  /** Por cuadro: adelanta el reloj y quita los planetas que ya terminaron de encogerse. */
  paso(ahora: number, deUna: boolean, tiempo: number): boolean {
    this.tiempo.value = tiempo;
    this.reloj.value = ahora;
    if (this.obra && this.construir(deUna ? Infinity : 4)) this.abierto = ahora;
    this.crece.value = deUna ? 1 : Math.min(1, Math.max(0.001, 1 - (1 - Math.min(1, (ahora - this.abierto) / 0.9)) ** 3));
    let quitar = false, moviendo = this.crece.value < 1;
    for (const [id, v] of this.vivos) {
      if (ahora - v.sale > TRANSICION) { this.vivos.delete(id); quitar = true; }
      else if (v.sale !== NUNCA || ahora - v.entra < TRANSICION) moviendo = true;
    }
    if (quitar) this.armar();
    return moviendo;
  }

  /** Una malla vacia por material, con la misma forma que se dibujara: el sombreador depende tambien de ella. */
  muestras(): THREE.Mesh[] {
    const { esfera, luna, cuadro, anillo, caja, disco } = this.base, m = this.mat;
    return ([[esfera, m.esfera], [luna, m.luna], [cuadro, m.aire], [anillo, m.anillo], [caja, m.edificio], [disco, m.brillo]] as [THREE.BufferGeometry, THREE.ShaderMaterial][]).map(([g, x]) => new THREE.Mesh(geometriaInstanciada(g, 0, {}), x));
  }

  /** Todos los que estan a la vista empiezan a crecer ahora (cuando los sombreadores quedan listos). */
  nacer(ahora: number) {
    for (const v of this.vivos.values()) if (v.sale === NUNCA) v.entra = ahora;
    this.armar();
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
    x.frustumCulled = false;
    x.layers.set(1);
    x.renderOrder = orden;
    this.grupo.add(x);
    lista.push(x);
  }

  private quitar(lista: THREE.Mesh[]) {
    for (const m of lista) { this.grupo.remove(m); m.geometry.dispose(); }
    lista.length = 0;
  }

  /** Lo que nunca cambia de un planeta se calcula una sola vez. */
  private fijos = new Map<string, { radio: number; color: number[]; color2: number[]; mundo: number; semilla: number; sol: number[]; eje: number[] }>();
  private fijo(p: Poema) {
    let f = this.fijos.get(p.id);
    if (!f) {
      const sp = semilla(p.id), c = crudo(NEBULOSA.idioma[p.l]), c2 = segundoColor(p);
      f = {
        radio: radioPlaneta(p.n), color: [c.r, c.g, c.b], color2: [c2.r, c2.g, c2.b], mundo: familiaDe(p), semilla: sp, sol: this.autores.get(p.a)?.xyz ?? [0, 0, 0],
        eje: new THREE.Vector3(Math.sin(sp * 6.28) * (0.75 + 0.6 * ((sp * 91) % 1)), 1, Math.cos(sp * 6.28) * (0.75 + 0.6 * ((sp * 91) % 1))).normalize().toArray(),
      };
      this.fijos.set(p.id, f);
    }
    return f;
  }

  private armar() {
    this.quitar(this.mallas);
    const v = [...this.vivos.values()];
    if (!v.length) return;
    const datos = (lista: { v: Vivo; k: number }[], solido = true) => {
      const n = lista.length, aCentro = new Float32Array(n * 3), aRadio = new Float32Array(n), aColor = new Float32Array(n * 3), aSemilla = new Float32Array(n), aSol = new Float32Array(n * 3), aVida = new Float32Array(n * 2), aColor2 = new Float32Array(n * 3), aMundo = new Float32Array(n), aEje = new Float32Array(n * 3);
      lista.forEach(({ v: { p, entra, sale }, k }, i) => {
        const f = this.fijo(p);
        aCentro.set(p.xyz, i * 3);
        aRadio[i] = f.radio * (1 + k * 0.52);
        // los de otro autor se atenuan: no compiten con el sector abierto
        const tenue = !!this.destacado && p.a !== this.destacado;
        aColor.set(tenue && solido === false ? f.color.map((x) => x * 0.4) : f.color, i * 3);
        aColor2.set(f.color2, i * 3);
        aMundo[i] = f.mundo + (tenue ? 10 : 0);
        aSemilla[i] = (f.semilla + k * 0.37) % 1;
        aSol.set(f.sol, i * 3);
        aVida.set([entra, sale], i * 2);
        aEje.set(f.eje, i * 3);
      });
      return { aCentro: [aCentro, 3], aRadio: [aRadio, 1], aColor: [aColor, 3], aColor2: [aColor2, 3], aSemilla: [aSemilla, 1], aMundo: [aMundo, 1], aSol: [aSol, 3], aVida: [aVida, 2], aEje: [aEje, 3] } as Record<string, [Float32Array, number]>;
    };
    const solo = (d: Record<string, [Float32Array, number]>, ...k: string[]) => Object.fromEntries(k.map((x) => [x, d[x]]));
    const todos = datos(v.map((x) => ({ v: x, k: 0 })));
    this.malla(geometriaInstanciada(this.base.esfera, v.length, solo(todos, 'aCentro', 'aRadio', 'aColor', 'aColor2', 'aSemilla', 'aMundo', 'aSol', 'aVida')), this.mat.esfera, 0, this.mallas);
    this.malla(geometriaInstanciada(this.base.cuadro, v.length, solo(datos(v.map((x) => ({ v: x, k: 0 })), false), 'aCentro', 'aRadio', 'aColor', 'aSol', 'aVida')), this.mat.aire, 1, this.mallas);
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
      this.malla(geometriaInstanciada(this.base.luna, lunas.length, { ...solo(d, 'aCentro', 'aRadio', 'aEje', 'aColor', 'aSol', 'aVida'), aOrbita: [orbita, 3] }), this.mat.luna, 0, this.mallas);
    }
    // anillos: las obras por partes (cantos, libros) llevan anillos; mas de veinte partes, dos
    const anillos = v.flatMap((x) => (x.p.p?.length ? Array.from({ length: Math.min(2, Math.ceil(x.p.p.length / 20)) }, (_, k) => ({ v: x, k })) : []));
    if (anillos.length) this.malla(geometriaInstanciada(this.base.anillo, anillos.length, solo(datos(anillos, false), 'aCentro', 'aRadio', 'aEje', 'aColor', 'aSemilla', 'aSol', 'aVida')), this.mat.anillo, 3, this.mallas);
  }

  /**
   * Ciudades en la superficie del planeta abierto. Cada parte (canto, libro) es una ciudad;
   * en los poemas cortos cada estrofa es un caserio. Se reparten con la espiral de Fibonacci.
   */
  abrir(p: Poema, partes: { nombre: string; lang?: string; versos: number; tipo: TipoCiudad }[], ahora = -10) {
    this.cerrar();
    this.abierto = ahora;
    const R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz), m = partes.length, sp = semilla(p.id), L = this.luz(p);
    const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(sp * 3, sp * 7, sp * 5));
    const dirs = partes.map((_, i) => {
      const y = 1 - ((i + 0.5) / m) * 2, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(giro);
    });
    if (m) {
      // la primera ciudad queda de dia, de frente a la vista con que se llega
      const q = new THREE.Quaternion().setFromUnitVectors(dirs[0], this.vistaDe(p).direccion.lerp(L, 0.3).normalize());
      dirs.forEach((d) => d.applyQuaternion(q));
    }
    const maxAng = m > 1 ? Math.min(0.5, Math.sqrt((4 * Math.PI) / m) * 0.42) : 0.6;
    this.ciudades = partes.map((x, i) => ({ nombre: x.nombre, lang: x.lang, versos: x.versos, tipo: x.tipo, direccion: dirs[i], extension: Math.min(EXTENSION[x.tipo], maxAng) * 0.78 * (0.8 + 0.4 * semilla(p.id + i)) }));
    const total = this.ciudades.reduce((s, c) => s + EDIFICIOS[c.tipo], 0), escala = total > 5000 ? 5000 / total : 1;
    const pos: number[] = [], arriba: number[] = [], tam: number[] = [], vent: number[] = [];
    let n0 = Math.floor(sp * 1e6) + 7;
    const azar = () => ((n0 = (n0 * 16807) % 2147483647) / 2147483647);
    const t = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    const brilloP: number[] = [], brilloA: number[] = [], brilloT: number[] = [];
    // el suelo y las casas se levantan por partes, unos milisegundos por cuadro (ver `paso`)
    const obra = function* (this: Planetas): Generator<void> {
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
      const n = Math.max(6, Math.round(EDIFICIOS[c.tipo] * escala)), ext = c.extension, nb = BARRIOS[c.tipo], g0 = azar() * 6.28;
      marco(c.direccion);
      const T = t.clone(), B = b.clone();
      pieza(c.direccion, ext * 1.5, ext * 1.5, 15, azar() * 6.28, 0);
      // el centro y, alrededor, barrios mas chicos; ninguno repite rumbo
      const barrios = Array.from({ length: nb }, (_, k) => {
        const a = g0 + k * 2.4 + azar() * 0.5, lejos = k ? ext * (0.5 + 0.42 * Math.sqrt(k / nb) + 0.1 * azar()) : 0;
        return { v: c.direccion.clone().addScaledVector(T, Math.cos(a) * lejos).addScaledVector(B, Math.sin(a) * lejos).normalize(), radio: k ? ext * (0.2 + 0.14 * azar()) : ext * (nb > 1 ? 0.46 : 0.6), giro: azar() * 1.57, peso: k ? 0.5 : 1 };
      });
      for (const q of barrios.slice(1)) camino(c.direccion, q.v, 0.006);
      const area = barrios.reduce((s, q) => s + q.radio ** 2, 0), lado = ext / (c.tipo === 'caserío' ? 6 : c.tipo === 'pueblo' ? 8 : 11);
      for (const q of barrios) {
        const celdas = Math.max(2, Math.round((q.radio * 1.1) / lado)), paso = (q.radio * 1.1) / celdas, cg = Math.cos(q.giro), sg = Math.sin(q.giro);
        marco(q.v);
        pieza(q.v, q.radio * 1.1, q.radio * 1.1, celdas, q.giro, 1);
        const usadas = new Set<number>();
        for (let k = Math.round((n * q.radio ** 2) / area); k > 0; k--) {
          // una celda de la traza, un edificio; mas juntos hacia el centro
          const rr = azar() ** 0.75 * q.radio * 0.86, a = azar() * Math.PI * 2, i = Math.floor((Math.cos(a) * rr) / paso), j = Math.floor((Math.sin(a) * rr) / paso);
          if (usadas.has(i * 64 + j)) continue;
          usadas.add(i * 64 + j);
          const x = (i + 0.5) * paso, z = (j + 0.5) * paso, centro = 1 - Math.min(1, Math.hypot(x, z) / q.radio);
          d.copy(q.v).addScaledVector(t, x * cg - z * sg).addScaledVector(b, x * sg + z * cg).normalize();
          const ancho = paso * R * (0.4 + 0.3 * azar());
          pos.push(C.x + d.x * R * 0.996, C.y + d.y * R * 0.996, C.z + d.z * R * 0.996);
          arriba.push(d.x, d.y, d.z);
          tam.push(ancho, ALTURA[c.tipo] * q.peso * (0.3 + 0.7 * azar()) * (0.35 + 1.2 * centro ** 1.6) * R, paso * R * (0.4 + 0.3 * azar()));
          vent.push(azar(), q.giro);
        }
        yield;
      }
    }
    // casas del color de su mundo: de dia claras, de noche sombra con ventanas
    const tono = crudo(NEBULOSA.idioma[p.l]);
    (this.mat.edificio.uniforms['uCuerpo'].value as THREE.Color).copy(tono).multiplyScalar(0.7).lerp(crudo('#c08a5c'), 0.4);
    (this.mat.edificio.uniforms['uTecho'].value as THREE.Color).copy(segundoColor(p)).lerp(crudo('#e8c9a4'), 0.55).multiplyScalar(0.72);
    (this.mat.brillo.uniforms['uTierra'].value as THREE.Color).copy(tono).multiplyScalar(0.3).lerp(crudo('#24142c'), 0.45);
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
    for (const m of Object.values(this.mat)) m.dispose();
  }
}
