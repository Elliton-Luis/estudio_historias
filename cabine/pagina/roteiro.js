import { porId, trocarTexto, mostrarErro } from './dom.js';
import { lerProjeto, salvarRoteiro } from './api.js';
import { chaveDoProjeto } from './situacao.js';

// Um rascunho por projeto: trocar de projeto não apaga o que não foi salvo.
const rascunhos = new Map();
let idAtual = null;

const campo = () => porId('roteiro');
const estaEditado = (rascunho) => rascunho.texto !== rascunho.base || rascunho.voz !== rascunho.vozBase;
export const haEdicaoNaoSalva = () => [...rascunhos.values()].some(estaEditado);

function pintar(rascunho) {
  if (rascunhos.get(idAtual) !== rascunho) return;
  if (campo().value !== rascunho.texto) campo().value = rascunho.texto;
  porId('voz').value = rascunho.voz;
  const conflito = estaEditado(rascunho) && rascunho.disco !== rascunho.base;
  porId('roteiro-mudou').hidden = !conflito;
  trocarTexto(porId('salvar-roteiro'), conflito ? 'Salvar por cima' : 'Salvar');
  trocarTexto(porId('roteiro-situacao'), estaEditado(rascunho) ? 'Há mudanças não salvas.' : rascunho.salvo ? 'Roteiro salvo.' : '');
}

const rascunhoDoDisco = (texto, voz) => ({ texto, base: texto, disco: texto, voz, vozBase: voz, erro: null, salvo: false });

export function mostrarRoteiro(detalhe) {
  const id = chaveDoProjeto(detalhe.manifesto);
  const disco = detalhe.roteiroTexto.replace(/\r\n/g, '\n');
  const voz = detalhe.manifesto.modo_voz;
  let rascunho = rascunhos.get(id);
  if (!rascunho || !estaEditado(rascunho)) {
    const salvo = rascunho?.salvo && rascunho.base === disco;
    rascunho = { ...rascunhoDoDisco(disco, voz), erro: rascunho?.erro ?? null, salvo };
    rascunhos.set(id, rascunho);
  }
  rascunho.disco = disco;
  if (idAtual !== id) mostrarErro(porId('erro-roteiro'), rascunho.erro);
  idAtual = id;
  porId('salvar-roteiro').disabled = Boolean(detalhe.tarefaAtiva);
  pintar(rascunho);
}

function anotarEdicao() {
  const rascunho = rascunhos.get(idAtual);
  rascunho.texto = campo().value;
  rascunho.voz = porId('voz').value;
  rascunho.salvo = false;
  pintar(rascunho);
}

function recarregar() {
  const rascunho = rascunhos.get(idAtual);
  rascunhos.set(idAtual, rascunhoDoDisco(rascunho.disco, rascunho.vozBase));
  mostrarErro(porId('erro-roteiro'), null);
  pintar(rascunhos.get(idAtual));
  campo().focus();
}

async function salvar(aoSalvar) {
  const id = idAtual;
  const rascunho = rascunhos.get(id);
  const avisoJaVisto = !porId('roteiro-mudou').hidden;
  const { texto, voz } = rascunho;
  try {
    // O agente pode ter gravado depois da última atualização da página.
    rascunho.disco = (await lerProjeto(id)).roteiroTexto.replace(/\r\n/g, '\n');
    if (rascunho.disco !== rascunho.base && !avisoJaVisto) return pintar(rascunho);
    await salvarRoteiro(id, texto, voz);
    const gravado = (await lerProjeto(id)).roteiroTexto.replace(/\r\n/g, '\n');
    const digitouDepois = rascunho.texto !== texto;
    Object.assign(rascunho, { base: gravado, disco: gravado, vozBase: voz, erro: null, salvo: !digitouDepois });
    if (!digitouDepois) rascunho.texto = gravado;
    if (idAtual === id) mostrarErro(porId('erro-roteiro'), null);
    pintar(rascunho);
    await aoSalvar();
  } catch (falha) {
    rascunho.erro = falha.message;
    if (idAtual === id) mostrarErro(porId('erro-roteiro'), falha.message);
  }
}

export function ligarRoteiro(aoSalvar) {
  campo().addEventListener('input', anotarEdicao);
  porId('voz').addEventListener('change', anotarEdicao);
  porId('salvar-roteiro').addEventListener('click', () => salvar(aoSalvar));
  porId('recarregar-roteiro').addEventListener('click', recarregar);
  campo().addEventListener('keydown', (evento) => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key === 's') {
      evento.preventDefault();
      if (!porId('salvar-roteiro').disabled) salvar(aoSalvar);
    }
  });
  window.addEventListener('beforeunload', (evento) => {
    if (haEdicaoNaoSalva()) evento.preventDefault();
  });
}
