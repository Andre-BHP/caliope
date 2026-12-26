// Imagen que sale al compartir el enlace (public/compartir.jpg, 1200x630): la galaxia pintada con el logo y el lema. Requiere el sitio servido (PUERTO).
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1200, height: 630 });
await p.goto(`http://127.0.0.1:${process.env.PUERTO ?? 4310}/`); await p.waitForSelector('.etiqueta'); await new Promise((r) => setTimeout(r, 7000));
await p.evaluate((logo) => {
  const css = document.createElement('style');
  css.textContent = `.marca, .arriba, .leyenda, .ayuda, .galaxias, .etiqueta { display: none !important }
  .cartel { position: fixed; z-index: 99; left: 64px; bottom: 52px; color: #f6efe0; font-family: var(--letra-titulo); text-shadow: 0 2px 24px #06050d, 0 0 60px #06050d }
  .cartel b { display: flex; align-items: center; gap: 22px; font: 500 116px/1 var(--letra-titulo); letter-spacing: -0.01em } .cartel b svg { width: 104px; height: 104px }
  .cartel i { display: block; margin-top: 10px; font: italic 500 40px/1.2 var(--letra-texto) }
  body::after { content: ''; position: fixed; inset: 0; z-index: 98; background: linear-gradient(20deg, rgba(6,5,13,.92), rgba(6,5,13,.35) 38%, transparent 58%) }`;
  const d = document.createElement('div'); d.className = 'cartel'; d.innerHTML = `<b>${logo}Calíope</b><i>Una galaxia de poemas</i>`; document.body.append(css, d);
}, readFileSync('public/logo.svg', 'utf8'));
await new Promise((r) => setTimeout(r, 900)); await p.screenshot({ path: 'public/compartir.jpg', type: 'jpeg', quality: 86 }); await b.close();
