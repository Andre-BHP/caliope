// Junta imagenes en una hoja: node herramientas/hoja.mjs salida.png columnas anchoCelda archivo1.png archivo2.png ...
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const [salida, columnas, ancho, ...archivos] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: columnas * ancho, height: 200 });
await p.setContent(`<style>body{margin:0;background:#06050d;display:grid;grid-template-columns:repeat(${columnas},${ancho}px);align-items:start}img{width:100%;display:block}</style>${archivos.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
await p.screenshot({ path: salida, fullPage: true });
await b.close();
