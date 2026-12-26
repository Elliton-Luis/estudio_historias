const NOMES_DE_ESTADO = {
  aguardando_roteiro: 'Falta o roteiro',
  aguardando_audio: 'Falta o áudio',
  em_producao: 'Em produção',
  em_revisao: 'Para conferir',
  aprovado: 'Aprovado',
  erro: 'Com erro',
};

// O mesmo id pode existir em dois perfis: só o par identifica o projeto.
export const chaveDoProjeto = (projeto) => `${projeto.perfil}/${projeto.id}`;

export const nomeDoEstado = (projeto, tarefa) => (tarefa ? 'Gerando' : (NOMES_DE_ESTADO[projeto.status] ?? projeto.status));

export function escolherVideoCompleto(manifesto) {
  const { caminhos, etapas } = manifesto;
  const final = caminhos.output_final_mp4 && etapas.final.status === 'concluido' ? caminhos.output_final_mp4 : null;
  const previa = caminhos.previa_mp4 && !manifesto.intermediarios_limpos ? caminhos.previa_mp4 : null;
  const finalEhMaisNovo = final && (!previa || (etapas.final.concluido_em ?? '') >= (etapas.previa.concluido_em ?? ''));
  if (finalEhMaisNovo) return { caminho: final, versao: etapas.final.concluido_em, rotulo: 'Vídeo final', ehFinal: true };
  if (!previa) return null;
  return { caminho: `${caminhos.pasta_projeto}/${previa}`, versao: etapas.previa.concluido_em, rotulo: 'Prévia', ehFinal: false };
}

export const contarItens = (manifesto, situacao) =>
  (manifesto.qualidade?.itens ?? []).filter((item) => item.status === situacao).length;

export const plural = (quantidade, um, muitos) => `${quantidade} ${quantidade === 1 ? um : muitos}`;

function proximaDaRevisao(manifesto) {
  const falhas = contarItens(manifesto, 'falha');
  if (falhas) return { texto: `A conferência achou ${plural(falhas, 'falha', 'falhas')}. Peça o ajuste ao agente.`, rotulo: 'Ver as falhas', acao: 'ver-qualidade' };
  const avisos = contarItens(manifesto, 'aviso');
  const ressalva = avisos ? ` Há ${plural(avisos, 'aviso', 'avisos')} em Qualidade.` : '';
  if (escolherVideoCompleto(manifesto)?.ehFinal) return { texto: `Vídeo pronto para você conferir.${ressalva}`, rotulo: 'Aprovar', acao: 'aprovar' };
  return { texto: `Prévia pronta para você conferir.${ressalva}`, rotulo: 'Gerar vídeo final', acao: 'gerar-final' };
}

// Devolve uma só próxima ação: é a primeira coisa que a pessoa quer saber.
export function decidirProximaAcao(detalhe, entrada) {
  const { manifesto, tarefaAtiva } = detalhe;
  if (tarefaAtiva) return { texto: 'O computador está trabalhando. Você não precisa fazer nada.' };
  switch (manifesto.status) {
    case 'aguardando_roteiro':
      return { texto: 'Falta o roteiro. Peça ao agente para escrever.', rotulo: 'Copiar pedido para o agente', acao: 'copiar-pedido' };
    case 'aguardando_audio':
      return entrada.audios.length
        ? { texto: `Falta o áudio. Há um em input/: ${entrada.audios[0]}`, rotulo: 'Usar este áudio', acao: 'usar-audio' }
        : { texto: 'Falta o áudio. Arraste o arquivo para cá.', rotulo: 'Escolher arquivo', acao: 'escolher-arquivo' };
    case 'em_revisao':
      return proximaDaRevisao(manifesto);
    case 'aprovado':
      return { texto: `Vídeo aprovado. Está em ${manifesto.caminhos.output_final_mp4 ?? 'output/'}. Nada pendente.` };
    case 'erro':
      return { texto: 'A produção parou num erro. Peça ao agente para corrigir.', rotulo: 'Copiar pedido para o agente', acao: 'copiar-pedido' };
    default:
      return { texto: 'Tudo certo para gerar a prévia.', rotulo: 'Gerar prévia', acao: 'gerar-previa' };
  }
}

export function montarPedidoAoAgente(manifesto) {
  const pasta = manifesto.caminhos.pasta_projeto;
  if (manifesto.status === 'aguardando_roteiro') {
    return `Continue o projeto ${chaveDoProjeto(manifesto)} (${pasta}): pesquise o tema "${manifesto.tema_inicial ?? manifesto.titulo}", escreva o roteiro.txt conforme perfis/${manifesto.perfil}/REGRAS.md e atualize o projeto.`;
  }
  return `O projeto ${chaveDoProjeto(manifesto)} (${pasta}) parou com erro. Leia o manifesto.json e os recados.md, corrija e continue.`;
}
