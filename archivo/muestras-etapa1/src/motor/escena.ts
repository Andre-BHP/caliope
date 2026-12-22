import * as THREE from 'three';
import { bvDeAutor, colorEstrella, Estilo } from './estilos';
import { CiudadVerso } from './ciudad';
import { Ciudad, crudo, Planetas } from './planetas';
import { Autor, Galaxia, Poema, radioPlaneta } from './tipos';

/*
 * Escena de la galaxia (Three.js).
 * - Estrellas con halo en una sola textura y titileo en el shader: carta iro-013
 *   (iroFactory de RemiH06, MIT; idea de shared/components/shui/bio-particles.js).
 * - Girar arrastrando y deriva lenta: carta iro-014 (iroFactory, shared/components/odysseus/sky-3d.js).
 * - Bucle que solo corre si hace falta: carta iro-002 (iroFactory, core/core.js, makeLoop).
 * - Destello de autor: degradado de «Mientras tanto, arriba» (src/motor/dibujo/noche.ts, MIT).
 * - Camino de luz con particulas: carta dis-145 de la baraja.
 * - Niveles de detalle por distancia: de lejos cada poema es un punto (una sola
 *   llamada de dibujo para todos); cerca de un sector, sus poemas pasan a ser
 *   esferas instanciadas (planetas.ts); en el planeta abierto aparecen las ciudades.
 *   Dos pasadas con planos de recorte distintos: lo lejano y lo cercano no pelean
 *   por la precision de profundidad.
 */

const reduceMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

const VERT = /* glsl */ `
attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute float aGlyph; attribute float aVis;
uniform float uTime; uniform float uPx; uniform float uTw; uniform float uEscala; uniform float uMax; uniform float uCerca;
varying vec3 vColor; varying float vA; varying float vGlyph;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = -mv.z;
  vColor = aColor; vGlyph = aGlyph;
  float tw = 1.0 - uTw * (0.28 + 0.28 * sin(uTime * (0.6 + fract(aPhase) * 1.1) + aPhase * 6.283));
  vA = tw * clamp(1.25 - d * 0.018, 0.5, 1.0) * aVis;
  // nubes y polvo se desvanecen al pasar junto a ellos (y no llenan la pantalla de cuadros enormes)
  if (uCerca > 0.0) { float k = smoothstep(uCerca * 0.25, uCerca, d); vA *= k; if (k < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } }
  gl_PointSize = min(aSize * uPx * uEscala / pow(d, 0.62) * (0.55 + 0.45 * aVis), uMax * uPx);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uTex; uniform float uRejilla; uniform float uAditivo; uniform float uOpacidad;
varying vec3 vColor; varying float vA; varying float vGlyph;
void main() {
  vec2 uv = gl_PointCoord;
  if (uRejilla > 1.0) uv = (vec2(mod(vGlyph, uRejilla), floor(vGlyph / uRejilla)) + uv) / uRejilla;
  vec4 t = texture2D(uTex, uv);
  float a = t.a * vA * uOpacidad;
  if (a < 0.004) discard;
  vec3 c = mix(vColor, vec3(1.0), t.r * uAditivo);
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
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Halo de iro-013: degradado radial pintado una vez. Canal R = nucleo blanco. */
function texturaHalo(): THREE.Texture {
  const [c, g] = lienzo(64);
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32;
      const a = d >= 1 ? 0 : d < 0.14 ? 1 : d < 0.4 ? 0.8 - (d - 0.14) * 1.9 : Math.max(0, 0.3 * (1 - d) ** 2);
      const r = Math.max(0, 1 - d / 0.16);
      const i = (y * 64 + x) * 4;
      img.data[i] = r * 255;
      img.data[i + 3] = Math.max(0, Math.min(1, a)) * 255;
    }
  g.putImageData(img, 0, 0);
  return textura(c);
}

/** Destello de autor: paradas del degradado de Arriba, mas dos rayos finos. */
function texturaDestello(): THREE.Texture {
  const [c, g] = lienzo(128);
  const img = g.createImageData(128, 128);
  const paradas: [number, number][] = [[0, 1], [0.2, 1], [0.27, 0.5], [0.45, 0.13], [1, 0]];
  const alfa = (d: number) => {
    for (let k = 1; k < paradas.length; k++)
      if (d <= paradas[k][0]) {
        const [d0, a0] = paradas[k - 1], [d1, a1] = paradas[k];
        return a0 + ((a1 - a0) * (d - d0)) / (d1 - d0);
      }
    return 0;
  };
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const dx = (x + 0.5 - 64) / 64, dy = (y + 0.5 - 64) / 64, d = Math.hypot(dx, dy);
      const rayo = Math.max(0, 1 - Math.abs(dx) * 34) * Math.max(0, 1 - Math.abs(dy)) + Math.max(0, 1 - Math.abs(dy) * 34) * Math.max(0, 1 - Math.abs(dx));
      const a = Math.min(1, alfa(d) * 0.9 + rayo * 0.35);
      const i = (y * 128 + x) * 4;
      img.data[i] = Math.max(0, 1 - d / 0.22) * 255;
      img.data[i + 3] = a * 255;
    }
  g.putImageData(img, 0, 0);
  return textura(c);
}

/** Estrella grabada para el atlas: disco, ocho rayos y un anillo fino. */
function texturaGrabado(): THREE.Texture {
  const [c, g] = lienzo(128);
  g.translate(64, 64);
  g.fillStyle = g.strokeStyle = '#fff';
  for (let k = 0; k < 8; k++) {
    const largo = k % 2 ? 34 : 56, ang = (k * Math.PI) / 4;
    g.beginPath();
    g.moveTo(Math.cos(ang + 0.16) * 9, Math.sin(ang + 0.16) * 9);
    g.lineTo(Math.cos(ang) * largo, Math.sin(ang) * largo);
    g.lineTo(Math.cos(ang - 0.16) * 9, Math.sin(ang - 0.16) * 9);
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, 12, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(0, 0, 20, 0, Math.PI * 2);
  g.stroke();
  return textura(c);
}

/** Punto de tinta con borde irregular, como impreso. */
function texturaTinta(): THREE.Texture {
  const [c, g] = lienzo(64);
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const ang = Math.atan2(y - 32, x - 32);
      const borde = 0.5 + 0.03 * Math.sin(ang * 5) + 0.02 * Math.sin(ang * 11 + 1);
      const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 64;
      const a = Math.max(0, Math.min(1, (borde * 0.62 - d) * 40));
      img.data[(y * 64 + x) * 4 + 3] = a * 235;
    }
  g.putImageData(img, 0, 0);
  return textura(c);
}

/** Nube gaussiana, sin nucleo blanco. */
function texturaNube(): THREE.Texture {
  const [c, g] = lienzo(64);
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32;
      img.data[(y * 64 + x) * 4 + 3] = d >= 1 ? 0 : Math.exp(-d * d * 4.2) * (1 - d) * 255;
    }
  g.putImageData(img, 0, 0);
  return textura(c);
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

/** Inicial de un titulo en cualquier escritura (latina sin acento, cirilica, china). */
export const inicialDe = (titulo: string): string => {
  const ch = [...titulo.normalize('NFD').replace(/\p{M}/gu, '')].find((c) => /\p{L}/u.test(c));
  return ch ? ch.toUpperCase() : '·';
};

/**
 * Atlas de letras para el estilo de tipos (carta dis-121): cada poema es su inicial.
 * Celda 0 = asterisco (autor), 1 = punto (polvo), luego cada inicial distinta del corpus.
 */
class Glifos {
  readonly lista: string[];
  readonly rejilla: number;
  private indice = new Map<string, number>();
  constructor(titulos: string[]) {
    this.lista = ['*', '·', ...new Set(titulos.map(inicialDe))].filter((c, i, a) => a.indexOf(c) === i);
    this.lista.forEach((c, i) => this.indice.set(c, i));
    this.rejilla = Math.ceil(Math.sqrt(this.lista.length));
  }
  de(titulo: string) {
    return this.indice.get(inicialDe(titulo)) ?? 1;
  }
  textura(fuente: string): THREE.Texture {
    const celda = this.rejilla > 12 ? 64 : 96, [c, g] = lienzo(celda * this.rejilla);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const cjk = "'Noto Serif SC', 'Songti SC', 'SimSun', serif";
    this.lista.forEach((ch, i) => {
      const han = /\p{Script=Han}/u.test(ch);
      g.font = ch === '*' ? `400 ${celda * 1.25}px ${fuente}` : `400 ${celda * (han ? 0.62 : 0.74)}px ${han ? cjk : fuente + ', Georgia, serif'}`;
      g.fillText(ch, (i % this.rejilla) * celda + celda / 2, Math.floor(i / this.rejilla) * celda + celda / 2 + (ch === '*' ? celda * 0.22 : 2));
    });
    return textura(c);
  }
}

const hex = (c: string) => new THREE.Color(c);

interface Capa {
  puntos: THREE.Points;
  u: Record<string, THREE.IUniform>;
}

/** Lo que se toco o se senalo en la pantalla. */
export type Blanco = { tipo: 'poema'; poema: Poema } | { tipo: 'autor'; autor: Autor } | { tipo: 'ciudad'; indice: number };

export interface Etiqueta {
  el: HTMLElement;
  pos: THREE.Vector3;
  peso: number;
  ancho: number;
  normal?: THREE.Vector3; // si la etiqueta esta en una superficie: se oculta del lado de atras
  ultimo?: string;
}

type DatoEtiqueta = { texto: string; clase: string; xyz: [number, number, number]; peso: number; normal?: THREE.Vector3; lang?: string };

/** Distancias de camara: galaxia entera y limites del acercamiento. */
const LEJOS = { escritorio: 23, movil: 33 };

export class Escena {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(48, 1, 0.05, 300);
  private capas: Capa[] = [];
  private yaw = 0.7;
  private pitch = 0.78;
  private dist = typeof innerWidth === 'number' && innerWidth < 760 ? LEJOS.movil : LEJOS.escritorio;
  private ancho = 1;
  private alto = 1;
  private px = 1;
  private raf = 0;
  private visible = true;
  private t0 = performance.now();
  private quieto: boolean;
  private desplazar: [number, number] = [0, 0];
  private camino: { curva: THREE.CatmullRomCurve3; puntos: THREE.Points; tabla: Float32Array } | null = null;
  private seleccion: THREE.Points | null = null;
  private etiquetas: Etiqueta[] = [];
  private tmp = new THREE.Vector3();
  private posPoema = new Map<string, THREE.Vector3>();
  private movil = typeof innerWidth === 'number' && innerWidth < 760;
  private centro = new THREE.Vector3();
  private viaje: { c0: THREE.Vector3; c1: THREE.Vector3; d0: number; d1: number; t0: number; dur: number; p0: number; p1: number } | null = null;
  private glifos: Glifos;
  private texGlifos: THREE.Texture | null = null;
  private capaPoemas!: Capa;
  private capaAutores!: Capa;
  private capaNube: { capa: Capa; idioma: string[] } | null = null;
  private lineaCamino: THREE.Line | null = null;
  private quietoHasta = 0;
  private limpieza: (() => void)[] = [];
  private planetas: Planetas;
  private ciudad: CiudadVerso | null = null;
  private sectorFijo: string | null = null;
  private planetaAbierto: Poema | null = null;
  private sectoresActivos = '';
  private visIdioma: Float32Array;
  private etiquetasApp: DatoEtiqueta[] = [];
  private etiquetasCerca: DatoEtiqueta[] = [];
  private fuenteGlifos: string;
  /** Rueda del raton o flechas dentro de la ciudad: avanzar o retroceder un verso. */
  alAvanzar: (d: number) => void = () => {};
  /** Lo llama la escena al tocar (sin arrastrar) y al pasar el puntero. */
  alTocar: (b: Blanco | null) => void = () => {};
  alPasar: (b: Blanco | null, x: number, y: number) => void = () => {};

  constructor(
    private host: HTMLElement,
    private capaEtiquetas: HTMLElement,
    private datos: Galaxia,
    private estilo: Estilo,
    opciones: { quieto?: boolean; fuenteGlifos?: string },
  ) {
    this.quieto = !!opciones.quieto;
    this.fuenteGlifos = opciones.fuenteGlifos ?? 'serif';
    this.visIdioma = new Float32Array(datos.poemas.length).fill(1);
    this.planetas = new Planetas(estilo, this.movil);
    this.scene.add(this.planetas.grupo);
    this.glifos = new Glifos(datos.poemas.map((p) => p.t));
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x000000, 0);
    host.appendChild(this.renderer.domElement);
    for (const p of datos.poemas) this.posPoema.set(p.id, new THREE.Vector3(...p.xyz));
    this.construir(opciones.fuenteGlifos ?? 'serif');
    this.controles();
    const ro = new ResizeObserver(() => this.medir());
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.arrancar(); });
    io.observe(host);
    const alCambiar = () => this.arrancar();
    document.addEventListener('visibilitychange', alCambiar);
    reduceMotion?.addEventListener('change', alCambiar);
    this.limpieza.push(() => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', alCambiar); reduceMotion?.removeEventListener('change', alCambiar); });
    this.medir();
    this.arrancar();
    // los sombreadores de planetas y ciudades se compilan en un rato libre, no al acercarse
    const ocio = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    setTimeout(() => (ocio ? ocio(() => this.precompilar(), { timeout: 3000 }) : this.precompilar()), 1500);
  }

  private precompilar() {
    const p = this.datos.poemas.find((x) => x.p?.length) ?? this.datos.poemas[0];
    if (!p || this.planetas.activos.size) return;
    this.planetas.mostrar([p]);
    this.planetas.abrir(p, [{ nombre: '', versos: 10 }]);
    this.camara.layers.set(1);
    this.renderer.compile(this.scene, this.camara);
    this.camara.layers.set(0);
    this.planetas.cerrar();
    this.planetas.mostrar([]);
    this.sectoresActivos = '?';
  }

  // ------------------------------------------------------------ construccion
  private capa(pos: number[], col: number[], tam: number[], fase: number[], glifo: number[], tex: THREE.Texture, rejilla = 1, opacidad = 1): Capa {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(tam, 1));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(fase, 1));
    g.setAttribute('aGlyph', new THREE.Float32BufferAttribute(glifo, 1));
    g.setAttribute('aVis', new THREE.Float32BufferAttribute(new Array(fase.length).fill(1), 1));
    const u = {
      uTex: { value: tex }, uTime: { value: 0 }, uPx: { value: 1 }, uTw: { value: 1 }, uEscala: { value: 1 }, uMax: { value: 64 }, uCerca: { value: 0 },
      uRejilla: { value: rejilla }, uAditivo: { value: this.estilo.aditivo ? 1 : 0 }, uOpacidad: { value: opacidad },
    };
    const m = new THREE.ShaderMaterial({
      uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      blending: this.estilo.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const puntos = new THREE.Points(g, m);
    puntos.frustumCulled = false;
    this.scene.add(puntos);
    const c = { puntos, u };
    this.capas.push(c);
    return c;
  }

  private texturaGlifos(fuente: string) {
    return (this.texGlifos ??= this.glifos.textura(fuente));
  }

  private construir(fuente: string) {
    const e = this.estilo, azar = sorteo(11), R = this.glifos.rejilla;
    // polvo de la galaxia (dis-013): tres brazos en espiral, los mismos que siguen los sectores
    if (e.polvo) {
      const pos: number[] = [], col: number[] = [], tam: number[] = [], fase: number[] = [], gl: number[] = [];
      const brazo = [hex(e.polvo), hex(e.nube ?? e.polvo), hex(e.idioma.fr)];
      const nucleo = hex(e.aditivo ? '#ffe2b0' : e.polvo);
      const N = e.poema === 'glifo' ? (this.movil ? 2600 : 5200) : this.movil ? 9000 : 20000;
      const gauss = () => (azar() + azar() + azar() - 1.5) / 1.5;
      for (let i = 0; i < N; i++) {
        let x: number, y: number, z: number, c: THREE.Color, k: number;
        if (i < N * 0.16) {
          // bulbo central
          const r = Math.abs(gauss()) * 1.6, th = azar() * Math.PI * 2;
          x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 0.45 * (1 - r / 2.2);
          c = nucleo; k = 0.45 + azar() * 0.5;
        } else {
          const b = i % 3, t = azar() ** 0.8;
          const r = 10 * (0.1 + 0.9 * t ** 0.85), ang = (b * 2 * Math.PI) / 3 + 2.4 * t * Math.PI;
          const ancho = 0.55 + 0.9 * t;
          x = Math.cos(ang) * r + gauss() * ancho; z = Math.sin(ang) * r + gauss() * ancho; y = gauss() * 0.3 * (1.2 - t);
          c = brazo[b].clone().lerp(nucleo, Math.max(0, 0.5 - t)); k = 0.18 + azar() * 0.42;
        }
        pos.push(x, y, z);
        col.push(c.r * k, c.g * k, c.b * k);
        tam.push(e.poema === 'glifo' ? 5 : e.aditivo ? 2.5 + azar() * 4.5 : 2 + azar() * 2.5);
        fase.push(azar() * 10);
        gl.push(1);
      }
      const polvo = this.capa(pos, col, tam, fase, gl, e.poema === 'glifo' ? this.texturaGlifos(fuente) : texturaHalo(), e.poema === 'glifo' ? R : 1, e.aditivo ? 0.75 : 0.55);
      polvo.u['uCerca'].value = 0.8;
    }
    // carta celeste: circulos concentricos y radios punteados sobre el plano de la galaxia (atlas)
    if (e.rejilla) {
      const mat = new THREE.LineDashedMaterial({ color: hex(e.rejilla), dashSize: 0.12, gapSize: 0.16, transparent: true, opacity: 0.42 });
      const lineas = (pts: THREE.Vector3[]) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
        l.computeLineDistances();
        this.scene.add(l);
      };
      for (const r of [2.5, 5, 7.5, 10, 12.5]) lineas(Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); }));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; lineas([new THREE.Vector3(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2), new THREE.Vector3(Math.cos(a) * 12.5, 0, Math.sin(a) * 12.5)]); }
      // los tres brazos, como trazo de grabado
      const brazo = new THREE.LineBasicMaterial({ color: hex(e.rejilla), transparent: true, opacity: 0.32 });
      for (let b = 0; b < 3; b++) {
        const pts = Array.from({ length: 160 }, (_, i) => { const t = i / 159, r = 10 * (0.1 + 0.9 * t ** 0.85), a = (b * 2 * Math.PI) / 3 + 2.4 * t * Math.PI; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); });
        this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), brazo));
      }
    }
    // constelaciones: arbol de expansion minima entre los poemas de cada autor
    if (e.lineasAutor) {
      const porAutor = new Map<string, Poema[]>();
      for (const p of this.datos.poemas) (porAutor.get(p.a) ?? porAutor.set(p.a, []).get(p.a)!).push(p);
      const lp: number[] = [];
      for (const lista of porAutor.values()) for (const [i, j] of arbolMinimo(lista.map((p) => p.xyz))) lp.push(...lista[i].xyz, ...lista[j].xyz);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const mat = e.poema === 'glifo'
        ? new THREE.LineDashedMaterial({ color: hex(e.lineasAutor), dashSize: 0.008, gapSize: 0.012, transparent: true, opacity: e.opLineas, depthWrite: false })
        : new THREE.LineBasicMaterial({ color: hex(e.lineasAutor), transparent: true, opacity: e.opLineas, depthWrite: false, blending: e.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending });
      const lineas = new THREE.LineSegments(g, mat);
      if (e.poema === 'glifo') lineas.computeLineDistances();
      this.scene.add(lineas);
    }
    // nebulosa: una nube tenue por sector, del color de su idioma
    if (e.nube) {
      const pos: number[] = [], col: number[] = [], tam: number[] = [], fase: number[] = [], gl: number[] = [], idioma: string[] = [];
      const violeta = hex(e.nube);
      for (const a of this.datos.autores) {
        for (let k = 0; k < (this.movil ? 1 : 2); k++) {
          idioma.push(a.idioma);
          pos.push(a.xyz[0] + (azar() - 0.5) * a.r, a.xyz[1] + (azar() - 0.5) * a.r * 0.4, a.xyz[2] + (azar() - 0.5) * a.r);
          const c = hex(e.idioma[a.idioma]).lerp(violeta, 0.3 + azar() * 0.4);
          col.push(c.r, c.g, c.b);
          tam.push(90 + a.r * 260 + azar() * 60);
          fase.push(azar() * 10);
          gl.push(0);
        }
      }
      const capa = this.capa(pos, col, tam, fase, gl, texturaNube(), 1, this.movil ? 0.07 : 0.05);
      capa.u['uTw'].value = 0.4;
      capa.u['uMax'].value = 420;
      capa.u['uCerca'].value = 2.5;
      this.capaNube = { capa, idioma };
    }
    // poemas
    {
      const pos: number[] = [], col: number[] = [], tam: number[] = [], fase: number[] = [], gl: number[] = [];
      for (const p of this.datos.poemas) {
        pos.push(...p.xyz);
        const c = hex(e.idioma[p.l]);
        col.push(c.r, c.g, c.b);
        tam.push(e.tamPoema * (0.8 + azar() * 0.45));
        fase.push(azar() * 10);
        gl.push(this.glifos.de(p.t));
      }
      const tex = e.poema === 'halo' ? texturaHalo() : e.poema === 'tinta' ? texturaTinta() : this.texturaGlifos(fuente);
      this.capaPoemas = this.capa(pos, col, tam, fase, gl, tex, e.poema === 'glifo' ? R : 1, e.poema === 'halo' ? 0.9 : 0.85);
    }
    // autores
    {
      const pos: number[] = [], col: number[] = [], tam: number[] = [], fase: number[] = [], gl: number[] = [];
      for (const a of this.datos.autores) {
        pos.push(...a.xyz);
        if (e.autor === 'destello') {
          const [r, g, b] = colorEstrella(bvDeAutor(a.muerte));
          col.push(r / 255, g / 255, b / 255);
        } else if (e.autor === 'grabado') {
          const c = hex('#2a2118');
          col.push(c.r, c.g, c.b);
        } else {
          const c = hex('#fff6e6');
          col.push(c.r, c.g, c.b);
        }
        tam.push(e.tamAutor * (0.7 + Math.sqrt(a.n / 30) * 0.45));
        fase.push(azar() * 10);
        gl.push(0);
      }
      const tex = e.autor === 'destello' ? texturaDestello() : e.autor === 'grabado' ? texturaGrabado() : this.texturaGlifos(fuente);
      this.capaAutores = this.capa(pos, col, tam, fase, gl, tex, e.autor === 'letra' ? R : 1);
    }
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
    const todas = [...this.etiquetasApp, ...this.etiquetasCerca];
    const nuevas: { e: Etiqueta; k: string }[] = [];
    const usadas = new Set<string>();
    this.etiquetas = todas.map((l) => {
      const k = `${l.clase}|${l.texto}|${l.xyz.join(',')}`;
      usadas.add(k);
      let e = this.reserva.get(k);
      if (!e) {
        const el = document.createElement('span');
        el.className = `etiqueta ${l.clase}`;
        el.textContent = l.texto;
        if (l.lang) el.lang = l.lang;
        el.setAttribute('aria-hidden', 'true');
        el.style.opacity = '0';
        this.capaEtiquetas.appendChild(el);
        e = { el, pos: new THREE.Vector3(...l.xyz), peso: l.peso, ancho: 80, normal: l.normal };
        this.reserva.set(k, e);
        nuevas.push({ e, k });
      }
      e.peso = l.peso;
      return e;
    });
    for (const [k, e] of this.reserva) if (!usadas.has(k)) { e.el.remove(); this.reserva.delete(k); }
    // una sola lectura de medidas, solo para las nuevas
    const anchos = nuevas.map(({ e }) => e.el.offsetWidth || 80);
    nuevas.forEach(({ e }, i) => (e.ancho = anchos[i]));
    this.pedirCuadro();
  }

  private moverEtiquetas() {
    const max = this.ancho < 700 ? 9 : 22;
    const ojo = this.camara.position;
    const vistas = this.etiquetas
      .map((e) => {
        this.tmp.copy(e.pos).project(this.camara);
        const d = this.tmp.z;
        return { e, x: (this.tmp.x * 0.5 + 0.5) * this.ancho, y: (-this.tmp.y * 0.5 + 0.5) * this.alto, d };
      })
      .sort((a, b) => b.e.peso - a.e.peso);
    let n = 0;
    if (this.vueltasZonas++ % 30 === 0) this.medirZonas();
    const ocupado: [number, number, number, number][] = [...this.zonas];
    const v3 = new THREE.Vector3();
    for (const v of vistas) {
      const detras = !!v.e.normal && v3.copy(ojo).sub(v.e.pos).dot(v.e.normal) < 0;
      const fuera = detras || v.d > 1 || v.x < 8 || v.y < 8 || v.x > this.ancho - 8 || v.y > this.alto - 8;
      const fija = v.e.peso >= 1000;
      const w = v.e.ancho, h = 18;
      const izquierda = v.x + 12 + w > this.ancho - 8;
      const noCabe = izquierda && v.x - w - 24 < 4;
      const caja: [number, number, number, number] = [izquierda ? v.x - 12 - w : v.x + 10, v.y - h / 2, w, h];
      const choca = ocupado.some((o) => caja[0] < o[0] + o[2] && caja[0] + caja[2] > o[0] && caja[1] < o[1] + o[3] && caja[1] + caja[3] > o[1]);
      const tapada = this.zonas.some((o) => caja[0] < o[0] + o[2] && caja[0] + caja[2] > o[0] && caja[1] < o[1] + o[3] && caja[1] + caja[3] > o[1]);
      const mostrar = !fuera && !noCabe && (fija ? !tapada : n < max && !choca);
      let estilo = '0';
      if (mostrar) {
        if (!fija) n++;
        ocupado.push(caja);
        estilo = `translate(${(izquierda ? v.x - w - 24 : v.x).toFixed(1)}px, ${v.y.toFixed(1)}px)|${fija ? 1 : 0.9}`;
      }
      // solo se toca el DOM si cambio algo
      if (estilo !== v.e.ultimo) {
        v.e.ultimo = estilo;
        if (mostrar) {
          const [tr, op] = estilo.split('|');
          v.e.el.style.transform = tr;
          v.e.el.style.opacity = op;
        } else v.e.el.style.opacity = '0';
      }
    }
  }

  // ------------------------------------------------------------ niveles de detalle
  /** Sectores cercanos al centro de la vista: sus poemas pasan de punto a planeta. */
  private revisarSectores() {
    if (this.ciudad) return;
    const lista: Autor[] = [];
    if (this.dist < 4.5) {
      const cerca = this.datos.autores
        .map((a) => ({ a, d: this.tmp.set(...a.xyz).distanceTo(this.centro) - a.r }))
        .filter((x) => x.d < Math.max(0.35, this.dist * 0.35))
        .sort((x, y) => x.d - y.d)
        .slice(0, 3)
        .map((x) => x.a);
      lista.push(...cerca);
    }
    if (this.sectorFijo && !lista.some((a) => a.id === this.sectorFijo)) {
      const a = this.datos.autores.find((x) => x.id === this.sectorFijo);
      if (a) lista.unshift(a);
    }
    if (this.planetaAbierto && !lista.some((a) => a.id === this.planetaAbierto!.a)) {
      const a = this.datos.autores.find((x) => x.id === this.planetaAbierto!.a);
      if (a) lista.unshift(a);
    }
    const clave = lista.map((a) => a.id).sort().join('|');
    if (clave === this.sectoresActivos) return;
    this.sectoresActivos = clave;
    const ids = new Set(lista.map((a) => a.id));
    const poemas = this.datos.poemas.filter((p) => ids.has(p.a));
    this.planetas.mostrar(poemas);
    this.aplicarVisibles();
    // nombres de los planetas del sector (y de las ciudades del planeta abierto)
    this.etiquetasCerca = [
      ...poemas.filter((p) => p.id !== this.planetaAbierto?.id).map((p) => ({ texto: p.t, clase: 'de-planeta', xyz: p.xyz, peso: 300 + Math.min(p.n, 400) / 10, lang: p.l })),
      ...this.etiquetasCiudad(),
    ];
    this.rehacerEtiquetas();
  }

  private etiquetasCiudad(): DatoEtiqueta[] {
    const p = this.planetaAbierto;
    if (!p) return [];
    const R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz);
    return this.planetas.ciudades.map((c, k) => ({
      texto: c.nombre, clase: `de-ciudad ${c.tipo === 'metrópoli' ? 'metropoli' : c.tipo === 'caserío' ? 'caserio' : c.tipo}`,
      xyz: C.clone().addScaledVector(c.direccion, R * 1.04).toArray() as [number, number, number],
      peso: 900 - k, normal: c.direccion.clone(), lang: p.l,
    }));
  }

  /** Sector elegido (autor abierto): se queda con sus planetas aunque la camara se aleje. */
  fijarSector(id: string | null) {
    this.sectorFijo = id;
    this.sectoresActivos = '?';
    this.revisarSectores();
  }

  /** Abre un planeta: aparecen sus ciudades (una por parte, o por estrofa en los poemas cortos). */
  abrirPlaneta(p: Poema | null, partes: { nombre: string; versos: number }[] = []): Ciudad[] {
    this.planetaAbierto = p;
    if (p) this.planetas.abrir(p, partes);
    else this.planetas.cerrar();
    this.sectoresActivos = '?';
    this.revisarSectores();
    return this.planetas.ciudades;
  }

  private aplicarVisibles() {
    const a = this.capaPoemas.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
    this.datos.poemas.forEach((p, i) => a.setX(i, this.planetas.activos.has(p.id) ? 0 : this.visIdioma[i]));
    a.needsUpdate = true;
    this.pedirCuadro();
  }

  // ------------------------------------------------------------ ciudad que se reacomoda
  /** Entra a la ciudad (otra escena en el mismo lienzo) o sale con null. */
  entrarCiudad(verso: string | null, idioma = 'es') {
    if (verso === null) {
      this.ciudad?.destruir();
      this.ciudad = null;
      this.renderer.domElement.setAttribute('aria-label', this.etiquetaGalaxia);
      this.sectoresActivos = '?';
      this.revisarSectores();
      this.arrancar();
      return;
    }
    if (!this.ciudad) {
      this.ciudad = new CiudadVerso(this.estilo, this.fuenteGlifos, () => !!reduceMotion?.matches || this.quieto, () => this.correr());
      this.ciudad.medir(this.ancho, this.alto, this.desplazar);
      for (const e of this.etiquetas) { e.el.style.opacity = '0'; e.ultimo = ''; }
      this.etiquetas = [];
      this.renderer.domElement.setAttribute('aria-label', 'Ciudad que forma el verso con edificios y gente. El verso está escrito debajo.');
    }
    // despues de que la pagina pinte el verso escrito
    const c = this.ciudad;
    requestAnimationFrame(() => { if (this.ciudad === c) c.mostrar(verso, idioma); });
    this.correr();
  }

  get enCiudad() {
    return !!this.ciudad;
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
    (p.material as THREE.Material).dispose();
    this.capas = this.capas.filter((c) => c.puntos !== p);
  }

  trazarCamino(ids: string[]) {
    this.borrarCamino();
    const pts = ids.map((id) => this.posPoema.get(id)!).filter(Boolean);
    if (pts.length < 2) return;
    const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const linea = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curva.getSpacedPoints(240)),
      new THREE.LineBasicMaterial({ color: hex(this.estilo.camino), transparent: true, opacity: this.estilo.aditivo ? 0.4 : 0.75, depthWrite: false }),
    );
    if (!this.estilo.aditivo) {
      (linea.material as THREE.LineBasicMaterial).dispose();
      linea.material = new THREE.LineDashedMaterial({ color: hex(this.estilo.camino), dashSize: 0.03, gapSize: 0.018, transparent: true, opacity: 0.9 });
      linea.computeLineDistances();
    }
    this.scene.add(linea);
    this.lineaCamino = linea;
    const N = this.estilo.poema === 'tinta' ? 0 : 260;
    const tabla = new Float32Array(512 * 3);
    curva.getSpacedPoints(511).forEach((p, i) => p.toArray(tabla, i * 3));
    if (N) {
      const azar = sorteo(5), pos: number[] = [], col: number[] = [], tam: number[] = [], fase: number[] = [], gl: number[] = [];
      const c = hex(this.estilo.camino);
      for (let i = 0; i < N; i++) {
        pos.push(0, 0, 0);
        col.push(c.r, c.g, c.b);
        tam.push(this.estilo.poema === 'glifo' ? 9 : 5 + azar() * 6);
        fase.push(azar());
        gl.push(1);
      }
      const capa = this.capa(pos, col, tam, fase, gl, this.estilo.poema === 'glifo' ? this.texturaGlifos('serif') : texturaHalo(), this.estilo.poema === 'glifo' ? this.glifos.rejilla : 1);
      this.camino = { curva, puntos: capa.puntos, tabla };
      this.moverCamino(0);
    }
    this.pedirCuadro();
  }

  private moverCamino(t: number) {
    if (!this.camino) return;
    const g = this.camino.puntos.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, fase = g.getAttribute('aPhase') as THREE.BufferAttribute;
    const T = this.camino.tabla, azar = sorteo(9);
    for (let i = 0; i < pos.count; i++) {
      const u = (fase.getX(i) + t * 0.00005) % 1, k = Math.min(510, Math.floor(u * 511)), f = u * 511 - k;
      const j = 0.012 * (azar() - 0.5);
      pos.setXYZ(i, T[k * 3] + (T[k * 3 + 3] - T[k * 3]) * f + j, T[k * 3 + 1] + (T[k * 3 + 4] - T[k * 3 + 1]) * f + j, T[k * 3 + 2] + (T[k * 3 + 5] - T[k * 3 + 2]) * f - j);
    }
    pos.needsUpdate = true;
  }

  marcar(id: string | null) {
    if (this.seleccion) {
      this.quitarCapa(this.seleccion);
      this.seleccion = null;
    }
    const p = id ? this.posPoema.get(id) : null;
    if (!p) return this.pedirCuadro();
    const [c, g] = lienzo(128);
    g.strokeStyle = '#fff';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
    const capa = this.capa([...p.toArray()], [...hex(this.estilo.camino).toArray()], [this.estilo.tamPoema * 3.2], [0], [0], textura(c));
    capa.u['uTw'].value = 0;
    this.seleccion = capa.puntos;
    this.pedirCuadro();
  }

  /** Zonas de la interfaz (marcadas con data-reservada) donde no se ponen etiquetas. */
  private zonas: [number, number, number, number][] = [];
  private vueltasZonas = 0;
  private medirZonas() {
    const base = this.renderer.domElement.getBoundingClientRect();
    this.zonas = [...document.querySelectorAll<HTMLElement>('[data-reservada]')].map((el) => {
      const r = el.getBoundingClientRect();
      return [r.left - base.left - 6, r.top - base.top - 6, r.width + 12, r.height + 12];
    });
  }

  /** Lleva la camara hacia un punto (o al centro de todo con null). Sin animacion si se pide menos movimiento. */
  enfocar(xyz: [number, number, number] | null, dist?: number) {
    const c1 = xyz ? new THREE.Vector3(...xyz) : new THREE.Vector3();
    const d1 = dist ?? (xyz ? Math.min(this.dist, this.movil ? 3.1 : 2.25) : this.movil ? LEJOS.movil : LEJOS.escritorio);
    const lejos = !xyz;
    if (reduceMotion?.matches || this.quieto) {
      this.centro.copy(c1);
      this.dist = d1;
      this.viaje = null;
      return this.pedirCuadro();
    }
    // los viajes largos duran mas: se nota que se cruza la galaxia
    const tramo = this.centro.distanceTo(c1) + Math.abs(Math.log(d1 / this.dist)) * 2;
    this.viaje = { c0: this.centro.clone(), c1, d0: this.dist, d1, t0: performance.now(), dur: Math.min(2600, 900 + tramo * 140), p0: this.pitch, p1: lejos ? 0.78 : Math.max(0.35, Math.min(0.9, this.pitch)) };
    this.correr();
  }

  enfocarPoema(id: string) {
    const p = this.datos.poemas.find((x) => x.id === id);
    if (p) this.enfocar(p.xyz);
  }

  /** Atenua los idiomas que no estan en el filtro. */
  filtrar(visibles: Set<string>) {
    const pon = (capa: Capa, idioma: (i: number) => string) => {
      const a = capa.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) a.setX(i, visibles.has(idioma(i)) ? 1 : 0.1);
      a.needsUpdate = true;
    };
    this.datos.poemas.forEach((p, i) => (this.visIdioma[i] = visibles.has(p.l) ? 1 : 0.1));
    this.aplicarVisibles();
    pon(this.capaAutores, (i) => this.datos.autores[i].idioma);
    if (this.capaNube) pon(this.capaNube.capa, (i) => this.capaNube!.idioma[i]);
    this.pedirCuadro();
  }

  destruir() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const f of this.limpieza) f();
    this.ciudad?.destruir();
    this.planetas.destruir();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) {
        const u = (mat as THREE.ShaderMaterial).uniforms;
        (u?.['uTex']?.value as THREE.Texture | undefined)?.dispose();
        mat.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.capaEtiquetas.replaceChildren();
    this.reserva.clear();
  }

  /** Corre el centro de la galaxia (fraccion de la vista) para dejar lugar al panel. */
  encuadrar(dx: number, dy: number) {
    this.desplazar = [dx, dy];
    this.medir();
    this.ciudad?.medir(this.ancho, this.alto, this.desplazar);
  }

  // ------------------------------------------------------------ controles (iro-014)
  private controles() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    const toques = new Map<number, [number, number]>();
    let distPinza = 0, recorrido = 0, inicio = 0, pasar = 0;
    const local = (e: PointerEvent | MouseEvent): [number, number] => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    el.addEventListener('pointerdown', (e) => {
      toques.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture(e.pointerId);
      recorrido = 0;
      inicio = performance.now();
      this.viaje = null;
      this.quietoHasta = performance.now() + 4000;
    });
    el.addEventListener('pointermove', (e) => {
      const antes = toques.get(e.pointerId);
      if (!antes) {
        if (e.pointerType === 'mouse' && !pasar) {
          const [x, y] = local(e);
          pasar = requestAnimationFrame(() => { pasar = 0; const b = this.blanco(x, y); el.style.cursor = b ? 'pointer' : ''; this.alPasar(b, x, y); });
        }
        return;
      }
      recorrido += Math.abs(e.clientX - antes[0]) + Math.abs(e.clientY - antes[1]);
      if (this.ciudad) return;
      this.quietoHasta = performance.now() + 4000;
      toques.set(e.pointerId, [e.clientX, e.clientY]);
      if (toques.size === 2) {
        const [a, b] = [...toques.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (distPinza) this.zoom(distPinza / d);
        distPinza = d;
        return;
      }
      this.yaw -= (e.clientX - antes[0]) * 0.005;
      this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + (e.clientY - antes[1]) * 0.005));
      this.pedirCuadro();
    });
    const soltar = (e: PointerEvent) => { toques.delete(e.pointerId); distPinza = 0; };
    el.addEventListener('pointerup', (e) => {
      const solo = toques.size === 1;
      soltar(e);
      if (solo && recorrido < 7 && performance.now() - inicio < 700) {
        const [x, y] = local(e);
        if (!this.ciudad) this.alTocar(this.blanco(x, y));
      }
    });
    el.addEventListener('pointerleave', () => this.alPasar(null, 0, 0));
    el.addEventListener('pointercancel', soltar);
    let rueda = 0;
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.ciudad) {
        // en la ciudad la rueda avanza o retrocede un verso (con pausa, para no saltar varios)
        const ahora = performance.now();
        if (Math.abs(e.deltaY) > 4 && ahora - rueda > 650) { rueda = ahora; this.alAvanzar(Math.sign(e.deltaY)); }
        return;
      }
      const [x, y] = local(e);
      this.zoom(Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * 0.0012))), x, y);
    }, { passive: false });
    el.tabIndex = 0;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', this.etiquetaGalaxia);
    el.addEventListener('keydown', (e) => {
      if (this.ciudad) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); this.alAvanzar(1); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); this.alAvanzar(-1); }
        return;
      }
      const k: Record<string, () => void> = {
        ArrowLeft: () => (this.yaw += 0.08), ArrowRight: () => (this.yaw -= 0.08),
        ArrowUp: () => (this.pitch = Math.min(1.3, this.pitch + 0.08)), ArrowDown: () => (this.pitch = Math.max(-1.3, this.pitch - 0.08)),
        '+': () => this.zoom(0.9), '=': () => this.zoom(0.9), '-': () => this.zoom(1.1),
      };
      if (k[e.key]) { e.preventDefault(); k[e.key](); this.quietoHasta = performance.now() + 4000; this.pedirCuadro(); }
    });
  }

  private readonly etiquetaGalaxia = 'Galaxia de poemas: cada autor es un sector y cada poema un planeta. Flechas para girar, más y menos para acercar. Usa la búsqueda para abrir un poema.';

  /** Acerca o aleja; con puntero, hacia el punto bajo el puntero (el plano que pasa por el centro de la vista). */
  private zoom(f: number, x?: number, y?: number) {
    this.viaje = null;
    const d0 = this.dist;
    const minimo = this.planetaAbierto ? radioPlaneta(this.planetaAbierto.n) * 1.6 : 0.05;
    this.dist = Math.max(minimo, Math.min(45, this.dist * f));
    if (x !== undefined && y !== undefined && d0 !== this.dist) {
      const ndc = new THREE.Vector2((x / this.ancho) * 2 - 1, -(y / this.alto) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, this.camara);
      const normal = this.camara.getWorldDirection(new THREE.Vector3());
      const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, this.centro);
      const punto = ray.ray.intersectPlane(plano, new THREE.Vector3());
      if (punto) this.centro.lerp(punto, 1 - this.dist / d0);
      // al alejarse del todo, la vista vuelve al centro de la galaxia
      if (this.dist > 14) this.centro.lerp(new THREE.Vector3(), Math.min(1, (this.dist - 14) / 20));
    }
    this.pedirCuadro();
  }

  // ------------------------------------------------------------ bucle (iro-002)
  private medir() {
    const r = this.host.getBoundingClientRect();
    this.ancho = Math.max(1, Math.round(r.width));
    this.alto = Math.max(1, Math.round(r.height));
    this.px = Math.min(devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.px);
    this.renderer.setSize(this.ancho, this.alto, false);
    this.camara.aspect = this.ancho / this.alto;
    this.camara.setViewOffset(this.ancho, this.alto, -this.desplazar[0] * this.ancho, -this.desplazar[1] * this.alto, this.ancho, this.alto);
    this.camara.updateProjectionMatrix();
    const escala = Math.max(0.62, Math.min(this.alto, this.ancho * 1.1) / 900);
    for (const c of this.capas) { c.u['uPx'].value = this.px; c.u['uEscala'].value = escala * 3.4; }
    this.pedirCuadro();
  }

  private animando() {
    return this.visible && !document.hidden && ((!reduceMotion?.matches && !this.quieto) || !!this.viaje);
  }

  private correr() {
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.cuadro(t));
  }

  private arrancar() {
    if (this.animando() && !this.raf) this.raf = requestAnimationFrame((t) => this.cuadro(t));
    else this.pedirCuadro();
  }

  private pendiente = false;
  pedirCuadro() {
    if (this.raf || this.pendiente) return;
    this.pendiente = true;
    requestAnimationFrame((t) => { this.pendiente = false; if (!this.raf) this.dibujar(t); });
  }

  private ultimo = 0;
  private cuadro(t: number) {
    this.raf = 0;
    const dt = this.ultimo ? Math.min(64, t - this.ultimo) : 16;
    this.ultimo = t;
    if (!this.quieto && !reduceMotion?.matches && t > this.quietoHasta) this.yaw += dt * 0.000035; // deriva lenta
    if (this.viaje) {
      const v = this.viaje, k = Math.min(1, (performance.now() - v.t0) / v.dur), s = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      this.centro.lerpVectors(v.c0, v.c1, s);
      // distancia en escala logaritmica: el acercamiento se siente parejo de la galaxia al planeta
      this.dist = Math.exp(Math.log(v.d0) + (Math.log(v.d1) - Math.log(v.d0)) * s);
      this.pitch = v.p0 + (v.p1 - v.p0) * s;
      if (k >= 1) this.viaje = null;
    }
    this.dibujar(t);
    if (this.animando() || this.ciudadMoviendose) this.raf = requestAnimationFrame((x) => this.cuadro(x));
    else this.ultimo = 0;
  }

  private ciudadMoviendose = false;
  private ultimaVista = '';
  private dibujar(t: number) {
    if (this.ciudad) {
      this.ciudadMoviendose = this.ciudad.dibujar(this.renderer, t);
      return;
    }
    this.ciudadMoviendose = false;
    const mov = !reduceMotion?.matches && !this.quieto;
    const tiempo = mov ? (t - this.t0) * 0.001 : 2.0;
    for (const c of this.capas) {
      c.u['uTime'].value = tiempo;
      if (!mov) c.u['uTw'].value = 0;
    }
    this.moverCamino(mov ? t - this.t0 : 6000);
    this.camara.position.set(Math.cos(this.pitch) * Math.sin(this.yaw) * this.dist, Math.sin(this.pitch) * this.dist, Math.cos(this.pitch) * Math.cos(this.yaw) * this.dist).add(this.centro);
    this.camara.lookAt(this.centro);
    const vista = `${this.centro.x.toFixed(3)},${this.centro.y.toFixed(3)},${this.centro.z.toFixed(3)},${this.dist.toFixed(3)}`;
    if (vista !== this.ultimaVista) { this.ultimaVista = vista; this.revisarSectores(); }
    // pasada 1: lo lejano (puntos, polvo, lineas); pasada 2: planetas y ciudades con su propio recorte
    this.renderer.autoClear = false;
    this.renderer.clear();
    this.camara.near = Math.max(0.01, this.dist * 0.04);
    this.camara.far = 120;
    this.camara.updateProjectionMatrix();
    this.camara.layers.set(0);
    this.renderer.render(this.scene, this.camara);
    if (this.planetas.activos.size) {
      this.renderer.clearDepth();
      this.camara.near = Math.max(0.0004, this.dist * 0.01);
      this.camara.far = this.dist * 40 + 2;
      this.camara.updateProjectionMatrix();
      this.camara.layers.set(1);
      this.renderer.render(this.scene, this.camara);
      this.camara.layers.set(0);
    }
    this.moverEtiquetas();
  }

  /** Autor o poema mas cercano a un punto de la pantalla, o null. Los idiomas atenuados no cuentan. */
  blanco(x: number, y: number): Blanco | null {
    const vis = this.capaPoemas.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
    const visA = this.capaAutores.puntos.geometry.getAttribute('aVis') as THREE.BufferAttribute;
    let autor: Autor | null = null, da = 18 * 18;
    this.datos.autores.forEach((a, i) => {
      if (visA.getX(i) < 0.5) return;
      this.tmp.set(...a.xyz).project(this.camara);
      if (this.tmp.z > 1) return;
      const dx = (this.tmp.x * 0.5 + 0.5) * this.ancho - x, dy = (-this.tmp.y * 0.5 + 0.5) * this.alto - y, d = dx * dx + dy * dy;
      if (d < da) { da = d; autor = a; }
    });
    if (this.planetaAbierto && this.planetas.ciudades.length) {
      const p = this.planetaAbierto, R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz);
      let mejor = -1, md = 28 * 28;
      this.planetas.ciudades.forEach((c, k) => {
        const pos = C.clone().addScaledVector(c.direccion, R);
        if (this.tmp.copy(this.camara.position).sub(pos).dot(c.direccion) < 0) return;
        this.tmp.copy(pos).project(this.camara);
        const dx = (this.tmp.x * 0.5 + 0.5) * this.ancho - x, dy = (-this.tmp.y * 0.5 + 0.5) * this.alto - y, d = dx * dx + dy * dy;
        if (d < md) { md = d; mejor = k; }
      });
      if (mejor >= 0) return { tipo: 'ciudad', indice: mejor };
    }
    const poema = this.tocar(x, y, vis);
    if (autor && (!poema || da < 8 * 8) && this.dist > 1.2) return { tipo: 'autor', autor };
    return poema ? { tipo: 'poema', poema } : null;
  }

  /** Poema mas cercano a un punto de la pantalla (para tocar), o null. */
  tocar(x: number, y: number, vis?: THREE.BufferAttribute): Poema | null {
    let mejor: Poema | null = null, md = (this.movil ? 26 : 18) ** 2;
    for (let i = 0; i < this.datos.poemas.length; i++) {
      const p = this.datos.poemas[i];
      const esfera = this.planetas.activos.has(p.id);
      if (vis && vis.getX(i) < 0.5 && !(esfera && this.visIdioma[i] > 0.5)) continue;
      const centro = this.posPoema.get(p.id)!;
      this.tmp.copy(centro).project(this.camara);
      if (this.tmp.z > 1) continue;
      const dx = (this.tmp.x * 0.5 + 0.5) * this.ancho - x, dy = (-this.tmp.y * 0.5 + 0.5) * this.alto - y, d = dx * dx + dy * dy;
      // un planeta grande en pantalla se toca en todo su disco
      let r = 0;
      if (esfera) r = (radioPlaneta(p.n) / Math.max(1e-4, centro.distanceTo(this.camara.position))) * (this.alto / 2) / Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
      const dd = r ? Math.max(0, Math.sqrt(d) - r) ** 2 : d;
      if (dd < md) { md = dd; mejor = p; }
    }
    return mejor;
  }

  get lienzo() {
    return this.renderer.domElement;
  }
}

/** Generador con semilla (mismo dibujo en cada carga). */
export function sorteo(semilla: number): () => number {
  let s = semilla >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Camino por la red de vecinos (busqueda en anchura) entre dos poemas. */
export function caminoEntre(poemas: Poema[], desde: string, hasta: string): string[] {
  const vecinos = new Map(poemas.map((p) => [p.id, p.v]));
  const previo = new Map<string, string | null>([[desde, null]]);
  const cola = [desde];
  while (cola.length) {
    const x = cola.shift()!;
    if (x === hasta) break;
    for (const y of vecinos.get(x) ?? []) if (!previo.has(y)) { previo.set(y, x); cola.push(y); }
  }
  if (!previo.has(hasta)) return [desde, hasta];
  const res: string[] = [];
  for (let x: string | null = hasta; x; x = previo.get(x) ?? null) res.unshift(x);
  return res;
}

export type { Autor };
