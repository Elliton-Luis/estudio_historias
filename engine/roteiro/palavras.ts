import type { FalaTimeline } from '../contratos.ts';

export const limparPalavra = (p: string): string =>
  p.replace(/^[“"'(¿¡—–\-]+/, '').replace(/[.,!?…;:"”')—–\-]+$/, '');

const ESCRITA_SEM_ESPACO =
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const LETRA_LARGA = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;
const LARGURA_EXTRA_DA_LETRA_LARGA = 0.6;

function criarSegmentador(idioma?: string): Intl.Segmenter {
  try {
    return new Intl.Segmenter(idioma, { granularity: 'word' });
  } catch {
    // Código no formato aceito, mas fora do BCP 47: usa o segmentador do sistema.
    return new Intl.Segmenter(undefined, { granularity: 'word' });
  }
}

// A pontuação fica presa à palavra vizinha, para não virar uma palavra sozinha na legenda.
function segmentarPedaco(pedaco: string, idioma?: string): string[] {
  const palavras: string[] = [];
  let abertura = '';
  for (const { segment, isWordLike } of criarSegmentador(idioma).segment(pedaco)) {
    if (isWordLike) {
      palavras.push(abertura + segment);
      abertura = '';
    } else if (abertura || !palavras.length || /^[\p{Ps}\p{Pi}]/u.test(segment)) abertura += segment;
    else palavras[palavras.length - 1] += segment;
  }
  if (abertura && palavras.length) palavras[palavras.length - 1] += abertura;
  else if (abertura) palavras.push(abertura);
  return palavras;
}

const LETRA_FORA_DO_LATIM = /(?![\p{Script=Latin}µ])\p{L}/u;
// Só entra nas chaves de cache de texto fora do latim: o alinhamento antigo dele não vale mais.
export const marcaDoAlinhamento = (textos: string[]): string =>
  textos.some((t) => LETRA_FORA_DO_LATIM.test(t)) ? 'letras_de_qualquer_alfabeto' : '';

const separarPorEspacos = (texto: string): string[] => texto.split(/\s+/).filter(Boolean);

export function dividirPalavras(texto: string, idioma?: string): string[] {
  return separarPorEspacos(texto).flatMap((pedaco) =>
    ESCRITA_SEM_ESPACO.test(pedaco) ? segmentarPedaco(pedaco, idioma) : [pedaco],
  );
}

// Só devolve a lista quando ela difere da divisão por espaços.
export function dividirTextoSemEspacos(texto: string, idioma: string): string[] | undefined {
  const palavras = dividirPalavras(texto, idioma);
  return palavras.length === separarPorEspacos(texto).length ? undefined : palavras;
}

const termosDaFala = (fala: FalaTimeline): string[] => fala.termos ?? dividirPalavras(fala.texto);

function separadoresDosTermos(texto: string, termos: string[]): string[] {
  let posicao = 0;
  return termos.map((termo) => {
    const inicio = texto.indexOf(termo, posicao);
    posicao = inicio + termo.length;
    return inicio > 0 && !/\s/.test(texto[inicio - 1]) ? '' : ' ';
  });
}

export function temposPalavras(fala: FalaTimeline): [number, number][] {
  const palavras = termosDaFala(fala);
  if (fala.palavras && fala.palavras.length === palavras.length && fala.palavras.some(Boolean)) {
    let ultimo: [number, number] = [0, 0];
    return fala.palavras.map((p) => {
      ultimo = p ?? [ultimo[1], ultimo[1]];
      return ultimo;
    });
  }
  const pesos = palavras.map((p) => p.length + 2);
  const total = pesos.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return pesos.map((w) => {
    const ini = (acc / total) * fala.duracao;
    acc += w;
    return [ini, (acc / total) * fala.duracao];
  });
}

export type PalavraVisivel = { texto: string; limpo: string; tempo: [number, number]; separador: string };

export function palavrasVisiveis(fala: FalaTimeline): PalavraVisivel[] {
  const tempos = temposPalavras(fala);
  const termos = termosDaFala(fala);
  const separadores = separadoresDosTermos(fala.texto, termos);
  return termos
    .map((p, i) => ({ texto: p, limpo: limparPalavra(p), tempo: tempos[i], separador: separadores[i] }))
    .filter((p) => p.limpo.length > 0);
}

// Junta as palavras sem criar espaço que o texto não tem.
export const juntarPalavras = (textos: string[], separadores: string[]): string =>
  textos.map((t, i) => (i ? separadores[i] + t : t)).join('');

export function quebrarLinhas(palavras: string[], maxChars: number, separadores?: string[]): number[][] {
  const res: number[][] = [];
  let atual: number[] = [];
  let n = 0;
  palavras.forEach((p, i) => {
    const largura = p.length + (p.match(LETRA_LARGA)?.length ?? 0) * LARGURA_EXTRA_DA_LETRA_LARGA;
    const espaco = i && separadores?.[i] === '' ? 0 : 1;
    if (atual.length && n + largura + espaco > maxChars) {
      res.push(atual);
      atual = [];
      n = 0;
    }
    atual.push(i);
    n += largura + espaco;
  });
  if (atual.length) res.push(atual);
  return res;
}
