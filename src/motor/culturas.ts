import { Autor, Poema } from './tipos';

/**
 * De donde es la arquitectura de un poema: sale del pais y la lengua de su autor.
 * Es ambientacion: no reproduce un lugar, pero cada una sigue edificios que existen (revision/ARQUITECTURA.md).
 */
export type Cultura = 'mx' | 'andes' | 'pampa' | 'caribe' | 'es' | 'pt' | 'br' | 'it' | 'fr' | 'en' | 'us' | 'de' | 'ru' | 'zh' | 'arabe' | 'persa' | 'otomana' | 'caucaso';
/** Sale de cuando murio el autor: antes de 1700, el siglo XVIII y XIX, o ya con autos en la calle. En China, Tang es antigua y Song es media. */
export type Epoca = 'antigua' | 'media' | 'moderna';

export function culturaDe(p: Poema, a: Autor): Cultura {
  const pais = a.pais ?? '';
  if (/México/.test(pais)) return 'mx';
  if (/Argentina|Uruguay/.test(pais)) return 'pampa';
  if (/Cuba|Haití|Nicaragua|Honduras|Filipinas|Imperio español/.test(pais) || a.id === 'jose-maria-heredia') return 'caribe';
  if (/Perú|Ecuador|Colombia|Venezuela|Chile/.test(pais)) return 'andes';
  if (/Brasil/.test(pais)) return 'br';
  if (/Estados Unidos|Canadá|Australia|Nueva Zelanda/.test(pais)) return p.l === 'fr' ? 'fr' : 'us';
  if (/^(Suiza|Bélgica)/.test(pais)) return p.l === 'fr' ? 'fr' : 'de';
  if (p.l === 'ar') return 'arabe';
  if (p.l === 'fa' || p.l === 'az') return 'persa';
  if (p.l === 'tr') return 'otomana';
  if (p.l === 'hy' || p.l === 'ka') return 'caucaso';
  // Casa de tablas y torre en Hawai y en el sur de Africa; en la costa suajili, casas de piedra y azotea como las de Arabia
  if (p.l === 'haw' || p.l === 'mi' || p.l === 'af' || p.l === 'xh' || /Sudáfrica/.test(pais)) return 'us';
  if (p.l === 'sw') return 'arabe';
  if (p.l === 'grc' || p.l === 'la') return 'it';
  return p.l;
}
export const epocaDe = (a: Autor): Epoca => (/Song/.test(a.pais ?? '') ? 'media' : a.muerte < 1700 ? 'antigua' : a.muerte < 1905 ? 'media' : 'moderna');

/** Como se reparten las calles: damero de las Leyes de Indias y de los pueblos de Norteamerica, barrios chinos a escuadra o traza vieja, sin plan. */
export type Reparto = 'damero' | 'escuadra' | 'vieja';
export const repartoDe = (c: Cultura): Reparto => (c === 'zh' ? 'escuadra' : ['mx', 'andes', 'pampa', 'caribe', 'us'].includes(c) ? 'damero' : 'vieja');
/** Techos planos o de azotea; en las demas, de dos aguas. */
export const conAzotea = (c: Cultura) => ['mx', 'pampa', 'andes', 'arabe', 'persa'].includes(c);
