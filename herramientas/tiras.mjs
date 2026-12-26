// Tiras de cuadros en movimiento: carga desde el cuadro cero, viaje a un planeta, bajada a una poblacion y cambio de verso.
// Uso: node herramientas/tiras.mjs <salida> <puerto> [e|c|ec] [tira...]   Sale una hoja .png por tira, con el milisegundo de cada cuadro.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const [salida, puerto, tipo = 'ec', ...solo] = process.argv.slice(2), URL = `http://127.0.0.1:${puerto}/`;
const T = { e: { n: '1440', v: { width: 1440, height: 900, deviceScaleFactor: 1 }, w: 480 }, c: { n: '390', v: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, w: 230 } };
const TIRAS = {
  carga: { hash: '', desde0: true, dura: 4200 },
  enlace: { hash: '#poema=it-dante-alighier-inferno', desde0: true, dura: 5200 },
  planeta: { hash: '#autor=dante-alighieri', dura: 3200, accion: "location.hash='#poema=it-dante-alighier-purgatorio'" },
  bajada: { hash: '#poema=ru-aleksandr-push-evgenii-onegin', dura: 3400, accion: "location.hash='#poema=ru-aleksandr-push-evgenii-onegin&ciudad=1&verso=1'" },
  verso: { hash: '#poema=es-ramon-lopez-ve-la-suave-patria&ciudad=2&verso=1', dura: 2600, accion: "location.hash='#poema=es-ramon-lopez-ve-la-suave-patria&ciudad=2&verso=2'" },
  subida: { hash: '#poema=es-gustavo-adolfo-rimas&ciudad=53&verso=1', dura: 2600, accion: "[...document.querySelectorAll('button')].find((x)=>x.textContent.trim()==='Volver al planeta').click()" },
};
mkdirSync(salida, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
for (const t of tipo) for (const [n, x] of Object.entries(TIRAS)) {
  if (solo.length && !solo.includes(n)) continue;
  const { v, w, n: ancho } = T[t], p = await b.newPage(), c = await p.createCDPSession(), cuadros = [];
  await p.setViewport(v);
  await p.evaluateOnNewDocument(() => localStorage.setItem('galaxia-ayuda-vista', '1'));
  c.on('Page.screencastFrame', (f) => { cuadros.push([f.metadata.timestamp * 1000, f.data]); c.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  const graba = () => c.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: v.width, maxHeight: v.height, everyNthFrame: 1 });
  let t0 = 0;
  if (x.desde0) { await graba(); t0 = Date.now(); await p.goto(URL + x.hash, { waitUntil: 'commit' }).catch(() => p.goto(URL + x.hash)); }
  else {
    await p.goto(URL + x.hash, { waitUntil: 'networkidle0' });
    await p.waitForSelector('[data-planetas=listos]', { timeout: 40000 }); await new Promise((r) => setTimeout(r, 4500));
    await graba(); await new Promise((r) => setTimeout(r, 300)); t0 = Date.now(); await p.evaluate(x.accion);
  }
  await new Promise((r) => setTimeout(r, x.dura)); await c.send('Page.stopScreencast');
  // doce cuadros repartidos en el tiempo; el hueco mas largo entre dos cuadros delata un tiron
  const u = cuadros.filter(([s]) => s >= t0 - 60), hueco = Math.max(0, ...u.slice(1).map(([s], i) => s - u[i][0]));
  const doce = Array.from({ length: 12 }, (_, k) => u.reduce((a, q) => (Math.abs(q[0] - t0 - (k * x.dura) / 11) < Math.abs(a[0] - t0 - (k * x.dura) / 11) ? q : a), u[0]));
  const h = await b.newPage(); await h.setViewport({ width: w * (t === 'e' ? 4 : 6), height: 400 });
  await h.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${t === 'e' ? 4 : 6},${w}px);font:12px sans-serif;color:#fff}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;left:0;bottom:0;background:#000b;padding:2px 5px}</style>` + doce.map(([s, d]) => `<figure><img src="data:image/jpeg;base64,${d}"><figcaption>${Math.round(s - t0)} ms</figcaption></figure>`).join(''));
  await new Promise((r) => setTimeout(r, 400)); await h.screenshot({ path: `${salida}/${n}-${ancho}.png`, fullPage: true }); await h.close(); await p.close();
  console.log(`${n} ${ancho}: ${u.length} cuadros en ${x.dura} ms, hueco mas largo ${Math.round(hueco)} ms`);
}
await b.close();
