import * as THREE from 'three';
import { Estilo } from './estilos';
import { crudo } from './planetas';

/*
 * Ciudad que se reacomoda: los edificios y la gente forman las palabras del verso.
 * - El verso se dibuja una vez en un lienzo 2D chico; las celdas llenas son el plano.
 *   Los trazos gruesos se vuelven edificios (mas altos donde la letra es mas gruesa)
 *   y la gente llena los trazos finos y los bordes.
 * - Edificios y gente son dos mallas instanciadas. El paso de un verso al otro lo
 *   calcula la GPU: cada instancia guarda de donde sale y a donde va, y el sombreador
 *   interpola con un retraso propio. En el procesador solo se recalcula el plano al
 *   cambiar de verso (un lienzo de ~560 x 150 px).
 * - Los edificios que el verso no usa quedan atras como horizonte de la ciudad.
 */

const MAX_EDIFICIOS = 1100;
const MAX_GENTE = 1500;
const PX = 0.05; // tamano de un pixel del plano en el mundo

const VERT = /* glsl */ `
attribute vec4 aDesde; attribute vec4 aHasta; attribute float aRetraso; attribute float aSemilla;
uniform float uT; uniform float uDur; uniform float uLado; uniform float uPersona;
varying vec3 vN; varying float vLetra; varying vec3 vLocal; varying float vAlto; varying float vSemilla; varying float vProf;
float suave(float k) { return k < 0.5 ? 4.0 * k * k * k : 1.0 - pow(-2.0 * k + 2.0, 3.0) / 2.0; }
void main() {
  float k = clamp((uT - aRetraso) / uDur, 0.0, 1.0);
  float e = suave(k);
  vec4 s = mix(aDesde, aHasta, e);
  float arco = sin(k * 3.14159);
  float alto = uPersona > 0.5 ? s.z : s.z * (1.0 - 0.75 * arco);
  vec3 p = vec3(s.x, 0.0, s.y);
  float lado = uLado * (uPersona > 0.5 ? s.z : 1.0 - 0.3 * arco);
  vec3 local = position;
  vec3 mundo = p + vec3(local.x * lado, local.y * alto, local.z * lado);
  mundo.y += uPersona * arco * 0.6;
  vN = normal; vLetra = s.w; vLocal = local; vAlto = alto; vSemilla = aSemilla;
  vec4 mv = viewMatrix * vec4(mundo, 1.0);
  vProf = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform vec3 uCuerpo; uniform vec3 uTecho; uniform vec3 uLetra; uniform vec3 uTinta; uniform vec3 uVentana; uniform vec3 uNiebla;
uniform float uPersona; uniform float uNiebla0; uniform float uNiebla1;
varying vec3 vN; varying float vLetra; varying vec3 vLocal; varying float vAlto; varying float vSemilla; varying float vProf;
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 n = normalize(vN);
  vec3 L = normalize(vec3(-0.45, 0.85, 0.35));
  float dif = 0.35 + 0.65 * max(dot(n, L), 0.0);
  bool techo = n.y > 0.5;
  float letra = smoothstep(0.2, 0.9, vLetra);
  vec2 cara = abs(n.x) > 0.5 ? vec2(vLocal.z, vLocal.y) : vec2(vLocal.x, vLocal.y);
  float pisos = max(1.0, floor(vAlto * 3.2));
  vec2 celda = fract(vec2((cara.x + 0.5) * 2.0, cara.y * pisos));
  float ventana = (1.0 - uPersona) * step(0.3, celda.x) * step(celda.x, 0.7) * step(0.35, celda.y) * step(celda.y, 0.72);
  float encendida = step(0.5, azar(floor(vec2((cara.x + 0.5) * 2.0 + vSemilla * 31.0, cara.y * pisos))));
#if ESTILO == 0
  vec3 base = mix(uCuerpo, uLetra, letra * (techo ? 1.0 : 0.55));
  vec3 c = base * dif + uVentana * ventana * encendida * (techo ? 0.0 : 1.0) * (0.55 + 0.6 * letra);
  if (uPersona > 0.5) c = mix(uTecho, uLetra, letra) * (0.7 + 0.5 * dif);
#elif ESTILO == 1
  float borde = uPersona > 0.5 ? 0.0 : max(max(step(0.475, abs(vLocal.x)), step(0.475, abs(vLocal.z))), step(0.985, vLocal.y));
  float sombra = dif < 0.45 ? step(fract((gl_FragCoord.x + gl_FragCoord.y) / 4.0), 0.3) : 0.0;
  vec3 c = mix(techo ? uTecho : uCuerpo, uTinta, max(max(borde * 0.85, sombra * 0.7), ventana * 0.35) * (0.45 + 0.55 * letra));
  if (techo) c = mix(c, uLetra, letra);
  if (uPersona > 0.5) c = mix(uTinta, uLetra, letra);
#else
  vec3 c = mix(uCuerpo, uTecho, techo ? 1.0 : 0.0) * dif;
  c = mix(c, uLetra * (techo ? 1.0 : 0.55 * dif + 0.2), letra);
  c = mix(c, uVentana, ventana * encendida * (1.0 - letra) * 0.7 * (techo ? 0.0 : 1.0));
  if (uPersona > 0.5) c = mix(uTecho * 0.8, uLetra, letra);
#endif
  float niebla = smoothstep(uNiebla0, uNiebla1, vProf);
  gl_FragColor = vec4(mix(c, uNiebla, niebla), 1.0);
}`;

const SUELO_V = /* glsl */ `
varying vec2 vP; varying float vProf;
void main() { vP = position.xz; vec4 mv = viewMatrix * vec4(position, 1.0); vProf = -mv.z; gl_Position = projectionMatrix * mv; }`;

const SUELO_F = /* glsl */ `
uniform vec3 uSuelo; uniform vec3 uCalle; uniform vec3 uNiebla; uniform float uNiebla0; uniform float uNiebla1;
varying vec2 vP; varying float vProf;
void main() {
  vec2 g = abs(fract(vP / 1.6) - 0.5);
  float calle = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
#if ESTILO == 1
  vec2 h = abs(fract(vP / 0.4) - 0.5);
  calle = max(calle * 0.9, (1.0 - smoothstep(0.0, 0.02, min(h.x, h.y))) * 0.15);
#endif
  vec3 c = mix(uSuelo, uCalle, calle);
  gl_FragColor = vec4(mix(c, uNiebla, smoothstep(uNiebla0, uNiebla1, vProf)), 1.0);
}`;

interface Plano { edificios: [number, number, number][]; gente: [number, number][]; ancho: number; fondo: number }

export class CiudadVerso {
  readonly scene = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
  private edificios: THREE.Mesh;
  private gente: THREE.Mesh;
  private matE: THREE.ShaderMaterial;
  private matG: THREE.ShaderMaterial;
  private estadoE: Float32Array; // posicion actual (para volver a salir desde ahi)
  private estadoG: Float32Array;
  private t0 = performance.now();
  private dur = 1.15;
  private horizonte: [number, number, number][] = [];
  private lienzo = document.createElement('canvas');
  private ancho = 1;
  private alto = 1;
  private plano: Plano = { edificios: [], gente: [], ancho: 20, fondo: 4 };
  private sueloMat: THREE.ShaderMaterial;

  constructor(private estilo: Estilo, private fuente: string, private sinMovimiento: () => boolean, private alCambiar: () => void = () => {}) {
    const def = { ESTILO: estilo.id === 'nebulosa' ? 0 : estilo.id === 'atlas' ? 1 : 2 };
    const c = {
      nebulosa: { cuerpo: '#241e40', techo: '#3d3366', letra: '#ffc27a', tinta: '#000000', ventana: '#ffd9a0', niebla: '#07060f', suelo: '#0d0b1c', calle: '#2a2350' },
      atlas: { cuerpo: '#f3ead6', techo: '#efe5cf', letra: '#b3261e', tinta: '#2a2118', ventana: '#2a2118', niebla: '#efe5cf', suelo: '#efe5cf', calle: '#b8a888' },
      tipos: { cuerpo: '#2b2824', techo: '#4a453d', letra: '#efe7d6', tinta: '#0b0b0a', ventana: '#ff5a36', niebla: '#0b0b0a', suelo: '#11100e', calle: '#24211d' },
    }[estilo.id];
    const comun = {
      uT: { value: 10 }, uDur: { value: this.dur }, uCuerpo: { value: crudo(c.cuerpo) }, uTecho: { value: crudo(c.techo) },
      uLetra: { value: crudo(c.letra) }, uTinta: { value: crudo(c.tinta) }, uVentana: { value: crudo(c.ventana) },
      uNiebla: { value: crudo(c.niebla) }, uNiebla0: { value: 26 }, uNiebla1: { value: 60 },
    };
    this.matE = new THREE.ShaderMaterial({ defines: def, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...comun, uLado: { value: PX * 4 * 0.88 }, uPersona: { value: 0 } } });
    this.matG = new THREE.ShaderMaterial({ defines: def, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...comun, uLado: { value: 1 }, uPersona: { value: 1 } } });
    this.edificios = this.malla(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), MAX_EDIFICIOS, this.matE);
    this.gente = this.malla(new THREE.CapsuleGeometry(0.035, 0.09, 2, 6).translate(0, 0.08, 0), MAX_GENTE, this.matG);
    this.estadoE = (this.edificios.geometry.getAttribute('aHasta') as THREE.InstancedBufferAttribute).array as Float32Array;
    this.estadoG = (this.gente.geometry.getAttribute('aHasta') as THREE.InstancedBufferAttribute).array as Float32Array;
    this.sueloMat = new THREE.ShaderMaterial({
      defines: def, vertexShader: SUELO_V, fragmentShader: SUELO_F,
      uniforms: { uSuelo: { value: crudo(c.suelo) }, uCalle: { value: crudo(c.calle) }, uNiebla: comun.uNiebla, uNiebla0: comun.uNiebla0, uNiebla1: comun.uNiebla1 },
    });
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), this.sueloMat);
    suelo.position.y = -0.001;
    this.scene.add(suelo, this.edificios, this.gente);
    this.scene.background = crudo(c.niebla);
    // horizonte: lugares fijos atras para los edificios que el verso no usa
    let s = 97;
    const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < MAX_EDIFICIOS; i++) {
      const fila = Math.floor(azar() ** 0.7 * 9);
      this.horizonte.push([(azar() - 0.5) * (34 + fila * 6), -6 - fila * 1.6 - azar() * 1.2, 0.3 + azar() ** 2 * (1.1 + fila * 0.3)]);
    }
    const des = this.edificios.geometry.getAttribute('aDesde') as THREE.InstancedBufferAttribute;
    this.horizonte.forEach((h, i) => { des.setXYZW(i, h[0], h[1], h[2], 0); this.estadoE.set([h[0], h[1], h[2], 0], i * 4); });
    const desG = this.gente.geometry.getAttribute('aDesde') as THREE.InstancedBufferAttribute;
    for (let i = 0; i < MAX_GENTE; i++) {
      const x = (azar() - 0.5) * 30, z = 5 + azar() * 6;
      desG.setXYZW(i, x * 0.3, z - 5, 0, 0);
      this.estadoG.set([x * 0.3, z - 5, 0, 0], i * 4);
    }
  }

  private malla(base: THREE.BufferGeometry, n: number, mat: THREE.ShaderMaterial) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]);
    const retraso = new Float32Array(n), sem = new Float32Array(n);
    for (let i = 0; i < n; i++) { sem[i] = (i * 0.6180339) % 1; retraso[i] = sem[i] * 0.45; }
    g.setAttribute('aDesde', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('aHasta', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('aRetraso', new THREE.InstancedBufferAttribute(retraso, 1));
    g.setAttribute('aSemilla', new THREE.InstancedBufferAttribute(sem, 1));
    g.instanceCount = n;
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    return m;
  }

  /** Plano del verso: celdas llenas del lienzo. */
  private trazar(verso: string, han: boolean): Plano {
    const g = this.lienzo.getContext('2d', { willReadFrequently: true })!;
    // pantalla vertical: renglones mas cortos, para que el verso se vea grande y no un hilo
    const W = this.ancho / this.alto < 0.8 ? 320 : 720;
    const familia = han ? "'Noto Serif SC', 'Songti SC', 'SimSun', serif" : `${this.fuente}, Georgia, serif`;
    const peso = 600;
    let tam = 96;
    g.font = `${peso} ${tam}px ${familia}`;
    const mide = (t: string) => g.measureText(t).width;
    // renglones: palabras en orden hasta llenar el ancho (en chino, por caracteres)
    const piezas = han ? [...verso] : verso.split(/\s+/);
    const junta = han ? '' : ' ';
    // renglones parejos: se calcula cuantos hacen falta y se reparte el largo entre ellos
    const n = Math.max(1, Math.min(4, Math.ceil(mide(verso) / W)));
    const meta = mide(verso) / n;
    let lineas: string[] = [];
    for (const p of piezas) {
      const prueba = lineas.length ? lineas[lineas.length - 1] + junta + p : p;
      if (lineas.length && (mide(prueba) <= meta * 1.12 || lineas.length >= n)) lineas[lineas.length - 1] = prueba;
      else lineas.push(p);
    }
    // a lo mas cuatro renglones; si no caben, se achica la letra
    while (lineas.length > 4) {
      const k = lineas.reduce((m, l, i, a) => (i < a.length - 1 && mide(l + junta + a[i + 1]) < mide(a[m] + junta + a[m + 1]) ? i : m), 0);
      lineas.splice(k, 2, lineas[k] + junta + lineas[k + 1]);
    }
    const w = Math.max(...lineas.map(mide));
    if (w > W) tam = Math.max(30, Math.floor((tam * W) / w));
    const altoLinea = Math.round(tam * 1.08);
    const H = altoLinea * lineas.length + 12;
    this.lienzo.width = W;
    this.lienzo.height = H;
    g.font = `${peso} ${tam}px ${familia}`;
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lineas.forEach((l, i) => g.fillText(l, W / 2, 6 + altoLinea * (i + 0.5)));
    const a = g.getImageData(0, 0, W, H).data;
    // tabla de sumas (imagen integral): cuanto lleno hay en cualquier rectangulo, en cuatro lecturas
    const S = new Int32Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let fila = 0;
      for (let x = 0; x < W; x++) {
        fila += a[(y * W + x) * 4 + 3] > 120 ? 1 : 0;
        S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + fila;
      }
    }
    const suma = (x0: number, y0: number, x1: number, y1: number) => {
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
      if (x1 <= x0 || y1 <= y0) return 0;
      return S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0];
    };
    const edificios: [number, number, number][] = [], gente: [number, number][] = [];
    const P = 4;
    const ocupado = new Uint8Array(Math.ceil(W / P) * Math.ceil(H / P));
    const columnas = Math.ceil(W / P);
    for (let y = 0; y < H; y += P)
      for (let x = 0; x < W; x += P) {
        if (suma(x, y, x + P, y + P) < P * P * 0.55) continue;
        // grosor: cuanto lleno hay alrededor (los trazos gruesos levantan torres)
        const v = suma(x - 6, y - 6, x + P + 6, y + P + 6) / ((P + 12) * (P + 12));
        edificios.push([x + 2, y + 2, 0.25 + v * v * 1.6]);
        ocupado[(y / P) * columnas + x / P] = 1;
      }
    for (let y = 0; y < H; y += 2)
      for (let x = 0; x < W; x += 2) {
        if (a[(y * W + x) * 4 + 3] <= 120 || ocupado[Math.floor(y / P) * columnas + Math.floor(x / P)]) continue;
        gente.push([x, y]);
      }
    // si sobra gente, se toma una muestra pareja
    const g2 = gente.length > MAX_GENTE ? gente.filter((_, i) => i % Math.ceil(gente.length / MAX_GENTE) === 0) : gente;
    const e2 = edificios.length > MAX_EDIFICIOS ? edificios.filter((_, i) => i % Math.ceil(edificios.length / MAX_EDIFICIOS) === 0) : edificios;
    const aMundo = (x: number, y: number): [number, number] => [(x - W / 2) * PX, (y - H / 2) * PX];
    return {
      edificios: e2.map(([x, y, h]) => [...aMundo(x, y), h] as [number, number, number]),
      gente: g2.map(([x, y]) => aMundo(x, y)),
      ancho: W * PX,
      fondo: H * PX,
    };
  }

  /** Lleva la ciudad al verso dado. */
  mostrar(verso: string, idioma: string) {
    // dos tareas cortas en vez de una larga: primero el plano, luego los destinos
    clearTimeout(this.espera);
    performance.clearMarks('ciudad-0');
    performance.mark('ciudad-0');
    const plano = this.trazar(verso.trim() || '·', idioma === 'zh');
    performance.clearMeasures('ciudad: plano del verso');
    performance.measure('ciudad: plano del verso', 'ciudad-0');
    this.espera = window.setTimeout(() => this.aplicar(plano), 0);
  }

  private espera = 0;
  private aplicar(plano: Plano) {
    performance.clearMarks('ciudad-1');
    performance.mark('ciudad-1');
    this.plano = plano;
    const t = this.sinMovimiento() ? 99 : (performance.now() - this.t0) / 1000;
    const mover = (malla: THREE.Mesh, estado: Float32Array, destinos: (i: number) => [number, number, number, number]) => {
      const g = malla.geometry;
      const des = g.getAttribute('aDesde') as THREE.InstancedBufferAttribute, has = g.getAttribute('aHasta') as THREE.InstancedBufferAttribute;
      const ret = g.getAttribute('aRetraso') as THREE.InstancedBufferAttribute;
      const D = des.array as Float32Array;
      for (let i = 0; i < has.count; i++) {
        // salir desde donde esta ahora, aunque el cambio anterior no haya terminado
        const k = Math.min(1, Math.max(0, (t - ret.getX(i)) / this.dur));
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        for (let c = 0; c < 4; c++) D[i * 4 + c] = D[i * 4 + c] + (estado[i * 4 + c] - D[i * 4 + c]) * e;
        estado.set(destinos(i), i * 4);
      }
      des.needsUpdate = has.needsUpdate = true;
    };
    // asignacion estable: cada edificio toma la celda mas cercana a su lugar en orden de columnas
    const ordenE = plano.edificios.map((p, i) => [p[0], i] as [number, number]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    mover(this.edificios, this.estadoE, (i) => {
      if (i < ordenE.length) { const [x, z, h] = plano.edificios[ordenE[i]]; return [x, z, h, 1]; }
      const [x, z, h] = this.horizonte[i];
      return [x, z - plano.fondo / 2, h, 0];
    });
    const ordenG = plano.gente.map((p, i) => [p[0], i] as [number, number]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    let s = 13;
    const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    mover(this.gente, this.estadoG, (i) => {
      if (i < ordenG.length) { const [x, z] = plano.gente[ordenG[i]]; return [x, z, 1, 1]; }
      // los que no forman letra se esconden entre las letras (salen y entran desde el suelo)
      const base = plano.gente.length ? plano.gente[Math.floor(azar() * plano.gente.length)] : [0, 0];
      return [base[0] + (azar() - 0.5) * 0.6, base[1] + (azar() - 0.5) * 0.6, 0, 0];
    });
    this.t0 = performance.now();
    this.matE.uniforms['uT'].value = this.sinMovimiento() ? 99 : 0;
    this.encuadrar();
    performance.clearMeasures('ciudad: destinos');
    performance.measure('ciudad: destinos', 'ciudad-1');
    this.alCambiar();
  }

  medir(ancho: number, alto: number, desplazar: [number, number]) {
    this.ancho = ancho;
    this.alto = alto;
    this.camara.aspect = ancho / alto;
    this.camara.setViewOffset(ancho, alto, -desplazar[0] * ancho, -desplazar[1] * alto, ancho, alto);
    this.encuadrar();
  }

  private encuadrar() {
    // que el verso quepa de ancho con un margen, visto desde arriba y adelante
    const ancho = Math.max(this.plano.ancho, 12) * (this.camara.aspect < 0.8 ? 1.06 : 1.32);
    const fovH = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2)) * this.camara.aspect);
    const d = Math.max(ancho / 2 / Math.tan(fovH / 2), this.plano.fondo * 2.2, 10);
    this.dist = d;
    // niebla segun la distancia: el verso nitido, el horizonte se pierde
    this.matE.uniforms['uNiebla0'].value = d * 0.92;
    this.matE.uniforms['uNiebla1'].value = d * 1.6;
    this.camara.far = d * 4;
    this.camara.updateProjectionMatrix();
  }

  private dist = 20;
  /** Devuelve true mientras siga moviendose (hay que pedir otro cuadro). */
  dibujar(renderer: THREE.WebGLRenderer, ahora: number): boolean {
    const quieto = this.sinMovimiento();
    const t = quieto ? 99 : (ahora - this.t0) / 1000;
    this.matE.uniforms['uT'].value = t;
    const vaiven = quieto ? 0 : Math.sin(ahora * 0.00018) * 0.06;
    const ang = 0.92; // inclinacion: se lee el verso y se ve la altura
    this.camara.position.set(Math.sin(vaiven) * this.dist * 0.5, Math.sin(ang) * this.dist, Math.cos(ang) * this.dist);
    this.camara.lookAt(0, 0, 0.6);
    renderer.render(this.scene, this.camara);
    return t < this.dur + 0.6 || !quieto;
  }

  destruir() {
    clearTimeout(this.espera);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
  }
}
