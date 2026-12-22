// Mide cuadros por segundo, tareas largas y LCP en las tres muestras, en los cuatro niveles
// (galaxia, sector, planeta, ciudad), en escritorio y en celular con el procesador 4x mas lento.
// Requiere el sitio construido y servido: npx ng build && python -m http.server 4310 -d dist/galaxia/browser
// Uso: node herramientas/rendimiento.mjs [url]   -> escribe revision/RENDIMIENTO.json
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = process.argv[2] ?? 'http://127.0.0.1:4310/';
const navegador = await puppeteer.launch({
  executablePath: EDGE, headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars'],
});
const ESCENAS = [
  ['galaxia', ''],
  ['sector', '#autor=dante-alighieri'],
  ['planeta', '#poema=it-dante-alighier-inferno'],
  ['ciudad', '#poema=it-dante-alighier-inferno&ciudad=1&verso=1'],
];
const EQUIPOS = [
  { nombre: 'escritorio', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, cpu: 1 },
  { nombre: 'celular-cpu4x', viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 4 },
];
const resultado = { url: URL, fecha: new Date().toISOString(), gpu: '', medidas: [] };
for (const estilo of ['nebulosa', 'atlas', 'tipos']) {
  for (const eq of EQUIPOS) {
    const p = await navegador.newPage();
    await p.setViewport(eq.viewport);
    const cdp = await p.createCDPSession();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: eq.cpu });
    await p.evaluateOnNewDocument(() => {
      localStorage.setItem('galaxia-ayuda-vista', '1');
      window.__largas = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__largas.push(e.duration))).observe({ type: 'longtask', buffered: true });
      window.__lcp = 0;
      new PerformanceObserver((l) => { const e = l.getEntries(); window.__lcp = e[e.length - 1].startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await p.goto(`${URL}?estilo=${estilo}`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('.etiqueta', { timeout: 60000 });
    await new Promise((r) => setTimeout(r, 4500)); // deja que se precompilen los sombreadores de planetas
    if (!resultado.gpu) resultado.gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'desconocida'; });
    const lcp = await p.evaluate(() => window.__lcp);
    for (const [escena, hash] of ESCENAS) {
      await p.evaluate((h) => { location.hash = h; }, hash);
      await new Promise((r) => setTimeout(r, 3200));
      await p.evaluate(() => { window.__largas = []; });
      const m = await p.evaluate(async (zoom) => {
        // durante la medida se acerca y aleja con la rueda (en la ciudad avanza versos)
        const cielo = document.querySelector('.cielo canvas');
        const r = cielo.getBoundingClientRect();
        const ruedas = setInterval(() => cielo.dispatchEvent(new WheelEvent('wheel', { deltaY: zoom ? -60 : 60, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true })), 120);
        let n = 0, peor = 0;
        const t0 = performance.now();
        let u = t0;
        const cuadros = [];
        await new Promise((ok) => { const f = (t) => { n++; cuadros.push(t - u); peor = Math.max(peor, t - u); u = t; if (t - t0 < 3000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
        clearInterval(ruedas);
        cuadros.sort((a, b) => a - b);
        return { fps: +((n * 1000) / (performance.now() - t0)).toFixed(1), p95ms: +cuadros[Math.floor(cuadros.length * 0.95)].toFixed(1), peorMs: +peor.toFixed(1), largas: window.__largas.length, largaMax: +Math.max(0, ...window.__largas).toFixed(0) };
      }, escena !== 'ciudad');
      resultado.medidas.push({ estilo, equipo: eq.nombre, escena, ...m, lcpMs: +lcp.toFixed(0) });
      console.log(estilo, eq.nombre, escena, JSON.stringify(m), 'LCP', lcp.toFixed(0));
    }
    await p.close();
  }
}
await navegador.close();
writeFileSync('revision/RENDIMIENTO.json', JSON.stringify(resultado, null, 1));
console.log('GPU:', resultado.gpu);
