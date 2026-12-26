import * as THREE from 'three';
import { Cultura, Epoca } from './culturas';
import { TipoCiudad } from './mundos';

/*
 * Lo que se levanta en la plaza de cada poblacion: su edificio mayor y lo que hay en el centro.
 * Cada uno sigue la forma de un edificio que existe; cual y con que fuente, en revision/ARQUITECTURA.md.
 * Pocas piezas y pocas caras: se ven a media calle de distancia, de noche.
 */

type Color = [number, number, number];
const hex = (h: string): Color => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Color;

/** Arma una sola malla con piezas sencillas, cada una con su color y su luz propia (0 pared, 1 encendida). */
export class Obra {
  private p: number[] = [];
  private c: number[] = [];
  /** Luz minima de lo que se ponga: el edificio mayor va iluminado desde el piso. */
  piso = 0;
  pon(g: THREE.BufferGeometry, color: string, luz = 0, mueve?: (m: THREE.Matrix4) => void) {
    const x = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4();
    mueve?.(m);
    x.applyMatrix4(m);
    const pos = x.getAttribute('position').array, k = hex(color);
    for (let i = 0; i < pos.length; i += 3) { this.p.push(pos[i], pos[i + 1], pos[i + 2]); this.c.push(...k, luz < 0 ? luz : Math.max(luz, this.piso)); }
    return this;
  }
  /** Caja apoyada en y. */
  caja(x: number, y: number, z: number, w: number, h: number, d: number, color: string, luz = 0) {
    return this.pon(new THREE.BoxGeometry(w, h, d), color, luz, (m) => m.makeTranslation(x, y + h / 2, z));
  }
  /** Tronco de cono (o prisma) apoyado en y. */
  cono(x: number, y: number, z: number, r0: number, r1: number, h: number, n: number, color: string, luz = 0, giro = 0) {
    return this.pon(new THREE.CylinderGeometry(r1, r0, h, n, 1, false), color, luz, (m) => m.makeRotationY(giro).setPosition(x, y + h / 2, z));
  }
  cupula(x: number, y: number, z: number, r: number, color: string, alto = 1, luz = 0) {
    return this.pon(new THREE.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), color, luz, (m) => m.makeScale(1, alto, 1).setPosition(x, y, z));
  }
  /** Techo de dos aguas con el lomo a lo largo de z, o de x si `cruza`. */
  aguas(x: number, y: number, z: number, w: number, h: number, d: number, color: string, cruza = false) {
    const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return this.pon(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), color, 0, (m) => (cruza ? m.makeRotationY(Math.PI / 2) : m).setPosition(x, y, z));
  }
  /** Pieza torneada: lista de (radio, alto). */
  torno(x: number, y: number, z: number, perfil: [number, number][], n: number, color: string, luz = 0) {
    return this.pon(new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), n), color, luz, (m) => m.makeTranslation(x, y, z));
  }
  /** Disco que mira al frente: reloj o roseton. */
  disco(x: number, y: number, z: number, r: number, color: string, luz = 1) {
    return this.pon(new THREE.CircleGeometry(r, 14), color, luz, (m) => m.makeTranslation(x, y, z));
  }
  cruz(x: number, y: number, z: number, s: number) { return this.caja(x, y, z, 0.03 * s, 0.24 * s, 0.03 * s, '#ffe2a8', 0.8).caja(x, y + 0.13 * s, z, 0.14 * s, 0.03 * s, 0.03 * s, '#ffe2a8', 0.8); }
  /** Ventanas o vanos encendidos en fila, de frente. */
  vanos(x: number, y: number, z: number, n: number, paso: number, w: number, h: number, luz = 0.9) { for (let k = 0; k < n; k++) this.caja(x + (k - (n - 1) / 2) * paso, y, z, w, h, 0.03, LUZ, luz); return this; }
  fin(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.c, 4));
    return g;
  }
}

export const LUZ = '#ffd48a';
const ORO = '#e8b04a', AGUA = '#62b8dc';

// ------------------------------------------------------------------ centro de la plaza
export function kiosco(o: Obra, z: number, s: number, techo: string, herreria: string) {
  o.cono(0, 0, z, 0.62 * s, 0.58 * s, 0.13 * s, 8, '#6d6488', 0, Math.PI / 8).caja(0, 0, z + 0.62 * s, 0.3 * s, 0.07 * s, 0.2 * s, '#7a7196');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; o.caja(Math.cos(a) * 0.5 * s, 0.13 * s, z + Math.sin(a) * 0.5 * s, 0.045 * s, 0.44 * s, 0.045 * s, herreria); }
  o.cono(0, 0.14 * s, z, 0.3 * s, 0.3 * s, 0.02, 8, LUZ, 1).cono(0, 0.5 * s, z, 0.54 * s, 0.54 * s, 0.05 * s, 8, LUZ, 0.9, Math.PI / 8);
  o.cono(0, 0.56 * s, z, 0.7 * s, 0.2 * s, 0.24 * s, 8, techo, 0, Math.PI / 8).cono(0, 0.8 * s, z, 0.16 * s, 0.16 * s, 0.08 * s, 8, LUZ, 0.8).cono(0, 0.88 * s, z, 0.24 * s, 0, 0.2 * s, 8, techo, 0, Math.PI / 8);
}
/** Fuente de tres platos. */
function fuente(o: Obra, z: number, s: number, piedra = '#b8b0c8') {
  o.cono(0, 0, z, 0.72 * s, 0.68 * s, 0.12 * s, 14, '#8d86a4').cono(0, 0.1 * s, z, 0.6 * s, 0.6 * s, 0.03 * s, 14, AGUA, 0.6);
  o.cono(0, 0.1 * s, z, 0.1 * s, 0.07 * s, 0.42 * s, 8, piedra).cono(0, 0.46 * s, z, 0.12 * s, 0.34 * s, 0.09 * s, 12, piedra).cono(0, 0.54 * s, z, 0.3 * s, 0.3 * s, 0.02, 12, '#8fd4ee', 0.8).cono(0, 0.55 * s, z, 0.03 * s, 0.01, 0.3 * s, 6, '#c9f0ff', 0.9);
}
function pozo(o: Obra, s: number, techo: string) {
  o.cono(0, 0, 0, 0.26 * s, 0.26 * s, 0.18 * s, 10, '#8b84a0').cono(0, 0.175 * s, 0, 0.19 * s, 0.19 * s, 0.01, 10, '#4fa3c7', 0.5);
  for (const e of [-1, 1]) o.caja(e * 0.24 * s, 0, 0, 0.035 * s, 0.52 * s, 0.035 * s, '#7a5a48');
  o.aguas(0, 0.5 * s, 0, 0.64 * s, 0.17 * s, 0.44 * s, techo);
}
/** Columna sobre gradas: picota portuguesa, cruz de mercado inglesa o crucero, segun el remate. */
function columna(o: Obra, s: number, remate: 'cruz' | 'bola' | 'techo') {
  for (let k = 0; k < 4; k++) o.cono(0, k * 0.06 * s, 0, (0.62 - k * 0.12) * s, (0.62 - k * 0.12) * s, 0.06 * s, 8, k % 2 ? '#9d95ae' : '#847c98');
  o.cono(0, 0.24 * s, 0, 0.07 * s, 0.06 * s, 1.05 * s, 8, '#cfc6d8');
  if (remate === 'cruz') o.caja(0, 1.29 * s, 0, 0.07 * s, 0.42 * s, 0.06 * s, '#d8cfdf').caja(0, 1.48 * s, 0, 0.3 * s, 0.07 * s, 0.06 * s, '#d8cfdf');
  else if (remate === 'bola') o.cono(0, 1.29 * s, 0, 0.13 * s, 0.13 * s, 0.08 * s, 8, '#d8cfdf').pon(new THREE.IcosahedronGeometry(0.13 * s, 1), ORO, 0.4, (m) => m.makeTranslation(0, 1.48 * s, 0));
  else { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; o.caja(Math.cos(a) * 0.4 * s, 0.12 * s, Math.sin(a) * 0.4 * s, 0.06 * s, 0.56 * s, 0.06 * s, '#b5a98f'); } o.cono(0, 0.68 * s, 0, 0.56 * s, 0.1 * s, 0.4 * s, 6, '#7d7a88'); }
}
function obelisco(o: Obra, s: number) { o.cono(0, 0, 0, 0.6 * s, 0.56 * s, 0.1 * s, 8, '#847c98').caja(0, 0.1 * s, 0, 0.44 * s, 0.3 * s, 0.44 * s, '#d6cfd8').cono(0, 0.4 * s, 0, 0.2 * s, 0.1 * s, 1.15 * s, 4, '#ece6ea', 0.12, Math.PI / 4).cono(0, 1.55 * s, 0, 0.1 * s, 0.02 * s, 0.24 * s, 6, '#ece6ea', 0.3); }
/** Pailou: portico chino de tres vanos. */
function pailou(o: Obra, z: number, s: number) {
  for (const x of [-0.95, -0.36, 0.36, 0.95]) o.caja(x * s, 0, z, 0.09 * s, (Math.abs(x) < 0.5 ? 1.0 : 0.74) * s, 0.09 * s, '#a63a34').caja(x * s, 0, z, 0.15 * s, 0.1 * s, 0.3 * s, '#a69cb0');
  o.caja(0, 0.82 * s, z, 0.86 * s, 0.13 * s, 0.07 * s, '#2f6f86').caja(0, 0.85 * s, z + 0.04 * s, 0.34 * s, 0.08 * s, 0.02, LUZ, 0.8).aguas(0, 0.98 * s, z, 0.42 * s, 0.2 * s, 1.14 * s, '#3f6a5c', true);
  for (const e of [-1, 1]) o.caja(e * 0.66 * s, 0.6 * s, z, 0.56 * s, 0.1 * s, 0.06 * s, '#2f6f86').aguas(e * 0.72 * s, 0.7 * s, z, 0.36 * s, 0.16 * s, 0.62 * s, '#3f6a5c', true);
}
/** Papel picado: hilos de banderitas del kiosco a los faroles. */
function papelPicado(o: Obra, hx: number, hz: number, z: number) {
  const tonos = ['#ff5f9e', '#ffb545', '#48c9b0', '#6f8dff', '#ff7d4d', '#c58bff'];
  let n = 0;
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x1 = s * hx * 0.96, z1 = z + e * hz * 0.9;
    for (let k = 1; k < 9; k++) {
      const u = k / 9, y = 0.86 + (0.7 - 0.86) * u - Math.sin(u * Math.PI) * 0.12;
      o.pon(new THREE.PlaneGeometry(0.13, 0.12), tonos[n++ % 6], 0.85, (m) => m.makeRotationX(-0.75).setPosition(x1 * u, y, z + (z1 - z) * u));
    }
    o.caja(x1, 0, z1, 0.03, 0.72, 0.03, '#5b4a66');
  }
}

// ------------------------------------------------------------------ edificio mayor
type Alzar = (o: Obra, z: number, s: number, grande: boolean, e: Epoca) => void;

/** Nave con techo de dos aguas y ventanas encendidas a los lados. Es el cuerpo de casi todas las iglesias. */
function nave(o: Obra, z: number, s: number, w: number, h: number, d: number, techo: number, muro: string, teja: string) {
  o.caja(0, 0, z - d * 0.5 * s, w * s, h * s, d * s, muro).aguas(0, h * s, z - d * 0.5 * s, w * 1.12 * s, techo * s, d * 1.03 * s, teja);
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) o.caja(e * (w / 2 + 0.005) * s, h * 0.3 * s, z - d * (0.2 + k * 0.28) * s, 0.03, h * 0.42 * s, 0.12 * s, LUZ, 0.9);
}

/** Parroquia mexicana del barroco: dos campanarios, portada de cantera y cupula de azulejo. */
const parroquia: Alzar = (o, z, s, grande) => {
  const cal = '#d9b98c', cantera = '#c98a72', azulejo = '#3f7fae';
  o.caja(0, 0, z - 0.6 * s, 1.15 * s, 0.95 * s, 1.5 * s, cal).caja(0, 0, z + 0.2 * s, 1.0 * s, 1.18 * s, 0.22 * s, cal);
  o.caja(0, 0, z + 0.33 * s, 0.46 * s, 1.08 * s, 0.06 * s, cantera).cono(0, 1.18 * s, z + 0.2 * s, 0.24 * s, 0.05 * s, 0.24 * s, 4, cantera, 0, Math.PI / 4);
  o.caja(0, 0, z + 0.37 * s, 0.22 * s, 0.42 * s, 0.03, LUZ, 0.8).caja(0, 0.62 * s, z + 0.37 * s, 0.15 * s, 0.22 * s, 0.03, LUZ, 1);
  for (const e of grande ? [-1, 1] : [1]) {
    const x = e * 0.68 * s;
    o.caja(x, 0, z + 0.2 * s, 0.42 * s, 1.32 * s, 0.42 * s, cal).caja(x, 1.32 * s, z + 0.2 * s, 0.48 * s, 0.05 * s, 0.48 * s, cantera);
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(x + a * 0.14 * s, 1.37 * s, z + (0.2 + b * 0.14) * s, 0.1 * s, 0.3 * s, 0.1 * s, cantera);
    o.caja(x, 1.38 * s, z + 0.2 * s, 0.12 * s, 0.24 * s, 0.12 * s, LUZ, 1).caja(x, 1.67 * s, z + 0.2 * s, 0.44 * s, 0.05 * s, 0.44 * s, cantera);
    o.cupula(x, 1.72 * s, z + 0.2 * s, 0.19 * s, azulejo, 1.15).cruz(x, 1.92 * s, z + 0.2 * s, s * 0.9);
  }
  o.cono(0, 0.95 * s, z - 0.85 * s, 0.42 * s, 0.42 * s, 0.24 * s, 8, cal).cupula(0, 1.19 * s, z - 0.85 * s, 0.42 * s, azulejo, 1.05).cono(0, 1.6 * s, z - 0.85 * s, 0.08 * s, 0.08 * s, 0.14 * s, 8, LUZ, 0.9).cruz(0, 1.74 * s, z - 0.85 * s, s);
};

/** Andes: convento encalado, portada de piedra oscura, dos torres bajas con chapitel y atrio con gradas en abanico. */
const convento: Alzar = (o, z, s, grande) => {
  const cal = '#e6dfe2', piedra = '#7d7486', teja = '#a5583f';
  for (let k = 0; k < 4; k++) o.cono(0, k * 0.045 * s, z + 0.5 * s, (0.62 - k * 0.1) * s, (0.62 - k * 0.1) * s, 0.045 * s, 16, k % 2 ? '#8f86a0' : '#a59cb2');
  nave(o, z + 0.2 * s, s, 0.95, 0.85, 1.7, 0.3, cal, teja);
  for (const e of [-1, 1]) o.caja(e * 1.15 * s, 0, z - 0.35 * s, 1.2 * s, 0.55 * s, 0.9 * s, cal).aguas(e * 1.15 * s, 0.55 * s, z - 0.35 * s, 0.98 * s, 0.24 * s, 1.24 * s, teja, true).vanos(e * 1.2 * s, 0.2 * s, z + 0.11 * s, 4, 0.24 * s, 0.09 * s, 0.2 * s);
  o.caja(0, 0, z + 0.24 * s, 0.6 * s, 1.08 * s, 0.1 * s, piedra).aguas(0, 1.08 * s, z + 0.24 * s, 0.6 * s, 0.16 * s, 0.1 * s, piedra).caja(0, 0.16 * s, z + 0.3 * s, 0.2 * s, 0.42 * s, 0.03, LUZ, 0.85).disco(0, 0.82 * s, z + 0.3 * s, 0.09 * s, LUZ);
  for (const e of grande ? [-1, 1] : [-1]) {
    const x = e * 0.5 * s;
    o.caja(x, 0, z + 0.12 * s, 0.36 * s, 1.12 * s, 0.36 * s, cal).caja(x, 1.12 * s, z + 0.12 * s, 0.42 * s, 0.05 * s, 0.42 * s, piedra).caja(x, 1.17 * s, z + 0.12 * s, 0.3 * s, 0.32 * s, 0.3 * s, cal).caja(x, 1.21 * s, z + 0.28 * s, 0.12 * s, 0.22 * s, 0.03, LUZ, 1);
    o.cono(x, 1.49 * s, z + 0.12 * s, 0.24 * s, 0, 0.46 * s, 4, '#c9c2cf', 0, Math.PI / 4).cruz(x, 1.92 * s, z + 0.12 * s, s * 0.8);
  }
};

/** Rio de la Plata: cabildo encalado, dos pisos de arcos y torre al centro. En el campo, la pulperia. */
const cabildo: Alzar = (o, z, s, grande) => {
  const cal = '#efe8e4', teja = '#a9573d';
  if (!grande) {
    // rancho largo con galeria y palenque para los caballos
    o.caja(0, 0, z - 0.3 * s, 2 * s, 0.6 * s, 0.8 * s, cal).aguas(0, 0.6 * s, z - 0.22 * s, 1.25 * s, 0.42 * s, 2.2 * s, '#a08a58', true).vanos(0, 0.05 * s, z + 0.11 * s, 4, 0.46 * s, 0.16 * s, 0.36 * s);
    for (let k = -3; k <= 3; k++) o.caja(k * 0.32 * s, 0, z + 0.36 * s, 0.05 * s, 0.62 * s, 0.05 * s, '#7a5a48');
    o.caja(1.5 * s, 0.3 * s, z + 0.5 * s, 0.7 * s, 0.04 * s, 0.04 * s, '#7a5a48').caja(1.2 * s, 0, z + 0.5 * s, 0.04 * s, 0.34 * s, 0.04 * s, '#7a5a48').caja(1.8 * s, 0, z + 0.5 * s, 0.04 * s, 0.34 * s, 0.04 * s, '#7a5a48');
    return;
  }
  o.caja(0, 0, z - 0.4 * s, 2.5 * s, 1.02 * s, 0.8 * s, cal).caja(0, 1.02 * s, z - 0.4 * s, 2.6 * s, 0.06 * s, 0.9 * s, '#cfc6cf').aguas(0, 1.08 * s, z - 0.45 * s, 0.7 * s, 0.16 * s, 2.4 * s, teja, true);
  for (const y of [0.06, 0.56]) o.vanos(0, y * s, z + 0.01 * s, 9, 0.27 * s, 0.17 * s, 0.32 * s, 0.75);
  for (let k = 0; k < 10; k++) o.caja((k - 4.5) * 0.27 * s, 0, z + 0.05 * s, 0.07 * s, 1 * s, 0.07 * s, cal);
  o.caja(0, 0.5 * s, z + 0.05 * s, 2.5 * s, 0.05 * s, 0.1 * s, '#cfc6cf');
  o.caja(0, 1.02 * s, z - 0.12 * s, 0.5 * s, 0.6 * s, 0.5 * s, cal).disco(0, 1.36 * s, z + 0.14 * s, 0.13 * s, LUZ).caja(0, 1.62 * s, z - 0.12 * s, 0.36 * s, 0.36 * s, 0.36 * s, cal).caja(0, 1.68 * s, z + 0.07 * s, 0.13 * s, 0.22 * s, 0.03, LUZ, 1).cupula(0, 1.98 * s, z - 0.12 * s, 0.2 * s, teja, 1.1).cono(0, 2.18 * s, z - 0.12 * s, 0.03 * s, 0.01, 0.4 * s, 5, ORO, 0.6);
};

/** Caribe: fachada barroca ondulada de coral y dos torres desiguales. */
const catedralHabana: Alzar = (o, z, s, grande) => {
  const coral = '#c9b9a4', oscuro = '#94846f';
  o.caja(0, 0, z - 0.7 * s, 1.35 * s, 0.9 * s, 1.5 * s, coral).caja(0, 0, z + 0.12 * s, 0.95 * s, 1.1 * s, 0.24 * s, coral).torno(0, 1.1 * s, z + 0.1 * s, [[0.46 * s, 0], [0.42 * s, 0.1 * s], [0.2 * s, 0.22 * s], [0.16 * s, 0.36 * s], [0, 0.46 * s]], 4, coral);
  for (const x of [-0.36, -0.17, 0.17, 0.36]) o.cono(x * s, 0, z + 0.27 * s, 0.05 * s, 0.045 * s, 0.86 * s, 7, '#e2d6c4').cono(x * s, 0.9 * s, z + 0.27 * s, 0.035 * s, 0.03 * s, 0.28 * s, 6, '#e2d6c4');
  o.caja(0, 0, z + 0.26 * s, 0.2 * s, 0.44 * s, 0.03, LUZ, 0.85).disco(0, 1.02 * s, z + 0.26 * s, 0.1 * s, LUZ);
  for (const [e, w, h] of grande ? [[-1, 0.32, 1.3], [1, 0.44, 1.42]] : [[1, 0.36, 1.2]]) {
    const x = e * 0.72 * s;
    o.caja(x, 0, z + 0.08 * s, w * s, h * s, w * s, coral).vanos(x, h * 0.36 * s, z + (0.09 + w / 2) * s, 1, 1, 0.1 * s, 0.22 * s).vanos(x, h * 0.72 * s, z + (0.09 + w / 2) * s, 1, 1, 0.13 * s, 0.24 * s, 1).caja(x, h * s, z + 0.08 * s, w * 1.12 * s, 0.05 * s, w * 1.12 * s, oscuro).cupula(x, (h + 0.05) * s, z + 0.08 * s, w * 0.44 * s, oscuro, 0.9).cruz(x, (h + 0.05 + w * 0.4) * s, z + 0.08 * s, s * 0.8);
  }
};

/** Espana: en el campo, espadana encalada; en la ciudad, la Giralda junto a su catedral. */
const espana: Alzar = (o, z, s, grande) => {
  if (!grande) {
    const cal = '#ddd3c8', teja = '#b0674a';
    nave(o, z + 0.1 * s, s, 0.95, 0.7, 1.6, 0.34, cal, teja);
    o.caja(0, 0, z + 0.14 * s, 1.06 * s, 1.0 * s, 0.16 * s, cal).caja(0, 1.0 * s, z + 0.14 * s, 0.7 * s, 0.34 * s, 0.16 * s, cal).vanos(0, 1.05 * s, z + 0.22 * s, 2, 0.3 * s, 0.14 * s, 0.22 * s, 1).aguas(0, 1.34 * s, z + 0.14 * s, 0.78 * s, 0.2 * s, 0.18 * s, teja).cruz(0, 1.5 * s, z + 0.14 * s, s).caja(0, 0, z + 0.23 * s, 0.22 * s, 0.4 * s, 0.03, LUZ, 0.8).disco(0, 0.74 * s, z + 0.23 * s, 0.09 * s, LUZ);
    return;
  }
  const ladrillo = '#c08a62', piedra = '#b8ab9c';
  o.caja(0.25 * s, 0, z - 0.6 * s, 2.0 * s, 0.7 * s, 1.5 * s, piedra).caja(0.25 * s, 0.7 * s, z - 0.6 * s, 0.7 * s, 0.4 * s, 1.5 * s, piedra).caja(0.25 * s, 0.7 * s, z - 0.6 * s, 1.9 * s, 0.4 * s, 0.6 * s, piedra);
  for (let k = 0; k < 6; k++) for (const e of [-1, 1]) o.cono((0.25 + e * 0.98) * s, 0.6 * s, z + (0.1 - k * 0.28) * s, 0.05 * s, 0, 0.42 * s, 4, '#d6cabb');
  o.vanos(0.35 * s, 0.14 * s, z + 0.16 * s, 5, 0.3 * s, 0.12 * s, 0.38 * s).disco(0.25 * s, 0.9 * s, z + 0.16 * s, 0.13 * s, LUZ);
  const x = -1.0 * s, t = z + 0.1 * s;
  o.caja(x, 0, t, 0.56 * s, 1.7 * s, 0.56 * s, ladrillo);
  for (const e of [-1, 0, 1]) o.caja(x + e * 0.16 * s, 0.5 * s, t + 0.285 * s, 0.1 * s, 1.0 * s, 0.02, e ? '#a06d49' : LUZ, e ? 0.1 : 0.55);
  o.caja(x, 1.7 * s, t, 0.62 * s, 0.05 * s, 0.62 * s, '#e6d8c0').caja(x, 1.75 * s, t, 0.5 * s, 0.32 * s, 0.5 * s, '#e6d8c0').vanos(x, 1.79 * s, t + 0.26 * s, 3, 0.15 * s, 0.09 * s, 0.22 * s, 1).caja(x, 2.07 * s, t, 0.36 * s, 0.22 * s, 0.36 * s, '#e6d8c0').cono(x, 2.29 * s, t, 0.15 * s, 0.13 * s, 0.18 * s, 8, '#e6d8c0').cupula(x, 2.47 * s, t, 0.13 * s, ladrillo).cono(x, 2.58 * s, t, 0.03 * s, 0.02 * s, 0.24 * s, 5, ORO, 0.7);
};

/** Portugal: en tiempos de Camoes, la torre de Belem; despues, la de los Clerigos. */
const portugal: Alzar = (o, z, s, grande, e) => {
  if (!grande) {
    const cal = '#efeae6', orla = '#3f6fb0';
    nave(o, z + 0.1 * s, s, 0.95, 0.72, 1.5, 0.36, cal, '#b5603f');
    o.caja(0, 0, z + 0.13 * s, 1.02 * s, 0.98 * s, 0.12 * s, cal).torno(0, 0.98 * s, z + 0.13 * s, [[0.5 * s, 0], [0.3 * s, 0.14 * s], [0, 0.34 * s]], 4, cal).caja(0, 0.08 * s, z + 0.2 * s, 0.92 * s, 0.2 * s, 0.02, orla, 0.15).caja(0, 0, z + 0.21 * s, 0.22 * s, 0.42 * s, 0.03, LUZ, 0.8).vanos(0, 0.6 * s, z + 0.2 * s, 2, 0.5 * s, 0.13 * s, 0.2 * s).caja(0.62 * s, 0, z, 0.3 * s, 1.2 * s, 0.3 * s, cal).cono(0.62 * s, 1.2 * s, z, 0.22 * s, 0, 0.34 * s, 4, orla, 0, Math.PI / 4).cruz(0.62 * s, 1.5 * s, z, s * 0.8);
    return;
  }
  if (e === 'antigua') {
    const p = '#d2c6b8';
    o.cono(0, 0, z + 0.05 * s, 1.0 * s, 0.94 * s, 0.5 * s, 6, p).vanos(0, 0.2 * s, z + 0.88 * s, 3, 0.26 * s, 0.09 * s, 0.1 * s);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; o.cono(Math.sin(a) * 0.92 * s, 0.42 * s, z + (0.05 + Math.cos(a) * 0.92) * s, 0.1 * s, 0.1 * s, 0.24 * s, 8, p).cupula(Math.sin(a) * 0.92 * s, 0.66 * s, z + (0.05 + Math.cos(a) * 0.92) * s, 0.11 * s, '#e6dccf', 1.1); }
    o.caja(0, 0.5 * s, z - 0.35 * s, 0.86 * s, 1.35 * s, 0.86 * s, p).caja(0, 0.98 * s, z + 0.12 * s, 0.6 * s, 0.3 * s, 0.14 * s, '#e6dccf').vanos(0, 1.02 * s, z + 0.2 * s, 5, 0.11 * s, 0.07 * s, 0.2 * s, 1).vanos(0, 1.5 * s, z + 0.085 * s, 2, 0.3 * s, 0.1 * s, 0.2 * s);
    o.caja(0, 1.85 * s, z - 0.35 * s, 0.94 * s, 0.12 * s, 0.94 * s, p).caja(0, 1.97 * s, z - 0.35 * s, 0.56 * s, 0.28 * s, 0.56 * s, p);
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.cono(a * 0.43 * s, 1.85 * s, z + (-0.35 + b * 0.43) * s, 0.08 * s, 0.08 * s, 0.24 * s, 8, p).cupula(a * 0.43 * s, 2.09 * s, z + (-0.35 + b * 0.43) * s, 0.09 * s, '#e6dccf', 1.2);
    return;
  }
  const g = '#a79fa8';
  o.cono(0, 0, z - 0.5 * s, 0.7 * s, 0.7 * s, 0.85 * s, 10, '#e8e2e0').cupula(0, 0.85 * s, z - 0.5 * s, 0.7 * s, '#a85f45', 0.4);
  for (const [w, y, h] of [[0.62, 0, 0.9], [0.54, 0.95, 0.55], [0.46, 1.55, 0.45], [0.36, 2.05, 0.35]]) o.caja(0, y * s, z + 0.25 * s, w * s, h * s, w * s, g).caja(0, (y + h) * s, z + 0.25 * s, w * 1.16 * s, 0.05 * s, w * 1.16 * s, '#c9c1c8').vanos(0, (y + h * 0.3) * s, z + (0.26 + w / 2) * s, 1, 1, w * 0.3 * s, h * 0.45 * s, 0.95);
  o.torno(0, 2.45 * s, z + 0.25 * s, [[0.17 * s, 0], [0.18 * s, 0.1 * s], [0.08 * s, 0.24 * s], [0, 0.44 * s]], 8, g).cruz(0, 2.86 * s, z + 0.25 * s, s);
};

/** Brasil: iglesia de Minas, torres redondas y frontis curvo con piedra jabon. */
const minas: Alzar = (o, z, s, grande) => {
  const cal = '#f0ebe4', jabon = '#8d9a92', teja = '#a8603f';
  o.cono(0, 0, z + 0.45 * s, 0.75 * s, 0.7 * s, 0.1 * s, 16, '#8f86a0');
  nave(o, z + 0.1 * s, s, 1.0, 0.85, 1.7, 0.32, cal, teja);
  o.caja(0, 0, z + 0.12 * s, 0.92 * s, 1.02 * s, 0.2 * s, cal).torno(0, 1.02 * s, z + 0.12 * s, [[0.46 * s, 0], [0.4 * s, 0.1 * s], [0.18 * s, 0.18 * s], [0, 0.34 * s]], 4, cal).caja(0, 0, z + 0.23 * s, 0.34 * s, 0.72 * s, 0.03, jabon).caja(0, 0, z + 0.25 * s, 0.2 * s, 0.44 * s, 0.03, LUZ, 0.85).disco(0, 0.86 * s, z + 0.24 * s, 0.12 * s, jabon, 0.2).cruz(0, 1.34 * s, z + 0.12 * s, s);
  for (const e of grande ? [-1, 1] : [1]) {
    const x = e * 0.62 * s;
    o.cono(x, 0, z - 0.02 * s, 0.24 * s, 0.24 * s, 1.22 * s, 12, cal).cono(x, 0.98 * s, z - 0.02 * s, 0.26 * s, 0.26 * s, 0.04 * s, 12, jabon).caja(x, 1.02 * s, z + 0.21 * s, 0.11 * s, 0.18 * s, 0.03, LUZ, 1).cono(x, 1.22 * s, z - 0.02 * s, 0.27 * s, 0.27 * s, 0.04 * s, 12, jabon).torno(x, 1.26 * s, z - 0.02 * s, [[0.22 * s, 0], [0.18 * s, 0.14 * s], [0.06 * s, 0.24 * s], [0.03 * s, 0.4 * s], [0, 0.46 * s]], 10, jabon);
  }
};

/** Italia: en el pueblo, iglesia y campanario suelto; en la ciudad, la cupula de Brunelleschi y el campanile de Giotto. */
const italia: Alzar = (o, z, s, grande) => {
  const piedra = '#c9a988', teja = '#b5573c';
  if (!grande) {
    nave(o, z + 0.1 * s, s, 0.9, 0.78, 1.5, 0.34, piedra, teja);
    o.disco(0, 0.66 * s, z + 0.115 * s, 0.12 * s, LUZ).caja(0, 0, z + 0.12 * s, 0.22 * s, 0.4 * s, 0.03, LUZ, 0.8);
    const x = -0.85 * s;
    o.caja(x, 0, z - 0.1 * s, 0.38 * s, 1.75 * s, 0.38 * s, '#b8947a').vanos(x, 1.38 * s, z + 0.1 * s, 2, 0.15 * s, 0.09 * s, 0.24 * s, 1).vanos(x, 0.9 * s, z + 0.1 * s, 1, 1, 0.08 * s, 0.2 * s).caja(x, 1.75 * s, z - 0.1 * s, 0.44 * s, 0.05 * s, 0.44 * s, piedra).cono(x, 1.8 * s, z - 0.1 * s, 0.3 * s, 0, 0.26 * s, 4, teja, 0, Math.PI / 4);
    return;
  }
  const marmol = '#e6ddd4', verde = '#5f8a78';
  o.caja(0.1 * s, 0, z - 0.35 * s, 0.95 * s, 0.95 * s, 1.1 * s, marmol).aguas(0.1 * s, 0.95 * s, z - 0.35 * s, 1.0 * s, 0.26 * s, 1.12 * s, teja).caja(0.1 * s, 0, z - 0.35 * s, 1.5 * s, 0.55 * s, 1.1 * s, marmol);
  for (const y of [0.18, 0.5, 0.8]) o.caja(0.1 * s, y * s, z + 0.205 * s, 0.94 * s, 0.04 * s, 0.02, verde);
  o.disco(0.1 * s, 0.76 * s, z + 0.22 * s, 0.13 * s, LUZ).vanos(0.1 * s, 0, z + 0.21 * s, 3, 0.4 * s, 0.16 * s, 0.38 * s);
  o.cono(0.1 * s, 0, z - 1.15 * s, 0.82 * s, 0.82 * s, 1.0 * s, 8, marmol, 0, Math.PI / 8).cono(0.1 * s, 1.0 * s, z - 1.15 * s, 0.72 * s, 0.72 * s, 0.22 * s, 8, marmol, 0, Math.PI / 8).torno(0.1 * s, 1.22 * s, z - 1.15 * s, [[0.74 * s, 0], [0.7 * s, 0.28 * s], [0.56 * s, 0.56 * s], [0.34 * s, 0.78 * s], [0.13 * s, 0.9 * s]], 8, teja).cono(0.1 * s, 2.1 * s, z - 1.15 * s, 0.12 * s, 0.12 * s, 0.24 * s, 8, LUZ, 0.7).cono(0.1 * s, 2.34 * s, z - 1.15 * s, 0.13 * s, 0, 0.22 * s, 8, marmol);
  const x = -0.86 * s;
  o.caja(x, 0, z + 0.05 * s, 0.4 * s, 2.15 * s, 0.4 * s, marmol).caja(x, 2.15 * s, z + 0.05 * s, 0.48 * s, 0.07 * s, 0.48 * s, piedra);
  for (let k = 0; k < 4; k++) o.caja(x, (0.42 + k * 0.42) * s, z + 0.05 * s, 0.42 * s, 0.035 * s, 0.42 * s, verde).vanos(x, (0.5 + k * 0.42) * s, z + 0.255 * s, k > 2 ? 1 : 2, 0.16 * s, k > 2 ? 0.17 * s : 0.07 * s, 0.24 * s, 0.9);
};

/** Francia: en el pueblo, iglesia romanica con aguja de pizarra; en la ciudad, catedral gotica de dos torres. */
const francia: Alzar = (o, z, s, grande) => {
  const piedra = '#bdb2ac', pizarra = '#4c5a72';
  if (!grande) {
    nave(o, z + 0.1 * s, s, 0.92, 0.7, 1.5, 0.5, piedra, pizarra);
    o.caja(0, 0, z + 0.22 * s, 0.46 * s, 1.25 * s, 0.46 * s, piedra).vanos(0, 0.88 * s, z + 0.455 * s, 2, 0.17 * s, 0.1 * s, 0.22 * s, 1).caja(0, 0, z + 0.455 * s, 0.2 * s, 0.36 * s, 0.03, LUZ, 0.8).cono(0, 1.25 * s, z + 0.22 * s, 0.35 * s, 0, 1.0 * s, 4, pizarra, 0, Math.PI / 4).cruz(0, 2.22 * s, z + 0.22 * s, s * 0.9);
    return;
  }
  nave(o, z, s, 0.85, 1.25, 1.9, 0.42, piedra, pizarra);
  o.caja(0, 0, z - 0.95 * s, 1.7 * s, 1.1 * s, 0.5 * s, piedra).aguas(0, 1.1 * s, z - 0.95 * s, 0.56 * s, 0.4 * s, 1.72 * s, pizarra, true);
  // arbotantes
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) o.caja(e * 0.72 * s, 0, z - (0.25 + k * 0.42) * s, 0.07 * s, 0.85 * s, 0.1 * s, piedra).pon(new THREE.BoxGeometry(0.42 * s, 0.05 * s, 0.07 * s), piedra, 0, (m) => m.makeRotationZ(-e * 0.7).setPosition(e * 0.58 * s, 0.95 * s, z - (0.25 + k * 0.42) * s));
  for (const e of [-1, 1]) o.caja(e * 0.46 * s, 0, z + 0.12 * s, 0.46 * s, 1.95 * s, 0.5 * s, piedra).vanos(e * 0.46 * s, 1.4 * s, z + 0.375 * s, 2, 0.17 * s, 0.09 * s, 0.42 * s, 0.95).caja(e * 0.46 * s, 1.95 * s, z + 0.12 * s, 0.5 * s, 0.05 * s, 0.54 * s, '#d2c8c2').vanos(e * 0.46 * s, 0, z + 0.375 * s, 1, 1, 0.22 * s, 0.4 * s, 0.75);
  o.caja(0, 0, z + 0.12 * s, 0.5 * s, 1.35 * s, 0.46 * s, piedra).caja(0, 0, z + 0.36 * s, 0.24 * s, 0.46 * s, 0.03, LUZ, 0.85).disco(0, 0.94 * s, z + 0.375 * s, 0.2 * s, '#8fb0ff', 0.9).disco(0, 0.94 * s, z + 0.38 * s, 0.11 * s, '#ff9ac0', 0.9).disco(0, 0.94 * s, z + 0.385 * s, 0.05 * s, LUZ).caja(0, 0.6 * s, z + 0.38 * s, 1.36 * s, 0.09 * s, 0.03, '#d2c8c2');
  o.cono(0, 1.5 * s, z - 0.95 * s, 0.1 * s, 0, 1.2 * s, 6, pizarra);
};

/** Inglaterra: torre cuadrada con almenas; antes de 1700, el teatro redondo del Globe; en el XIX, la torre del reloj de Westminster. */
const inglaterra: Alzar = (o, z, s, grande, e) => {
  const piedra = '#a8a29a', pizarra = '#5a6272';
  if (grande && e === 'antigua') {
    const cal = '#e2d8c4', viga = '#4f3a30', paja = '#a08b5c';
    o.cono(0, 0, z - 0.4 * s, 1.0 * s, 1.0 * s, 1.0 * s, 16, cal);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; o.caja(Math.sin(a) * 1.0 * s, 0, z + (-0.4 + Math.cos(a) * 1.0) * s, 0.06 * s, 1.0 * s, 0.06 * s, viga); if (k % 2) o.caja(Math.sin(a) * 0.99 * s, 0.58 * s, z + (-0.4 + Math.cos(a) * 0.99) * s, 0.14 * s, 0.16 * s, 0.14 * s, LUZ, 0.9); }
    for (const y of [0.02, 0.48, 0.96]) o.cono(0, y * s, z - 0.4 * s, 1.02 * s, 1.02 * s, 0.05 * s, 16, viga);
    o.torno(0, 1.0 * s, z - 0.4 * s, [[1.1 * s, 0], [0.82 * s, 0.32 * s], [0.62 * s, 0.05 * s], [0.6 * s, -0.3 * s]], 16, paja).cono(0, 0.6 * s, z - 0.4 * s, 0.6 * s, 0.6 * s, 0.12 * s, 16, LUZ, 0.55).aguas(0, 1.05 * s, z - 0.85 * s, 0.7 * s, 0.4 * s, 0.6 * s, paja).cono(0, 1.42 * s, z - 0.85 * s, 0.02 * s, 0.015 * s, 0.6 * s, 4, '#d8d0dc').caja(0.13 * s, 1.84 * s, z - 0.85 * s, 0.26 * s, 0.14 * s, 0.02, '#e8e0d8', 0.4);
    o.caja(0, 0, z + 0.62 * s, 0.26 * s, 0.42 * s, 0.05, LUZ, 0.85);
    return;
  }
  if (grande) {
    const m = '#b59a6c';
    o.caja(0.45 * s, 0, z - 0.5 * s, 2.0 * s, 0.75 * s, 0.7 * s, m).aguas(0.45 * s, 0.75 * s, z - 0.5 * s, 0.72 * s, 0.26 * s, 2.0 * s, pizarra, true).vanos(0.5 * s, 0.16 * s, z - 0.14 * s, 9, 0.2 * s, 0.09 * s, 0.4 * s);
    for (let k = 0; k < 7; k++) o.cono((-0.45 + k * 0.32) * s, 0.7 * s, z - 0.15 * s, 0.045 * s, 0, 0.34 * s, 4, m);
    const x = -0.85 * s, t = z - 0.1 * s;
    o.caja(x, 0, t, 0.42 * s, 1.75 * s, 0.42 * s, m).vanos(x, 0.3 * s, t + 0.215 * s, 3, 0.11 * s, 0.04 * s, 1.2 * s, 0.5).caja(x, 1.75 * s, t, 0.5 * s, 0.42 * s, 0.5 * s, m).disco(x, 1.96 * s, t + 0.256 * s, 0.17 * s, '#fff2cc').caja(x, 2.17 * s, t, 0.42 * s, 0.14 * s, 0.42 * s, LUZ, 0.7).cono(x, 2.31 * s, t, 0.34 * s, 0.06 * s, 0.5 * s, 4, pizarra, 0, Math.PI / 4).cono(x, 2.8 * s, t, 0.05 * s, 0, 0.24 * s, 4, ORO, 0.6);
    return;
  }
  nave(o, z, s, 0.85, 0.62, 1.4, 0.42, piedra, pizarra);
  o.caja(0, 0, z + 0.24 * s, 0.56 * s, 1.4 * s, 0.56 * s, piedra).vanos(0, 0.98 * s, z + 0.525 * s, 2, 0.18 * s, 0.11 * s, 0.26 * s, 1).caja(0, 0, z + 0.525 * s, 0.2 * s, 0.38 * s, 0.03, LUZ, 0.8).disco(0, 0.74 * s, z + 0.525 * s, 0.1 * s, LUZ);
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) o.caja(a * 0.23 * s, 1.4 * s, z + (0.24 + b * 0.23) * s, 0.1 * s, a && b ? 0.26 * s : 0.12 * s, 0.1 * s, piedra);
};

/** Norteamerica y Australia: capilla de tablas blancas con aguja; en la ciudad, casa de gobierno de ladrillo con torre de reloj. */
const norte: Alzar = (o, z, s, grande) => {
  const tabla = '#f2efee', techo = '#59606e';
  if (!grande) {
    nave(o, z + 0.1 * s, s, 0.86, 0.66, 1.4, 0.42, tabla, techo);
    o.caja(0, 0, z + 0.2 * s, 0.4 * s, 1.12 * s, 0.4 * s, tabla).caja(0, 0, z + 0.405 * s, 0.2 * s, 0.38 * s, 0.03, '#9c3a34', 0.2).disco(0, 0.7 * s, z + 0.405 * s, 0.09 * s, LUZ).caja(0, 1.12 * s, z + 0.2 * s, 0.3 * s, 0.3 * s, 0.3 * s, tabla).caja(0, 1.17 * s, z + 0.355 * s, 0.12 * s, 0.2 * s, 0.02, LUZ, 1).cono(0, 1.42 * s, z + 0.2 * s, 0.2 * s, 0, 0.95 * s, 8, tabla, 0.1).cono(0, 2.34 * s, z + 0.2 * s, 0.015 * s, 0.01, 0.2 * s, 4, ORO, 0.7);
    // granero rojo
    o.caja(1.35 * s, 0, z - 0.3 * s, 0.8 * s, 0.55 * s, 0.95 * s, '#9c3a34').aguas(1.35 * s, 0.55 * s, z - 0.3 * s, 0.86 * s, 0.4 * s, 1.0 * s, techo).caja(1.35 * s, 0, z + 0.18 * s, 0.3 * s, 0.36 * s, 0.02, tabla, 0.15);
    return;
  }
  const ladrillo = '#a5523f';
  o.caja(0, 0, z - 0.45 * s, 1.9 * s, 0.85 * s, 0.9 * s, ladrillo).caja(0, 0.85 * s, z - 0.45 * s, 1.98 * s, 0.06 * s, 0.98 * s, tabla).aguas(0, 0.91 * s, z - 0.45 * s, 0.9 * s, 0.2 * s, 1.9 * s, techo, true);
  for (const y of [0.1, 0.5]) o.vanos(0, y * s, z + 0.01 * s, 8, 0.23 * s, 0.1 * s, 0.24 * s);
  for (const e of [-1, 1]) o.caja(e * 1.35 * s, 0, z - 0.45 * s, 0.7 * s, 0.6 * s, 0.7 * s, ladrillo).aguas(e * 1.35 * s, 0.6 * s, z - 0.45 * s, 0.74 * s, 0.2 * s, 0.74 * s, techo, true).vanos(e * 1.35 * s, 0.16 * s, z - 0.09 * s, 3, 0.2 * s, 0.09 * s, 0.24 * s);
  o.caja(0, 0, z + 0.05 * s, 0.6 * s, 1.35 * s, 0.6 * s, ladrillo).caja(0, 0, z + 0.36 * s, 0.2 * s, 0.42 * s, 0.03, LUZ, 0.8).caja(0, 1.35 * s, z + 0.05 * s, 0.66 * s, 0.05 * s, 0.66 * s, tabla).caja(0, 1.4 * s, z + 0.05 * s, 0.46 * s, 0.4 * s, 0.46 * s, tabla).disco(0, 1.6 * s, z + 0.29 * s, 0.14 * s, LUZ).cono(0, 1.8 * s, z + 0.05 * s, 0.2 * s, 0.18 * s, 0.32 * s, 8, tabla).cono(0, 1.84 * s, z + 0.05 * s, 0.205 * s, 0.185 * s, 0.2 * s, 8, LUZ, 0.75).cupula(0, 2.12 * s, z + 0.05 * s, 0.2 * s, techo, 1.1).cono(0, 2.32 * s, z + 0.05 * s, 0.03 * s, 0, 0.55 * s, 5, tabla, 0.3);
};

/** Alemania: en el pueblo, torre con bulbo; en la ciudad, ayuntamiento de hastial escalonado y las dos agujas de Colonia. */
const alemania: Alzar = (o, z, s, grande) => {
  const cal = '#ddd2c2', teja = '#8f4a3a', cobre = '#5f9484';
  if (!grande) {
    nave(o, z, s, 0.9, 0.72, 1.5, 0.62, cal, teja);
    o.caja(0, 0, z + 0.2 * s, 0.46 * s, 1.45 * s, 0.46 * s, cal).vanos(0, 1.12 * s, z + 0.435 * s, 1, 1, 0.15 * s, 0.22 * s, 1).disco(0, 0.88 * s, z + 0.435 * s, 0.11 * s, LUZ).caja(0, 0, z + 0.435 * s, 0.2 * s, 0.38 * s, 0.03, LUZ, 0.8).torno(0, 1.45 * s, z + 0.2 * s, [[0.3 * s, 0], [0.18 * s, 0.1 * s], [0.27 * s, 0.26 * s], [0.24 * s, 0.4 * s], [0.07 * s, 0.56 * s], [0.03 * s, 0.86 * s], [0, 0.9 * s]], 8, cobre).cruz(0, 2.32 * s, z + 0.2 * s, s * 0.8);
    return;
  }
  const gris = '#8b8796';
  nave(o, z - 0.2 * s, s, 0.85, 1.25, 1.7, 0.5, gris, '#4d5666');
  for (const e of [-1, 1]) {
    const x = e * 0.42 * s, t = z + 0.05 * s;
    o.caja(x, 0, t, 0.44 * s, 1.55 * s, 0.44 * s, gris).vanos(x, 0.9 * s, t + 0.225 * s, 2, 0.16 * s, 0.07 * s, 0.5 * s, 0.9).cono(x, 1.55 * s, t, 0.23 * s, 0.2 * s, 0.35 * s, 8, gris).cono(x, 1.9 * s, t, 0.22 * s, 0, 1.15 * s, 8, '#a39fac').cruz(x, 3.0 * s, t, s * 0.7);
    for (const a of [-1, 1]) o.cono(x + a * 0.2 * s, 1.5 * s, t + 0.2 * s, 0.05 * s, 0, 0.42 * s, 4, gris);
  }
  o.vanos(0, 0, z + 0.275 * s, 3, 0.42 * s, 0.18 * s, 0.42 * s, 0.8).disco(0, 1.0 * s, z - 0.16 * s, 0.14 * s, LUZ);
  // ayuntamiento con hastial en escalera
  const x = 1.45 * s, t = z - 0.1 * s;
  o.caja(x, 0, t - 0.3 * s, 0.95 * s, 0.75 * s, 0.9 * s, '#c79a72').aguas(x, 0.75 * s, t - 0.34 * s, 0.98 * s, 0.68 * s, 0.86 * s, teja);
  for (let k = 0; k < 4; k++) o.caja(x, (0.75 + k * 0.18) * s, t + 0.15 * s, (0.95 - k * 0.24) * s, 0.2 * s, 0.06 * s, '#d8b088');
  o.vanos(x, 0.08 * s, t + 0.16 * s, 3, 0.28 * s, 0.17 * s, 0.26 * s).vanos(x, 0.46 * s, t + 0.16 * s, 4, 0.21 * s, 0.1 * s, 0.2 * s).disco(x, 1.0 * s, t + 0.19 * s, 0.1 * s, LUZ);
};

/** Rusia: en la aldea, iglesia de madera de muchas cupulas; en la ciudad, catedral blanca de cinco cupulas doradas y su campanario. */
const rusia: Alzar = (o, z, s, grande) => {
  const bulbo = (x: number, y: number, zz: number, r: number, color: string, luz: number) => o.cono(x, y, zz, r * 0.62, r * 0.62, r * 1.1, 8, grande ? '#ece8ee' : '#8a6a52').torno(x, y + r * 1.1, zz, [[r * 0.62, 0], [r * 1.0, r * 0.45], [r * 0.92, r * 0.95], [r * 0.4, r * 1.6], [r * 0.08, r * 2.1], [0, r * 2.2]], 9, color, luz).cruz(x, y + r * 3.2, zz, r * 3.4);
  if (!grande) {
    const tronco = '#7d5f4a', tabla = '#9aa0a8';
    o.caja(0, 0, z - 0.2 * s, 1.25 * s, 0.55 * s, 1.25 * s, tronco).aguas(0, 0.55 * s, z - 0.2 * s, 1.35 * s, 0.4 * s, 1.3 * s, tabla).cono(0, 0.4 * s, z - 0.2 * s, 0.52 * s, 0.46 * s, 0.75 * s, 8, tronco).cono(0, 1.12 * s, z - 0.2 * s, 0.56 * s, 0.3 * s, 0.2 * s, 8, tabla);
    bulbo(0, 1.3 * s, z - 0.2 * s, 0.24 * s, '#b9c0c6', 0.12);
    for (const a of [-1, 1]) for (const b of [-1, 1]) bulbo(a * 0.46 * s, 0.82 * s, z + (-0.2 + b * 0.42) * s, 0.15 * s, '#b9c0c6', 0.12);
    o.caja(0, 0, z + 0.44 * s, 0.24 * s, 0.4 * s, 0.03, LUZ, 0.85).vanos(0, 0.22 * s, z + 0.435 * s, 2, 0.8 * s, 0.12 * s, 0.16 * s);
    return;
  }
  const cal = '#ece8ee';
  o.caja(0, 0, z - 0.45 * s, 1.45 * s, 1.15 * s, 1.25 * s, cal);
  for (let k = 0; k < 4; k++) o.pon(new THREE.CylinderGeometry(0.18 * s, 0.18 * s, 0.05 * s, 12, 1, false, 0, Math.PI), cal, 0.06, (m) => m.makeRotationFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2, 'ZXY')).setPosition((k - 1.5) * 0.362 * s, 1.15 * s, z + 0.17 * s)).caja((k - 1.5) * 0.362 * s, 0.4 * s, z + 0.18 * s, 0.07 * s, 0.5 * s, 0.03, LUZ, 0.9);
  for (let k = 0; k < 5; k++) o.caja((k - 2) * 0.362 * s, 0, z + 0.19 * s, 0.05 * s, 1.15 * s, 0.05 * s, '#d4cedb');
  o.caja(0, 0, z + 0.2 * s, 0.22 * s, 0.36 * s, 0.03, LUZ, 0.7);
  bulbo(0, 1.15 * s, z - 0.45 * s, 0.34 * s, ORO, 0.38);
  for (const a of [-1, 1]) for (const b of [-1, 1]) bulbo(a * 0.46 * s, 1.15 * s, z + (-0.45 + b * 0.38) * s, 0.22 * s, ORO, 0.32);
  const x = 1.3 * s;
  o.cono(x, 0, z - 0.2 * s, 0.32 * s, 0.3 * s, 1.1 * s, 8, cal).cono(x, 1.1 * s, z - 0.2 * s, 0.25 * s, 0.24 * s, 0.6 * s, 8, cal).cono(x, 1.2 * s, z - 0.2 * s, 0.256 * s, 0.246 * s, 0.3 * s, 8, LUZ, 0.75).cono(x, 1.7 * s, z - 0.2 * s, 0.18 * s, 0.17 * s, 0.4 * s, 8, cal);
  bulbo(x, 2.05 * s, z - 0.2 * s, 0.19 * s, ORO, 0.4);
};

/** China: pagoda de ladrillo de planta cuadrada (Tang) o de madera de ocho lados (despues), con su puerta. */
const china: Alzar = (o, z, s, grande, e) => {
  const tang = e === 'antigua', lados = tang ? 4 : 8, giro = Math.PI / lados, pisos = grande ? 7 : 5, muro = tang ? '#c0a07a' : '#9c4238';
  let y = 0.14 * s;
  o.cono(0, 0, z, 1.0 * s, 0.95 * s, 0.14 * s, lados, '#77708f', 0, giro);
  for (let k = 0; k < pisos; k++) {
    const r = (0.64 - (k * 0.34) / pisos) * s, h = (tang ? 0.36 - k * 0.015 : 0.4 - k * 0.012) * s;
    o.cono(0, y, z, r, r * 0.96, h, lados, muro, 0, giro).caja(0, y + h * 0.22, z + r * (tang ? 0.69 : 0.93), 0.13 * s, h * 0.55, 0.03, LUZ, 0.95);
    if (tang) o.cono(0, y + h, z, r * 1.02, r * 1.16, 0.05 * s, 4, '#d8b88e', 0, giro).cono(0, y + h + 0.05 * s, z, r * 1.16, r * 0.92, 0.05 * s, 4, '#a08463', 0, giro);
    else o.cono(0, y + h * 0.3, z, r * 1.01, r * 1.01, h * 0.34, 8, LUZ, 0.7, giro).cono(0, y + h, z, r * 1.36, r * 0.86, 0.12 * s, 8, '#3f6468', 0, giro);
    y += h + (tang ? 0.1 : 0.1) * s;
  }
  o.cono(0, y, z, 0.12 * s, 0, 0.45 * s, 6, '#ffe2a8', 0.7);
};

/** Cupula apuntada o de bulbo, con su remate. */
const domo = (o: Obra, x: number, y: number, z: number, r: number, color: string, bulbo: number, luz = 0.18) =>
  o.torno(x, y, z, [[r * 0.94, 0], [r * (1 + bulbo), r * 0.3], [r * (0.98 + bulbo), r * 0.6], [r * 0.72, r * 1.05], [r * 0.34, r * 1.42], [r * 0.05, r * 1.7], [0, r * 1.72]], 12, color, luz).cono(x, y + r * 1.66, z, r * 0.05, 0, r * 0.42, 5, ORO, 0.8);

/** Mundo arabe: sala baja con almenas y alminar de base cuadrada, como en Kairuan y el Magreb; en la ciudad, patio de arcos y dos cupulas. */
const arabia: Alzar = (o, z, s, grande) => {
  const cal = '#ece0cc', arena = '#d2b084', w = (grande ? 2.3 : 1.35) * s, h = (grande ? 0.78 : 0.62) * s, d = 1.15 * s, zz = z - 0.35 * s;
  o.caja(0, 0, zz, w, h, d, cal);
  const n = Math.round(w / (0.17 * s));
  for (let k = 0; k < n; k++) o.caja((k - (n - 1) / 2) * (w / n), h, zz + d / 2 - 0.04 * s, 0.09 * s, 0.1 * s, 0.07 * s, cal);
  const arcos = grande ? 7 : 3;
  for (let k = 0; k < arcos; k++) {
    const x = (k - (arcos - 1) / 2) * 0.3 * s, medio = k === (arcos - 1) / 2, a = medio ? 0.46 : 0.32;
    o.caja(x, 0, zz + d / 2 + 0.01 * s, 0.15 * s, a * s, 0.03, LUZ, medio ? 0.85 : 0.6).disco(x, a * s, zz + d / 2 + 0.02 * s, 0.1 * s, LUZ, medio ? 0.85 : 0.6);
  }
  if (grande) o.caja(0, 0, zz + d / 2 - 0.02 * s, 0.62 * s, 0.98 * s, 0.16 * s, arena).caja(0, 0, zz + d / 2 + 0.07 * s, 0.26 * s, 0.5 * s, 0.03, LUZ, 0.9).disco(0, 0.5 * s, zz + d / 2 + 0.08 * s, 0.17 * s, LUZ, 0.9);
  domo(o, 0, h + (grande ? 0.16 : 0.08) * s, zz, (grande ? 0.36 : 0.27) * s, cal, 0);
  if (grande) { o.cono(0, h, zz, 0.36 * s, 0.35 * s, 0.17 * s, 12, arena); domo(o, 0.75 * s, h, zz - 0.2 * s, 0.2 * s, cal, 0); }
  const x = -(w / 2 - 0.22 * s), t = zz - 0.2 * s, alto = grande ? 1.75 : 1.2;
  o.caja(x, 0, t, 0.46 * s, alto * s, 0.46 * s, arena).caja(x, alto * s, t, 0.5 * s, 0.07 * s, 0.5 * s, cal);
  for (let k = 1; k < (grande ? 4 : 3); k++) o.caja(x, k * 0.4 * s, t + 0.235 * s, 0.1 * s, 0.2 * s, 0.02, LUZ, 0.85);
  o.caja(x, (alto + 0.07) * s, t, 0.3 * s, 0.36 * s, 0.3 * s, arena).caja(x, (alto + 0.14) * s, t + 0.155 * s, 0.12 * s, 0.2 * s, 0.02, LUZ, 1);
  domo(o, x, (alto + 0.43) * s, t, 0.15 * s, cal, 0, 0.3);
};

/** Persia y Azerbaiyan: en el pueblo, torre sepulcral de techo conico; en la ciudad, ivan con dos alminares y cupula turquesa. */
const persia: Alzar = (o, z, s, grande) => {
  const adobe = '#c9a878', turquesa = '#2f9aa6', azul = '#2f5f9a';
  if (!grande) {
    o.cono(0, 0, z - 0.1 * s, 0.62 * s, 0.6 * s, 0.12 * s, 10, '#a88a64').cono(0, 0.12 * s, z - 0.1 * s, 0.5 * s, 0.46 * s, 1.0 * s, 10, adobe).cono(0, 0.94 * s, z - 0.1 * s, 0.475 * s, 0.475 * s, 0.1 * s, 10, turquesa, 0.25).cono(0, 1.12 * s, z - 0.1 * s, 0.53 * s, 0, 0.95 * s, 10, turquesa, 0.12);
    o.caja(0, 0.12 * s, z + 0.4 * s, 0.32 * s, 0.6 * s, 0.1 * s, adobe).caja(0, 0.12 * s, z + 0.455 * s, 0.17 * s, 0.4 * s, 0.03, LUZ, 0.9);
    return;
  }
  const f = z + 0.12 * s;
  for (const e of [-1, 1]) { o.caja(e * 1.05 * s, 0, z - 0.3 * s, 1.0 * s, 0.75 * s, 0.7 * s, adobe); for (const y of [0.08, 0.42]) o.vanos(e * 1.08 * s, y * s, z + 0.06 * s, 3, 0.28 * s, 0.17 * s, 0.24 * s, 0.7); o.caja(e * 1.05 * s, 0.75 * s, z - 0.3 * s, 1.02 * s, 0.05 * s, 0.72 * s, turquesa, 0.2); }
  o.caja(0, 0, f - 0.2 * s, 1.15 * s, 1.35 * s, 0.4 * s, azul, 0.12).caja(0, 1.35 * s, f - 0.2 * s, 1.19 * s, 0.06 * s, 0.44 * s, turquesa, 0.25);
  o.caja(0, 0, f + 0.01 * s, 0.7 * s, 0.72 * s, 0.03, LUZ, 0.55).pon(new THREE.CircleGeometry(0.35 * s, 3), LUZ, 0.55, (m) => m.makeRotationZ(Math.PI / 2).scale(new THREE.Vector3(1.25, 1.15, 1)).setPosition(0, 0.92 * s, f + 0.026 * s)).caja(0, 0, f + 0.035 * s, 0.26 * s, 0.42 * s, 0.03, '#7a4a34');
  for (const e of [-1, 1]) { const x = e * 0.66 * s; o.cono(x, 0, f - 0.2 * s, 0.12 * s, 0.085 * s, 2.0 * s, 9, turquesa, 0.12).cono(x, 1.92 * s, f - 0.2 * s, 0.085 * s, 0.15 * s, 0.08 * s, 9, adobe).cono(x, 2.0 * s, f - 0.2 * s, 0.08 * s, 0.08 * s, 0.22 * s, 9, LUZ, 0.8); domo(o, x, 2.22 * s, f - 0.2 * s, 0.09 * s, turquesa, 0.05, 0.3); }
  o.cono(0, 0.9 * s, z - 0.85 * s, 0.56 * s, 0.56 * s, 0.6 * s, 14, azul, 0.12).cono(0, 1.2 * s, z - 0.85 * s, 0.565 * s, 0.565 * s, 0.08 * s, 14, LUZ, 0.5);
  domo(o, 0, 1.5 * s, z - 0.85 * s, 0.58 * s, turquesa, 0.12, 0.26);
};

/** Turquia otomana: cupula sobre cubo y alminar de lapiz; en la ciudad, cascada de medias cupulas y cuatro alminares, como las de Sinan. */
const otomana: Alzar = (o, z, s, grande) => {
  const piedra = '#cfc8c4', plomo = '#74869a';
  const alminar = (x: number, zz: number, h: number) => o.cono(x, 0, zz, 0.12 * s, 0.1 * s, 0.4 * s, 8, piedra).cono(x, 0.4 * s, zz, 0.075 * s, 0.065 * s, (h - 0.4) * s, 8, piedra).cono(x, h * 0.72 * s, zz, 0.07 * s, 0.13 * s, 0.07 * s, 8, piedra).cono(x, (h * 0.72 + 0.07) * s, zz, 0.075 * s, 0.075 * s, 0.05 * s, 8, LUZ, 0.9).cono(x, h * s, zz, 0.095 * s, 0, 0.42 * s, 8, plomo).cono(x, (h + 0.4) * s, zz, 0.015 * s, 0, 0.12 * s, 4, ORO, 0.9);
  if (!grande) {
    o.caja(0, 0, z - 0.3 * s, 1.0 * s, 0.68 * s, 1.0 * s, piedra).cono(0, 0.68 * s, z - 0.3 * s, 0.47 * s, 0.46 * s, 0.16 * s, 12, piedra).cupula(0, 0.84 * s, z - 0.3 * s, 0.47 * s, plomo, 0.85, 0.12).cono(0, 1.22 * s, z - 0.3 * s, 0.025 * s, 0, 0.16 * s, 4, ORO, 0.9);
    o.vanos(0, 0.4 * s, z + 0.205 * s, 3, 0.3 * s, 0.12 * s, 0.16 * s).caja(0, 0, z + 0.36 * s, 1.0 * s, 0.04 * s, 0.32 * s, piedra);
    for (const k of [-1.5, -0.5, 0.5, 1.5]) o.cono(k * 0.3 * s, 0, z + 0.48 * s, 0.035 * s, 0.035 * s, 0.4 * s, 6, piedra);
    o.caja(0, 0.4 * s, z + 0.36 * s, 1.04 * s, 0.05 * s, 0.34 * s, plomo).caja(0, 0, z + 0.21 * s, 0.2 * s, 0.34 * s, 0.03, LUZ, 0.9);
    alminar(0.62 * s, z - 0.05 * s, 1.55);
    return;
  }
  const c = z - 0.6 * s;
  o.caja(0, 0, c, 1.8 * s, 0.75 * s, 1.5 * s, piedra).caja(0, 0.75 * s, c, 1.25 * s, 0.35 * s, 1.15 * s, piedra);
  for (const y of [0.1, 0.44]) o.vanos(0, y * s, c + 0.755 * s, 7, 0.24 * s, 0.11 * s, 0.2 * s, 0.85);
  for (const [x, zz] of [[0.62, 0], [-0.62, 0], [0, 0.55], [0, -0.55]]) o.cupula(x * s, 0.76 * s, c + zz * s, 0.42 * s, plomo, 0.8, 0.12);
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.cupula(a * 0.7 * s, 0.75 * s, c + b * 0.56 * s, 0.17 * s, plomo, 0.9, 0.12);
  o.cono(0, 1.1 * s, c, 0.56 * s, 0.55 * s, 0.17 * s, 14, piedra).cono(0, 1.13 * s, c, 0.566 * s, 0.556 * s, 0.09 * s, 14, LUZ, 0.75).cupula(0, 1.27 * s, c, 0.56 * s, plomo, 0.82, 0.16).cono(0, 1.72 * s, c, 0.03 * s, 0, 0.24 * s, 4, ORO, 0.95);
  o.caja(0, 0, c + 0.79 * s, 0.4 * s, 0.6 * s, 0.08 * s, '#e0dad6').caja(0, 0, c + 0.835 * s, 0.2 * s, 0.42 * s, 0.03, LUZ, 0.9);
  for (const a of [-1, 1]) { alminar(a * 1.05 * s, c + 0.7 * s, 2.15); alminar(a * 1.05 * s, c - 0.7 * s, 2.15); }
};

/** Armenia y Georgia: iglesia de toba en cruz con tambor y techo de cono; en la ciudad, mas alta y con campanario aparte. */
const caucaso: Alzar = (o, z, s, grande) => {
  const toba = grande ? '#c4977c' : '#b08a78', techo = '#8a6458', k = grande ? 1.2 : 0.95, c = z - 0.35 * s, h = 0.72 * k * s;
  o.caja(0, 0, c, 1.7 * k * s, 0.07 * s, 1.4 * k * s, '#7a6a68');
  o.caja(0, 0, c, 0.62 * k * s, h, 1.3 * k * s, toba).aguas(0, h, c, 0.66 * k * s, 0.24 * k * s, 1.32 * k * s, techo).caja(0, 0, c, 1.55 * k * s, h, 0.62 * k * s, toba).aguas(0, h, c, 0.66 * k * s, 0.24 * k * s, 1.57 * k * s, techo, true);
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(a * 0.5 * k * s, 0, c + b * 0.44 * k * s, 0.46 * k * s, 0.5 * k * s, 0.38 * k * s, toba);
  const y = h + 0.14 * k * s;
  o.cono(0, y, c, 0.32 * k * s, 0.31 * k * s, 0.56 * k * s, 12, toba);
  for (const q of [-0.55, 0, 0.55]) o.caja(Math.sin(q) * 0.32 * k * s, y + 0.14 * k * s, c + Math.cos(q) * 0.32 * k * s, 0.055 * k * s, 0.3 * k * s, 0.03, LUZ, 0.95);
  o.cono(0, y + 0.55 * k * s, c, 0.38 * k * s, 0, 0.62 * k * s, 12, techo, 0.05).cruz(0, y + 1.24 * k * s, c, s);
  const f = c + 0.65 * k * s;
  o.caja(0, 0, f + 0.01 * s, 0.2 * k * s, 0.4 * k * s, 0.03, LUZ, 0.9).disco(0, 0.4 * k * s, f + 0.026 * s, 0.1 * k * s, LUZ, 0.9).caja(0, 0.56 * k * s, f + 0.01 * s, 0.05 * k * s, 0.2 * k * s, 0.03, LUZ, 0.9);
  if (grande) {
    const x = 1.45 * s, t = c + 0.2 * s;
    o.caja(x, 0, t, 0.5 * s, 0.95 * s, 0.5 * s, toba).vanos(x, 0.3 * s, t + 0.255 * s, 1, 1, 0.14 * s, 0.3 * s);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; o.cono(x + Math.cos(a) * 0.19 * s, 0.95 * s, t + Math.sin(a) * 0.19 * s, 0.035 * s, 0.035 * s, 0.36 * s, 6, toba); }
    o.cono(x, 0.97 * s, t, 0.1 * s, 0.1 * s, 0.3 * s, 8, LUZ, 0.7).cono(x, 1.31 * s, t, 0.29 * s, 0, 0.44 * s, 8, techo, 0.05).cruz(x, 1.8 * s, t, s * 0.7);
  } else o.caja(0.95 * s, 0, c + 0.55 * s, 0.26 * s, 0.5 * s, 0.09 * s, '#c89a80').cruz(0.95 * s, 0.14 * s, c + 0.61 * s, s * 0.9); // jachkar, la piedra con cruz
};

const MAYOR: Record<Cultura, Alzar> = { arabe: arabia, persa: persia, otomana, caucaso, mx: parroquia, andes: convento, pampa: cabildo, caribe: catedralHabana, es: espana, pt: portugal, br: minas, it: italia, fr: francia, en: inglaterra, us: norte, de: alemania, ru: rusia, zh: china };

/** Molino de campo: torre y aspas. */
function molino(o: Obra, x: number, z: number, muro: string, techo: string) {
  o.cono(x, 0, z, 0.32, 0.22, 0.95, 8, muro).cono(x, 0.95, z, 0.27, 0, 0.26, 8, techo);
  for (const a of [0.4, 0.4 + Math.PI / 2]) o.pon(new THREE.BoxGeometry(1.15, 0.1, 0.02), '#e9ddc4', 0.25, (m) => m.makeRotationZ(a).setPosition(x, 0.92, z + 0.32));
}

/** Todo lo de la plaza en una sola malla. El origen es el centro de la plaza; el edificio mayor queda detras. */
export function plazaDe(tipo: TipoCiudad, c: Cultura, e: Epoca, [hx, hz]: [number, number]): THREE.BufferGeometry {
  const o = new Obra(), atras = -hz - 0.62, campo = tipo === 'caserío', grande = tipo === 'ciudad' || tipo === 'metrópoli';
  const s = { caserío: 1, pueblo: 1.75, ciudad: 2.15, metrópoli: 2.4 }[tipo];
  const mayorGrande = grande || (tipo === 'pueblo' && ['mx', 'andes', 'caribe', 'br', 'pampa'].includes(c));
  o.piso = 0.2;
  MAYOR[c](o, atras - 0.35 * s, s, mayorGrande, e);
  o.piso = 0;
  if (c === 'mx') { if (campo) pozo(o, 0.9, '#a5583f'); else { kiosco(o, 0, grande ? 1.35 : 1.15, '#2f8f7a', '#e8e0f0'); papelPicado(o, hx, hz, 0); } }
  else if (c === 'zh') { if (campo) pozo(o, 0.9, '#45596b'); else pailou(o, hz * 0.35, grande ? 1.35 : 1.1); }
  else if (c === 'pampa') { if (campo) pozo(o, 0.95, '#a08a58'); else obelisco(o, grande ? 1.25 : 0.95); }
  else if (c === 'pt') { if (campo) pozo(o, 0.9, '#b5603f'); else columna(o, grande ? 1.3 : 1.05, 'bola'); }
  else if (c === 'br') { if (campo) columna(o, 0.75, 'cruz'); else if (e === 'moderna') kiosco(o, 0, 1.25, '#5f8a6a', '#efe9e2'); else fuente(o, 0, grande ? 1.2 : 0.95); }
  else if (c === 'es') { if (campo) columna(o, 0.7, 'cruz'); else fuente(o, 0, grande ? 1.25 : 0.95, '#d6cabb'); }
  else if (c === 'en') { if (campo) pozo(o, 0.9, '#6b6257'); else columna(o, grande ? 1.25 : 1.05, e === 'antigua' ? 'techo' : 'bola'); }
  else if (c === 'us') { if (campo) pozo(o, 0.9, '#59606e'); else kiosco(o, 0, grande ? 1.35 : 1.1, '#59606e', '#f2efee'); }
  else if (c === 'caribe') { if (campo) pozo(o, 0.9, '#b5603f'); else if (e === 'antigua') fuente(o, 0, 1); else kiosco(o, 0, grande ? 1.3 : 1.1, '#3f8f9c', '#f2ead8'); }
  else if (c === 'arabe' || c === 'persa') { if (campo) pozo(o, 0.85, '#b08a60'); else fuente(o, 0, grande ? 1.2 : 0.9, c === 'persa' ? '#3f9aa6' : '#e6dcca'); }
  else if (campo) pozo(o, 0.9, c === 'ru' ? '#6b5a4c' : '#8a4a3c');
  else if (c === 'ru' && !grande) pozo(o, 1.3, '#6b5a4c');
  else fuente(o, 0, grande ? 1.25 : 0.95, c === 'it' ? '#e6ddd4' : '#b8b0c8');
  if (campo && (c === 'es' || c === 'fr' || c === 'de' || c === 'pt')) molino(o, -hx - 0.7, atras + 0.1, c === 'es' ? '#efe8e2' : '#b7aec4', c === 'es' ? '#4a4452' : '#7d4a44');
  if (!campo) for (const x of [-1, 1]) for (const k of [-1, 0, 1]) o.caja(x * hx * 0.68, 0, k * hz * 0.55, 0.09, 0.1, 0.34, '#8a6a52');
  return o.fin();
}
