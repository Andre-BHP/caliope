/**
 * Tres maneras de ver la misma galaxia: real, como en la foto de un telescopio; pintada, con mas color y trazo;
 * y joya, oscura y precisa. La pintura del disco sale de herramientas/disco_versiones.py.
 * Se cambia desde la pagina y se recuerda; ?galaxia=real|pintada|joya manda sobre lo recordado.
 */
export type NombreVersion = 'real' | 'pintada' | 'joya';

export interface VersionGalaxia {
  nombre: NombreVersion;
  /** Color del polvo de estrellas, del centro a la orilla. */
  rampa: string[];
  /** De cada estrella chica: cuanto se aparta de la rampa hacia un color de estrella verdadero. */
  verdad: number;
  nube: [string, number][]; // tonos de las nubes grandes y cuanto pesa cada uno
  nubes: number; // opacidad de esas nubes
  idioma: number; // opacidad de la nube del idioma de cada sector
  nucleo: number;
  luz: number; polvo: number; gas: number; colorGas: string; colorPolvo: string;
  brillo: number; // de las estrellas chicas
  constelacion: number;
}

export const VERSIONES: Record<NombreVersion, VersionGalaxia> = {
  real: {
    nombre: 'real', rampa: ['#ffd9a0', '#ffe4c4', '#f2ecf0', '#c3d4ff', '#a9c3ff'], verdad: 0.55,
    nube: [['#c98f62', 3], ['#5f7fc4', 3], ['#c4566f', 1]], nubes: 0.055, idioma: 0.07, nucleo: 0.055,
    luz: 0.95, polvo: 0.86, gas: 0.22, colorGas: '#8fc7d8', colorPolvo: '#1a0d08', brillo: 0.8, constelacion: 0.06,
  },
  pintada: {
    nombre: 'pintada', rampa: ['#ffd48a', '#ffa76e', '#f0708c', '#7f79e6', '#48b9cf'], verdad: 0.15,
    nube: [['#e8804f', 3], ['#d4507c', 2], ['#3f6fd0', 3], ['#2fa3a8', 1]], nubes: 0.1, idioma: 0.12, nucleo: 0.07,
    luz: 1, polvo: 0.72, gas: 0.32, colorGas: '#5fd8cc', colorPolvo: '#170a1c', brillo: 0.95, constelacion: 0.05,
  },
  joya: {
    nombre: 'joya', rampa: ['#ffe2a4', '#f3c67a', '#dcae6e', '#a9aec4', '#7fa6cc'], verdad: 0.25,
    nube: [['#8a5a2c', 3], ['#2f4a78', 2]], nubes: 0.035, idioma: 0.05, nucleo: 0.05,
    luz: 0.92, polvo: 0.9, gas: 0.3, colorGas: '#3fbdb2', colorPolvo: '#05040a', brillo: 0.85, constelacion: 0.08,
  },
};

export const GALAXIAS: { id: NombreVersion; es: string; en: string }[] = [
  { id: 'pintada', es: 'Pintada', en: 'Painted' }, { id: 'real', es: 'Real', en: 'Real' }, { id: 'joya', es: 'Joya', en: 'Jewel' },
];
const MEMORIA = 'galaxia-version';
export function recordarVersion(n: NombreVersion) { try { localStorage.setItem(MEMORIA, n); } catch { /* sin memoria: vale para esta visita */ } }

export function versionPedida(): VersionGalaxia {
  let q = new URLSearchParams(location.search).get('galaxia');
  try { q ??= localStorage.getItem(MEMORIA); } catch { /* sin memoria */ }
  return VERSIONES[q && Object.hasOwn(VERSIONES, q) ? (q as NombreVersion) : 'pintada'];
}
