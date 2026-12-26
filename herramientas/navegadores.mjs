// La pagina en Chromium, Firefox y WebKit, y en condiciones dificiles. Uso: PUERTO=4310 PLAYWRIGHT=ruta/a/playwright-core node herramientas/navegadores.mjs [motor...]
// Cada fila: pasa, no pasa o no se pudo probar aqui. Escribe revision/NAVEGADORES.json. Playwright no es dependencia del proyecto: se usa el que haya en la maquina.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core'), U = `http://127.0.0.1:${process.env.PUERTO ?? 4310}/`;
const pedidos = process.argv.slice(2), filas = [], fotos = process.env.FOTOS; if (fotos) mkdirSync(fotos, { recursive: true });
const anota = (motor, caso, r, dato = '') => { filas.push({ motor, caso, r, dato: String(dato).split('\n')[0].slice(0, 120) }); console.log(`${r.toUpperCase().padEnd(8)} ${motor} | ${caso} | ${String(dato).slice(0, 300)}`); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const lanza = {
  chromium: () => pw.chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }),
  firefox: () => pw.firefox.launch({ firefoxUserPrefs: { 'webgl.force-enabled': true } }),
  webkit: () => pw.webkit.launch(),
};
const CASOS = [
  ['celular 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 }],
  ['celular acostado 844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 }],
  ['escritorio 1440x900', { viewport: { width: 1440, height: 900 } }],
  ['movimiento reducido 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' }],
  ['letra al 200 % 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true }, 'letra'],
  ['ahorro de datos 360x740', { viewport: { width: 360, height: 740 }, hasTouch: true }, 'ahorro'],
  ['sin WebGL 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true }, 'singl'],
];
for (const motor of Object.keys(lanza)) {
  if (pedidos.length && !pedidos.includes(motor)) continue;
  let b; try { b = await lanza[motor](); } catch (e) { anota(motor, 'abrir', 'no se pudo', e.message); continue; }
  for (const [caso, op, extra] of CASOS) {
    const c = await b.newContext(op), p = await c.newPage(), mal = [], pidio = [];
    p.on('pageerror', (e) => mal.push(e.message)); p.on('console', (m) => m.type() === 'error' && mal.push(m.text())); p.on('request', (r) => pidio.push(r.url()));
    if (extra === 'singl') await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    if (extra === 'ahorro') await p.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '3g', addEventListener() {} }, configurable: true }));
    if (extra === 'letra') await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
    try {
      await p.goto(U); await p.waitForSelector('.etiqueta, .sin-grafica app-autores li button', { timeout: 45000 }); await espera(3500);
      const lista = await p.evaluate(() => !!document.querySelector('.sin-grafica'));
      const foto = async (n) => fotos && p.screenshot({ path: `${fotos}/${motor}-${caso.replace(/[ %]+/g, '-')}-${n}.png` });
      await foto('1');
      // galaxia -> autor -> poema -> ciudad -> regreso, con lo que toca una persona
      if (lista) await p.locator('app-autores li button').first().click();
      else { await p.locator('input[role=combobox]').fill('Dante'); await p.locator('[role=option]').first().click(); }
      await p.waitForSelector('.panel', { timeout: 15000 }); await espera(2500); await foto('2');
      if (!lista && /autor=/.test(p.url()) || lista) await p.locator('.panel ol button, .panel li button').first().click();
      await p.waitForFunction(() => /poema=/.test(location.hash), null, { timeout: 15000 }); await espera(2500); await foto('3');
      let ciudad = lista ? 'lista' : 'sin boton'; const entrar = p.locator('.panel button', { hasText: /^\s*Entrar/ });
      if (!lista && await entrar.count()) { await entrar.first().click(); await p.waitForSelector('.lector-ciudad', { timeout: 20000 }); await espera(3000); await foto('4'); ciudad = 'ciudad'; await p.locator('.lector-ciudad button', { hasText: 'Volver al planeta' }).click(); await p.waitForSelector('.panel', { timeout: 15000 }); await espera(1500); }
      const d = await p.evaluate(() => ({ ancho: document.documentElement.scrollWidth <= innerWidth, letras: (document.querySelector('.panel app-lectura')?.textContent ?? '').trim().length, nivel: document.querySelector('[data-calidad]')?.dataset.calidad ?? '-' }));
      for (let i = 0; i < 3 && (await p.locator('.panel').count()); i++) { await p.locator('.panel [aria-label*="errar"], .panel .cerrar').first().click(); await espera(700); }
      const volvio = !(await p.locator('.panel').count()), datos = pidio.some((u) => /explorar/.test(u));
      const falla = [...new Set(mal)].concat(d.ancho ? [] : ['desborda'], d.letras > 60 ? [] : ['sin texto'], volvio ? [] : ['no cierra'], extra === 'ahorro' && datos ? ['bajo explorar.json'] : [], extra === 'singl' && !lista ? ['no puso la lista'] : [], extra !== 'singl' && lista ? ['se quedo sin grafica'] : []);
      anota(motor, caso, falla.length ? 'no pasa' : 'pasa', falla.join(' / ') || `${ciudad}, nivel ${d.nivel}`);
    } catch (e) { anota(motor, caso, 'no pasa', e.message.split('\n').slice(0, 3).join(' ') + ' ' + mal.slice(0, 2).join(' / ')); if (fotos) await p.screenshot({ path: `${fotos}/${motor}-falla-${caso.replace(/[ %]+/g, '-')}.png` }).catch(() => 0); }
    await c.close();
  }
  await b.close();
}
if (!pedidos.length) writeFileSync('revision/NAVEGADORES.json', JSON.stringify({ fecha: new Date().toISOString(), filas }, null, 1));
