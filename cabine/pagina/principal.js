import { porId, copiarTexto } from './dom.js';
import { lerPulso, lerEstado, lerProjeto, lerRecados } from './api.js';
import { mostrarProjetos, mostrarProjetosInvalidos, mostrarTopo } from './topo.js';
import { chaveDoProjeto } from './situacao.js';
import { mostrarVideo, irParaCena, voltarAoVideoCompleto, instanteAtual } from './video.js';
import { mostrarCenas } from './cenas.js';
import { mostrarRoteiro, ligarRoteiro } from './roteiro.js';
import { mostrarRecados, ligarRecados, citar } from './recados.js';
import { mostrarArquivos, ligarEnvio } from './arquivos.js';
import { mostrarAcervo, ligarBusca } from './acervo.js';
import { mostrarQualidade } from './qualidade.js';
import { ligarJanelas } from './janelas.js';
import { mostrarModelos, ligarModelos } from './modelos.js';
import { fazer, refazerCena, conferirCenaPronta } from './acoes.js';

const INTERVALO_DO_PULSO_MS = 1800;
let idEscolhido = decodeURIComponent(location.hash.slice(1));
let detalhe = null;
let assinatura = '';
let pedidoMaisNovo = 0;

const acoesDaCena = { irPara: irParaCena, citar, refazer: (idCena) => refazerCena(detalhe, idCena, atualizar) };

function escolher(id) {
  idEscolhido = id;
  history.replaceState(null, '', `#${encodeURIComponent(id)}`);
  if (matchMedia('(max-width: 899px)').matches) porId('lateral').open = false;
  atualizar().catch(mostrarDesconexao);
}

async function atualizar() {
  const pedido = ++pedidoMaisNovo;
  const estado = await lerEstado();
  const projeto = estado.projetos.find((p) => chaveDoProjeto(p) === idEscolhido) ?? estado.projetos[0];
  const chave = projeto ? chaveDoProjeto(projeto) : null;
  const [novoDetalhe, respostaDeRecados] = projeto
    ? await Promise.all([lerProjeto(chave), lerRecados(chave).catch(() => ({ recados: [] }))])
    : [null, null];
  // Uma resposta atrasada não pode pintar por cima do projeto escolhido depois.
  if (pedido !== pedidoMaisNovo) return;
  detalhe = novoDetalhe;
  porId('sem-projeto').hidden = Boolean(projeto);
  porId('painel').hidden = !projeto;
  porId('abrir-modelos').hidden = !projeto;
  mostrarModelos(estado.perfis ?? []);
  mostrarProjetosInvalidos(estado.projetos_invalidos ?? []);
  mostrarAcervo(estado.acervo, chave);
  if (!projeto) return;
  idEscolhido = chave;
  mostrarProjetos(estado.projetos, estado.tarefas, chave, escolher);
  mostrarTopo(detalhe, estado.input);
  mostrarVideo(detalhe);
  mostrarCenas(detalhe, acoesDaCena);
  mostrarRoteiro(detalhe);
  mostrarQualidade(detalhe.manifesto);
  mostrarRecados(chave, respostaDeRecados.recados);
  mostrarArquivos(estado.input, detalhe.manifesto, citar);
  conferirCenaPronta(detalhe);
}

function mostrarDesconexao() {
  porId('conexao').textContent = 'Sem resposta da Cabine. Tentando de novo.';
  assinatura = '';
}

async function ouvirPulso() {
  try {
    if (document.visibilityState === 'visible') {
      const pulso = await lerPulso();
      if (pulso.assinatura !== assinatura) {
        await atualizar();
        assinatura = pulso.assinatura;
      }
      porId('conexao').textContent = '';
    }
  } catch {
    mostrarDesconexao();
  }
  setTimeout(ouvirPulso, INTERVALO_DO_PULSO_MS);
}

function ligarBotoes() {
  for (const id of ['gerar-previa', 'gerar-final', 'aprovar', 'copiar-locucao']) {
    porId(id).addEventListener('click', () => fazer(id, detalhe, atualizar));
  }
  porId('acao-principal').addEventListener('click', (evento) => fazer(evento.currentTarget.dataset.acao, detalhe, atualizar));
  porId('voltar-video').addEventListener('click', () => voltarAoVideoCompleto());
  porId('citar-instante').addEventListener('click', () => citar(instanteAtual()));
  porId('citar-roteiro').addEventListener('click', () => citar('roteiro'));
  porId('copiar-exemplo').addEventListener('click', () => copiarTexto(porId('pedido-exemplo').textContent, 'Pedido copiado.'));
}

const telaLarga = matchMedia('(min-width: 900px)');
porId('lateral').open = telaLarga.matches;
telaLarga.addEventListener('change', (evento) => (porId('lateral').open = evento.matches));
ligarBotoes();
ligarRoteiro(atualizar);
ligarRecados(atualizar);
ligarEnvio(atualizar);
ligarBusca(atualizar);
ligarJanelas(atualizar);
ligarModelos();
ouvirPulso();
