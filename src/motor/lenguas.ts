/** Cada lengua del corpus: su nombre, el color de sus planetas y de que lado se lee. Una lengua nueva se agrega aqui y en culturas.ts. */
export interface Lengua0 { es: string; en: string; color: string; derecha?: boolean }
const lenguas = <K extends string>(x: Record<K, Lengua0>) => x;
export const LENGUAS = lenguas({
  es: { es: 'Español', en: 'Spanish', color: '#ffc27a' },
  en: { es: 'Inglés', en: 'English', color: '#9fd0ff' },
  fr: { es: 'Francés', en: 'French', color: '#ff9ec4' },
  pt: { es: 'Portugués', en: 'Portuguese', color: '#a6f0a8' },
  it: { es: 'Italiano', en: 'Italian', color: '#ff8f6b' },
  de: { es: 'Alemán', en: 'German', color: '#bca8ff' },
  ru: { es: 'Ruso', en: 'Russian', color: '#7fe6dc' },
  zh: { es: 'Chino clásico', en: 'Classical Chinese', color: '#e9f27a' },
  ar: { es: 'Árabe', en: 'Arabic', color: '#f4c9a0', derecha: true },
  fa: { es: 'Persa', en: 'Persian', color: '#5fc8e0', derecha: true },
  tr: { es: 'Turco', en: 'Turkish', color: '#ff7f86' },
  az: { es: 'Azerí', en: 'Azerbaijani', color: '#d58cf0' },
  hy: { es: 'Armenio', en: 'Armenian', color: '#f0a05a' },
  ka: { es: 'Georgiano', en: 'Georgian', color: '#c4dc8c' },
  haw: { es: 'Hawaiano', en: 'Hawaiian', color: '#7fe0b0' },
  af: { es: 'Afrikáans', en: 'Afrikaans', color: '#e8b36a' },
  sw: { es: 'Suajili', en: 'Swahili', color: '#6fb8ff' },
  mi: { es: 'Maorí', en: 'Māori', color: '#9ad06a' },
  grc: { es: 'Griego antiguo', en: 'Ancient Greek', color: '#8fb8f0' },
  la: { es: 'Latín', en: 'Latin', color: '#e08f8f' },
  xh: { es: 'Xhosa', en: 'Xhosa', color: '#f07fb8' },
});
