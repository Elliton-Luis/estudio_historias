import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { caminhoRelativoFonteCena } from '../../perfis/catalogo_cenas.ts';
import { DIR_ENGINE, DIR_PERFIS } from '../caminhos.ts';
import type { CenaTimeline, TimelineProjeto } from '../contratos.ts';
import { localizarImagemDoProjeto } from '../midia/imagens_das_cenas.ts';

const VERSAO_DO_HASH = '2d_jpeg100_crf0_v1';
// Mesmo valor de SEGURA_FRAMES em perfis/_base/legenda_perfil.tsx.
const QUADROS_DA_TIRA_APOS_A_FALA = 10;

export function assinaturaCodigoBase(): string {
  const arquivos = [
    path.join(DIR_ENGINE, 'contratos.ts'),
    path.join(DIR_ENGINE, 'roteiro/palavras.ts'),
    path.join(DIR_ENGINE, 'video/composicao.tsx'),
    path.join(DIR_ENGINE, 'video/transicoes.tsx'),
    path.join(DIR_PERFIS, 'registro_cenas.ts'),
    path.join(DIR_PERFIS, '_base/params.ts'),
    path.join(DIR_PERFIS, '_base/fontes.ts'),
    path.join(DIR_PERFIS, '_base/papel_editorial.tsx'),
    path.join(DIR_PERFIS, '_base/legenda_perfil.tsx'),
  ];
  const h = createHash('sha1');
  for (const arq of arquivos) {
    if (existsSync(arq)) h.update(readFileSync(arq));
  }
  return h.digest('hex').slice(0, 12);
}

// A posição na lista entra porque define a inclinação da tira.
function falasVisiveisNaCena(tl: TimelineProjeto, c: CenaTimeline) {
  return tl.falas.flatMap((f, posicao) => {
    const fimVisivel = Math.min(
      f.inicio + f.duracao + QUADROS_DA_TIRA_APOS_A_FALA,
      tl.falas[posicao + 1]?.inicio ?? Infinity,
    );
    if (f.inicio >= c.inicio + c.duracao || fimVisivel <= c.inicio) return [];
    const { texto, duracao, palavras, termos } = f;
    return [{ posicao, texto, duracao, palavras, termos, inicio: f.inicio - c.inicio }];
  });
}

function assinarImagemDaCena(c: CenaTimeline, pastaProjeto: string): string {
  const img = typeof c.params.imagem === 'string' ? c.params.imagem.trim() : '';
  const real = img ? localizarImagemDoProjeto(img, pastaProjeto) : null;
  if (!real) return '';
  const st = statSync(real);
  return `${st.size}:${Math.round(st.mtimeMs)}`;
}

export function hashSegmentoCena(
  tl: TimelineProjeto,
  c: CenaTimeline,
  escala: number,
  assinaturaBase: string,
  pastaProjeto: string,
): string {
  const tiraDePapel = tl.legendas && tl.legenda.modo === 'tira_papel';
  const arqCena = path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo));
  const codigoCena = existsSync(arqCena) ? readFileSync(arqCena, 'utf-8') : c.tipo;

  const payload = JSON.stringify({
    v: VERSAO_DO_HASH,
    escala,
    formato: tl.formato,
    tema: tl.tema,
    vinheta: tl.vinheta,
    legenda: tiraDePapel ? tl.legenda : null,
    falasCena: tiraDePapel ? falasVisiveisNaCena(tl, c) : null,
    cena: {
      id: c.id,
      primeira: tl.cenas[0]?.id === c.id,
      duracao: c.duracao,
      tipo: c.tipo,
      transicao: c.transicao,
      params: c.params,
    },
    assinaturaMidia: assinarImagemDaCena(c, pastaProjeto),
  });

  return createHash('sha1')
    .update(payload)
    .update(assinaturaBase)
    .update(codigoCena)
    .digest('hex')
    .slice(0, 10);
}
