// Pruebas de uso en Edge real: busqueda, camino de luz, enlace, teclado, zoom continuo, movimiento reducido, lang, AA y peticiones externas.
// Cada bloque es independiente y corre en su propio navegador, cuatro a la vez. Requiere el sitio servido: node herramientas/servir.mjs
// Uso: node herramientas/pruebas.mjs [bloque...]  -> revision/PRUEBAS.json (solo si corren todos)
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
const URL = `http://127.0.0.1:${process.env.PUERTO ?? 4310}/`;
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const opciones = { executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] };
const res = [], externas = new Set(), errores = [];
const anota = (prueba, ok, dato = '') => { res.push({ prueba, ok: !!ok, dato: String(dato) }); console.log(ok ? 'BIEN' : 'MAL ', prueba, '|', dato); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// espera a que pase algo, con tope: en una maquina cargada un tiempo fijo da fallas falsas
const cuando = (p, f, ...a) => p.waitForFunction(f, { timeout: 15000 }, ...a).catch(() => {});
const paginaDe = (b, listo = '.etiqueta, .lector-ciudad') => async function pagina(hash = '', { ancho = 1440, alto = 900, movil = false, quieto = false, letra = '' } = {}) {
  const p = await b.newPage();
  await p.setViewport({ width: ancho, height: alto, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil });
  if (quieto) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (letra) await p.evaluateOnNewDocument((t) => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = t; }), letra);
  p.on('request', (r) => { if (!r.url().startsWith(URL) && !/^(data|blob):/.test(r.url())) externas.add(r.url()); });
  p.on('response', (r) => r.status() >= 400 && errores.push(r.status() + ' ' + r.url()));
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', async (m) => {
    if (m.type() !== 'error') return;
    const pila = await Promise.all(m.args().map((x) => x.evaluate((e) => e?.stack?.split('\n').slice(1, 5).map((l) => l.trim().replace(/https?:.*\//, '')).join(' < ') ?? '').catch(() => '')));
    errores.push([m.text(), ...pila, p.url().split('#')[1] ?? ''].filter(Boolean).join(' @ '));
  });
  await p.goto(URL + hash, { waitUntil: 'networkidle0' });
  await p.waitForSelector(listo, { timeout: 15000 });
  await espera(1500);
  return p;
};
const BLOQUES = {};
const boton = (p, t) => p.evaluate((t) => { const x = [...document.querySelectorAll('button')].find((y) => y.textContent.trim().startsWith(t)); x?.click(); return !!x; }, t);
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash));
async function busca(p, q) {
  await p.keyboard.press('/'); await p.keyboard.type(q); await espera(250);
  await p.waitForFunction(() => document.querySelector('[role=option], .vacio') && !/Buscando/.test(document.querySelector('.vacio')?.textContent ?? ''), { timeout: 15000 }).catch(() => {}); await espera(150);
  return p.$$eval('[role=option]', (l) => l.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
}
async function aa(p, donde) {
  await p.evaluate(axe);
  const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id} x${x.nodes.length}: ${x.nodes[0].target} ${x.nodes[0].failureSummary?.slice(0, 160)}`));
  anota(`AA (axe) en ${donde}`, !v.length, v.join(' / ') || 'sin faltas');
}

BLOQUES.explorar = async ({ pagina }) => {
  for (const movil of [false, true]) {
    const p = await pagina('', movil ? { ancho: 390, alto: 844, movil: true } : {}), en = movil ? ' en celular' : '';
    await cuando(p, () => document.querySelector('[data-explorar]'));
    const n = await p.evaluate(() => Number(document.querySelector('[data-explorar]')?.dataset.explorar ?? 0));
    anota('Llegan las estrellas por explorar' + en, n > 25000, n);
    if (movil) await p.evaluate(() => document.querySelector('app-buscador input').focus()); else await p.keyboard.press('/');
    await p.keyboard.type('Wallada'); await cuando(p, () => [...document.querySelectorAll('[role=option]')].some((x) => /Por explorar/.test(x.textContent)));
    const k = await p.$$eval('[role=option]', (l) => l.findIndex((x) => /Por explorar/.test(x.textContent) && /sin poemas todavía/.test(x.textContent)));
    anota('La búsqueda las encuentra y las distingue' + en, k >= 0, k);
    if (k >= 0) await p.evaluate((k) => document.querySelectorAll('[role=option]')[k].click(), k);
    await cuando(p, () => document.querySelector('app-estrella')); await espera(2600);
    const c = await p.evaluate(() => { const x = document.querySelector('app-estrella'), q = x?.getBoundingClientRect(); return { t: x?.textContent.replace(/\s+/g, ' ') ?? '', cabe: !!q && q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, enlace: x?.querySelector('a')?.href ?? '' }; });
    anota('Su tarjeta dice quién es y que faltan sus poemas' + en, /Wallada/i.test(c.t) && /Todavía no tenemos sus poemas/.test(c.t) && c.cabe && /wikidata\.org\/wiki\/Q\d+$/.test(c.enlace), c.t);
    const h = await hash(p); anota('Su enlace queda en la dirección' + en, /estrella=\d+/.test(h), h);
    await aa(p, 'una estrella por explorar' + en);
    if (movil) { await p.close(); continue; }
    await p.keyboard.press('Escape'); await cuando(p, () => !document.querySelector('app-estrella')); anota('Escape la cierra', !(await hash(p)).includes('estrella='), await hash(p)); await p.close();
    const p2 = await pagina(h); await cuando(p2, () => document.querySelector('app-estrella')); anota('El enlace a una estrella la abre', /Wallada/i.test(await p2.$eval('app-estrella', (x) => x.textContent).catch(() => '')), h); await p2.close();
  }
  // su estrella se dibuja y es roja: se cuentan los puntos rojos de alrededor (los letreros son claros)
  { const p = await pagina('#lengua=es&estrella=34189'); await espera(5000);
    const foto = await p.screenshot({ encoding: 'base64', clip: { x: 520, y: 250, width: 520, height: 400 } });
    const rojos = await p.evaluate(async (f) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + f)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) n += +(d[k] > 150 && d[k] - d[k + 2] > 50); return n; }, foto);
    anota('La estrella de Neruda se ve roja', rojos >= 12, `${rojos} puntos`); await p.close(); }
  // Neruda: se ve distinta, dice desde cuando sera libre, no trae versos ni cuenta como autor
  for (const [q, dice, libre] of [['es', /Todavía no se puede leer aquí/, /2044.*2074/], ['en', /Cannot be read here yet/, /2044.*2074/]]) {
    const p = await pagina('#lengua=' + q + '&estrella=34189', { ancho: 390, alto: 844 });
    await cuando(p, () => document.querySelector('app-estrella .vida'));
    const t = await p.$eval('app-estrella', (x) => ({ t: x.innerText, l: [...x.querySelectorAll('a')].map((y) => y.href), cabe: x.getBoundingClientRect().bottom <= innerHeight + 1 && x.getBoundingClientRect().top >= 0 })).catch(() => ({ t: '', l: [] }));
    anota('Neruda sin versos y con su fundación' + (q === 'en' ? ' en inglés' : ''), dice.test(t.t) && libre.test(t.t.replace(/\s+/g, ' ')) && t.l.includes('https://fundacionneruda.org/') && t.cabe, `${t.t.slice(0, 60)} | cabe ${t.cabe}`);
    await aa(p, 'la estrella de Neruda' + (q === 'en' ? ' en inglés' : ''));
    await p.close();
  }
};

BLOQUES.galaxias = async ({ pagina }) => {
  for (const movil of [false, true]) {
    const p = await pagina('', movil ? { ancho: 390, alto: 844, movil: true } : {}), en = movil ? ' en celular' : '';
    const bajadas = []; p.on('request', (r) => /disco-/.test(r.url()) && bajadas.push(r.url().match(/disco-(\w+)/)[1]));
    const antes = await p.evaluate(() => performance.getEntriesByType('resource').map((x) => x.name.match(/disco-(\w+)/)?.[1]).filter(Boolean));
    anota('Abre la galaxia Pintada y solo baja esa' + en, (await p.evaluate(() => document.documentElement.dataset.galaxia)) === 'pintada' && antes.concat(bajadas).every((x) => x === 'pintada'), antes.concat(bajadas));
    await p.evaluate(() => { window.__sigo = 1; });
    if (movil) { await p.click('.galaxia-ver'); await espera(300); }
    const cabe = await p.$$eval('.galaxias-lista button', (l) => l.map((x) => { const r = x.getBoundingClientRect(); return r.width > 40 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    anota('Las tres galaxias se ven con nombre y lamina' + en, cabe.length === 3 && cabe.every(Boolean), cabe);
    await aa(p, 'el selector de galaxia' + en);
    await p.evaluate(() => [...document.querySelectorAll('.galaxias-lista button')].find((x) => /Joya/.test(x.textContent)).click());
    await cuando(p, () => document.documentElement.dataset.galaxia === 'joya');
    const c = await p.evaluate(() => ({ g: document.documentElement.dataset.galaxia, sigo: window.__sigo, m: [...document.querySelectorAll('.galaxias-lista [aria-checked=true]')].map((x) => x.textContent.trim()).join() }));
    anota('Cambiar de galaxia no recarga la página' + en, c.g === 'joya' && c.sigo === 1 && c.m === 'Joya' && !bajadas.includes('real'), JSON.stringify(c) + ' ' + bajadas);
    await espera(2600);
    await p.reload({ waitUntil: 'networkidle0' }); await p.waitForSelector('.etiqueta');
    anota('Se recuerda la galaxia escogida' + en, (await p.evaluate(() => document.documentElement.dataset.galaxia)) === 'joya');
    await p.evaluate(() => localStorage.removeItem('galaxia-version')); await p.close();
  }
};

BLOQUES.buscar = async ({ pagina }) => {
let p, r;
p = await pagina();
await aa(p, 'galaxia');
r = await busca(p, 'purgatorio'); anota('Busca por titulo', r.some((x) => /Purgatorio/.test(x)), r[0]);
await p.keyboard.press('Enter'); await cuando(p, () => location.hash.includes('poema=')); await espera(600); anota('Enter abre el resultado', /poema=it-dante/.test(await hash(p)), await hash(p));
await p.keyboard.press('Escape'); await cuando(p, () => location.hash.includes('autor=')); await espera(400); const h1 = await hash(p);
await p.keyboard.press('Escape'); await cuando(p, () => !location.hash.includes('autor=')); await espera(400); const h2 = await hash(p);
anota('Escape sube de nivel: planeta, sector, galaxia', /autor=/.test(h1) && !h2.replace('#', ''), `${h1} -> "${h2}"`);
r = await busca(p, 'blake'); anota('Busca por autor', /William Blake/.test(r[0]), r[0]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
r = await busca(p, 'mezzo del cammin'); anota('Busca una frase en los versos', r.length > 0, r[0]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
r = await busca(p, 'golondrinas'); const golo = r.findIndex((x) => /Rima LIII, verso 1\b/.test(x)); anota('Un verso dice en que parte esta', golo >= 0, r[golo] ?? r[0]);
if (golo >= 0) await p.evaluate((k) => document.querySelectorAll('[role=option]')[k].click(), golo); await espera(3200);
const donde = () => p.evaluate(() => { const l = document.querySelector('.hallado'), q = l?.getBoundingClientRect(), c = l?.closest('.panel')?.getBoundingClientRect(); return { parte: document.querySelector('.partes strong')?.textContent ?? '', verso: l?.textContent.trim() ?? '', vista: !!q && q.top >= c.top && q.bottom <= c.bottom }; });
let d = await donde(); anota('Buscar un verso abre su poema en ese verso', /Rima LIII/.test(d.parte) && /golondrinas/.test(d.verso) && d.vista, JSON.stringify(d) + ' ' + (await hash(p)));
const enlace = (await hash(p)).slice(1); const p3 = await pagina('#' + enlace); await espera(2500); const d3 = await p3.evaluate(() => document.querySelector('.hallado')?.textContent.trim() ?? ''); anota('El enlace al verso vuelve a abrirlo', /golondrinas/.test(d3), d3); await p3.close();
await p.bringToFront(); await boton(p, 'Entrar'); await espera(2500); anota('Entrar llega a la calle de ese verso', /golondrinas/.test(await p.$eval('.lc-verso', (x) => x.textContent).catch(() => '')), await hash(p));
await boton(p, 'Volver al planeta'); await espera(1500); { const t = await p.$eval('.entrar', (x) => x.textContent); anota('Al volver, la hoja sigue en la poblacion que se dejo', /Rima LIII/.test(t), t); }
for (let i = 0; i < 4; i++) { await p.keyboard.press('Escape'); await espera(500); }
r = await busca(p, '明月'); anota('Busca en chino', r.length > 0, r.length + ' resultados'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
await p.close();
};

BLOQUES.camino = async ({ pagina }) => {
let p, r;
// camino de luz entre dos idiomas, compartir y volver a abrir el enlace
p = await pagina('#poema=es-gustavo-adolfo-rima-liii');
if (!(await p.$('.panel h2'))) { await p.close(); p = await pagina('#poema=it-dante-alighier-inferno'); }
anota('El planeta llega a dibujarse', await p.waitForSelector('[data-planetas=listos]', { timeout: 20000 }).then(() => 1, () => 0)); await espera(1500); await aa(p, 'planeta');
await boton(p, 'Trazar camino desde aquí'); await espera(600);
r = await busca(p, 'Paradise Lost'); await p.keyboard.press('Enter'); await cuando(p, () => document.querySelectorAll('.camino li .t').length > 1); await espera(600);
let pasos = await p.$$eval('.camino li .t', (l) => l.map((x) => `${x.textContent} (${x.lang})`));
anota('Camino de luz entre dos idiomas', pasos.length > 1 && new Set(await p.$$eval('.camino li .punto', (l) => l.map((x) => x.style.background))).size > 1, pasos.join(' > '));
await p.evaluate(() => [...document.querySelectorAll('.camino button')].find((x) => x.textContent.trim() === 'Compartir').click()); await espera(500);
await p.bringToFront(); const enlace = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '') || (await p.evaluate(() => location.href));
anota('Compartir copia un enlace con #', enlace.includes('camino=') && /Enlace copiado/.test(await p.$$eval('[role=status]', (l) => l.map((x) => x.textContent).join(' '))), decodeURIComponent(enlace));
await aa(p, 'camino de luz');
const p2 = await pagina('#' + (enlace.split('#')[1] ?? ''));
await cuando(p2, (n) => document.querySelectorAll('.camino li .t').length === n, pasos.length); const pasos2 = await p2.$$eval('.camino li .t', (l) => l.length); anota('El enlace vuelve a abrir el mismo camino', pasos2 === pasos.length, `${pasos2} poemas`); await p2.close(); await p.close();
};

BLOQUES.ciudad = async ({ pagina }) => {
let p, r;
// ciudad con teclado, lang por verso
p = await pagina('#poema=ru-aleksandr-push-evgenii-onegin&ciudad=1&verso=1'); await espera(3000); await aa(p, 'ciudad');
const v1 = await p.$eval('.lc-verso', (x) => [x.lang, x.textContent]); await p.keyboard.press('ArrowRight'); await espera(500);
const v2 = await p.$eval('.lc-verso', (x) => [x.lang, x.textContent]); anota('Flechas cambian el verso en la ciudad; lang del verso', v1[1] !== v2[1] && v2[0] === 'es', `${v1[1]} -> ${v2[1]} [${v2[0]}]`);
await boton(p, 'Ver original'); await espera(500); const v3 = await p.$eval('.lc-verso', (x) => [x.lang, x.textContent]); anota('En la ciudad, «Ver original» cambia el verso', v3[0] === 'ru' && /[\u0400-\u04ff]/.test(v3[1]), v3[1]);
await p.keyboard.press('Escape'); await espera(1200); anota('Escape sale de la ciudad', !(await p.$('.lector-ciudad')), await hash(p));
await boton(p, 'Lectura simple'); await espera(500); await boton(p, 'Los dos'); await espera(500); await aa(p, 'lectura simple, los dos textos');
const lang = await p.$$eval('app-lectura [lang]', (l) => [...new Set(l.map((x) => x.lang))].join(',')); anota('lang en la lectura', lang.includes('ru'), lang); await p.close();
};

// el tamano de cada poblacion sale de sus versos y su arquitectura de la cultura y epoca del autor
BLOQUES.poblaciones = async ({ pagina }) => {
for (const [h, quiere] of [['es-ramon-lopez-ve-la-suave-patria&ciudad=2', 'pueblo|mx|moderna'], ['es-ramon-lopez-ve-la-suave-patria&ciudad=1', 'pueblo|mx|moderna'], ['ru-aleksandr-push-evgenii-onegin&ciudad=1', 'metrópoli|ru|media'], ['es-jose-hernandez-el-gaucho-martin-fierr&ciudad=1', '|pampa|media'], ['en-john-milton-paradise-lost&ciudad=1', 'metrópoli|en|antigua'], ['pt-luis-vaz-de-ca-os-lusiadas&ciudad=1', '|pt|antigua'],
  ['ja-matsuo-basho-cuatro-haikus-del-cami&ciudad=1', '|japon|antigua'], ['ko-kim-sowol-azaleas&ciudad=1', '|corea|moderna'], ['ta-andal-tiruppavai-primer-dia&ciudad=1', '|tamil|antigua'], ['nah-anonimo-cantar-canto-otomi-de-los-mex&ciudad=1', '|nahua|antigua']]) {
  const p = await pagina(`#poema=${h}&verso=1`); await espera(1500); const l = await p.evaluate(() => document.querySelector('[data-lugar]')?.dataset.lugar ?? '');
  anota('Poblacion segun versos, cultura y epoca: ' + h.split('&')[0], l.includes(quiere), l); await p.close();
}
};

// al entrar solo bajan las letras latinas; las de otra escritura, cuando se abre un autor que las usa
BLOQUES.letras = async ({ pagina }) => {
const ajenas = (p) => p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded' && f.unicodeRange.split(',').every((r) => { const c = parseInt(r.trim().slice(2), 16); return c >= 0x370 && (c < 0x1e00 || c > 0x2bff); })).map((f) => f.family + ' ' + f.unicodeRange.slice(0, 12)));
const p = await pagina(''); await espera(7000); const antes = await ajenas(p);
// la visita empieza junto a alguien al azar: si su nombre va en otra escritura, esa letra si hace falta
const sobran = await p.evaluate(() => { const hay = [...document.querySelector('.etiquetas').textContent].map((c) => c.codePointAt(0)); return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => [f.family, f.unicodeRange, f.unicodeRange.split(',').map((r) => r.trim().slice(2).split('-').map((x) => parseInt(x, 16)))]).filter(([, , r]) => r.every(([c]) => c >= 0x370 && (c < 0x1e00 || c > 0x2bff)) && !r.some(([d, h = d]) => hay.some((c) => c >= d && c <= h))).map(([f, u]) => f + ' ' + u.slice(0, 12)); });
anota('Al entrar solo bajan las letras que se ven', !sobran.length, `ajenas ${antes.length}, sobran ${sobran.slice(0, 6).join(', ')}`);
await p.evaluate(() => { location.hash = '#poema=ta-andal-tiruppavai-primer-dia&lengua=original'; }); await espera(6000); const luego = await ajenas(p); anota('Al abrir a Andal bajan las suyas', luego.length > antes.length, luego.join(', ')); await p.close();
};

BLOQUES.cenefa = async ({ pagina }) => {
for (const [a, con] of [['kim-sowol', false], ['matsuo-basho', false], ['charles-baudelaire', true]]) {
  const p = await pagina('#autor=' + a); await espera(5000); const m = await p.evaluate(() => { const f = document.querySelector('.ficha'), s = f && getComputedStyle(f, '::before'); return s ? [s.content === 'none' ? 'sin barra' : s.maskImage || s.webkitMaskImage, document.documentElement.dataset.estilo] : ['sin ficha']; });
  anota('Cenefa de ' + a + (con ? '' : ': sin barra maciza'), con ? m[0].includes('cenefa-') || m[0] === 'sin barra' : m[0] === 'sin barra' || m[0].includes('gradient'), m.join(' ').slice(0, 120)); await p.close();
}
};

BLOQUES.creditos = async ({ pagina }) => {
let p, r;
p = await pagina('#creditos'); if (!(await p.$('app-creditos'))) await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Créditos').click());
await espera(700); await aa(p, 'creditos'); await p.close();
};

BLOQUES.autores = async ({ pagina }) => {
for (const movil of [false, true]) {
  const en = movil ? ' (celular)' : '', p = await pagina('', movil ? { ancho: 390, alto: 844, movil } : {});
  await boton(p, 'Autores'); await p.waitForSelector('app-autores details', { timeout: 8000 }).catch(() => {}); await espera(500);
  const cuenta = () => p.$$eval('app-autores details li', (l) => l.length);
  const pocos = await cuenta(); await aa(p, 'lista de autores' + en);
  const total = [];
  for (const x of ['Lengua', 'Lugar', 'Época']) { await boton(p, x); await espera(300); total.push(await cuenta(), await p.$$eval('app-autores details', (l) => l.length)); }
  const g = await p.evaluate(() => fetch('datos/galaxia.json').then((r) => r.json()).then((d) => d.autores.length));
  anota('Autores por lengua, lugar, epoca y poco conocidos' + en, pocos > 100 && pocos < g && [0, 2, 4].every((k) => total[k] === g), `${pocos} poco conocidos; ${total}`);
  await p.evaluate(() => [...document.querySelectorAll('app-autores li button')].find((x) => /Hafez/.test(x.textContent))?.click()); await espera(2500);
  anota('De la lista se viaja al autor' + en, (await hash(p)) === '#autor=hafez' && !(await p.$('app-autores')), await hash(p)); await p.close();
}
};

BLOQUES.derecha = async ({ pagina }) => {
for (const [id, letra] of [['ar-al-jansa', 0x628], ['fa-hafez', 0x628], ['hy-vahan-terian', 0x561], ['ka-ilia-chavch', 0x10d0],
  ['ur-ghalib', 0x679], ['he-yehuda', 0x5d1], ['yi-morris', 0x5d1], ['hi-kabir', 0x915], ['sa-bhartri', 0x915], ['bn-rabindra', 0x995], ['ta-andal', 0xb95], ['el-constantino', 0x3b1], ['ja-matsuo', 'Letra Japonesa'], ['ko-chong', 'Letra Coreana'], ['vi-nguyen-khuyen', 0x1ec7], ['pl-adam', 0x142], ['uk-taras', 0x456]]) {
  const p = await pagina(), poema = await p.evaluate((id) => fetch('datos/galaxia.json').then((r) => r.json()).then((d) => d.poemas.find((x) => x.id.startsWith(id))?.id), id);
  await p.evaluate((h) => (location.hash = h), 'poema=' + poema + '&lengua=original'); await espera(4500);
  const v = await p.evaluate(() => { const l = document.querySelector('app-lectura ol [lang]') ?? document.querySelector('app-lectura ol'), s = getComputedStyle(l); return { dir: s.direction, letra: s.fontFamily, bajadas: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')), cargada: [...document.fonts].filter((f) => f.status === 'loaded').flatMap((f) => f.unicodeRange.split(',').map((r) => r.replace(/[^0-9a-f-]/gi, '').split('-').map((x) => parseInt(x, 16)))) }; });
  anota('Se lee en su lado y con su letra: ' + poema, v.dir === (/^(ar|fa|ur|he|yi)/.test(id) ? 'rtl' : 'ltr') && (typeof letra === 'string' ? v.bajadas.includes(letra) : v.cargada.some(([a, b = a]) => a > 0 && a <= letra && letra <= b)), v.dir); await p.close();
}
};

// nadie que lea en espanol o en ingles se topa con un nombre o un titulo que solo esta en chino o en cirilico
const LEGIBLE = /[A-Za-z\u00c0-\u024f]/, AJENO = /[\u0370-\u06ff\u0900-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
for (const lengua of ['es', 'en'])
  BLOQUES['nombres-' + lengua] = async ({ pagina }) => {
    const p = await pagina('#autor=li-bai&lengua=' + lengua), malos = [], vistos = new Set();
    const revisa = async (sitio, sel) => {
      const textos = await p.$$eval(sel, (l) => l.map((x) => { const c = x.cloneNode(true); c.querySelectorAll('small').forEach((s) => (s.textContent = '')); return c.textContent.trim(); }).filter(Boolean));
      for (const t of textos) { vistos.add(t); if (AJENO.test(t) && !LEGIBLE.test(t)) malos.push(`${lengua} ${sitio}: ${t}`); }
    };
    for (const h of ['autor=li-bai', 'autor=aleksandr-pushkin', 'autor=velimir-jlebnikov', 'autor=hafez', 'autor=vahan-terian', 'autor=ilia-chavchavadze', 'autor=matsuo-basho', 'autor=kim-sowol', 'autor=ghalib', 'poema=zh-li-bai-t75f6444e', 'poema=ru-aleksandr-push-evgenii-onegin']) {
      await p.evaluate((h) => (location.hash = '#' + h), h + '&lengua=' + lengua); await espera(3000);
      for (const [s, sel] of [['etiqueta', '.etiqueta'], ['titulo', '.panel h2'], ['obra', '.obras b'], ['vecino', '.vecinos .t'], ['ciudad', '.ciudades .t'], ['pariente', '.parientes button'], ['muestra', '.muestra span'], ['autor', '.enlace']]) await revisa(s, sel);
    }
    for (const q of ['明月', 'пушкин', 'حافظ']) { await busca(p, q); await revisa('busqueda ' + q, '[role=option] .t'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); }
    await p.evaluate(() => (location.hash = '#creditos')); await espera(900); await revisa('creditos', '.autores li');
    anota(`Ningun nombre ni titulo solo en chino o ruso (${lengua})`, !malos.length && vistos.size > 80, malos.slice(0, 4).join(' / ') || vistos.size + ' textos'); await p.close();
  };

BLOQUES.lengua = async ({ pagina }) => {
  let p = await pagina('#autor=li-bai'), r;
  anota('Biografia antes de la lista, con sus fuentes', await p.evaluate(() => { const b = document.querySelector('.bio'), o = document.querySelector('.obras'); return b?.textContent.length > 300 && !!(b.compareDocumentPosition(o) & 4) && document.querySelectorAll('.fuentes a').length > 0; }));
  await boton(p, 'English'); await cuando(p, () => document.documentElement.lang === 'en' && location.hash.includes('lengua=en') && /born/i.test(document.querySelector('.bio')?.textContent)); await espera(500);
  const en = await p.evaluate(() => [document.documentElement.lang, document.querySelector('.bio').textContent.slice(0, 40), location.hash, document.querySelector('.obras b').textContent]);
  anota('English cambia textos, biografia y enlace', en[0] === 'en' && /born/i.test(en[1]) && en[2].includes('lengua=en'), en.join(' | ')); await aa(p, 'autor en ingles');
  await p.close(); p = await pagina(); anota('La lengua se recuerda', (await p.evaluate(() => document.documentElement.lang)) === 'en');
  // la leyenda tambien dice «Spanish»: el selector se toca por su grupo
  await p.evaluate(() => document.querySelector('.leer-en button').click()); await espera(900); await p.evaluate(() => (location.hash = '#poema=zh-li-bai-t75f6444e')); await cuando(p, () => document.querySelectorAll('.versos .tra').length > 40); await espera(400);
  const filas = () => p.$$eval('.versos li:not(.hueco)', (l) => l.map((x) => [x.querySelector('.tra')?.textContent ?? '', x.querySelector('.src')?.textContent ?? '']));
  let f = await filas(); anota('Se lee en espanol, con el aviso de IA', f.length > 20 && f.every((x) => x[0] && !x[1]) && /hecha con IA/.test(await p.$eval('app-lectura .aviso', (x) => x.textContent)), f[0]?.[0]);
  await boton(p, 'Los dos'); await espera(700); f = await filas(); anota('Los dos textos, verso con verso', f.length > 20 && f.every((x) => x[0] && x[1]), f.length + ' versos');
  await boton(p, 'Pinyin'); await cuando(p, (n) => document.querySelectorAll('.pinyin').length === n, f.length); anota('Pinyin sobre cada verso', (await p.$$('.pinyin')).length === f.length, await p.$eval('.pinyin', (x) => x.textContent).catch(() => ''));
  await p.evaluate(() => (location.hash = '#poema=ru-aleksandr-push-evgenii-onegin')); await cuando(p, () => document.querySelectorAll('.partes button').length > 1); await espera(400);
  await p.evaluate(() => document.querySelector('.partes button:last-child').click()); await espera(600); anota('Parte sin traducir: lo dice y da su resumen', /todavía no tiene traducción/.test(await p.$eval('app-lectura .aviso', (x) => x.textContent)) && !!(await p.$('.argumento')), await p.$eval('app-lectura .aviso', (x) => x.textContent.trim()));
  for (const [que, q, quiere] of [['titulo en ingles', 'jade stairs', /jade/i], ['titulo en espanol', 'escalera de jade', /jade/i], ['verso traducido', 'nace rocío blanco', /jade/i], ['nombre en ingles', 'Khlebnikov', /Jlébnikov/], ['nombre en chino', '李白', /Li Bai/]]) { r = await busca(p, q); anota(`Busca por ${que}`, r.some((x) => quiere.test(x)), r[0]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); }
  await p.evaluate(() => document.querySelector('.leer-en button:last-of-type').click()); await espera(1500); anota('Original: titulo como se escribio, autor legible', await p.evaluate(() => /[а-я]/.test(document.querySelector('.panel h2').textContent) && /Pushkin/.test(document.querySelector('.enlace').textContent)));
  await p.close();
};

BLOQUES.zoom = async ({ pagina }) => {
let p, r;
// (en modo de ciudad: la lectura simple no entra a las ciudades) zoom continuo solo con la rueda: galaxia -> sector -> planeta -> ciudad, y de regreso
p = await pagina(); await p.evaluate(() => localStorage.clear()); await p.close(); p = await pagina();
const nivel = () => p.evaluate(() => (document.querySelector('.lector-ciudad') ? 'ciudad' : /poema=/.test(location.hash) ? 'planeta' : /autor=/.test(location.hash) ? 'sector' : 'galaxia'));
await p.focus('.cielo canvas');
// desde el sector de Dante se acerca al Infierno con el raton encima
await p.evaluate(() => (location.hash = '#autor=dante-alighieri')); await espera(3500);
const camino = [await nivel()];
const caja = () => p.evaluate(() => { const e = [...document.querySelectorAll('.etiqueta')].find((x) => x.textContent.trim() === 'Infierno' && !x.classList.contains('sale') && +getComputedStyle(x).opacity > 0.3); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height]; });
// el nombre va a un lado del planeta: se busca alrededor hasta que la senal diga que el puntero esta sobre el
const donde = async () => {
  const q = await caja(); if (!q) return null; const [x, y, w, h] = q;
  for (const k of [60, 110]) for (const c of [[x + w + k, y + h / 2], [x - k, y + h / 2], [x + w / 2, y - k], [x + w / 2, y + h + k]]) {
    await p.mouse.move(...c); await espera(90); if ((await p.$eval('.senal', (e) => e.textContent).catch(() => '')).includes('Infierno')) return c;
  }
  return null;
};
let sobre = [500, 460];
for (let i = 0; i < 90; i++) {
  const n = await nivel(); if (camino.at(-1) !== n) camino.push(n); if (n === 'ciudad') break;
  if (n === 'sector' && !(i % 6)) sobre = (await donde()) ?? sobre; const c = n === 'sector' ? sobre : [500, 460]; await p.mouse.move(...c); await p.mouse.wheel({ deltaY: -120 }); await espera(110);
}
await espera(2200); for (let i = 0; i < 100; i++) { const n = await nivel(); if (camino.at(-1) !== n) camino.push(n); if (n === 'galaxia') break; if (n === 'ciudad') { await p.focus('.cielo canvas'); await p.keyboard.press('-'); await espera(1500); } else await p.mouse.wheel({ deltaY: 120 }); await espera(110); }
anota('Zoom continuo con la rueda, ida y vuelta', camino.includes('planeta') && camino.includes('ciudad') && camino.at(-1) === 'galaxia', camino.join(' > ')); await p.close();
};

BLOQUES.teclado = async ({ pagina }) => {
let p, r;
// teclado en el lienzo
p = await pagina(); await p.focus('.cielo canvas'); for (let i = 0; i < 14; i++) { await p.keyboard.press('+'); await espera(80); } await espera(900); await p.keyboard.press('Enter'); await espera(1500);
anota('Teclado: + acerca y Enter abre', (await hash(p)).length > 2, await hash(p));
const foco = []; for (let i = 0; i < 9; i++) { await p.keyboard.press('Tab'); foco.push(await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return `${e.tagName}${s.outlineStyle !== 'none' || s.boxShadow !== 'none' || e.closest('.caja:focus-within') || (e.tagName === 'CANVAS' && getComputedStyle(e.parentElement, '::after').content !== 'none') ? '' : '(sin foco visible)'}`; })); }
anota('Tab recorre los controles con foco visible', !foco.some((x) => x.includes('sin foco')), foco.join(' ')); await p.close();
};

BLOQUES.quieto = async ({ pagina }) => {
let p, r;
// movimiento reducido: dos capturas separadas deben ser iguales y el cambio de lugar es inmediato
p = await pagina('', { quieto: true }); await cuando(p, () => document.querySelector('[data-explorar]')); await espera(1200); const c1 = await p.screenshot({ encoding: 'base64' }); await espera(1500); const c2 = await p.screenshot({ encoding: 'base64' });
anota('Movimiento reducido: la galaxia no se mueve sola', c1 === c2, c1 === c2 ? 'capturas identicas' : 'cambian'); await p.close();
};

BLOQUES.celular = async ({ pagina }) => {
let p, r;
p = await pagina('#poema=it-dante-alighier-inferno', { ancho: 390, alto: 844, movil: true }); await espera(1500); await aa(p, 'celular, planeta');
const ancho = await p.evaluate(() => document.documentElement.scrollWidth); anota('Celular sin desborde horizontal', ancho <= 390, ancho + ' px');
const chicos = await p.$$eval('button, a', (l) => l.filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.height < 24 || q.width < 24) && getComputedStyle(x).display !== 'inline' && !x.closest('app-lectura li'); }).map((x) => x.textContent.trim().slice(0, 20) || x.className)); anota('Botones de 24 px o mas', !chicos.length, chicos.slice(0, 5).join(', ')); await p.close();
};

const faltasDeMedida = () => {
  const vis = (e) => { const s = getComputedStyle(e), q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0.1; }, malas = [];
  if (document.documentElement.scrollWidth > innerWidth) malas.push('scroll horizontal');
  const piezas = [...document.querySelectorAll('.marca h1, .marca .bajada, .leer-en, .lupa, .caja, .arriba .boton, .panel, .lector-ciudad, .leyenda, .ayuda, .camino')].filter(vis);
  const q = piezas.map((e) => [e.className || e.tagName, e.getBoundingClientRect(), e]);
  for (const [n, r] of q) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) malas.push('cortado: ' + n);
  for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const [a, A, ea] = q[i], [b, B, eb] = q[j]; if (ea.contains(eb) || eb.contains(ea)) continue; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) malas.push(`encimado: ${a} / ${b}`); }
  const e = [...document.querySelectorAll('.etiqueta')].filter((x) => vis(x) && !x.classList.contains('sale')).map((x) => [x.textContent, x.getBoundingClientRect()]);
  for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) { const A = e[i][1], B = e[j][1]; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 3 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 3) malas.push(`nombres: ${e[i][0]} / ${e[j][0]}`); }
  return malas;
};

// se adapta: nada con scroll horizontal, nada cortado y nada encimado, de telefono chico a pantalla grande
for (const [ancho, alto] of [[320, 568], [360, 640], [390, 844], [412, 915], [600, 960], [768, 1024], [820, 1180], [568, 320], [640, 360], [740, 360], [844, 390], [932, 430], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]])
  for (const [donde, h] of [['galaxia', ''], ['planeta', '#poema=it-dante-alighier-inferno'], ['ciudad', '#poema=it-dante-alighier-inferno&ciudad=1&verso=1']])
    BLOQUES[`${donde}${ancho}x${alto}`] = async ({ pagina }) => {
      const p = await pagina(h, { ancho, alto, movil: ancho < 760 || alto < 500 }); await espera(2500);
      const mal = await p.evaluate(faltasDeMedida);
      anota(`Se adapta a ${ancho}x${alto}, ${donde}`, !mal.length, mal.slice(0, 4).join('; ')); await p.close();
    };

// el visitante agranda la letra al doble (ajuste del navegador o del telefono): crece de verdad y nada se encima
BLOQUES.letra200 = async ({ pagina }) => {
  for (const [ancho, alto] of [[390, 844], [844, 390], [1440, 900]]) for (const [donde, h] of [['galaxia', ''], ['autor', '#autor=hafez'], ['ciudad', '#poema=it-dante-alighier-inferno&ciudad=1&verso=1']]) {
    const p = await pagina(h, { ancho, alto, movil: ancho < 1000, letra: '200%' }); await espera(2500);
    const mal = await p.evaluate(faltasDeMedida), k = await p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize) / 17);
    anota(`Letra al 200 % en ${ancho}x${alto}, ${donde}`, !mal.length && k > 1.9, mal.slice(0, 4).join('; ') || `crece ${k.toFixed(1)}`); await p.close();
  }
};

// sin WebGL queda la pagina completa: lista de autores, biografia, poema, buscador y enlace
BLOQUES.singrafica = async () => {
  const b = await puppeteer.launch({ ...opciones, args: ['--disable-gpu', '--disable-3d-apis', '--hide-scrollbars'] }), pagina = paginaDe(b, '.sin-grafica app-autores');
  for (const [en, op] of [['', {}], [' en celular', { ancho: 390, alto: 844, movil: true }], [' acostado', { ancho: 844, alto: 390, movil: true }]]) {
    const p = await pagina('', op);
    const l = await p.evaluate(() => ({ n: document.querySelectorAll('app-autores li button').length, t: document.querySelector('app-autores').textContent.match(/\d+ autores/)?.[0] ?? '', vacio: !!document.querySelector('.galaxias, .leyenda, .ayuda') }));
    anota('Sin gráfica se ve la lista de autores' + en, l.n > 20 && l.t && !l.vacio, JSON.stringify(l));
    await aa(p, 'la página sin gráfica' + en);
    await p.evaluate(() => document.querySelector('app-autores li button').click()); await cuando(p, () => document.querySelector('.panel .obras button'));
    anota('Sin gráfica abre un autor con sus poemas' + en, await p.evaluate(() => document.querySelectorAll('.panel .obras button').length > 0), await hash(p));
    await p.evaluate(() => document.querySelector('.panel .obras button').click()); await cuando(p, () => document.querySelector('.panel .verso, .panel [data-verso]'));
    const v = await p.evaluate(() => (document.querySelector('.panel app-lectura')?.textContent ?? '').trim().length);
    anota('Sin gráfica se lee un poema' + en, v > 80 && /poema=/.test(await hash(p)), `${v} letras, ${await hash(p)}`); await p.close();
  }
  await b.close();
};

// en un aparato lento la calidad baja sola (grafica por programa y procesador frenado seis veces)
BLOQUES.lento = async () => {
  const b = await puppeteer.launch({ ...opciones, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  for (const g of ['pintada', 'real', 'joya']) {
    const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.evaluateOnNewDocument((g) => localStorage.setItem('galaxia-version', g), g);
    await p.emulateCPUThrottling(6); await p.goto(URL); await p.waitForSelector('.etiqueta', { timeout: 60000 });
    await p.waitForFunction(() => +document.querySelector('[data-calidad]')?.dataset.calidad >= 4, { timeout: 30000 }).catch(() => {});
    const d = await p.evaluate(() => [document.documentElement.dataset.galaxia, document.querySelector('[data-calidad]')?.dataset.calidad]);
    anota(`En un aparato lento la calidad baja sola, galaxia ${g}`, d[0] === g && +d[1] >= 4, d.join(', nivel ')); await c.close();
  }
  await b.close();
};

// zoom de texto al 200 %: la ventana equivale a la mitad de ancho
BLOQUES.zoom200 = async ({ pagina }) => {
  const p = await pagina('#poema=it-dante-alighier-inferno', { ancho: 720, alto: 450 }); await espera(1500);
  const d = await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, !!document.querySelector('.panel')?.getBoundingClientRect().height]);
  anota('Zoom 200 % sin desborde y con lectura a la vista', d[0] && d[1], d.join(' ')); await aa(p, 'zoom 200 %'); await p.close();
};

// conocer autores: sin repetir, encendidos, contados solo en el aparato, y siempre con quien seguir
BLOQUES.conocer = async ({ pagina }) => {
  for (const movil of [false, true]) {
    const en = movil ? ' (celular)' : '', p = await pagina('', movil ? { ancho: 390, alto: 844, movil } : {}), de = () => p.evaluate(() => JSON.parse(localStorage.getItem('caliope-conocidos') ?? '[]'));
    await p.evaluate(() => localStorage.removeItem('caliope-conocidos')); await p.reload({ waitUntil: 'networkidle0' }); await cuando(p, () => document.querySelectorAll('.etiqueta').length > 3);
    const g = await p.evaluate(() => fetch('datos/galaxia.json').then((r) => r.json())), por = new Map(g.autores.map((a) => [a.id, a]));
    const uno = await p.$eval('.cerca button', (x) => x.textContent.trim()).catch(() => ''); await p.reload({ waitUntil: 'networkidle0' }); await cuando(p, () => document.querySelector('.cerca'));
    const dos = await p.$eval('.cerca button', (x) => x.textContent.trim()).catch(() => ''); anota('Cada visita empieza junto a alguien distinto' + en, uno && dos && uno !== dos, `${uno} / ${dos}`);
    const viaje = [];
    for (let k = 0; k < 6; k++) {
      await p.evaluate(() => [...document.querySelectorAll('.arriba .viajar, .panel-barra .nuevo')].find((x) => x.getClientRects().length)?.click());
      await cuando(p, (h) => location.hash !== h && /autor=/.test(location.hash), viaje.length ? '#autor=' + viaje.at(-1) : ''); viaje.push((await hash(p)).split('autor=')[1]); await espera(700);
    }
    const a = viaje.map((id) => por.get(id)); anota('Llévame con alguien nuevo: seis sin repetir, ni dos seguidos de la misma lengua o región' + en, a.every(Boolean) && new Set(viaje).size === 6 && a.every((x, k) => !k || (x.idioma !== a[k - 1].idioma && x.g !== a[k - 1].g)), viaje.join(', '));
    await espera(1700); anota('Los conocidos se guardan solo en el aparato' + en, (await de()).length === 6, (await de()).length);
    const con = g.poemas.find((x) => x.m && x.n < 20 && !viaje.includes(x.a)); await p.evaluate((h) => (location.hash = h), 'poema=' + con.id); await cuando(p, () => document.querySelector('.panel .seguir'));
    const s = await p.evaluate(() => document.querySelector('.panel .seguir')?.innerText ?? ''); anota('Al terminar un poema hay con quien seguir, y por qué' + en, /También nombró .+, en .+, hace unos [\d,]+ años\.|salió al azar/.test(s), s.replace(/\n+/g, ' | '));
    await aa(p, 'poema con sugerencia' + en); await p.evaluate(() => document.querySelector('.panel .seguir button').click()); await cuando(p, (h) => !location.hash.includes(h), con.id); await espera(1200);
    const h = (await hash(p)).split('poema=')[1], q = g.poemas.find((x) => x.id === h);
    anota('La sugerencia abre el poema de alguien no visto' + en, q && ![...viaje, con.a].includes(q.a), h);
    await p.evaluate(() => (location.hash = '')); await espera(1500); await boton(p, 'Autores'); await cuando(p, () => document.querySelector('app-autores .conocidos'));
    const t = await p.$eval('app-autores .conocidos', (x) => x.textContent).catch(() => ''); anota('La lista de autores dice a cuántos se ha conocido' + en, /Has conocido a 8 de \d+/.test(t), t);
    await boton(p, 'Lugar'); await espera(200); const r = await p.$$eval('.regiones button', (l) => l.map((x) => x.textContent.trim())); await p.evaluate(() => [...document.querySelectorAll('.regiones button')].find((x) => /África/.test(x.textContent))?.click()); await espera(300);
    const n = await p.$$eval('app-autores details li', (l) => l.length); anota('Se elige una región y dice cuántos hay' + en, r.length === 6 && n === g.autores.filter((x) => x.g === 'af').length, r.join(', ')); await aa(p, 'autores por región' + en);
    await boton(p, 'Borrarla'); await espera(400); anota('La lista de conocidos se puede borrar' + en, !(await de()).length && !(await p.$('app-autores .conocidos')), ''); await p.close();
  }
};

const LARGOS = ['zoom', 'nombres-es', 'nombres-en', 'lengua', 'camino', 'buscar', 'ciudad'], pedidos = process.argv.slice(2), cola = [...LARGOS, ...Object.keys(BLOQUES).filter((k) => !LARGOS.includes(k))].filter((k) => !pedidos.length || pedidos.includes(k)), T0 = Date.now();
// CARRILES=2 si la maquina anda corta de memoria
await Promise.all(Array.from({ length: +(process.env.CARRILES ?? 4) }, async () => {
  for (let k; (k = cola.shift()); ) {
    const b = await puppeteer.launch(opciones);
    await b.defaultBrowserContext().overridePermissions(URL.slice(0, -1), ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
    try { await BLOQUES[k]({ pagina: paginaDe(b) }); } catch (e) { anota(`Bloque ${k} termina`, false, e.message); }
    await b.close().catch(() => {});
  }
}));
anota('Sin peticiones fuera del sitio', !externas.size, [...externas].join(' ')); anota('Sin errores en consola', !errores.length, [...new Set(errores)].slice(0, 3).join(' / '));
if (!pedidos.length) writeFileSync('revision/PRUEBAS.json', JSON.stringify({ fecha: new Date().toISOString(), resultados: res }, null, 1));
console.log(`${res.filter((x) => x.ok).length} de ${res.length} bien, ${Math.round((Date.now() - T0) / 1000)} s`);
