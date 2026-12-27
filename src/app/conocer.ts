import type { Autor, Poema } from '../motor/tipos';

/**
 * A quien se conoce despues. Sin red, sin cuentas y sin nada de la pagina: solo listas, para poder probarlo con
 * mil viajes (herramientas/descubrir.mjs).
 *
 * - Nadie se repite hasta agotar a todos los no vistos; agotados, vuelve quien se vio hace mas tiempo.
 * - Nunca dos seguidos de la misma lengua ni de la misma region, mientras quede con quien cumplirlo.
 * - Las regiones chicas pesan mas de lo que suman, y los poco conocidos pesan el doble. La fama y cuantos poemas hay no cuentan.
 */
type Quien = Pick<Autor, 'id' | 'idioma' | 'g' | 'p'>;

export function siguiente<T extends Quien>(autores: T[], vistos: readonly string[], previo: Quien | null, azar: () => number, distintoDeTodo = false): T | null {
  const ya = new Set(vistos), otros = autores.filter((a) => a.id !== previo?.id);
  let quedan = otros.filter((a) => !ya.has(a.id));
  if (!quedan.length) {
    const orden = new Map(vistos.map((id, k) => [id, k]));
    quedan = [...otros].sort((a, b) => (orden.get(a.id) ?? -1) - (orden.get(b.id) ?? -1)).slice(0, Math.ceil(otros.length / 3));
  }
  const lengua = (a: T) => a.idioma !== previo?.idioma, region = (a: T) => a.g !== previo?.g;
  let c = previo ? quedan.filter((a) => lengua(a) && region(a)) : quedan;
  if (!c.length && distintoDeTodo) return null;
  if (!c.length) c = quedan.filter(region);
  if (!c.length) c = quedan.filter(lengua);
  if (!c.length) c = quedan;
  if (!c.length) return null;
  const faltan = new Map<string, number>(), hay = new Map<string, T[]>();
  for (const a of quedan) faltan.set(a.g, (faltan.get(a.g) ?? 0) + 1);
  for (const a of c) (hay.get(a.g) ?? hay.set(a.g, []).get(a.g)!).push(a);
  // si una region ya suma tanto como todas las demas, le toca: si no, al final quedarian dos suyos seguidos
  const [mayor, n] = [...faltan].sort((x, y) => y[1] - x[1])[0];
  const g = previo && hay.has(mayor) && n * 2 >= quedan.length ? mayor : pesado([...hay.keys()], (r) => Math.sqrt(faltan.get(r)!), azar);
  // lo mismo con la lengua: la que mas falta dentro de la region va saliendo
  return pesado(hay.get(g)!, (a) => (a.p ? 2 : 1), azar);
}

function pesado<X>(lista: X[], peso: (x: X) => number, azar: () => number): X {
  let r = azar() * lista.reduce((s, x) => s + peso(x), 0);
  for (const x of lista) if ((r -= peso(x)) < 0) return x;
  return lista[lista.length - 1];
}

/** Junto a quien se abre la galaxia: alguien poco conocido y no visto, de una region sorteada; sin nadie asi, cualquiera no visto. */
export function alLlegar<T extends Quien>(autores: T[], vistos: readonly string[], azar: () => number): T | null {
  const ya = new Set(vistos), pocos = autores.filter((a) => a.p && !ya.has(a.id));
  return siguiente(pocos.length ? pocos : autores, vistos, null, azar);
}

/** Lo que nombran los poemas, en el orden de herramientas/motivos.py. */
export const MOTIVOS: [string, string][] = [['el mar', 'the sea'], ['la luna', 'the moon'], ['las estrellas', 'the stars'], ['el sol', 'the sun'], ['la nieve', 'the snow'], ['el viento', 'the wind'], ['el fuego', 'fire'], ['las flores', 'flowers'], ['la lluvia', 'the rain'], ['el vino', 'wine']];

export interface Sugerido<T> { autor: T; poema: Poema; motivo: number | null }

/** Al terminar un poema: alguien no visto, de otra lengua y otra region, que nombre lo mismo. Si no hay, alguien al azar, y se dice. */
export function alTerminar<T extends Quien>(poema: Poema, autores: T[], poemas: Poema[], vistos: readonly string[], previo: Quien, azar: () => number): Sugerido<T> | null {
  const suyos = (id: string, k: number | null) => poemas.filter((p) => p.a === id && (k === null || p.m?.includes(String(k)))), ya = new Set(vistos);
  // en desorden: si no, las flores, que son lo que mas se nombra, llevarian siempre a mas flores
  for (const k of [...(poema.m ?? '')].map(Number).map((k) => ({ k, s: azar() })).sort((x, y) => x.s - y.s).map((x) => x.k)) {
    const quienes = new Set(poemas.filter((p) => p.m?.includes(String(k)) && !ya.has(p.a)).map((p) => p.a));
    const a = siguiente(autores.filter((x) => quienes.has(x.id)), vistos, previo, azar, true);
    if (a) { const s = suyos(a.id, k); return { autor: a, poema: s[Math.floor(azar() * s.length)], motivo: k }; }
  }
  const a = siguiente(autores, vistos, previo, azar), s = a && suyos(a.id, null);
  return a && s!.length ? { autor: a, poema: s![Math.floor(azar() * s!.length)], motivo: null } : null;
}

/** «hace unos 800 años», contado desde su muerte: de diez en diez hasta 200, de cincuenta en cincuenta despues. */
export function haceCuanto(muerte: number, hoy = new Date().getFullYear()): number {
  const n = hoy - muerte, paso = n < 200 ? 10 : n < 1000 ? 50 : 100;
  return Math.round(n / paso) * paso;
}
