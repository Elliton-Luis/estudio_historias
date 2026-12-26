import type { ConfigVozRoteiro } from '../contratos.ts';

export const IDIOMA_PADRAO = 'pt-br';
const FORMATO_DO_CODIGO = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/;

export type MotorDeVoz = ConfigVozRoteiro['provedor'];

export function normalizarIdioma(valor?: unknown): string {
  const texto = typeof valor === 'string' ? valor.trim() : (valor ?? '');
  if (texto === '') return IDIOMA_PADRAO;
  const codigo = String(texto).toLowerCase().replaceAll('_', '-');
  if (typeof texto !== 'string' || !FORMATO_DO_CODIGO.test(codigo)) {
    throw new Error(`Idioma inválido: "${String(valor)}". Use um código como pt-br, en-us ou ja.`);
  }
  return codigo;
}

export function nomeDoIdioma(codigo: string): string {
  try {
    const nomes = new Intl.DisplayNames(['pt-BR'], { type: 'language', languageDisplay: 'standard' });
    const nome = nomes.of(codigo) ?? codigo;
    return nome.charAt(0).toUpperCase() + nome.slice(1);
  } catch {
    // Código no formato aceito, mas fora do BCP 47: mostra o próprio código.
    return codigo;
  }
}

const VOZES_DO_KOKORO: Record<string, string> = {
  pt: 'pm_alex',
  en: 'am_adam',
  es: 'em_alex',
  fr: 'ff_siwis',
  it: 'im_nicola',
  hi: 'hm_omega',
  ja: 'jm_kumo',
  zh: 'zm_yunxi',
};
const VOZ_BRITANICA_DO_KOKORO = 'bm_george';
const IDIOMAS_DO_KOKORO: Record<string, string> = {
  pt: 'pt-br',
  en: 'en-us',
  es: 'es',
  fr: 'fr-fr',
  it: 'it',
  hi: 'hi',
  ja: 'ja',
  zh: 'cmn',
};

const VOZES_DO_MAGPIE: Record<string, { voz: string; idioma: string }> = {
  pt: { voz: 'Magpie-Multilingual.PT-BR.Diego', idioma: 'pt-BR' },
  en: { voz: 'Magpie-Multilingual.EN-US.Leo', idioma: 'en-US' },
  es: { voz: 'Magpie-Multilingual.ES-US.Diego', idioma: 'es-US' },
};

const familiaDoIdioma = (idioma: string): string => idioma.split('-')[0];
const ehInglesBritanico = (idioma: string): boolean => idioma === 'en-gb' || idioma.startsWith('en-gb-');

export function idiomaDoMotor(motor: MotorDeVoz, idioma: string): string {
  const familia = familiaDoIdioma(idioma);
  if (motor === 'kokoro') {
    if (ehInglesBritanico(idioma)) return 'en-gb';
    return IDIOMAS_DO_KOKORO[familia] ?? idioma;
  }
  const [, regiao] = idioma.split('-');
  if (regiao) return `${familia}-${regiao.toUpperCase()}`;
  return VOZES_DO_MAGPIE[familia]?.idioma ?? idioma;
}

export function vozPadraoDoIdioma(motor: MotorDeVoz, idioma: string): ConfigVozRoteiro | null {
  const familia = familiaDoIdioma(idioma);
  if (motor === 'magpie') {
    const padrao = VOZES_DO_MAGPIE[familia];
    return padrao ? { provedor: 'magpie', ...padrao } : null;
  }
  const voz = ehInglesBritanico(idioma) ? VOZ_BRITANICA_DO_KOKORO : VOZES_DO_KOKORO[familia];
  return voz ? { provedor: 'kokoro', voz, velocidade: 1.05, idioma: idiomaDoMotor('kokoro', idioma) } : null;
}
