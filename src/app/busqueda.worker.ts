/// <reference lib="webworker" />
/** Busca una palabra o frase en los versos fuera del hilo de la pagina: el indice pesa varios megas. */
interface Pregunta { url: string; q: string; tope: number }
let indice: Promise<[string, string][]> | null = null;
let ultima: Pregunta | null = null;

addEventListener('message', async ({ data }: MessageEvent<Pregunta>) => {
  ultima = data;
  try {
    indice ??= fetch(data.url).then((r) => r.json()).then((d: Record<string, string>) => Object.entries(d).map(([id, t]) => [id, ' ' + t]));
    const lista = await indice;
    await new Promise((r) => setTimeout(r)); // al teclear rapido llegan varias: solo se contesta la ultima
    if (ultima !== data) return;
    // en letra latina o cirilica, desde el inicio de una palabra; en chino, en cualquier lugar
    const aguja = (/\p{Script=Han}/u.test(data.q) ? '' : ' ') + data.q, ids: string[] = [];
    for (const [id, texto] of lista) if (texto.includes(aguja) && ids.push(id) >= data.tope) break;
    postMessage({ q: data.q, ids });
  } catch {
    indice = null;
    postMessage({ q: data.q, ids: [] });
  }
});
