/* Sombreadores de la ciudad. Las normales salen de la derivada de la posicion: caras planas y menos datos. */

/** Traza de calles y lugar del verso y de la plaza. La cuenta de `borde` es la misma de urbe.ts. */
const TRAZA = /* glsl */ `
uniform float uT; uniform float uDur; uniform vec2 uRect0; uniform vec2 uRect1; uniform vec3 uFilas0[5]; uniform vec3 uFilas1[5]; uniform vec4 uTrama; uniform vec4 uPlaza; uniform float uAlcance;
float borde(float i) { return i * uTrama.x + (fract(i * 0.618034) - 0.5) * uTrama.y; }
vec2 torcer(vec2 p) { return uTrama.w * vec2(sin(p.y * 0.31 + 1.3) + 0.5 * sin(p.y * 0.13), 0.8 * sin(p.x * 0.27) + 0.7 * sin(p.x * 0.11 + 2.0)); }
vec2 alMundo(vec2 q) { vec2 p = q - torcer(q); p = q - torcer(p); return q - torcer(p); }
float avance(float s) { return smoothstep(0.0, 1.0, clamp((uT - s * 0.45) / uDur, 0.0, 1.0)); }
float aCaja(vec2 p, vec2 m) { vec2 d = abs(p) - m; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
// distancia al verso: cada renglon es una caja (centro z, medio ancho, medio fondo) y el barrio los abraza a todos
// al cambiar de verso, primero se abre lugar para los dos, luego cruzan las casas y al final se cierra
float abre() { return smoothstep(0.0, 0.32, uT); }
float cierra() { return smoothstep(uDur + 0.15, uDur + 0.75, uT); }
vec2 rectDe() { return mix(mix(uRect0, max(uRect0, uRect1), abre()), uRect1, cierra()); }
float aVerso(vec2 p) {
  float a = 1e3, b = 1e3;
  for (int i = 0; i < 5; i++) { a = min(a, aCaja(p - vec2(0.0, uFilas0[i].x), uFilas0[i].yz)); b = min(b, aCaja(p - vec2(0.0, uFilas1[i].x), uFilas1[i].yz)); }
  return mix(mix(a, min(a, b), abre()), b, cierra());
}
// uPlaza: medio ancho, medio fondo, fondo del atrio, corrimiento
vec2 centroPlaza(vec2 rect) { return vec2(rect.x * uPlaza.w, -(rect.y + 0.95 + uPlaza.y)); }
float aPlaza(vec2 p, vec2 rect) { vec2 c = centroPlaza(rect); return aCaja(p - c + vec2(0.0, uPlaza.z * 0.5), vec2(uPlaza.x + 0.25, uPlaza.y + uPlaza.z * 0.5)); }
`;
const NIEBLA = /* glsl */ `
uniform vec3 uNiebla; uniform float uNiebla0; uniform float uNiebla1;
vec3 conNiebla(vec3 c, float prof) { return mix(c, uNiebla, smoothstep(uNiebla0, uNiebla1, prof)); }
`;
const AZAR = 'float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
const NORMAL = 'vec3 cara() { vec3 n = normalize(cross(dFdx(vMundo), dFdy(vMundo))); return dot(n, cameraPosition - vMundo) < 0.0 ? -n : n; }\nconst vec3 LUNA = vec3(-0.45, 0.8, 0.4);\n';

/**
 * Perfil de cada silueta: cinco anillos con (ancho, fondo, parte del alto, alto fijo).
 * 0 azotea con pretil, 1 azotea con cuarto, 2 dos aguas, 3 cuatro aguas, 4 torre escalonada,
 * 5 torre con aguja, 6 mansarda, 7 choza, 8 tienda con toldo.
 */
const PERFILES = [
  '1,1,0,0, 1,1,1,0, .86,.86,1,0, .86,.86,1,-.045, .86,.86,1,-.045',
  '1,1,0,0, 1,1,1,0, .44,.44,1,0, .44,.44,1,.15, .44,.44,1,.15',
  '.94,.92,0,0, .94,.92,.58,0, 1.06,1.04,.54,0, 1.06,.0,1,0, 1.06,.0,1,0',
  '.94,.94,0,0, .94,.94,.6,0, 1.1,1.1,.56,0, .36,.0,1,0, .36,.0,1,0',
  '1,1,0,0, 1,1,.58,0, .72,.72,.58,0, .72,.72,1,0, .72,.72,1,0',
  '.96,.96,0,0, .96,.96,.74,0, .66,.66,.74,0, .66,.66,.86,0, .0,.0,1,.3',
  '.98,.96,0,0, .98,.96,.68,0, 1.03,1.02,.68,0, .78,.62,1,0, .78,.62,1,0',
  '.74,.74,0,0, .74,.74,.44,0, 1.1,1.1,.36,0, .06,.06,1,0, .06,.06,1,0',
  '.94,.88,0,0, .94,.88,.0,.25, 1.08,1.16,.0,.2, .94,.88,.0,.3, .94,.88,1,0',
];
const N_PERFIL = PERFILES.length * 5;
const EDIFICIO = /* glsl */ `
attribute vec3 aAnillo;
const vec4 PERFIL[${N_PERFIL}] = vec4[${N_PERFIL}](${PERFILES.flatMap((p) => p.split(', ').map((v) => `vec4(${v.split(',').map((x) => (/[.]/.test(x) ? x : x + '.')).join(',')})`)).join(',')});
varying vec3 vMundo; varying float vLetra; varying float vSemilla; varying float vProf; varying vec4 vCara; varying vec2 vSitio; varying vec2 vTam; varying vec2 vTipo;
// deja la pieza en su forma; vCara: distancia sobre la cara, alto, medio ancho de la cara, tope del muro
vec3 formar(float estilo, float sem, vec2 tam, float alto) {
  int e = int(estilo + 0.5) * 5, s = int(aAnillo.y + 0.5);
  vec4 p = PERFIL[e + int(aAnillo.x + 0.5)], tope = PERFIL[e + min(s + 1, 4)];
  vec3 l = vec3(position.x * p.x * tam.x, p.z * alto + p.w, position.z * p.y * tam.y);
  if (estilo > 0.5 && estilo < 1.5 && aAnillo.x > 1.5) l.xz += (vec2(fract(sem * 13.7), fract(sem * 29.3)) - 0.5) * 0.44 * tam;
  vCara = vec4(aAnillo.z < 0.5 ? l.x : l.z, l.y, 0.5 * (aAnillo.z < 0.5 ? tam.x * p.x : tam.y * p.y), tope.z * alto + tope.w);
  vSitio = position.xz; vTam = tam; vTipo = vec2(estilo, aAnillo.y); vSemilla = sem;
  return l;
}
`;

export const EDIFICIO_F = /* glsl */ `
uniform vec3 uMuros[6]; uniform vec3 uTejas[3]; uniform vec3 uTecho; uniform vec3 uLetra; uniform vec3 uVentana; uniform float uRodapie; uniform float uVidrio;
varying vec3 vMundo; varying float vLetra; varying float vSemilla; varying float vProf; varying vec4 vCara; varying vec2 vSitio; varying vec2 vTam; varying vec2 vTipo;
${NIEBLA}${AZAR}${NORMAL}
void main() {
  vec3 n = cara();
  float dif = max(dot(n, normalize(LUNA)), 0.0), letra = smoothstep(0.2, 0.9, vLetra), s2 = fract(vSemilla * 7.13), s3 = fract(vSemilla * 3.71);
  vec3 muro = uMuros[int(s2 * 5.99)], teja = uTejas[int(s3 * 2.99)], oro = uLetra * mix(vec3(1.0, 0.93, 0.84), vec3(1.0, 1.05, 1.16), s2) * (0.92 + 0.14 * s3);
  bool toldo = vTipo.x > 7.5 && vTipo.y > 0.5 && vTipo.y < 2.5;
  vec3 c;
  if (toldo) {
    c = mix(mix(vec3(0.72, 0.24, 0.26), vec3(0.2, 0.5, 0.52), step(0.5, s3)), vec3(0.92, 0.86, 0.78), step(0.5, fract(vCara.x * 6.5))) * (0.55 + 0.35 * dif);
    c = mix(c, oro * 0.7, letra * 0.5);
  } else if (n.y > 0.93) {
    // azotea: pretil, y encima tinaco o tragaluz
    bool pretil = vTipo.y > 0.5 && vTipo.y < 1.5 && vTipo.x < 0.5;
    vec2 tq = (vSitio - (vec2(fract(vSemilla * 17.7), fract(vSemilla * 23.3)) - 0.5) * 0.4) * vTam;
    float fino = smoothstep(0.02, 0.05, fwidth(tq.x)), tinaco = (1.0 - smoothstep(0.04, 0.055, length(tq))) * step(0.4, s3) * step(0.34, min(vTam.x, vTam.y)) * step(vTipo.x, 1.5) * (1.0 - fino);
    vec2 tr = abs(tq - vec2(0.13, 0.02)); float tragaluz = step(tr.x, 0.05) * step(tr.y, 0.075) * step(0.45, s2) * step(0.4, vTam.x) * (1.0 - fino);
    vec3 b = mix(uTecho, muro, 0.3) * (0.45 + 0.6 * dif) * (pretil ? 1.45 : 0.9);
    b = mix(b, muro * 0.35, tinaco); b = mix(b, uVentana * 0.9, tragaluz);
    // cada azotea guarda algo del color de su casa
    oro = min(mix(oro, oro * muro / max(dot(muro, vec3(0.3, 0.59, 0.11)), 0.1), 0.24) * 1.04, 1.15);
    vec3 l = oro * (pretil ? 1.12 : vTipo.y > 3.5 && vTipo.x < 0.5 ? 0.93 : 1.0);
    l *= 1.0 - 0.38 * tinaco; l = mix(l, vec3(1.0, 0.98, 0.9), tragaluz * 0.8);
    c = mix(b, l, letra);
  } else if (n.y > 0.22) {
    // tejado: hileras de teja que siguen la pendiente
    float hilera = mix(0.86 + 0.14 * step(0.4, fract(vCara.x * 11.0)), 0.94, smoothstep(0.03, 0.07, fwidth(vCara.x)));
    c = mix(teja * (0.42 + 0.85 * dif) * hilera, mix(oro, oro * teja * 2.3, 0.3) * (0.8 + 0.36 * dif) * hilera, letra);
  } else {
    float h = vCara.y;
    c = muro * (0.3 + 0.62 * dif) * (0.8 + 0.3 * smoothstep(0.0, 1.2, h)) + uVentana * 0.13 * exp(-h * 3.2);
    if (uRodapie > 0.5 && h < 0.085) c = mix(c, teja * 0.62, 0.8);
    vec2 paso = mix(vec2(0.2, 0.26), vec2(0.115, 0.17), uVidrio), q = vec2(vCara.x / paso.x + 0.5, (h - 0.05) / paso.y), f = fract(q);
    float suerte = azar(floor(q) + floor(vSemilla * 997.0) + vTipo.y * 7.0), cabe = step(abs(vCara.x) + paso.x * 0.28, vCara.z) * step(h, vCara.w - 0.035);
    vec2 a = mix(vec2(0.27, 0.24), vec2(0.12, 0.14), uVidrio);
    float hueco = step(a.x, f.x) * step(f.x, 1.0 - a.x) * step(a.y, f.y) * step(f.y, 0.8) * cabe, prende = step(mix(0.42, 0.5, uVidrio), suerte);
    // si las ventanas miden menos de un pixel se usa su promedio (sin chispas al moverse)
    float fino = smoothstep(0.35, 0.85, max(fwidth(q.x), fwidth(q.y)));
    vec3 luz = suerte > 0.94 ? vec3(0.55, 0.85, 1.0) : uVentana * mix(vec3(1.0, 0.78, 0.55), vec3(1.0), fract(suerte * 9.0));
    vec3 v = mix(c, mix(vec3(0.06, 0.06, 0.14), luz, prende), hueco);
    c = mix(v, c * 0.8 + uVentana * 0.17 * cabe, fino);
    // puerta con su luz encima
    if (h < 0.19 && abs(vCara.x) < 0.05 && vTipo.y < 0.5) c = mix(vec3(0.26, 0.14, 0.12), uVentana, step(0.62, s3)) * (h > 0.165 ? 1.6 : 1.0);
    // letreros de la metropoli
    if (uVidrio > 0.5 && s2 > 0.72 && letra < 0.5) c += mix(vec3(1.0, 0.25, 0.6), vec3(0.2, 0.85, 1.0), step(0.86, s2)) * (1.0 - smoothstep(0.012, 0.03, abs(vCara.x - vCara.z * 0.8))) * step(0.3, h) * step(h, vCara.w * 0.8);
    c = mix(c, c * 0.62, letra);
  }
  gl_FragColor = vec4(conNiebla(c, vProf), 1.0);
}`;

/** Casas del verso: van a pie de su lugar viejo al nuevo, primero por la calle y luego por la bocacalle. */
export const LETRA_V = /* glsl */ `
attribute vec4 aDesde; attribute vec4 aHasta; attribute vec4 aTam; attribute vec2 aRetraso;
uniform float uAltura; uniform vec4 uCasas;
${TRAZA}${EDIFICIO}
float suave(float k) { k = clamp(k, 0.0, 1.0); return k < 0.5 ? 4.0 * k * k * k : 1.0 - pow(-2.0 * k + 2.0, 3.0) / 2.0; }
void main() {
  float k = clamp((uT - aRetraso.x) / uDur, 0.0, 1.0), e = suave(k), camino = length(aHasta.xy - aDesde.xy);
  vec2 c = vec2(mix(aDesde.x, aHasta.x, suave(k * 1.45)), mix(aDesde.y, aHasta.y, suave(k * 1.45 - 0.45)));
  float alto = mix(aDesde.z, aHasta.z, e) * uAltura, sem = aRetraso.y, estilo = sem < 0.4 ? uCasas.x : sem < 0.66 ? uCasas.y : sem < 0.86 ? uCasas.z : uCasas.w;
  // las que sobran se recogen en cuanto salen; las que faltan se levantan al llegar
  if (aHasta.z == 0.0) alto = aDesde.z * uAltura * (1.0 - smoothstep(0.0, 0.3, k));
  if (aDesde.z == 0.0) alto = aHasta.z * uAltura * smoothstep(0.55, 1.0, k);
  // pasos: brinca y se ladea, como quien camina
  float brio = sin(k * 3.14159) * smoothstep(0.2, 1.2, camino), fase = k * 3.14159 * clamp(floor(camino * 1.3) + 2.0, 2.0, 9.0);
  vec3 l = formar(estilo, sem, max(mix(aTam.xy, aTam.zw, e) - 0.035, 0.05), alto);
  float a = sin(fase) * 0.16 * brio, ca = cos(a), sa = sin(a);
  l.xy = vec2(l.x * ca - l.y * sa, l.x * sa + l.y * ca);
  vMundo = vec3(c.x + l.x, l.y + abs(sin(fase)) * 0.2 * brio, c.y + l.z);
  vLetra = max(aDesde.w, aHasta.w);
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = alto < 0.03 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;

/** El barrio: cada casa mira que tan cerca le queda el verso o la plaza y, si estorba, se hunde. */
export const BARRIO_V = /* glsl */ `
attribute vec4 aLugar; attribute vec4 aForma;
${TRAZA}${EDIFICIO}
void main() {
  float k = avance(aForma.z);
  vec2 rect = rectDe(), c = alMundo(aLugar.xy);
  float fuera = aVerso(c), medio = min(aLugar.z, aLugar.w) * 0.5, libre = min(fuera, aPlaza(c, rect)) - medio;
  float vive = smoothstep(0.62, 0.86, libre) * step(fuera + (aForma.z - 0.5) * 1.6, uAlcance);
  // cerca del verso, casas bajas; las de enfrente nunca lo tapan
  float alto = aForma.x * mix(0.62, 1.0, smoothstep(1.0, 9.0, fuera));
  if (c.y > rect.y) alto = min(alto, 0.3 + 0.75 * (c.y - rect.y));
  vec3 l = formar(aForma.y, aForma.z, aLugar.zw, alto * vive);
  if (aForma.w > 0.5) l = vec3(-l.z, l.y, l.x);
  vec2 t = torcer(c + vec2(0.4, 0.0)) - torcer(c - vec2(0.4, 0.0));
  float a = -atan(t.y, 0.8), ca = cos(a), sa = sin(a);
  vMundo = vec3(c.x + l.x * ca - l.z * sa, l.y - 0.01, c.y + l.x * sa + l.z * ca);
  vLetra = 0.0;
#ifdef SOMBRA
  vMundo = vec3(vMundo.x + vMundo.y * 0.5, 0.014, vMundo.z - vMundo.y * 0.42);
#endif
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = alto * vive < 0.06 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
export const SOMBRA_F = /* glsl */ `
varying float vProf; ${NIEBLA}
void main() { gl_FragColor = vec4(conNiebla(vec3(0.05, 0.04, 0.11), vProf), 1.0); }`;

// ------------------------------------------------------------------ gente
const ANDAR = /* glsl */ `
attribute float aParte;
varying vec3 vMundo; varying float vTono; varying float vProf; varying float vY; varying float vParte; varying float vOro;
vec3 andar(vec3 p, float fase, float brio) {
  float a = abs(aParte), g = 0.0, pivote = 0.0;
  if (a > 2.5) { g = -sign(aParte) * sin(fase) * 0.7 * brio; pivote = 0.21; }
  else if (a > 1.5) { g = sign(aParte) * sin(fase) * 0.75 * brio; pivote = 0.12; }
  if (pivote > 0.0) { float y = p.y - pivote, z = p.z; p.y = pivote + y * cos(g) - z * sin(g); p.z = y * sin(g) + z * cos(g); }
  p.y += abs(cos(fase)) * 0.014 * brio;
  return p;
}
vec3 mirar(vec3 p, vec2 d) { return vec3(p.x * d.y + p.z * d.x, p.y, -p.x * d.x + p.z * d.y); }
`;
/** Gente del verso: cruza caminando hasta su nuevo puesto. */
export const VIAJE_V = /* glsl */ `
attribute vec4 aDesde; attribute vec4 aHasta; attribute vec2 aRetraso; uniform float uTiempo;
${TRAZA}${ANDAR}
void main() {
  float k = clamp((uT - aRetraso.x * 0.8) / (uDur * 1.15), 0.0, 1.0), e = smoothstep(0.0, 1.0, k), talla = mix(aDesde.z, aHasta.z, e) * 1.3, oro = mix(aDesde.w, aHasta.w, e);
  vec2 v = aHasta.xy - aDesde.xy; float camino = length(v), brio = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.94, 1.0, k)) * step(0.05, camino);
  vec3 p = andar(position * (0.88 + 0.28 * aRetraso.y), e * camino * 11.0 + aRetraso.y * 9.0, brio);
  // quieta, se mece un poco
  p.x += sin(uTiempo * 1.7 + aRetraso.y * 40.0) * 0.012 * p.y * 3.0 * (1.0 - brio);
  float g = aRetraso.y * 6.28;
  p = mirar(p, brio > 0.01 ? v / max(camino, 1e-3) : vec2(sin(g) * 0.7, 0.75));
  vec2 c = mix(aDesde.xy, aHasta.xy, e);
  vMundo = vec3(c.x + p.x * talla, p.y * talla, c.y + p.z * talla);
  vTono = aRetraso.y; vY = position.y; vParte = aParte; vOro = oro;
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = talla < 0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
/** Paseantes: por las banquetas, por las avenidas entre renglones y alrededor de la plaza. */
export const PASEO_V = /* glsl */ `
attribute vec3 aRuta; attribute vec3 aPaso;
uniform float uTiempo; uniform float uTramo; uniform vec2 uRenglon0; uniform vec2 uRenglon1;
${TRAZA}${ANDAR}
void main() {
  float k = avance(0.5), sem = aPaso.z, vel = aPaso.y, sentido = sign(vel);
  vec2 rect = rectDe(), c, d;
  float s = mod(aPaso.x * uTramo + uTiempo * vel, uTramo) - uTramo * 0.5;
  bool sirve = true;
  if (aRuta.x > 2.5) {
    float g = aPaso.x * 6.28 + uTiempo * vel * 0.42; vec2 r = uPlaza.xy * aRuta.y;
    c = centroPlaza(rect) + vec2(cos(g), sin(g)) * r; d = normalize(vec2(-sin(g) * r.x, cos(g) * r.y)) * sentido;
  } else if (aRuta.x > 1.5) {
    vec2 ren = k < 0.5 ? uRenglon0 : uRenglon1; float j = floor(aRuta.y * (ren.x + 1.0)), orilla = j < 0.5 ? -1.0 : j > ren.x - 0.5 ? 1.0 : 0.0, largo = rect.x + 0.8;
    c = vec2(mod(s + largo * 3.0, largo * 2.0) - largo, orilla == 0.0 ? (j - ren.x * 0.5) * ren.y + aRuta.z * 0.16 : orilla * (rect.y + 0.55) + aRuta.z * 0.5);
    d = vec2(sentido, 0.0);
  } else {
    c = alMundo(aRuta.x < 0.5 ? vec2(s, aRuta.y + aRuta.z) : vec2(aRuta.y + aRuta.z, s));
    d = aRuta.x < 0.5 ? vec2(sentido, 0.0) : vec2(0.0, sentido);
    float fuera = aVerso(c);
    sirve = fuera > 0.3 && fuera < uAlcance + 0.8 && aPlaza(c, rect) > 0.0;
  }
  vec3 p = mirar(andar(position * (0.88 + 0.28 * sem), uTiempo * abs(vel) * 22.0 + sem * 40.0, 1.0), d);
  vMundo = vec3(c.x + p.x, p.y, c.y + p.z);
  vTono = sem; vY = position.y; vParte = aParte; vOro = 0.0;
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = sirve ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const GENTE_F = /* glsl */ `
uniform vec3 uLetra;
varying vec3 vMundo; varying float vTono; varying float vProf; varying float vY; varying float vParte; varying float vOro;
${NIEBLA}${NORMAL}
void main() {
  vec3 n = cara();
  float t = fract(vTono * 13.0), a = abs(vParte);
  vec3 ropa = t < 0.2 ? vec3(0.96, 0.55, 0.38) : t < 0.4 ? vec3(0.4, 0.78, 0.8) : t < 0.6 ? vec3(0.93, 0.5, 0.7) : t < 0.8 ? vec3(0.95, 0.9, 0.8) : vec3(0.6, 0.6, 0.95);
  vec3 piel = mix(vec3(0.96, 0.78, 0.63), vec3(0.55, 0.36, 0.26), fract(vTono * 17.0)), pelo = mix(vec3(0.12, 0.08, 0.1), vec3(0.5, 0.33, 0.2), step(0.75, fract(vTono * 23.0)));
  vec3 c = a > 0.5 && a < 1.5 ? (vY > 0.268 ? pelo : piel) : a > 1.5 && a < 2.5 ? mix(vec3(0.2, 0.2, 0.36), vec3(0.42, 0.3, 0.3), step(0.5, fract(vTono * 7.0))) : ropa;
  c *= 0.5 + 0.55 * max(dot(n, normalize(LUNA)), 0.0) + 0.12 * n.y;
  c = mix(c, uLetra * (0.8 + 0.3 * max(n.y, 0.0)), 0.72 * vOro);
  gl_FragColor = vec4(conNiebla(c, vProf), 1.0);
}`;

// ------------------------------------------------------------------ arboles, faroles y plaza
const PINTURA = 'attribute vec4 aColor; varying vec3 vMundo; varying vec4 vColor; varying float vProf; varying float vTono; varying float vY;\n';
export const MATA_V = /* glsl */ `
attribute vec4 aPos; attribute float aSem; uniform float uTiempo;
${TRAZA}${PINTURA}
void main() {
  float k = avance(aSem);
  vec2 rect = rectDe(), c = aPos.xy;
  float vive;
  if (aPos.w > 0.5 && aPos.w < 1.5) { c += centroPlaza(rect); vive = 1.0; }
  else {
    c = alMundo(c);
    float fuera = aVerso(c), libre = min(fuera, aPlaza(c, rect)), pueblo = uAlcance - fuera;
    vive = smoothstep(0.75, 1.0, libre) * (aPos.w > 1.5 ? step(pueblo, -0.7 - aSem * 0.5) : step(0.0, pueblo));
    if (c.y > rect.y) vive *= 0.85;
  }
  float g = aSem * 6.28, y = position.y * aPos.z * vive; vec2 p = mat2(cos(g), sin(g), -sin(g), cos(g)) * position.xz * aPos.z * vive;
  p.x += sin(uTiempo * 1.1 + aSem * 20.0) * 0.03 * y * y;
  vMundo = vec3(c.x + p.x, y, c.y + p.y); vColor = aColor; vTono = aSem; vY = position.y;
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = vive < 0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
export const PLAZA_V = /* glsl */ `
${TRAZA}${PINTURA}
void main() {
  vec2 c = centroPlaza(rectDe());
  vMundo = vec3(c.x + position.x, position.y, c.y + position.z); vColor = aColor; vTono = 0.5; vY = 1.0;
  vec4 mv = viewMatrix * vec4(vMundo, 1.0);
  vProf = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
export const PINTURA_F = /* glsl */ `
uniform vec3 uCopas[3];
varying vec3 vMundo; varying vec4 vColor; varying float vProf; varying float vTono; varying float vY;
${NIEBLA}${NORMAL}
void main() {
  vec3 n = cara();
  float dif = max(dot(n, normalize(LUNA)), 0.0);
  vec3 c = vColor.a < -0.5 ? uCopas[int(fract(vTono * 5.3) * 2.99)] * (0.75 + 0.5 * fract(vTono * 11.0)) * (0.6 + 0.6 * vY) : vColor.rgb;
  c = mix(c * (0.34 + 0.78 * dif) + (vColor.a < -0.5 ? vec3(0.0) : vec3(0.13, 0.1, 0.06) * exp(-vMundo.y * 2.0)), vColor.rgb * 1.08, clamp(vColor.a, 0.0, 1.0));
  gl_FragColor = vec4(conNiebla(c, vProf), 1.0);
}`;

// ------------------------------------------------------------------ suelo y cielo
export const SUELO_V = /* glsl */ `
varying vec2 vP; varying float vProf;
void main() { vP = position.xz; vec4 mv = viewMatrix * vec4(position, 1.0); vProf = -mv.z; gl_Position = projectionMatrix * mv; }`;

export const SUELO_F = /* glsl */ `
uniform vec3 uSuelo; uniform vec3 uCalle; uniform vec3 uVentana; uniform vec3 uLetra; uniform vec3 uCampo; uniform vec3 uTierra; uniform float uPiso; uniform float uTiempo;
uniform sampler2D uMasA; uniform sampler2D uMasB; uniform vec2 uTamA; uniform vec2 uTamB; uniform vec2 uRenglon0; uniform vec2 uRenglon1;
varying vec2 vP; varying float vProf;
${TRAZA}${NIEBLA}${AZAR}
// orilla mas cercana entre manzanas: distancia con signo y numero de calle
vec2 calleDe(float x) {
  float i = floor(x / uTrama.x + 0.5), a = x - borde(i), b = x - borde(i - 1.0), d = x - borde(i + 1.0);
  vec2 r = vec2(a, i);
  if (abs(b) < abs(r.x)) r = vec2(b, i - 1.0);
  if (abs(d) < abs(r.x)) r = vec2(d, i + 1.0);
  return r;
}
vec2 leer(sampler2D m, vec2 tam, vec2 p) {
  vec2 uv = p / tam + 0.5, d = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture2D(m, uv).rg * d.x * d.y;
}
// autos: faros y calaveras, cada quien por su carril
float transito(float largo, float lado, float calle, float sentido) {
  float h = azar(vec2(calle, sentido * 7.0 + 3.0)), k = fract(largo * 0.11 + h * 9.0 - sentido * uTiempo * (0.02 + 0.03 * h));
  return smoothstep(0.016, 0.006, abs(k - 0.5)) * (smoothstep(0.035, 0.018, abs(lado - sentido * 0.15 - 0.045)) + smoothstep(0.035, 0.018, abs(lado - sentido * 0.15 + 0.045))) * step(0.3, h);
}
float avenida(vec2 ren, float w) { // la que corre entre renglones
  float t = vP.y / ren.y + ren.x * 0.5, j = floor(t + 0.5);
  return j > 0.5 && j < ren.x - 0.5 ? 1.0 - smoothstep(0.17 - w, 0.17 + w, abs(t - j) * ren.y) : 0.0;
}
void main() {
  float k = avance(0.5), w = max(length(fwidth(vP)) * 0.7, 1e-4), cerca = 1.0 - smoothstep(0.04, 0.12, w), S = uTrama.z;
  vec2 rect = rectDe(), q = vP + torcer(vP);
  float fuera = aVerso(vP) + 0.14 * (sin(vP.x * 2.1 + sin(vP.y * 1.7)) + sin(vP.y * 2.7 + 1.0)) * 0.7, atrio = aPlaza(vP, rect);
  vec2 cx = calleDe(q.x), cz = calleDe(q.y), d = abs(vec2(cx.x, cz.x));
  float m = min(d.x, d.y), ronda = abs(fuera - 0.55), orillaCalle = min(m - S, ronda - 0.34);
  float calle = 1.0 - smoothstep(-w, w, orillaCalle), banqueta = (1.0 - smoothstep(0.13 - w, 0.13 + w, orillaCalle)) * (1.0 - calle);
  float pueblo = 1.0 - smoothstep(uAlcance + 0.1, uAlcance + 1.1, fuera + 0.5 * sin(vP.x * 0.9) * cos(vP.y * 0.7));

  // patios y jardines dentro de la manzana
  vec3 c = mix(uSuelo * 1.6, uCampo * 0.62, uPiso > 1.5 ? 0.3 : 0.75 + 0.2 * azar(floor(q / uTrama.x))) * (0.92 + 0.16 * azar(floor(vP * 6.0)) * cerca);
  vec3 piso = uPiso < 0.5 ? uTierra * (0.8 + 0.2 * azar(floor(vP * 5.0)) * cerca) : uPiso < 1.5 ? uCalle * (0.84 + 0.2 * mix(0.5, azar(floor(q * vec2(14.0, 19.0))), 1.0 - smoothstep(0.02, 0.05, w))) : uCalle * 0.6;
  c = mix(c, uCalle * (uPiso > 1.5 ? 1.5 : 1.3) * (0.92 + 0.08 * step(0.08, fract((d.x < d.y ? q.y : q.x) * 2.5))), banqueta * step(0.5, uPiso));
  c = mix(c, piso, calle);
  if (uPiso > 1.5) {
    // raya al centro y paso de cebra en las esquinas
    float largo = d.x < d.y ? q.y : q.x, cruza = max(d.x, d.y), enCalle = calle * step(0.9, fuera);
    c += vec3(0.42, 0.38, 0.3) * (1.0 - smoothstep(0.012, 0.012 + w, m)) * step(0.45, fract(largo * 1.6)) * step(S + 0.34, cruza) * enCalle * cerca * 0.8;
    c += vec3(0.34, 0.33, 0.4) * step(S + 0.06, cruza) * step(cruza, S + 0.27) * step(0.5, fract(m * 7.5)) * enCalle * cerca * 0.75;
    float ida = transito(q.x, cz.x, cz.y, 1.0) + transito(q.y, cx.x, cx.y + 40.0, 1.0), regreso = transito(q.x, cz.x, cz.y, -1.0) + transito(q.y, cx.x, cx.y + 40.0, -1.0);
    c += (vec3(1.0, 0.92, 0.75) * ida + vec3(1.0, 0.3, 0.25) * regreso) * enCalle * step(0.0, atrio);
  }
  // charcos de luz de los faroles en las esquinas
  c += uVentana * exp(-dot(d - S, d - S) * 2.6) * (uPiso < 0.5 ? 0.07 : 0.17);

  // el campo: parcelas con su propio cultivo, separadas por setos
  vec2 pq = q / 4.8 + 0.5, pi = floor(pq), pf = fract(pq);
  float hz = azar(pi), h2 = azar(pi + 19.0), linde = smoothstep(0.0, 0.035, min(min(pf.x, 1.0 - pf.x), min(pf.y, 1.0 - pf.y)));
  float eje = hz > 0.5 ? q.x : q.y, otro = hz > 0.5 ? q.y : q.x, surco = smoothstep(0.25, 0.75, abs(fract(eje * 2.4) - 0.5) * 2.0);
  vec3 cultivo = h2 < 0.34 ? uCampo * (0.62 + 0.5 * surco * cerca) : h2 < 0.56 ? mix(uTierra * 0.8, uCampo * 1.15, surco * smoothstep(0.2, 0.6, abs(fract(otro * 2.4) - 0.5) * 2.0) * cerca + 0.25) : h2 < 0.74 ? vec3(0.34, 0.26, 0.16) * (0.75 + 0.3 * surco * cerca) : uCampo * (0.55 + 0.12 * azar(floor(q * 3.0)));
  vec3 campo = mix(uCampo * 0.3, cultivo, linde) * 0.85;
  // los caminos de terraceria salen al campo
  campo = mix(campo, uTierra * 0.85, (1.0 - smoothstep(S * 0.55 - w, S * 0.55 + w, cz.x < 9.0 && mod(cz.y, 2.0) < 0.5 ? d.y : 9.0)) * 0.9);
  c = mix(campo, c, pueblo);

  // la explanada del verso: losas oscuras y una avenida entre renglon y renglon
  float dentro = 1.0 - smoothstep(0.18 - w, 0.18 + w, fuera), junta = max(step(0.965, fract(vP.x * 1.1)), step(0.965, fract(vP.y * 1.1))) * cerca;
  // el verso se levanta sobre el mismo suelo de la poblacion, en penumbra
  float grano = mix(0.5, azar(floor(vP * (uPiso < 0.5 ? 3.0 : 7.0))), 1.0 - smoothstep(0.03, 0.09, w)), mancha = 0.5 + 0.25 * (sin(vP.x * 1.3 + sin(vP.y * 0.9)) + sin(vP.y * 1.9 + sin(vP.x * 0.7)));
  vec3 losa = (uPiso < 0.5 ? mix(uTierra, uCampo * 1.2, 0.55 * mancha) * 0.42 : uPiso < 1.5 ? uCalle * 0.46 : uCalle * 0.42) * (0.78 + 0.3 * grano + 0.16 * mancha) * (1.0 + 0.3 * junta * step(0.5, uPiso));
  float av = mix(avenida(uRenglon0, w), avenida(uRenglon1, w), k);
  losa = mix(losa, piso * 0.85, av * 0.8);
  // faroles en la orilla: el lote no termina en un corte
  losa += uVentana * 0.10 * smoothstep(-1.1, 0.1, fuera);
  c = mix(c, losa, dentro);

  // plaza: losas en rueda alrededor del kiosco
  vec2 pc = vP - centroPlaza(rect); float dp = aCaja(pc, uPlaza.xy), rad = length(pc), ang = atan(pc.y, pc.x);
  float enPlaza = 1.0 - smoothstep(0.02 - w, 0.02 + w, dp), enAtrio = 1.0 - smoothstep(0.0 - w, w, atrio);
  vec3 cantera = mix(uCalle, vec3(0.42, 0.36, 0.4), 0.5);
  float rueda = step(0.5, fract(ang * 16.0 / 6.2832 + 0.25)), anillo = step(0.5, fract(rad * 1.6)), jardin = step(0.78, abs(pc.x) / uPlaza.x);
  c = mix(c, cantera * 0.72, enAtrio);
  c = mix(c, mix(cantera * (0.82 + 0.2 * abs(rueda - anillo) * cerca), uCampo * 0.75, jardin * step(0.5, uPiso)), enPlaza);
  c += uVentana * (exp(-rad * rad * 0.75) * 0.3 + exp(-pow(length(pc + vec2(0.0, uPlaza.y + 0.3)), 2.0) * 1.2) * 0.14) * max(enAtrio, enPlaza);

  // sombra de las letras, su trazo encendido y su resplandor
  vec2 a = leer(uMasA, uTamA, vP) * (1.0 - smoothstep(0.0, 0.5, uT / uDur)), b = leer(uMasB, uTamB, vP) * smoothstep(0.6, 1.4, uT / uDur), e = max(a, b);
  float sombra = leer(uMasB, uTamB, vP + vec2(-0.2, 0.17)).r * smoothstep(0.6, 1.4, uT / uDur);
  c *= 1.0 - 0.5 * sombra * (1.0 - e.r);
  c += uLetra * e.g * e.g * 0.16;
  c = mix(c, uLetra * 0.5, e.r * 0.8);
  gl_FragColor = vec4(conNiebla(c, vProf), 1.0);
}`;

/** Cielo de la ciudad: noche violeta con estrellas, para que el horizonte no corte en seco. */
export const CIELO_V = 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }';
export const CIELO_F = /* glsl */ `
uniform vec3 uNiebla; varying vec3 vD;
${AZAR}
void main() {
  vec3 d = normalize(vD);
  float h = max(d.y, 0.0);
  vec3 c = mix(uNiebla, vec3(0.10, 0.07, 0.22), smoothstep(0.0, 0.16, h) * (1.0 - smoothstep(0.2, 0.7, h)) * 0.6);
  vec2 q = vec2(atan(d.x, d.z) * 60.0, d.y * 90.0), i = floor(q), f = fract(q) - 0.5;
  c += vec3(0.85, 0.85, 1.0) * step(0.93, azar(i)) * smoothstep(0.16, 0.0, length(f)) * smoothstep(0.02, 0.12, h) * 0.7;
  gl_FragColor = vec4(c, 1.0);
}`;
