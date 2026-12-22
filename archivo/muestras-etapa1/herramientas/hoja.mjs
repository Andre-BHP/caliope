// Junta capturas en una hoja de contactos: node herramientas/hoja.mjs carpeta salida.png escena1 escena2 ...
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const [carpeta, salida, ...escenas] = process.argv.slice(2);
const estilos = ['nebulosa', 'atlas', 'tipos'];
const img = (f) => `data:image/png;base64,${readFileSync(`${carpeta}/${f}`).toString('base64')}`;
const filas = estilos.map((e) => `<div class="f">${escenas.map((s) => `<img src="${img(`${e}-${s}-1440x900.png`)}">`).join('')}</div>`).join('');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: 480 * escenas.length, height: 900 });
await p.setContent(`<style>body{margin:0;background:#222}.f{display:flex}img{width:480px;height:300px}</style>${filas}`);
await p.screenshot({ path: salida });
await b.close();
