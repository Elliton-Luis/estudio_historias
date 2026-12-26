import { porId, avisar, copiarTexto } from './dom.js';
import { executar, aprovar, usarAudioDeInput } from './api.js';
import { montarPedidoAoAgente, chaveDoProjeto } from './situacao.js';
import { perguntarAprovacao } from './janelas.js';
import { mostrarPreviaDaCena } from './video.js';

let cenaPedida = null;

async function pedir(promessa, atualizar) {
  try {
    await promessa;
    await atualizar();
  } catch (falha) {
    avisar(falha.message);
  }
}

export function refazerCena(detalhe, idCena, atualizar) {
  const id = chaveDoProjeto(detalhe.manifesto);
  avisar(`Refazendo a prévia da cena ${idCena}.`);
  // Só anota depois da resposta: a atualização pedida em seguida descarta as anteriores, ainda sem a tarefa.
  const pedido = executar(id, 'previa', idCena).then(() => (cenaPedida = { id, idCena }));
  return pedir(pedido, atualizar);
}

export function conferirCenaPronta(detalhe) {
  if (!cenaPedida || cenaPedida.id !== chaveDoProjeto(detalhe.manifesto) || detalhe.tarefaAtiva) return;
  const { idCena } = cenaPedida;
  cenaPedida = null;
  if (!detalhe.erroUltimaTarefa && detalhe.manifesto.caminhos.previa_cena_mp4) mostrarPreviaDaCena(detalhe, idCena);
}

export async function fazer(acao, detalhe, atualizar) {
  const { manifesto } = detalhe;
  const id = chaveDoProjeto(manifesto);
  if (acao === 'gerar-previa') return pedir(executar(id, 'previa'), atualizar);
  if (acao === 'gerar-final') return pedir(executar(id, 'final'), atualizar);
  if (acao === 'usar-audio') return pedir(usarAudioDeInput(id), atualizar);
  if (acao === 'escolher-arquivo') return porId('escolher-arquivo').click();
  if (acao === 'copiar-pedido') return copiarTexto(montarPedidoAoAgente(manifesto), 'Pedido copiado. Cole no chat do agente.');
  if (acao === 'copiar-locucao') return copiarTexto(detalhe.locucaoElevenLabs, 'Texto da locução copiado.');
  if (acao === 'ver-qualidade') {
    porId('qualidade').open = true;
    porId('qualidade-resumo').focus();
    return porId('qualidade').scrollIntoView({ behavior: 'smooth' });
  }
  if (acao !== 'aprovar') return;
  const guardar = await perguntarAprovacao(manifesto);
  if (guardar) await pedir(aprovar(id, guardar), atualizar);
}
