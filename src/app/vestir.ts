import { culturaDe, raizDe } from '../motor/culturas';
import type { Autor, Estilo, Poema } from '../motor/tipos';
import { otroCuadro } from './porTandas';

/**
 * Viste la pagina con el estilo de la epoca del autor. Cada hoja se baja la primera vez que hace falta;
 * mientras llega, el panel espera escondido para que nadie lo vea cambiar de ropa.
 */
const hojas = new Map<Estilo, Promise<void>>();
function traer(e: Estilo): Promise<void> {
  let p = hojas.get(e);
  if (!p) {
    p = new Promise((listo) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = `estilos/${e}.css`;
      l.onload = () => listo();
      l.onerror = () => { hojas.delete(e); l.remove(); listo(); }; // sin hoja, la pagina neutra sigue sirviendo
      document.head.append(l);
    });
    hojas.set(e, p);
  }
  return p;
}

let cenefa: HTMLStyleElement | undefined;
/** La cenefa del autor: la misma tira en laton, vidrio o tinta, segun la hoja. Brasil comparte las olas de Portugal. */
function ponerCultura(raiz: HTMLElement, a: Autor) {
  const c = raizDe(culturaDe({ l: a.idioma } as Poema, a));
  raiz.dataset['cultura'] = c;
  // Asia oriental no tiene cenefa: mascara vacia, porque con «none» se ve la barra entera
  // en su propia regla y no en html: una variable en la raiz recalcula la pagina entera
  cenefa ??= document.head.appendChild(document.createElement('style'));
  cenefa.textContent = `.panel { --cenefa: ${c === 'zh' ? 'linear-gradient(#0000, #0000)' : `url("${new URL(`estilos/cenefa-${c}.svg`, document.baseURI).href}")`} }`;
}

let turno = 0, desvestir = 0;
const neutra = (raiz: HTMLElement) => { delete raiz.dataset['estilo']; delete raiz.dataset['cultura']; };
/**
 * Cambiar de estilo recalcula la pagina entera: no puede caer en el mismo cuadro en que se arma el panel ni a medio viaje.
 * Al volver a la galaxia se conserva lo puesto hasta que la camara llega.
 */
export function vestir(a: Autor | null) {
  const raiz = document.documentElement, mio = ++turno;
  clearTimeout(desvestir);
  if (!a) { raiz.classList.remove('vistiendo'); if (raiz.dataset['estilo']) desvestir = window.setTimeout(() => neutra(raiz), 3200); return; }
  const poner = () => { if (mio !== turno) return; raiz.dataset['estilo'] = a.e; ponerCultura(raiz, a); raiz.classList.remove('vistiendo'); };
  if (raiz.dataset['estilo'] === a.e) return poner();
  raiz.classList.add('vistiendo');
  // con la red caida o lenta no se deja a nadie sin panel
  Promise.race([traer(a.e), new Promise((r) => setTimeout(r, 900))]).then(otroCuadro).then(poner);
}
