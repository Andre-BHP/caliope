// Capturas de los cuatro niveles (galaxia, sector, planeta, ciudad) en escritorio y celular, con Edge del sistema.
// Requiere el sitio construido y servido: npx ng build && node herramientas/servir.mjs
// Uso: node herramientas/capturas.mjs [nivel...] [--salida carpeta] [--hash "#poema=..."] [--sufijo nombre] [--solo escritorio|celular]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const args = process.argv.slice(2);
const opcion = (n, def) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : def; };
const salida = opcion('--salida', 'revision/nebulosa'), hash = opcion('--hash', null), sufijo = opcion('--sufijo', 'vista'), solo = opcion('--solo', '');
const NIVELES = {
  galaxia: '', sector: '#autor=dante-alighieri', planeta: '#poema=it-dante-alighier-inferno', ciudad: '#poema=it-dante-alighier-inferno&ciudad=1&verso=1',
};
const vistas = hash !== null ? [[sufijo, hash]] : Object.entries(NIVELES).filter(([k]) => !args.length || args.includes(k));
mkdirSync(salida, { recursive: true });
const tams = [
  { nombre: '1440x900', tipo: 'escritorio', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 } },
  { nombre: '390x844', tipo: 'celular', viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
].filter((t) => !solo || t.tipo === solo);
// tres a la vez
const cola = vistas.flatMap(([nivel, h]) => tams.map((t) => [nivel, h, t]));
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let x; (x = cola.shift()); ) {
    const [nivel, h, t] = x;
    const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] }); // uno por captura: una pestana de fondo se pausa
    const p = await b.newPage();
    await p.setViewport(t.viewport);
    p.on('pageerror', (e) => console.error(nivel, t.nombre, e.message));
    p.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.error(nivel, t.nombre, m.text()));
    await p.evaluateOnNewDocument(() => localStorage.setItem('galaxia-ayuda-vista', '1'));
    await p.goto(`http://127.0.0.1:4310/${h}`, { waitUntil: 'networkidle0' });
    await p.waitForSelector('.etiqueta', { timeout: 30000 });
    if (h) await p.waitForSelector(h.includes('ciudad=') ? '.lector-ciudad' : h.includes('camino=') ? '.camino' : '.panel', { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1500));
    if (h) await p.waitForSelector('[data-planetas=listos]', { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 5000)); // viaje, transicion y verso terminados
    const archivo = `${salida}/${nivel}-${t.nombre}.png`;
    await p.screenshot({ path: archivo });
    console.log(archivo);
    await b.close();
  }
}));
