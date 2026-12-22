import * as THREE from 'three';
import { Estilo } from './estilos';
import { Poema, radioPlaneta } from './tipos';

/*
 * Planetas, anillos y ciudades (nivel de detalle cercano).
 * - Una sola malla instanciada para todas las esferas de los sectores activos,
 *   otra para los anillos y otra para los edificios del planeta abierto:
 *   tres llamadas de dibujo, sin importar cuantos planetas o edificios haya.
 * - La luz sale del nucleo de la galaxia (el origen): la cara de cada planeta
 *   que mira al centro esta iluminada; la otra es noche, con ventanas encendidas.
 */

/** Color tal cual (sin pasar a lineal): los sombreadores escriben sRGB directo. */
export const crudo = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);

const RUIDO = /* glsl */ `
float azar3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(azar3(i), azar3(i + vec3(1,0,0)), f.x), mix(azar3(i + vec3(0,1,0)), azar3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(azar3(i + vec3(0,0,1)), azar3(i + vec3(1,0,1)), f.x), mix(azar3(i + vec3(0,1,1)), azar3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 luzDe(vec3 p) { return length(p) < 0.6 ? normalize(vec3(0.4, 0.8, 0.3)) : normalize(-p + vec3(0.0, 0.6, 0.0)); }
`;

const ESFERA_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aColor; attribute float aSemilla;
varying vec3 vN; varying vec3 vColor; varying float vSemilla; varying vec3 vMundo; varying vec3 vLocal;
void main() {
  vec3 p = aCentro + position * aRadio;
  vN = normal; vLocal = position; vColor = aColor; vSemilla = aSemilla; vMundo = aCentro;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const ESFERA_F = /* glsl */ `
uniform vec3 uPapel; uniform vec3 uTinta;
varying vec3 vN; varying vec3 vColor; varying float vSemilla; varying vec3 vMundo; varying vec3 vLocal;
${RUIDO}
void main() {
  vec3 n = normalize(vN);
  vec3 L = luzDe(vMundo);
  vec3 V = normalize(cameraPosition - (vMundo));
  float dif = max(dot(n, L), 0.0);
  float bandas = ruido(vec3(vLocal.y * 5.0 + vSemilla * 31.0, vLocal.x * 1.7 + vSemilla, vLocal.z * 1.7));
  bandas = mix(bandas, ruido(vLocal * 7.0 + vSemilla * 13.0), 0.35);
  float fres = pow(1.0 - max(dot(n, normalize(cameraPosition - vMundo - n * 0.0)), 0.0), 2.2);
#if ESTILO == 0
  vec3 base = vColor * (0.5 + 0.6 * bandas);
  vec3 c = base * (0.08 + 1.0 * dif) + vColor * fres * 0.85 + vec3(1.0) * pow(dif, 24.0) * 0.12;
  gl_FragColor = vec4(c, 1.0);
#elif ESTILO == 1
  float tono = dif * 0.85 + 0.25 * bandas - 0.1;
  float h1 = step(fract((gl_FragCoord.x + gl_FragCoord.y) / 5.0), 0.32);
  float h2 = step(fract((gl_FragCoord.x - gl_FragCoord.y) / 5.0), 0.32);
  float tinta = tono < 0.22 ? max(h1, h2) : tono < 0.5 ? h1 : 0.0;
  tinta = max(tinta, smoothstep(0.62, 0.8, fres));
  gl_FragColor = vec4(mix(uPapel, vColor, tinta), 1.0);
#else
  float t = dif > 0.55 ? 1.0 : dif > 0.2 ? 0.62 : 0.3;
  vec3 c = vColor * t * (0.82 + 0.25 * bandas);
  c = mix(c, uTinta, smoothstep(0.66, 0.74, fres));
  gl_FragColor = vec4(c, 1.0);
#endif
}`;

const ANILLO_V = /* glsl */ `
attribute vec3 aCentro; attribute float aRadio; attribute vec3 aEje; attribute vec3 aColor; attribute float aSemilla;
varying float vR; varying vec3 vColor; varying float vSemilla;
void main() {
  vec3 t = normalize(cross(aEje, abs(aEje.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(aEje, t);
  vec3 p = aCentro + (t * position.x + b * position.y) * aRadio;
  vR = length(position.xy); vColor = aColor; vSemilla = aSemilla;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const ANILLO_F = /* glsl */ `
uniform float uOpacidad;
varying float vR; varying vec3 vColor; varying float vSemilla;
void main() {
  float u = (vR - 1.45) / 0.6;
  float bandas = 0.5 + 0.5 * sin(u * (7.0 + vSemilla * 5.0) + vSemilla * 6.0);
  bandas *= 0.6 + 0.4 * sin(u * 31.0 + vSemilla * 3.0);
  float borde = smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.86, u);
#if ESTILO == 1
  float a = step(0.9, bandas) * borde * 0.8;
#else
  float a = bandas * borde;
#endif
  if (a < 0.02) discard;
  gl_FragColor = vec4(vColor, a * uOpacidad);
}`;

const EDIFICIO_V = /* glsl */ `
attribute vec3 aPos; attribute vec3 aArriba; attribute vec3 aTam; attribute float aRot; attribute float aVentanas;
varying vec3 vN; varying vec3 vLocal; varying vec3 vTam; varying float vVentanas; varying vec3 vMundo;
void main() {
  vec3 up = aArriba;
  vec3 t = normalize(cross(abs(up.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up));
  vec3 b = cross(up, t);
  float c = cos(aRot), s = sin(aRot);
  vec3 t2 = t * c + b * s, b2 = b * c - t * s;
  vec3 p = aPos + t2 * position.x * aTam.x + up * position.y * aTam.y + b2 * position.z * aTam.z;
  vN = t2 * normal.x + up * normal.y + b2 * normal.z;
  vLocal = position; vTam = aTam; vVentanas = aVentanas; vMundo = aPos;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const EDIFICIO_F = /* glsl */ `
uniform vec3 uCuerpo; uniform vec3 uTecho; uniform vec3 uLuzVentana; uniform vec3 uTinta; uniform vec3 uCentro;
varying vec3 vN; varying vec3 vLocal; varying vec3 vTam; varying float vVentanas; varying vec3 vMundo;
${RUIDO}
void main() {
  vec3 n = normalize(vN);
  vec3 L = luzDe(uCentro);
  float dif = max(dot(n, L), 0.0);
  float dia = max(dot(normalize(vMundo - uCentro), L), 0.0);
  bool techo = abs(vLocal.y - 1.0) < 0.001 && dot(n, normalize(vMundo - uCentro)) > 0.5;
  vec2 cara = abs(n.x) > 0.5 ? vec2(vLocal.z, vLocal.y) : vec2(vLocal.x, vLocal.y);
  float pisos = max(2.0, floor(vTam.y / vTam.x * 3.0));
  vec2 celda = fract(vec2((cara.x + 0.5) * 3.0, cara.y * pisos));
  float ventana = step(0.25, celda.x) * step(celda.x, 0.75) * step(0.3, celda.y) * step(celda.y, 0.75);
  float encendida = step(0.45, azar3(floor(vec3((cara.x + 0.5) * 3.0, cara.y * pisos, vVentanas * 97.0))));
#if ESTILO == 0
  vec3 c = (techo ? uTecho : uCuerpo) * (0.18 + 0.9 * dif);
  c += uLuzVentana * ventana * encendida * (techo ? 0.0 : 1.0) * (1.0 - dia * 0.85) * 1.2;
#elif ESTILO == 1
  float borde = max(step(0.44, abs(vLocal.x)), step(0.44, abs(vLocal.z)));
  borde = max(borde, step(0.96, vLocal.y));
  float sombra = dif < 0.35 ? step(fract((gl_FragCoord.x + gl_FragCoord.y) / 4.0), 0.4) : 0.0;
  vec3 c = mix(techo ? uTecho : uCuerpo, uTinta, max(max(borde, sombra), ventana * 0.6));
#else
  float t = dif > 0.5 ? 1.0 : dif > 0.18 ? 0.7 : 0.45;
  vec3 c = (techo ? uTecho : uCuerpo) * t;
  c = mix(c, uLuzVentana, ventana * encendida * (techo ? 0.0 : 0.85) * (1.0 - dia * 0.8));
#endif
  gl_FragColor = vec4(c, 1.0);
}`;

export type TipoCiudad = 'caserío' | 'pueblo' | 'ciudad' | 'metrópoli';
export const tipoCiudad = (versos: number): TipoCiudad => (versos < 60 ? 'caserío' : versos < 150 ? 'pueblo' : versos < 600 ? 'ciudad' : 'metrópoli');
const EDIFICIOS: Record<TipoCiudad, number> = { caserío: 14, pueblo: 42, ciudad: 120, metrópoli: 280 };
const EXTENSION: Record<TipoCiudad, number> = { caserío: 0.16, pueblo: 0.24, ciudad: 0.34, metrópoli: 0.46 };
const ALTURA: Record<TipoCiudad, number> = { caserío: 0.018, pueblo: 0.03, ciudad: 0.05, metrópoli: 0.085 };

export interface Ciudad {
  nombre: string;
  versos: number;
  tipo: TipoCiudad;
  direccion: THREE.Vector3; // desde el centro del planeta
}

function definir(estilo: Estilo) {
  return { ESTILO: estilo.id === 'nebulosa' ? 0 : estilo.id === 'atlas' ? 1 : 2 };
}

function geometriaInstanciada(base: THREE.BufferGeometry, n: number, atributos: Record<string, [Float32Array, number]>) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]);
  for (const [k, [arr, tam]] of Object.entries(atributos)) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, tam));
  g.instanceCount = n;
  return g;
}

/** Hash deterministico de un texto (para que cada planeta tenga siempre las mismas bandas). */
export function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

export class Planetas {
  readonly grupo = new THREE.Group();
  private esferas: THREE.Mesh | null = null;
  private anillos: THREE.Mesh | null = null;
  private edificios: THREE.Mesh | null = null;
  private baseEsfera: THREE.SphereGeometry;
  private baseAnillo = new THREE.RingGeometry(1.45, 2.05, 96, 1);
  private baseCaja = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  private matEsfera: THREE.ShaderMaterial;
  private matAnillo: THREE.ShaderMaterial;
  private matEdificio: THREE.ShaderMaterial;
  /** Poemas que hoy se dibujan como esfera (sus puntos se apagan). */
  readonly activos = new Set<string>();
  ciudades: Ciudad[] = [];

  constructor(private estilo: Estilo, movil: boolean) {
    this.baseEsfera = new THREE.SphereGeometry(1, movil ? 28 : 44, movil ? 18 : 28);
    const papel = crudo(estilo.id === 'atlas' ? '#efe5cf' : '#0b0b0a');
    const tinta = crudo(estilo.id === 'atlas' ? '#2a2118' : estilo.id === 'tipos' ? '#0b0b0a' : '#000000');
    this.matEsfera = new THREE.ShaderMaterial({
      defines: definir(estilo), vertexShader: ESFERA_V, fragmentShader: ESFERA_F,
      uniforms: { uPapel: { value: papel }, uTinta: { value: tinta } },
    });
    this.matAnillo = new THREE.ShaderMaterial({
      defines: definir(estilo), vertexShader: ANILLO_V, fragmentShader: ANILLO_F, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uOpacidad: { value: estilo.id === 'atlas' ? 0.7 : 0.3 } },
    });
    const colores = {
      nebulosa: ['#2a2346', '#4b3f78', '#ffcf8a'],
      atlas: ['#f3ead6', '#efe5cf', '#2a2118'],
      tipos: ['#3a3631', '#efe7d6', '#ff5a36'],
    }[estilo.id];
    this.matEdificio = new THREE.ShaderMaterial({
      defines: definir(estilo), vertexShader: EDIFICIO_V, fragmentShader: EDIFICIO_F,
      uniforms: {
        uCuerpo: { value: crudo(colores[0]) }, uTecho: { value: crudo(colores[1]) }, uLuzVentana: { value: crudo(colores[2]) },
        uTinta: { value: tinta }, uCentro: { value: new THREE.Vector3() },
      },
    });
    this.grupo.layers.set(1);
  }

  private colorPlaneta(p: Poema) {
    return crudo(this.estilo.idioma[p.l]);
  }

  /** Dibuja como esferas los planetas de estos poemas (los de los sectores cercanos). */
  mostrar(poemas: Poema[]) {
    this.activos.clear();
    for (const p of poemas) this.activos.add(p.id);
    for (const m of [this.esferas, this.anillos]) if (m) { this.grupo.remove(m); m.geometry.dispose(); }
    this.esferas = this.anillos = null;
    if (!poemas.length) return;
    const n = poemas.length;
    const centro = new Float32Array(n * 3), radio = new Float32Array(n), color = new Float32Array(n * 3), sem = new Float32Array(n);
    const largos = poemas.filter((p) => p.p?.length);
    poemas.forEach((p, i) => {
      centro.set(p.xyz, i * 3);
      radio[i] = radioPlaneta(p.n);
      const c = this.colorPlaneta(p);
      color.set([c.r, c.g, c.b], i * 3);
      sem[i] = semilla(p.id);
    });
    this.esferas = new THREE.Mesh(geometriaInstanciada(this.baseEsfera, n, { aCentro: [centro, 3], aRadio: [radio, 1], aColor: [color, 3], aSemilla: [sem, 1] }), this.matEsfera);
    this.esferas.frustumCulled = false;
    this.esferas.layers.set(1);
    this.grupo.add(this.esferas);
    // anillos: las obras por partes (cantos, libros) llevan anillos; mas partes, mas vueltas
    const anillos: { p: Poema; k: number }[] = [];
    for (const p of largos) for (let k = 0; k < Math.min(2, Math.ceil(p.p!.length / 20)); k++) anillos.push({ p, k });
    if (anillos.length) {
      const m = anillos.length;
      const c3 = new Float32Array(m * 3), r = new Float32Array(m), eje = new Float32Array(m * 3), col = new Float32Array(m * 3), s = new Float32Array(m);
      anillos.forEach(({ p, k }, i) => {
        c3.set(p.xyz, i * 3);
        r[i] = radioPlaneta(p.n) * (1 + k * 0.3);
        const sp = semilla(p.id);
        const e = new THREE.Vector3(Math.sin(sp * 6.28) * 0.45, 1, Math.cos(sp * 6.28) * 0.45).normalize();
        eje.set([e.x, e.y, e.z], i * 3);
        const c = this.colorPlaneta(p).clone().lerp(new THREE.Color(1, 1, 1), this.estilo.id === 'atlas' ? 0 : 0.35);
        col.set([c.r, c.g, c.b], i * 3);
        s[i] = (sp + k * 0.37) % 1;
      });
      this.anillos = new THREE.Mesh(geometriaInstanciada(this.baseAnillo, m, { aCentro: [c3, 3], aRadio: [r, 1], aEje: [eje, 3], aColor: [col, 3], aSemilla: [s, 1] }), this.matAnillo);
      this.anillos.frustumCulled = false;
      this.anillos.layers.set(1);
      this.anillos.renderOrder = 2;
      this.grupo.add(this.anillos);
    }
  }

  /**
   * Ciudades en la superficie del planeta abierto. Cada parte (canto, libro) es una ciudad;
   * en los poemas cortos cada estrofa es un caserio. Se reparten con la espiral de Fibonacci.
   */
  abrir(p: Poema, partes: { nombre: string; versos: number }[]) {
    this.cerrar();
    const R = radioPlaneta(p.n), C = new THREE.Vector3(...p.xyz), m = partes.length;
    const sp = semilla(p.id);
    const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(sp * 3, sp * 7, sp * 5));
    // la primera ciudad mira hacia la luz del nucleo, para que se vea de dia
    const haciaLuz = C.length() < 0.6 ? new THREE.Vector3(0.4, 0.8, 0.3).normalize() : C.clone().negate().add(new THREE.Vector3(0, 0.6, 0)).normalize();
    const dirs = partes.map((_, i) => {
      const y = 1 - ((i + 0.5) / m) * 2, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(giro);
    });
    if (m) {
      const q = new THREE.Quaternion().setFromUnitVectors(dirs[0], haciaLuz.clone().lerp(new THREE.Vector3(0, 1, 0), 0.3).normalize());
      dirs.forEach((d) => d.applyQuaternion(q));
    }
    const maxAng = m > 1 ? Math.min(0.5, Math.sqrt((4 * Math.PI) / m) * 0.42) : 0.6;
    this.ciudades = partes.map((x, i) => ({ nombre: x.nombre, versos: x.versos, tipo: tipoCiudad(x.versos), direccion: dirs[i] }));
    let total = this.ciudades.reduce((s, c) => s + EDIFICIOS[c.tipo], 0);
    const escala = total > 5000 ? 5000 / total : 1;
    const pos: number[] = [], arriba: number[] = [], tam: number[] = [], rot: number[] = [], vent: number[] = [];
    let semillaN = Math.floor(sp * 1e6) + 7;
    const azar = () => ((semillaN = (semillaN * 16807) % 2147483647) / 2147483647);
    const t = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    for (const c of this.ciudades) {
      const n = Math.max(6, Math.round(EDIFICIOS[c.tipo] * escala));
      const ext = Math.min(EXTENSION[c.tipo], maxAng);
      t.crossVectors(Math.abs(c.direccion.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), c.direccion).normalize();
      b.crossVectors(c.direccion, t);
      for (let k = 0; k < n; k++) {
        // mas apretado al centro (plaza mayor), con calles: se redondea a una cuadricula girada
        const rr = Math.sqrt(azar()) * ext, a = azar() * Math.PI * 2;
        let x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        const paso = ext / (c.tipo === 'caserío' ? 3 : c.tipo === 'pueblo' ? 5 : 8);
        x = Math.round(x / paso) * paso + (azar() - 0.5) * paso * 0.25;
        z = Math.round(z / paso) * paso + (azar() - 0.5) * paso * 0.25;
        d.copy(c.direccion).addScaledVector(t, x).addScaledVector(b, z).normalize();
        const centro = 1 - Math.min(1, Math.hypot(x, z) / ext);
        const alto = ALTURA[c.tipo] * (0.35 + 0.65 * azar()) * (0.4 + 1.2 * centro ** 2) * R;
        const ancho = paso * R * (0.45 + 0.3 * azar());
        pos.push(C.x + d.x * R * 0.996, C.y + d.y * R * 0.996, C.z + d.z * R * 0.996);
        arriba.push(d.x, d.y, d.z);
        tam.push(ancho, alto, ancho * (0.7 + 0.5 * azar()));
        rot.push(Math.atan2(z, x) * 0 + Math.round(azar()) * 0.05);
        vent.push(azar());
      }
    }
    total = rot.length;
    const g = geometriaInstanciada(this.baseCaja, total, {
      aPos: [new Float32Array(pos), 3], aArriba: [new Float32Array(arriba), 3], aTam: [new Float32Array(tam), 3],
      aRot: [new Float32Array(rot), 1], aVentanas: [new Float32Array(vent), 1],
    });
    this.matEdificio.uniforms['uCentro'].value.copy(C);
    this.edificios = new THREE.Mesh(g, this.matEdificio);
    this.edificios.frustumCulled = false;
    this.edificios.layers.set(1);
    this.grupo.add(this.edificios);
    return this.ciudades;
  }

  cerrar() {
    if (this.edificios) { this.grupo.remove(this.edificios); this.edificios.geometry.dispose(); this.edificios = null; }
    this.ciudades = [];
  }

  destruir() {
    this.mostrar([]);
    this.cerrar();
    for (const g of [this.baseEsfera, this.baseAnillo, this.baseCaja]) g.dispose();
    for (const m of [this.matEsfera, this.matAnillo, this.matEdificio]) m.dispose();
  }
}
