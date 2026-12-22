// Capturas de la galaxia en escritorio (1440x900) y celular (390x844), con Edge del sistema.
// Requiere el sitio construido y servido: python -m http.server 4310 -d dist/galaxia/browser
// Uso: node herramientas/capturas.mjs [estilo...] [--salida carpeta] [--hash "#poema=..."] [--sufijo nombre] [--solo escritorio|celular]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const args = process.argv.slice(2);
const opcion = (n, def) => {
  const i = args.indexOf(n);
  return i >= 0 ? args.splice(i, 2)[1] : def;
};
const salida = opcion('--salida', 'revision/capturas');
const hash = opcion('--hash', '');
const sufijo = opcion('--sufijo', '');
const solo = opcion('--solo', '');
const estilos = args.length ? args : ['nebulosa', 'atlas', 'tipos'];
mkdirSync(salida, { recursive: true });
const navegador = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const tams = [
  { nombre: '1440x900', tipo: 'escritorio', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 } },
  { nombre: '390x844', tipo: 'celular', viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
].filter((t) => !solo || t.tipo === solo);
for (const estilo of estilos) {
  for (const t of tams) {
    const p = await navegador.newPage();
    await p.setViewport(t.viewport);
    p.on('pageerror', (e) => console.error(estilo, t.nombre, e.message));
    p.on('console', (m) => m.type() === 'error' && console.error(estilo, t.nombre, m.text()));
    await p.evaluateOnNewDocument(() => localStorage.setItem('galaxia-ayuda-vista', '1'));
    await p.goto(`http://127.0.0.1:4310/?estilo=${estilo}&quieto=1${hash}`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('.etiqueta', { timeout: 30000 });
    if (hash.includes('poema=') || hash.includes('autor=')) await p.waitForSelector('.panel', { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 2500));
    const archivo = `${salida}/${estilo}${sufijo ? '-' + sufijo : ''}-${t.nombre}.png`;
    await p.screenshot({ path: archivo });
    console.log(archivo);
    await p.close();
  }
}
await navegador.close();
