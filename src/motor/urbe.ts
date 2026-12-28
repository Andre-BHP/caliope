import * as THREE from 'three';
import { Cultura, Epoca, raizDe } from './culturas';
import { conTorres, E, estampaDe, Segunda, trazaDe } from './estampa';
import { LUZ, Obra, plazaDe } from './monumentos';
import { TipoCiudad } from './mundos';
import { azarDe } from './plano';

/*
 * Urbanismo: que se construye alrededor del verso. Cada poblacion tiene su traza (manzanas de
 * distinto ancho, calles que se tuercen en los pueblos), sus casas, su plaza y sus arboles.
 * Todo se calcula una vez por poblacion y se guarda; la GPU decide que se ve segun donde quede el verso.
 */

export type Mata = 'arbol' | 'cipres' | 'agave' | 'farol' | 'pajar';
export interface Urbe { casas: Float32Array; matas: Record<Mata, Float32Array> }

/** Orilla numero i entre manzanas. La misma cuenta esta en el sombreador (`borde`). */
const borde = (i: number, [P, J]: number[]) => i * P + (i * 0.618034 - Math.floor(i * 0.618034) - 0.5) * J;

function construir(tipo: TipoCiudad, cultura: Cultura, epoca: Epoca, movil: boolean): Urbe {
  const azar = azarDe(tipo.length * 977 + cultura.charCodeAt(0) * 31 + cultura.charCodeAt(1) * 7), t = trazaDe(tipo, cultura, epoca), [P, , S] = t.trama, torres = conTorres(tipo, cultura, epoca), metro = tipo === 'metrópoli';
  const { casas: SILUETAS } = estampaDe(cultura, epoca, tipo), segundaMucha = cultura !== 'mx';
  const campo = tipo === 'caserío' || tipo === 'pueblo', mx = cultura === 'mx';
  const X = movil ? (campo ? 19 : 17) : campo ? 33 : 47, Z0 = movil ? -34 : campo ? -28 : -44, Z1 = movil ? (campo ? 22 : 34) : 24;
  const casas: number[] = [], matas: Record<Mata, number[]> = { arbol: [], cipres: [], agave: [], farol: [], pajar: [] };
  const elige = <T,>(l: T[]) => l[Math.floor(azar() * l.length) % l.length];
  // x, z, ancho, fondo | alto, silueta, semilla, giro (0 mira al frente, 1 de lado)
  const casa = (x: number, z: number, w: number, d: number, alto: number, estilo: number, giro = 0) => casas.push(x, z, w, d, alto, estilo, azar(), giro);
  const mata = (m: Mata, x: number, z: number, escala: number, modo = 0) => matas[m].push(x, z, escala, modo, azar());

  const estiloCasa = () => elige(torres ? [E.escalon, E.escalon, E.pretil, E.caseta, E.aguja, E.pretil] : SILUETAS[tipo === 'caserío' ? 0 : tipo === 'pueblo' ? 1 : 2]);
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
        for (let k = 0; k < 4; k++) mata(mx && azar() < 0.4 ? 'agave' : azar() < 0.42 && segundaMucha ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w, cz + (azar() - 0.5) * d * 0.4, 0.7 + azar() * 0.6);
      } else if (tipo === 'pueblo') {
        const f = Math.min(0.95, d * 0.36), alto = () => (azar() < 0.3 ? 0.86 : 0.56) + azar() * 0.16;
        hilera(x0, x1, z0 + f / 2, f, alto);
        hilera(x0, x1, z1 - f / 2, f, alto);
        const hueco = d - f * 2;
        if (hueco > 0.75) for (const s of [-1, 1]) if (azar() < 0.75) casa(cx + s * (w / 2 - 0.4), cz, hueco * 0.86, 0.76, alto(), estiloCasa(), 1);
        for (let k = 0; k < 2; k++) mata(azar() < 0.4 && segundaMucha ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w * 0.35, cz + (azar() - 0.5) * hueco * 0.5, 0.7 + azar() * 0.5);
      } else {
        const parque = azar() < 0.09;
        if (parque) {
          for (let k = 0; k < 9; k++) mata(azar() < 0.4 ? 'cipres' : 'arbol', cx + (azar() - 0.5) * w * 0.9, cz + (azar() - 0.5) * d * 0.9, 0.9 + azar() * 0.6);
        } else if (torres) {
          // torres: una grande, dos medianas o cuatro
          const lejos = Math.min(1, Math.hypot(cx / X, cz / 30)), torre = () => 1.3 + azar() ** 2.2 * (3.4 + 3.6 * lejos), k = azar();
          if (k < 0.28) casa(cx, cz, w * 0.94, d * 0.94, torre() * 1.35, elige([E.escalon, E.aguja, E.escalon]));
          else if (k < 0.62) for (const s of [-1, 1]) casa(cx + s * w * 0.255, cz, w * 0.48, d * 0.94, torre(), estiloCasa());
          else for (const s of [-1, 1]) for (const e of [-1, 1]) casa(cx + s * w * 0.255, cz + e * d * 0.255, w * 0.48, d * 0.48, torre() * 0.85, estiloCasa());
        } else {
          const f = Math.min(1.15, d * 0.4), pisos = () => (metro ? 1.15 : 0.9) + azar() ** 1.6 * (metro ? 1.3 : 1);
          hilera(x0, x1, z0 + f / 2, f, pisos);
          hilera(x0, x1, z1 - f / 2, f, pisos);
          const hueco = d - f * 2;
          if (hueco > 0.6) for (const s of [-1, 1]) casa(cx + s * (w / 2 - 0.5), cz, hueco, 0.96, pisos(), estiloCasa(), 1);
          else mata('arbol', cx, cz, 0.8);
        }
        // arboles en la banqueta
        for (let x = x0 + 0.4; x < x1; x += 1.3) if (azar() < 0.5) mata('arbol', x, z1 + 0.07, 0.42 + azar() * 0.16);
      }
      if (tipo !== 'caserío') for (const [x, z] of [[x0 - 0.06, z1 + 0.06], [x1 + 0.06, z0 - 0.06]]) mata('farol', x, z, ALTO_FAROL[tipo]);
      else if (azar() < 0.5) mata('farol', x0 - 0.04, z1 + 0.04, 0.85);
    }

  if (!metro) {
    // el campo: hileras de arboles en los linderos, pajares o magueyes
    const paso = 4.8;
    for (let i = Math.floor(-X / paso) - 1; i <= X / paso + 1; i++)
      for (let j = Math.floor(Z0 / paso); j <= Z1 / paso + 1; j++) {
        const bx = (i - 0.5) * paso, bz = (j - 0.5) * paso, u = azar();
        if (tipo === 'ciudad' && Math.hypot(bx, bz) < 17) continue; // ahi nunca llega el campo
        if (mx && u < 0.62) for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) mata('agave', bx + 0.6 + a * 0.9, bz + 0.7 + b * 1.1, 0.75 + azar() * 0.3, 2);
        else if (u < 0.3) for (let k = 0; k < 3; k++) mata('pajar', bx + 1 + azar() * 3, bz + 1 + azar() * 3, 0.8 + azar() * 0.4, 2);
        else if (u < 0.5) for (let k = 0; k < 6; k++) mata(mx ? 'arbol' : elige<Mata>(['arbol', 'cipres']), bx + 0.5 + azar() * 3.8, bz + 0.5 + azar() * 3.8, 0.9 + azar() * 0.7, 2);
        if (azar() < 0.7) for (let k = 0; k < 5; k++) if (azar() < 0.8) mata('arbol', bx + 0.4 + k * 0.95, bz + (azar() - 0.5) * 0.2, 0.55 + azar() * 0.5, 2);
        if (azar() < 0.45) for (let k = 0; k < 5; k++) if (azar() < 0.8) mata(segundaMucha ? 'cipres' : 'arbol', bx + (azar() - 0.5) * 0.15, bz + 0.4 + k * 0.95, 0.6 + azar() * 0.4, 2);
      }
  }
  // la plaza lleva sus propios arboles y faroles; viajan con ella
  const [hx, hz] = t.plaza;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) mata('farol', s * hx * 0.5, e * hz * 0.62, ALTO_FAROL[tipo], 1);
    for (let k = 0; k < (tipo === 'caserío' ? 2 : 4); k++) mata('arbol', s * hx * 0.86, -hz * 0.8 + (k * hz * 1.6) / 3, tipo === 'caserío' ? 0.95 : 0.78 + azar() * 0.2, 1);
    if (!mx && tipo !== 'caserío') for (let k = 0; k < 2; k++) mata('cipres', s * (hx * 0.62 + k * 0.5), -hz - 0.7, 0.8, 1);
    if (mx) for (let k = 0; k < 3; k++) mata('agave', s * (hx * 0.62 + k * 0.42), -hz - 0.45, 0.6, 1);
  }
  const f = (m: Mata) => new Float32Array(matas[m]);
  return { casas: new Float32Array(casas), matas: { arbol: f('arbol'), cipres: f('cipres'), agave: f('agave'), farol: f('farol'), pajar: f('pajar') } };
}
const ALTO_FAROL: Record<TipoCiudad, number> = { caserío: 0.95, pueblo: 0.95, ciudad: 1.15, metrópoli: 1.3 };

/** Gente que pasea: eje, calle, banqueta, fase, velocidad con sentido, semilla. eje 2 = avenida entre renglones, 3 = vueltas a la plaza. */
function paseantesDe(tipo: TipoCiudad, trama: [number, number, number, number], movil: boolean): Float32Array {
  const azar = azarDe(271), n = Math.round({ caserío: 260, pueblo: 520, ciudad: 760, metrópoli: 860 }[tipo] * (movil ? 0.42 : 1)), r = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const u = azar(), eje = u < 0.2 ? 2 : u < 0.32 ? 3 : u < 0.7 ? 0 : 1, tope = eje === 1 ? (movil ? 11 : 24) : movil ? 15 : 14;
    const c = eje === 2 ? azar() : eje === 3 ? 0.45 + azar() * 0.5 : borde(Math.round(((azar() - 0.5) * 2 * tope) / trama[0]), trama);
    r.set([eje, c, (azar() < 0.5 ? -1 : 1) * (trama[2] - 0.02 + azar() * 0.09), azar(), (0.15 + azar() * 0.17) * (azar() < 0.5 ? -1 : 1), azar()], i * 6);
  }
  return r;
}

// ------------------------------------------------------------------ formas

/** Un arbol, el arbol del lugar, un maguey, un farol y un pajar, en pocas caras. Su copa se pinta en el sombreador (luz -1). */
function formaMata(m: Mata, cultura: Cultura, segunda: Segunda): THREE.BufferGeometry {
  const o = new Obra(), copa = '#ffffff';
  if (m === 'arbol') {
    o.cono(0, 0, 0, 0.045, 0.03, 0.3, 4, '#5d463f');
    o.pon(new THREE.IcosahedronGeometry(0.25, 0), copa, -1, (x) => x.makeScale(1, 0.92, 1).setPosition(0, 0.45, 0)).pon(new THREE.IcosahedronGeometry(0.17, 0), copa, -1, (x) => x.makeTranslation(0.11, 0.62, 0.05));
  } else if (m === 'cipres' && segunda === 'palmera') {
    o.cono(0, 0, 0, 0.04, 0.028, 0.45, 5, '#7a6250').cono(0.02, 0.44, 0, 0.03, 0.022, 0.5, 5, '#7a6250');
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (const [r, y, baja] of [[0.15, 0.97, -0.15], [0.36, 0.88, -0.75]]) o.pon(new THREE.BoxGeometry(0.24, 0.012, 0.085), copa, -1, (x) => x.makeRotationFromEuler(new THREE.Euler(0, a, baja, 'YXZ')).setPosition(0.02 + Math.cos(a) * r, y, -Math.sin(a) * r)); }
  } else if (m === 'cipres' && segunda === 'abedul') {
    o.cono(0, 0, 0, 0.032, 0.022, 0.62, 5, '#e6e0e4').cono(0, 0.2, 0, 0.031, 0.031, 0.025, 5, '#3a3438').cono(0.0, 0.36, 0, 0.029, 0.029, 0.02, 5, '#3a3438');
    for (const [x, y, z, r] of [[0, 0.72, 0, 0.17], [0.08, 0.92, 0.03, 0.13], [-0.08, 0.56, 0.02, 0.12]]) o.pon(new THREE.IcosahedronGeometry(r, 0), copa, -1, (q) => q.makeScale(1, 1.25, 1).setPosition(x, y, z));
  } else if (m === 'cipres' && segunda === 'conifera') {
    o.cono(0, 0, 0, 0.035, 0.03, 0.16, 4, '#5d463f').cono(0, 0.12, 0, 0.26, 0.07, 0.32, 7, copa, -1).cono(0, 0.36, 0, 0.2, 0.05, 0.3, 7, copa, -1).cono(0, 0.6, 0, 0.14, 0, 0.36, 7, copa, -1);
  } else if (m === 'cipres' && segunda === 'sombrilla') {
    o.cono(0, 0, 0, 0.038, 0.026, 0.72, 5, '#6a4c40').pon(new THREE.IcosahedronGeometry(0.32, 1), copa, -1, (x) => x.makeScale(1, 0.34, 1).setPosition(0, 0.8, 0)).pon(new THREE.IcosahedronGeometry(0.2, 0), copa, -1, (x) => x.makeScale(1, 0.4, 1).setPosition(0.06, 0.92, 0));
  } else if (m === 'cipres' && segunda === 'ombu') {
    o.cono(0, 0, 0, 0.16, 0.08, 0.3, 7, '#8a7464');
    for (const [x, y, z, r] of [[0, 0.52, 0, 0.32], [0.26, 0.44, 0.06, 0.22], [-0.25, 0.46, -0.05, 0.24], [0.03, 0.68, -0.08, 0.2]]) o.pon(new THREE.IcosahedronGeometry(r, 0), copa, -1, (q) => q.makeScale(1, 0.78, 1).setPosition(x, y, z));
  } else if (m === 'cipres' && segunda === 'bambu') {
    for (let k = 0; k < 6; k++) { const a = k * 2.4, r = 0.05 + k * 0.022, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.66 + (k % 3) * 0.14; o.cono(x, 0, z, 0.014, 0.01, h, 4, '#6f9a5a').cono(x + 0.03, h * 0.62, z, 0.09, 0, 0.3, 4, copa, -1).cono(x - 0.02, h * 0.86, z + 0.02, 0.075, 0, 0.26, 4, copa, -1); }
  } else if (m === 'cipres') o.cono(0, 0, 0, 0.03, 0.03, 0.12, 4, '#5d463f').cono(0, 0.1, 0, 0.13, 0.12, 0.3, 6, copa, -1).cono(0, 0.4, 0, 0.12, 0, 0.55, 6, copa, -1);
  else if (m === 'agave')
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; o.pon(new THREE.ConeGeometry(0.055, 0.42, 3).translate(0, 0.21, 0), copa, -1, (x) => x.makeRotationFromEuler(new THREE.Euler(0, -a, k === 6 ? 0 : -0.72, 'YXZ'))); }
  else if (m === 'farol' && raizDe(cultura) === 'zh') o.caja(0, 0, 0, 0.026, 0.56, 0.026, '#7a4a40').caja(0.05, 0.55, 0, 0.14, 0.02, 0.02, '#7a4a40').cono(0.1, 0.38, 0, 0.045, 0.06, 0.06, 6, '#ff7a55', 1).cono(0.1, 0.44, 0, 0.06, 0.045, 0.06, 6, '#ff7a55', 1);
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

/** Lo que hay que saber de una poblacion para levantarla. */
export type Pedido = [TipoCiudad, Cultura, Epoca, boolean];
/** Todo lo que hay que levantar para una poblacion. Corre en el worker: son decenas de milisegundos en un celular. */
export function piezasDe(tipo: TipoCiudad, cultura: Cultura, epoca: Epoca, movil: boolean): Piezas {
  const molde = (g: THREE.BufferGeometry): Molde => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, [(a as THREE.BufferAttribute).array as Float32Array, a.itemSize]]));
  const { casas, matas } = construir(tipo, cultura, epoca, movil), t = trazaDe(tipo, cultura, epoca), { segunda } = estampaDe(cultura, epoca, tipo);
  return {
    casas, matas, paseo: paseantesDe(tipo, t.trama, movil), plaza: molde(plazaDe(tipo, cultura, epoca, t.plaza)), edificio: molde(formaEdificio()), persona: molde(formaPersona()),
    formas: Object.fromEntries((Object.keys(matas) as Mata[]).map((m) => [m, molde(formaMata(m, cultura, segunda))])) as Record<Mata, Molde>,
  };
}
