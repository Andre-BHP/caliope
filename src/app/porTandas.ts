import { DestroyRef, effect, inject, signal, Signal } from '@angular/core';

// mientras alguien gira o acerca el cielo, la hoja no crece; si lo que toca es la hoja, se apura
let gestoCielo = -1e9, gestoHoja = -1e9;
if (typeof window !== 'undefined') for (const k of ['wheel', 'pointermove', 'pointerdown', 'touchmove'] as const)
  window.addEventListener(k, (e) => {
    const t = e.target as Element | null, raton = e.type === 'pointermove' && !(e as PointerEvent).buttons;
    if (raton) return;
    if (t?.closest?.('.cielo')) gestoCielo = performance.now(); else if (t?.closest?.('.panel')) gestoHoja = performance.now();
  }, { passive: true, capture: true });

/**
 * Cuantos elementos de una lista larga dibujar: empieza con los que caben en la pantalla y suma
 * otros en cada cuadro hasta tenerlos todos. Asi abrir un poema no detiene la animacion.
 * Vuelve a empezar cuando cambia lo que devuelve `clave`. `hasta`: el elemento al que hay que llegar pronto.
 */
export function porTandas(clave: () => unknown, total: () => number, primeros: number, tanda: number, hasta: () => number = () => 0): Signal<number> {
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
      const ya = performance.now(), prisa = n() < hasta() + 8 || ya - gestoHoja < 3000;
      if (!prisa && ya - gestoCielo < 400) { reloj = window.setTimeout(mas, 250); return; }
      n.update((x) => x + (prisa ? tanda * 4 : tanda));
      if (n() < fin) cuadro = requestAnimationFrame(mas);
    };
    // el resto espera a que la camara haya hecho lo mas del viaje (en un celular, a que llegue: la media hoja ya va llena)
    if (primeros < fin) reloj = window.setTimeout(() => (cuadro = requestAnimationFrame(mas)), innerWidth <= 760 && !hasta() ? 1600 : 700);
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
