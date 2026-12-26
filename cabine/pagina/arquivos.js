import { porId, sincronizarLista, criarElemento, avisar } from './dom.js';
import { enviarParaInput } from './api.js';

const ehArrasteDeArquivo = (evento) => evento.dataTransfer?.types.includes('Files');

async function enviar(arquivos, aoEnviar) {
  const lista = [...arquivos];
  if (!lista.length) return;
  avisar(`Enviando ${lista.length === 1 ? lista[0].name : `${lista.length} arquivos`}...`);
  try {
    for (const arquivo of lista) await enviarParaInput(arquivo);
    avisar('Arquivo recebido em input/.');
  } catch (falha) {
    avisar(falha.message);
  }
  await aoEnviar();
}

export function ligarEnvio(aoEnviar) {
  const campo = porId('escolher-arquivo');
  campo.addEventListener('change', async () => {
    await enviar(campo.files, aoEnviar);
    campo.value = '';
  });
  let camadas = 0;
  const marcar = (ativo) => (porId('solte-aqui').hidden = !ativo);
  window.addEventListener('dragenter', (evento) => {
    if (!ehArrasteDeArquivo(evento)) return;
    camadas += 1;
    marcar(true);
  });
  window.addEventListener('dragleave', (evento) => {
    if (!ehArrasteDeArquivo(evento)) return;
    camadas -= 1;
    marcar(camadas > 0);
  });
  window.addEventListener('dragover', (evento) => {
    if (ehArrasteDeArquivo(evento)) evento.preventDefault();
  });
  window.addEventListener('drop', (evento) => {
    if (!ehArrasteDeArquivo(evento)) return;
    evento.preventDefault();
    camadas = 0;
    marcar(false);
    enviar(evento.dataTransfer.files, aoEnviar);
  });
}

const criarArquivo = (nome, citar) =>
  criarElemento('li', {}, [
    criarElemento('span', { textContent: nome }),
    criarElemento('button', { type: 'button', className: 'botao discreto', textContent: 'Citar', 'aria-label': `Citar o arquivo ${nome}`, aoClicar: () => citar(`arquivo:${nome}`) }),
  ]);

export function mostrarArquivos(entrada, manifesto, citar) {
  const esperando = [...entrada.roteiros, ...entrada.audios, ...entrada.imagens, ...entrada.outros];
  const doProjeto = [...new Set(manifesto.assets.map((a) => a.caminho_no_projeto.split('/').pop()))];
  porId('input-vazio').hidden = esperando.length > 0;
  porId('titulo-do-projeto').hidden = !doProjeto.length;
  for (const [lista, nomes] of [['lista-input', esperando], ['lista-do-projeto', doProjeto]]) {
    sincronizarLista(porId(lista), nomes, (nome) => nome, (nome) => criarArquivo(nome, citar));
  }
}
