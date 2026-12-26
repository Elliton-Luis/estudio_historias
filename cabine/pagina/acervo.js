import { porId, trocarTexto, sincronizarLista, criarElemento, avisar } from './dom.js';
import { plural } from './situacao.js';
import { buscarFotos, usarFoto, enderecoDeMidia } from './api.js';

const PREFIXO_LOCAL = 'local://';
let idProjeto = null;

function enderecoDaFoto(url) {
  if (url.startsWith(PREFIXO_LOCAL)) return enderecoDeMidia(url.slice(PREFIXO_LOCAL.length));
  return url.startsWith('https://') ? url : '';
}

function criarFoto(foto, aoUsar) {
  const usar = async () => {
    if (!idProjeto) return avisar('Ainda não há projeto para receber a foto.');
    try {
      await usarFoto(idProjeto, foto);
      avisar('Foto adicionada ao projeto.');
      await aoUsar();
    } catch (falha) {
      avisar(falha.message);
    }
  };
  return criarElemento('li', {}, [
    criarElemento('img', { src: enderecoDaFoto(foto.url_download), alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' }),
    criarElemento('p', { textContent: foto.titulo }),
    criarElemento('p', { className: 'suave', textContent: `${foto.provedor}, ${foto.licenca}` }),
    criarElemento('button', { type: 'button', className: 'botao', textContent: 'Usar no projeto', 'aria-label': `Usar no projeto: ${foto.titulo}`, aoClicar: usar }),
  ]);
}

export function mostrarAcervo(acervo, id) {
  idProjeto = id;
  const itens = acervo?.itens ?? [];
  porId('acervo-vazio').hidden = itens.length > 0;
  sincronizarLista(porId('lista-acervo'), itens, (item) => item.caminho_relativo, (item) =>
    criarElemento('li', {}, [
      ...(item.tipo === 'imagem' ? [criarElemento('img', { src: enderecoDeMidia(item.caminho_relativo), alt: '', loading: 'lazy' })] : []),
      criarElemento('p', { textContent: item.caminho_relativo }),
      criarElemento('p', { className: 'suave', textContent: `${item.tipo}, ${item.licenca}` }),
    ]),
  );
}

export function ligarBusca(aoUsar) {
  porId('form-busca').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const consulta = porId('busca').value.trim();
    if (!consulta) return;
    const situacao = porId('busca-situacao');
    trocarTexto(situacao, 'Buscando...');
    porId('lista-fotos').replaceChildren();
    try {
      const { resultados } = await buscarFotos(consulta);
      trocarTexto(situacao, resultados.length ? `${plural(resultados.length, 'resultado', 'resultados')}.` : 'Nenhuma foto livre encontrada.');
      porId('lista-fotos').replaceChildren(...resultados.map((foto) => criarFoto(foto, aoUsar)));
    } catch (falha) {
      trocarTexto(situacao, falha.message);
    }
  });
}
