import { porId, trocarTexto, mostrarErro, sincronizarLista, criarElemento, avisar } from './dom.js';
import { criarRecado, resolverRecado } from './api.js';

const GERAL = 'geral';
const rascunhos = new Map();
let idAtual = null;
let aoMudar = () => {};

export function descreverAlvo(alvo) {
  const [tipo, ...resto] = alvo.split(':');
  const valor = resto.join(':');
  const nomes = { cena: `a cena ${valor}`, video: `o vídeo em ${valor}`, arquivo: `o arquivo ${valor}`, roteiro: 'o roteiro' };
  return nomes[tipo] ?? 'o projeto';
}

const rascunhoAtual = () => rascunhos.get(idAtual);

function mostrarAlvo() {
  trocarTexto(porId('alvo-recado'), descreverAlvo(rascunhoAtual().alvo));
  porId('limpar-alvo').hidden = rascunhoAtual().alvo === GERAL;
}

export function citar(alvo) {
  rascunhoAtual().alvo = alvo;
  mostrarAlvo();
  porId('texto-recado').focus({ preventScroll: true });
  porId('form-recado').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function criarItem(recado) {
  const id = idAtual;
  const cabecalho = `#${recado.numero}, sobre ${descreverAlvo(recado.alvo)}, ${recado.criado_em}`;
  const filhos = [criarElemento('span', { className: 'suave', textContent: cabecalho }), criarElemento('p')];
  if (!recado.resolvido) {
    const resolver = async () => {
      try {
        await resolverRecado(id, recado.numero);
        await aoMudar();
        porId('texto-recado').focus({ preventScroll: true });
      } catch (falha) {
        avisar(falha.message);
      }
    };
    filhos.push(criarElemento('button', { type: 'button', className: 'botao discreto', textContent: 'Resolver', 'aria-label': `Resolver o recado ${recado.numero}`, aoClicar: resolver }));
  }
  return criarElemento('li', {}, filhos);
}

export function mostrarRecados(idProjeto, recados) {
  if (idAtual !== idProjeto) {
    idAtual = idProjeto;
    if (!rascunhos.has(idProjeto)) rascunhos.set(idProjeto, { alvo: GERAL, texto: '' });
    porId('texto-recado').value = rascunhoAtual().texto;
    mostrarErro(porId('erro-recado'), null);
  }
  mostrarAlvo();
  const chave = (r) => `${idProjeto}/${r.numero}/${r.resolvido}`;
  const resolvidos = recados.filter((r) => r.resolvido);
  for (const [lista, itens] of [['recados-abertos', recados.filter((r) => !r.resolvido)], ['recados-resolvidos', resolvidos]]) {
    sincronizarLista(porId(lista), itens, chave, criarItem, (no, r) => trocarTexto(no.querySelector('p'), r.texto));
  }
  porId('resolvidos').hidden = !resolvidos.length;
  trocarTexto(porId('resumo-resolvidos'), `Resolvidos (${resolvidos.length})`);
}

async function enviar(evento) {
  evento.preventDefault();
  const id = idAtual;
  const rascunho = rascunhoAtual();
  const texto = porId('texto-recado').value.trim();
  if (!texto) return mostrarErro(porId('erro-recado'), 'Escreva o recado antes de enviar.');
  try {
    await criarRecado(id, rascunho.alvo, texto);
    Object.assign(rascunho, { alvo: GERAL, texto: '' });
    if (idAtual === id) {
      porId('texto-recado').value = '';
      mostrarErro(porId('erro-recado'), null);
      mostrarAlvo();
    }
    avisar('Recado gravado no projeto.');
    await aoMudar();
  } catch (falha) {
    mostrarErro(porId('erro-recado'), falha.message);
  }
}

export function ligarRecados(aoGravar) {
  aoMudar = aoGravar;
  porId('form-recado').addEventListener('submit', enviar);
  porId('texto-recado').addEventListener('input', (evento) => (rascunhoAtual().texto = evento.target.value));
  porId('limpar-alvo').addEventListener('click', () => citar(GERAL));
}
