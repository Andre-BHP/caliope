// Lighthouse contra el sitio servido. Uso: node herramientas/lighthouse.mjs [celular|escritorio] [veces] [url]  -> .cache/lh-*.json
import lighthouse, { desktopConfig } from 'lighthouse';
import puppeteer from 'puppeteer-core';
import { writeFileSync, mkdirSync } from 'node:fs';
const [equipo = 'celular', veces = '1', sitio = 'http://127.0.0.1:4310/'] = process.argv.slice(2), res = [];
mkdirSync('.cache', { recursive: true });
for (let i = 0; i < +veces; i++) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const { lhr } = await lighthouse(sitio, { port: +new URL(b.wsEndpoint()).port, output: 'json', logLevel: 'error' }, equipo === 'escritorio' ? desktopConfig : undefined);
  await b.close();
  const n = (k) => Math.round(lhr.audits[k].numericValue * 1000) / 1000;
  res.push({ equipo, ...Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)])), fcp: n('first-contentful-paint'), lcp: n('largest-contentful-paint'), tbt: n('total-blocking-time'), cls: n('cumulative-layout-shift'), indice: Math.round(lhr.environment.benchmarkIndex) });
  console.log(JSON.stringify(res.at(-1)));
  writeFileSync(`.cache/lh-${equipo}.json`, JSON.stringify(lhr));
  console.log('fallan:', Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 0.9 && !['manual', 'informative', 'notApplicable'].includes(a.scoreDisplayMode)).map((a) => a.id).join(', '));
}
