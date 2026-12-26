/*
 * El aire de cada mundo, visto desde la calle: hora, color del horizonte, de donde viene la luz, que cae del cielo
 * y que hay fuera del poblado. Va en el mismo orden que TEMAS (mundos.ts).
 */
export interface Ambiente {
  niebla: string; cenit: string; // horizonte y cielo alto
  luz: [number, number, number]; // de donde alumbra: baja al atardecer, alta de noche
  tinte: [number, number, number];
  /** Color de la luz directa y de la que baja del cielo a la sombra. */
  sol: [number, number, number]; cielo: [number, number, number];
  /** Fuera del poblado: 0 campos, 1 mar, 2 lava, 3 roca. */
  afuera: 0 | 1 | 2 | 3;
  nieve: number;
  /** Lo que flota: color, segundo color, cuanto cae por segundo (negativo sube), cuanto lo empuja el viento, tamano, brillo. */
  flota: { colores: [string, string]; cae: number; viento: number; tam: number; luce: number } | null;
}
export const AMBIENTES: Ambiente[] = [
  { niebla: '#3a1210', cenit: '#1a0a18', luz: [-0.75, 0.55, 0.3], tinte: [1.06, 0.95, 0.9], sol: [1.28, 0.98, 0.76], cielo: [0.84, 0.8, 1.0], afuera: 2, nieve: 0, flota: { colores: ['#ff8a3a', '#ffd27a'], cae: -0.55, viento: 0.25, tam: 0.055, luce: 1 } },
  { niebla: '#0c2f45', cenit: '#0a1830', luz: [0.5, 0.75, 0.4], tinte: [0.96, 1.01, 1.04], sol: [1.18, 1.1, 0.95], cielo: [0.74, 0.96, 1.2], afuera: 1, nieve: 0, flota: { colores: ['#a8d8ee', '#7fb8d8'], cae: 2.6, viento: 0.5, tam: 0.03, luce: 0.45 } },
  { niebla: '#07060f', cenit: '#0d0a26', luz: [-0.45, 0.8, 0.4], tinte: [0.98, 0.98, 1.05], sol: [0.86, 0.96, 1.32], cielo: [0.84, 0.76, 1.16], afuera: 0, nieve: 0, flota: { colores: ['#e8ff9a', '#b8f0a0'], cae: 0, viento: 0.12, tam: 0.06, luce: 2 } },
  { niebla: '#7a4a1c', cenit: '#3a2440', luz: [0.8, 0.42, 0.35], tinte: [1.12, 1.04, 0.95], sol: [1.6, 1.12, 0.64], cielo: [0.84, 0.82, 1.12], afuera: 0, nieve: 0, flota: { colores: ['#ffe9a8', '#fff6d8'], cae: -0.08, viento: 0.1, tam: 0.04, luce: 0.8 } },
  { niebla: '#4a1f3c', cenit: '#241438', luz: [-0.6, 0.62, 0.45], tinte: [1.05, 0.99, 1.03], sol: [1.45, 1.0, 0.82], cielo: [0.88, 0.8, 1.2], afuera: 0, nieve: 0, flota: { colores: ['#ffb8d0', '#ffe0e8'], cae: 0.32, viento: 0.4, tam: 0.07, luce: 0.35 } },
  { niebla: '#12281c', cenit: '#0c1a24', luz: [0.55, 0.7, 0.45], tinte: [0.99, 1.04, 0.97], sol: [1.32, 1.2, 0.76], cielo: [0.76, 0.98, 1.0], afuera: 0, nieve: 0, flota: { colores: ['#c8b050', '#8fb858'], cae: 0.38, viento: 0.3, tam: 0.06, luce: 0.2 } },
  { niebla: '#4a6078', cenit: '#1c2a44', luz: [-0.5, 0.66, 0.5], tinte: [1.0, 1.01, 1.04], sol: [1.24, 1.08, 0.92], cielo: [0.84, 0.95, 1.14], afuera: 0, nieve: 1, flota: { colores: ['#ffffff', '#dcecff'], cae: 0.6, viento: 0.28, tam: 0.055, luce: 0.6 } },
  { niebla: '#3c2a2a', cenit: '#1c1626', luz: [0.8, 0.5, 0.15], tinte: [1.05, 1.0, 0.96], sol: [1.5, 1.05, 0.68], cielo: [0.82, 0.82, 1.12], afuera: 3, nieve: 0, flota: null },
  { niebla: '#2c3444', cenit: '#141a2c', luz: [0.3, 0.72, 0.6], tinte: [1.01, 1.01, 1.01], sol: [1.14, 1.08, 0.98], cielo: [0.86, 0.96, 1.12], afuera: 0, nieve: 0, flota: { colores: ['#e0d4c0', '#c8d8e0'], cae: 0.12, viento: 3.2, tam: 0.045, luce: 0.35 } },
];

/** Tomas de camara: inclinacion, giro, lente y cuanto se corre de lado al mecerse. En todas se lee el verso entero. */
export const TOMAS: { sube: number; gira: number; lente: number; mece: number }[] = [
  { sube: 0.92, gira: 0, lente: 34, mece: 0.05 }, // de frente, a media altura
  { sube: 0.74, gira: 0.16, lente: 42, mece: 0.07 }, // baja, casi desde un cerro: se ven fachadas y horizonte
  { sube: 0.86, gira: -0.3, lente: 34, mece: 0.05 }, // desde la esquina
  { sube: 1.12, gira: 0.1, lente: 30, mece: 0.08 }, // a vuelo de pajaro
  { sube: 0.82, gira: 0.28, lente: 38, mece: 0.05 }, // desde la otra esquina, mas abajo
];
