import * as THREE from 'three';
import { BARRIO_V, CIELO_F, CIELO_V, EDIFICIO_F, GENTE_F, LETRA_V, MATA_V, PASEO_V, PINTURA_F, PLAZA_V, SOMBRA_F, SUELO_F, SUELO_V, VIAJE_V } from './ciudad.glsl';
import { NEBULOSA } from './estilos';
import { TipoCiudad } from './mundos';
import { crudo } from './planetas';
import { calcularPlano, MAX_EDIFICIOS, MAX_GENTE, PedidoPlano, Plano } from './plano';
import { Cultura, Mata, Molde, Piezas, piezasDe, TRAZAS } from './urbe';

/*
 * Ciudad que se reacomoda: casas y gente forman las palabras del verso.
 * - El plano (que casa va en cada trazo, donde se para cada quien) lo calcula un worker (plano.ts).
 * - Al cambiar de verso, casas y gente caminan de su lugar viejo al nuevo. Lo calcula la GPU: cada
 *   instancia guarda de donde sale y a donde va, y arranca segun su lugar, de izquierda a derecha.
 * - Alrededor hay una poblacion de verdad (urbe.ts): calles, manzanas, plaza con kiosco, iglesia,
 *   arboles, faroles y campo. Cuando el verso crece, el barrio le hace lugar.
 * - Las azoteas del verso van encendidas y el resto en penumbra: vista desde arriba, se lee.
 */

let trabajador: Worker | null | undefined;
/** Un solo worker para toda la pagina. Si no se puede crear, null y el plano se calcula aqui. */
function obrero(): Worker | null {
  if (trabajador !== undefined) return trabajador;
  try {
    if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('2d')) throw new Error('sin OffscreenCanvas');
    trabajador = new Worker(new URL('./ciudad.worker', import.meta.url), { type: 'module' });
    trabajador.postMessage({ fuentes: ['alegreya-sans-media.woff2', 'alegreya-sans-cyrillic-500-normal.woff2'].map((x) => new URL(`fuentes/${x}`, document.baseURI).href) });
    trabajador.addEventListener('error', () => { trabajador = null; });
  } catch {
    trabajador = null;
  }
  return trabajador;
}

const curva = (k: number) => { k = Math.max(0, Math.min(1, k)); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };

/** Colores de muros y tejas segun de donde es la poblacion. Es de noche: van a media luz. */
const MUROS: Record<string, string[]> = {
  eu: ['#8d86a8', '#a88f90', '#7682ad', '#b39c84', '#957a90', '#87929e'],
  mx: ['#c8457c', '#3e62b8', '#d29136', '#3a9486', '#bf533c', '#d3c8ba'],
  zh: ['#8e8999', '#a69b92', '#7b8093', '#98867d', '#877c8e', '#ab9f9c'],
  metro: ['#454e86', '#544891', '#375684', '#62558a', '#414b7c', '#6a6399'],
};
const TEJAS: Record<string, string[]> = { eu: ['#8a4a44', '#9c5e48', '#66506f'], mx: ['#a85a42', '#b8694a', '#8a4f5c'], zh: ['#45596b', '#526668', '#5f5164'], metro: ['#3a5f86', '#3f7f8c', '#6a5a9a'] };
const COPAS: Record<Mata, Record<Cultura, string[]>> = {
  arbol: { eu: ['#3f7a5c', '#4f8a5a', '#2f6a62'], mx: ['#4a8a55', '#8f6bd6', '#3f7a52'], zh: ['#4a8060', '#d98aa8', '#3f7468'] }, // jacarandas y ciruelos en flor
  cipres: { eu: ['#2c5f52', '#356b55', '#2a5560'], mx: ['#2c5f52', '#356b55', '#2a5560'], zh: ['#2c5f52', '#356b55', '#2a5560'] },
  agave: { eu: ['#5f9a94', '#6fa89a', '#558c8c'], mx: ['#5f9a94', '#6fa89a', '#558c8c'], zh: ['#5f9a94', '#6fa89a', '#558c8c'] },
  farol: { eu: ['#ffffff', '#ffffff', '#ffffff'], mx: ['#ffffff', '#ffffff', '#ffffff'], zh: ['#ffffff', '#ffffff', '#ffffff'] },
  pajar: { eu: ['#b89552', '#c4a25e', '#a8864a'], mx: ['#b89552', '#c4a25e', '#a8864a'], zh: ['#b89552', '#c4a25e', '#a8864a'] },
};
const MATAS = Object.keys(COPAS) as Mata[];

const HUECO: Molde = { position: [new Float32Array(9), 3] };
const filas = () => Array.from({ length: 5 }, () => new THREE.Vector3(0, 6, 2));

export class CiudadVerso {
  readonly scene = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  private movil = innerWidth < 760;
  private dur = 1.25;
  /** Lo que comparten todos los sombreadores: se cambia aqui una vez y les llega a todos. */
  private u = {
    uT: { value: 10 }, uDur: { value: this.dur }, uTiempo: { value: 0 }, uTramo: { value: this.movil ? 36 : 64 },
    uRect0: { value: new THREE.Vector2(6, 2) }, uRect1: { value: new THREE.Vector2(6, 2) }, uFilas0: { value: filas() }, uFilas1: { value: filas() }, uRenglon0: { value: new THREE.Vector2(1, 6) }, uRenglon1: { value: new THREE.Vector2(1, 6) },
    uTrama: { value: new THREE.Vector4(...TRAZAS.caserío.trama) }, uPlaza: { value: new THREE.Vector4(1, 1, 1, 0) }, uAlcance: { value: 4 }, uAltura: { value: 1 }, uCasas: { value: new THREE.Vector4(0, 1, 0, 3) },
    uNiebla: { value: crudo(NEBULOSA.ciudad.niebla) }, uNiebla0: { value: 26 }, uNiebla1: { value: 60 },
    uLetra: { value: crudo(NEBULOSA.ciudad.letra) }, uVentana: { value: crudo(NEBULOSA.ciudad.ventana) }, uTecho: { value: crudo(NEBULOSA.ciudad.techo) },
    uMuros: { value: MUROS['eu'].map(crudo) }, uTejas: { value: TEJAS['eu'].map(crudo) }, uRodapie: { value: 0 }, uVidrio: { value: 0 },
    uSuelo: { value: crudo(NEBULOSA.ciudad.suelo) }, uCalle: { value: crudo(NEBULOSA.ciudad.calle) }, uCampo: { value: new THREE.Color(0.1, 0.2, 0.15) }, uTierra: { value: crudo('#4a3a3c') }, uPiso: { value: 1 },
    uMasA: { value: null as THREE.Texture | null }, uMasB: { value: null as THREE.Texture | null }, uTamA: { value: new THREE.Vector2(1, 1) }, uTamB: { value: new THREE.Vector2(1, 1) },
  };
  private casas: THREE.Mesh;
  private gente: THREE.Mesh;
  private barrio: THREE.Mesh;
  private sombra: THREE.Mesh | null = null;
  private paseo: THREE.Mesh;
  private plaza: THREE.Mesh;
  private matas = {} as Record<Mata, THREE.Mesh>;
  private lugar = '';
  private t0 = 0;
  private ancho = 1;
  private alto = 1;
  private largo = 20;
  private fondo = 4;
  private dist = 20;
  private distMeta = 20;
  private pedido = 0;
  private obrero = obrero();
  private lienzo: HTMLCanvasElement | null = null;
  private alLlegar = ({ data }: MessageEvent<Plano | { lugar: string; piezas: Piezas }>) => {
    if ('lugar' in data) { if (data.lugar === this.lugar) this.levantar(data.piezas); } else if (data.id === this.pedido) this.aplicar(data);
  };
  private vacia = true;

  constructor(private sinMovimiento: () => boolean, private alCambiar: () => void = () => {}) {
    const mat = (vertexShader: string, fragmentShader: string, mas: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, ...mas, uniforms: { ...this.u, ...(mas.uniforms ?? {}) } });
    const pon = (g: THREE.BufferGeometry, m: THREE.ShaderMaterial) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; this.scene.add(x); return x; };
    const cielo = pon(new THREE.SphereGeometry(1, 24, 16), mat(CIELO_V, CIELO_F, { side: THREE.BackSide, depthWrite: false }));
    cielo.renderOrder = -1;
    const negra = () => { const t = new THREE.DataTexture(new Uint8Array(2), 1, 1, THREE.RGFormat); t.needsUpdate = true; return t; };
    this.u.uMasA.value = negra();
    this.u.uMasB.value = negra();
    pon(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), mat(SUELO_V, SUELO_F));
    this.casas = pon(this.viajera(MAX_EDIFICIOS, true), mat(LETRA_V, EDIFICIO_F));
    this.gente = pon(this.viajera(MAX_GENTE, false), mat(VIAJE_V, GENTE_F));
    // el sombreador depende de que atributos hay: con mallas sin posicion se compilaria otra vez al llegar las de verdad
    const nada = this.vestir(new THREE.BufferGeometry(), HUECO), matB = mat(BARRIO_V, EDIFICIO_F);
    this.barrio = pon(nada, matB);
    // la sombra es la misma casa echada en el suelo; el minimo entre colores evita que se encimen
    if (!this.movil) {
      this.sombra = pon(nada, mat(BARRIO_V, SOMBRA_F, { defines: { SOMBRA: '' }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    }
    this.paseo = pon(nada, mat(PASEO_V, GENTE_F));
    for (const m of MATAS) this.matas[m] = pon(nada, mat(MATA_V, PINTURA_F, { uniforms: { uCopas: { value: COPAS[m].eu.map(crudo) } } }));
    this.plaza = pon(nada, mat(PLAZA_V, PINTURA_F, { uniforms: { uCopas: { value: COPAS.arbol.eu.map(crudo) } } }));
    this.obrero?.addEventListener('message', this.alLlegar);
    this.mostrarPoblacion(false);
    this.vaciar();
  }

  /** La ciudad hereda de su planeta algo del color; de su extension, la traza; y de su autor, la arquitectura. */
  situar(color: string, segundo: THREE.Color, tipo: TipoCiudad, cultura: Cultura) {
    const c = NEBULOSA.ciudad, u = this.u, t = TRAZAS[tipo], metro = tipo === 'metrópoli', campo = t.suelo < 2;
    // es de noche: los colores del planeta llegan apagados
    const apaga = (x: THREE.Color, k: number) => { const g = x.r * 0.3 + x.g * 0.59 + x.b * 0.11; return x.clone().lerp(new THREE.Color(g, g, g), k); };
    const mundo = apaga(crudo(color), 0.35), otro = apaga(segundo, 0.45), llave = metro ? 'metro' : cultura, viva = cultura === 'mx' && !metro;
    u.uNiebla.value.copy(crudo(c.niebla)).lerp(mundo, 0.22);
    u.uSuelo.value.copy(crudo(c.suelo)).lerp(mundo, 0.07);
    u.uCalle.value.copy(crudo(tipo === 'pueblo' ? (cultura === 'mx' ? '#5a4550' : '#48424f') : '#35305a')).lerp(mundo, 0.2);
    u.uTecho.value.copy(crudo(metro ? '#3f4a72' : '#6a6484')).lerp(otro, 0.12);
    u.uMuros.value.forEach((x, i) => x.copy(crudo(MUROS[llave][i])).lerp(otro, viva ? 0.06 : 0.16));
    u.uTejas.value.forEach((x, i) => x.copy(crudo(TEJAS[llave][i])).lerp(otro, 0.14));
    u.uCampo.value.copy(crudo(cultura === 'mx' ? '#3a6a4c' : '#2f6652')).lerp(mundo, 0.34).multiplyScalar(0.8);
    u.uTierra.value.copy(crudo(cultura === 'mx' ? '#6b4a40' : '#55474c')).lerp(mundo, 0.24);
    u.uRodapie.value = viva ? 1 : 0;
    u.uVidrio.value = metro ? 1 : 0;
    u.uPiso.value = t.suelo;
    u.uTrama.value.set(...t.trama);
    u.uPlaza.value.set(t.plaza[0], t.plaza[1], t.atrio, this.movil ? 0 : 0.1);
    u.uAlcance.value = t.alcance;
    u.uAltura.value = t.letra;
    // las casas del verso son de aqui: tejado en el caserio, azotea en Mexico y en la metropoli
    u.uCasas.value.set(...(viva ? [0, 1, 0, tipo === 'caserío' ? 3 : 8] : metro ? [0, 1, 4, 0] : tipo === 'ciudad' ? [0, 1, 3, 6] : [3, 1, 2, 0]) as [number, number, number, number]);
    const lugar = `${tipo}|${cultura}`;
    if (lugar === this.lugar) return;
    this.lugar = lugar;
    for (const m of MATAS) ((this.matas[m].material as THREE.ShaderMaterial).uniforms['uCopas'].value as THREE.Color[]).forEach((x, i) => x.copy(crudo(COPAS[m][cultura][i])).lerp(otro, 0.12).multiplyScalar(campo ? 0.92 : 0.8));
    // la poblacion se arma en el worker; mientras llega, no se ve la anterior
    this.mostrarPoblacion(false);
    if (this.obrero && trabajador) this.obrero.postMessage({ urbe: [tipo, cultura, this.movil], lugar });
    else this.levantar(piezasDe(tipo, cultura, this.movil));
  }

  private mostrarPoblacion(si: boolean) {
    for (const m of [this.casas, this.gente, this.barrio, this.sombra, this.paseo, this.plaza, ...Object.values(this.matas)]) if (m) m.visible = si;
  }

  private levantar(p: Piezas) {
    const cambia = (m: THREE.Mesh, g: THREE.BufferGeometry) => { m.geometry.dispose(); m.geometry = g; };
    if (this.casas.geometry.getAttribute('position').count === 3) { this.vestir(this.casas.geometry, p.edificio); this.vestir(this.gente.geometry, p.persona); }
    cambia(this.barrio, this.fijas(p.edificio, { aLugar: 4, aForma: 4 }, p.casas));
    if (this.sombra) this.sombra.geometry = this.barrio.geometry;
    cambia(this.paseo, this.fijas(p.persona, { aRuta: 3, aPaso: 3 }, p.paseo));
    cambia(this.plaza, this.vestir(new THREE.BufferGeometry(), p.plaza));
    this.mostrarPoblacion(true);
    for (const m of MATAS) {
      const hay = p.matas[m].length > 0;
      this.matas[m].visible = hay;
      cambia(this.matas[m], hay ? this.fijas(p.formas[m], { aPos: 4, aSem: 1 }, p.matas[m]) : new THREE.BufferGeometry());
    }
    this.alCambiar();
  }

  /** De noche, sin verso: todavia no se ha levantado ninguna casa de letra. */
  vaciar() {
    for (const m of [this.casas, this.gente]) for (const k of ['aDesde', 'aHasta']) { this.dato(m, k).fill(0); m.geometry.getAttribute(k).needsUpdate = true; }
    this.vacia = true;
    this.pedido++;
  }

  /** Malla instanciada con datos intercalados que no cambian. */
  private fijas(base: Molde, forma: Record<string, number>, datos: Float32Array) {
    const g = this.vestir(new THREE.InstancedBufferGeometry(), base), paso = Object.values(forma).reduce((a, b) => a + b, 0), b = new THREE.InstancedInterleavedBuffer(datos, paso);
    let i = 0;
    for (const [k, n] of Object.entries(forma)) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, i)); i += n; }
    g.instanceCount = datos.length / paso;
    return g;
  }

  private vestir<G extends THREE.BufferGeometry>(g: G, molde: Molde): G {
    for (const [k, [a, n]] of Object.entries(molde)) g.setAttribute(k, new THREE.BufferAttribute(a, n));
    return g;
  }

  /** Malla instanciada de lo que viaja: de donde sale, a donde va, cuando arranca y, en las casas, su tamano. */
  private viajera(n: number, conTamano: boolean) {
    const g = this.vestir(new THREE.InstancedBufferGeometry(), HUECO), pon = (k: string, d: number) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * d), d).setUsage(THREE.DynamicDrawUsage));
    pon('aDesde', 4); pon('aHasta', 4); pon('aRetraso', 2);
    if (conTamano) pon('aTam', 4);
    const r = (g.getAttribute('aRetraso') as THREE.InstancedBufferAttribute).array;
    for (let i = 0; i < n; i++) r[i * 2 + 1] = (i * 0.6180339) % 1;
    g.instanceCount = n;
    return g;
  }

  private dato(m: THREE.Mesh, k: string) {
    return (m.geometry.getAttribute(k) as THREE.InstancedBufferAttribute).array as Float32Array;
  }

  /** Lleva la ciudad al verso dado: el worker hace el plano y aqui solo se sube a la GPU. */
  mostrar(verso: string, idioma: string) {
    // pantalla vertical: renglones mas cortos, para que el verso se vea grande y no un hilo
    const p: PedidoPlano = { id: ++this.pedido, verso: verso.trim() || '·', han: idioma === 'zh', ancho: this.ancho / this.alto < 0.8 ? 400 : 860, idioma };
    if (this.obrero && trabajador) return this.obrero.postMessage(p);
    this.lienzo ??= document.createElement('canvas');
    this.aplicar(calcularPlano(this.lienzo, p));
  }

  private aplicar(plano: Plano) {
    const quieto = this.sinMovimiento(), t = quieto ? 99 : (performance.now() - this.t0) / 1000, u = this.u;
    for (const [m, hasta, n, lento] of [[this.casas, plano.edificios, plano.usados, 1], [this.gente, plano.gente, MAX_GENTE, 0.8]] as const) {
      const D = this.dato(m, 'aDesde'), H = this.dato(m, 'aHasta'), R = this.dato(m, 'aRetraso'), T = lento === 1 ? this.dato(m, 'aTam') : null, N = R.length / 2, dur = lento === 1 ? this.dur : this.dur * 1.15;
      for (let i = 0; i < N; i++) {
        // salir desde donde va ahora, aunque el cambio anterior no haya terminado (las cuentas del sombreador)
        const j = i * 4, k = Math.min(1, Math.max(0, (t - R[i * 2] * lento) / dur));
        if (this.vacia) { D.set([hasta[j], hasta[j + 1], 0, hasta[j + 3]], j); }
        else {
          const e = T ? curva(k) : k * k * (3 - 2 * k);
          D[j] += (H[j] - D[j]) * (T ? curva(k * 1.45) : e);
          D[j + 1] += (H[j + 1] - D[j + 1]) * (T ? curva(k * 1.45 - 0.45) : e);
          D[j + 2] += (H[j + 2] - D[j + 2]) * e;
          D[j + 3] += (H[j + 3] - D[j + 3]) * e;
          if (T) for (let x = j; x < j + 2; x++) T[x] += (T[x + 2] - T[x]) * e;
        }
        if (T) { T[j + 2] = plano.tamanos[i * 2]; T[j + 3] = plano.tamanos[i * 2 + 1]; if (this.vacia) { T[j] = T[j + 2]; T[j + 1] = T[j + 3]; } }
        // de izquierda a derecha, para empezar a leer antes de que termine
        R[i * 2] = 0.24 + Math.min(1, i / n) * 0.5 + R[i * 2 + 1] * 0.12;
      }
      H.set(hasta);
      for (const k of ['aDesde', 'aHasta', 'aRetraso', ...(T ? ['aTam'] : [])]) (m.geometry.getAttribute(k) as THREE.InstancedBufferAttribute).needsUpdate = true;
    }
    // el suelo iluminado pasa de un verso al otro
    u.uMasA.value!.dispose();
    u.uMasA.value = u.uMasB.value;
    u.uTamA.value.copy(u.uTamB.value);
    const tex = new THREE.DataTexture(plano.mascara, plano.mw, plano.mh, THREE.RGFormat);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    u.uMasB.value = tex;
    u.uTamB.value.set(plano.ancho, plano.hondo);
    u.uRect0.value.copy(u.uRect1.value);
    u.uRect1.value.set(plano.largo / 2 + 0.35, plano.fondo / 2 + 0.05);
    u.uFilas0.value.forEach((f, i) => f.copy(u.uFilas1.value[i]));
    u.uFilas1.value.forEach((f, i) => { const j = Math.min(i, plano.renglones - 1); f.set((j + 0.5 - plano.renglones / 2) * plano.paso, plano.medios[j] + 0.35, plano.paso / 2 + 0.02); });
    u.uRenglon0.value.copy(u.uRenglon1.value);
    u.uRenglon1.value.set(plano.renglones, plano.paso);
    if (this.vacia) { u.uRect0.value.copy(u.uRect1.value); u.uRenglon0.value.copy(u.uRenglon1.value); u.uFilas0.value.forEach((f, i) => f.copy(u.uFilas1.value[i])); }
    this.largo = plano.largo;
    this.fondo = plano.fondo;
    this.t0 = performance.now();
    u.uT.value = quieto ? 99 : 0;
    this.encuadrar();
    if (quieto || this.vacia) this.dist = this.distMeta;
    this.vacia = false;
    this.alCambiar();
  }

  medir(ancho: number, alto: number, desplazar: [number, number]) {
    this.ancho = ancho;
    this.alto = alto;
    this.camara.aspect = ancho / alto;
    this.camara.setViewOffset(ancho, alto, -desplazar[0] * ancho, -desplazar[1] * alto, ancho, alto);
    this.encuadrar();
    this.dist = this.distMeta;
  }

  /** Distancia para que el verso quepa con margen. Los versos cortos no llenan toda la pantalla. */
  private encuadrar() {
    const vertical = this.camara.aspect < 0.8;
    const ancho = Math.max(this.largo * (vertical ? 1.06 : 1.13), vertical ? 10 : 19);
    const tv = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2)), th = tv * this.camara.aspect;
    this.distMeta = Math.max(ancho / 2 / th + this.fondo * (vertical ? 0.42 : 0.3), (this.fondo * (vertical ? 1.05 : 0.84)) / tv, 8);
    this.camara.updateProjectionMatrix();
  }

  /** Dibuja un cuadro. `llegada` va de 1 (alto, al entrar) a 0. Devuelve true mientras haya que seguir. */
  dibujar(renderer: THREE.WebGLRenderer, ahora: number, dt: number, llegada = 0): boolean {
    const quieto = this.sinMovimiento();
    this.u.uT.value = quieto ? 99 : (ahora - this.t0) / 1000;
    this.u.uTiempo.value = quieto ? 3 : ahora / 1000;
    this.dist += (this.distMeta - this.dist) * (quieto ? 1 : 1 - Math.exp(-dt / 320));
    const d = this.dist * (1 + llegada * 1.6);
    // niebla segun la distancia: el verso nitido, el horizonte se pierde
    this.u.uNiebla0.value = d * 1.04;
    this.u.uNiebla1.value = d * 1.9;
    this.camara.near = d * 0.1;
    this.camara.far = d * 5;
    this.camara.updateProjectionMatrix();
    const vaiven = quieto ? 0 : Math.sin(ahora * 0.00018) * 0.05;
    const ang = 0.84 + llegada * 0.6; // inclinacion: se lee el verso desde las azoteas y se ven las fachadas
    this.camara.position.set(Math.sin(vaiven) * d * 0.5, Math.sin(ang) * d, Math.cos(ang) * d);
    this.camara.lookAt(0, 0, 0);
    renderer.render(this.scene, this.camara);
    return !quieto;
  }

  destruir() {
    this.obrero?.removeEventListener('message', this.alLlegar);
    this.u.uMasA.value?.dispose();
    this.u.uMasB.value?.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
  }
}
