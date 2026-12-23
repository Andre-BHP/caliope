/// <reference lib="webworker" />
/** Busca una palabra o frase en los versos fuera del hilo de la pagina: el indice pesa varios megas. */
interface Pregunta { urls: string[]; q: string; tope: number }
const indices = new Map<string, Promise<[string, string][]>>();
const bajar = (url: string) => {
  if (!indices.has(url)) indices.set(url, fetch(url).then((r) => r.json()).then((d: Record<string, string>) => Object.entries(d).map(([id, t]): [string, string] => [id, ' ' + t])).catch((e) => { indices.delete(url); throw e; }));
  return indices.get(url)!;
};
let ultima: Pregunta | null = null;

addEventListener('message', async ({ data }: MessageEvent<Pregunta>) => {
  ultima = data;
  try {
    const listas = await Promise.all(data.urls.map(bajar));
    await new Promise((r) => setTimeout(r)); // al teclear rapido llegan varias: solo se contesta la ultima
    if (ultima !== data) return;
    // en letra latina o cirilica, desde el inicio de una palabra; en chino, en cualquier lugar
    const aguja = (/\p{Script=Han}/u.test(data.q) ? '' : ' ') + data.q, ids = new Set<string>();
    for (const lista of listas) for (const [id, texto] of lista) { if (ids.size >= data.tope) break; if (texto.includes(aguja)) ids.add(id); }
    postMessage({ q: data.q, ids: [...ids] });
  } catch {
    postMessage({ q: data.q, ids: [] });
  }
});
