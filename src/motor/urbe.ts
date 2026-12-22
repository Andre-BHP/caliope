import * as THREE from 'three';
import { TipoCiudad } from './mundos';
import { azarDe } from './plano';

/*
 * Urbanismo: que se construye alrededor del verso. Cada poblacion tiene su traza (manzanas de
 * distinto ancho, calles que se tuercen en los pueblos), sus casas, su plaza y sus arboles.
 * Todo se calcula una vez por poblacion y se guarda; la GPU decide que se ve segun donde quede el verso.
 */

/** De donde es la arquitectura: pueblo mexicano, ciudad china o la de siempre. */
export type Cultura = 'mx' | 'zh' | 'eu';

/** Siluetas de edificio. El numero es el indice de su perfil en el sombreador (ciudad.glsl.ts). */
export const E = { pretil: 0, caseta: 1, aguas: 2, cuatro: 3, escalon: 4, aguja: 5, mansarda: 6, choza: 7, toldo: 8 } as const;

export interface Traza {
  trama: [number, number, number, number]; // manzana, cuanto varia, media calle, cuanto se tuerce
  alcance: number; // hasta donde llega lo construido, desde el verso
  suelo: number; // 0 tierra, 1 empedrado, 2 asfalto
  plaza: [number, number]; // medio ancho y medio fondo
  atrio: number; // fondo de lo que va detras de la plaza: iglesia, pagoda o torre
  letra: number; // que tan altas son las casas del verso
}

export const TRAZAS: Record<TipoCiudad, Traza> = {
  caserío: { trama: [4.8, 1.4, 0.28, 1], alcance: 5, suelo: 0, plaza: [1.8, 1.1], atrio: 1.7, letra: 0.85 },
  pueblo: { trama: [4.1, 1.2, 0.36, 0.75], alcance: 8.5, suelo: 1, plaza: [2.9, 1.7], atrio: 2.7, letra: 1 },
  ciudad: { trama: [4.2, 0.9, 0.46, 0.22], alcance: 80, suelo: 2, plaza: [3.5, 2], atrio: 3.3, letra: 1.15 },
  metrópoli: { trama: [5, 0.6, 0.6, 0], alcance: 80, suelo: 2, plaza: [3.3, 1.9], atrio: 2, letra: 1.4 },
};

export type Mata = 'arbol' | 'cipres' | 'agave' | 'farol' | 'pajar';
export interface Urbe { casas: Float32Array; matas: Record<Mata, Float32Array> }

/** Orilla numero i entre manzanas. La misma cuenta esta en el sombreador (`borde`). */
const borde = (i: number, [P, J]: number[]) => i * P + (i * 0.618034 - Math.floor(i * 0.618034) - 0.5) * J;

function construir(tipo: TipoCiudad, cultura: Cultura, movil: boolean): Urbe {
  const azar = azarDe(tipo.length * 977 + cultura.charCodeAt(0) * 31), t = TRAZAS[tipo], [P, , S] = t.trama;
  const campo = tipo === 'caserío' || tipo === 'pueblo', mx = cultura === 'mx', zh = cultura === 'zh';
  const X = movil ? (campo ? 19 : 17) : campo ? 33 : 47, Z0 = movil ? -34 : campo ? -28 : -44, Z1 = movil ? 22 : 24;
  const casas: number[] = [], matas: Record<Mata, number[]> = { arbol: [], cipres: [], agave: [], farol: [], pajar: [] };
  const elige = <T,>(l: T[]) => l[Math.floor(azar() * l.length) % l.length];
  // x, z, ancho, fondo | alto, silueta, semilla, giro (0 mira al frente, 1 de lado)
  const casa = (x: number, z: number, w: number, d: number, alto: number, estilo: number, giro = 0) => casas.push(x, z, w, d, alto, estilo, azar(), giro);
  const mata = (m: Mata, x: number, z: number, escala: number, modo = 0) => matas[m].push(x, z, escala, modo, azar());

  const estiloCasa = () => {
    if (tipo === 'caserío') return mx ? elige([E.pretil, E.pretil, E.choza, E.pretil, E.aguas]) : zh ? elige([E.cuatro, E.choza, E.aguas]) : elige([E.aguas, E.aguas, E.choza, E.cuatro, E.aguas]);
    if (tipo === 'pueblo') return mx ? elige([E.pretil, E.pretil, E.caseta, E.toldo, E.aguas, E.pretil]) : zh ? elige([E.cuatro, E.cuatro, E.aguas, E.toldo, E.pretil]) : elige([E.aguas, E.cuatro, E.aguas, E.mansarda, E.toldo, E.pretil, E.cuatro]);
    if (tipo === 'ciudad') return mx ? elige([E.pretil, E.caseta, E.toldo, E.caseta, E.pretil, E.escalon]) : zh ? elige([E.cuatro, E.pretil, E.caseta, E.toldo, E.cuatro, E.escalon]) : elige([E.mansarda, E.pretil, E.mansarda, E.caseta, E.toldo, E.cuatro, E.escalon]);
    return elige([E.escalon, E.escalon, E.pretil, E.caseta, E.aguja, E.pretil]);
  };
  /** Una hilera de casas pegadas, de x0 a x1, con el fondo hacia el centro de la manzana. */
  const hilera = (x0: number, x1: number, z: number, fondo: number, alto: () => number) => {
    let x = x0;
    while (x1 - x > 0.45) {
      let w = (tipo === 'pueblo' ? 0.62 : 0.8) + azar() * (tipo === 'pueblo' ? 0.55 : 0.75);
      if (x1 - x - w < 0.5) w = x1 - x;
      const d = fondo * (0.82 + 0.18 * azar());
      if (azar() > (tipo === 'pueblo' ? 0.1 : 0.05)) casa(x + w / 2, z, w - 0.02, d, alto(), estiloCasa(), 0);
      else mata('arbol', x + w / 2, z, 0.75 + azar() * 0.4);
      x += w;
    }
  };

  const nx = Math.ceil(X / P) + 1;
  for (let i = -nx; i <= nx; i++)
    for (let j = Math.floor(Z0 / P); j <= Math.ceil(Z1 / P); j++) {
      const x0 = borde(i, t.trama) + S + 0.14, x1 = borde(i + 1, t.trama) - S - 0.14, z0 = borde(j, t.trama) + S + 0.14, z1 = borde(j + 1, t.trama) - S - 0.14;
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (w < 0.6 || d < 0.6) continue;
      if (tipo === 'caserío') {
        // casas sueltas con su corral, granero y arboles
        const n = 3 + Math.floor(azar() * 2.4);
        for (let k = 0; k < n; k++) {
          const granero = k === 0 && azar() < 0.35, hw = granero ? 0.8 : 0.62 + azar() * 0.35, hd = granero ? 1.25 : 0.6 + azar() * 0.25, s = k % 2 ? 1 : -1, e = k < 2 ? -1 : 1;
          casa(cx + s * (w / 2 - hw / 2 - azar() * 0.4), cz + e * (d / 2 - hd / 2 - azar() * 0.35), hw, hd, granero ? 0.86 : 0.5 + azar() * 0.2, granero ? E.aguas : estiloCasa(), azar() < 0.4 ? 1 : 0);
        }
        for (let k = 0; k < 4; k++) mata(mx && azar() < 0.4 ? 'agave' : azar() < 0.22 && !mx ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w, cz + (azar() - 0.5) * d * 0.4, 0.7 + azar() * 0.6);
      } else if (tipo === 'pueblo') {
        const f = Math.min(0.95, d * 0.36), alto = () => (azar() < 0.3 ? 0.86 : 0.56) + azar() * 0.16;
        hilera(x0, x1, z0 + f / 2, f, alto);
        hilera(x0, x1, z1 - f / 2, f, alto);
        const hueco = d - f * 2;
        if (hueco > 0.75) for (const s of [-1, 1]) if (azar() < 0.75) casa(cx + s * (w / 2 - 0.4), cz, hueco * 0.86, 0.76, alto(), estiloCasa(), 1);
        for (let k = 0; k < 2; k++) mata(azar() < 0.2 && !mx ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w * 0.35, cz + (azar() - 0.5) * hueco * 0.5, 0.7 + azar() * 0.5);
      } else {
        const parque = azar() < 0.09, metro = tipo === 'metrópoli';
        if (parque) {
          for (let k = 0; k < 9; k++) mata(azar() < 0.2 ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w * 0.9, cz + (azar() - 0.5) * d * 0.9, 0.9 + azar() * 0.6);
        } else if (metro) {
          // torres: una grande, dos medianas o cuatro
          const lejos = Math.min(1, Math.hypot(cx / X, cz / 30)), torre = () => 1.3 + azar() ** 2.2 * (3.4 + 3.6 * lejos), k = azar();
          if (k < 0.28) casa(cx, cz, w * 0.94, d * 0.94, torre() * 1.35, elige([E.escalon, E.aguja, E.escalon]));
          else if (k < 0.62) for (const s of [-1, 1]) casa(cx + s * w * 0.255, cz, w * 0.48, d * 0.94, torre(), estiloCasa());
          else for (const s of [-1, 1]) for (const e of [-1, 1]) casa(cx + s * w * 0.255, cz + e * d * 0.255, w * 0.48, d * 0.48, torre() * 0.85, estiloCasa());
        } else {
          const f = Math.min(1.15, d * 0.4), pisos = () => 0.95 + azar() ** 1.6 * 1.15;
          hilera(x0, x1, z0 + f / 2, f, pisos);
          hilera(x0, x1, z1 - f / 2, f, pisos);
          const hueco = d - f * 2;
          if (hueco > 0.6) for (const s of [-1, 1]) casa(cx + s * (w / 2 - 0.5), cz, hueco, 0.96, pisos(), estiloCasa(), 1);
          else mata('arbol', cx, cz, 0.8);
        }
        // arboles en la banqueta
        for (let x = x0 + 0.4; x < x1; x += 1.3) if (azar() < 0.5) mata('arbol', x, z1 + 0.07, 0.42 + azar() * 0.16);
      }
      if (tipo !== 'caserío') for (const [x, z] of [[x0 - 0.06, z1 + 0.06], [x1 + 0.06, z0 - 0.06]]) mata('farol', x, z, metroAlto(tipo));
      else if (azar() < 0.5) mata('farol', x0 - 0.04, z1 + 0.04, 0.85);
    }

  if (campo) {
    // el campo: hileras de arboles en los linderos, pajares o magueyes
    const paso = 4.8;
    for (let i = Math.floor(-X / paso) - 1; i <= X / paso + 1; i++)
      for (let j = Math.floor(Z0 / paso); j <= Z1 / paso + 1; j++) {
        const bx = (i - 0.5) * paso, bz = (j - 0.5) * paso, u = azar();
        if (mx && u < 0.62) for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) mata('agave', bx + 0.6 + a * 0.9, bz + 0.7 + b * 1.1, 0.75 + azar() * 0.3, 2);
        else if (u < 0.3) for (let k = 0; k < 3; k++) mata('pajar', bx + 1 + azar() * 3, bz + 1 + azar() * 3, 0.8 + azar() * 0.4, 2);
        else if (u < 0.5) for (let k = 0; k < 6; k++) mata(mx ? 'arbol' : elige<Mata>(['arbol', 'cipres']), bx + 0.5 + azar() * 3.8, bz + 0.5 + azar() * 3.8, 0.9 + azar() * 0.7, 2);
        if (azar() < 0.7) for (let k = 0; k < 5; k++) if (azar() < 0.8) mata('arbol', bx + 0.4 + k * 0.95, bz + (azar() - 0.5) * 0.2, 0.55 + azar() * 0.5, 2);
        if (azar() < 0.45) for (let k = 0; k < 5; k++) if (azar() < 0.8) mata(mx ? 'arbol' : 'cipres', bx + (azar() - 0.5) * 0.15, bz + 0.4 + k * 0.95, 0.6 + azar() * 0.4, 2);
      }
  }
  // la plaza lleva sus propios arboles y faroles; viajan con ella
  const [hx, hz] = t.plaza;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) mata('farol', s * hx * 0.5, e * hz * 0.62, metroAlto(tipo), 1);
    for (let k = 0; k < (tipo === 'caserío' ? 2 : 4); k++) mata('arbol', s * hx * 0.86, -hz * 0.8 + (k * hz * 1.6) / 3, tipo === 'caserío' ? 0.95 : 0.78 + azar() * 0.2, 1);
    if (!mx && tipo !== 'caserío') for (let k = 0; k < 2; k++) mata('cipres', s * (hx * 0.62 + k * 0.5), -hz - 0.7, 0.8, 1);
    if (mx) for (let k = 0; k < 3; k++) mata('agave', s * (hx * 0.62 + k * 0.42), -hz - 0.45, 0.6, 1);
  }
  const f = (m: Mata) => new Float32Array(matas[m]);
  return { casas: new Float32Array(casas), matas: { arbol: f('arbol'), cipres: f('cipres'), agave: f('agave'), farol: f('farol'), pajar: f('pajar') } };
}
const metroAlto = (t: TipoCiudad) => (t === 'metrópoli' ? 1.35 : t === 'ciudad' ? 1.15 : 0.95);

/** Gente que pasea: eje, calle, banqueta, fase, velocidad con sentido, semilla. eje 2 = avenida entre renglones, 3 = vueltas a la plaza. */
function paseantesDe(tipo: TipoCiudad, movil: boolean): Float32Array {
  const azar = azarDe(271), n = Math.round({ caserío: 260, pueblo: 520, ciudad: 760, metrópoli: 860 }[tipo] * (movil ? 0.42 : 1)), r = new Float32Array(n * 6), { trama } = TRAZAS[tipo];
  for (let i = 0; i < n; i++) {
    const u = azar(), eje = u < 0.2 ? 2 : u < 0.32 ? 3 : u < 0.7 ? 0 : 1, tope = eje === 1 ? (movil ? 11 : 24) : movil ? 15 : 14;
    const c = eje === 2 ? azar() : eje === 3 ? 0.45 + azar() * 0.5 : borde(Math.round(((azar() - 0.5) * 2 * tope) / trama[0]), trama);
    r.set([eje, c, (azar() < 0.5 ? -1 : 1) * (trama[2] - 0.02 + azar() * 0.09), azar(), (0.15 + azar() * 0.17) * (azar() < 0.5 ? -1 : 1), azar()], i * 6);
  }
  return r;
}

// ------------------------------------------------------------------ formas

type Color = [number, number, number];
const hex = (h: string): Color => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Color;

/** Arma una sola malla con piezas sencillas, cada una con su color y su luz propia (0 pared, 1 encendida). */
class Obra {
  private p: number[] = [];
  private c: number[] = [];
  pon(g: THREE.BufferGeometry, color: string, luz = 0, mueve?: (m: THREE.Matrix4) => void) {
    const x = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4();
    mueve?.(m);
    x.applyMatrix4(m);
    const pos = x.getAttribute('position').array, k = hex(color);
    for (let i = 0; i < pos.length; i += 3) { this.p.push(pos[i], pos[i + 1], pos[i + 2]); this.c.push(...k, luz); }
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
  /** Techo de dos aguas con el lomo a lo largo de z. */
  aguas(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return this.pon(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }), color, 0, (m) => m.makeTranslation(x, y, z - d / 2));
  }
  cruz(x: number, y: number, z: number, s: number) { return this.caja(x, y, z, 0.03 * s, 0.24 * s, 0.03 * s, '#ffe2a8', 0.8).caja(x, y + 0.13 * s, z, 0.14 * s, 0.03 * s, 0.03 * s, '#ffe2a8', 0.8); }
  fin(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.c, 4));
    return g;
  }
}

const LUZ = '#ffd48a';

function kiosco(o: Obra, z: number, s: number, techo: string, herreria: string) {
  o.cono(0, 0, z, 0.62 * s, 0.58 * s, 0.13 * s, 8, '#6d6488', 0, Math.PI / 8).caja(0, 0, z + 0.62 * s, 0.3 * s, 0.07 * s, 0.2 * s, '#7a7196');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; o.caja(Math.cos(a) * 0.5 * s, 0.13 * s, z + Math.sin(a) * 0.5 * s, 0.045 * s, 0.44 * s, 0.045 * s, herreria); }
  o.cono(0, 0.14 * s, z, 0.3 * s, 0.3 * s, 0.02, 8, LUZ, 1).cono(0, 0.5 * s, z, 0.54 * s, 0.54 * s, 0.05 * s, 8, LUZ, 0.9, Math.PI / 8);
  o.cono(0, 0.56 * s, z, 0.7 * s, 0.2 * s, 0.24 * s, 8, techo, 0, Math.PI / 8).cono(0, 0.8 * s, z, 0.16 * s, 0.16 * s, 0.08 * s, 8, LUZ, 0.8).cono(0, 0.88 * s, z, 0.24 * s, 0, 0.2 * s, 8, techo, 0, Math.PI / 8);
}

function bancas(o: Obra, hx: number, hz: number, z: number) {
  for (const s of [-1, 1]) for (const e of [-1, 0, 1]) o.caja(s * hx * 0.68, 0, z + e * hz * 0.55, 0.09, 0.1, 0.34, '#8a6a52');
}

/** Iglesia de una torre con aguja. */
function iglesia(o: Obra, z: number, s: number) {
  const piedra = '#9a92ab', teja = '#7d4a44';
  o.caja(0, 0, z - 0.55 * s, 0.95 * s, 0.85 * s, 1.5 * s, piedra).aguas(0, 0.85 * s, z - 0.55 * s, 1.08 * s, 0.5 * s, 1.56 * s, teja);
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) o.caja(e * 0.48 * s, 0.25 * s, z - (0.15 + k * 0.42) * s, 0.03, 0.36 * s, 0.13 * s, LUZ, 0.9);
  o.caja(0, 0, z + 0.3 * s, 0.5 * s, 1.7 * s, 0.5 * s, '#a79fb8').caja(0, 1.7 * s, z + 0.3 * s, 0.58 * s, 0.06 * s, 0.58 * s, '#c2bad0');
  o.cono(0, 1.76 * s, z + 0.3 * s, 0.38 * s, 0, 1 * s, 4, teja, 0, Math.PI / 4).cruz(0, 2.72 * s, z + 0.3 * s, s);
  o.caja(0, 0, z + 0.56 * s, 0.2 * s, 0.36 * s, 0.03, LUZ, 0.75).caja(0, 1.28 * s, z + 0.56 * s, 0.16 * s, 0.26 * s, 0.03, LUZ, 1);
  o.pon(new THREE.CircleGeometry(0.13 * s, 12), LUZ, 1, (m) => m.makeTranslation(0, 0.78 * s, z + 0.57 * s));
}

/** Parroquia mexicana: dos campanarios, portada de cantera y cupula de azulejo. */
/** Teatro de la ciudad: escalinata, columnas, fronton y cupula. */
function teatro(o: Obra, z: number, s: number) {
  const piedra = '#b3a9bd', teja = '#4f6f86';
  o.caja(0, 0, z - 0.7 * s, 2.3 * s, 1.05 * s, 1.5 * s, '#978ea6').caja(0, 1.05 * s, z - 0.7 * s, 2.4 * s, 0.07 * s, 1.6 * s, piedra);
  for (let k = 0; k < 3; k++) o.caja(0, 0, z + (0.42 - k * 0.09) * s, 1.6 * s, (0.05 + k * 0.05) * s, 0.12 * s, piedra);
  o.caja(0, 0.15 * s, z + 0.06 * s, 1.3 * s, 0.75 * s, 0.02, LUZ, 0.9);
  for (let k = 0; k < 6; k++) o.cono((-0.65 + k * 0.26) * s, 0.12 * s, z + 0.2 * s, 0.055 * s, 0.05 * s, 0.82 * s, 6, '#e2d9e6', 0.15);
  o.caja(0, 0.94 * s, z + 0.12 * s, 1.56 * s, 0.1 * s, 0.36 * s, piedra).aguas(0, 1.04 * s, z + 0.12 * s, 1.6 * s, 0.32 * s, 0.38 * s, piedra);
  for (const e of [-1, 1]) for (let k = 0; k < 2; k++) o.caja(e * (0.86 + k * 0.17) * s, 0.35 * s, z + 0.06 * s, 0.09 * s, 0.4 * s, 0.02, LUZ, 0.9);
  o.cono(0, 1.12 * s, z - 0.75 * s, 0.56 * s, 0.56 * s, 0.2 * s, 14, piedra).cono(0, 1.17 * s, z - 0.75 * s, 0.565 * s, 0.565 * s, 0.09 * s, 14, LUZ, 0.8).cupula(0, 1.32 * s, z - 0.75 * s, 0.56 * s, teja, 0.8).cono(0, 1.75 * s, z - 0.75 * s, 0.08 * s, 0, 0.35 * s, 6, LUZ, 0.7);
}
/** Fuente de tres platos. */
function fuente(o: Obra, z: number, s: number) {
  o.cono(0, 0, z, 0.72 * s, 0.68 * s, 0.12 * s, 14, '#8d86a4').cono(0, 0.1 * s, z, 0.6 * s, 0.6 * s, 0.03 * s, 14, '#62b8dc', 0.6);
  o.cono(0, 0.1 * s, z, 0.1 * s, 0.07 * s, 0.42 * s, 8, '#b8b0c8').cono(0, 0.46 * s, z, 0.12 * s, 0.34 * s, 0.09 * s, 12, '#b8b0c8').cono(0, 0.54 * s, z, 0.3 * s, 0.3 * s, 0.02, 12, '#8fd4ee', 0.8).cono(0, 0.55 * s, z, 0.03 * s, 0.01, 0.3 * s, 6, '#c9f0ff', 0.9);
}
function parroquia(o: Obra, z: number, s: number, torres: number) {
  const cal = '#d9b98c', cantera = '#c98a72', azulejo = '#3f7fae';
  o.caja(0, 0, z - 0.6 * s, 1.15 * s, 0.95 * s, 1.5 * s, cal).caja(0, 0, z + 0.2 * s, 1.0 * s, 1.18 * s, 0.22 * s, cal);
  o.caja(0, 0, z + 0.33 * s, 0.46 * s, 1.08 * s, 0.06 * s, cantera).cono(0, 1.18 * s, z + 0.2 * s, 0.24 * s, 0.05 * s, 0.24 * s, 4, cantera, 0, Math.PI / 4);
  o.caja(0, 0, z + 0.37 * s, 0.22 * s, 0.42 * s, 0.03, LUZ, 0.8).caja(0, 0.62 * s, z + 0.37 * s, 0.15 * s, 0.22 * s, 0.03, LUZ, 1);
  for (const e of torres === 2 ? [-1, 1] : [1]) {
    const x = e * 0.68 * s;
    o.caja(x, 0, z + 0.2 * s, 0.42 * s, 1.32 * s, 0.42 * s, cal).caja(x, 1.32 * s, z + 0.2 * s, 0.48 * s, 0.05 * s, 0.48 * s, cantera);
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(x + a * 0.14 * s, 1.37 * s, z + (0.2 + b * 0.14) * s, 0.1 * s, 0.3 * s, 0.1 * s, cantera);
    o.caja(x, 1.38 * s, z + 0.2 * s, 0.12 * s, 0.24 * s, 0.12 * s, LUZ, 1).caja(x, 1.67 * s, z + 0.2 * s, 0.44 * s, 0.05 * s, 0.44 * s, cantera);
    o.cupula(x, 1.72 * s, z + 0.2 * s, 0.19 * s, azulejo, 1.15).cruz(x, 1.92 * s, z + 0.2 * s, s * 0.9);
  }
  o.cono(0, 0.95 * s, z - 0.85 * s, 0.42 * s, 0.42 * s, 0.24 * s, 8, cal).cupula(0, 1.19 * s, z - 0.85 * s, 0.42 * s, azulejo, 1.05).cono(0, 1.6 * s, z - 0.85 * s, 0.08 * s, 0.08 * s, 0.14 * s, 8, LUZ, 0.9).cruz(0, 1.74 * s, z - 0.85 * s, s);
}

function pagoda(o: Obra, z: number, s: number, pisos: number) {
  let y = 0.12 * s;
  o.cono(0, 0, z, 0.95 * s, 0.9 * s, 0.12 * s, 8, '#77708f', 0, Math.PI / 8);
  for (let k = 0; k < pisos; k++) {
    const r = (0.62 - k * 0.075) * s, h = 0.34 * s;
    o.cono(0, y, z, r, r * 0.97, h, 8, '#9c4238', 0, Math.PI / 8).cono(0, y + h * 0.3, z, r * 1.01, r * 1.01, h * 0.34, 8, LUZ, 0.75, Math.PI / 8);
    o.cono(0, y + h, z, r * 1.55, r * 0.8, 0.15 * s, 8, '#3f5f62', 0, Math.PI / 8);
    y += h + 0.13 * s;
  }
  o.cono(0, y, z, 0.12 * s, 0, 0.5 * s, 6, '#ffe2a8', 0.7);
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

/** Todo lo de la plaza en una sola malla. El origen es el centro de la plaza; el atrio queda detras. */
function plazaDe(tipo: TipoCiudad, cultura: Cultura): THREE.BufferGeometry {
  const o = new Obra(), [hx, hz] = TRAZAS[tipo].plaza, atras = -hz - 0.62;
  if (tipo === 'caserío') {
    // pozo y capilla
    o.cono(0, 0, 0, 0.24, 0.24, 0.17, 10, '#8b84a0').cono(0, 0.165, 0, 0.18, 0.18, 0.01, 10, '#4fa3c7', 0.5);
    for (const s of [-1, 1]) o.caja(s * 0.23, 0, 0, 0.035, 0.5, 0.035, '#7a5a48');
    o.aguas(0, 0.48, 0, 0.62, 0.16, 0.42, '#8a4a3c');
    if (cultura === 'mx') parroquia(o, atras - 0.05, 0.75, 1);
    else if (cultura === 'zh') pagoda(o, atras - 0.2, 0.62, 3);
    else iglesia(o, atras - 0.05, 0.75);
    if (cultura === 'eu') {
      // molino
      o.cono(-hx - 0.7, 0, atras + 0.1, 0.32, 0.2, 0.95, 8, '#b7aec4').cono(-hx - 0.7, 0.95, atras + 0.1, 0.25, 0, 0.26, 8, '#7d4a44');
      for (const a of [0.4, 0.4 + Math.PI / 2]) o.pon(new THREE.BoxGeometry(1.15, 0.1, 0.02), '#e9ddc4', 0.25, (m) => m.makeRotationZ(a).setPosition(-hx - 0.7, 0.92, atras + 0.42));
    }
  } else if (tipo === 'pueblo') {
    kiosco(o, 0, 1.15, cultura === 'mx' ? '#2f8f7a' : cultura === 'zh' ? '#3f5f62' : '#6a4a7c', cultura === 'mx' ? '#e8e0f0' : '#c9bfe0');
    if (cultura === 'mx') { parroquia(o, atras, 1.3, 2); papelPicado(o, hx, hz, 0); } else if (cultura === 'zh') pagoda(o, atras - 0.25, 1, 5);
    else iglesia(o, atras, 1.25);
  } else if (tipo === 'ciudad') {
    if (cultura === 'mx') { kiosco(o, 0, 1.35, '#2f8f7a', '#d9d2ea'); parroquia(o, atras, 1.65, 2); papelPicado(o, hx, hz, 0); }
    else { fuente(o, 0, 1.25); if (cultura === 'zh') pagoda(o, atras - 0.3, 1.3, 7); else teatro(o, atras - 0.25, 1.45); }
  } else {
    // columna con corona de luz, y una torre de reloj escalonada al fondo
    o.cono(0, 0, 0, 0.7, 0.62, 0.1, 16, '#6f6890').cono(0, 0.1, 0, 0.52, 0.52, 0.03, 16, '#5fb4e0', 0.7).cono(0, 0.1, 0, 0.12, 0.09, 1.9, 8, '#cfc6e2').cono(0, 2, 0, 0.17, 0.17, 0.07, 8, '#e6ddf4').cupula(0, 2.07, 0, 0.13, LUZ, 1.3, 1);
    let y = 0;
    for (const [w, h] of [[1.7, 1.7], [1.3, 1], [0.9, 0.7], [0.5, 0.45]]) {
      o.caja(0, y, atras - 0.35, w, h, w * 0.8, '#6d6690').caja(0, y + h, atras - 0.35, w * 1.03, 0.05, w * 0.83, LUZ, 0.7);
      for (let k = -2; k <= 2; k++) o.caja(k * w * 0.18, y + 0.15, atras - 0.35 + w * 0.4, w * 0.07, h - 0.3, 0.02, LUZ, 0.5);
      y += h + 0.05;
    }
    o.cono(0, y, atras - 0.35, 0.16, 0, 0.8, 6, '#e6ddf4', 0.5);
  }
  if (tipo !== 'caserío') bancas(o, hx, hz, 0);
  return o.fin();
}

/** Un arbol, un cipres, un maguey, un farol y un pajar, en pocas caras. Su copa se pinta en el sombreador (luz -1). */
function formaMata(m: Mata): THREE.BufferGeometry {
  const o = new Obra(), copa = '#ffffff';
  if (m === 'arbol') {
    o.cono(0, 0, 0, 0.045, 0.03, 0.3, 4, '#5d463f');
    o.pon(new THREE.IcosahedronGeometry(0.25, 0), copa, -1, (x) => x.makeScale(1, 0.92, 1).setPosition(0, 0.45, 0)).pon(new THREE.IcosahedronGeometry(0.17, 0), copa, -1, (x) => x.makeTranslation(0.11, 0.62, 0.05));
  } else if (m === 'cipres') o.cono(0, 0, 0, 0.03, 0.03, 0.12, 4, '#5d463f').cono(0, 0.1, 0, 0.13, 0.12, 0.3, 6, copa, -1).cono(0, 0.4, 0, 0.12, 0, 0.55, 6, copa, -1);
  else if (m === 'agave')
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; o.pon(new THREE.ConeGeometry(0.055, 0.42, 3).translate(0, 0.21, 0), copa, -1, (x) => x.makeRotationFromEuler(new THREE.Euler(0, -a, k === 6 ? 0 : -0.72, 'YXZ'))); }
  else if (m === 'farol') o.caja(0, 0, 0, 0.028, 0.5, 0.028, '#8d84ab').cono(0, 0.5, 0, 0.045, 0.06, 0.09, 5, LUZ, 1).cono(0, 0.59, 0, 0.075, 0, 0.05, 5, '#8d84ab');
  else o.cono(0, 0, 0, 0.26, 0.24, 0.16, 7, copa, -1).cono(0, 0.16, 0, 0.27, 0, 0.3, 7, copa, -1);
  return o.fin();
}

/** Persona: torso, cabeza, dos piernas y dos brazos. `aParte`: 0 cuerpo, 1 cabeza, +-2 piernas, +-3 brazos. */
function formaPersona(): THREE.BufferGeometry {
  const pos: number[] = [], parte: number[] = [];
  const pon = (g: THREE.BufferGeometry, p: number) => { const x = g.index ? g.toNonIndexed() : g, a = x.getAttribute('position').array; for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); parte.push(p); } };
  pon(new THREE.CylinderGeometry(0.036, 0.046, 0.115, 6, 1).scale(1, 1, 0.7).translate(0, 0.165, 0), 0);
  pon(new THREE.IcosahedronGeometry(0.036, 0).translate(0, 0.262, 0), 1);
  for (const s of [-1, 1]) {
    pon(new THREE.BoxGeometry(0.03, 0.12, 0.034).translate(s * 0.02, 0.06, 0), 2 * s);
    pon(new THREE.BoxGeometry(0.02, 0.1, 0.024).translate(s * 0.054, 0.165, 0), 3 * s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aParte', new THREE.Float32BufferAttribute(parte, 1));
  return g;
}

/**
 * Edificio base: cinco anillos cuadrados (0 a 4) unidos por cuatro franjas y una tapa.
 * El sombreador acomoda cada anillo segun la silueta. `aAnillo`: anillo del vertice, franja (4 = tapa), cara (0 frente, 1 lado).
 */
function formaEdificio(): THREE.BufferGeometry {
  const pos: number[] = [], an: number[] = [], esquina = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
  for (let f = 0; f < 4; f++)
    for (let c = 0; c < 4; c++) {
      const a = esquina[c], b = esquina[(c + 1) % 4], v = [[a, f], [b, f], [b, f + 1], [a, f], [b, f + 1], [a, f + 1]] as [number[], number][];
      for (const [p, r] of v) { pos.push(p[0], p === a ? 0 : 1, p[1]); an.push(r, f, c % 2); }
    }
  for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(esquina[k][0], 0, esquina[k][1]); an.push(4, 4, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAnillo', new THREE.Float32BufferAttribute(an, 3));
  return g;
}

/** Datos de una malla: arreglo y cuantos numeros lleva cada vertice. Viajan del worker a la pagina sin copiarse. */
export type Molde = Record<string, [Float32Array, number]>;
export interface Piezas { casas: Float32Array; matas: Record<Mata, Float32Array>; paseo: Float32Array; plaza: Molde; edificio: Molde; persona: Molde; formas: Record<Mata, Molde> }

/** Todo lo que hay que levantar para una poblacion. Corre en el worker: son decenas de milisegundos en un celular. */
export function piezasDe(tipo: TipoCiudad, cultura: Cultura, movil: boolean): Piezas {
  const molde = (g: THREE.BufferGeometry): Molde => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, [(a as THREE.BufferAttribute).array as Float32Array, a.itemSize]]));
  const { casas, matas } = construir(tipo, cultura, movil);
  return {
    casas, matas, paseo: paseantesDe(tipo, movil), plaza: molde(plazaDe(tipo, cultura)), edificio: molde(formaEdificio()), persona: molde(formaPersona()),
    formas: Object.fromEntries((Object.keys(matas) as Mata[]).map((m) => [m, molde(formaMata(m))])) as Record<Mata, Molde>,
  };
}
