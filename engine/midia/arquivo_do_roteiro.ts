import { existsSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, RAIZ_DADOS } from '../caminhos.ts';
import { ehCaminhoAbsoluto, estaDentro } from '../ciclo/manifesto_seguro.ts';

const EXTENSOES = {
  imagem: new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif']),
  audio: new Set(['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.opus']),
};
const ENDERECO_COM_ESQUEMA = /^(https?|data|file):/i;

function ehArquivoDentro(pasta: string, arquivo: string): boolean {
  if (!estaDentro(pasta, arquivo) || !existsSync(arquivo) || !statSync(arquivo).isFile()) return false;
  // O caminho real barra link ou junção que saia da pasta permitida.
  return estaDentro(realpathSync.native(pasta), realpathSync.native(arquivo));
}

// Único ponto que aceita um arquivo citado no roteiro: fora da regra, ele conta como inexistente.
export function localizarArquivoDoRoteiro(
  citado: string,
  pastaProjeto: string,
  tipo: keyof typeof EXTENSOES,
): string | null {
  if (citado.includes('..') || ehCaminhoAbsoluto(citado) || ENDERECO_COM_ESQUEMA.test(citado)) return null;
  if (!EXTENSOES[tipo].has(path.extname(citado).toLowerCase())) return null;
  const noProjeto = path.join(pastaProjeto, citado);
  if (ehArquivoDentro(pastaProjeto, noProjeto)) return noProjeto;
  const noAcervo = path.join(RAIZ_DADOS, citado);
  return ehArquivoDentro(DIR_ASSETS, noAcervo) ? noAcervo : null;
}
