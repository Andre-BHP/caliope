// Servidor local parecido a GitHub Pages: comprime, da 404 de verdad y puede servir bajo una carpeta.
// Uso: node herramientas/servir.mjs [puerto] [carpeta] [/base/]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';
const [puerto = '4310', raiz = 'dist/galaxia/browser', base = '/'] = process.argv.slice(2);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
const guardados = new Map();
createServer(async (q, r) => {
  let ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!ruta.startsWith(base)) { r.writeHead(404).end('404'); return; }
  ruta = ruta.slice(base.length) || 'index.html';
  try {
    const archivo = join(raiz, normalize('/' + ruta)), datos = await readFile(archivo), tipo = TIPOS[extname(archivo)] ?? 'application/octet-stream';
    const comprime = /text|json|svg/.test(tipo) && /gzip/.test(q.headers['accept-encoding'] ?? '');
    const llave = archivo + (await stat(archivo)).mtimeMs;
    if (comprime && !guardados.has(llave)) guardados.set(llave, gzipSync(datos));
    r.writeHead(200, { 'content-type': tipo, 'cache-control': 'max-age=600', ...(comprime ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : {}) });
    r.end(comprime ? guardados.get(llave) : datos);
  } catch { r.writeHead(404).end('404'); }
}).listen(+puerto, '127.0.0.1', () => console.log(`http://127.0.0.1:${puerto}${base}`));
