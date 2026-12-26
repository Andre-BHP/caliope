/// <reference lib="webworker" />
import { calcularPlano, ESCRITURAS, PedidoPlano } from './plano';
import { Molde, piezasDe } from './urbe';

/** Pedido de una poblacion: sus casas, arboles, gente y plaza. */
export interface PedidoUrbe { urbe: Parameters<typeof piezasDe>; lugar: string }

/** Calcula el plano del verso y levanta la poblacion fuera del hilo de la pagina. Lo que entrega se transfiere, no se copia. */
const lienzo = new OffscreenCanvas(720, 160);
let lista: Promise<unknown> = Promise.resolve();
let carpeta = '';
const bajadas = new Map<string, Promise<unknown>>();
function letraDe(verso: string) {
  const e = ESCRITURAS.find((x) => x.de.test(verso));
  if (!e || !carpeta) return undefined;
  let p = bajadas.get(e.nombre);
  if (!p) {
    const c = new FontFace(e.nombre, `url(${new URL(e.archivo, carpeta).href})`);
    (self as unknown as { fonts?: { add(f: FontFace): void } }).fonts?.add(c);
    bajadas.set(e.nombre, (p = c.load().catch(() => null)));
  }
  return p;
}

const CIRILICO = 'U+0301, U+0400-052F, U+2116';

addEventListener('message', async ({ data }: MessageEvent<PedidoPlano | PedidoUrbe | { fuentes: string[] }>) => {
  if ('fuentes' in data) {
    // la letra se carga tambien aqui: un worker no ve las de la pagina
    const caras = data.fuentes.map((u) => new FontFace('Alegreya Sans', `url(${u})`, { weight: '500', ...(u.includes('cyrillic') ? { unicodeRange: CIRILICO } : {}) }));
    for (const c of caras) (self as unknown as { fonts?: { add(f: FontFace): void } }).fonts?.add(c);
    carpeta = data.fuentes[0];
    lista = Promise.all(caras.map((c) => c.load().catch(() => null)));
    return;
  }
  if ('urbe' in data) {
    const p = piezasDe(...data.urbe), de = (m: Molde) => Object.values(m).map(([a]) => a.buffer);
    postMessage({ lugar: data.lugar, piezas: p }, [p.casas.buffer, p.paseo.buffer, ...Object.values(p.matas).map((a) => a.buffer), ...[p.plaza, p.edificio, p.persona, ...Object.values(p.formas)].flatMap(de)] as Transferable[]);
    return;
  }
  await lista;
  await letraDe(data.verso);
  const p = calcularPlano(lienzo, data);
  postMessage(p, [p.edificios.buffer, p.tamanos.buffer, p.gente.buffer, p.mascara.buffer]);
});
