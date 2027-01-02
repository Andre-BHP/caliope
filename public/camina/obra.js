// La obra: toma un verso como texto, lo acomoda en la pantalla y reparte en sus trazos los lugares de las piezas.
// Corre aparte del dibujo, para no frenar el recorrido. No sabe de materiales: solo dice donde cae cada pieza, hacia donde mira y cuanto mide.
const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// palabras que no deben quedarse colgando al final de una linea
const CORTAS = new Set('a al ante con de del e el en entre la las lo los mi mis ni no o por que se si sin su sus te tu tus un una y ya pe la cu să se în de din și nu ce o ți'.split(' '));
let letra = null, lista = null;
const fuente = (px) => `500 ${px}px ${letra}`;
/** Todas las maneras de partir el verso en una a cuatro lineas; gana la que deja la letra mas grande y mejor pareja. */
function acomoda(c, t, { an, al, tope, lineas = 4, alto, pena = 0.075 }) {
  const P = t.split(/\s+/), cjk = P.length === 1 && /[\u3040-\u9fff]/.test(t), U = cjk ? [...t] : P, M = Math.min(lineas, U.length); c.font = fuente(100); const mide = (l) => c.measureText(l).width / 100; let mejor = null;
  const junta = (a) => a.join(cjk ? '' : ' '), prueba = (L) => {
    const w = L.map(mide), W = Math.max(...w), em = Math.min(an / W, al / (L.length * alto), tope); let p = em * (1 - pena * (L.length - 1)); for (let i = 0; i < L.length - 1; i++) if (CORTAS.has(L[i].split(' ').pop().toLowerCase())) p *= 0.9; p *= 1 - 0.1 * (1 - Math.min(...w) / W); if (!mejor || p > mejor.p) mejor = { p, em, L, w }; };
  const parte = (i, L) => { if (L.length === M || i === U.length) { if (i === U.length) prueba(L); return; } for (let j = i + 1; j <= U.length; j++) parte(j, [...L, junta(U.slice(i, j))]); };
  parte(0, []); return mejor;
}
/** Distancia exacta al borde, con signo: adentro positiva. Dos pasadas de parabolas. */
function distancia(A, w, h) {
  const INF = 1e9, pasa = (f, n, paso, o, D, V, Z) => { let k = 0; V[0] = 0; Z[0] = -INF; Z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = V[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = s; Z[k + 1] = INF; } for (let q = 0, j = 0; q < n; q++) { while (Z[j + 1] < q) j++; const r = V[j]; D[o + q * paso] = (q - r) ** 2 + f[r]; } };
  const N = Math.max(w, h), f = new Float64Array(N), V = new Int32Array(N), Z = new Float64Array(N + 1), edt = (den) => { const D = new Float64Array(w * h); for (let i = 0; i < D.length; i++) { const a = den ? 1 - A[i] : A[i]; D[i] = a >= 0.995 ? 0 : a <= 0.005 ? INF : Math.max(0, 0.5 - a) ** 2 + (a < 0.5 ? 1e-6 : 0); } for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = D[y * w + x]; pasa(f, h, w, x, D, V, Z); } for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = D[y * w + x]; pasa(f, w, 1, y * w, D, V, Z); } return D; };
  const fu = edt(false), de = edt(true), S = new Float32Array(w * h); for (let i = 0; i < S.length; i++) S[i] = Math.sqrt(de[i]) - Math.sqrt(fu[i]); return S;
}
self.onmessage = async ({ data: q }) => {
  if (q.letras) { letra = q.letras.map((_, i) => `L${i}`).join(',') + ',sans-serif'; lista = Promise.all(q.letras.map(async (u, i) => { const f = new FontFace(`L${i}`, `url(${u})`, { weight: '500' }); self.fonts.add(await f.load()); })).catch(() => {}); return; }
  await lista; const { id, texto, W, H, an, al, cy, tope, minimo, grosor = 0, semilla = 1, modo } = q, r = azar(semilla), E = 1.5;
  let cv = new OffscreenCanvas(8, 8), c = cv.getContext('2d', { willReadFrequently: true }); const m = acomoda(c, texto, { an, al, tope, lineas: q.lineas, pena: q.pena, alto: q.alto ?? 0.98 }), xh = 0.461; let em = m.em, aprieta = 1;
  if (em * xh < minimo) { const e2 = Math.min(minimo / xh, al / (m.L.length * 0.9)); aprieta = Math.max(0.84, em / e2); em = em / aprieta; }
  const u_ = em * xh, paso = (q.paso ?? 0.17) * u_, largo = (q.largo ?? 0.7) * u_, fino = (q.fino ?? 0.07) * u_; // en partes del alto de la minuscula
  const lh = em * (q.alto ?? 0.98), ma = Math.ceil(em * 0.3), x0 = Math.floor(W / 2 - an / 2 - ma), y0 = Math.floor(cy - (m.L.length * lh) / 2 - ma), w = Math.ceil((an + ma * 2) * E), h = Math.ceil((m.L.length * lh + ma * 2) * E);
  cv = new OffscreenCanvas(w, h); c = cv.getContext('2d', { willReadFrequently: true }); c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.font = fuente(em * E);
  // cada letra va un poco movida, girada y de otro tamaño: dos «a» seguidas nunca salen iguales
  const gl = []; m.L.forEach((l, i) => { const an_ = c.measureText(l).width * aprieta; let x = (W / 2 - x0) * E - an_ / 2; const y = (cy - y0 - (m.L.length * lh) / 2 + lh * (i + 0.5) + em * 0.235) * E; for (let k = 0; k < l.length; k++) { const g = l[k], u = c.measureText(l.slice(0, k + 1)).width * aprieta - c.measureText(l.slice(0, k)).width * aprieta; if (g !== ' ') { c.save(); c.translate(x + u / 2, y); c.rotate((r() - 0.5) * 0.06); const e = 1 + (r() - 0.5) * 0.05; c.scale(e * aprieta, e * (1 + (r() - 0.5) * 0.04)); c.fillText(g, -u / aprieta / 2, (r() - 0.5) * em * 0.03 * E); c.restore(); gl.push([(x + u / 2) / E + x0, y / E + y0]); } x += u; } });
  const px = c.getImageData(0, 0, w, h).data, A = new Float32Array(w * h); for (let i = 0; i < A.length; i++) A[i] = px[i * 4 + 3] / 255; const S = distancia(A, w, h); const gro = grosor * em * E; for (let i = 0; i < S.length; i++) S[i] += gro;
  const T = new Uint8Array(w * h); for (let i = 0; i < T.length; i++) T[i] = Math.max(0, Math.min(255, (S[i] / E / 32 + 0.5) * 255));
  const sd = (x, y) => { const X = Math.max(0, Math.min(w - 1.01, x)), Y = Math.max(0, Math.min(h - 1.01, y)), i = X | 0, j = Y | 0, f = X - i, g = Y - j, k = j * w + i; return (S[k] * (1 - f) + S[k + 1] * f) * (1 - g) + (S[k + w] * (1 - f) + S[k + w + 1] * f) * g; };
  // ---- los lugares: se riegan parejos dentro del trazo, sin encimarse de mas, y cada pieza sigue la direccion de la letra
  const P = [], pa = paso * E, ce = Math.max(1.5, pa * 0.72), nx = Math.ceil(w / ce), ny = Math.ceil(h / ce), oc = new Uint8Array(nx * ny), C = []; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (S[j * w + i] > (modo === 'bulto' ? fino * 0.35 * E : fino * E * 0.55)) C.push(j * w + i);
  for (let i = C.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [C[i], C[j]] = [C[j], C[i]]; }
  for (const k of C) {
    const x = (k % w) + r() * 2, y = ((k / w) | 0) + r() * 2, a = (y / ce) | 0, b = (x / ce) | 0; if (oc[a * nx + b]) continue; oc[a * nx + b] = 1; const s = sd(x, y); let an_ = 0, lar = largo;
    if (modo === 'hebra') {
      // direccion del trazo: la que llega mas lejos sin salirse de la letra
      let me = -1; const gi = r() * 0.3; for (let n = 0; n < 12; n++) { const t = (n / 12) * Math.PI + gi, dx = Math.cos(t), dy = Math.sin(t); let d1 = 0, d2 = 0; const to = (largo * E) / 2 + 2; while (d1 < to && sd(x + dx * d1, y + dy * d1) > fino * E * 0.5) d1 += 2; while (d2 < to && sd(x - dx * d2, y - dy * d2) > fino * E * 0.5) d2 += 2; const d = Math.min(d1, d2) * 2 + Math.max(d1, d2) * 0.2 + r() * 3; if (d > me) { me = d; an_ = t; lar = (Math.min(d1, d2) * 2) / E; } }
      if (lar < fino * 1.6) continue; lar = Math.min(largo, lar * 1.06) * (0.82 + 0.18 * r()); an_ += (r() - 0.5) * 0.16;
    } else { an_ = Math.atan2(sd(x, y + 2) - sd(x, y - 2), sd(x + 2, y) - sd(x - 2, y)); lar = modo === 'bulto' ? Math.min(largo, Math.max(fino * 1.7, (s / E) * 2.1)) : largo; }
    P.push(x / E + x0, y / E + y0, an_, lar);
  }
  // se dibujan de abajo arriba y de afuera adentro, para que el borde quede limpio
  const orden = Array.from({ length: P.length / 4 }, (_, i) => i).sort((a, b) => P[a * 4 + 3] - P[b * 4 + 3]), F = new Float32Array(P.length); orden.forEach((o, i) => { for (let n = 0; n < 4; n++) F[i * 4 + n] = P[o * 4 + n]; });
  self.postMessage({ id, n: P.length / 4, P: F, T, w, h, caja: [x0, y0, w / E, h / E], lineas: m.L, xh: em * xh, letras: gl.length, aprieta }, [F.buffer, T.buffer]);
};
