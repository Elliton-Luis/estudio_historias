import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIR_PERFIS, RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto, RoteiroParsed } from '../contratos.ts';
import { lerImagemDaCena, localizarImagemDoProjeto } from '../midia/imagens_das_cenas.ts';
import { localizarArquivoDoRoteiro } from '../midia/arquivo_do_roteiro.ts';
import { interpretarRoteiro } from '../roteiro/parser.ts';

const MENSAGEM_FINAL_ANTIGO =
  'O roteiro, o áudio, as imagens ou o perfil mudaram depois do vídeo final. Gere o vídeo final de novo e confira antes de aprovar.';

export class ErroFinalDesatualizado extends Error {
  constructor() {
    super(MENSAGEM_FINAL_ANTIGO);
    this.name = 'ErroFinalDesatualizado';
  }
}

function assinarArquivo(caminho: string | null): string | null {
  if (!caminho || !existsSync(caminho)) return null;
  const st = statSync(caminho);
  return `${st.size}:${Math.round(st.mtimeMs)}`;
}

// Roteiro ilegível não impede a assinatura: o texto bruto já entra nela.
function interpretarSePossivel(texto: string, manifesto: ManifestoProjeto): RoteiroParsed | null {
  try {
    return interpretarRoteiro(texto, {
      perfilPadrao: manifesto.perfil,
      proporcaoForcada: manifesto.proporcao,
    });
  } catch {
    return null;
  }
}

export function calcularAssinaturaFinal(manifesto: ManifestoProjeto): string {
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const arqRoteiro = path.join(pastaAbs, manifesto.caminhos.roteiro);
  const textoRoteiro = existsSync(arqRoteiro) ? readFileSync(arqRoteiro, 'utf-8') : '';
  const roteiro = interpretarSePossivel(textoRoteiro, manifesto);
  const doRoteiro = roteiro?.audio_externo
    ? localizarArquivoDoRoteiro(roteiro.audio_externo, pastaAbs, 'audio')
    : null;
  const audio = manifesto.caminhos.audio_original
    ? path.join(pastaAbs, manifesto.caminhos.audio_original)
    : doRoteiro;
  const assinarImagem = (imagem: string) => assinarArquivo(localizarImagemDoProjeto(imagem, pastaAbs));

  const conteudo = JSON.stringify({
    roteiro: textoRoteiro,
    modo_voz: manifesto.modo_voz,
    audio: assinarArquivo(audio),
    vinculos: Object.entries(manifesto.imagens_por_cena ?? {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([cena, v]) => [cena, v.caminho, v.busca ?? null, assinarImagem(v.caminho)]),
    imagens_escritas: (roteiro?.cenas ?? [])
      .map(lerImagemDaCena)
      .filter(Boolean)
      .map((imagem) => [imagem, assinarImagem(imagem)]),
    perfil: readFileSync(path.join(DIR_PERFIS, manifesto.perfil, 'perfil.json'), 'utf-8'),
  });
  return createHash('sha1').update(conteudo).digest('hex');
}

export function existeVideoFinal(manifesto: ManifestoProjeto): boolean {
  const relativo = manifesto.caminhos.output_final_mp4;
  return Boolean(relativo) && existsSync(path.join(RAIZ_DADOS, relativo!));
}

export function verificarFinalAtualizado(manifesto: ManifestoProjeto): void {
  if (!existeVideoFinal(manifesto)) return;
  if (manifesto.etapas.final.hash_entrada !== calcularAssinaturaFinal(manifesto)) {
    throw new ErroFinalDesatualizado();
  }
}
