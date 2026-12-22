// Mide lo que tarda la pagina en responder a toques y teclas de verdad (INP), con el procesador 4x mas lento.
// Recorre: buscar, abrir un poema, cambiar a lectura simple, volver, entrar a la ciudad, avanzar versos, cerrar.
// Requiere el sitio servido: node herramientas/servir.mjs 4310.   Uso: node herramientas/inp.mjs [url]  -> revision/INP.json
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', URL = process.argv[2] ?? 'http://127.0.0.1:4310/';
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), salida = [];
for (const [equipo, viewport, cpu] of [['celular-cpu4x', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 4], ['escritorio', { width: 1440, height: 900 }, 1]]) {
  const p = await b.newPage();
  await p.setViewport(viewport);
  await (await p.createCDPSession()).send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.evaluateOnNewDocument(() => {
    localStorage.setItem('galaxia-ayuda-vista', '1');
    window.__ev = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) window.__ev.push([e.name, Math.round(e.duration), e.interactionId]); })).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await p.goto(URL, { waitUntil: 'networkidle0' });
  await p.waitForSelector('.etiqueta', { timeout: 60000 });
  await espera(2500);
  const paso = async (nombre, hacer, pausa = 1500) => {
    await p.evaluate(() => { window.__ev = []; });
    await hacer(); await espera(pausa);
    const ev = await p.evaluate(() => window.__ev);
    salida.push({ equipo, paso: nombre, ms: Math.max(0, ...ev.map((e) => e[1])), interacciones: new Set(ev.map((e) => e[2])).size });
  };
  const toca = async (sel, texto) => { const h = await p.evaluateHandle((s, t) => [...document.querySelectorAll(s)].find((x) => x.offsetParent && (!t || x.textContent.includes(t))), sel, texto ?? ''); const e = h.asElement(); if (!e) throw new Error(`no esta ${sel} ${texto ?? ''}`); await (viewport.hasTouch ? e.tap() : e.click()); };
  await paso('abrir buscador', () => toca('app-buscador input'));
  await paso('escribir «luna»', async () => { for (const c of 'luna') { await p.keyboard.type(c); await espera(120); } }, 2500);
  await paso('borrar y escribir «inferno»', async () => { await p.$eval('app-buscador input', (e) => e.select()); for (const c of 'inferno') { await p.keyboard.type(c); await espera(120); } }, 2500);
  await paso('abrir el resultado', () => toca('app-buscador [role=option]', 'Inferno'), 4500);
  await paso('lectura simple', () => toca('button', 'Lectura simple'));
  await paso('parte siguiente', () => toca('button[aria-label="Parte siguiente"]'));
  await paso('ciudad que se reacomoda', () => toca('button', 'Ciudad que se reacomoda'));
  await paso('entrar a la ciudad', () => toca('button', 'Entrar'), 3500);
  for (let i = 1; i <= 3; i++) await paso(`verso siguiente ${i}`, () => toca('button', 'Siguiente verso'));
  await paso('volver al planeta', () => toca('button', 'Volver al planeta'), 3000);
  await paso('cerrar', () => toca('.panel button', '×').catch(() => toca('.panel [aria-label^="Cerrar"]')), 3000);
  await p.close();
}
await b.close();
console.table(salida);
const inp = Object.fromEntries(['celular-cpu4x', 'escritorio'].map((e) => [e, Math.max(...salida.filter((s) => s.equipo === e).map((s) => s.ms))]));
console.log('INP (peor respuesta):', inp);
writeFileSync('revision/INP.json', JSON.stringify({ fecha: new Date().toISOString(), inp, pasos: salida }, null, 1));
