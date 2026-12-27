/*
 * Plano del verso: convierte un verso en casas y gente que lo dibujan.
 * Corre en un worker (ciudad.worker.ts); si el navegador no puede, corre en la pagina.
 * No usa Three.js ni el DOM: solo un lienzo 2D y numeros.
 *
 * La letra se parte en celdas y las celdas se juntan en casas de distinto tamano (de 1 a 9 celdas):
 * los trazos quedan llenos de edificios que parecen edificios, y no de cubitos iguales.
 */
export const MAX_EDIFICIOS = 2600;
export const MAX_GENTE = 900;
export const PX = 0.05; // ancho de un pixel del plano en el mundo
export const PZ = 0.056; // y su fondo: la vista es inclinada y la letra se estira para que no se vea chaparra

export interface PedidoPlano { id: number; verso: string; han: boolean; ancho: number; idioma?: string }

export interface Plano {
  id: number;
  edificios: Float32Array; // x, z, alto, letra (1 o 0), por instancia
  tamanos: Float32Array; // ancho, fondo
  gente: Float32Array; // x, z, tamano, letra (1) o mirones (0)
  usados: number; // cuantos edificios forman letra
  mascara: Uint8Array; // dos canales: trazo y resplandor, para el suelo
  mw: number;
  mh: number;
  ancho: number; // del lienzo, en el mundo
  hondo: number;
  largo: number; // ancho real de las letras
  fondo: number; // del bloque de renglones
  renglones: number;
  paso: number; // de un renglon al siguiente
  medios: number[]; // medio ancho de cada renglon
  ms: number;
}

type Lienzo = HTMLCanvasElement | OffscreenCanvas;
type Pincel = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function azarDe(semilla: number) {
  let s = semilla;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const FAMILIA = "'Alegreya Sans', 'Alegreya Mas', 'Noto Armenio', 'Noto Georgiano', 'Garamond Griego', 'Garamond Politonico', 'Segoe UI', sans-serif";
/** Letras que el worker baja solo cuando llega un verso en su escritura. */
export const ESCRITURAS: { nombre: string; archivo: string; de: RegExp }[] = [
  { nombre: 'Amiri', archivo: 'amiri-arabe-400-normal.woff2', de: /[\u0600-\u06ff]/ },
  { nombre: 'Noto Hebreo', archivo: 'noto-serif-hebreo-500-normal.woff2', de: /[\u0590-\u05ff]/ },
  { nombre: 'Noto Devanagari', archivo: 'noto-serif-devanagari-500-normal.woff2', de: /[\u0900-\u0963\u0966-\u097f]/ },
  { nombre: 'Noto Bengali', archivo: 'noto-serif-bengali-500-normal.woff2', de: /[\u0980-\u09ff]/ },
  { nombre: 'Noto Tamil', archivo: 'noto-serif-tamil-500-normal.woff2', de: /[\u0b80-\u0bff]/ },
  { nombre: 'Noto Japones', archivo: 'noto-serif-japones-500-normal.woff2', de: /[\u3040-\u30ff]/ },
  { nombre: 'Noto Coreano', archivo: 'noto-serif-coreano-500-normal.woff2', de: /[\u1100-\u11ff\uac00-\ud7af]/ },
  { nombre: 'Noto Armenio', archivo: 'noto-serif-armenian-500-normal.woff2', de: /[\u0530-\u058f]/ },
  { nombre: 'Noto Georgiano', archivo: 'noto-serif-georgian-500-normal.woff2', de: /[\u10a0-\u10ff]/ },
  { nombre: 'Garamond Griego', archivo: 'eb-garamond-greek-500-normal.woff2', de: /[\u0370-\u03ff]/ },
  { nombre: 'Garamond Politonico', archivo: 'eb-garamond-greek-ext-500-normal.woff2', de: /[\u1f00-\u1fff]/ },
  { nombre: 'Alegreya Mas', archivo: 'alegreya-sans-ext-500-normal.woff2', de: /\u0259/ }, // la e invertida del azeri
];
/** Escrituras cuyos signos se juntan (arabe, las de la India, silabas coreanas antiguas): el renglon se dibuja entero. */
const DERECHA = /[\u0590-\u06ff]/, ENLAZADA = /[\u0590-\u06ff\u0900-\u097f\u0980-\u09ff\u0b80-\u0bff\u1100-\u11ff\uac00-\ud7af]/;
const FAMILIA_ENLAZADA = "'Amiri', 'Noto Hebreo', 'Noto Devanagari', 'Noto Bengali', 'Noto Tamil', 'Noto Coreano', 'Alegreya Sans', 'Segoe UI', serif";
const FAMILIA_HAN = "'Noto Japones', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";
/** Aire entre letra y letra, en partes del cuerpo: entre edificios hace falta mas que en un libro. */
const AIRE = 0.085;

/** Lo que no se separa al partir una palabra, por idioma. Solo se parten las lenguas cuya silaba se corta por regla fija. */
const JUNTAS: Record<string, RegExp> = {
  es: /(?:[bcfgpt][rl]|dr|ch|ll|rr|qu|gu|[^aeiou])$/, pt: /(?:[bcfgpt][rl]|dr|vr|ch|lh|nh|qu|gu|[^aeiou])$/, it: /(?:s?(?:[bcdfgptv]r|[bcfgpt]l|ch|gh|qu)|s[bcdfglmnpqtv]|gn|[^aeiou])$/,
};
const VOCAL = /[aeiouáéíóúàèìòùâêôãõü]/;
/** Parte una palabra en dos por la silaba mas cercana a su mitad («trashu-» «mantes,»), o la devuelve entera. */
export function partir(palabra: string, idioma: string): string[] {
  const juntas = JUNTAS[idioma], p = palabra.toLowerCase(), letra = (i: number) => /\p{L}/u.test(p[i] ?? '');
  if (!juntas) return [palabra];
  let mejor = 0;
  for (let i = 1; i < p.length; i++) {
    // vocal, consonantes, vocal: la ultima consonante (o el grupo que no se separa) abre la silaba nueva
    if (!VOCAL.test(p[i]) || VOCAL.test(p[i - 1])) continue;
    let k = i;
    while (k > 0 && letra(k - 1) && !VOCAL.test(p[k - 1])) k--;
    if (k === 0 || !letra(k - 1)) continue;
    const corte = i - (p.slice(k, i).match(juntas)?.[0].length ?? i - k);
    const antes = p.slice(0, corte).match(/\p{L}+$/u)?.[0].length ?? 0, despues = p.slice(corte).match(/^\p{L}+/u)?.[0].length ?? 0;
    if (antes >= 3 && despues >= 3 && Math.abs(corte - p.length / 2) < Math.abs(mejor - p.length / 2)) mejor = corte;
  }
  return mejor ? [palabra.slice(0, mejor) + '-', palabra.slice(mejor)] : [palabra];
}

/** Reparte el verso en renglones (a lo mas `tope`) de modo que el mas largo sea lo mas corto posible y queden parejos. */
function renglones(verso: string, han: boolean, W: number, mide: (t: string) => number, tope: number, idioma = ''): string[] {
  // en pantalla vertical una palabra muy larga encogeria todo el verso: se parte con guion
  const piezas: string[] = [], salto = new Set<number>();
  for (const p of han ? [...verso] : verso.split(/\s+/).filter(Boolean)) {
    const trozos = idioma && mide(p) > W * 1.42 && salto.size < tope - 1 ? partir(p, idioma) : [p];
    piezas.push(...trozos);
    if (trozos.length > 1) salto.add(piezas.length - 1); // despues de tantas piezas hay cambio de renglon
  }
  const junta = han ? '' : ' ', m = piezas.length;
  const n = Math.max(1, Math.min(tope, m, Math.max(salto.size + 1, Math.ceil(piezas.reduce((a, p) => a + mide(p + junta), 0) / W))));
  if (n === 1) return [verso];
  const anchos = piezas.map(mide), e = mide(junta), hasta = [0];
  anchos.forEach((a, i) => hasta.push(hasta[i] + a + e));
  const ideal = hasta[m] / n;
  // costo[k][i]: mejor reparto de las primeras i piezas en k renglones
  const costo = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity)), corte = costo.map((c) => c.map(() => 0));
  costo[0][0] = 0;
  for (let k = 1; k <= n; k++)
    for (let i = k; i <= m; i++)
      for (let j = k - 1; j < i; j++) {
        if ([...salto].some((x) => j < x && x < i)) continue;
        const c = costo[k - 1][j] + Math.abs(hasta[i] - hasta[j] - ideal) ** 3;
        if (c < costo[k][i]) { costo[k][i] = c; corte[k][i] = j; }
      }
  const lineas: string[] = [];
  for (let k = n, i = m; k > 0; k--) { const j = corte[k][i]; lineas.unshift(piezas.slice(j, i).join(junta)); i = j; }
  // un renglon que se queda muy corto («Nel») se ve suelto: mejor uno menos
  const w = lineas.map(mide);
  return n > Math.max(2, salto.size + 1) && Math.min(...w) < Math.max(...w) * 0.42 ? renglones(verso, han, W, mide, n - 1, idioma) : lineas;
}

/** Letras del verso, con sus acentos pegados (el ruso acentuado usa marcas sueltas). */
const letras = (t: string) => t.normalize('NFC').match(/\P{M}\p{M}*/gu) ?? [];

export function calcularPlano(lienzo: Lienzo, { id, verso, han, ancho: W, idioma }: PedidoPlano): Plano {
  const t0 = performance.now();
  const g = lienzo.getContext('2d', { willReadFrequently: true }) as Pincel;
  const enlazada = ENLAZADA.test(verso);
  const familia = han ? FAMILIA_HAN : enlazada ? FAMILIA_ENLAZADA : FAMILIA, peso = han ? 400 : 500, angosto = W < 500;
  let tam = 104;
  g.font = `${peso} ${tam}px ${familia}`;
  const mide = (t: string) => g.measureText(t).width + (enlazada ? 0 : letras(t).length * AIRE * tam);
  const lineas = renglones(verso, han, W, mide, angosto ? 5 : 4, angosto ? idioma : '');
  const w = Math.max(...lineas.map(mide));
  if (w > W - 12) tam = Math.max(24, Math.floor((tam * (W - 12)) / w));
  // entre renglon y renglon corre una avenida
  const altoLinea = Math.round(tam * (lineas.length > 1 ? 1.14 : 1.06)), H = altoLinea * lineas.length + 16;
  lienzo.width = W;
  lienzo.height = H;
  g.font = `${peso} ${tam}px ${familia}`;
  g.fillStyle = g.strokeStyle = '#fff';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  // las letras se engruesan: hasta el trazo mas fino debe alcanzar para una hilera de casas
  // (las chinas no: un caracter de catorce trazos necesita sus huecos)
  g.lineWidth = tam * (han ? 0.001 : 0.026);
  lineas.forEach((l, i) => {
    const y = 8 + altoLinea * (i + 0.5);
    if (enlazada) {
      g.direction = DERECHA.test(l) ? 'rtl' : 'ltr'; g.textAlign = 'center';
      g.strokeText(l, W / 2, y); g.fillText(l, W / 2, y);
      return;
    }
    // la coma china ocupa un cuadro entero casi vacio: se centra el verso, no el hueco
    let x = (W - mide(l) + AIRE * tam + (han && /[，。！？；：、]$/.test(l) ? tam * 0.6 : 0)) / 2, previo = '';
    for (const c of letras(l)) {
      // con el ajuste entre pares que trae la letra
      x += previo ? g.measureText(previo + c).width - g.measureText(previo).width - g.measureText(c).width : 0;
      g.strokeText(c, x, y);
      g.fillText(c, x, y);
      x += g.measureText(c).width + AIRE * tam;
      previo = c;
    }
  });
  const a = g.getImageData(0, 0, W, H).data;

  // tabla de sumas (imagen integral): cuanto lleno hay en cualquier rectangulo, en cuatro lecturas
  const S = new Int32Array((W + 1) * (H + 1));
  let xMin = W, xMax = 0;
  for (let y = 0; y < H; y++) {
    let fila = 0;
    for (let x = 0; x < W; x++) {
      if (a[(y * W + x) * 4 + 3] > 120) { fila++; if (x < xMin) xMin = x; if (x > xMax) xMax = x; }
      S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + fila;
    }
  }
  const suma = (x0: number, y0: number, x1: number, y1: number) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    if (x1 <= x0 || y1 <= y0) return 0;
    return S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0];
  };

  // celdas -> casas de hasta 3 x 3 celdas
  const azar = azarDe(41);
  let casas: number[] = [], lleno = new Uint8Array(0), P = han || tam < 72 ? 2 : 3, cols = 0;
  const fina = P === 2 ? 1.5 : 1;
  for (; ; P++) {
    cols = Math.floor(W / P);
    const filas = Math.floor(H / P), libre = (lleno = new Uint8Array(cols * filas)).slice();
    for (let y = 0; y < filas; y++) for (let x = 0; x < cols; x++) if (suma(x * P, y * P, x * P + P, y * P + P) > P * P * (han ? 0.55 : 0.49)) lleno[y * cols + x] = libre[y * cols + x] = 1;
    casas = [];
    for (let y = 0; y < filas; y++)
      for (let x = 0; x < cols; x++) {
        if (!libre[y * cols + x]) continue;
        const u = azar(), mw = Math.round((u < 0.3 ? 5 : u < 0.7 ? 4 : 3) * fina), mh = Math.round((azar() < 0.4 ? 4 : 3) * fina);
        let cw = 1, ch = 1;
        while (cw < mw && x + cw < cols && libre[y * cols + x + cw]) cw++;
        for (; ch < mh && y + ch < filas; ch++) { let ok = true; for (let k = 0; k < cw; k++) ok &&= !!libre[(y + ch) * cols + x + k]; if (!ok) break; }
        for (let j = 0; j < ch; j++) for (let k = 0; k < cw; k++) libre[(y + j) * cols + x + k] = 0;
        casas.push(x, y, cw, ch);
      }
    if (casas.length / 4 <= MAX_EDIFICIOS || P > 8) break;
  }
  if (!casas.length) casas.push(cols >> 1, Math.floor(H / P / 2), 1, 1);
  const nE = Math.min(MAX_EDIFICIOS, casas.length / 4), mx = (x: number) => (x - W / 2) * PX, mz = (y: number) => (y - H / 2) * PZ;
  const orden = Array.from({ length: nE }, (_, i) => i).sort((i, j) => casas[i * 4] - casas[j * 4]);
  const edificios = new Float32Array(MAX_EDIFICIOS * 4), tamanos = new Float32Array(MAX_EDIFICIOS * 2);
  for (let i = 0; i < MAX_EDIFICIOS; i++) {
    // los que sobran se guardan bajo el suelo, repartidos entre los que si van
    const k = orden[i < nE ? i : Math.floor(azar() * nE)] * 4, [x, y, cw, ch] = [casas[k], casas[k + 1], casas[k + 2], casas[k + 3]];
    edificios.set([mx((x + cw / 2) * P), mz((y + ch / 2) * P), i < nE ? 0.2 + Math.min(cw, ch) * P * 0.0083 + azar() ** 2 * 0.17 : 0, i < nE ? 1 : 0], i * 4);
    tamanos.set([cw * P * PX, ch * P * PZ], i * 2);
  }

  // la gente termina los bordes que ninguna casa cubre; los demas miran desde la acera
  const puntos: number[] = [], acera: number[] = [];
  for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) {
    const i = y * W + x, celda = lleno[Math.floor(y / P) * cols + Math.floor(x / P)];
    if (a[i * 4 + 3] > 120 && !celda) puntos.push(x, y);
    else if (!suma(x - 5, y - 5, x + 5, y + 5) && suma(x - 11, y - 11, x + 11, y + 11)) acera.push(x, y);
  }
  const enLetra = Math.min(MAX_GENTE * 0.6, puntos.length / 2), elegidos: number[][] = [];
  for (let i = 0; i < enLetra; i++) { const k = Math.floor((i * puntos.length) / 2 / enLetra); elegidos.push([puntos[k * 2], puntos[k * 2 + 1], 1]); }
  const mirones = Math.min(MAX_GENTE - elegidos.length, angosto ? 130 : 300, acera.length / 2);
  for (let i = 0; i < mirones; i++) { const k = Math.floor((azar() * acera.length) / 2); elegidos.push([acera[k * 2] + azar() * 3, acera[k * 2 + 1] + azar() * 3, 0]); }
  elegidos.sort((p, q) => p[0] - q[0]);
  const gente = new Float32Array(MAX_GENTE * 4);
  for (let i = 0; i < MAX_GENTE && elegidos.length; i++) {
    const e = elegidos[i] ?? elegidos[Math.floor(azar() * elegidos.length)];
    gente.set([mx(e[0]), mz(e[1]), i < elegidos.length ? 1 : 0, e[2]], i * 4);
  }

  // mascara para el suelo: el trazo nitido y su resplandor (promedio en cuadros de 28 px)
  const mw = W >> 1, mh = H >> 1, mascara = new Uint8Array(mw * mh * 2);
  for (let y = 0; y < mh; y++)
    for (let x = 0; x < mw; x++) {
      const i = (y * mw + x) * 2, X = x * 2, Y = y * 2;
      mascara[i] = (suma(X, Y, X + 2, Y + 2) / 4) * 255;
      mascara[i + 1] = Math.min(255, ((suma(X - 14, Y - 14, X + 14, Y + 14) / 784) * 0.6 + (suma(X - 6, Y - 6, X + 6, Y + 6) / 144) * 0.4) * 255);
    }
  return {
    id, edificios, tamanos, gente, usados: nE, mascara, mw, mh, ancho: W * PX, hondo: H * PZ, largo: Math.max(4, (xMax - xMin) * PX),
    fondo: altoLinea * lineas.length * PZ, renglones: lineas.length, paso: altoLinea * PZ, medios: lineas.map((l) => (mide(l) * PX) / 2), ms: performance.now() - t0,
  };
}
