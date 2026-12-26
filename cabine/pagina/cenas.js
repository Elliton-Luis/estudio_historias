import { porId, trocarTexto, sincronizarLista, criarElemento } from './dom.js';
import { enderecoDeMidia } from './api.js';
import { chaveDoProjeto } from './situacao.js';

function criarCena(segmento, acoes) {
  const id = segmento.cena_id;
  return criarElemento('li', {}, [
    criarElemento('button', { type: 'button', className: 'miniatura', aoClicar: () => acoes.irPara(id) }),
    criarElemento('p'),
    criarElemento('button', { type: 'button', className: 'botao citar', textContent: 'Citar', 'aria-label': `Citar a cena ${id}`, aoClicar: () => acoes.citar(`cena:${id}`) }),
    criarElemento('button', { type: 'button', className: 'botao refazer', textContent: 'Refazer prévia', 'aria-label': `Refazer a prévia da cena ${id}`, aoClicar: () => acoes.refazer(id) }),
  ]);
}

function mostrarMiniatura(botao, segmento, manifesto) {
  const rotulo = `Ir para a cena ${segmento.cena_id}`;
  botao.setAttribute('aria-label', rotulo);
  if (!segmento.miniatura || manifesto.intermediarios_limpos) {
    botao.replaceChildren('Sem miniatura');
    return;
  }
  const versao = manifesto.etapas.previa.concluido_em ?? manifesto.atualizado_em;
  const endereco = enderecoDeMidia(`${manifesto.caminhos.pasta_projeto}/${segmento.miniatura}`, versao);
  if (botao.querySelector('img')?.getAttribute('src') !== endereco) {
    botao.replaceChildren(criarElemento('img', { src: endereco, alt: '', loading: 'lazy' }));
  }
}

export function mostrarCenas(detalhe, acoes) {
  const { manifesto, tarefaAtiva } = detalhe;
  porId('secao-cenas').hidden = !manifesto.segmentos.length;
  sincronizarLista(
    porId('lista-cenas'),
    manifesto.segmentos,
    (s) => `${chaveDoProjeto(manifesto)}/${s.cena_id}`,
    (s) => criarCena(s, acoes),
    (no, segmento) => {
      mostrarMiniatura(no.querySelector('.miniatura'), segmento, manifesto);
      trocarTexto(no.querySelector('p'), `${segmento.cena_id}, ${segmento.duracao_s.toLocaleString('pt-BR')} s`);
      no.querySelector('.refazer').disabled = Boolean(tarefaAtiva);
    },
  );
}
