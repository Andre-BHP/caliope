import { Idioma } from './tipos';

/** «Nebulosa», el estilo que eligió André (2026-12-20). Las otras muestras viven en archivo/muestras-etapa1. */
export const NEBULOSA = {
  idioma: { es: '#ffc27a', en: '#9fd0ff', fr: '#ff9ec4', pt: '#a6f0a8', it: '#ff8f6b', de: '#bca8ff', ru: '#7fe6dc', zh: '#e9f27a' } as Record<Idioma, string>,
  camino: '#fff1c9',
  brazos: ['#8f8cff', '#6a4fd8', '#ff9ec4'],
  nucleo: '#ffe2b0',
  nube: '#6a4fd8',
  constelacion: '#b6a6ff',
  ciudad: { cuerpo: '#2a2350', techo: '#40366e', letra: '#ffcf8c', ventana: '#ffd9a0', niebla: '#07060f', suelo: '#0b0918', calle: '#231d45' },
};

/**
 * Color de estrella segun el indice B-V (formula de Ballesteros, 2012).
 * Copiado de «Mientras tanto, arriba» (src/motor/dibujo/base.ts, MIT, Andre-BHP).
 */
export function colorEstrella(bv: number): [number, number, number] {
  const b = Math.max(-0.4, Math.min(2, bv));
  const t = (4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62))) / 100;
  const lim = (x: number) => Math.max(0, Math.min(255, x));
  return [
    t <= 66 ? 255 : lim(329.7 * (t - 60) ** -0.1332),
    t <= 66 ? lim(99.47 * Math.log(t) - 161.12) : lim(288.12 * (t - 60) ** -0.0755),
    t >= 66 ? 255 : t <= 19 ? 0 : lim(138.52 * Math.log(t - 10) - 305.04),
  ];
}

/** Autores mas antiguos, estrellas mas rojas; los mas cercanos a 1925, mas azules. */
export const bvDeAutor = (muerte: number): number => {
  const t = Math.max(0, Math.min(1, (muerte - 1450) / (1925 - 1450)));
  return 1.55 - t * 1.7;
};
