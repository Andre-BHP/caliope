import { Cultura, Epoca, repartoDe } from './culturas';
import { TipoCiudad } from './mundos';

/*
 * Como se ve cada cultura en la calle: silueta de las casas, colores, como esta hecho el muro y que arbol crece.
 * Los edificios mayores estan en monumentos.ts; de donde sale cada cosa, en revision/ARQUITECTURA.md.
 */

/** Siluetas de edificio. El numero es el indice de su perfil en el sombreador (ciudad.glsl.ts). */
export const E = { pretil: 0, caseta: 1, aguas: 2, cuatro: 3, escalon: 4, aguja: 5, mansarda: 6, choza: 7, toldo: 8, picudo: 9, curvo: 10, hastial: 11, galeria: 12 } as const;

/** Como esta hecho el muro: 0 encalado, 1 entramado de madera, 2 tablas o troncos, 3 ladrillo, 4 zocalo de azulejo, 5 postes rojos. */
export type Fabrica = 0 | 1 | 2 | 3 | 4 | 5;
/** El arbol que distingue el lugar, ademas del comun. */
export type Segunda = 'cipres' | 'palmera' | 'abedul' | 'conifera' | 'sombrilla' | 'ombu' | 'bambu';

export interface Estampa {
  muros: string[]; tejas: string[]; copas: string[]; fabrica: Fabrica; rodapie?: boolean; segunda: Segunda; tierra: string; campo: string;
  casas: [number[], number[], number[]]; // caserio, pueblo, ciudad
  verso: [number, number, number, number]; // siluetas de las casas que escriben el verso
}
const { pretil: P, caseta: K, aguas: A, cuatro: C, mansarda: M, choza: H, toldo: T, picudo: V, curvo: U, hastial: G, galeria: L } = E;
const CAL = ['#efe9e2', '#e6ddd2', '#d8b890', '#f0ece8', '#d9c8b4', '#ece2d6'], PIZARRA = ['#4c5a72', '#5a6478', '#6a5a66'], VERDES = ['#3f7a5c', '#4f8a5a', '#2f6a62'];

const BASE: Record<Cultura, Estampa> = {
  mx: { muros: ['#c8457c', '#3e62b8', '#d29136', '#3a9486', '#bf533c', '#d3c8ba'], tejas: ['#a85a42', '#b8694a', '#8a4f5c'], copas: ['#4a8a55', '#8f6bd6', '#3f7a52'], fabrica: 0, rodapie: true, segunda: 'cipres', tierra: '#6b4a40', campo: '#3a6a4c', casas: [[P, P, H, P, A], [P, P, K, T, A, P], [P, K, T, K, P]], verso: [P, K, P, T] },
  andes: { muros: ['#ddd6da', '#c9b8a4', '#a8846a', '#d8d0d4', '#8d8494', '#cdbfae'], tejas: ['#8a4a38', '#7a4034', '#96543c'], copas: ['#5f8a6a', '#4f7a5c', '#7a9a6a'], fabrica: 0, rodapie: true, segunda: 'sombrilla', tierra: '#6a4c3c', campo: '#5a7048', casas: [[A, H, A, C], [A, L, C, T, A, L], [C, A, L, L, C]], verso: [A, C, A, P] },
  pampa: { muros: ['#e2dada', '#d8a0a0', '#c9a98a', '#e2dada', '#b8a898', '#cfb8a4'], tejas: ['#a08a58', '#a9573d', '#8a7450'], copas: ['#5a8a4c', '#4f7a52', '#7a9a55'], fabrica: 0, segunda: 'ombu', tierra: '#6a5440', campo: '#6a8a4a', casas: [[H, L, P, H], [P, P, T, L, K], [P, K, P, M, T]], verso: [P, K, P, L] },
  caribe: { muros: ['#5fa8a0', '#d9a860', '#c97f8a', '#7f9fd0', '#d8d0b8', '#8fbf8a'], tejas: ['#a85a42', '#a08a58', '#b8694a'], copas: ['#3f8a55', '#d8604a', '#3a9a62'], fabrica: 0, segunda: 'palmera', tierra: '#7a5a42', campo: '#2f8256', casas: [[H, H, L, A], [L, A, T, C, L], [L, P, T, K, P]], verso: [L, A, P, C] },
  es: { muros: CAL, tejas: ['#b8805a', '#a87250', '#c69468'], copas: ['#7a8a5a', '#5f7f55', '#8a925f'], fabrica: 0, segunda: 'cipres', tierra: '#7a5c44', campo: '#7a7a48', casas: [[A, P, A, C], [A, A, C, P, A], [C, P, A, K, C]], verso: [A, C, A, P] },
  pt: { muros: ['#dcd8e0', '#6f93bf', '#cfc6b4', '#d8b25e', '#c9807a', '#dcd8e0'], tejas: ['#b5603f', '#a85842', '#c07050'], copas: ['#4f8260', '#3f7a5c', '#6a8f5c'], fabrica: 4, segunda: 'sombrilla', tierra: '#6a5648', campo: '#4a7a52', casas: [[A, C, A], [C, A, C, C], [C, M, C, P, A]], verso: [C, A, C, P] },
  br: { muros: ['#ebe4d6', '#d0a040', '#5f8fc0', '#c06a5a', '#6aa080', '#ebe4d6'], tejas: ['#a8603f', '#985238', '#b8704a'], copas: ['#2f8a4c', '#d9b040', '#2a7a55'], fabrica: 0, rodapie: true, segunda: 'palmera', tierra: '#8a4a34', campo: '#2a7a44', casas: [[A, H, A, L], [A, C, A, T], [C, A, T, P, C]], verso: [A, C, A, P] },
  it: { muros: ['#c98a5a', '#b86a4a', '#d0a878', '#c9b090', '#a8785a', '#d8b888'], tejas: ['#c06a40', '#b05a36', '#cc7c4c'], copas: ['#5f7f55', '#4f7550', '#7a8a58'], fabrica: 0, segunda: 'cipres', tierra: '#70543f', campo: '#64784a', casas: [[C, A, C], [C, L, C, A, C], [C, L, C, K, C]], verso: [C, P, C, A] },
  fr: { muros: ['#c0b8ac', '#a8a4a8', '#cfc2b0', '#b0a8b0', '#98a0ac', '#c8b8a0'], tejas: PIZARRA, copas: ['#4f8a5a', '#5f9460', '#3f7a5c'], fabrica: 0, segunda: 'cipres', tierra: '#5c5048', campo: '#4a7a50', casas: [[V, A, C], [M, V, A, T], [M, M, M, P, T]], verso: [M, A, C, M] },
  en: { muros: ['#9a5a4a', '#8a5248', '#b09a86', '#7a6a70', '#a86a54', '#8c8478'], tejas: PIZARRA, copas: ['#3f7a4c', '#4f8a52', '#2f6a4a'], fabrica: 3, segunda: 'conifera', tierra: '#50483f', campo: '#3a7a48', casas: [[V, H, V], [V, A, V, V], [A, V, G, P, V]], verso: [A, P, A, G] },
  us: { muros: ['#dcd8d4', '#a8505a', '#c9c0a8', '#7f98a8', '#dcd8d4', '#b08a60'], tejas: ['#59606e', '#6a5a55', '#4f5a60'], copas: ['#c9703a', '#4f8a52', '#d89a3f'], fabrica: 2, segunda: 'conifera', tierra: '#665040', campo: '#6a8a48', casas: [[A, V, L], [A, T, G, L, V], [P, G, T, P, K]], verso: [A, G, A, P] },
  de: { muros: ['#d8ccb8', '#cfbfa4', '#d8ccb8', '#b8a898', '#c8a884', '#ddd4c4'], tejas: ['#7e3a34', '#5a4448', '#8a4236'], copas: ['#3f7a4c', '#2f6a4a', '#5a8a50'], fabrica: 1, segunda: 'conifera', tierra: '#54483e', campo: '#3f7048', casas: [[V, V, A], [V, G, V, V], [G, V, M, V]], verso: [A, G, A, C] },
  ru: { muros: ['#7d5f4a', '#8a6a50', '#6a5448', '#5f7a80', '#94704c', '#74584a'], tejas: ['#6a7a80', '#5f8a74', '#8a5048'], copas: ['#6a9a5c', '#8aa850', '#5a8a58'], fabrica: 2, segunda: 'abedul', tierra: '#4c423c', campo: '#5a7a50', casas: [[V, A, V], [V, A, C, V], [P, C, P, K, C]], verso: [A, P, A, C] },
  zh: { muros: ['#8e8999', '#a69b92', '#7b8093', '#98867d', '#877c8e', '#ab9f9c'], tejas: ['#45596b', '#526668', '#5f5164'], copas: ['#4a8060', '#d98aa8', '#3f7468'], fabrica: 5, segunda: 'bambu', tierra: '#5c5248', campo: '#4a7a58', casas: [[U, H, U], [U, U, C, U], [U, U, C, U, U]], verso: [U, U, C, U] },
  // casas de patio, ciegas a la calle y de azotea; en Fez, Kairuan o el Cairo viejo
  arabe: { muros: ['#ece2d2', '#d8bf98', '#e4d4ba', '#c9a478', '#ece2d2', '#d0b088'], tejas: ['#b08a60', '#a87c54', '#c09a70'], copas: ['#5f8a4c', '#4a7a48', '#7a9a55'], fabrica: 0, segunda: 'palmera', tierra: '#8a6a48', campo: '#8a8450', casas: [[P, H, P, P], [P, P, K, T, P], [P, K, P, T, L, P]], verso: [P, K, P, T] },
  // adobe y ladrillo, bovedas y torres de viento; Yazd, Kashan
  persa: { muros: ['#cfae80', '#c09a6c', '#d8bc90', '#b88e62', '#c8a678', '#dcc6a0'], tejas: ['#a87c54', '#3f8f9c', '#b88a5c'], copas: ['#4f8260', '#6a9a5c', '#c98aa0'], fabrica: 3, segunda: 'cipres', tierra: '#86684a', campo: '#7c8450', casas: [[P, P, H, P], [P, K, P, T, P], [P, K, P, L, T, P]], verso: [P, K, P, K] },
  // casas de madera con el piso alto volado y techo de teja; Safranbolu, el Estambul viejo
  otomana: { muros: ['#e8dcc8', '#c98a6a', '#8fa8a0', '#e8dcc8', '#b0906a', '#c8b48c'], tejas: ['#b0583c', '#a04e36', '#bc6848'], copas: ['#3f7a52', '#5f8a55', '#d88aa8'], fabrica: 1, segunda: 'cipres', tierra: '#6a5444', campo: '#5a7a4c', casas: [[C, A, C], [C, A, C, T, C], [C, C, A, L, T, C]], verso: [C, A, C, A] },
  // toba y basalto, balcones de madera; Tiflis, Guiumri
  caucaso: { muros: ['#c08a72', '#a87860', '#8a7a78', '#cfa488', '#9a8a80', '#b8947c'], tejas: ['#a85c44', '#8a5a4c', '#6a6468'], copas: ['#4f8a55', '#6a9a50', '#3f7450'], fabrica: 0, rodapie: true, segunda: 'conifera', tierra: '#5e4c40', campo: '#5a7a48', casas: [[A, C, A], [A, L, C, A], [L, C, A, L, T]], verso: [A, C, A, L] },
  // machiya: madera oscura, papel claro y teja gris; Kioto, Kanazawa
  japon: { muros: ['#6f5a4c', '#e0d6c4', '#7d6656', '#5f4e44', '#d8ccb6', '#86705c'], tejas: ['#4a5260', '#565c68', '#8a7650'], copas: ['#e59ab8', '#3f7a58', '#c8543c'], fabrica: 2, segunda: 'bambu', tierra: '#5a5046', campo: '#46785a', casas: [[H, A, H], [A, U, A, C], [A, U, A, C, A]], verso: [A, U, A, C] },
  // hanok: cal entre postes y teja oscura de alero curvo; en el campo, paja
  corea: { muros: ['#e4dccc', '#d8ccb8', '#c8b89e', '#e8e0d2', '#b09a80', '#dccfb8'], tejas: ['#434a56', '#4e5560', '#3c4450'], copas: ['#c8643c', '#3f7450', '#d8a03c'], fabrica: 1, segunda: 'conifera', tierra: '#6a5644', campo: '#5a7a4c', casas: [[H, H, U], [U, U, C, U], [U, C, U, U, C]], verso: [U, U, C, U] },
  // casas tubo de fachada ocre y teja; Hoi An, el barrio viejo de Hanoi
  vietnam: { muros: ['#d8b04a', '#e0c070', '#c8a050', '#e4d8b8', '#7fa890', '#cf9a48'], tejas: ['#8a4a38', '#9a5640', '#7a4436'], copas: ['#2f8a50', '#4a9a58', '#3a7f5a'], fabrica: 0, segunda: 'palmera', tierra: '#7a5642', campo: '#3f8a4c', casas: [[H, A, H], [A, U, A, T], [A, U, T, A, C]], verso: [A, U, A, T] },
  // arenisca, azoteas y toldos; Benares, Agra, Calcuta
  india: { muros: ['#d08a60', '#c47a54', '#e0b888', '#d8a070', '#8fb0b8', '#e4cfa8'], tejas: ['#a85a42', '#b8704c', '#9a5240'], copas: ['#3f8a4c', '#5a9a4c', '#d8703c'], fabrica: 0, rodapie: true, segunda: 'palmera', tierra: '#8a6246', campo: '#6f8a48', casas: [[H, P, H, P], [P, L, T, P, K], [P, L, K, T, P]], verso: [P, K, L, P] },
  // muros de cal con franja roja, corredor de postes y palma; Tamil Nadu
  tamil: { muros: ['#ece0c8', '#d8785a', '#e8c878', '#6fb0a8', '#ece0c8', '#d89a6a'], tejas: ['#b05a3c', '#a04e34', '#c06a48'], copas: ['#2f8a48', '#3f9a50', '#d8a83c'], fabrica: 4, segunda: 'palmera', tierra: '#8a4e36', campo: '#4a8a44', casas: [[H, L, H], [L, H, A, L, T], [L, P, T, A, K]], verso: [L, P, A, L] },
  // cal bruñida y greca roja, azotea y choza de zacate; el valle de Mexico antes de 1521
  nahua: { muros: ['#ece6dc', '#e2dacc', '#b8463c', '#ece6dc', '#d8c8ac', '#e6ded0'], tejas: ['#a08a58', '#8a7648', '#b09a64'], copas: ['#4a8a55', '#3f7a52', '#6a9a50'], fabrica: 0, rodapie: true, segunda: 'cipres', tierra: '#7a6048', campo: '#4a7a50', casas: [[H, H, P], [P, H, P, P], [P, P, K, P, H]], verso: [P, P, K, P] },
  // cal, postigos de color y teja baja; las islas y la Atenas vieja
  grecia: { muros: ['#f0ece4', '#e8d8b8', '#f0ece4', '#e0b890', '#d8c8a8', '#b8ccd8'], tejas: ['#c07850', '#b06a44', '#cc8a60'], copas: ['#7f9068', '#6a8058', '#8f9a70'], fabrica: 0, segunda: 'cipres', tierra: '#8a745c', campo: '#80845a', casas: [[P, A, P], [A, P, C, P, A], [C, P, A, C, L]], verso: [P, A, C, P] },
  // tablas pintadas de rojo falun, ocre y blanco; Bergen, Dalarna
  nordica: { muros: ['#9a3a30', '#8a342c', '#d8a850', '#e4dcd0', '#a84438', '#6a7a80'], tejas: ['#4a4a50', '#5a5048', '#3f464e'], copas: ['#3f6a4c', '#4a7a50', '#7a9a58'], fabrica: 2, segunda: 'abedul', tierra: '#4e4840', campo: '#4f7450', casas: [[A, V, A], [V, A, V, G], [V, G, A, V, M]], verso: [A, V, A, G] },
};

export function estampaDe(c: Cultura, e: Epoca, tipo: TipoCiudad): Estampa {
  const x = BASE[c], ciudad = tipo === 'ciudad' || tipo === 'metrópoli';
  // la Inglaterra de Shakespeare es de vigas y yeso; el ladrillo llega despues del incendio de Londres
  if (c === 'en' && e === 'antigua') return { ...x, muros: BASE.de.muros, tejas: ['#6a4a40', '#7a5648', '#5f4a4a'], fabrica: 1, casas: [[V, H, V], [V, V, V, V], [V, V, V, G]] };
  if (c === 'us' && ciudad) return { ...x, fabrica: 3, muros: ['#a5523f', '#8f4a40', '#b8a48c', '#96584a', '#a86a50', '#8a7a70'] };
  // en la ciudad rusa del XIX la piedra va estucada de colores
  if (c === 'ru' && ciudad) return { ...x, fabrica: 0, muros: ['#cdb060', '#8fb0a0', '#90a8c8', '#d8d0d4', '#c98f80', '#d0c090'] };
  return x;
}

export interface Traza {
  trama: [number, number, number, number]; // manzana, cuanto varia, media calle, cuanto se tuerce
  alcance: [number, number]; // hasta donde llega lo construido desde el verso: el poblado mas chico y el mas grande de su clase
  suelo: number; // 0 tierra, 1 empedrado, 2 asfalto
  plaza: [number, number]; // medio ancho y medio fondo
  atrio: number; // fondo de lo que va detras de la plaza
  letra: number; // que tan altas son las casas del verso
}
const TRAZAS: Record<TipoCiudad, Traza> = {
  caserío: { trama: [4.8, 1.4, 0.28, 1], alcance: [3.6, 6], suelo: 0, plaza: [1.8, 1.1], atrio: 2.3, letra: 0.85 },
  pueblo: { trama: [4.1, 1.2, 0.36, 0.75], alcance: [7, 11.5], suelo: 1, plaza: [3, 1.6], atrio: 4, letra: 1 },
  ciudad: { trama: [4.2, 0.9, 0.46, 0.22], alcance: [15, 26], suelo: 1, plaza: [3.6, 1.8], atrio: 4.9, letra: 1.15 },
  metrópoli: { trama: [4.4, 0.8, 0.5, 0.1], alcance: [34, 80], suelo: 1, plaza: [4, 1.9], atrio: 5.3, letra: 1.3 },
};
/** Damero en America, barrios a escuadra en China, calles torcidas en los pueblos viejos. Asfalto y autos, solo desde 1905. */
export function trazaDe(tipo: TipoCiudad, c: Cultura, e: Epoca): Traza {
  const t = TRAZAS[tipo], [p, j, s, k] = t.trama, r = repartoDe(c), n = { caserío: 0, pueblo: 1, ciudad: 2, metrópoli: 3 }[tipo];
  const trama: Traza['trama'] = r === 'vieja' ? [p, j * 1.35, s * 0.92, [1, 0.95, 0.7, 0.55][n]] : r === 'escuadra' ? [p * 1.06, 0.3, s * 1.2, n ? 0 : 0.35] : [p, n ? 0.2 : j, s, [0.6, 0.12, 0, 0][n]];
  return { ...t, trama, suelo: e === 'moderna' && n > 1 ? 2 : t.suelo };
}
/** Rascacielos: solo donde y cuando los hubo. */
export const conTorres = (tipo: TipoCiudad, c: Cultura, e: Epoca) => tipo === 'metrópoli' && c === 'us' && e === 'moderna';
