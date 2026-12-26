// Tareas de mas de 50 ms en celular (procesador 4x mas lento) al arrancar, abrir un autor, un poema y una poblacion.
// Compara sitios alternando corridas. Uso: node herramientas/tareas.mjs <vueltas> <url> [otra url]
import puppeteer from 'puppeteer-core';
const [vueltas, ...sitios] = process.argv.slice(2), espera = (ms) => new Promise((r) => setTimeout(r, ms)), T = {};
const PASOS = [['autor', '#autor=charles-baudelaire', 4000], ['poema', '#poema=it-dante-alighier-inferno', 4500], ['ciudad', '#poema=it-dante-alighier-inferno&ciudad=1&verso=1', 4500]];
for (let v = 0; v < +vueltas; v++) for (const s of v % 2 ? [...sitios].reverse() : sitios) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await p.emulateCPUThrottling(4);
  await p.evaluateOnNewDocument(() => { localStorage.setItem('galaxia-ayuda-vista', '1'); window.__l = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__l.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); });
  await p.goto(s, { waitUntil: 'load' }); await p.waitForSelector('.etiqueta', { timeout: 60000 }); await espera(7000);
  const anota = async (n) => { ((T[s] ??= {})[n] ??= []).push(await p.evaluate(() => window.__l.splice(0))); };
  await anota('arranque');
  for (const [n, h, ms] of PASOS) { await p.evaluate((h) => { location.hash = h; }, h); await espera(ms); await anota(n); }
  await b.close();
}
const med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
for (const [s, pasos] of Object.entries(T)) for (const [n, l] of Object.entries(pasos)) { const mayor = l.map((x) => Math.max(0, ...x)); console.log(`${s} ${n}: mayor, mediana ${med(mayor)} (${mayor.join(', ')}); cuantas, mediana ${med(l.map((x) => x.length))}; suma, mediana ${med(l.map((x) => x.reduce((a, c) => a + c, 0)))}`); }
