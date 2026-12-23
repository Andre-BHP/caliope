import * as THREE from 'three';
import { bvDeAutor, colorEstrella, NEBULOSA } from './estilos';
import { CiudadVerso } from './ciudad';
import { familiaDe, semilla, sorteo, TipoCiudad } from './mundos';
import { Ciudad, crudo, NUNCA, Planetas, segundoColor, TRANSICION } from './planetas';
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
uniform float uTime; uniform float uPx; uniform float uTw; uniform float uEscala; uniform float uMax; uniform float uCerca;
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

/** Ultima pasada al entrar o salir de una ciudad: la ciudad se abre desde el centro, como al cruzar nubes. */
const PASO_F = /* glsl */ `
uniform sampler2D uTex; uniform float uK; uniform float uAspecto; uniform vec2 uCentro; uniform vec3 uNiebla;
varying vec2 vUv;
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = (vUv - uCentro) * vec2(uAspecto, 1.0);
  float r = length(p) / length(vec2(uAspecto, 1.0) * 0.62) + (ruido(p * 3.0 + 4.0) * 0.65 + ruido(p * 8.0) * 0.35 - 0.5) * 0.42;
  float a = smoothstep(r - 0.34, r + 0.3, uK * 1.9 - 0.4);
  vec3 c = texture2D(uTex, vUv).rgb;
  // en el borde de la abertura queda la niebla violeta de la atmosfera
  c = mix(c, uNiebla, (1.0 - a) * 0.75);
  gl_FragColor = vec4(c, a);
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
/** Que silueta le toca a cada mundo (familiaDe). */
const LOSETA = [1, 2, 3, 0, 0, 3];

/** Destello de autor: paradas del degradado de Arriba, mas dos rayos finos. */
function* texturaDestello(): Generator<void, THREE.Texture> {
  const paradas: [number, number][] = [[0, 1], [0.14, 1], [0.2, 0.5], [0.4, 0.13], [1, 0]];
  const alfa = (d: number) => {
    for (let k = 1; k < paradas.length; k++)
      if (d <= paradas[k][0]) { const [d0, a0] = paradas[k - 1], [d1, a1] = paradas[k]; return a0 + ((a1 - a0) * (d - d0)) / (d1 - d0); }
    return 0;
  };
  return textura((yield* pintar(256, (x, y, d) => {
    const rayo = Math.max(0, 1 - Math.abs(x) * 60) * Math.max(0, 1 - Math.abs(y)) ** 1.6 + Math.max(0, 1 - Math.abs(y) * 60) * Math.max(0, 1 - Math.abs(x)) ** 1.6;
    return [1 - d / 0.2, alfa(d) * 0.9 + rayo * 0.5];
  }))!);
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
  difusa: boolean; // nubes y polvo: se aplacan de cerca, para que el disco visto de canto no se queme
  u: Record<string, THREE.IUniform>;
}

interface Punto { xyz: ArrayLike<number>; c: THREE.Color | [number, number, number]; tam: number; fase: number; loseta?: number }

/** Lo que se toco o se senalo en la pantalla. */
export type Blanco = { tipo: 'poema'; poema: Poema } | { tipo: 'autor'; autor: Autor } | { tipo: 'ciudad'; indice: number };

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
  lado: number; // ultimo lugar que uso (0 derecha, 1 izquierda, 2 abajo, 3 arriba); -1 oculta
  propia: number; // de que sector o planeta es (para el nivel)
}

/** Distancias de camara con la galaxia entera a la vista. */
const LEJOS = { escritorio: 20.5, movil: 30 };
// en el celular la galaxia se ve mas desde arriba: llena mejor una pantalla alta
const PITCH_GALAXIA = typeof innerWidth === 'number' && innerWidth < 760 ? 1.02 : 0.8;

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

const CIRILICO = /[\u0400-\u052f]/, SOLO_HAN = /^[\u3000-\u303f\u3400-\u9fff\uff00-\uffef\u{20000}-\u{2ffff}…]+$/u;

/** Cede el hilo: lo que la persona haga entra antes que el paso siguiente. */
const respiro = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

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
  private dist = this.movil ? LEJOS.movil : LEJOS.escritorio;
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

  constructor(private host: HTMLElement, private capaEtiquetas: HTMLElement, private datos: Galaxia, private rotulos: Rotulos, opciones: { quieto?: boolean }) {
    this.quieto = !!opciones.quieto;
    this.porId = new Map(datos.poemas.map((p) => [p.id, p]));
    this.visIdioma = new Float32Array(datos.poemas.length).fill(1);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    // leer el registro de cada sombreador detiene la pagina (hasta segundos en un celular lento); para depurar: ?sombreadores
    this.renderer.debug.checkShaderErrors = location.search.includes('sombreadores');
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    host.appendChild(this.renderer.domElement);
    for (const p of datos.poemas) this.posPoema.set(p.id, new THREE.Vector3(...p.xyz));
    for (const a of datos.autores) this.posAutor.set(a.id, new THREE.Vector3(...a.xyz));
  }

  /** Crea la escena por pasos cortos, dejando respirar a la pagina entre uno y otro. */
  static async crear(...x: ConstructorParameters<typeof Escena>): Promise<Escena> {
    await respiro();
    const e = new Escena(...x);
    await respiro();
    let t0 = performance.now();
    for (const _ of e.construir()) if (performance.now() - t0 > 10) { await respiro(); t0 = performance.now(); }
    for (const a of e.datos.autores) {
      e.medirTexto(e.rotulos.letrero(a), 'etiqueta de-autor' + (a.n >= 25 ? ' grande' : ''));
      if (performance.now() - t0 > 10) { await respiro(); t0 = performance.now(); }
    }
    await respiro();
    e.medir();
    await respiro();
    await e.compilar(e.scene, e.camara);
    // primera vuelta capa por capa: subir todo a la tarjeta en un solo cuadro detenia la pagina
    const capas = e.scene.children.filter((c) => c.visible);
    capas.forEach((c) => (c.visible = false));
    for (const c of capas) { await respiro(); c.visible = true; e.renderer.render(e.scene, e.camara); e.renderer.clear(); c.visible = false; }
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
    return !!reduceMotion?.matches || this.quieto;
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
    this.medirDeAntemano();
    // de uno en uno: planetas, ciudad y paso
    await this.calma();
    await this.alistarPlanetas();
    await this.calma();
    await this.alistarCiudad();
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
  private compilar(s: THREE.Scene, c: THREE.Camera) {
    return this.renderer.compileAsync(s, c).then(() => undefined, () => undefined);
  }

  private planetasListos = false;
  private preparandoPlanetas: Promise<void> | null = null;
  /** Mientras no estan listos, los poemas siguen siendo puntos de luz. */
  private alistarPlanetas(): Promise<void> {
    return (this.preparandoPlanetas ??= (async () => {
      const s = new THREE.Scene();
      s.add(...this.planetas.muestras());
      await this.compilar(s, this.camara);
      if (this.muerta) return;
      this.planetasListos = true;
      this.planetas.nacer(this.sinMovimiento ? -10 : this.ahora());
      this.sincronizarPuntos();
      this.host.dataset['planetas'] = 'listos';
      this.rearmar();
    })());
  }

  private ciudadLista = false;
  private preparandoCiudad: Promise<void> | null = null;
  /** Mientras no esta lista, el paso a la ciudad espera sobre el planeta. */
  private alistarCiudad(): Promise<void> {
    return (this.preparandoCiudad ??= (async () => {
      const c = this.prepararCiudad();
      await respiro();
      const { rt, e } = this.prepararPaso();
      await respiro();
      if (this.muerta) return;
      this.renderer.setRenderTarget(rt);
      const uno = this.compilar(c.scene, c.camara);
      this.renderer.setRenderTarget(null);
      await uno;
      await this.compilar(c.scene, c.camara);
      await this.compilar(e.scene, e.camara);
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
      uLosetas: { value: op.losetas ?? 1 }, uNucleo: { value: op.nucleo ?? 1 }, uOpacidad: { value: op.opacidad ?? 1 }, uReloj: { value: 0 },
    };
    const m = new THREE.ShaderMaterial({
      uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      defines: op.esfera ? { CON_ESFERA: '' } : {},
    });
    const c = { puntos: new THREE.Points(g, m), u, opacidad: op.opacidad ?? 1, difusa: !!op.cerca };
    c.puntos.frustumCulled = false;
    this.scene.add(c.puntos);
    // al arrancar aparece una por cuadro (dibujar): subir todas de golpe detiene la pagina
    if (!this.empezada) { c.puntos.visible = false; this.porAparecer.push(c); }
    this.capas.push(c);
    this.escalar(c);
    return c;
  }

  private *construir(): Generator<void> {
    this.planetas = new Planetas(new Map(this.datos.autores.map((a) => [a.id, a])), new Map(this.datos.poemas.map((p) => [p.id, p.l])), this.movil);
    this.scene.add(this.planetas.grupo);
    yield;
    const e = NEBULOSA, azar = sorteo(11), gauss = () => (azar() + azar() + azar() - 1.5) / 1.5;
    const color = (h: string) => crudo(h), brazos = e.brazos.map(color), nucleo = color(e.nucleo), violeta = color(e.nube);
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
    }
    yield;
    // 2. nubes grandes a lo largo de los brazos y resplandor del nucleo
    {
      const pts: Punto[] = [];
      const N = this.movil ? 70 : 170;
      for (let i = 0; i < N; i++) {
        const b = i % 3, t = 0.06 + 0.94 * azar(), k = 0.5 + azar() * 0.7;
        const c = brazos[b].clone().lerp(i % 7 === 0 ? color('#3f8fb8') : violeta, azar() * 0.6).lerp(nucleo, Math.max(0, 0.45 - t));
        pts.push({ xyz: enBrazo(b, t, 0.7), c: c.multiplyScalar(k), tam: 230 + azar() * 260, fase: azar() * 10 });
      }
      yield;
      this.capa(pts, yield* texturaNube(0.75), { opacidad: this.movil ? 0.21 : 0.17, max: this.movil ? 230 : 380, cerca: 6, titilar: 0.15, nucleo: 0 });
      yield;
      this.capa([{ xyz: [0, 0, 0], c: nucleo, tam: 900, fase: 0 }, { xyz: [0, 0, 0], c: color('#ffb27a'), tam: 420, fase: 0 }], yield* texturaNube(), { opacidad: 0.34, max: 640, cerca: 5, titilar: 0, nucleo: 0 });
    }
    yield;
    // 3. polvo de la galaxia (dis-013): tres brazos en espiral, los mismos que siguen los sectores
    {
      const pts: Punto[] = [], N = this.movil ? 11000 : 26000;
      for (let i = 0; i < N; i++) {
        if (i % 1500 === 0) yield;
        let xyz: [number, number, number], c: THREE.Color, k: number;
        if (i < N * 0.15) {
          const r = Math.abs(gauss()) * 1.7, th = azar() * Math.PI * 2;
          xyz = [Math.cos(th) * r, gauss() * 0.5 * (1 - r / 2.4), Math.sin(th) * r];
          c = nucleo.clone(); k = 0.4 + azar() * 0.6;
        } else {
          const b = i % 3, t = azar() ** 0.78, fino = i % 5 < 3;
          xyz = enBrazo(b, t, fino ? 0.26 + 0.3 * t : 0.8 + 1.1 * t);
          c = brazos[b].clone().lerp(nucleo, Math.max(0, 0.55 - t)); k = (fino ? 0.72 : 0.24) + azar() * 0.6;
          if (azar() < 0.05) { c.lerp(new THREE.Color(1, 1, 1), 0.6); k = 1; }
        }
        pts.push({ xyz, c: c.multiplyScalar(k), tam: (3.2 + azar() ** 2 * 8.5) * (this.movil ? 1.7 : 1), fase: azar() * 10 });
      }
      yield;
      this.capa(pts, yield* texturaHalo(), { cerca: 1.4, max: this.movil ? 13 : 10 });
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
      this.scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(e.constelacion), transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending })));
    }
    yield;
    // 5. nebulosa: una nube tenue por sector, del color de su idioma
    {
      const pts: Punto[] = [], idioma: string[] = [];
      for (const a of this.datos.autores)
        for (let k = 0; k < (this.movil ? 1 : 2); k++) {
          idioma.push(a.idioma);
          pts.push({
            xyz: [a.xyz[0] + (azar() - 0.5) * a.r, a.xyz[1] + (azar() - 0.5) * a.r * 0.4, a.xyz[2] + (azar() - 0.5) * a.r],
            c: color(e.idioma[a.idioma]).lerp(violeta, 0.25 + azar() * 0.4), tam: 90 + a.r * 260 + azar() * 60, fase: azar() * 10,
          });
        }
      yield;
      this.capaNube = { capa: this.capa(pts, yield* texturaNube(0.5), { opacidad: this.movil ? 0.2 : 0.14, max: 420, cerca: 2.2, titilar: 0.3, nucleo: 0 }), idioma };
    }
    yield;
    // 6. poemas: de lejos ya se distinguen por silueta, tamano y tono
    const siluetas = yield* texturaPlanetas();
    yield;
    const puntos: Parameters<typeof this.capa>[0] = [];
    for (const p of this.datos.poemas) {
      puntos.push({ xyz: p.xyz, c: color(e.idioma[p.l]).lerp(segundoColor(p), 0.28), tam: 11 + radioPlaneta(p.n) * 330, fase: semilla(p.id) * 10, loseta: LOSETA[familiaDe(p)] });
      if (puntos.length % 60 === 0) yield;
    }
    this.capaPoemas = this.capa(puntos, siluetas, { losetas: 4, esfera: true, titilar: 0.55 });
    yield;
    // 7. autores: la estrella de cada sector
    this.capaAutores = this.capa(this.datos.autores.map((a) => {
      const [r, g, b] = colorEstrella(bvDeAutor(a.muerte));
      return { xyz: a.xyz, c: [r / 255, g / 255, b / 255] as [number, number, number], tam: 40 * (0.7 + Math.sqrt(a.n / 30) * 0.45), fase: azar() * 10 };
    }), yield* texturaDestello(), { max: 150, titilar: 0.5 });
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
        e = { el: null, texto: l.texto, clases, lang: l.lang, pos: new THREE.Vector3(...l.xyz), peso: l.peso, ancho, alto, radio: l.radio ?? 0, clase: l.clase.split(' ')[0], normal: l.normal, ultimo: '0', lado: -1, propia: 0 };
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
    return (e.el = el);
  }

  /** Letra de cada clase de nombre, leida una vez. */
  private letras = new Map<string, { font: string; tam: number; entre: string; alto: number; mayus: boolean }>();
  private regla = document.createElement('canvas').getContext('2d')!;
  private medidas = new Map<string, [number, number]>();
  /** Mide el nombre con un lienzo: leer offsetWidth obligaria a acomodar toda la pagina a media animacion. */
  private medirTexto(texto: string, clase: string): [number, number] {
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
    this.regla.font = l.font;
    this.regla.letterSpacing = l.entre;
    const m: [number, number] = [Math.ceil(this.regla.measureText(l.mayus ? texto.toUpperCase() : texto).width) + 1, Math.ceil(l.alto)];
    this.medidas.set(k, m);
    return m;
  }

  /** Llego una letra (la cirilica se baja al primer titulo ruso): las medidas hechas con otra no valen. */
  private volverAMedir = () => {
    for (const k of this.medidas.keys()) if (CIRILICO.test(k)) this.medidas.delete(k);
    for (const e of this.etiquetas) if (CIRILICO.test(e.texto)) [e.ancho, e.alto] = this.medirTexto(e.texto, e.clases);
    this.pedirCuadro();
  };

  /** Mide todos los titulos en ratos libres: la primera vez que se mide ruso o chino el sistema busca la letra y tarda. */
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
    const galaxia = this.dist > 8, planeta = !!this.planetaAbierto;
    const max = this.ancho < 700 ? (galaxia ? 8 : 10) : galaxia ? 15 : 12;
    // con la galaxia entera los nombres se reparten; de cerca basta que no se toquen
    const [ax, ay] = galaxia ? (this.ancho < 700 ? [14, 26] : [44, 34]) : [10, 8];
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
      const e = v.e, detras = !!e.normal && v3.copy(ojo).sub(e.pos).dot(e.normal) < 0.45 * v3.length();
      let sirve = !detras && v.z < 1 && v.x > 4 && v.y > 4 && v.x < this.ancho - 4 && v.y < this.alto - 4 && (n < max || e.peso >= 1000);
      // un planeta que apenas mide unos pixeles aun no lleva nombre; en un planeta abierto, los vecinos se callan
      if (sirve && e.clase.startsWith('de-planeta') && (v.r < 3.2 || (planeta && v.r < 14))) sirve = false;
      if (sirve && e.clase === 'de-autor' && planeta && e.peso < 400) sirve = false;
      if (sirve && e.clase.startsWith('de-ciudad') && deCiudad >= (this.ancho < 700 ? 3 : 5)) sirve = false;
      let caja: Caja | null = null, lado = -1;
      if (sirve) {
        const w = e.ancho, h = e.alto, g = v.r + (e.clase.startsWith('de-ciudad') ? 3 : e.radio ? 7 : 11);
        const lugares: Caja[] = [[v.x + g, v.y - h / 2, w, h], [v.x - g - w, v.y - h / 2, w, h], [v.x - w / 2, v.y + g, w, h], [v.x - w / 2, v.y - g - h, w, h]];
        // el planeta abierto lleva su nombre arriba, como titulo
        const orden = e.clase === 'de-poema' && e.radio ? [3, 2, 0, 1] : e.clase.endsWith('con-anillos') ? [2, 3, 0, 1] : [0, 1, 2, 3];
        if (e.lado > 0) orden.unshift(e.lado);
        for (const k of orden) {
          const c = lugares[k], holgada: Caja = [c[0] - ax, c[1] - ay, c[2] + ax * 2, c[3] + ay * 2];
          if (c[0] < borde || c[1] < borde || c[0] + w > this.ancho - borde || c[1] + h > this.alto - borde || ocupado.some((o) => chocan(holgada, o))) continue;
          // no se escribe encima de otro planeta (las ciudades si van sobre el suyo)
          if (!e.clase.startsWith('de-ciudad') && discos.some((q) => { if (Math.abs(q.x - v.x) + Math.abs(q.y - v.y) < 1.5) return false; // su propio mundo
            const dx = Math.max(c[0] - q.x, 0, q.x - c[0] - w), dy = Math.max(c[1] - q.y, 0, q.y - c[1] - h); return dx * dx + dy * dy < (q.r * 0.96 + (e.clase.startsWith('de-planeta') ? 13 : 0)) ** 2; })) continue; // y un titulo no queda a la misma distancia de dos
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
        estilo = `translate(${caja[0].toFixed(1)}px, ${caja[1].toFixed(1)}px)|${op.toFixed(2)}`;
      }
      e.lado = lado;
      // solo se toca el DOM si cambio algo
      if (estilo !== e.ultimo) {
        const entraba = e.ultimo === '0';
        e.ultimo = estilo;
        const [tr, op] = estilo.split('|');
        if (op) { const el = e.el ?? this.crearNombre(e); if (entraba) el.classList.remove('sale'); el.style.transform = tr; el.style.opacity = op; } else if (e.el) { e.el.classList.add('sale'); e.el.style.opacity = '0'; }
      }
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
    this.sincronizarPuntos();
    // nombres de los planetas de esos sectores (y de las ciudades del planeta abierto)
    this.etiquetasCerca = [
      // con un sector abierto solo se nombran sus planetas: los de otro autor se confundian con ellos
      ...poemas.filter((p) => p.id !== this.planetaAbierto?.id && (!this.sectorFijo || p.a === this.sectorFijo)).map((p) => ({ texto: recortar(this.rotulos.titulo(p)), clase: p.p?.length ? 'de-planeta con-anillos' : 'de-planeta', xyz: p.xyz, radio: radioPlaneta(p.n), peso: 300 + Math.min(p.n, 400) / 10 + (p.a === this.sectorFijo ? 60 : 0), lang: this.rotulos.langTitulo(p) })),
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
  /** Pide cambiar los planetas a la vista: se hace una sola vez, en el cuadro siguiente, aunque se pida varias. */
  private rearmar() {
    this.sectoresActivos = '?';
    this.porRearmar = true;
    this.pedirCuadro();
  }

  /** Sector elegido (autor abierto): se queda con sus planetas aunque la camara se aleje. */
  fijarSector(id: string | null) {
    this.sectorFijo = id;
    this.planetas.destacado = id;
    this.rearmar();
  }

  /** Abre un planeta: aparecen sus ciudades (una por parte, o por estrofa en los poemas cortos). */
  abrirPlaneta(p: Poema | null, partes: { nombre: string; lang?: string; versos: number; tipo: TipoCiudad }[] = []): Ciudad[] {
    if (p !== this.planetaAbierto) this.vaiven = 0;
    this.planetaAbierto = p;
    if (p) this.planetas.abrir(p, partes, this.sinMovimiento ? -10 : this.ahora());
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
        uniforms: { uTex: { value: null }, uK: { value: 0 }, uAspecto: { value: 1 }, uCentro: { value: new THREE.Vector2(0.5, 0.5) }, uNiebla: { value: crudo('#2a2150') } },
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
    if (p) c.situar(NEBULOSA.idioma[p.l], segundoColor(p), this.planetas.ciudades[indice]?.tipo ?? 'caserío', p.l === 'zh' ? 'zh' : this.datos.autores.find((a) => a.id === p.a)?.pais === 'México' ? 'mx' : 'eu');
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
      new THREE.LineBasicMaterial({ color: new THREE.Color(NEBULOSA.camino), transparent: true, opacity: 0.42, depthWrite: false, depthTest: false }),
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
    this.viajar(e.center, Math.min(this.movil ? LEJOS.movil : LEJOS.escritorio, Math.max(2.2, e.radius * (this.movil ? 4.4 : 3))), 0.85, this.yaw);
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
    this.correr();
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
    const cerca = this.datos.poemas.filter((q) => q.id !== p.id && this.posPoema.get(q.id)!.distanceTo(c) < d * 1.2);
    let mejor = v, menos = Infinity;
    for (const [giro, sube] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.3], [0, -0.3], [0.5, 0], [-0.5, 0], [0.4, 0.3], [-0.4, 0.3], [0.8, 0], [-0.8, 0], [0, 0.6], [0.8, 0.4], [-0.8, 0.4], [1.2, 0], [-1.2, 0]]) {
      const yaw = v.yaw + giro, pitch = Math.max(-1.2, Math.min(1.2, v.pitch + sube));
      let tapa = 0;
      for (const mece of [0, VAIVEN, -VAIVEN]) {
        ojo.set(Math.cos(pitch) * Math.sin(yaw + mece), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw + mece)).multiplyScalar(d).add(c);
        hacia.copy(c).sub(ojo).normalize();
        for (const q of cerca) {
          otro.copy(this.posPoema.get(q.id)!).sub(ojo);
          if (otro.dot(hacia) > d) continue; // detras no estorba
          const r = radioPlaneta(q.n) * (q.p?.length ? 1.6 : 1.1);
          const falta = Math.asin(Math.min(1, R / d)) + Math.asin(Math.min(1, r / otro.length())) - otro.angleTo(hacia);
          if (falta > 0) tapa += falta;
        }
      }
      if (tapa < menos - 0.01) { menos = tapa; mejor = { yaw, pitch }; }
      if (!tapa) break;
    }
    return mejor;
  }

  enfocar(xyz: [number, number, number] | null, dist?: number) {
    if (!xyz) return this.viajar(new THREE.Vector3(), this.movil ? LEJOS.movil : LEJOS.escritorio, PITCH_GALAXIA, this.yaw);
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
      const dx = e.clientX - antes[0], dy = e.clientY - antes[1];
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
      'Cien años luz, galaxia de poemas: cada autor es un sector y cada poema un planeta. Flechas para girar, más y menos para acercar y alejar, Entrar para abrir lo que está al centro, cero para ver toda la galaxia. También puedes usar la búsqueda.',
      'Cien años luz, a galaxy of poems: each author is a sector and each poem a planet. Arrows to turn, plus and minus to zoom, Enter to open what is at the centre, zero to see the whole galaxy. You can also use the search box.');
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
  private escalar(c: Capa) {
    c.u['uPx'].value = this.px;
    c.u['uEscala'].value = Math.max(0.94, Math.min(this.alto, this.ancho * 1.1) / 900) * 3.4;
  }

  private medir() {
    const r = this.host.getBoundingClientRect();
    this.ancho = Math.max(1, Math.round(r.width));
    this.alto = Math.max(1, Math.round(r.height));
    this.px = Math.min(devicePixelRatio || 1, 1.5);
    if (this.renderer.getPixelRatio() !== this.px) this.renderer.setPixelRatio(this.px);
    this.renderer.setSize(this.ancho, this.alto, false);
    this.vista();
    for (const c of this.capas) this.escalar(c);
    this.ciudad?.medir(this.ancho, this.alto, this.desplazarMeta);
    this.vueltasZonas = 0;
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
    if (this.raf || this.pendiente) return;
    this.pendiente = true;
    requestAnimationFrame((t) => { this.pendiente = false; if (!this.raf) this.dibujar(t, 16); });
  }

  private ultimo = 0;
  private cuadro(t: number) {
    this.raf = 0;
    const dt = this.ultimo ? Math.min(64, t - this.ultimo) : 16, quieto = this.sinMovimiento;
    this.ultimo = t;
    if (!quieto && t > this.quietoHasta && !this.dentro) {
      // deriva lenta; ante un planeta abierto es un vaiven corto, para que ningun vecino termine enfrente
      if (this.planetaAbierto) { this.vaiven += dt * 0.00024; this.yaw += dt * 0.00024 * VAIVEN * Math.cos(this.vaiven); } else this.yaw += dt * 0.000035;
    }
    if (this.viaje) {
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
    const ps = this.paso;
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
  private dibujar(t: number, dt: number) {
    this.primera = false;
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
    this.planetas.paso(ahora, !mov, tiempo);
    this.moverCamino(mov ? ahora * 1000 : 6000);
    this.camara.position.set(Math.cos(this.pitch) * Math.sin(this.yaw) * this.dist, Math.sin(this.pitch) * this.dist, Math.cos(this.pitch) * Math.cos(this.yaw) * this.dist).add(this.centro);
    this.camara.lookAt(this.centro);
    this.camara.updateMatrixWorld();
    const vista = `${this.centro.x.toFixed(2)},${this.centro.y.toFixed(2)},${this.centro.z.toFixed(2)},${this.dist.toFixed(2)},${this.yaw.toFixed(1)}`;
    // durante un viaje basta revisar cada seis cuadros que sectores estan cerca
    if (this.porRearmar) { this.porRearmar = false; this.revisarSectores(); }
    else if (vista !== this.ultimaVista && (!this.viaje || this.vistasRevisadas++ % 6 === 0)) { this.ultimaVista = vista; if (!this.dentro) this.revisarSectores(); }
    // pasada 1: lo lejano (puntos, polvo, lineas); pasada 2: planetas y ciudades con su propio recorte
    r.clear();
    this.camara.near = Math.max(0.01, this.dist * 0.04);
    this.camara.far = 260;
    this.camara.updateProjectionMatrix();
    this.camara.layers.set(0);
    r.render(this.scene, this.camara);
    if (this.planetas.hay && !this.planetasListos) this.alistarPlanetas();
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
      e.mat.uniforms['uK'].value = k;
      e.mat.uniforms['uAspecto'].value = this.ancho / this.alto;
      (e.mat.uniforms['uCentro'].value as THREE.Vector2).set(0.5 + this.desplazar[0], 0.5 - this.desplazar[1]);
      r.render(e.scene, e.camara);
    }
    if (this.dentro) this.ocultarEtiquetas(); else this.moverEtiquetas();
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
    return poema ? { tipo: 'poema', poema } : null;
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

const recortar = (t: string, tope = 34) => (t.length > tope ? t.slice(0, tope - 2).replace(/[\s,;:.]+\S*$/, '') + '…' : t);
/** Cuanto mide el mundo de un poema con todo y anillos, en radios de su planeta. */
const alcance = (p: Poema) => (!p.p?.length ? 1 : p.p.length > 20 ? 3.3 : 2.25); // mas de veinte partes, dos anillos
