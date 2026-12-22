// Pruebas de uso en Edge real: busqueda, camino de luz, enlace, teclado, zoom continuo, movimiento reducido, lang, AA y peticiones externas.
// Cada bloque es independiente y corre en su propio navegador, seis a la vez. Requiere el sitio servido: node herramientas/servir.mjs
// Uso: node herramientas/pruebas.mjs [bloque...]  -> revision/PRUEBAS.json (solo si corren todos)
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
const URL = 'http://127.0.0.1:4310/';
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const opciones = { executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] };
const res = [], externas = new Set(), errores = [];
const anota = (prueba, ok, dato = '') => { res.push({ prueba, ok: !!ok, dato: String(dato) }); console.log(ok ? 'BIEN' : 'MAL ', prueba, '|', dato); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const paginaDe = (b) => async function pagina(hash = '', { ancho = 1440, alto = 900, movil = false, quieto = false } = {}) {
  const p = await b.newPage();
  await p.setViewport({ width: ancho, height: alto, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil });
  if (quieto) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('request', (r) => { if (!r.url().startsWith(URL) && !/^(data|blob):/.test(r.url())) externas.add(r.url()); });
  p.on('response', (r) => r.status() >= 400 && errores.push(r.status() + ' ' + r.url()));
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await p.goto(URL + hash, { waitUntil: 'networkidle0' });
  await p.waitForSelector('.etiqueta', { timeout: 15000 });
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

BLOQUES.buscar = async ({ pagina }) => {
let p, r;
p = await pagina();
await aa(p, 'galaxia');
r = await busca(p, 'purgatorio'); anota('Busca por titulo', r.some((x) => /Purgatorio/.test(x)), r[0]);
await p.keyboard.press('Enter'); await p.waitForFunction(() => location.hash.includes('poema='), { timeout: 10000 }).catch(() => {}); await espera(600); anota('Enter abre el resultado', /poema=it-dante/.test(await hash(p)), await hash(p));
await p.keyboard.press('Escape'); await espera(400); const h1 = await hash(p);
await p.keyboard.press('Escape'); await espera(400); const h2 = await hash(p);
anota('Escape sube de nivel: planeta, sector, galaxia', /autor=/.test(h1) && !h2.replace('#', ''), `${h1} -> "${h2}"`);
r = await busca(p, 'blake'); anota('Busca por autor', /William Blake/.test(r[0]), r[0]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
r = await busca(p, 'mezzo del cammin'); anota('Busca una frase en los versos', r.length > 0, r[0]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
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
r = await busca(p, 'Paradise Lost'); await p.keyboard.press('Enter'); await espera(3000);
let pasos = await p.$$eval('.camino li .t', (l) => l.map((x) => `${x.textContent} (${x.lang})`));
anota('Camino de luz entre dos idiomas', pasos.length > 1 && new Set(pasos.map((x) => x.slice(-4))).size > 1, pasos.join(' > '));
await p.evaluate(() => [...document.querySelectorAll('.camino button')].find((x) => x.textContent.trim() === 'Compartir').click()); await espera(500);
await p.bringToFront(); const enlace = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '') || (await p.evaluate(() => location.href));
anota('Compartir copia un enlace con #', enlace.includes('camino=') && /Enlace copiado/.test(await p.$$eval('[role=status]', (l) => l.map((x) => x.textContent).join(' '))), decodeURIComponent(enlace));
await aa(p, 'camino de luz');
const p2 = await pagina('#' + (enlace.split('#')[1] ?? ''));
await espera(2000); const pasos2 = await p2.$$eval('.camino li .t', (l) => l.length); anota('El enlace vuelve a abrir el mismo camino', pasos2 === pasos.length, `${pasos2} poemas`); await p2.close(); await p.close();
};

BLOQUES.ciudad = async ({ pagina }) => {
let p, r;
// ciudad con teclado, lang por verso
p = await pagina('#poema=ru-aleksandr-push-evgenii-onegin&ciudad=1&verso=1'); await espera(3000); await aa(p, 'ciudad');
const v1 = await p.$eval('.lc-verso', (x) => [x.lang, x.textContent]); await p.keyboard.press('ArrowRight'); await espera(500);
const v2 = await p.$eval('.lc-verso', (x) => [x.lang, x.textContent]); anota('Flechas cambian el verso en la ciudad; lang del verso', v1[1] !== v2[1] && v2[0] === 'ru', `${v1[1]} -> ${v2[1]} [${v2[0]}]`);
await p.keyboard.press('Escape'); await espera(1200); anota('Escape sale de la ciudad', !(await p.$('.lector-ciudad')), await hash(p));
await boton(p, 'Lectura simple'); await espera(500); await aa(p, 'lectura simple');
const lang = await p.$$eval('app-lectura [lang]', (l) => [...new Set(l.map((x) => x.lang))].join(',')); anota('lang en la lectura', lang.includes('ru'), lang); await p.close();
};

BLOQUES.creditos = async ({ pagina }) => {
let p, r;
p = await pagina('#creditos'); if (!(await p.$('app-creditos'))) await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Créditos').click());
await espera(700); await aa(p, 'creditos'); await p.close();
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
const caja = () => p.evaluate(() => { const e = [...document.querySelectorAll('.etiqueta')].find((x) => x.textContent.trim() === 'Inferno' && !x.classList.contains('sale') && +getComputedStyle(x).opacity > 0.3); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height]; });
// el nombre va a un lado del planeta: se busca alrededor hasta que la senal diga que el puntero esta sobre el
const donde = async () => {
  const q = await caja(); if (!q) return null; const [x, y, w, h] = q;
  for (const k of [60, 110]) for (const c of [[x + w + k, y + h / 2], [x - k, y + h / 2], [x + w / 2, y - k], [x + w / 2, y + h + k]]) {
    await p.mouse.move(...c); await espera(90); if ((await p.$eval('.senal', (e) => e.textContent).catch(() => '')).includes('Inferno')) return c;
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
p = await pagina('', { quieto: true }); await espera(800); const c1 = await p.screenshot({ encoding: 'base64' }); await espera(1500); const c2 = await p.screenshot({ encoding: 'base64' });
anota('Movimiento reducido: la galaxia no se mueve sola', c1 === c2, c1 === c2 ? 'capturas identicas' : 'cambian'); await p.close();
};

BLOQUES.celular = async ({ pagina }) => {
let p, r;
p = await pagina('#poema=it-dante-alighier-inferno', { ancho: 390, alto: 844, movil: true }); await espera(1500); await aa(p, 'celular, planeta');
const ancho = await p.evaluate(() => document.documentElement.scrollWidth); anota('Celular sin desborde horizontal', ancho <= 390, ancho + ' px');
const chicos = await p.$$eval('button, a', (l) => l.filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.height < 24 || q.width < 24) && getComputedStyle(x).display !== 'inline' && !x.closest('app-lectura li'); }).map((x) => x.textContent.trim().slice(0, 20) || x.className)); anota('Botones de 24 px o mas', !chicos.length, chicos.slice(0, 5).join(', ')); await p.close();
};

// se adapta: nada con scroll horizontal, nada cortado y nada encimado, de telefono chico a pantalla grande
for (const [ancho, alto] of [[360, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]])
  for (const [donde, h] of [['galaxia', ''], ['planeta', '#poema=it-dante-alighier-inferno'], ['ciudad', '#poema=it-dante-alighier-inferno&ciudad=1&verso=1']])
    BLOQUES[`${donde}${ancho}`] = async ({ pagina }) => {
      const p = await pagina(h, { ancho, alto, movil: ancho < 760 }); await espera(2500);
      const mal = await p.evaluate(() => {
        const vis = (e) => { const s = getComputedStyle(e), q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0.1; }, malas = [];
        if (document.documentElement.scrollWidth > innerWidth) malas.push('scroll horizontal');
        const piezas = [...document.querySelectorAll('.marca h1, .marca .bajada, .caja, .arriba .boton, .panel, .lector-ciudad, .leyenda, .camino')].filter(vis);
        const q = piezas.map((e) => [e.className || e.tagName, e.getBoundingClientRect(), e]);
        for (const [n, r] of q) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) malas.push('cortado: ' + n);
        for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const [a, A, ea] = q[i], [b, B, eb] = q[j]; if (ea.contains(eb) || eb.contains(ea)) continue; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) malas.push(`encimado: ${a} / ${b}`); }
        const e = [...document.querySelectorAll('.etiqueta')].filter((x) => vis(x) && !x.classList.contains('sale')).map((x) => [x.textContent, x.getBoundingClientRect()]);
        for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) { const A = e[i][1], B = e[j][1]; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 3 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 3) malas.push(`nombres: ${e[i][0]} / ${e[j][0]}`); }
        return malas;
      });
      anota(`Se adapta a ${ancho} px, ${donde}`, !mal.length, mal.slice(0, 4).join('; ')); await p.close();
    };

// zoom de texto al 200 %: la ventana equivale a la mitad de ancho
BLOQUES.zoom200 = async ({ pagina }) => {
  const p = await pagina('#poema=it-dante-alighier-inferno', { ancho: 720, alto: 450 }); await espera(1500);
  const d = await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, !!document.querySelector('.panel')?.getBoundingClientRect().height]);
  anota('Zoom 200 % sin desborde y con lectura a la vista', d[0] && d[1], d.join(' ')); await aa(p, 'zoom 200 %'); await p.close();
};

const LARGOS = ['zoom', 'camino', 'buscar', 'ciudad'], pedidos = process.argv.slice(2), cola = [...LARGOS, ...Object.keys(BLOQUES).filter((k) => !LARGOS.includes(k))].filter((k) => !pedidos.length || pedidos.includes(k)), T0 = Date.now();
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let k; (k = cola.shift()); ) {
    const b = await puppeteer.launch(opciones);
    await b.defaultBrowserContext().overridePermissions('http://127.0.0.1:4310', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
    try { await BLOQUES[k]({ pagina: paginaDe(b) }); } catch (e) { anota(`Bloque ${k} termina`, false, e.message); }
    await b.close();
  }
}));
anota('Sin peticiones fuera del sitio', !externas.size, [...externas].join(' ')); anota('Sin errores en consola', !errores.length, [...new Set(errores)].slice(0, 3).join(' / '));
if (!pedidos.length) writeFileSync('revision/PRUEBAS.json', JSON.stringify({ fecha: new Date().toISOString(), resultados: res }, null, 1));
console.log(`${res.filter((x) => x.ok).length} de ${res.length} bien, ${Math.round((Date.now() - T0) / 1000)} s`);
