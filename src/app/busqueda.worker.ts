/// <reference lib="webworker" />
/** Busca una palabra o frase en los versos fuera del hilo de la pagina: el indice pesa varios megas. */
interface Pregunta { urls: string[]; q: string; tope: number }
/** De cada poema: su id, el texto en un solo renglon (para buscar) y el mismo texto con un renglon por verso. */
type Indice = [string, string, string][];
const indices = new Map<string, Promise<Indice>>();
const bajar = (url: string) => {
  if (!indices.has(url)) indices.set(url, fetch(url).then((r) => r.json()).then((d: Record<string, string>) => Object.entries(d).map(([id, t]): Indice[number] => [id, ' ' + t.replaceAll('\n', ' '), t])).catch((e) => { indices.delete(url); throw e; }));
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
    const aguja = (/\p{Script=Han}/u.test(data.q) ? '' : ' ') + data.q, ids: string[] = [], versos: number[] = [];
    for (const lista of listas) for (const [id, texto, renglones] of lista) {
      if (ids.length >= data.tope) break;
      const i = texto.indexOf(aguja);
      if (i < 0 || ids.includes(id)) continue;
      // en que verso empieza: cuantos renglones hay antes
      let n = 0;
      for (let k = renglones.indexOf('\n'); k >= 0 && k < i + aguja.length - data.q.length; k = renglones.indexOf('\n', k + 1)) n++;
      ids.push(id); versos.push(n);
    }
    postMessage({ q: data.q, ids, versos });
  } catch {
    postMessage({ q: data.q, ids: [], versos: [] });
  }
});
