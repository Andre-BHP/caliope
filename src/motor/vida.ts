import * as THREE from 'three';

/*
 * Lo que se mueve entre los mundos sin que nadie lo pida: polvo cercano, que da hondura al avanzar, y un cometa de vez en cuando.
 * - Polvo: dos cajas de granos que se repiten alrededor de la camara, una del doble que la otra. Al acercarse, la
 *   chica releva a la grande, asi hay polvo a cualquier distancia con los mismos puntos.
 * - Cometa: recorre una parabola alrededor de la estrella del autor (ecuacion de Barker). La cola de gas apunta
 *   siempre al lado contrario de la estrella y la de polvo se queda un poco atras, como en los de verdad.
 */
const POLVO_V = /* glsl */ `
attribute float aCapa;
uniform vec3 uOjo; uniform float uCaja; uniform float uPaso; uniform float uTiempo; uniform float uK; uniform float uPx;
varying float vA; varying float vTono;
void main() {
  float caja = uCaja * (1.0 + aCapa), sem = fract(position.x * 37.0 + position.z * 11.0);
  vec3 p = fract(position + vec3(sin(uTiempo * 0.05 + sem * 6.3), cos(uTiempo * 0.04 + sem * 9.0), uTiempo * 0.012) * 0.06 - uOjo / caja) - 0.5;
  vec4 mv = viewMatrix * vec4(uOjo + p * caja, 1.0);
  float d = -mv.z / caja, borde = 1.0 - smoothstep(0.36, 0.5, max(abs(p.x), max(abs(p.y), abs(p.z))));
  vA = uK * mix(1.0 - uPaso, uPaso, aCapa) * borde * smoothstep(0.03, 0.12, d) * (0.25 + 0.75 * sem * sem);
  vTono = sem;
  if (vA < 0.01 || d < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  gl_PointSize = clamp((0.45 + sem * 0.8) / (d + 0.16), 1.2, 5.0) * uPx;
  gl_Position = projectionMatrix * mv;
}`;
const POLVO_F = /* glsl */ `
varying float vA; varying float vTono;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float a = (1.0 - r) * (1.0 - r) * vA * 0.42;
  gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.68), vec3(0.78, 0.86, 1.0), step(0.6, vTono)) * a, a);
}`;
const COMETA_V = /* glsl */ `
uniform vec3 uCabeza; uniform vec3 uCola; uniform vec3 uAtras; uniform float uLargo;
varying vec2 vP;
void main() {
  float x = position.x + 0.5, l = x * 1.06 - 0.06; // empieza un poco antes de la cabeza, para que quepa su brillo
  vec3 c = uCabeza + (uCola * l + uAtras * max(0.0, l) * l * 0.42) * uLargo;
  vec4 mv = viewMatrix * vec4(c, 1.0), otro = viewMatrix * vec4(c + uCola, 1.0);
  vec2 eje = normalize(otro.xy / -otro.z - mv.xy / -mv.z + 1e-6);
  mv.xy += vec2(-eje.y, eje.x) * position.y * uLargo * 0.36;
  vP = vec2(l, position.y);
  gl_Position = projectionMatrix * mv;
}`;
const COMETA_F = /* glsl */ `
uniform float uK; uniform float uTiempo;
varying vec2 vP;
void main() {
  float x = max(vP.x, 0.0), y = vP.y * 0.36, cae = pow(1.0 - x, 2.2) * step(0.0, vP.x + 0.001);
  float hebra = 0.75 + 0.25 * sin(y * 420.0 / (0.25 + x) + sin(x * 14.0 - uTiempo * 1.6) * 1.4);
  float gas = exp(-pow((y - 0.02 * x) / (0.006 + 0.022 * x), 2.0)) * cae * hebra;
  float polvo = exp(-pow((y + 0.05 * x) / (0.008 + 0.075 * x), 2.0)) * cae * 0.55;
  float r = length(vec2(vP.x, y)), coma = exp(-r * r * 2600.0) * 1.5 + exp(-r * 62.0) * 0.6;
  float orilla = 1.0 - smoothstep(0.38, 0.5, abs(vP.y));
  vec3 c = (vec3(0.5, 0.72, 1.0) * gas + vec3(1.0, 0.85, 0.62) * polvo + vec3(0.86, 1.0, 0.92) * coma) * uK * orilla;
  gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
}`;

/** Cada cuanto pasa uno y cuanto tarda en cruzar, en segundos. */
const CADA = 64, CRUZA = 17;

export class Vida {
  private polvo: THREE.Points;
  private cometa: THREE.Mesh;
  private uP = { uOjo: { value: new THREE.Vector3() }, uCaja: { value: 1 }, uPaso: { value: 0 }, uTiempo: { value: 0 }, uK: { value: 0 }, uPx: { value: 1 } };
  private uC = { uCabeza: { value: new THREE.Vector3() }, uCola: { value: new THREE.Vector3() }, uAtras: { value: new THREE.Vector3() }, uLargo: { value: 1 }, uK: { value: 0 }, uTiempo: { value: 0 } };
  /** Orbita del que pasa ahora: hacia donde esta su punto mas cercano y hacia donde corre. */
  private orbita = { para: '', desde: 0, q: 1, p: new THREE.Vector3(), v: new THREE.Vector3() };

  constructor(scene: THREE.Scene, movil: boolean) {
    const n = movil ? 180 : 420, pos = new Float32Array(n * 3), capa = new Float32Array(n), aditivo = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
    let s = 7;
    const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { pos.set([azar(), azar(), azar()], i * 3); capa[i] = i % 2; }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('aCapa', new THREE.BufferAttribute(capa, 1));
    this.polvo = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: POLVO_V, fragmentShader: POLVO_F, uniforms: this.uP, ...aditivo }));
    this.cometa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 28, 1), new THREE.ShaderMaterial({ vertexShader: COMETA_V, fragmentShader: COMETA_F, uniforms: this.uC, side: THREE.DoubleSide, ...aditivo }));
    for (const x of [this.polvo, this.cometa]) { x.frustumCulled = x.visible = false; scene.add(x); }
  }

  /** Para compilarlos junto con los planetas, no al primer viaje. */
  muestras() { return [this.polvo.clone(), this.cometa.clone()]; }

  /** `sol`: la estrella del autor abierto y el tamano de su sector, o null si se ve la galaxia entera. */
  paso(t: number, quieto: boolean, camara: THREE.Camera, dist: number, px: number, sol: { id: string; p: THREE.Vector3; r: number } | null) {
    const cerca = 1 - THREE.MathUtils.smoothstep(dist, 5, 10), L = Math.log2(dist), u = this.uP;
    this.polvo.visible = cerca > 0;
    if (cerca > 0) {
      u.uOjo.value.copy(camara.position);
      u.uCaja.value = 2.4 * 2 ** Math.floor(L);
      u.uPaso.value = L - Math.floor(L);
      u.uTiempo.value = quieto ? 0 : t;
      u.uK.value = cerca;
      u.uPx.value = px;
    }
    this.cometa.visible = false;
    const o = this.orbita;
    if (quieto || !sol) { o.para = ''; return; }
    // el primero espera a que uno se acomode en el sector
    if (o.para !== sol.id) { o.para = sol.id; o.desde = t + 7; o.q = 0; }
    if (t < o.desde) return;
    const va = t - o.desde;
    if (va > CRUZA) { o.desde = t + CADA - CRUZA; o.q = 0; return; }
    if (!o.q) {
      // cruza por detras de la estrella, para que nunca pase frente a un titulo o un mundo
      const lejos = sol.p.clone().sub(camara.position).normalize(), arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(camara.quaternion), lado = new THREE.Vector3().crossVectors(lejos, arriba);
      const g = Math.sin(t * 12.9898) * 2.6;
      o.q = sol.r * 0.85;
      o.p.copy(arriba).multiplyScalar(Math.cos(g)).addScaledVector(lado, Math.sin(g)).multiplyScalar(0.8).addScaledVector(lejos, 0.6).normalize();
      o.v.crossVectors(o.p, lejos).normalize();
    }
    // Barker: s + s^3/3 = tiempo; r = q (1 + s^2)
    const m = (va / CRUZA - 0.5) * 7;
    let s = m * 0.6;
    for (let i = 0; i < 6; i++) s -= (s + s ** 3 / 3 - m) / (1 + s * s);
    const c = this.uC, r = 1 + s * s, h = c.uCabeza.value.copy(sol.p).addScaledVector(o.p, o.q * (1 - s * s)).addScaledVector(o.v, 2 * o.q * s);
    c.uCola.value.copy(h).sub(sol.p).normalize();
    c.uAtras.value.copy(o.p).multiplyScalar(2 * s).addScaledVector(o.v, -2).normalize();
    c.uLargo.value = (sol.r * 1.5) / Math.sqrt(r);
    c.uTiempo.value = t;
    const orilla = Math.min(1, va / 2.5, (CRUZA - va) / 2.5);
    c.uK.value = (0.95 * orilla) / Math.sqrt(r);
    this.cometa.visible = true;
  }
}
