import { DestroyRef, effect, inject, signal, Signal } from '@angular/core';

/**
 * Cuantos elementos de una lista larga dibujar: empieza con los que caben en la pantalla y suma
 * otros en cada cuadro hasta tenerlos todos. Asi abrir un poema no detiene la animacion.
 * Vuelve a empezar cuando cambia lo que devuelve `clave`.
 */
export function porTandas(clave: () => unknown, total: () => number, primeros: number, tanda: number): Signal<number> {
  const n = signal(primeros);
  let cuadro = 0;
  let reloj = 0;
  const soltar = () => { cancelAnimationFrame(cuadro); clearTimeout(reloj); };
  effect(() => {
    clave();
    const fin = total();
    soltar();
    n.set(primeros);
    const mas = () => {
      n.update((x) => x + tanda);
      if (n() < fin) cuadro = requestAnimationFrame(mas);
    };
    // el resto espera a que la camara haya hecho lo mas del viaje
    if (primeros < fin) reloj = window.setTimeout(() => (cuadro = requestAnimationFrame(mas)), 700);
  });
  inject(DestroyRef).onDestroy(soltar);
  return n;
}

/** Un cuadro de respiro; con la pestana oculta no hay cuadros y basta el reloj. */
export const otroCuadro = () => new Promise<void>((r) => {
  const fin = () => { clearTimeout(t); cancelAnimationFrame(c); r(); }, c = requestAnimationFrame(() => setTimeout(fin)), t = setTimeout(fin, 80);
});

/** Etapa en que va lo que se arma de arriba abajo: 0, 1, 2... una por cuadro, y otra vez desde 0 al cambiar `clave`. */
export function porEtapas(clave: () => unknown, ultima: number): Signal<number> {
  const n = signal(0);
  let vuelta = 0;
  effect(() => {
    clave();
    const v = ++vuelta;
    n.set(0);
    (async () => { for (let i = 1; i <= ultima; i++) { await otroCuadro(); if (v !== vuelta) return; n.set(i); } })();
  });
  inject(DestroyRef).onDestroy(() => vuelta++);
  return n;
}
