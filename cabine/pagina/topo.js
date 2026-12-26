import { porId, trocarTexto, mostrarErro, sincronizarLista, criarElemento } from './dom.js';
import { decidirProximaAcao, nomeDoEstado, chaveDoProjeto } from './situacao.js';

const resumoDoProjeto = (m) => `${m.proporcao === '9:16' ? 'Vertical' : 'Horizontal'} ${m.proporcao}, perfil ${m.perfil.replace(/_/g, ' ')}`;

export function mostrarProjetos(projetos, tarefas, idAtual, aoEscolher) {
  trocarTexto(porId('lateral').querySelector('summary'), `Projetos (${projetos.length})`);
  sincronizarLista(
    porId('lista-projetos'),
    projetos,
    chaveDoProjeto,
    (p) =>
      criarElemento('li', {}, [
        criarElemento('button', { type: 'button', aoClicar: () => aoEscolher(chaveDoProjeto(p)) }, [
          criarElemento('strong'),
          criarElemento('span', { className: 'suave' }),
        ]),
      ]),
    (no, p) => {
      no.firstChild.setAttribute('aria-current', String(chaveDoProjeto(p) === idAtual));
      trocarTexto(no.querySelector('strong'), p.titulo);
      trocarTexto(no.querySelector('span'), nomeDoEstado(p, tarefas[chaveDoProjeto(p)]));
    },
  );
}

export function mostrarProjetosInvalidos(invalidos) {
  for (const lista of document.querySelectorAll('.invalidos')) {
    sincronizarLista(lista, invalidos, (nome) => nome, (nome) => criarElemento('li', { textContent: `Não abriu: ${nome}` }));
  }
}

function detalharAndamento(manifesto) {
  return Object.values(manifesto.etapas).find((etapa) => etapa.status === 'rodando');
}

export function mostrarTopo(detalhe, entrada) {
  const { manifesto, tarefaAtiva } = detalhe;
  trocarTexto(porId('estado'), nomeDoEstado(manifesto, tarefaAtiva));
  trocarTexto(porId('titulo'), manifesto.titulo);
  trocarTexto(porId('resumo'), resumoDoProjeto(manifesto));

  const erroDaEtapa = Object.values(manifesto.etapas).find((etapa) => etapa.status === 'erro')?.erro;
  const erro = detalhe.erroUltimaTarefa ?? (manifesto.status === 'erro' ? erroDaEtapa : null);
  mostrarErro(porId('erro-tarefa'), tarefaAtiva || !erro ? null : erro);

  const proxima = decidirProximaAcao(detalhe, entrada);
  const andamento = tarefaAtiva ? detalharAndamento(manifesto) : null;
  trocarTexto(porId('proxima'), andamento?.detalhe ? `${proxima.texto} ${andamento.detalhe}` : proxima.texto);
  porId('progresso').hidden = !tarefaAtiva;
  if (andamento) porId('progresso').value = andamento.progresso_pct;

  const principal = porId('acao-principal');
  principal.hidden = !proxima.rotulo;
  principal.dataset.acao = proxima.acao ?? '';
  trocarTexto(principal, proxima.rotulo ?? '');
  ajustarBotoes(detalhe, proxima.acao);
}

function ajustarBotoes(detalhe, acaoPrincipal) {
  const { manifesto, tarefaAtiva } = detalhe;
  const semRoteiro = !detalhe.roteiroTexto;
  const bloqueado = Boolean(tarefaAtiva) || semRoteiro || manifesto.status === 'aguardando_audio';
  const regras = {
    'gerar-previa': bloqueado,
    'gerar-final': bloqueado,
    aprovar: bloqueado || manifesto.status !== 'em_revisao',
    'copiar-locucao': !detalhe.locucaoElevenLabs?.trim(),
  };
  for (const [id, desligado] of Object.entries(regras)) {
    porId(id).hidden = desligado || id === acaoPrincipal;
  }
}
