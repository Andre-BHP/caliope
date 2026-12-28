import * as THREE from 'three';
import { AIRE_F, AIRE_V, BARRIO_V, CIELO_F, CIELO_V, EDIFICIO_F, GENTE_F, HUMO_F, HUMO_V, LETRA_V, MATA_V, PASEO_V, PINTURA_F, PLAZA_V, SOMBRA_F, SUELO_F, SUELO_V, VIAJE_V } from './ciudad.glsl';
import { NEBULOSA } from './estilos';
import { AMBIENTES, TOMAS } from './ambiente';
import { Cultura, Epoca } from './culturas';
import { conTorres, estampaDe, trazaDe } from './estampa';
import { tamanoCiudad, TipoCiudad } from './mundos';
import { crudo } from './planetas';
import { calcularPlano, MAX_EDIFICIOS, MAX_GENTE, PedidoPlano, Plano } from './plano';
import { Mata, Molde, Pedido, Piezas, piezasDe } from './urbe';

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

const METRO = { muros: ['#454e86', '#544891', '#375684', '#62558a', '#414b7c', '#6a6399'], tejas: ['#3a5f86', '#3f7f8c', '#6a5a9a'] };
/** Copas que no dependen del lugar. `segunda` es el arbol propio de la cultura (estampa.ts). */
const COPAS: Partial<Record<Mata, string[]>> = { agave: ['#5f9a94', '#6fa89a', '#558c8c'], farol: ['#ffffff', '#ffffff', '#ffffff'], pajar: ['#b89552', '#c4a25e', '#a8864a'] };
const SEGUNDAS: Record<string, string[]> = { cipres: ['#2c5f52', '#356b55', '#2a5560'], palmera: ['#4a9a58', '#3f8a55', '#6aa850'], abedul: ['#9ab050', '#7aa050', '#b8a848'], conifera: ['#2c5f4a', '#25544a', '#356b50'], sombrilla: ['#3f7048', '#4a7a4c', '#356248'], ombu: ['#4f8a48', '#5f9450', '#437a44'], bambu: ['#7ab060', '#6aa058', '#8fb868'] };
const MATAS: Mata[] = ['arbol', 'cipres', 'agave', 'farol', 'pajar'];
const GRIS = Array.from({ length: 6 }, () => '#808080');
const MOTAS = 420;

/** Donde esta el lector: lo que hace distinta a una poblacion de otra. */
export interface Lugar { color: string; segundo: THREE.Color; tipo: TipoCiudad; versos: number; cultura: Cultura; epoca: Epoca; clima: number; toma: number }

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
    uTrama: { value: new THREE.Vector4(4.8, 1.4, 0.28, 1) }, uPlaza: { value: new THREE.Vector4(1, 1, 1, 0) }, uAlcance: { value: 4 }, uAltura: { value: 1 }, uCasas: { value: new THREE.Vector4(0, 1, 0, 3) },
    uNiebla: { value: crudo(NEBULOSA.ciudad.niebla) }, uNiebla0: { value: 26 }, uNiebla1: { value: 60 },
    uLetra: { value: crudo(NEBULOSA.ciudad.letra) }, uVentana: { value: crudo(NEBULOSA.ciudad.ventana) }, uTecho: { value: crudo(NEBULOSA.ciudad.techo) },
    uMuros: { value: GRIS.map(crudo) }, uTejas: { value: GRIS.slice(3).map(crudo) }, uRodapie: { value: 0 }, uFabrica: { value: 0 }, uNieve: { value: 0 }, uAfuera: { value: 0 },
    uLuz: { value: new THREE.Vector3(-0.45, 0.8, 0.4).normalize() }, uTinte: { value: new THREE.Vector3(1, 1, 1) }, uSol: { value: new THREE.Vector3(1, 1, 1) }, uCielo: { value: new THREE.Vector3(1, 1, 1) }, uCenit: { value: new THREE.Color() },
    uMota: { value: new THREE.Vector4(0, 0, 0, 0) }, uMotas: { value: [new THREE.Color(), new THREE.Color()] }, uCampoAire: { value: new THREE.Vector3(20, 8, 16) }, uPunto: { value: 1 }, uVidrio: { value: 0 },
    uSuelo: { value: crudo(NEBULOSA.ciudad.suelo) }, uCalle: { value: crudo(NEBULOSA.ciudad.calle) }, uCampo: { value: new THREE.Color(0.1, 0.2, 0.15) }, uTierra: { value: crudo('#4a3a3c') }, uPiso: { value: 1 },
    uMasA: { value: null as THREE.Texture | null }, uMasB: { value: null as THREE.Texture | null }, uTamA: { value: new THREE.Vector2(1, 1) }, uTamB: { value: new THREE.Vector2(1, 1) },
  };
  private casas: THREE.Mesh;
  private gente: THREE.Mesh;
  private barrio: THREE.Mesh;
  private sombra: THREE.Mesh | null = null;
  private sombraMatas: Partial<Record<Mata, THREE.Mesh>> = {};
  private humo: THREE.Points;
  private paseo: THREE.Mesh;
  private plaza: THREE.Mesh;
  private aire: THREE.Points;
  private toma = TOMAS[0];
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
      const oscura = { defines: { SOMBRA: '' }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
      this.sombra = pon(nada, mat(BARRIO_V, SOMBRA_F, oscura));
      const deMata = mat(MATA_V, SOMBRA_F, { ...oscura, uniforms: { uFijo: { value: 0 } } });
      for (const m of ['arbol', 'cipres'] as const) this.sombraMatas[m] = pon(nada, deMata);
    }
    this.paseo = pon(nada, mat(PASEO_V, GENTE_F));
    for (const m of MATAS) this.matas[m] = pon(nada, mat(MATA_V, PINTURA_F, { uniforms: { uFijo: { value: m === 'farol' || m === 'pajar' ? 1 : 0 }, uCopas: { value: GRIS.slice(3).map(crudo) } } }));
    this.plaza = pon(nada, mat(PLAZA_V, PINTURA_F, { uniforms: { uCopas: { value: GRIS.slice(3).map(crudo) } } }));
    // lo que flota en el aire: nieve, petalos, brasas, hojas...
    const g = new THREE.BufferGeometry(), motas = new Float32Array((this.movil ? 0.45 : 1) * MOTAS * 3).map((_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1).map(Math.abs);
    g.setAttribute('position', new THREE.BufferAttribute(motas, 3));
    this.aire = new THREE.Points(g, mat(AIRE_V, AIRE_F, { transparent: true, depthWrite: false }));
    this.aire.frustumCulled = false;
    this.scene.add(this.aire);
    // con sus atributos desde el principio: sin ellos se compilaba otro sombreador, y el bueno llegaba a media entrada
    const humo = new THREE.BufferGeometry();
    for (const [n, k] of [['position', 3], ['aLugar', 4], ['aForma', 4], ['aHumo', 2]] as const) humo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(k), k));
    this.humo = new THREE.Points(humo, mat(HUMO_V, HUMO_F, { transparent: true, depthWrite: false }));
    this.humo.frustumCulled = this.humo.visible = false;
    this.scene.add(this.humo);
    this.obrero?.addEventListener('message', this.alLlegar);
    this.mostrarPoblacion(false);
    this.vaciar();
  }

  /** De su planeta hereda el aire y algo del color; de sus versos, la extension; de su autor, la arquitectura y la epoca. */
  situar({ color, segundo, tipo, versos, cultura, epoca, clima, toma }: Lugar) {
    const c = NEBULOSA.ciudad, u = this.u, t = trazaDe(tipo, cultura, epoca), e = estampaDe(cultura, epoca, tipo), torres = conTorres(tipo, cultura, epoca), ciudad = tipo === 'ciudad' || tipo === 'metrópoli', a = AMBIENTES[clima];
    // los colores del planeta llegan apagados
    const apaga = (x: THREE.Color, k: number) => { const g = x.r * 0.3 + x.g * 0.59 + x.b * 0.11; return x.clone().lerp(new THREE.Color(g, g, g), k); };
    const mundo = apaga(crudo(color), 0.35), otro = apaga(segundo, 0.45), muros = torres ? METRO.muros : e.muros, tejas = torres ? METRO.tejas : e.tejas;
    u.uNiebla.value.copy(crudo(a.niebla)).lerp(mundo, 0.06);
    u.uCenit.value.copy(crudo(a.cenit));
    u.uLuz.value.set(...a.luz).normalize();
    u.uTinte.value.set(...a.tinte);
    u.uSol.value.set(...a.sol);
    u.uCielo.value.set(...a.cielo);
    u.uNieve.value = a.nieve;
    u.uAfuera.value = tipo === 'metrópoli' ? 0 : a.afuera;
    u.uSuelo.value.copy(crudo(c.suelo)).lerp(mundo, 0.07);
    u.uCalle.value.copy(crudo(t.suelo > 1 ? '#35305a' : '#524a56')).lerp(crudo(e.tierra), t.suelo > 1 ? 0 : 0.35).lerp(mundo, 0.1);
    u.uTecho.value.copy(crudo(torres ? '#3f4a72' : '#6a6484')).lerp(otro, 0.12);
    u.uMuros.value.forEach((x, i) => x.copy(crudo(muros[i])).lerp(otro, 0.05));
    u.uTejas.value.forEach((x, i) => x.copy(crudo(tejas[i])).lerp(otro, 0.05));
    u.uCampo.value.copy(crudo(e.campo)).lerp(otro, 0.22).multiplyScalar(0.8);
    u.uTierra.value.copy(crudo(e.tierra)).lerp(mundo, 0.1);
    u.uRodapie.value = e.rodapie && !torres ? 1 : 0;
    u.uFabrica.value = torres ? 0 : e.fabrica;
    u.uVidrio.value = torres ? 1 : 0;
    u.uPiso.value = t.suelo;
    u.uTrama.value.set(...t.trama);
    u.uPlaza.value.set(t.plaza[0], t.plaza[1], t.atrio, this.movil ? 0 : 0.1);
    u.uAlcance.value = t.alcance[0] + (t.alcance[1] - t.alcance[0]) * tamanoCiudad(versos);
    u.uAltura.value = t.letra;
    // las casas del verso son de aqui
    u.uCasas.value.set(...((torres ? [0, 1, 4, 0] : e.verso) as [number, number, number, number]));
    const f = a.flota;
    this.aire.visible = !!f && !this.sinMovimiento();
    if (f) { u.uMota.value.set(f.cae, f.viento, f.tam, f.luce); f.colores.forEach((x, i) => u.uMotas.value[i].copy(crudo(x))); }
    this.toma = TOMAS[toma % TOMAS.length];
    this.camara.fov = this.toma.lente;
    const lugar = `${tipo}|${cultura}|${epoca}`;
    for (const m of [...MATAS]) ((this.matas[m].material as THREE.ShaderMaterial).uniforms['uCopas'].value as THREE.Color[]).forEach((x, i) => x.copy(crudo((m === 'arbol' ? e.copas : m === 'cipres' ? SEGUNDAS[e.segunda] : COPAS[m]!)[i])).lerp(otro, 0.1).multiplyScalar(ciudad ? 0.84 : 0.94));
    if (lugar === this.lugar) return;
    this.lugar = lugar;
    // la poblacion se arma en el worker; mientras llega, no se ve la anterior
    this.mostrarPoblacion(false);
    const pedido: Pedido = [tipo, cultura, epoca, this.movil];
    if (this.obrero && trabajador) this.obrero.postMessage({ urbe: pedido, lugar });
    else this.levantar(piezasDe(...pedido));
  }

  /** Clase, cultura y epoca de lo que se ve; lo leen las pruebas. */
  get donde() { return this.lugar; }

  private mostrarPoblacion(si: boolean) {
    for (const m of [this.casas, this.gente, this.barrio, this.sombra, this.paseo, this.plaza, this.humo, ...Object.values(this.matas), ...Object.values(this.sombraMatas)]) if (m) m.visible = si;
  }

  private levantar(p: Piezas) {
    const cambia = (m: THREE.Mesh, g: THREE.BufferGeometry) => { m.geometry.dispose(); m.geometry = g; };
    if (this.casas.geometry.getAttribute('position').count === 3) { this.vestir(this.casas.geometry, p.edificio); this.vestir(this.gente.geometry, p.persona); }
    cambia(this.barrio, this.fijas(p.edificio, { aLugar: 4, aForma: 4 }, p.casas));
    if (this.sombra) this.sombra.geometry = this.barrio.geometry;
    this.humear(p.casas);
    cambia(this.paseo, this.fijas(p.persona, { aRuta: 3, aPaso: 3 }, p.paseo));
    cambia(this.plaza, this.vestir(new THREE.BufferGeometry(), p.plaza));
    this.mostrarPoblacion(true);
    for (const m of MATAS) {
      const hay = p.matas[m].length > 0;
      this.matas[m].visible = hay;
      cambia(this.matas[m], hay ? this.fijas(p.formas[m], { aPos: 4, aSem: 1 }, p.matas[m]) : new THREE.BufferGeometry());
      const s = this.sombraMatas[m];
      if (s) { s.geometry = this.matas[m].geometry; s.visible = hay; }
    }
    this.alCambiar();
  }

  /** Humo en algunas casas con tejado; en la metropoli y con movimiento reducido, no. */
  private humear(casas: Float32Array) {
    const BOCANADAS = this.movil ? 7 : 11, lugar: number[] = [], forma: number[] = [], humo: number[] = [];
    let n = 0;
    for (let i = 0; i < casas.length && n < (this.movil ? 7 : 18); i += 8) {
      const estilo = casas[i + 5], sem = casas[i + 6];
      if (estilo < 2 || estilo === 4 || estilo === 5 || estilo === 8 || (sem * 61) % 1 > 0.16) continue;
      n++;
      for (let k = 0; k < BOCANADAS; k++) { lugar.push(...casas.subarray(i, i + 4)); forma.push(...casas.subarray(i + 4, i + 8)); humo.push((k + sem) / BOCANADAS, sem); }
    }
    this.humo.geometry.dispose();
    this.humo.geometry = this.vestir(new THREE.BufferGeometry(), { position: [new Float32Array(n * BOCANADAS * 3), 3], aLugar: [new Float32Array(lugar), 4], aForma: [new Float32Array(forma), 4], aHumo: [new Float32Array(humo), 2] });
    this.humo.visible = n > 0 && !this.sinMovimiento() && this.u.uVidrio.value < 0.5;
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
    const p: PedidoPlano = { id: ++this.pedido, verso: verso.trim() || '·', han: idioma === 'zh' || idioma === 'ja', ancho: this.ancho / this.alto < 0.8 ? 400 : 860, idioma };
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

  /** Distancia para que el verso quepa con margen desde la toma de esta poblacion. Los versos cortos no llenan toda la pantalla. */
  private encuadrar() {
    const vertical = this.camara.aspect < 0.8, { sube, gira } = this.mirada();
    const tv = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2)), th = tv * this.camara.aspect;
    const mx = Math.max(this.largo, vertical ? 9.4 : 16.8) / 2, mz = this.fondo / 2, su = Math.sin(sube), cu = Math.cos(sube), sg = Math.sin(gira), cg = Math.cos(gira);
    let d = 8;
    // cada esquina del verso pide su propia distancia: lo que mide a lo ancho y a lo alto, mas lo que se acerca a la camara
    for (const x of [-mx, mx]) for (const z of [-mz, mz]) {
      const lado = Math.abs(x * cg - z * sg), frente = x * sg + z * cg;
      d = Math.max(d, (lado * (vertical ? 1.05 : 1.12)) / th + frente * cu, (Math.abs(frente * su) * (vertical ? 2.7 : 2.25)) / tv + frente * cu);
    }
    // en pantalla ancha cabe tambien el edificio mayor, que esta detras de la plaza
    if (!vertical) {
      const [, hz, atrio] = this.u.uPlaza.value, z = -(this.fondo / 2 + 0.95 + hz * 2 + atrio * 0.55), alto = atrio * (/\|(zh|japon|vietnam|tamil)\|/.test(this.donde) ? 1.75 : 0.95);
      d = Math.max(d, ((alto * cu - z * cg * su) * 1.12) / tv + z * cg * cu + alto * su);
    }
    this.distMeta = d;
    this.camara.updateProjectionMatrix();
  }
  /** En una pantalla angosta el giro haria el verso mas chico: se queda casi de frente. */
  private mirada() { return { sube: this.toma.sube, gira: this.camara.aspect < 0.8 ? this.toma.gira * 0.3 : this.toma.gira }; }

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
    // se mece un poco; al llegar baja en picada desde lo alto hasta su toma
    const { sube, gira } = this.mirada(), yaw = gira + (quieto ? 0 : Math.sin(ahora * 0.00018) * this.toma.mece * 0.5) + llegada * 0.35, ang = Math.min(1.5, sube + llegada * 0.7);
    this.camara.position.set(Math.sin(yaw) * Math.cos(ang) * d, Math.sin(ang) * d, Math.cos(yaw) * Math.cos(ang) * d);
    this.u.uCampoAire.value.set(d * 0.75, d * 0.5, d * 0.7);
    this.u.uPunto.value = renderer.domElement.height / 2 / Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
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
