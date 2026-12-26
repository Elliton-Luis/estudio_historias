import { listarCenasDoPerfil } from '../../perfis/catalogo_cenas.ts';
import type {
  AdaptadorTexto,
  MensagemChat,
  ModoVozProjeto,
  PerfilVideo,
  ProporcaoTela,
  RoteiroParsed,
} from '../contratos.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { IDIOMA_PADRAO, nomeDoIdioma, vozPadraoDoIdioma } from './idiomas.ts';
import { extrairTextoLocucaoElevenLabs, interpretarRoteiro, limparBlocoMarkdown } from './parser.ts';
import { listarSonsDisponiveis, validarRoteiroContraPerfil } from './validar.ts';

export type OpcoesGeracaoRoteiro = {
  perfilId: string;
  tema: string;
  duracaoAlvoS?: number;
  proporcao?: ProporcaoTela;
  idioma?: string;
  modoVoz?: ModoVozProjeto;
};

function exemploDeVoz(modoVoz: ModoVozProjeto, idioma: string): string {
  const motor = modoVoz === 'tts_magpie' ? 'magpie' : 'kokoro';
  const padrao = vozPadraoDoIdioma(motor, idioma);
  const voz = padrao?.voz.replace('Magpie-Multilingual.', '') ?? '<voz do idioma>';
  return motor === 'magpie' ? `magpie ${voz}` : `kokoro ${voz} | vel 1.05 | idioma ${padrao?.idioma ?? idioma}`;
}

// Monta as instrucoes estritas a partir do perfil.json + REGRAS.md do perfil (zero regras hardcoded na engine).
export function montarInstrucoesPerfil(opcoes: OpcoesGeracaoRoteiro): string {
  const perfil: PerfilVideo = carregarPerfil(opcoes.perfilId);
  const proporcao = opcoes.proporcao ?? perfil.proporcao_padrao;
  const duracao = opcoes.duracaoAlvoS ?? (proporcao === '16:9' ? 90 : 30);
  const idioma = opcoes.idioma ?? IDIOMA_PADRAO;
  const modoVoz = opcoes.modoVoz ?? 'externo';
  const cenasCatalogo = listarCenasDoPerfil(perfil.cenas_permitidas);
  const sons = listarSonsDisponiveis();

  const catalogoFormatado = cenasCatalogo
    .map((c) => {
      const params = c.parametros.map((p) => `    ${p}`).join('\n');
      return `  [${c.tipo}] ${c.exemplo.descricao} (~${c.exemplo.segundos}s)\n${params}`;
    })
    .join('\n\n');

  const instrucaoVoz =
    modoVoz === 'sem_voz'
      ? `- MODO SEM NARRAÇÃO: NÃO declare @vozes nem linhas "narrador:". Toda cena DEVE ter duração explícita (ex.: "| ${perfil.transicao_padrao} 4.8s |") e, se o perfil usar tira de papel, preencha legenda_tira="Frase 1;Frase 2".`
      : modoVoz === 'externo'
        ? `- MODO LOCUÇÃO EXTERNA (ElevenLabs): escreva em cada cena "narrador: <texto natural para locução humana>" (pontuação limpa, ritmo editorial, ~2,4 palavras por segundo). O sistema extrairá automaticamente o texto limpo para o usuário gravar no ElevenLabs e alinhará palavra a palavra depois.`
        : `- MODO TTS FALLBACK (${modoVoz}): declare no cabeçalho "@narrador: ${exemploDeVoz(modoVoz, idioma)}" e escreva "narrador: <fala>" em cada cena.`;

  return `Você é um roteirista e diretor de documentários 2D. Responda APENAS com o conteúdo puro de roteiro.txt, sem explicações antes ou depois.

PERFIL SELECIONADO: ${perfil.nome} (${perfil.id})
DESCRIÇÃO: ${perfil.descricao}
PROPORÇÃO DE TELA: ${proporcao} (${perfil.fps_padrao} fps)
IDIOMA: ${nomeDoIdioma(idioma)} (${idioma})
Escreva as falas e os textos na tela nesse idioma.
DURAÇÃO ALVO: ~${duracao} segundos

FORMATO EXATO DE roteiro.txt:
  titulo: Título Editorial Forte
  perfil: ${perfil.id}
  formato: ${proporcao}${idioma === IDIOMA_PADRAO ? '' : `\n  idioma: ${idioma}`}

  == id_em_snake_case tipo_da_cena | ${perfil.transicao_padrao} 5.0s | param1="valor" param2=valor
  narrador: Texto falado natural desta cena (quando houver voz).

REGRAS DE LOCUÇÃO:
${instrucaoVoz}

CONTRATO ESTRITO E LIMITANTE DO PERFIL (perfis/${perfil.id}/REGRAS.md):
${perfil.regras_md ?? 'Siga estritamente os parâmetros e limites das cenas abaixo.'}

CATÁLOGO EXCLUSIVO DE CENAS PERMITIDAS NESTE PERFIL (NÃO use nenhuma outra):
${catalogoFormatado}

SONS OPCIONAIS DISPONÍVEIS (~ nome_som segundo v0.22):
  ${sons.join(', ')}
  (Nota: o perfil já injeta foley padrão automaticamente para suas cenas; só adicione "~" se quiser um destaque pontual extra.)`;
}

export function montarPromptExterno(opcoes: OpcoesGeracaoRoteiro): string {
  return `${montarInstrucoesPerfil(opcoes)}\n\nTEMA / PAUTA DO VÍDEO:\n${opcoes.tema.trim()}\n`;
}

export async function gerarRoteiroValidado(
  adaptador: AdaptadorTexto,
  modelo: string | undefined,
  opcoes: OpcoesGeracaoRoteiro,
  aoCorrigir?: (erros: string[]) => void,
): Promise<{ textoRoteiro: string; roteiro: RoteiroParsed; textoElevenLabs: string }> {
  const perfil = carregarPerfil(opcoes.perfilId);
  const modoVoz = opcoes.modoVoz ?? 'externo';
  const mensagens: MensagemChat[] = [
    { role: 'system', content: montarInstrucoesPerfil(opcoes) },
    { role: 'user', content: opcoes.tema.trim() },
  ];

  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const bruto = await adaptador.gerar(mensagens, modelo);
    const limpo = limparBlocoMarkdown(bruto);
    try {
      const parsed = interpretarRoteiro(limpo, {
        perfilPadrao: perfil.id,
        proporcaoForcada: opcoes.proporcao ?? perfil.proporcao_padrao,
      });
      // Garante que o cabecalho preserve perfil e formato escolhidos
      parsed.perfil = perfil.id;
      const val = validarRoteiroContraPerfil(parsed, perfil, modoVoz);
      if (!val.valido) {
        throw new Error(val.erros.join('\n'));
      }
      const linhasNormalizadas = normalizarCabecalhoRoteiro(limpo, perfil.id, parsed.formato.proporcao);
      return {
        textoRoteiro: linhasNormalizadas,
        roteiro: parsed,
        textoElevenLabs: extrairTextoLocucaoElevenLabs(parsed),
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (tentativa === 1) throw new Error(`Roteiro gerado não passou nas regras do perfil "${perfil.id}":\n${msg}`);
      aoCorrigir?.(msg.split('\n'));
      mensagens.push(
        { role: 'assistant', content: bruto },
        {
          role: 'user',
          content: `Corrija os erros abaixo respeitando estritamente o perfil "${perfil.id}" e devolva APENAS o roteiro.txt completo:\n${msg}`,
        },
      );
    }
  }
  throw new Error('Falha inesperada na geração do roteiro.');
}

export function normalizarCabecalhoRoteiro(
  roteiroBruto: string,
  perfilId: string,
  proporcao: ProporcaoTela,
  idiomaEscolhido?: string,
): string {
  const limpo = limparBlocoMarkdown(roteiroBruto);
  const linhas = limpo.split('\n');
  const idxPrimeiraCena = linhas.findIndex((l) => l.trim().startsWith('=='));
  const cab = (idxPrimeiraCena >= 0 ? linhas.slice(0, idxPrimeiraCena) : linhas).filter(
    (l) => !/^\s*(perfil|estilo|formato|proporcao)\s*:/i.test(l),
  );
  // A opção da criação vence o cabeçalho também no arquivo, que é relido a cada avanço.
  if (idiomaEscolhido) {
    cab.forEach((l, i) => {
      if (/^\s*idioma\s*:/i.test(l)) cab[i] = `idioma: ${idiomaEscolhido}`;
    });
  }
  const corpo = idxPrimeiraCena >= 0 ? linhas.slice(idxPrimeiraCena) : [];
  const idxTitulo = cab.findIndex((l) => /^\s*titulo\s*:/i.test(l));
  const insercao = [`perfil: ${perfilId}`, `formato: ${proporcao}`];
  if (idxTitulo >= 0) cab.splice(idxTitulo + 1, 0, ...insercao);
  else cab.unshift(`titulo: Projeto ${perfilId}`, ...insercao);
  return [...cab, '', ...corpo].join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
