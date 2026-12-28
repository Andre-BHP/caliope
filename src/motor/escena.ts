import { Calidad, ESCALA_PX, QUIETO } from './calidad';
import * as THREE from 'three';
import { bvDeAutor, colorEstrella, NEBULOSA } from './estilos';
import { type NombreVersion, versionPedida, VERSIONES, type VersionGalaxia } from './versiones';
import { CiudadVerso } from './ciudad';
import { culturaDe, epocaDe } from './culturas';
import { climaDe, OBRAS, semilla, sorteo, TipoCiudad } from './mundos';
import { Ciudad, coloresDe, crudo, NUNCA, Planetas, TRANSICION } from './planetas';
import { Vida } from './vida';
import { Autor, Galaxia, Poema, radioPlaneta } from './tipos';

/*
 * Escena de la galaxia (Three.js).
 * - Estrellas con halo en una sola textura y titileo en el sombreador: carta iro-013
 *   (iroFactory de RemiH06, MIT; idea de shared/components/shui/bio-particles.js).
 * - Girar arrastrando, con inercia y deriva lenta: carta iro-014 (iroFactory, shared/components/odysseus/sky-3d.js).
 * - Bucle que solo corre si hace falta: carta iro-002 (iroFactory, core/core.js, makeLoop).
 * - Destello de autor: degradado de «Mientras tanto, arriba» (src/motor/dibujo/noche.ts, MIT).
 * - Camino de luz con particulas: carta dis-145 de la baraja.
 * - Niveles de detalle: de lejos cada poema es un punto (una llamada de dibujo para
 *   todos); al acercarse, el punto se vuelve planeta (planetas.ts); en el planeta abierto
 *   aparecen las ciudades, y al bajar a una, la ciudad se abre paso desde el centro (ciudad.ts).
 *   Nada se cambia de golpe: cada paso tiene su mezcla.
 * - Los viajes siguen el camino optimo de van Wijk y Nuij (2003): se aleja lo justo para
 *   ver a donde va y vuelve a acercarse, con velocidad pareja en pantalla.
 */

const reduceMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

const VERT = /* glsl */ `
attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute float aVis; attribute float aLoseta;
uniform float uTime; uniform float uPx; uniform float uTw; uniform float uEscala; uniform float uMax; uniform float uCerca; uniform float uEntra;
varying vec3 vColor; varying float vA; varying float vLoseta; varying vec2 vGiro;
#ifdef CON_ESFERA
attribute vec2 aVida; uniform float uReloj;
#endif
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = max(-mv.z, 1e-4);
  vColor = aColor; vLoseta = aLoseta;
  float g = (fract(aPhase * 1.7) - 0.5) * 1.6; vGiro = vec2(cos(g), sin(g));
  float tw = 1.0 - uTw * (0.28 + 0.28 * sin(uTime * (0.6 + fract(aPhase) * 1.1) + aPhase * 6.283));
  vA = tw * clamp(1.25 - d * 0.018, 0.5, 1.0) * aVis;
#ifdef CON_ESFERA
  // el punto se apaga mientras su planeta crece, y al reves
  float viva = smoothstep(0.0, ${TRANSICION.toFixed(2)}, uReloj - aVida.x) * (1.0 - smoothstep(0.0, ${TRANSICION.toFixed(2)}, uReloj - aVida.y));
  vA *= 1.0 - viva;
#endif
  // nubes y polvo se desvanecen al pasar junto a ellos (y no llenan la pantalla de cuadros enormes)
  if (uCerca > 0.0) vA *= smoothstep(uCerca * 0.25, uCerca, d);
  // al entrar, la galaxia se prende del nucleo a las orillas
  float orilla = min(length(position.xz), 13.0);
  vA *= smoothstep(orilla - 2.5, orilla + 1.5, uEntra * 18.0 - 2.5);
  if (vA < 0.004 || mv.z > 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  gl_PointSize = min(aSize * uPx * uEscala / pow(d, 0.62) * (0.55 + 0.45 * aVis), uMax * uPx);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uTex; uniform float uLosetas; uniform float uOpacidad; uniform float uNucleo;
varying vec3 vColor; varying float vA; varying float vLoseta; varying vec2 vGiro;
void main() {
  vec2 uv = gl_PointCoord;
  if (uLosetas > 1.5) {
    // cuatro siluetas en una textura: esfera, con anillo, cristal y con luna
    uv = mat2(vGiro.x, -vGiro.y, vGiro.y, vGiro.x) * (uv - 0.5) * 1.02 + 0.5;
    if (uv.x < 0.01 || uv.y < 0.01 || uv.x > 0.99 || uv.y > 0.99) discard;
    uv = (vec2(mod(vLoseta, 2.0), floor(vLoseta / 2.0)) + uv) * 0.5;
  }
  vec4 t = texture2D(uTex, uv);
  float a = t.a * vA * uOpacidad;
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vColor, vec3(1.0), t.r * uNucleo), a);
}`;

/**
 * El disco de la galaxia, pintado de antemano (herramientas/disco.py): a la izquierda la luz de los brazos, a la derecha el polvo oscuro.
 * Se dibuja dos veces: la luz detras de las estrellas y el polvo encima, un poco mas arriba, para que tape y de hondura.
 */
const DISCO_V = /* glsl */ `
varying vec2 vUv; varying float vD; varying vec3 vP;
void main() { vUv = vec2(uv.x, 1.0 - uv.y); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DISCO_F = /* glsl */ `
uniform sampler2D uTex; uniform float uK; uniform float uPolvo; uniform vec4 uFuerza; uniform vec3 uGas; uniform vec3 uSombra;
varying vec2 vUv; varying float vD; varying vec3 vP;
vec4 hoja(vec2 q, float lado) { return texture2D(uTex, vec2(clamp(q.x, 0.001, 0.999) * 0.5 + lado, q.y)); }
void main() {
  // de cerca se deshace: la pintura no alcanza para verla desde adentro
  float cerca = smoothstep(2.0, 15.0, vD), r = length(vUv - 0.5) * 26.0;
  float k = cerca * smoothstep(r - 3.0, r + 3.0, uK * 19.0 - 3.0);
  if (k < 0.004) discard;
  // el disco tiene grueso: el gas flota arriba del plano y se corre con la mirada
  vec3 v = normalize(cameraPosition - vP);
  vec2 corre = v.xz / (abs(v.y) + 0.22) * sign(v.y) / 26.0;
  float polvo = hoja(vUv, 0.5).r * k;
  if (uPolvo > 0.5) {
    float gas = hoja(vUv + corre * 0.42, 0.5).g * k;
    gl_FragColor = vec4(uSombra * polvo * 0.6 + uGas * gas * uFuerza.z, polvo * uFuerza.y);
  } else gl_FragColor = vec4(hoja(vUv - corre * 0.16, 0.0).rgb * k * uFuerza.x, polvo * 0.5);
}`;

/** Ultima pasada al entrar o salir de una ciudad: la ciudad se abre desde el centro, como al cruzar nubes. */
const PASO_F = /* glsl */ `
uniform sampler2D uTex; uniform float uK; uniform float uAspecto; uniform vec2 uCentro; uniform vec3 uNiebla; uniform float uNube; uniform float uViento;
varying vec2 vUv;
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = (vUv - uCentro) * vec2(uAspecto, 1.0);
  float r = length(p) / length(vec2(uAspecto, 1.0) * 0.62) + (ruido(p * 3.0 + 4.0) * 0.65 + ruido(p * 8.0) * 0.35 - 0.5) * 0.42;
  float a = uK > 0.0 ? smoothstep(r - 0.34, r + 0.3, uK * 1.9 - 0.4) : 0.0;
  vec3 c = texture2D(uTex, vUv).rgb;
  // en el borde de la abertura queda la niebla violeta de la atmosfera
  c = mix(c, uNiebla, (1.0 - a) * 0.75);
  // mientras la ciudad se arma, la bajada cruza nubes que corren hacia afuera
  float n = 0.0;
  if (uNube > 0.0) for (int i = 0; i < 3; i++) {
    float v = uViento * 0.42 + float(i) / 3.0, f = fract(v); vec2 q = p * mix(11.0, 2.4, f) + float(i) * 17.0 + floor(v) * 5.3;
    n += (ruido(q) * 0.66 + ruido(q * 2.3 + 3.0) * 0.34) * (1.0 - abs(2.0 * f - 1.0)) * 0.667;
  }
  float m = uNube * smoothstep(0.62 - uNube * 0.92, 1.0 - uNube * 0.68, n);
  gl_FragColor = vec4(mix(mix(uNiebla * 0.7, vec3(0.7, 0.68, 0.82), smoothstep(0.3, 0.85, n)), c, a), a + (1.0 - a) * m);
}`;

function lienzo(tam: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  return [c, c.getContext('2d')!];
}

function textura(c: HTMLCanvasElement): THREE.Texture {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.premultiplyAlpha = false;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Pinta pixel por pixel: f devuelve [nucleo blanco, alfa] con x, y en -1..1. */
function* pintar(tam: number, f: (x: number, y: number, d: number) => [number, number], destino?: { g: CanvasRenderingContext2D; x: number; y: number }): Generator<void, HTMLCanvasElement | null> {
  const [c, g] = destino ? [null, destino.g] : lienzo(tam);
  const img = g.createImageData(tam, tam);
  for (let y = 0; y < tam; y++) {
    if (y % 4 === 3) yield;
    for (let x = 0; x < tam; x++) {
      const u = ((x + 0.5) / tam) * 2 - 1, v = ((y + 0.5) / tam) * 2 - 1, [r, a] = f(u, v, Math.hypot(u, v)), i = (y * tam + x) * 4;
      img.data[i] = Math.max(0, Math.min(1, r)) * 255;
      img.data[i + 3] = Math.max(0, Math.min(1, a)) * 255;
    }
  }
  g.putImageData(img, destino?.x ?? 0, destino?.y ?? 0);
  return c;
}

/** Corre de una vez lo que en el arranque va por tandas. */
function deGolpe<T>(g: Generator<void, T>): T {
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

const halo = (d: number) => (d >= 1 ? 0 : d < 0.14 ? 1 : d < 0.4 ? 0.8 - (d - 0.14) * 1.9 : Math.max(0, 0.3 * (1 - d) ** 2));

/** Halo de iro-013: degradado radial pintado una vez. Canal R = nucleo blanco. */
function* texturaHalo(): Generator<void, THREE.Texture> {
  return textura((yield* pintar(64, (_x, _y, d) => [1 - d / 0.16, halo(d)]))!);
}

/** Siluetas de planeta para verlos de lejos: esfera iluminada, con anillo, cristal y con luna. */
function* texturaPlanetas(): Generator<void, THREE.Texture> {
  const [c, g] = lienzo(256);
  const paso = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const esfera = (x: number, y: number, R: number): [number, number] => {
    const d = Math.hypot(x, y), dentro = 1 - paso(R - 0.03, R + 0.03, d), luz = paso(-0.9, 0.9, (-x * 0.7 - y * 0.7) / R);
    return [dentro * luz * luz * 0.75, Math.max(dentro * (0.34 + 0.66 * luz), 0.34 * Math.max(0, 1 - d) ** 2.2)];
  };
  yield* pintar(128, (x, y) => esfera(x, y, 0.34), { g, x: 0, y: 0 });
  yield* pintar(128, (x, y) => {
    const [r, a] = esfera(x, y, 0.32), e = Math.hypot(x, y * 3.3), anillo = paso(0.5, 0.56, e) * (1 - paso(0.84, 0.92, e)) * (Math.abs(e - 0.7) < 0.025 ? 0.35 : 1);
    const delante = y > 0 || Math.hypot(x, y) > 0.32 ? 1 : 0;
    return [Math.max(r * (1 - anillo * delante), 0.35 * anillo * delante), Math.max(a, anillo * delante * 0.8)];
  }, { g, x: 128, y: 0 });
  yield* pintar(128, (x, y, d) => {
    const rayo = (u: number, v: number) => Math.max(0, 1 - Math.abs(u) * 26) * Math.max(0, 1 - Math.abs(v) * 1.05) ** 1.5, m = Math.max(Math.abs(x * 0.87 + y * 0.5), Math.abs(y), Math.abs(x * 0.87 - y * 0.5)), dentro = 1 - paso(0.27, 0.31, m);
    const cara = 0.45 + 0.55 * (Math.sin(Math.floor(((Math.atan2(y, x) + Math.PI) / Math.PI) * 3) * 2.4) * 0.5 + 0.5);
    return [Math.max(dentro * cara * 0.7, rayo(x, y) + rayo(y, x)), Math.max(dentro * (0.45 + 0.5 * cara), (rayo(x, y) + rayo(y, x)) * 0.8, 0.32 * Math.max(0, 1 - d) ** 2.2)];
  }, { g, x: 0, y: 128 });
  yield* pintar(128, (x, y) => {
    const [r, a] = esfera(x + 0.08, y - 0.05, 0.3), l = 1 - paso(0.07, 0.11, Math.hypot(x - 0.56, y + 0.36));
    return [Math.max(r, l * 0.8), Math.max(a, l * 0.95)];
  }, { g, x: 128, y: 128 });
  return textura(c);
}
/** Galaxias del fondo: de tres cuartos, de canto y una nebulosa redonda. */
function* texturaGalaxias(): Generator<void, THREE.Texture> {
  const [c, g] = lienzo(256);
  yield* pintar(128, (x, y) => {
    const v = y * 2.3 + x * 0.5, r = Math.hypot(x, v), a = Math.atan2(v, x), brazo = 0.5 + 0.5 * Math.cos(2 * a - r * 9);
    return [Math.exp(-r * 9), Math.exp(-r * 11) + Math.max(0, 1 - r) ** 1.4 * Math.exp(-r * 2.6) * (0.12 + 0.6 * brazo ** 2)];
  }, { g, x: 0, y: 0 });
  yield* pintar(128, (x, y) => {
    const r = Math.hypot(x, y * 9), polvo = 1 - 0.7 * Math.exp(-((y * 34) ** 2)) * Math.exp(-((x * 2.2) ** 2));
    return [Math.exp(-Math.hypot(x * 9, y * 13)), (Math.max(0, 1 - r) ** 1.6 * 0.7 + Math.exp(-Math.hypot(x * 7, y * 11)) * 0.7) * polvo];
  }, { g, x: 128, y: 0 });
  yield* pintar(128, (x, y) => { const r = Math.hypot(x * 1.2, y * 1.7); return [Math.exp(-r * 10), Math.exp(-r * 6) * Math.max(0, 1 - r)]; }, { g, x: 0, y: 128 });
  return textura(c);
}

/** Que silueta le toca de lejos a cada tema (TEMAS); las obras por partes llevan anillo. */
const LOSETA = [0, 0, 3, 0, 0, 0, 2, 0, 3];

/** Destello de autor: paradas del degradado de Arriba, mas dos rayos finos. */
function* texturaDestello(): Generator<void, THREE.Texture> {
  const paradas: [number, number][] = [[0, 1], [0.14, 1], [0.2, 0.5], [0.4, 0.13], [1, 0]];
  const alfa = (d: number) => {
    for (let k = 1; k < paradas.length; k++)
      if (d <= paradas[k][0]) { const [d0, a0] = paradas[k - 1], [d1, a1] = paradas[k]; return a0 + ((a1 - a0) * (d - d0)) / (d1 - d0); }
    return 0;
  };
  const [c, g] = lienzo(256);
  // punto brillante con halo suave; la otra lleva ademas cuatro rayos muy finos
  const punto = (d: number) => alfa(d * 1.5) * 0.95;
  yield* pintar(128, (_x, _y, d) => [1 - d / 0.15, punto(d)], { g, x: 0, y: 0 });
  yield* pintar(128, (x, y, d) => {
    const rayo = Math.max(0, 1 - Math.abs(x) * 34) * Math.max(0, 1 - Math.abs(y)) ** 2.4 + Math.max(0, 1 - Math.abs(y) * 34) * Math.max(0, 1 - Math.abs(x)) ** 2.4;
    return [1 - d / 0.17, punto(d) + rayo * 0.42];
  }, { g, x: 128, y: 0 });
  return textura(c);
}

/** Nube gaussiana, sin nucleo blanco; `grumo` le quita lo redondo. */
function* texturaNube(grumo = 0): Generator<void, THREE.Texture> {
  return textura((yield* pintar(128, (x, y, d) => {
  const n = grumo ? (Math.sin(x * 5.1 + Math.sin(y * 4.3) * 1.7) + Math.sin(y * 6.7 + Math.sin(x * 3.9 + 1) * 1.9) + Math.sin((x + y) * 9.1 + 2)) / 3 : 0;
  return [0, d >= 1 ? 0 : Math.exp(-d * d * 4.2) * (1 - d) * (1 + n * grumo)];
  }))!);
}

/** Arbol de expansion minima (Prim) sobre puntos 3D: pares de indices. */
function arbolMinimo(pts: [number, number, number][]): [number, number][] {
  const n = pts.length, dentro = new Array(n).fill(false), mejor = new Array(n).fill(Infinity), padre = new Array(n).fill(-1), res: [number, number][] = [];
  if (n < 2) return res;
  mejor[0] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!dentro[i] && (u < 0 || mejor[i] < mejor[u])) u = i;
    dentro[u] = true;
    if (padre[u] >= 0) res.push([padre[u], u]);
    for (let v = 0; v < n; v++) {
      if (dentro[v]) continue;
      const d = (pts[u][0] - pts[v][0]) ** 2 + (pts[u][1] - pts[v][1]) ** 2 + (pts[u][2] - pts[v][2]) ** 2;
      if (d < mejor[v]) { mejor[v] = d; padre[v] = u; }
    }
  }
  return res;
}

interface Capa {
  puntos: THREE.Points;
  opacidad: number;
  max: number; // tamano maximo en pantalla, con toda la calidad
  difusa: boolean; // nubes y polvo: se aplacan de cerca, para que el disco visto de canto no se queme
  u: Record<string, THREE.IUniform>;
}

interface Punto { xyz: ArrayLike<number>; c: THREE.Color | [number, number, number]; tam: number; fase: number; loseta?: number }

/** Lo que se toco o se senalo en la pantalla. */
export type Blanco = { tipo: 'poema'; poema: Poema } | { tipo: 'autor'; autor: Autor } | { tipo: 'ciudad'; indice: number } | { tipo: 'estrella'; indice: number };

/** Etiqueta sobre la escena. `radio`: tamano en el mundo de lo que nombra (el texto queda fuera de su disco). */
/** Nombres y letreros en la lengua que se lee (los da src/app/lengua.ts). */
export interface Rotulos {
  letrero(a: Autor): string;
  titulo(p: Poema): string;
  langTitulo(p: Poema): string;
  tr(es: string, en: string): string;
}

export interface DatoEtiqueta {
  texto: string;
  clase: string;
  xyz: [number, number, number];
  peso: number;
  radio?: number;
  normal?: THREE.Vector3; // si esta en una superficie: se oculta del lado de atras
  lang?: string;
}

interface Etiqueta {
  el: HTMLElement | null; // se crea la primera vez que el nombre se ve
  texto: string;
  clases: string;
  lang?: string;
  pos: THREE.Vector3;
  peso: number;
  ancho: number;
  alto: number;
  radio: number;
  clase: string;
  normal?: THREE.Vector3;
  ultimo: string;
  x: number; // donde esta escrito en la pantalla
  y: number;
  dx: number; // del centro de lo que nombra a la esquina del nombre
  dy: number;
  lado: number; // ultimo lugar que uso (0 derecha, 1 izquierda, 2 abajo, 3 arriba); -1 oculta
  propia: number; // de que sector o planeta es (para el nivel)
}

/** Distancias de camara con la galaxia entera a la vista. */
const LEJOS = { escritorio: 23, movil: 44 };
// en el celular la galaxia se ve mas desde arriba: llena mejor una pantalla alta
const PITCH_GALAXIA = typeof innerWidth === 'number' && innerWidth < 760 ? 0.74 : 0.72;

type Caja = [number, number, number, number];
const chocan = (a: Caja, b: Caja) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];

/** Camino optimo de camara (van Wijk y Nuij): devuelve largo y, para s en 0..1, avance (0..1) y distancia. */
function vuelo(w0: number, w1: number, D: number) {
  const rho = 1.3, r2 = rho * rho;
  if (D < 1e-5) { const k = Math.log(w1 / w0); return { S: Math.abs(k) / rho, en: (s: number): [number, number] => [s, w0 * Math.exp(k * s)] }; }
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * D * D) / (2 * w0 * r2 * D), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * D * D) / (2 * w1 * r2 * D);
  const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1), S = (r1 - r0) / rho;
  return {
    S: Math.abs(S),
    en: (s: number): [number, number] => {
      const x = rho * s * S + r0;
      return [Math.max(0, Math.min(1, (w0 / (r2 * D)) * (Math.cosh(r0) * Math.tanh(x) - Math.sinh(r0)))), (w0 * Math.cosh(r0)) / Math.cosh(x)];
    },
  };
}
const suave = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // el giro mas corto

/** Letras que no trae la latina de la pagina: cada una vive en su archivo y se baja al verse. */
const OTRA_LETRA = /[\u0259\u0370-\u1cff\u1f00-\u1fff\u3040-\u30ff\uac00-\ud7af]/;
const SOLO_HAN = /^[\u3000-\u303f\u3400-\u9fff\uff00-\uffef\u{20000}-\u{2ffff}…]+$/u;

/** Cede el hilo: lo que la persona haga entra antes que el paso siguiente. */
const respiro = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

type Contexto = { canvas?: HTMLCanvasElement; context?: WebGL2RenderingContext };
const DE_CONTEXTO = { antialias: true, alpha: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' as const };
/** Las que Three pide al nacer. */
const EXTENSIONES = ['EXT_color_buffer_float', 'WEBGL_clip_cull_distance', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'WEBGL_multisampled_render_to_texture', 'WEBGL_render_shared_exponent', 'KHR_parallel_shader_compile', 'EXT_texture_filter_anisotropic'];

/** Cuanto se mece la mirada (radianes, a cada lado) ante un planeta abierto. */
const VAIVEN = 0.16;

export class Escena {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(48, 1, 0.05, 300);
  private capas: Capa[] = [];
  private movil = typeof innerWidth === 'number' && innerWidth < 760;
  private yaw = 0.7;
  private pitch = PITCH_GALAXIA;
  /** Desde donde se ve la galaxia entera: en una ventana angosta o cuadrada hay que alejarse mas. */
  private lejos() {
    const a = typeof innerWidth === 'number' ? innerWidth / innerHeight : 1.6;
    return this.movil && a < 1 ? LEJOS.movil : LEJOS.escritorio * Math.min(1.47, Math.max(innerHeight <= 500 ? 1.14 : 1, 1.3 / a));
  }
  private dist = this.lejos();
  private lejosDe = this.dist;
  private centro = new THREE.Vector3();
  /** A donde va la camara cuando la mueve quien mira (rueda, pellizco, teclas): se alcanza suave. */
  private meta = { dist: this.dist, centro: new THREE.Vector3() };
  private giro = { yaw: 0, pitch: 0 }; // inercia al soltar
  private viaje: { c0: THREE.Vector3; c1: THREE.Vector3; ruta: ReturnType<typeof vuelo>; t0: number; dur: number; p0: number; p1: number; y0: number; dy: number } | null = null;
  private ancho = 1;
  private alto = 1;
  private px = 1;
  private raf = 0;
  private visible = true;
  private t0 = performance.now();
  private quieto: boolean;
  private desplazar: [number, number] = [0, 0]; // actual
  private desplazarMeta: [number, number] = [0, 0];
  private camino: { puntos: THREE.Points; tabla: Float32Array; azar: Float32Array } | null = null;
  private lineaCamino: THREE.Line | null = null;
  private seleccion: Capa | null = null;
  private etiquetas: Etiqueta[] = [];
  private tmp = new THREE.Vector3();
  private posPoema = new Map<string, THREE.Vector3>();
  private posAutor = new Map<string, THREE.Vector3>();
  private capaPoemas!: Capa;
  private capaAutores!: Capa;
  private capaNube!: { capa: Capa; idioma: string[] };
  private quietoHasta = 0;
  private limpieza: (() => void)[] = [];
  private planetas!: Planetas;
  private vida: Vida | null = null;
  private ciudad: CiudadVerso | null = null; // se construye una vez, en un rato libre
  private dentro = false; // se esta en la ciudad
  private paso = { k: 0, meta: 0, t: 0 }; // apertura de la ciudad: 0 planeta, 1 ciudad
  private lienzoCiudad: THREE.WebGLRenderTarget | null = null;
  private escenaPaso: { scene: THREE.Scene; mat: THREE.ShaderMaterial; camara: THREE.OrthographicCamera } | null = null;
  private sectorFijo: string | null = null;
  private planetaAbierto: Poema | null = null;
  private sectoresActivos = '';
  private visIdioma: Float32Array;
  private etiquetasApp: DatoEtiqueta[] = [];
  private etiquetasCerca: DatoEtiqueta[] = [];
  /** Rueda del raton o flechas dentro de la ciudad: avanzar o retroceder un verso. */
  alAvanzar: (d: number) => void = () => {};
  /** Lo llama la escena al tocar (sin arrastrar) y al pasar el puntero. */
  alTocar: (b: Blanco | null) => void = () => {};
  alPasar: (b: Blanco | null, x: number, y: number) => void = () => {};
  /** Navegar solo con el acercamiento: se llego a un planeta, a una ciudad, o se salio de ellos. */
  alAcercar: (b: Blanco) => void = () => {};
  alAlejar: (de: 'ciudad' | 'planeta' | 'sector') => void = () => {};
  /** El aparato se quedo sin grafica y no la recupero. */
  alPerderse: () => void = () => {};

  constructor(private host: HTMLElement, private capaEtiquetas: HTMLElement, private datos: Galaxia, private rotulos: Rotulos, private opciones: { quieto?: boolean; vistos?: () => readonly string[]; cerca?: string | null }, contexto: Contexto = {}) {
    this.quieto = !!opciones.quieto;
    document.documentElement.dataset['galaxia'] = this.version.nombre;
    try { if (!this.sinMovimiento && !sessionStorage.getItem('entrada')) { this.entraEn = 0; this.uEntra.value = 0; sessionStorage.setItem('entrada', '1'); } } catch { /* sin memoria: entra encendida */ }
    this.porId = new Map(datos.poemas.map((p) => [p.id, p]));
    this.visIdioma = new Float32Array(datos.poemas.length).fill(1);
    this.renderer = new THREE.WebGLRenderer({ ...contexto, ...DE_CONTEXTO });
    // leer el registro de cada sombreador detiene la pagina (hasta segundos en un celular lento); para depurar: ?sombreadores
    this.renderer.debug.checkShaderErrors = location.search.includes('sombreadores');
    this.renderer.setClearColor(0x000000, 0);
    // los sombreadores ya escriben sRGB; con la salida igual en pantalla y en textura, la ciudad se compila una vez y no dos
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.autoClear = false;
    host.appendChild(this.renderer.domElement);
    // un celular con poca memoria puede quitarle la grafica a la pagina: si no la devuelve pronto, se lee sin ella
    let espera = 0;
    this.renderer.domElement.addEventListener('webglcontextlost', () => { espera = window.setTimeout(() => { if (!this.muerta) this.alPerderse(); }, 4000); });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => clearTimeout(espera));
    for (const p of datos.poemas) this.posPoema.set(p.id, new THREE.Vector3(...p.xyz));
    for (const a of datos.autores) this.posAutor.set(a.id, new THREE.Vector3(...a.xyz));
    this.empezarCerca();
  }

  /** Crea la escena por pasos cortos, dejando respirar a la pagina entre uno y otro. */
  static async crear(...x: ConstructorParameters<typeof Escena>): Promise<Escena> {
    await respiro();
    // pedir el contexto y sus extensiones es un viaje a la tarjeta por cada uno: se hacen aparte y Three los encuentra listos
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', DE_CONTEXTO) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('sin webgl2');
    for (const n of EXTENSIONES) { await respiro(); gl.getExtension(n); }
    await respiro();
    const e = new Escena(x[0], x[1], x[2], x[3], x[4], { canvas, context: gl });
    await respiro();
    let t0 = performance.now();
    for (const parar of e.construir()) if (parar || performance.now() - t0 > 10) { await respiro(); t0 = performance.now(); }
    for (const a of e.datos.autores) {
      e.medirTexto(e.rotulos.letrero(a), 'etiqueta de-autor' + (a.n >= 25 ? ' grande' : ''));
      if (performance.now() - t0 > 10) { await respiro(); t0 = performance.now(); }
    }
    await respiro();
    e.aplicarCalidad();
    await respiro();
    await e.compilar(e.scene, e.camara);
    // primera vuelta capa por capa: subir todo a la tarjeta en un solo cuadro detenia la pagina
    const capas = e.scene.children.filter((c) => c.visible), nubes = e.porAparecer.map((c) => c.puntos as THREE.Object3D);
    capas.forEach((c) => (c.visible = false));
    for (const c of e.porAparecer) { await respiro(); e.renderer.initTexture(c.u['uTex'].value); }
    for (const c of [...capas, ...nubes]) {
      await respiro();
      // preguntarle al sombreador por sus variables espera a la tarjeta: en su propio paso
      const m = (c as THREE.Mesh).material as THREE.Material | undefined;
      if (m) { (e.renderer.properties.get(m) as { currentProgram?: { getUniforms(): void } }).currentProgram?.getUniforms(); await respiro(); }
      c.visible = true; e.renderer.render(e.scene, e.camara); e.renderer.clear(); c.visible = false;
    }
    capas.forEach((c) => (c.visible = true));
    await respiro();
    e.empezar();
    return e;
  }

  private empezar() {
    this.empezada = true;
    this.controles();
    let primera = true;
    const ro = new ResizeObserver(() => { if (primera) primera = false; else this.medir(); });
    ro.observe(this.host);
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.arrancar(); });
    io.observe(this.host);
    const alCambiar = () => this.arrancar();
    document.addEventListener('visibilitychange', alCambiar);
    reduceMotion?.addEventListener('change', alCambiar);
    this.limpieza.push(() => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', alCambiar); reduceMotion?.removeEventListener('change', alCambiar); });
    this.arrancar();
    const toque = () => { this.ultimoToque = performance.now(); };
    for (const t of ['keydown', 'pointerdown'] as const) { addEventListener(t, toque, { capture: true, passive: true }); this.limpieza.push(() => removeEventListener(t, toque, { capture: true })); }
    // los sombreadores de planetas y ciudades se compilan en ratos libres, no al acercarse
    const t = setTimeout(() => this.precompilar(), 900);
    this.limpieza.push(() => clearTimeout(t));
  }

  private muerta = false;
  private ocio(f: () => void, timeout = 2500) {
    const pedir = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (pedir) pedir(f, { timeout }); else setTimeout(f, 60);
  }

  private get sinMovimiento() {
    return !!reduceMotion?.matches || this.quieto || this.calidad.nivel === QUIETO;
  }

  private ahora() {
    return (performance.now() - this.t0) / 1000;
  }

  private precompilada = false;
  private async precompilar() {
    if (this.precompilada || !this.raf && document.hidden) return;
    this.precompilada = true;
    document.fonts.addEventListener('loadingdone', this.volverAMedir);
    this.limpieza.push(() => document.fonts.removeEventListener('loadingdone', this.volverAMedir));
    this.traerDisco();
    this.calentarLetras();
    this.medirDeAntemano();
    await this.calma();
    // la ciudad no espera a los planetas: cada sombreador se compila en su hilo
    const planetas = this.alistarPlanetas();
    await this.calma();
    await respiro();
    await this.alistarCiudad();
    await planetas;
    // los demas mundos; al final, las obras que tienen un rasgo propio
    for (const g of [[0, 1, 2, 3, 4, 5, 6, 7, 8], [...new Set(this.datos.poemas.filter((p) => OBRAS[p.id]).map((p) => this.planetas.clave(p)))]]) {
      await this.calma();
      await this.alistarMundos(g);
    }
  }

  /** Espera a que nadie este tecleando ni tocando: compilar sombreadores retrasa la respuesta. Si hacen falta ya, se piden por su lado. */
  private ultimoToque = -1e9;
  private async calma() {
    while (!this.muerta && performance.now() - this.ultimoToque < 1500) await new Promise((r) => setTimeout(r, 300));
  }

  /**
   * Compila sin detener la pagina. Nada se dibuja con un sombreador a medio compilar: pedirle sus
   * uniformes antes de tiempo congela el hilo hasta que termine (2 a 4 s en un celular lento).
   */
  private compilar(s: THREE.Scene, c: THREE.Camera, enTandas = false, rt: THREE.WebGLRenderTarget | null = null) {
    return this.pedirSombreadores(s, c, enTandas, rt).then(async () => {
      // three pregunta por los uniformes y atributos la primera vez que dibuja: mejor ahora, uno por uno, que todos en el primer cuadro del viaje
      const vistos = new Set<unknown>(), mallas: THREE.Mesh[] = [];
      s.traverse((x) => { if ((x as THREE.Mesh).material) mallas.push(x as THREE.Mesh); });
      for (const x of mallas) {
        const q = (this.renderer.properties.get(x.material as THREE.Material) as { currentProgram?: { getUniforms(): unknown; getAttributes(): unknown } }).currentProgram;
        if (!q || vistos.has(q) || this.muerta) continue;
        vistos.add(q);
        await this.graficaLibre();
        if (this.muerta) return;
        q.getUniforms(); q.getAttributes();
        await respiro();
      }
    }, () => undefined);
  }

  /** Uno por uno: todos juntos ocupan la tarjeta mas de 100 ms seguidos y la pagina espera por ella para pintar. */
  private async pedirSombreadores(s: THREE.Scene, c: THREE.Camera, enTandas: boolean, rt: THREE.WebGLRenderTarget | null) {
    if (!enTandas) return void (await this.renderer.compileAsync(s, c));
    const listos: Promise<unknown>[] = [];
    for (const x of [...s.children]) {
      const antes = this.renderer.info.programs?.length;
      this.renderer.setRenderTarget(rt);
      listos.push(this.renderer.compileAsync(x, c, s));
      this.renderer.setRenderTarget(null);
      if (this.renderer.info.programs?.length !== antes) await this.graficaLibre();
      if (this.muerta) return;
    }
    await Promise.all(listos);
  }

  /** Espera, sin detener la pagina, a que la tarjeta termine lo que tiene en cola: preguntarle algo mientras traduce otro sombreador congela el hilo. */
  private async graficaLibre(vueltas = 60) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, marca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!marca) return;
    gl.flush();
    for (let i = 0; i < vueltas && !this.muerta; i++) {
      await new Promise((r) => setTimeout(r, 16));
      if (gl.getSyncParameter(marca, gl.SYNC_STATUS) === gl.SIGNALED) break;
    }
    gl.deleteSync(marca);
  }

  private planetasListos = false;
  private preparandoPlanetas: Promise<void> | null = null;
  /** Lunas, aire, anillos, poblaciones y los mundos entre bruma. Mientras no estan listos, los poemas siguen siendo puntos de luz. */
  private alistarPlanetas(): Promise<void> {
    return (this.preparandoPlanetas ??= (async () => {
      const s = new THREE.Scene();
      this.vida ??= new Vida(this.scene, this.movil);
      s.add(...this.planetas.muestras(), ...this.vida.muestras());
      const mundos = this.alistarMundos(this.planetas.faltan);
      await this.compilar(s, this.camara, true);
      if (this.muerta) return;
      this.planetasListos = true;
      // si ya se viene bajando entre nubes, el planeta esta entero cuando se abren
      this.planetas.nacer(this.sinMovimiento || this.nube > 0.6 ? -10 : this.ahora());
      this.sincronizarPuntos();
      this.host.dataset['planetas'] = 'listos';
      this.rearmar();
      await mundos;
    })());
  }

  private mundosPedidos = new Map<number, Promise<void>>();
  /** Un programa por mundo, cada uno en su hilo; mientras, el planeta se ve entre bruma. */
  private async alistarMundos(claves: number[]) {
    for (const k of claves) {
      if (this.mundosPedidos.has(k)) continue;
      const s = new THREE.Scene();
      s.add(this.planetas.muestraMundo(k));
      this.mundosPedidos.set(k, this.compilar(s, this.camara).then(() => {
        if (this.muerta) return;
        this.planetas.estrenar(k);
        this.pedirCuadro();
      }));
      await this.graficaLibre();
    }
    await Promise.all(claves.map((k) => this.mundosPedidos.get(k)));
  }

  private ciudadLista = false;
  private nubesListas = false;
  private nube = 0; // cuanto cubren las nubes de la bajada
  private preparandoCiudad: Promise<void> | null = null;
  /** Mientras no esta lista, el paso a la ciudad espera sobre el planeta. */
  private alistarCiudad(): Promise<void> {
    return (this.preparandoCiudad ??= (async () => {
      const c = this.prepararCiudad();
      await respiro();
      const { rt, e } = this.prepararPaso();
      await respiro();
      if (this.muerta) return;
      await this.compilar(e.scene, e.camara); // las nubes del camino, primero: si la ciudad tarda, se cruzan ellas
      this.nubesListas = true;
      await this.compilar(c.scene, c.camara, true, rt);
      await this.compilar(c.scene, c.camara, true);
      if (this.muerta) return;
      this.ciudadLista = true;
      this.correr();
    })());
  }

  // ------------------------------------------------------------ construccion
  private capa(puntos: Punto[], tex: THREE.Texture, op: { losetas?: number; opacidad?: number; max?: number; cerca?: number; titilar?: number; nucleo?: number; esfera?: boolean } = {}): Capa {
    const n = puntos.length, g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tam = new Float32Array(n), fase = new Float32Array(n), los = new Float32Array(n);
    puntos.forEach((p, i) => {
      pos.set([p.xyz[0], p.xyz[1], p.xyz[2]], i * 3);
      col.set(p.c instanceof THREE.Color ? [p.c.r, p.c.g, p.c.b] : p.c, i * 3);
      tam[i] = p.tam; fase[i] = p.fase; los[i] = p.loseta ?? 0;
    });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(tam, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(fase, 1));
    g.setAttribute('aLoseta', new THREE.BufferAttribute(los, 1));
    g.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    if (op.esfera) g.setAttribute('aVida', new THREE.BufferAttribute(new Float32Array(n * 2).fill(NUNCA), 2));
    const u: Record<string, THREE.IUniform> = {
      uTex: { value: tex }, uTime: { value: 0 }, uPx: { value: 1 }, uTw: { value: op.titilar ?? 1 }, uEscala: { value: 1 }, uMax: { value: op.max ?? 64 }, uCerca: { value: op.cerca ?? 0 },
      uLosetas: { value: op.losetas ?? 1 }, uNucleo: { value: op.nucleo ?? 1 }, uOpacidad: { value: op.opacidad ?? 1 }, uReloj: { value: 0 }, uEntra: this.uEntra,
    };
    const m = new THREE.ShaderMaterial({
      uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      defines: op.esfera ? { CON_ESFERA: '' } : {},
    });
    const c = { puntos: new THREE.Points(g, m), u, opacidad: op.opacidad ?? 1, difusa: !!op.cerca, max: op.max ?? 64 };
    c.puntos.frustumCulled = false;
    this.scene.add(c.puntos);
    // al arrancar aparece una por cuadro (dibujar): subir todas de golpe detiene la pagina
    if (!this.empezada) { c.puntos.visible = false; this.porAparecer.push(c); }
    this.capas.push(c);
    this.escalar(c);
    return c;
  }

  /** Las dos hojas del disco; aparecen poco a poco cuando llega la pintura. */
  private discos: THREE.Mesh[] = [];
  private discoEn = 0;
  private version = versionPedida();
  get vestida() { return this.version.nombre; }
  /** Lo que cambia de color con cada version de la galaxia. */
  private tintes: ((v: VersionGalaxia) => void)[] = [];
  private cambio = 0; // cuando empezo a recogerse la luz; 0, quieta
  private porVestir: { v: VersionGalaxia; pintura: THREE.Texture | null; estrellas: Float32Array | null } | null = null;
  /** 0 apagada, 1 toda encendida. La entrada se ve una vez por visita. */
  private uEntra = { value: 1 };
  private entraEn = -1;
  private disco(polvo: boolean) {
    const m = new THREE.ShaderMaterial({
      vertexShader: DISCO_V, fragmentShader: DISCO_F, uniforms: { uTex: { value: null }, uK: { value: 0 }, uPolvo: { value: polvo ? 1 : 0 }, uFuerza: { value: new THREE.Vector4(this.version.luz, this.version.polvo, this.version.gas, 0) }, uGas: { value: crudo(this.version.colorGas) }, uSombra: { value: crudo(this.version.colorPolvo) } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const g = new THREE.PlaneGeometry(26, 26, 12, 12).rotateX(-Math.PI / 2);
    if (polvo) g.translate(0, 0.1, 0);
    const x = new THREE.Mesh(g, m);
    x.frustumCulled = false;
    x.visible = false;
    this.discos.push(x);
    this.scene.add(x);
    this.tintes.push((v) => { const u = m.uniforms; u['uFuerza'].value.set(v.luz, v.polvo, v.gas, 0); u['uGas'].value = crudo(v.colorGas); u['uSombra'].value = crudo(v.colorPolvo); });
  }

  /** La pintura se baja cuando la galaxia ya se ve, sin apuro: no pesa en el arranque. */
  private traerDisco() {
    this.ocio(async () => {
      const v = this.version, t = await this.pintura(v);
      if (!t || this.muerta || v !== this.version || this.porVestir) return;
      this.colgar(t);
      this.pedirCuadro();
    }, 1500);
  }
  private async pintura(v: VersionGalaxia): Promise<THREE.Texture | null> {
    // en celular va ya reducida desde el archivo: reducirla aqui detiene la pagina
    const r = await fetch(`estilos/disco-${v.nombre}${this.movil ? '-chico' : ''}.webp`).catch(() => null);
    if (!r?.ok || this.muerta) return null;
    const t = new THREE.Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }));
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    if (!this.muerta) this.renderer.initTexture(t);
    return t;
  }
  private colgar(t: THREE.Texture | null) {
    this.discoEn = t ? this.ahora() : 0;
    for (const x of this.discos) {
      const u = (x.material as THREE.ShaderMaterial).uniforms, vieja = u['uTex'].value as THREE.Texture | null;
      if (vieja !== t) vieja?.dispose();
      u['uTex'].value = t; x.visible = !!t;
    }
  }

  /** Otra manera de ver la misma galaxia: la luz se recoge al centro y vuelve a salir ya con los colores nuevos. La camara no se mueve. */
  async vestir(n: NombreVersion, estrellas: Promise<Float32Array | null>): Promise<void> {
    const v = VERSIONES[n];
    if (v === (this.porVestir?.v ?? this.version)) return;
    const mia = { v, pintura: null as THREE.Texture | null, estrellas: null as Float32Array | null };
    this.porVestir = mia;
    [mia.pintura, mia.estrellas] = await Promise.all([this.pintura(v), estrellas]);
    if (this.muerta || this.porVestir !== mia) return mia.pintura?.dispose();
    this.cambio = this.ahora();
    this.correr();
    this.pedirCuadro();
  }
  private pasoVestir(ahora: number, mov: boolean) {
    const p = this.porVestir;
    if (!p || !this.cambio) return;
    const k = mov ? Math.min(1, (ahora - this.cambio) / 0.55) : 1;
    this.uEntra.value = 1 - suave(k);
    for (const x of this.discos) (x.material as THREE.ShaderMaterial).uniforms['uK'].value = 1 - suave(k);
    if (k < 1) return this.pedirCuadro();
    this.cambio = 0; this.porVestir = null; this.version = p.v;
    document.documentElement.dataset['galaxia'] = p.v.nombre;
    for (const t of this.tintes) t(p.v);
    this.colgar(p.pintura);
    if (p.estrellas) this.tenirExplorar(p.estrellas);
    this.entraEn = 0;
    if (!mov) this.uEntra.value = 1;
    this.pedirCuadro();
  }

  private *construir(): Generator<void | 1> {
    this.planetas = new Planetas(new Map(this.datos.autores.map((a) => [a.id, a])), new Map(this.datos.poemas.map((p) => [p.id, p.l])), this.movil);
    this.scene.add(this.planetas.grupo);
    yield 1;
    const e = NEBULOSA, V = this.version, rampa = V.rampa.map((h) => crudo(h)), azar = sorteo(11), gauss = () => (azar() + azar() + azar() - 1.5) / 1.5;
    const color = (h: string) => crudo(h), nucleo = color(e.nucleo), enTonos = (V: VersionGalaxia) => V.nube.flatMap(([h, n]) => Array.from({ length: n }, () => color(h)));
    // del centro a la orilla: oro, crema, y frio al final
    const enRampa = (rampa: THREE.Color[], t: number) => { const x = Math.max(0, Math.min(0.999, t)) * (rampa.length - 1), i = Math.floor(x); return rampa[i].clone().lerp(rampa[i + 1], x - i); };
    const repintar = (c: Capa, n: number, color: (i: number) => THREE.Color) => { const a = c.puntos.geometry.getAttribute('aColor') as THREE.BufferAttribute; for (let i = 0; i < n; i++) { const q = color(i); a.setXYZ(i, q.r, q.g, q.b); } a.needsUpdate = true; };
    const opaca = (c: Capa, o: number) => { c.opacidad = o; c.u['uOpacidad'].value = o; };
    const enBrazo = (b: number, t: number, ancho: number): [number, number, number] => {
      const r = 10.6 * (0.1 + 0.9 * t ** 0.85), a = (b * 2 * Math.PI) / 3 + 2.4 * t * Math.PI;
      return [Math.cos(a) * r + gauss() * ancho, gauss() * 0.3 * (1.2 - t), Math.sin(a) * r + gauss() * ancho];
    };
    // 1. fondo: estrellas muy lejanas, que casi no se mueven al viajar. Es lo que da profundidad.
    {
      const pts: Punto[] = [];
      for (let i = 0; i < (this.movil ? 900 : 2200); i++) {
        const y = azar() * 2 - 1, a = azar() * Math.PI * 2, r = Math.sqrt(1 - y * y), R = 95 + azar() * 60, k = 0.35 + azar() ** 3 * 0.65;
        const [cr, cg, cb] = colorEstrella(-0.2 + azar() * 1.6);
        pts.push({ xyz: [Math.cos(a) * r * R, y * R, Math.sin(a) * r * R], c: [(cr / 255) * k, (cg / 255) * k, (cb / 255) * k], tam: 9 + azar() ** 6 * 34, fase: azar() * 10 });
      }
      this.capa(pts, yield* texturaHalo(), { opacidad: 0.95, titilar: 0.8 });
      // tres galaxias mas, lejisimos y tenues: se ven en las esquinas que la nuestra deja libres al abrir
      const lejanas: [number, number, number, number, number, string][] = this.movil
        ? [[-42.9, -55.6, -94.8, 30, 0, '#ffe0bd'], [-62.9, -98.9, -13.9, 22, 1, '#c9d6ff'], [-95.1, -64.4, -27, 17, 2, '#ffd9b8']]
        : [[-29.3, -40.9, -106.7, 34, 0, '#ffe0bd'], [-97.4, -66.1, -8.6, 24, 1, '#c9d6ff'], [19.3, -82.6, -82, 19, 2, '#ffd9b8']];
      this.capa(lejanas.map(([x, y, z, tam, loseta, c], i) => ({ xyz: [x, y, z] as [number, number, number], c: color(c).multiplyScalar(0.62), tam: tam * 11, fase: i * 1.31, loseta })), yield* texturaGalaxias(), { losetas: 4, max: this.movil ? 46 : 66, titilar: 0, nucleo: 0.6 });
    }
    this.disco(false);
    yield;
    // 2. nubes grandes a lo largo de los brazos y resplandor del nucleo
    {
      const pts: Punto[] = [], base: [number, number][] = [];
      const N = this.movil ? 40 : 84;
      const tono = (i: number, tonos: THREE.Color[], rampa: THREE.Color[]) => { const [t, k] = base[i]; return tonos[i % tonos.length].clone().lerp(enRampa(rampa, t), 0.35).lerp(nucleo, Math.max(0, 0.45 - t)).multiplyScalar(k); };
      const tonos = enTonos(V);
      for (let i = 0; i < N; i++) {
        const b = i % 3, t = 0.06 + 0.94 * azar(), k = 0.5 + azar() * 0.7;
        base.push([t, k]);
        pts.push({ xyz: enBrazo(b, t, 0.7), c: tono(i, tonos, rampa), tam: 230 + azar() * 260, fase: azar() * 10 });
      }
      yield;
      const nubes = this.capa(pts, yield* texturaNube(0.75), { opacidad: V.nubes * (this.movil ? 1.25 : 1), max: this.movil ? 230 : 380, cerca: 6, titilar: 0.15, nucleo: 0 });
      yield;
      const centro = this.capa([{ xyz: [0, 0, 0], c: nucleo, tam: 900, fase: 0 }, { xyz: [0, 0, 0], c: color('#ffb27a'), tam: 420, fase: 0 }], yield* texturaNube(), { opacidad: V.nucleo, max: 640, cerca: 5, titilar: 0, nucleo: 0 });
      this.tintes.push((V) => {
        const tonos = enTonos(V), rampa = V.rampa.map((h) => crudo(h));
        repintar(nubes, N, (i) => tono(i, tonos, rampa));
        opaca(nubes, V.nubes * (this.movil ? 1.25 : 1)); opaca(centro, V.nucleo);
      });
    }
    yield;
    // 3. polvo de la galaxia (dis-013): tres brazos en espiral, los mismos que siguen los sectores
    {
      const pts: Punto[] = [], N = this.movil ? 11000 : 26000, base = new Float32Array(N * 6);
      const grano = (i: number, V: VersionGalaxia, rampa: THREE.Color[]) => { const j = i * 6; return enRampa(rampa, base[j]).lerp(this.tinta.setRGB(base[j + 2], base[j + 3], base[j + 4]), V.verdad * base[j + 5]).multiplyScalar(base[j + 1] * V.brillo); };
      for (let i = 0; i < N; i++) {
        if (i % 1500 === 0) yield;
        let xyz: [number, number, number], u: number, k: number;
        // muchas estrellas apenas visibles y muy pocas grandes, como en el cielo
        const m = azar() ** -0.45 - 1, tam = Math.min(17, 3 + m * 2.1);
        if (i < N * 0.15) {
          const r = Math.abs(gauss()) * 1.9, th = azar() * Math.PI * 2;
          xyz = [Math.cos(th) * r, gauss() * 0.55 * (1 - r / 2.6), Math.sin(th) * r];
          u = azar() * 0.3; k = 0.1 + azar() * 0.2;
        } else {
          const b = i % 3, t = azar() ** 0.72 * 1.06, fino = i % 5 < 3;
          xyz = enBrazo(b, t, fino ? (0.2 + 0.34 * t) * (0.6 + 0.8 * Math.abs(Math.sin(t * 9 + b * 2))) : 0.8 + 1.3 * t);
          u = t; k = (fino ? 0.85 : 0.4) + azar() * 0.5;
        }
        const [cr, cg, cb] = colorEstrella(tam > 7 ? (azar() < 0.4 ? 1.3 : -0.2) : 0.1 + azar() * 1.1);
        base.set([u, k, cr / 255, cg / 255, cb / 255, 0.5 + azar() * 0.5], i * 6);
        pts.push({ xyz, c: grano(i, V, rampa), tam: tam * (this.movil ? 1.7 : 1), fase: azar() * 10 });
      }
      yield;
      this.relleno = this.capa(pts, yield* texturaHalo(), { cerca: 1.4, max: this.movil ? 15 : 13 });
      this.disco(true);
      this.tintes.push((V) => { const rampa = V.rampa.map((h) => crudo(h)), g = this.relleno.puntos.geometry.drawRange.count; repintar(this.relleno, Math.min(N, g), (i) => grano(i, V, rampa)); });
    }
    yield;
    // 4. constelaciones: arbol de expansion minima entre los poemas de cada autor
    {
      const porAutor = new Map<string, Poema[]>();
      for (const p of this.datos.poemas) (porAutor.get(p.a) ?? porAutor.set(p.a, []).get(p.a)!).push(p);
      const lp: number[] = [];
      for (const lista of porAutor.values()) for (const [i, j] of arbolMinimo(lista.map((p) => p.xyz))) lp.push(...lista[i].xyz, ...lista[j].xyz);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const m = new THREE.LineBasicMaterial({ color: crudo(e.constelacion), transparent: true, opacity: V.constelacion, depthWrite: false, blending: THREE.AdditiveBlending });
      this.scene.add(new THREE.LineSegments(g, m));
      this.tintes.push((V) => { m.opacity = V.constelacion; });
    }
    yield;
    // 5. nebulosa: una nube tenue por sector, del color de su idioma
    {
      const pts: Punto[] = [], idioma: string[] = [], base: [number, string][] = [];
      const nube = (i: number, rampa: THREE.Color[]) => color(base[i][1]).lerp(enRampa(rampa, 0.9), base[i][0]);
      for (const a of this.datos.autores)
        for (let k = 0; k < (this.movil ? 1 : 2); k++) {
          idioma.push(a.idioma);
          const xyz: [number, number, number] = [a.xyz[0] + (azar() - 0.5) * a.r, a.xyz[1] + (azar() - 0.5) * a.r * 0.4, a.xyz[2] + (azar() - 0.5) * a.r];
          base.push([0.15 + azar() * 0.25, e.idioma[a.idioma]]);
          pts.push({
            xyz, c: nube(base.length - 1, rampa), tam: 90 + a.r * 260 + azar() * 60, fase: azar() * 10,
          });
        }
      yield;
      this.capaNube = { capa: this.capa(pts, yield* texturaNube(0.5), { opacidad: V.idioma * (this.movil ? 1.4 : 1), max: 420, cerca: 2.2, titilar: 0.3, nucleo: 0 }), idioma };
      const { capa } = this.capaNube;
      this.tintes.push((V) => { const rampa = V.rampa.map((h) => crudo(h)); repintar(capa, base.length, (i) => nube(i, rampa)); opaca(capa, V.idioma * (this.movil ? 1.4 : 1)); });
    }
    yield;
    // 6. poemas: de lejos ya se distinguen por silueta, tamano y tono
    const siluetas = yield* texturaPlanetas();
    yield;
    const puntos: Parameters<typeof this.capa>[0] = [];
    for (const p of this.datos.poemas) {
      puntos.push({ xyz: p.xyz, c: color(e.idioma[p.l]).lerp(coloresDe(p)[0], 0.3), tam: 11 + radioPlaneta(p.n) * 330, fase: semilla(p.id) * 10, loseta: p.p?.length ? 1 : LOSETA[climaDe(p)[0]] });
      if (puntos.length % 60 === 0) yield;
    }
    this.capaPoemas = this.capa(puntos, siluetas, { losetas: 4, esfera: true, titilar: 0.55 });
    yield;
    // 7. autores: la estrella de cada sector
    // cuales brillan mas se sortea en cada visita: no dice nada de su fama ni de cuantos poemas tienen
    const suerte = sorteo((Date.now() % 99991) + 7), n = this.datos.autores.length;
    this.capaAutores = this.capa(this.datos.autores.map((a) => {
      const [r, g, b] = colorEstrella(bvDeAutor(a.muerte)), s = suerte(), claro = 0.72 + 0.28 * s;
      // la fase los deja a todos con el mismo angulo
      return { xyz: a.xyz, c: [(r / 255) * claro, (g / 255) * claro, (b / 255) * claro] as [number, number, number], tam: (this.movil ? 60 : 53) + 76 * s ** 3, fase: (Math.floor(azar() * 17) + 0.5) / 1.7, loseta: s > 1 - 40 / n ? 1 : 0 };
    }), yield* texturaDestello(), { losetas: 4, max: 150, titilar: 0.5 });
    this.encender(this.opciones.vistos?.() ?? []);
  }

  /** Los autores que ya se conocieron quedan encendidos: luz calida, con destello, del mismo tamano todos. */
  encender(ids: readonly string[]) {
    const g = this.capaAutores.puntos.geometry, de = (n: string) => g.getAttribute(n) as THREE.BufferAttribute;
    for (const id of ids) {
      const i = this.datos.autores.findIndex((a) => a.id === id);
      if (i < 0) continue;
      this.sinEncender.has(i) || this.sinEncender.set(i, [de('aColor').getX(i), de('aColor').getY(i), de('aColor').getZ(i), de('aSize').getX(i), de('aLoseta').getX(i)]);
      de('aColor').setXYZ(i, 1, 0.8, 0.45); de('aSize').setX(i, this.movil ? 104 : 96); de('aLoseta').setX(i, 1);
    }
    for (const n of ['aColor', 'aSize', 'aLoseta']) de(n).needsUpdate = true;
    this.pedirCuadro();
  }
  /** Como estaba cada estrella antes de encenderse, por si se borra la lista. */
  private sinEncender = new Map<number, number[]>();
  apagar() {
    const g = this.capaAutores.puntos.geometry, de = (n: string) => g.getAttribute(n) as THREE.BufferAttribute;
    for (const [i, [r, v, a, t, l]] of this.sinEncender) { de('aColor').setXYZ(i, r, v, a); de('aSize').setX(i, t); de('aLoseta').setX(i, l); }
    this.sinEncender.clear();
    this.encender([]);
  }

  /** La galaxia se abre con este autor al frente, y no siempre por el mismo lado. */
  private empezarCerca() {
    const p = this.opciones.cerca && this.posAutor.get(this.opciones.cerca);
    if (!p) return;
    this.yaw = Math.atan2(p.x, p.z);
    this.meta.centro.copy(p).multiplyScalar(0.3); this.centro.copy(this.meta.centro);
  }

  // ------------------------------------------------------------ etiquetas
  /** Etiquetas que pide la pagina (autores, camino). Las de planetas y ciudades las pone la escena. */
  ponerEtiquetas(lista: DatoEtiqueta[]) {
    this.etiquetasApp = lista;
    this.rehacerEtiquetas();
  }

  /** Elementos ya creados, por contenido: al cambiar de sector solo se crean los nuevos. */
  private reserva = new Map<string, Etiqueta>();
  private rehacerEtiquetas() {
    const usadas = new Set<string>();
    this.etiquetas = [...this.etiquetasApp, ...this.etiquetasCerca].map((l) => {
      const k = `${l.clase}|${l.lang ?? ''}|${l.texto}|${l.xyz.join(',')}`;
      usadas.add(k);
      let e = this.reserva.get(k);
      if (!e) {
        const clases = `etiqueta ${l.clase}`, [ancho, alto] = this.medirTexto(l.texto, clases);
        e = { el: null, texto: l.texto, clases, lang: l.lang, pos: new THREE.Vector3(...l.xyz), peso: l.peso, ancho, alto, radio: l.radio ?? 0, clase: l.clase.split(' ')[0], normal: l.normal, ultimo: '0', x: 0, y: 0, dx: 0, dy: 0, lado: -1, propia: 0 };
        this.reserva.set(k, e);
      }
      e.peso = l.peso;
      return e;
    });
    for (const [k, e] of this.reserva) if (!usadas.has(k)) { e.el?.remove(); this.reserva.delete(k); }
    this.pedirCuadro();
  }

  /** Entra con su transicion gracias a @starting-style (app.css). */
  private crearNombre(e: Etiqueta): HTMLElement {
    const el = document.createElement('span');
    el.className = e.clases;
    // el nombre original va en su propia caja: junto con el otro era el texto mas grande de la pagina, y pintarlo tarde contaba como carga lenta
    const [legible, original] = e.clase === 'de-autor' ? e.texto.split(' · ') : [e.texto];
    el.textContent = legible;
    if (original) { const o = el.appendChild(document.createElement('span')); o.style.cssText = 'display: inline-block; white-space: pre'; o.textContent = ` · ${original}`; }
    if (e.lang) el.lang = e.lang;
    el.setAttribute('aria-hidden', 'true');
    this.capaEtiquetas.appendChild(el);
    if (OTRA_LETRA.test(e.texto)) [e.ancho, e.alto] = this.medirTexto(e.texto, e.clases, true);
    return (e.el = el);
  }

  /** Letra de cada clase de nombre, leida una vez. */
  private letras = new Map<string, { font: string; tam: number; entre: string; alto: number; mayus: boolean }>();
  private regla = document.createElement('canvas').getContext('2d')!;
  private medidas = new Map<string, [number, number]>();
  /** Mide el nombre con un lienzo: leer offsetWidth obligaria a acomodar toda la pagina a media animacion. */
  private medirTexto(texto: string, clase: string, deVerdad = false): [number, number] {
    const k = `${clase}|${texto}`, ya = this.medidas.get(k);
    if (ya) return ya;
    let l = this.letras.get(clase);
    if (!l) {
      const muestra = document.createElement('span');
      muestra.className = clase;
      muestra.style.opacity = '0';
      this.capaEtiquetas.appendChild(muestra);
      const c = getComputedStyle(muestra);
      l = { font: `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`, tam: parseFloat(c.fontSize), entre: c.letterSpacing === 'normal' ? '0px' : c.letterSpacing, alto: parseFloat(c.lineHeight) || 18, mayus: c.textTransform === 'uppercase' };
      muestra.remove();
      this.letras.set(clase, l);
    }
    // los caracteres chinos miden todos lo mismo: no hace falta preguntarle a la letra, que la primera vez tarda
    if (SOLO_HAN.test(texto)) {
      const m: [number, number] = [Math.ceil([...texto].length * (l.tam + (parseFloat(l.entre) || 0))) + 1, Math.ceil(l.alto)];
      this.medidas.set(k, m);
      return m;
    }
    // medir en hebreo, hindi o griego baja su letra: antes de que el nombre se vea basta un calculo
    if (!deVerdad && OTRA_LETRA.test(texto)) return [Math.ceil([...texto].length * (l.tam * 0.52 + (parseFloat(l.entre) || 0))) + 1, Math.ceil(l.alto)];
    this.regla.font = l.font;
    this.regla.letterSpacing = l.entre;
    const m: [number, number] = [Math.ceil(this.regla.measureText(l.mayus ? texto.toUpperCase() : texto).width) + 1, Math.ceil(l.alto)];
    this.medidas.set(k, m);
    return m;
  }

  /** Llego una letra (cada escritura se baja con su primer nombre a la vista): las medidas hechas con otra no valen. */
  private volverAMedir = () => {
    for (const k of this.medidas.keys()) if (OTRA_LETRA.test(k)) this.medidas.delete(k);
    for (const e of this.etiquetas) if (e.el && OTRA_LETRA.test(e.texto)) [e.ancho, e.alto] = this.medirTexto(e.texto, e.clases, true);
    this.pedirCuadro();
  };

  /** Cada letra y grosor de las hojas, en ratos libres: la primera vez que se usa una, acomodar el texto tarda el doble y el nombre brinca. */
  private calentarLetras() {
    const c = getComputedStyle(this.capaEtiquetas), [t, u, m] = ['--letra-texto', '--letra-ui', '--letra-mono'].map((v) => c.getPropertyValue(v));
    const cola = [`500 38px ${t}`, `600 24px ${t}`, `400 17px ${t}`, `italic 400 17px ${t}`, `italic 500 20px ${t}`, `400 15px ${u}`, `500 13px ${u}`, `italic 400 13px ${u}`, `500 11px ${m}`, `400 11px ${m}`], cirilicas = [`400 17px ${t}`, `400 13px ${u}`];
    // por trozos: el abecedario de un golpe detiene la pagina el doble que sus partes
    const trozos = ['abcdefghijklm', 'nopqrstuvwxyz', 'ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', '0123456789 .,;:¿?¡!', 'ñáéíóúüçãõàèêöäß', '·–«»’'];
    const calentar = (f: string, k = 0) => this.ocio(() => {
      if (this.muerta) return;
      this.regla.font = f; this.regla.measureText(trozos[k]);
      if (k + 1 < trozos.length) calentar(f, k + 1); else this.ocio(seguir, 600);
    }, 600);
    const seguir = () => {
      const ruso = !cola.length, f = cola.shift() ?? cirilicas.shift();
      if (!f || this.muerta) return;
      document.fonts.load(f, ruso ? 'Я' : 'a').then(() => calentar(f), () => undefined);
    };
    this.ocio(seguir, 600);
  }

  /** Mide en ratos libres los titulos en letra latina y china; los demas, cuando se vean. */
  private medirDeAntemano() {
    const lista = [...this.datos.autores.map((a) => [this.rotulos.letrero(a), 'etiqueta de-autor']), ...this.datos.poemas.map((p) => [recortar(this.rotulos.titulo(p)), 'etiqueta de-planeta'])];
    let i = 0;
    const seguir = () => {
      if (this.muerta) return;
      const t0 = performance.now();
      while (i < lista.length && performance.now() - t0 < 4) { const [t, c] = lista[i++]; this.medirTexto(t, c); }
      if (i < lista.length) this.ocio(seguir, 300);
    };
    this.ocio(seguir, 300);
  }

  /**
   * Coloca los nombres sin que se encimen: de mas a menos importante, cada uno prueba a la derecha,
   * a la izquierda, abajo y arriba de lo que nombra; si no cabe, no se muestra. El que ya estaba a la
   * vista tiene ventaja y conserva su lado, asi no parpadean con la deriva.
   */
  private moverEtiquetas() {
    // decidir quien cabe cuesta (cientos de nombres contra cientos de estrellas): uno de cada tres cuadros; en los otros dos, los que ya estan siguen a su estrella
    if (!this.sinMovimiento && this.colocadas === this.etiquetas && this.vueltasNombres++ % 3) return this.seguirEtiquetas();
    this.colocadas = this.etiquetas; this.vueltasNombres = 1;
    const galaxia = this.dist > 8, planeta = !!this.planetaAbierto;
    const sector = !!this.sectorFijo && !planeta && !galaxia, max = sector ? 24 : this.ancho < 700 ? (galaxia ? 8 : 10) : galaxia ? 15 : 12;
    // con la galaxia entera los nombres se reparten; de cerca basta que no se toquen
    const [ax, ay] = galaxia ? (this.ancho < 700 ? [14, 26] : [44, 34]) : sector ? [4, 3] : [10, 8];
    const ojo = this.camara.position, foco = this.alto / 2 / Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    // despues del cuadro la pagina ya esta acomodada y leer medidas no cuesta
    if (this.vueltasZonas++ % 30 === 0) { if (this.zonas.length) setTimeout(() => this.medirZonas()); else this.medirZonas(); }
    const ocupado: Caja[] = [...this.zonas];
    const v3 = new THREE.Vector3();
    // el disco del planeta abierto (y los demas planetas cercanos) tambien ocupa lugar
    const discos: { x: number; y: number; r: number; pos: THREE.Vector3 }[] = [];
    if (galaxia) {
      // el nucleo brilla demasiado para escribirle encima
      this.tmp.set(0, 0, 0).project(this.camara);
      discos.push({ x: (this.tmp.x * 0.5 + 0.5) * this.ancho, y: (-this.tmp.y * 0.5 + 0.5) * this.alto, r: (1.5 / this.dist) * foco, pos: new THREE.Vector3() });
    }
    if (this.planetas.hay)
      for (const id of this.planetas.activos) {
        const pos = this.posPoema.get(id)!, d = pos.distanceTo(ojo);
        this.tmp.copy(pos).project(this.camara);
        if (this.tmp.z > 1) continue;
        const p = this.porId.get(id)!, r = (radioPlaneta(p.n) / d) * foco * (p === this.planetaAbierto ? 1 : alcance(p));
        if (r > 4) discos.push({ x: (this.tmp.x * 0.5 + 0.5) * this.ancho, y: (-this.tmp.y * 0.5 + 0.5) * this.alto, r, pos });
      }
    const vistas = this.etiquetas.map((e) => {
      this.tmp.copy(e.pos).project(this.camara);
      const d = e.pos.distanceTo(ojo);
      // de cerca importa mas lo que esta cerca; en la galaxia, el tamano del sector
      const peso = e.peso >= 1000 ? e.peso : (e.clase === 'de-autor' && !galaxia ? Math.max(0, 260 - d * 60) : 0) + e.peso + (e.lado >= 0 ? 40 : 0);
      return { e, d, z: this.tmp.z, x: (this.tmp.x * 0.5 + 0.5) * this.ancho, y: (-this.tmp.y * 0.5 + 0.5) * this.alto, peso, r: Math.min(400, (e.radio / Math.max(d, 1e-4)) * foco) };
    }).sort((a, b) => b.peso - a.peso);
    // estrellas de otros autores: un nombre no debe caer encima de ellas
    const astros = galaxia ? vistas.filter((v) => v.e.clase.startsWith('de-autor') && v.z < 1) : [], borde = this.ancho < 700 ? 12 : 16;
    let n = 0, deCiudad = 0;
    for (const v of vistas) {
      const e = v.e, detras = !!e.normal && v3.copy(ojo).sub(e.pos).dot(e.normal) < 0.55 * v3.length();
      let sirve = !detras && v.z < 1 && v.x > 4 && v.y > 4 && v.x < this.ancho - 4 && v.y < this.alto - 4 && (n < max || e.peso >= 1000);
      // un planeta que apenas mide unos pixeles aun no lleva nombre; en un planeta abierto, los vecinos se callan
      if (sirve && e.clase.startsWith('de-planeta') && (v.r < (sector ? 1.5 : 3.2) || (planeta && v.r < 14))) sirve = false;
      if (sirve && e.clase === 'de-autor' && planeta && e.peso < 400) sirve = false;
      if (sirve && e.clase.startsWith('de-ciudad') && deCiudad >= (this.ancho < 700 ? 3 : 5)) sirve = false;
      let caja: Caja | null = null, lado = -1;
      if (sirve) {
        const w = e.ancho, h = e.alto, g = v.r + (e.clase.startsWith('de-ciudad') ? 3 : e.radio ? 7 : 11);
        const lugares: Caja[] = [[v.x + g, v.y - h / 2, w, h], [v.x - g - w, v.y - h / 2, w, h], [v.x - w / 2, v.y + g, w, h], [v.x - w / 2, v.y - g - h, w, h]];
        // en el sector abierto cada poema lleva su nombre: si no cabe al lado, va en diagonal
        if (sector && e.radio) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = g * 0.7; lugares.push([dx > 0 ? v.x + q : v.x - q - w, dy > 0 ? v.y + q : v.y - q - h, w, h]); }
        // o recorrido a lo largo, siempre tocando su planeta
        if (sector && e.radio) for (const [f, dy] of [[0.2, 1], [0.8, 1], [0.2, -1], [0.8, -1]]) lugares.push([v.x - w * f, dy > 0 ? v.y + g : v.y - g - h, w, h]);
        // el planeta abierto lleva su nombre arriba, como titulo
        const orden = e.clase === 'de-poema' && e.radio ? [3, 2, 0, 1] : e.clase.endsWith('con-anillos') ? [2, 3, 0, 1] : [0, 1, 2, 3];
        for (let k = 4; k < lugares.length; k++) orden.push(k);
        if (e.lado > 0 && e.lado < lugares.length) orden.unshift(e.lado);
        for (const k of orden) {
          const c = lugares[k], holgada: Caja = [c[0] - ax, c[1] - ay, c[2] + ax * 2, c[3] + ay * 2];
          if (c[0] < borde || c[1] < borde || c[0] + w > this.ancho - borde || c[1] + h > this.alto - borde || ocupado.some((o) => chocan(holgada, o))) continue;
          // no se escribe encima de otro planeta (las ciudades si van sobre el suyo)
          if (!e.clase.startsWith('de-ciudad') && discos.some((q) => { if (Math.abs(q.x - v.x) + Math.abs(q.y - v.y) < 1.5) return false; // su propio mundo
            const dx = Math.max(c[0] - q.x, 0, q.x - c[0] - w), dy = Math.max(c[1] - q.y, 0, q.y - c[1] - h); return dx * dx + dy * dy < (q.r * 0.96 + (e.clase.startsWith('de-planeta') ? 13 : 7)) ** 2; })) continue; // y un titulo no queda a la misma distancia de dos
          if (e.peso < 100 && astros.some((q) => q !== v && q.x > c[0] - 5 && q.x < c[0] + w + 5 && q.y > c[1] - 4 && q.y < c[1] + h + 4)) continue;
          caja = c; lado = k;
          break;
        }
      }
      let estilo = '0';
      if (caja) {
        n++;
        if (e.clase.startsWith('de-ciudad')) deCiudad++;
        ocupado.push(caja);
        // lo lejano se atenua un poco: profundidad sin perder contraste
        const op = e.peso >= 1000 || e.clase !== 'de-autor' ? 1 : galaxia ? 0.95 : Math.max(0.72, Math.min(1, 1.25 - v.d * 0.07));
        // en la deriva un nombre avanza decimas de pixel: escribirlas en cada cuadro obliga a recalcular la pagina y no se notan
        if (e.ultimo === '0' || Math.abs(caja[0] - e.x) + Math.abs(caja[1] - e.y) >= 0.5) { e.x = caja[0]; e.y = caja[1]; }
        estilo = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px)|${op.toFixed(2)}`;
      }
      e.lado = lado;
      if (caja) { e.dx = caja[0] - v.x; e.dy = caja[1] - v.y; }
      // solo se toca el DOM si cambio algo
      if (estilo !== e.ultimo) {
        const entraba = e.ultimo === '0';
        e.ultimo = estilo;
        const [tr, op] = estilo.split('|');
        if (op) { const el = e.el ?? this.crearNombre(e); if (entraba) el.classList.remove('sale'); el.style.transform = tr; el.style.opacity = op; } else if (e.el) { e.el.classList.add('sale'); e.el.style.opacity = '0'; }
      }
    }
  }

  private callados = false;
  private desdeCallados = 0;
  private colocadas: unknown = null;
  private vueltasNombres = 0;
  private seguirEtiquetas() {
    const van: [Etiqueta, number, number][] = [];
    let salto = 0;
    for (const e of this.etiquetas) {
      if (e.ultimo === '0' || !e.el) continue;
      this.tmp.copy(e.pos).project(this.camara);
      const x = (this.tmp.x * 0.5 + 0.5) * this.ancho + e.dx, y = (-this.tmp.y * 0.5 + 0.5) * this.alto + e.dy;
      salto = Math.max(salto, Math.abs(x - e.x) + Math.abs(y - e.y));
      van.push([e, x, y]);
    }
    if (salto < 0.5) return;
    // todos en el mismo cuadro: recalcular uno cuesta casi lo que recalcularlos
    for (const [e, x, y] of van) {
      e.x = x; e.y = y;
      const tr = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      e.ultimo = `${tr}|${e.ultimo.split('|')[1]}`; e.el!.style.transform = tr;
    }
  }

  private ocultarEtiquetas() {
    for (const e of this.etiquetas) if (e.ultimo !== '0') { e.ultimo = '0'; e.lado = -1; if (e.el) { e.el.classList.add('sale'); e.el.style.opacity = '0'; } }
  }

  // ------------------------------------------------------------ niveles de detalle
  /** Sectores cercanos a la camara: sus poemas pasan de punto a planeta. */
  private revisarSectores() {
    if (this.paso.k >= 1) return;
    const ids = new Set<string>();
    // con un sector abierto solo el suyo tiene planetas: los de al lado siguen siendo estrellas y no se cruzan
    if (this.dist < 9 && !this.sectorFijo && !this.planetaAbierto) {
      const adelante = this.camara.getWorldDirection(new THREE.Vector3()), limite = Math.min(6.5, 1.6 + this.dist * 1.35);
      this.datos.autores
        .map((a) => { const p = this.posAutor.get(a.id)!, d = p.distanceTo(this.camara.position) - a.r; return { a, d, frente: this.tmp.copy(p).sub(this.camara.position).dot(adelante) > -a.r }; })
        // histeresis: el que ya estaba se queda un poco mas
        .filter((x) => x.frente && x.d < limite * (this.sectoresActivos.includes(`|${x.a.id}|`) ? 1.15 : 1))
        .sort((x, y) => x.d - y.d)
        .slice(0, this.movil ? 4 : 8)
        .forEach((x) => ids.add(x.a.id));
    }
    if (this.sectorFijo) ids.add(this.sectorFijo);
    if (this.planetaAbierto) ids.add(this.planetaAbierto.a);
    const clave = `|${[...ids].sort().join('|')}|`;
    if (clave === this.sectoresActivos) return;
    this.sectoresActivos = clave;
    const poemas = this.datos.poemas.filter((p) => ids.has(p.a));
    this.planetas.mostrar(poemas, this.ahora(), this.sinMovimiento);
    // en los cuadros siguientes: los puntos y los nombres
    this.porSeguir = [() => this.sincronizarPuntos(), () => this.nombrarCerca(poemas)];
    if (this.sinMovimiento) while (this.porSeguir.length) this.porSeguir.shift()!();
  }

  private porSeguir: (() => void)[] = [];
  private nombrarCerca(poemas: Poema[]) {
    // nombres de los planetas de esos sectores (y de las ciudades del planeta abierto)
    this.etiquetasCerca = [
      // con un sector abierto solo se nombran sus planetas: los de otro autor se confundian con ellos
      // y mientras los planetas no se puedan dibujar, nadie los nombra: los letreros flotarian sobre orbitas vacias
      ...poemas.filter((p) => this.planetasListos && p.id !== this.planetaAbierto?.id && (!this.sectorFijo || p.a === this.sectorFijo)).map((p) => ({ texto: recortar(this.rotulos.titulo(p), this.ancho < 700 ? 20 : undefined), clase: p.p?.length ? 'de-planeta con-anillos' : 'de-planeta', xyz: p.xyz, radio: radioPlaneta(p.n) * (p.p?.length ? 1 : 1.35), peso: 300 + Math.min(p.n, 400) / 10 + (p.a === this.sectorFijo ? 60 : 0) + (p.id === this.recomendado ? 800 : 0), lang: this.rotulos.langTitulo(p) })),
      ...(this.planetasListos ? this.etiquetasCiudad() : []), // sin planeta a la vista, sus ciudades flotarian
    ];
    this.rehacerEtiquetas();
  }

  /** La ciudad que ofrece el boton de entrar: su nombre va resaltado y siempre se ve si esta de este lado. */
  private ciudadSenalada = 0;
  senalarCiudad(i: number) {
    if (i === this.ciudadSenalada) return;
    this.ciudadSenalada = i;
    if (this.planetaAbierto) this.rearmar();
  }

  private etiquetasCiudad(): DatoEtiqueta[] {
    const p = this.planetaAbierto;
    if (!p) return [];
    const R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz);
    return this.planetas.ciudades.map((c, k) => ({
      texto: recortar(c.nombre, 24), clase: k === this.ciudadSenalada ? 'de-ciudad actual' : 'de-ciudad',
      xyz: C.clone().addScaledVector(c.direccion, R * 1.04).toArray() as [number, number, number],
      radio: R * c.extension * 0.55, peso: 900 - k + (k === this.ciudadSenalada ? 200 : 0), normal: c.direccion.clone(), lang: c.lang ?? p.l,
    }));
  }

  private porRearmar = false;
  private espera = 0;
  /** Pide cambiar los planetas a la vista: se hace una sola vez, en el cuadro siguiente, aunque se pida varias. */
  private rearmar() {
    this.sectoresActivos = '?';
    // en un celular los planetas esperan unos cuadros a que la hoja termine de armarse: la camara apenas arranca
    if (!this.porRearmar) this.espera = this.movil && this.raf && !this.sinMovimiento ? 4 : 0;
    this.porRearmar = true;
    this.pedirCuadro();
  }

  /** El poema con que conviene empezar a leer a este autor: su nombre es el primero en tomar lugar. */
  private recomendado: string | null = null;
  recomendar(id: string | null) {
    if (id === this.recomendado) return;
    this.recomendado = id;
    if (id) this.rearmar();
  }

  /** Sector elegido (autor abierto): se queda con sus planetas aunque la camara se aleje. */
  fijarSector(id: string | null) {
    this.sectorFijo = id;
    this.planetas.destacado = id;
    this.rearmar();
  }

  /** Abre un planeta: aparecen sus ciudades (una por parte, o por estrofa en los poemas cortos). */
  abrirPlaneta(p: Poema | null, partes: { nombre: string; lang?: string; versos: number; tipo: TipoCiudad }[] = [], frente = 0): Ciudad[] {
    if (p !== this.planetaAbierto) this.vaiven = 0;
    this.planetaAbierto = p;
    if (p) this.planetas.abrir(p, partes, this.sinMovimiento ? -10 : this.ahora(), frente);
    else this.planetas.cerrar();
    this.rearmar();
    return this.planetas.ciudades;
  }

  /** Cambio la lengua: los planetas, sus ciudades y el lienzo se nombran otra vez, sin mover nada. */
  cambiarLengua(ciudades: { nombre: string; lang?: string }[]) {
    this.planetas.ciudades.forEach((c, k) => { if (ciudades[k]) { c.nombre = ciudades[k].nombre; c.lang = ciudades[k].lang; } });
    this.renderer.domElement.setAttribute('aria-label', this.dentro ? this.etiquetaCiudad : this.etiquetaGalaxia);
    this.rearmar();
  }

  /** Pasa a los puntos cuando se encendio o apago su planeta, y el filtro de idiomas. */
  private sincronizarPuntos() {
    const g = this.capaPoemas.puntos.geometry, vis = g.getAttribute('aVis') as THREE.BufferAttribute, vida = g.getAttribute('aVida') as THREE.BufferAttribute;
    this.datos.poemas.forEach((p, i) => { vis.setX(i, this.visIdioma[i]); const [a, b] = this.planetasListos ? this.planetas.vidaDe(p.id) : [NUNCA, NUNCA]; vida.setXY(i, a, b); });
    vis.needsUpdate = vida.needsUpdate = true;
    this.pedirCuadro();
  }

  // ------------------------------------------------------------ ciudad que se reacomoda
  private prepararCiudad(): CiudadVerso {
    if (!this.ciudad) {
      this.ciudad = new CiudadVerso(() => this.sinMovimiento, () => this.correr());
      this.ciudad.medir(this.ancho, this.alto, this.desplazarMeta);
    }
    return this.ciudad;
  }

  private prepararPaso() {
    const w = Math.round(this.ancho * this.px), h = Math.round(this.alto * this.px);
    this.lienzoCiudad ??= new THREE.WebGLRenderTarget(w, h, { samples: this.movil ? 2 : 4, type: THREE.UnsignedByteType });
    this.lienzoCiudad.setSize(w, h);
    if (!this.escenaPaso) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: PASO_F, transparent: true, depthTest: false, depthWrite: false,
        uniforms: { uTex: { value: null }, uK: { value: 0 }, uAspecto: { value: 1 }, uCentro: { value: new THREE.Vector2(0.5, 0.5) }, uNiebla: { value: crudo('#2a2150') }, uNube: { value: 0 }, uViento: { value: 0 } },
      });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scene = new THREE.Scene();
      q.frustumCulled = false;
      scene.add(q);
      this.escenaPaso = { scene, mat, camara: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    }
    return { rt: this.lienzoCiudad, e: this.escenaPaso };
  }

  /** Baja a la ciudad `indice` del planeta abierto y forma el verso; con null, sube de vuelta al planeta. */
  entrarCiudad(verso: string | null, idioma = 'es', indice = 0) {
    if (verso === null) {
      if (!this.dentro) return;
      this.dentro = false;
      this.paso.meta = 0;
      if (this.sinMovimiento) this.paso.k = 0;
      this.renderer.domElement.setAttribute('aria-label', this.etiquetaGalaxia);
      this.sectoresActivos = '?';
      this.arrancar();
      this.correr();
      return;
    }
    const c = this.prepararCiudad();
    this.alistarCiudad();
    if (!this.dentro) {
      this.dentro = true;
      this.uEntra.value = 1; // con un enlace directo a la ciudad no hay entrada que ver
      this.paso.meta = 1;
      this.entradaCiudad = performance.now();
      if (this.paso.k === 0) c.vaciar();
      c.medir(this.ancho, this.alto, this.desplazarMeta);
      this.ocultarEtiquetas();
      this.renderer.domElement.setAttribute('aria-label', this.etiquetaCiudad);
      const p = this.planetaAbierto, ciu = this.planetas.ciudades[indice];
      if (this.sinMovimiento) this.paso.k = 1;
      else if (p && ciu) {
        // la camara baja en picada hacia la ciudad mientras la atmosfera se abre
        const R = radioPlaneta(p.n), n = ciu.direccion;
        this.viajar(new THREE.Vector3(...p.xyz).addScaledVector(n, R), R * 0.42, Math.max(-1.35, Math.min(1.35, Math.asin(n.y))), Math.atan2(n.x, n.z), 1250);
      }
    }
    const p = this.planetaAbierto;
    if (p) {
      const a = this.datos.autores.find((x) => x.id === p.a)!, ciu = this.planetas.ciudades[indice];
      c.situar({ color: NEBULOSA.idioma[p.l], segundo: coloresDe(p)[1], tipo: ciu?.tipo ?? 'caserío', versos: ciu?.versos ?? 8, cultura: culturaDe(p, a), epoca: epocaDe(a), clima: climaDe(p)[0], toma: Math.floor(semilla(p.id) * 5) + indice });
    }
    this.host.dataset['lugar'] = c.donde;
    c.mostrar(verso, idioma);
    this.correr();
  }
  private entradaCiudad = 0;

  get enCiudad() {
    return this.dentro;
  }

  // ------------------------------------------------------------ camino (dis-145)
  borrarCamino() {
    if (this.lineaCamino) {
      this.scene.remove(this.lineaCamino);
      this.lineaCamino.geometry.dispose();
      (this.lineaCamino.material as THREE.Material).dispose();
      this.lineaCamino = null;
    }
    if (this.camino) {
      this.quitarCapa(this.camino.puntos);
      this.camino = null;
    }
    this.pedirCuadro();
  }

  private quitarCapa(p: THREE.Points) {
    this.scene.remove(p);
    p.geometry.dispose();
    const m = p.material as THREE.ShaderMaterial;
    (m.uniforms['uTex'].value as THREE.Texture).dispose();
    m.dispose();
    this.capas = this.capas.filter((c) => c.puntos !== p);
  }

  trazarCamino(ids: string[]) {
    this.borrarCamino();
    const pts = ids.map((id) => this.posPoema.get(id)!).filter(Boolean);
    if (pts.length < 2) return;
    // entre salto y salto el camino se arquea sobre el plano de la galaxia: se ve de donde a donde va
    const via: THREE.Vector3[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const d = pts[i].distanceTo(pts[i - 1]);
      via.push(pts[i - 1].clone().lerp(pts[i], 0.5).add(new THREE.Vector3(0, Math.min(1.6, d * 0.16), 0)), pts[i]);
    }
    const curva = new THREE.CatmullRomCurve3(via, false, 'centripetal');
    const linea = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curva.getSpacedPoints(360)),
      new THREE.LineBasicMaterial({ color: crudo(NEBULOSA.camino), transparent: true, opacity: 0.42, depthWrite: false, depthTest: false }),
    );
    linea.frustumCulled = false;
    this.scene.add(linea);
    this.lineaCamino = linea;
    const N = 420, tabla = new Float32Array(512 * 3), azar = sorteo(5), c = crudo(NEBULOSA.camino);
    curva.getSpacedPoints(511).forEach((p, i) => p.toArray(tabla, i * 3));
    const capa = this.capa(Array.from({ length: N }, () => ({ xyz: [0, 0, 0], c, tam: 6 + azar() ** 3 * 14, fase: azar() })), deGolpe(texturaHalo()), { max: 26 });
    this.camino = { puntos: capa.puntos, tabla, azar: Float32Array.from({ length: N * 3 }, () => (azar() - 0.5) * 0.05) };
    this.moverCamino(0);
    this.pedirCuadro();
  }

  /** Encuadra un camino completo. */
  verCamino(ids: string[]) {
    const pts = ids.map((id) => this.posPoema.get(id)!).filter(Boolean);
    if (pts.length < 2) return;
    const e = new THREE.Sphere().setFromPoints(pts);
    this.viajar(e.center, Math.min(this.lejos(), Math.max(2.2, e.radius * (this.movil ? 4.4 : 3))), 0.85, this.yaw);
  }

  private moverCamino(t: number) {
    if (!this.camino) return;
    const g = this.camino.puntos.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, fase = g.getAttribute('aPhase') as THREE.BufferAttribute;
    const T = this.camino.tabla, J = this.camino.azar;
    for (let i = 0; i < pos.count; i++) {
      const u = (fase.getX(i) + t * 0.00005) % 1, k = Math.min(510, Math.floor(u * 511)), f = u * 511 - k;
      pos.setXYZ(i, T[k * 3] + (T[k * 3 + 3] - T[k * 3]) * f + J[i * 3], T[k * 3 + 1] + (T[k * 3 + 4] - T[k * 3 + 1]) * f + J[i * 3 + 1], T[k * 3 + 2] + (T[k * 3 + 5] - T[k * 3 + 2]) * f + J[i * 3 + 2]);
    }
    pos.needsUpdate = true;
  }

  /** Aro alrededor del poema elegido, para encontrarlo al alejarse. */
  marcar(id: string | null) {
    if (this.seleccion) {
      this.quitarCapa(this.seleccion.puntos);
      this.seleccion = null;
    }
    const p = id ? this.posPoema.get(id) : null;
    if (!p) return this.pedirCuadro();
    const tex = textura(deGolpe(pintar(128, (_x, _y, d) => [0, Math.max(0, 1 - Math.abs(d - 0.84) * 26)]))!);
    // cerca se apaga: el planeta ya se distingue solo
    this.seleccion = this.capa([{ xyz: p.toArray(), c: crudo(NEBULOSA.camino), tam: 58, fase: 0 }], tex, { titilar: 0, cerca: 5, nucleo: 0, opacidad: 0.8 });
    this.pedirCuadro();
  }

  /** Zonas de la interfaz (marcadas con data-reservada) donde no se ponen etiquetas. */
  private zonas: Caja[] = [];
  private vueltasZonas = 0;
  private medirZonas() {
    const base = this.renderer.domElement.getBoundingClientRect();
    this.zonas = [...document.querySelectorAll<HTMLElement>('[data-reservada]')].map((el) => {
      const r = el.getBoundingClientRect();
      return [r.left - base.left - 6, r.top - base.top - 6, r.width + 12, r.height + 12];
    });
  }

  // ------------------------------------------------------------ viajes
  private viajar(c1: THREE.Vector3, d1: number, pitch: number, yaw: number, dur?: number) {
    this.giro.yaw = this.giro.pitch = 0;
    this.meta.dist = d1;
    this.meta.centro.copy(c1);
    if (this.sinMovimiento) {
      this.centro.copy(c1);
      this.dist = d1;
      this.pitch = pitch;
      this.yaw = yaw;
      this.viaje = null;
      return this.pedirCuadro();
    }
    const ruta = vuelo(this.dist, d1, this.centro.distanceTo(c1));
    this.viaje = { c0: this.centro.clone(), c1: c1.clone(), ruta, t0: performance.now(), dur: dur ?? Math.max(750, Math.min(3400, 500 + ruta.S * 400)), p0: this.pitch, p1: pitch, y0: this.yaw, dy: vuelta(yaw - this.yaw) };
    this.perdon = 400;
    this.correr();
  }

  private perdon = 0; // ms de tirones que un viaje puede reponer
  private retenida = 0;
  /** La camara no despega hasta que la hoja termino de armarse: los dos juntos daban tirones. Con tope, para que tocar siempre responda. */
  retener(lista: Promise<unknown>, tope = 650) {
    if (!this.viaje) return;
    const mio = (this.retenida = performance.now() + tope);
    lista.then(() => { if (this.retenida === mio) this.retenida = 0; });
  }

  /** Desde donde mirar un sector: el angulo en que sus mundos, con todo y anillos, menos se enciman. */
  private vistaSector(xyz: [number, number, number]): { pitch: number; yaw: number } {
    const autor = this.datos.autores.find((a) => a.xyz === xyz || a.xyz.every((v, i) => v === xyz[i]));
    const mundos = autor ? this.datos.poemas.filter((p) => p.a === autor.id).map((p) => ({ x: p.xyz[0] - xyz[0], y: p.xyz[1] - xyz[1], z: p.xyz[2] - xyz[2], r: radioPlaneta(p.n) * alcance(p) })) : [];
    let mejor = { pitch: Math.max(0.5, Math.min(0.9, this.pitch)), yaw: this.yaw }, menos = Infinity;
    for (let gira = 0; gira < 12; gira++)
      for (const pitch of [0.62, 0.8, 1, 1.18]) {
        const yaw = this.yaw + (gira % 2 ? -1 : 1) * Math.ceil(gira / 2) * 0.5, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
        const q = mundos.map((m) => ({ u: m.x * cy - m.z * sy, v: m.y * cp - (m.x * sy + m.z * cy) * sp, r: m.r }));
        let encima = 0;
        for (let i = 0; i < q.length; i++) {
          encima += Math.max(0, q[i].r + 0.02 - Math.hypot(q[i].u, q[i].v)) * 0.4; // la estrella tambien cuenta
          for (let j = 0; j < i; j++) encima += Math.max(0, q[i].r + q[j].r - Math.hypot(q[i].u - q[j].u, q[i].v - q[j].v));
        }
        // a igual despeje, el angulo mas parecido al de ahora
        const costo = encima + gira * 0.002 + Math.abs(pitch - 0.8) * 0.02;
        if (costo < menos) { menos = costo; mejor = { pitch, yaw }; }
      }
    return mejor;
  }

  /** Mirada mas cercana a la pedida desde la que ningun otro planeta tapa al que se abre. */
  private despejar(p: Poema, d: number, v: { yaw: number; pitch: number }): { yaw: number; pitch: number } {
    const c = this.posPoema.get(p.id)!, R = radioPlaneta(p.n), ojo = new THREE.Vector3(), hacia = new THREE.Vector3(), otro = new THREE.Vector3();
    const cerca = this.datos.poemas.filter((q) => q.id !== p.id && this.posPoema.get(q.id)!.distanceTo(c) < d * 3);
    let mejor = v, menos = Infinity;
    for (const [giro, sube] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.3], [0, -0.3], [0.5, 0], [-0.5, 0], [0.4, 0.3], [-0.4, 0.3], [0.8, 0], [-0.8, 0], [0, 0.6], [0.8, 0.4], [-0.8, 0.4], [1.2, 0], [-1.2, 0], [1.2, 0.5], [-1.2, 0.5], [0, 0.85], [0.4, -0.6], [-0.4, -0.6]]) {
      const yaw = v.yaw + giro, pitch = Math.max(-1.2, Math.min(1.2, v.pitch + sube));
      let tapa = 0;
      for (const mece of [0, VAIVEN, -VAIVEN]) {
        ojo.set(Math.cos(pitch) * Math.sin(yaw + mece), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw + mece)).multiplyScalar(d).add(c);
        hacia.copy(c).sub(ojo).normalize();
        for (const q of cerca) {
          otro.copy(this.posPoema.get(q.id)!).sub(ojo);
          const peso = otro.dot(hacia) > d ? 0.3 : 1; // el de atras no tapa, pero encimado se confunde
          const r = radioPlaneta(q.n) * (q.p?.length ? 1.6 : 1.1);
          const falta = Math.asin(Math.min(1, R / d)) + 0.03 + Math.asin(Math.min(1, r / otro.length())) - otro.angleTo(hacia);
          if (falta > 0) tapa += falta * peso;
        }
      }
      if (tapa < menos - 0.01) { menos = tapa; mejor = { yaw, pitch }; }
      if (!tapa) break;
    }
    return mejor;
  }

  enfocar(xyz: [number, number, number] | null, dist?: number) {
    if (!xyz) {
      this.viajar(new THREE.Vector3(), this.lejos(), PITCH_GALAXIA, this.yaw);
      // quitar una hoja con cientos de renglones ocupa los primeros cuadros
      return this.retener(new Promise<void>((r) => { let n = 3; const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }), 250);
    }
    const v = this.vistaSector(xyz);
    this.viajar(new THREE.Vector3(...xyz), dist ?? Math.min(this.dist, this.movil ? 3.1 : 2.25), v.pitch, v.yaw);
  }

  /** Va a un planeta y lo mira con su estrella a un lado: dia, amanecer y noche a la vez. */
  enfocarPlaneta(p: Poema, dist: number) {
    const v = this.despejar(p, dist, this.planetas.vistaDe(p));
    this.viajar(new THREE.Vector3(...p.xyz), dist, v.pitch, v.yaw);
  }

  /** Atenua los idiomas que no estan en el filtro. */
  filtrar(visibles: Set<string>) {
    const pon = (capa: Capa, idioma: (i: number) => string) => {
      const a = capa.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) a.setX(i, visibles.has(idioma(i)) ? 1 : 0.1);
      a.needsUpdate = true;
    };
    this.datos.poemas.forEach((p, i) => (this.visIdioma[i] = visibles.has(p.l) ? 1 : 0.1));
    this.sincronizarPuntos();
    pon(this.capaAutores, (i) => this.datos.autores[i].idioma);
    pon(this.capaNube.capa, (i) => this.capaNube.idioma[i]);
    this.pedirCuadro();
  }

  destruir() {
    this.muerta = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const f of this.limpieza) f();
    clearTimeout(this.reposo);
    this.ciudad?.destruir();
    this.planetas.destruir();
    this.lienzoCiudad?.dispose();
    this.escenaPaso?.mat.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) {
        ((mat as THREE.ShaderMaterial).uniforms?.['uTex']?.value as THREE.Texture | undefined)?.dispose();
        mat.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.capaEtiquetas.replaceChildren();
    this.reserva.clear();
  }

  /** Corre el centro de la galaxia (fraccion de la vista) para dejar lugar al panel. Llega suave. */
  encuadrar(dx: number, dy: number) {
    this.desplazarMeta = [dx, dy];
    if (this.sinMovimiento || this.primera) { this.desplazar = [dx, dy]; this.vista(); }
    this.ciudad?.medir(this.ancho, this.alto, this.desplazarMeta);
    this.correr();
  }
  private primera = true;

  // ------------------------------------------------------------ controles (iro-014)
  private controles() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    const toques = new Map<number, [number, number]>();
    let distPinza = 0, recorrido = 0, inicio = 0, pasar = 0, ultimoMov = 0;
    const local = (e: PointerEvent | MouseEvent): [number, number] => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    el.addEventListener('pointerdown', (e) => {
      toques.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture(e.pointerId);
      recorrido = 0;
      inicio = performance.now();
      if (!this.dentro) this.soltarViaje();
      this.giro.yaw = this.giro.pitch = 0;
      this.quietoHasta = performance.now() + 4000;
    });
    el.addEventListener('pointermove', (e) => {
      const antes = toques.get(e.pointerId);
      if (!antes) {
        if (e.pointerType === 'mouse' && !pasar && !this.dentro) {
          const [x, y] = local(e);
          pasar = requestAnimationFrame(() => { pasar = 0; const b = this.blanco(x, y); el.style.cursor = b ? 'pointer' : ''; this.alPasar(b, x, y); });
        }
        return;
      }
      const gx = e.clientX - antes[0], gy = e.clientY - antes[1], la = this.ladeo(), dx = gx * Math.cos(la) - gy * Math.sin(la), dy = gx * Math.sin(la) + gy * Math.cos(la);
      recorrido += Math.abs(dx) + Math.abs(dy);
      this.quietoHasta = performance.now() + 4000;
      toques.set(e.pointerId, [e.clientX, e.clientY]);
      if (toques.size === 2) {
        const [a, b] = [...toques.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const r = el.getBoundingClientRect();
        if (distPinza) this.zoom(distPinza / d, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
        distPinza = d;
        return;
      }
      if (this.dentro) return;
      const f = 0.005;
      this.yaw -= dx * f;
      this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy * f));
      const t = performance.now(), dt = Math.max(8, t - ultimoMov);
      ultimoMov = t;
      this.giro.yaw = this.giro.yaw * 0.6 + ((-dx * f) / dt) * 0.4;
      this.giro.pitch = this.giro.pitch * 0.6 + ((dy * f) / dt) * 0.4;
      this.pedirCuadro();
    });
    const soltar = (e: PointerEvent) => {
      toques.delete(e.pointerId);
      distPinza = 0;
      if (this.sinMovimiento || performance.now() - ultimoMov > 60) this.giro.yaw = this.giro.pitch = 0;
      else this.correr();
    };
    el.addEventListener('pointerup', (e) => {
      const solo = toques.size === 1;
      soltar(e);
      if (solo && recorrido < 7 && performance.now() - inicio < 700) {
        const [x, y] = local(e);
        if (!this.dentro) this.alTocar(this.blanco(x, y));
      } else if (solo && this.dentro && e.pointerType !== 'mouse' && recorrido > 40) {
        // en la ciudad, deslizar pasa de verso
        const d = e.clientX - inicioX;
        if (Math.abs(d) > 40) this.alAvanzar(d < 0 ? 1 : -1);
      }
    });
    let inicioX = 0;
    el.addEventListener('pointerdown', (e) => { inicioX = e.clientX; });
    el.addEventListener('pointerleave', () => this.alPasar(null, 0, 0));
    el.addEventListener('pointercancel', soltar);
    let rueda = 0, ultimaRueda = 0;
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const ahora = performance.now(), seguido = ahora - ultimaRueda < 180;
      ultimaRueda = ahora;
      if (this.dentro && !e.ctrlKey) {
        // en la ciudad la rueda pasa de verso (con pausa, para no saltar varios). La inercia del
        // acercamiento con que se entro no cuenta: hay que soltar la rueda primero.
        if (ahora - this.entradaCiudad < 1400 || (seguido && !rueda)) { rueda = 0; return; }
        if (Math.abs(e.deltaY) > 4 && ahora - rueda > 650) { rueda = ahora; this.alAvanzar(Math.sign(e.deltaY)); }
        return;
      }
      rueda = 0;
      const [x, y] = local(e);
      this.zoom(Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * (e.ctrlKey ? 0.008 : 0.0016)))), x, y);
    }, { passive: false });
    el.tabIndex = 0;
    el.setAttribute('role', 'application');
    el.setAttribute('aria-roledescription', 'galaxia navegable');
    el.setAttribute('aria-label', this.etiquetaGalaxia);
    el.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.dentro) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); this.alAvanzar(1); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); this.alAvanzar(-1); }
        else if (e.key === '-') { e.preventDefault(); this.alAlejar('ciudad'); }
        return;
      }
      const centro = () => [this.ancho * (0.5 + this.desplazarMeta[0]), this.alto * (0.5 + this.desplazarMeta[1])] as const;
      const k: Record<string, () => void> = {
        ArrowLeft: () => (this.yaw += 0.08), ArrowRight: () => (this.yaw -= 0.08),
        ArrowUp: () => (this.pitch = Math.min(1.3, this.pitch + 0.08)), ArrowDown: () => (this.pitch = Math.max(-1.3, this.pitch - 0.08)),
        '+': () => this.zoom(0.8), '=': () => this.zoom(0.8), '-': () => this.zoom(1.25), '0': () => this.enfocar(null),
        Enter: () => { const [x, y] = centro(), b = this.blanco(x, y, 140) ?? this.blanco(x, y, 1e4); if (b) this.alTocar(b); },
      };
      if (k[e.key]) { e.preventDefault(); k[e.key](); this.quietoHasta = performance.now() + 4000; this.pedirCuadro(); }
    });
  }

  private get etiquetaGalaxia() {
    return this.rotulos.tr(
      'Calíope, galaxia de poemas: cada autor es un sector y cada poema un planeta. Flechas para girar, más y menos para acercar y alejar, Entrar para abrir lo que está al centro, cero para ver toda la galaxia. También puedes usar la búsqueda.',
      'Calíope, a galaxy of poems: each author is a sector and each poem a planet. Arrows to turn, plus and minus to zoom, Enter to open what is at the centre, zero to see the whole galaxy. You can also use the search box.');
  }
  private get etiquetaCiudad() {
    return this.rotulos.tr('Ciudad que forma el verso con edificios y gente. El verso está escrito debajo.', 'City that spells the line with buildings and people. The line is written below.');
  }

  /** Deja el viaje a medias donde va, sin brinco. */
  private soltarViaje() {
    if (!this.viaje) return;
    this.viaje = null;
    this.meta.dist = this.dist;
    this.meta.centro.copy(this.centro);
  }

  private empuje = 0;
  /** Acerca o aleja; con puntero, hacia el punto bajo el puntero (el plano que pasa por el centro de la vista). */
  private zoom(f: number, x?: number, y?: number) {
    if (this.dentro) { if (f > 1.02) this.alAlejar('ciudad'); return; }
    this.soltarViaje();
    this.giro.yaw = this.giro.pitch = 0;
    this.quietoHasta = performance.now() + 2500;
    const m = this.meta, d0 = m.dist, p = this.planetaAbierto, R = p ? radioPlaneta(p.n) : 0;
    const minimo = p ? R * 1.75 : 0.03;
    m.dist = Math.max(minimo, Math.min(45, m.dist * f));
    if (p && f < 1 && m.dist < R * 30) {
      // con un planeta abierto, acercarse es ir a el
      m.centro.lerp(this.posPoema.get(p.id)!, 1 - m.dist / d0 * 0.8);
      // se sigue empujando al llegar al suelo: se baja a la ciudad que se tiene enfrente
      this.empuje = m.dist <= minimo * 1.001 ? this.empuje + (1 - f) : 0;
      if (this.empuje > 0.3) { this.empuje = 0; const k = this.ciudadEnfrente(); if (k >= 0) this.alAcercar({ tipo: 'ciudad', indice: k }); }
    } else {
      this.empuje = 0;
      if (x !== undefined && y !== undefined && d0 !== m.dist) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2((x / this.ancho) * 2 - 1, -(y / this.alto) * 2 + 1), this.camara);
        const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(this.camara.getWorldDirection(new THREE.Vector3()), this.centro), punto = ray.ray.intersectPlane(plano, new THREE.Vector3());
        // si bajo el puntero hay un planeta o una estrella, se va hacia ese lugar y no al plano de atras
        const b = f < 1 && this.dist < 12 ? this.blanco(x, y) : null, iman = b?.tipo === 'poema' ? this.posPoema.get(b.poema.id)! : b?.tipo === 'autor' ? this.posAutor.get(b.autor.id)! : null;
        if (iman) m.centro.lerp(iman, 1 - (m.dist / d0) ** 2);
        else if (punto) m.centro.lerp(punto, 1 - m.dist / d0);
      } else if (x === undefined && f < 1 && m.dist < 14) {
        // con teclado no hay puntero: se va hacia el sector mas cercano al centro y, ya dentro, a su planeta mas cercano
        const donde = this.cercano(m.centro, m.dist < 1.6);
        if (donde) m.centro.lerp(donde, 1 - (m.dist / d0) ** 2);
      }
      // al alejarse del todo, la vista vuelve al centro de la galaxia
      if (m.dist > 14 && f > 1) m.centro.lerp(new THREE.Vector3(), Math.min(1, (m.dist - 14) / 20));
    }
    if (this.sinMovimiento) { this.dist = m.dist; this.centro.copy(m.centro); }
    this.navegar(f < 1);
    this.correr();
    this.pedirCuadro();
  }

  private cercano(c: THREE.Vector3, planeta: boolean): THREE.Vector3 | null {
    let mejor: THREE.Vector3 | null = null, md = Infinity;
    for (const v of (planeta ? this.posPoema : this.posAutor).values()) {
      const d = v.distanceToSquared(c);
      if (d < md) { md = d; mejor = v; }
    }
    return mejor;
  }

  /** El acercamiento tambien abre y cierra: planeta al llegar a el, sector y galaxia al alejarse. */
  private navegar(acercando: boolean) {
    const m = this.meta;
    if (acercando) {
      if (this.planetaAbierto && this.planetaAbierto && m.centro.distanceTo(this.posPoema.get(this.planetaAbierto.id)!) < radioPlaneta(this.planetaAbierto.n) * 3) return;
      let mejor: Poema | null = null, md = Infinity;
      for (const id of this.planetas.activos) {
        const p = this.porId.get(id)!, R = radioPlaneta(p.n), d = this.posPoema.get(id)!.distanceTo(m.centro);
        if (m.dist < R * 7 && d < R * 2.2 && d < md) { md = d; mejor = p; }
      }
      if (mejor && mejor.id !== this.planetaAbierto?.id) this.alAcercar({ tipo: 'poema', poema: mejor });
    } else if (this.planetaAbierto) {
      if (m.dist > radioPlaneta(this.planetaAbierto.n) * 26) this.alAlejar('planeta');
    } else if (this.sectorFijo) {
      const a = this.datos.autores.find((x) => x.id === this.sectorFijo);
      if (a && m.dist > Math.max(3, a.r * 9)) this.alAlejar('sector');
    }
  }

  private ciudadEnfrente(): number {
    const p = this.planetaAbierto;
    if (!p) return -1;
    const v = this.tmp.copy(this.camara.position).sub(this.posPoema.get(p.id)!).normalize().clone();
    return this.planetas.ciudades.reduce((m, c, i, l) => (m < 0 || c.direccion.dot(v) > l[m].direccion.dot(v) ? i : m), -1);
  }

  // ------------------------------------------------------------ bucle (iro-002)
  /** En una pantalla angosta la galaxia entera se ve ladeada: asi cabe a lo alto. Al acercarse se endereza. */
  private ladeo() {
    return this.ancho / this.alto < 0.8 ? -1.32 * THREE.MathUtils.smoothstep(this.dist, 8, 28) : 0;
  }

  private escala = 3.4;
  private escalar(c: Capa) {
    c.u['uPx'].value = this.px;
    c.u['uEscala'].value = this.escala = Math.max(this.alto <= 500 ? 0.5 : 0.94, // en un celular acostado la galaxia es chica: con luces del tamano de siempre se quemaba
      Math.min(this.alto, this.ancho * 1.1) / 900) * 3.4;
  }

  // ------------------------------------------------------------ calidad
  /** Sube o baja sola segun lo que tarda cada cuadro en este aparato (calidad.ts). */
  private readonly calidad = new Calidad();
  private vueltaNombres = 0;
  private aplicarCalidad() {
    const n = this.calidad.nivel;
    this.host.dataset['calidad'] = String(n);
    // lo primero que se quita es lo que mas pinta y menos dice: nubes difusas, polvo que flota, estrellas de relleno
    for (const c of this.capas) { c.u['uMax'].value = c.max * (c.difusa && n > 0 ? 0.75 : 1); c.puntos.layers.set(n >= 2 && c.max >= 200 ? 2 : 0); }
    const r = this.relleno?.puntos.geometry;
    r?.setDrawRange(0, n >= 3 ? Math.floor(r.getAttribute('position').count * 0.45) : Infinity);
    this.medir();
  }

  /** En el aparato mas lento cada cuadro se pinta chico; cuando ya nada se mueve, se repite una vez con toda la nitidez. */
  private reposo = 0;
  private reposar(nitido: boolean) {
    const px = Math.min(devicePixelRatio || 1, 1.5) * (nitido ? 1 : ESCALA_PX[QUIETO]);
    if (px !== this.px) { this.px = px; this.renderer.setPixelRatio(px); for (const c of this.capas) this.escalar(c); }
    clearTimeout(this.reposo);
    if (nitido) return;
    // cambiar el tamano del lienzo espera a que la tarjeta acabe su cola: tras un viaje eran 1.3 s con la pagina detenida. Se espera aparte
    const quieta = () => !this.muerta && !this.raf && !this.pendiente && !this.enMovimiento, turno = window.setTimeout(async () => {
      if (!quieta()) return;
      await this.graficaLibre(400);
      if (turno === this.reposo && quieta()) this.dibujar(performance.now(), 16, true);
    }, 450);
    this.reposo = turno;
  }

  private medir() {
    const r = this.host.getBoundingClientRect();
    const antes = this.lejosDe;
    this.ancho = Math.max(1, Math.round(r.width));
    this.alto = Math.max(1, Math.round(r.height));
    this.px = Math.min(devicePixelRatio || 1, 1.5) * ESCALA_PX[this.calidad.nivel];
    this.renderer.setDrawingBufferSize(this.ancho, this.alto, this.px); // de una vez: por separado el lienzo se rehacia dos veces
    this.vista();
    for (const c of this.capas) this.escalar(c);
    this.ciudad?.medir(this.ancho, this.alto, this.desplazarMeta);
    this.vueltasZonas = 0;
    // al girar el celular, quien veia la galaxia entera la sigue viendo entera
    this.lejosDe = this.lejos();
    if (this.empezada && !this.viaje && Math.abs(this.meta.dist / antes - 1) < 0.03) this.meta.dist = this.lejosDe;
    this.pedirCuadro();
  }

  private vista() {
    this.camara.aspect = this.ancho / this.alto;
    this.camara.setViewOffset(this.ancho, this.alto, -this.desplazar[0] * this.ancho, -this.desplazar[1] * this.alto, this.ancho, this.alto);
  }

  /** Hay algo en camino que terminar, aunque no haya deriva. */
  private get enMovimiento() {
    const m = this.meta;
    return !!this.viaje || this.paso.k !== this.paso.meta || Math.abs(Math.log(m.dist / this.dist)) > 0.001 || m.centro.distanceToSquared(this.centro) > (this.dist * 0.0005) ** 2
      || Math.abs(this.desplazar[0] - this.desplazarMeta[0]) + Math.abs(this.desplazar[1] - this.desplazarMeta[1]) > 0.0006;
  }

  private animando() {
    return this.visible && !document.hidden && (!this.sinMovimiento || this.enMovimiento);
  }

  private correr() {
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.cuadro(t));
  }

  private arrancar() {
    if (this.animando()) this.correr();
    else this.pedirCuadro();
  }

  private pendiente = false;
  pedirCuadro() {
    if (this.raf || this.pendiente || !this.empezada) return; // un cuadro a medio crear esperaria a todos los sombreadores
    this.pendiente = true;
    requestAnimationFrame((t) => { this.pendiente = false; if (!this.raf) this.dibujar(t, 16); });
  }

  private ultimo = 0;
  private cuadro(t: number) {
    this.raf = 0;
    if (this.ultimo && this.calidad.cuadro(t, t - this.ultimo)) this.aplicarCalidad();
    const paso = this.ultimo ? t - this.ultimo : 16, dt = Math.min(64, paso), quieto = this.sinMovimiento;
    this.ultimo = t;
    if (!quieto && t > this.quietoHasta && !this.dentro) {
      // deriva lenta; ante un planeta abierto es un vaiven corto, para que ningun vecino termine enfrente
      if (this.planetaAbierto) { this.vaiven += dt * 0.00024; this.yaw += dt * 0.00024 * VAIVEN * Math.cos(this.vaiven); } else this.yaw += dt * 0.000035;
    }
    if (this.viaje) {
      if (performance.now() < this.retenida) this.viaje.t0 = performance.now();
      // tras un tiron se sigue desde donde iba, en vez de saltar a donde ya deberia ir
      else if (paso > 45 && this.perdon > 0) { const p = Math.min(this.perdon, paso - 24); this.perdon -= p; this.viaje.t0 += p; }
      // si la ciudad aun no esta lista, la bajada se hace lenta a media altura en vez de esperar pegada al suelo
      if (this.dentro && this.paso.k === 0 && !this.ciudadLista) this.viaje.t0 += dt * Math.max(0, Math.min(0.985, ((performance.now() - this.viaje.t0) / this.viaje.dur - 0.28) / 0.22));
      const v = this.viaje, k = Math.min(1, (performance.now() - v.t0) / v.dur), s = suave(k), [u, d] = v.ruta.en(s);
      this.centro.lerpVectors(v.c0, v.c1, u);
      this.dist = d;
      this.pitch = v.p0 + (v.p1 - v.p0) * s;
      this.yaw = v.y0 + v.dy * s;
      if (k >= 1) { this.centro.copy(v.c1); this.viaje = null; this.meta.dist = this.dist; this.meta.centro.copy(this.centro); }
    } else {
      // lo que pide la rueda se alcanza en unas decimas: el acercamiento corre, no salta
      const k = quieto ? 1 : 1 - Math.exp(-dt / 110);
      this.dist = Math.exp(Math.log(this.dist) + Math.log(this.meta.dist / this.dist) * k);
      this.centro.lerp(this.meta.centro, k);
      if (Math.abs(this.giro.yaw) + Math.abs(this.giro.pitch) > 1e-5) {
        const f = Math.exp(-dt / 260);
        this.yaw += this.giro.yaw * dt;
        this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + this.giro.pitch * dt));
        this.giro.yaw *= f; this.giro.pitch *= f;
      }
    }
    const [x, y] = this.desplazarMeta, k = quieto ? 1 : 1 - Math.exp(-dt / 170);
    if (Math.abs(x - this.desplazar[0]) + Math.abs(y - this.desplazar[1]) > 0.0005) { this.desplazar = [this.desplazar[0] + (x - this.desplazar[0]) * k, this.desplazar[1] + (y - this.desplazar[1]) * k]; this.vista(); }
    const ps = this.paso, cubre = this.dentro && !this.ciudadLista && !quieto && performance.now() - this.entradaCiudad > 450;
    this.nube = Math.max(0, Math.min(1, this.nube + (cubre ? dt / 1300 : -dt / (this.dentro ? 1000 : 500))));
    if (ps.k !== ps.meta) {
      // se abre cuando la camara ya va bajando; al salir se cierra enseguida
      const espera = ps.meta ? Math.max(0, 420 - (performance.now() - this.entradaCiudad)) : 0;
      if (quieto) ps.k = ps.meta;
      else if (!espera && (!ps.meta || this.ciudadLista)) ps.k = ps.meta ? Math.min(1, ps.k + dt / 1050) : Math.max(0, ps.k - dt / 800);
      if (ps.k === 0 && !ps.meta) this.ciudad?.vaciar();
    }
    this.dibujar(t, dt);
    if (this.animando()) this.correr();
    else this.ultimo = 0;
  }

  private porId: Map<string, Poema>;
  private vaiven = 0;
  private ultimaVista = '';
  private vistasRevisadas = 0;
  private empezada = false;
  private porAparecer: Capa[] = [];
  private dibujar(t: number, dt: number, nitido = false) {
    this.primera = false;
    if (this.calidad.nivel === QUIETO) this.reposar(nitido);
    const nueva = this.porAparecer.shift();
    if (nueva) { nueva.puntos.visible = true; requestAnimationFrame(() => this.pedirCuadro()); }
    const r = this.renderer, mov = !this.sinMovimiento, k = this.paso.k;
    if (k >= 1) {
      r.clear();
      this.prepararCiudad().dibujar(r, t, dt, 0);
      return;
    }
    const ahora = this.ahora(), tiempo = mov ? ahora : 2.0;
    const calma = 0.3 + 0.7 * THREE.MathUtils.smoothstep(this.dist, 1.5, 13);
    for (const c of this.capas) { if (c.difusa) c.u['uOpacidad'].value = c.opacidad * calma; c.u['uTime'].value = tiempo; c.u['uReloj'].value = ahora; if (!mov) c.u['uTw'].value = 0; }
    // de lejos cada autor es una estrella y sus poemas apenas chispas; al acercarse crecen hasta ser mundos
    const chispa = THREE.MathUtils.smoothstep(this.dist, 5, 14);
    this.capaPoemas.u['uEscala'].value = this.escala * (1 - (this.movil ? 0.66 : 0.56) * chispa);
    this.capaPoemas.u['uOpacidad'].value = 1 - (this.movil ? 0.45 : 0.35) * chispa;
    if (this.entraEn >= 0 && this.uEntra.value < 1) {
      if (!this.entraEn) this.entraEn = ahora;
      this.uEntra.value = mov ? Math.min(1, (ahora - this.entraEn) / 2.1) : 1;
      this.pedirCuadro();
    }
    this.pasoVestir(ahora, mov);
    this.pasoExplorar(ahora, mov);
    if (this.discoEn && !this.cambio) {
      const k = mov ? Math.min(1, (ahora - this.discoEn) / 1.8) : 1;
      for (const x of this.discos) (x.material as THREE.ShaderMaterial).uniforms['uK'].value = k;
      if (k < 1) this.pedirCuadro();
    }
    this.planetas.paso(ahora, !mov, tiempo);
    this.moverCamino(mov ? ahora * 1000 : 6000);
    this.camara.position.set(Math.cos(this.pitch) * Math.sin(this.yaw) * this.dist, Math.sin(this.pitch) * this.dist, Math.cos(this.pitch) * Math.cos(this.yaw) * this.dist).add(this.centro);
    this.camara.lookAt(this.centro);
    this.camara.rotateZ(this.ladeo());
    this.camara.updateMatrixWorld();
    const vista = `${this.centro.x.toFixed(2)},${this.centro.y.toFixed(2)},${this.centro.z.toFixed(2)},${this.dist.toFixed(2)},${this.yaw.toFixed(1)}`;
    // durante un viaje basta revisar cada seis cuadros que sectores estan cerca
    const callar = !!this.viaje && !this.dentro && mov;
    if (callar !== this.callados) { this.callados = callar; this.capaEtiquetas.classList.toggle('callados', callar); this.desdeCallados = t; this.colocadas = null; }
    const sigue = callar && this.porSeguir.length === 1 ? undefined : this.porSeguir.shift(); // nombrar puede esperar a llegar
    if (sigue) { sigue(); this.pedirCuadro(); }
    if (this.porRearmar && this.espera-- > 0) this.pedirCuadro();
    else if (this.porRearmar) { this.porRearmar = false; this.revisarSectores(); }
    else if (vista !== this.ultimaVista && (!this.viaje || this.vistasRevisadas++ % 6 === 0)) { this.ultimaVista = vista; if (!this.dentro) this.revisarSectores(); }
    // pasada 1: lo lejano (puntos, polvo, lineas); pasada 2: planetas y ciudades con su propio recorte
    r.clear();
    this.camara.near = Math.max(0.01, this.dist * 0.04);
    this.camara.far = 260;
    this.camara.updateProjectionMatrix();
    this.camara.layers.set(0);
    // se crea cuando ya hay planetas: en el arranque no hace falta
    if (this.planetasListos && this.calidad.nivel < 3) this.vida?.paso(ahora, !mov, this.camara, this.dist, this.px, this.solAbierto());
    r.render(this.scene, this.camara);
    if (this.planetas.hay && !this.planetasListos) this.alistarPlanetas();
    else if (this.planetas.faltan.length) this.alistarMundos(this.planetas.faltan);
    if (this.planetas.hay && this.planetasListos) {
      r.clearDepth();
      this.camara.near = Math.max(0.0004, this.dist * 0.01);
      this.camara.far = this.dist * 40 + 8;
      this.camara.updateProjectionMatrix();
      this.camara.layers.set(1);
      r.render(this.scene, this.camara);
      this.camara.layers.set(0);
    }
    if (k > 0 && this.ciudad) {
      // la ciudad se dibuja aparte y se abre paso sobre el planeta
      const { rt, e } = this.prepararPaso(), s = suave(k);
      r.setRenderTarget(rt);
      r.clear();
      this.ciudad.dibujar(r, t, dt, 1 - s);
      r.setRenderTarget(null);
      e.mat.uniforms['uTex'].value = rt.texture;
      this.pasar(e, k, t);
    }
    else if (this.nube > 0 && this.nubesListas) this.pasar(this.prepararPaso().e, 0, t);
    // en un viaje los nombres no se alcanzan a leer y moverlos en cada cuadro es lo que mas lo traba: se apagan juntos y vuelven al llegar
    if (callar) { if (t - this.desdeCallados < 200) this.seguirEtiquetas(); }
    else if (this.dentro || this.uEntra.value < 0.72) this.ocultarEtiquetas(); else if (this.calidad.nivel < 2 || !this.viaje || this.vueltaNombres++ % 2) this.moverEtiquetas(); // al entrar, primero las luces y luego los nombres
  }

  /** Encima del planeta: las nubes de la bajada y, por el hueco que se abre, la ciudad. */
  private pasar(e: { scene: THREE.Scene; mat: THREE.ShaderMaterial; camara: THREE.Camera }, k: number, t: number) {
    const u = e.mat.uniforms;
    u['uK'].value = k;
    u['uNube'].value = suave(this.nube) * 0.97;
    u['uViento'].value = Math.min(9, Math.max(0, t - this.entradaCiudad) / 1000);
    u['uAspecto'].value = this.ancho / this.alto;
    (u['uCentro'].value as THREE.Vector2).set(0.5 + this.desplazar[0], 0.5 - this.desplazar[1]);
    this.renderer.render(e.scene, e.camara);
  }

  /** Como pintar las estrellas por explorar en esta version, y donde no caben. */
  dibujoExplorar(n: NombreVersion = this.version.nombre) {
    const v = VERSIONES[n];
    return { rampa: v.rampa.map((h) => crudo(h).toArray()), verdad: v.verdad, brillo: v.brillo, sectores: this.datos.autores.map((a) => [a.xyz[0], a.xyz[2], a.r + 0.06]) };
  }

  /** Entran las estrellas de verdad (un poeta cada una) y se retiran las de relleno. */
  private explorar: { capa: Capa; pos: Float32Array; en: number; total: number } | null = null;
  private relleno!: Capa;
  private tinta = new THREE.Color();
  /** El color de cada estrella por explorar en otra version; lo calcula su obrero. */
  tenirExplorar(col: Float32Array) {
    const a = this.explorar?.capa.puntos.geometry.getAttribute('aColor') as THREE.BufferAttribute | undefined, x = this.encendida;
    if (!a || a.array.length !== col.length) return;
    if (x) { x.c = [col[x.i * 3], col[x.i * 3 + 1], col[x.i * 3 + 2]]; if (x.i < this.explorar!.total) col.set([1, 0.86, 0.6], x.i * 3); }
    a.set(col); a.needsUpdate = true;
    this.pedirCuadro();
  }
  ponerExplorar(e: { total: number; pos: Float32Array; col: Float32Array; tam: Float32Array; fase: Float32Array }) {
    if (this.muerta) return;
    const g = new THREE.BufferGeometry(), k = this.movil ? 1.7 : 1, n = e.tam.length; // `total` no cuenta las que no se pueden leer, que van al final
    if (this.movil) for (let i = 0; i < n; i++) e.tam[i] *= k;
    g.setAttribute('position', new THREE.BufferAttribute(e.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(e.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(e.tam, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(e.fase, 1));
    g.setAttribute('aLoseta', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    const de = this.relleno, m = (de.puntos.material as THREE.ShaderMaterial).clone();
    m.uniforms['uTex'].value = de.u['uTex'].value;
    m.uniforms['uEntra'] = this.uEntra;
    m.uniforms['uOpacidad'].value = 0;
    m.uniforms['uCerca'].value = 0.3;
    m.uniforms['uMax'].value = 90;
    const capa: Capa = { puntos: new THREE.Points(g, m), u: m.uniforms, opacidad: 0, difusa: false, max: 64 };
    capa.puntos.frustumCulled = false;
    capa.puntos.renderOrder = de.puntos.renderOrder;
    // en el lugar del relleno: antes del polvo oscuro, que tambien las tapa
    this.scene.add(capa.puntos);
    this.scene.children.splice(this.scene.children.indexOf(de.puntos) + 1, 0, this.scene.children.pop()!);
    this.capas.push(capa);
    this.escalar(capa);
    this.explorar = { capa, pos: e.pos, en: this.ahora(), total: e.total };
    this.host.dataset['explorar'] = String(e.total);
    this.pedirCuadro();
  }
  private pasoExplorar(ahora: number, mov: boolean) {
    const x = this.explorar;
    if (!x) return;
    const k = mov ? Math.min(1, (ahora - x.en) / 1.6) : 1, g = this.relleno.puntos.geometry, n = g.getAttribute('position').count;
    x.capa.u['uOpacidad'].value = suave(k);
    if (k < 1) { this.relleno.u['uOpacidad'].value *= 1 - 0.5 * suave(k); this.pedirCuadro(); }
    else if (g.drawRange.count === Infinity) g.setDrawRange(0, Math.floor(n * 0.15)); // solo queda el resplandor del nucleo
  }
  dondeEstrella(i: number): [number, number, number] | null {
    const p = this.explorar?.pos;
    return p ? [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] : null;
  }
  /** La estrella escogida se enciende; las demas siguen tenues. */
  private encendida: { i: number; tam: number; c: number[] } | null = null;
  encenderEstrella(i: number | null) {
    const g = this.explorar?.capa.puntos.geometry;
    if (!g || this.encendida?.i === i) return;
    const tam = g.getAttribute('aSize') as THREE.BufferAttribute, col = g.getAttribute('aColor') as THREE.BufferAttribute, x = this.encendida;
    if (x) { tam.setX(x.i, x.tam); col.setXYZ(x.i, x.c[0], x.c[1], x.c[2]); }
    this.encendida = i === null ? null : { i, tam: tam.getX(i), c: [col.getX(i), col.getY(i), col.getZ(i)] };
    if (i !== null) { tam.setX(i, this.movil ? 44 : 30); if (i < this.explorar!.total) col.setXYZ(i, 1, 0.86, 0.6); }
    tam.needsUpdate = col.needsUpdate = true;
    this.pedirCuadro();
  }
  /** Se acerca a una estrella por explorar, sin entrar a ningun sector. */
  irAEstrella(i: number) {
    const p = this.dondeEstrella(i);
    this.encenderEstrella(i);
    if (p) this.viajar(new THREE.Vector3(...p), Math.min(this.dist, this.movil ? 5.2 : 4.2), Math.max(0.5, Math.min(1, this.pitch)), this.yaw);
  }
  private estrellaEn(x: number, y: number, margen: number): number {
    const p = this.explorar?.pos;
    if (!p) return -1;
    const m = this.tmpM.multiplyMatrices(this.camara.projectionMatrix, this.camara.matrixWorldInverse).elements, W = this.ancho / 2, H = this.alto / 2;
    let mejor = -1, md = margen * margen;
    for (let i = 0, k = 0; k < p.length; i++, k += 3) {
      const X = p[k], Y = p[k + 1], Z = p[k + 2], w = m[3] * X + m[7] * Y + m[11] * Z + m[15];
      if (w <= 0.05) continue;
      const dx = ((m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w + 1) * W - x;
      if (dx > margen || dx < -margen) continue;
      const dy = (1 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w) * H - y, d = dx * dx + dy * dy;
      if (d < md) { md = d; mejor = i; }
    }
    return mejor;
  }
  private tmpM = new THREE.Matrix4();

  /** La estrella del sector o del planeta abierto. */
  private solAbierto() {
    const id = this.planetaAbierto?.a ?? this.sectorFijo, a = id ? this.datos.autores.find((x) => x.id === id) : null;
    return a ? { id: a.id, p: this.posAutor.get(a.id)!, r: a.r } : null;
  }

  /** Autor, poema o ciudad mas cercano a un punto de la pantalla, o null. Los idiomas atenuados no cuentan. */
  blanco(x: number, y: number, margen = 0): Blanco | null {
    const visA = this.capaAutores.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
    let autor: Autor | null = null, da = Math.max(18, margen) ** 2;
    const medir2 = (pos: THREE.Vector3) => {
      this.tmp.copy(pos).project(this.camara);
      return this.tmp.z > 1 ? Infinity : ((this.tmp.x * 0.5 + 0.5) * this.ancho - x) ** 2 + ((-this.tmp.y * 0.5 + 0.5) * this.alto - y) ** 2;
    };
    this.datos.autores.forEach((a, i) => {
      if (visA.getX(i) < 0.5) return;
      const d = medir2(this.posAutor.get(a.id)!);
      if (d < da) { da = d; autor = a; }
    });
    if (this.planetaAbierto && this.planetas.ciudades.length) {
      const p = this.planetaAbierto, R = radioPlaneta(p.n), C = this.posPoema.get(p.id)!;
      let mejor = -1, md = Math.max(28, margen) ** 2;
      this.planetas.ciudades.forEach((c, k) => {
        const pos = C.clone().addScaledVector(c.direccion, R);
        if (this.tmp.copy(this.camara.position).sub(pos).dot(c.direccion) < 0) return;
        const d = medir2(pos);
        if (d < md) { md = d; mejor = k; }
      });
      if (mejor >= 0) return { tipo: 'ciudad', indice: mejor };
    }
    const poema = this.tocar(x, y, margen);
    if (autor && (!poema || da < 8 * 8 || this.dist > 9)) return { tipo: 'autor', autor };
    if (poema) return { tipo: 'poema', poema };
    // con un sector o un planeta abierto no estorban
    const e = this.planetaAbierto || this.sectorFijo ? -1 : this.estrellaEn(x, y, margen > 1000 ? 0 : Math.max(this.movil ? 18 : 9, Math.min(margen, 30)));
    return e >= 0 ? { tipo: 'estrella', indice: e } : null;
  }

  /** Poema mas cercano a un punto de la pantalla (para tocar), o null. */
  private tocar(x: number, y: number, margen = 0): Poema | null {
    let mejor: Poema | null = null, md = Math.max(this.movil ? 26 : 18, margen) ** 2, anillo: Poema | null = null, da = Infinity;
    const foco = this.alto / 2 / Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    for (let i = 0; i < this.datos.poemas.length; i++) {
      if (this.visIdioma[i] < 0.5) continue;
      const p = this.datos.poemas[i], centro = this.posPoema.get(p.id)!;
      this.tmp.copy(centro).project(this.camara);
      if (this.tmp.z > 1) continue;
      const d = ((this.tmp.x * 0.5 + 0.5) * this.ancho - x) ** 2 + ((-this.tmp.y * 0.5 + 0.5) * this.alto - y) ** 2;
      // un planeta grande en pantalla se toca en todo su disco
      const r = this.planetas.activos.has(p.id) ? (radioPlaneta(p.n) / Math.max(1e-4, centro.distanceTo(this.camara.position))) * foco : 0;
      const dd = r ? Math.max(0, Math.sqrt(d) - r) ** 2 : d;
      if (dd < md) { md = dd; mejor = p; }
      // sus anillos tambien son el planeta, si no hay otro mundo debajo
      if (r && d < (r * alcance(p) * 0.9) ** 2 && d < da) { da = d; anillo = p; }
    }
    return mejor ?? anillo;
  }
}

const recortar = (t: string, tope = 34) => (t.length > tope ? t.slice(0, tope - 2).replace(/[\s,;:.]+\S*$/, '').replace(/[\s,;:.]+$/, '') + '…' : t);
/** Cuanto mide el mundo de un poema con todo y anillos, en radios de su planeta. */
const alcance = (p: Poema) => (!p.p?.length ? 1 : p.p.length > 20 ? 3.3 : 2.25); // mas de veinte partes, dos anillos
