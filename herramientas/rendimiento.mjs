// Mide cuadros por segundo, tareas largas y LCP en los cuatro niveles
// (galaxia, sector, planeta, ciudad), en escritorio y en celular con el procesador 4x mas lento.
// Requiere el sitio construido y servido: npx ng build && node herramientas/servir.mjs
// Repite tres rondas y se queda con la mediana; antes de cada una espera a que el equipo este en calma
// y anota cuanto procesador usan los demas programas (con el equipo ocupado las cifras no valen).
// Uso: node herramientas/rendimiento.mjs [url] [escritorio|celular] [rondas]   -> revision/RENDIMIENTO.json solo si corre completo
// Una ronda tarda unos 40 s; los dos equipos no se miden a la vez porque se estorbarian.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';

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
const EQUIPO = process.argv[3], EQUIPOS = [
  { nombre: 'escritorio', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, cpu: 1 },
  { nombre: 'celular-cpu4x', viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 4 },
].filter((e) => !EQUIPO || e.nombre.startsWith(EQUIPO));
const RONDAS = +(process.argv[4] ?? 3);
const reloj = () => cpus().reduce((s, c) => { const t = c.times, x = t.user + t.nice + t.sys + t.irq; return [s[0] + x, s[1] + x + t.idle]; }, [0, 0]);
async function carga(ms = 1500) { const a = reloj(); await new Promise((r) => setTimeout(r, ms)); const b = reloj(); return Math.round((100 * (b[0] - a[0])) / (b[1] - a[1])); }
async function calma(tope = 25, espera = 45000) { const t0 = Date.now(); let c = await carga(); while (c > tope && Date.now() - t0 < espera) c = await carga(); return c; }
const resultado = { url: URL, fecha: new Date().toISOString(), gpu: '', medidas: [] };
{
  for (const eq of EQUIPOS) for (let ronda = 1; ronda <= RONDAS; ronda++) {
    const antes = await calma();
    const p = await navegador.newPage();
    await p.setViewport(eq.viewport);
    const cdp = await p.createCDPSession();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: eq.cpu });
    await p.evaluateOnNewDocument(() => {
      localStorage.setItem('galaxia-ayuda-vista', '1');
      window.__largas = [];
      window.__inicio = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__largas.push(e.duration); window.__inicio.push([Math.round(e.startTime), Math.round(e.duration)]); })).observe({ type: 'longtask', buffered: true });
      window.__lcp = 0;
      new PerformanceObserver((l) => { const e = l.getEntries(); window.__lcp = e[e.length - 1].startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await p.goto(URL, { waitUntil: 'networkidle0' });
    await p.waitForSelector('.etiqueta', { timeout: 60000 });
    await new Promise((r) => setTimeout(r, 3000)); // deja que se precompilen los sombreadores de planetas
    if (!resultado.gpu) resultado.gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'desconocida'; });
    resultado.arranques = [...(resultado.arranques ?? []), { equipo: eq.nombre, ronda, carga: antes, largas: await p.evaluate(() => window.__inicio) }];
    const lcp = await p.evaluate(() => window.__lcp);
    for (const [escena, hash] of ESCENAS) {
      await p.evaluate((h) => { location.hash = h; }, hash);
      await new Promise((r) => setTimeout(r, 2400));
      await p.evaluate(() => { window.__largas = []; });
      const m = await p.evaluate(async (zoom) => {
        // durante la medida se acerca y aleja con la rueda (en la ciudad avanza versos, uno cada 700 ms)
        const cielo = document.querySelector('.cielo canvas');
        const r = cielo.getBoundingClientRect();
        const ruedas = setInterval(() => cielo.dispatchEvent(new WheelEvent('wheel', { deltaY: zoom ? -60 : 60, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true })), 120);
        let n = 0, peor = 0;
        const t0 = performance.now();
        let u = t0;
        const cuadros = [];
        await new Promise((ok) => { const f = (t) => { n++; cuadros.push(t - u); peor = Math.max(peor, t - u); u = t; if (t - t0 < 2200) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
        clearInterval(ruedas);
        cuadros.sort((a, b) => a - b);
        return { fps: +((n * 1000) / (performance.now() - t0)).toFixed(1), p95ms: +cuadros[Math.floor(cuadros.length * 0.95)].toFixed(1), peorMs: +peor.toFixed(1), largas: window.__largas.length, largaMax: +Math.max(0, ...window.__largas).toFixed(0) };
      }, escena !== 'ciudad');
      resultado.medidas.push({ equipo: eq.nombre, ronda, carga: antes, escena, ...m, lcpMs: +lcp.toFixed(0) });
    }
    // viaje continuo: de la galaxia a un planeta y de vuelta, con clics de verdad en los enlaces
    await p.evaluate(() => { location.hash = ''; });
    await new Promise((r) => setTimeout(r, 2600));
    const viaje = await p.evaluate(async () => {
      window.__largas = [];
      const cuadros = []; let u = performance.now(); const t0 = u; let vivo = true;
      requestAnimationFrame(function f(t) { cuadros.push(t - u); u = t; if (vivo) requestAnimationFrame(f); });
      for (const h of ['#autor=dante-alighieri', '#poema=it-dante-alighier-inferno', '#poema=it-dante-alighier-inferno&ciudad=2&verso=1', '#poema=it-dante-alighier-inferno', '']) { location.hash = h; await new Promise((r) => setTimeout(r, 2600)); }
      vivo = false; cuadros.shift(); cuadros.sort((a, b) => a - b);
      return { fps: +((cuadros.length * 1000) / (performance.now() - t0)).toFixed(1), p95ms: +cuadros[Math.floor(cuadros.length * 0.95)].toFixed(1), peorMs: +cuadros[cuadros.length - 1].toFixed(1), largas: window.__largas.length, largaMax: +Math.max(0, ...window.__largas).toFixed(0) };
    });
    resultado.medidas.push({ equipo: eq.nombre, ronda, carga: antes, escena: 'viaje', ...viaje, lcpMs: +lcp.toFixed(0) });
    await p.close();
  }
}
await navegador.close();
const mediana = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
resultado.resumen = EQUIPOS.flatMap((eq) => ['galaxia', 'sector', 'planeta', 'ciudad', 'viaje'].map((escena) => {
  const r = resultado.medidas.filter((m) => m.equipo === eq.nombre && m.escena === escena), de = (k) => mediana(r.map((m) => m[k]));
  return { equipo: eq.nombre, escena, fps: de('fps'), p95ms: de('p95ms'), peorMs: de('peorMs'), largas: de('largas'), largaMax: de('largaMax'), lcpMs: de('lcpMs'), cargas: r.map((m) => m.carga).join('/') };
}));
console.table(resultado.resumen);
if (!EQUIPO && RONDAS >= 3) writeFileSync('revision/RENDIMIENTO.json', JSON.stringify(resultado, null, 1));
console.log('GPU:', resultado.gpu);
