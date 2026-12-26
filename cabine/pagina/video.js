import { porId, trocarTexto } from './dom.js';
import { enderecoDeMidia } from './api.js';
import { escolherVideoCompleto, chaveDoProjeto } from './situacao.js';

const video = () => porId('video');
let projetoMostrado = null;
let cenaEmPrevia = null;
let ultimoDetalhe = null;

export function inicioDaCena(manifesto, idCena) {
  const posicao = manifesto.segmentos.findIndex((s) => s.cena_id === idCena);
  return manifesto.segmentos.slice(0, Math.max(0, posicao)).reduce((soma, s) => soma + s.duracao_s, 0);
}

// Trocar o arquivo não pode devolver a pessoa ao começo do vídeo.
function trocarFonte(endereco, inicio) {
  const player = video();
  if (player.getAttribute('src') === endereco) return;
  const tocando = !player.paused;
  player.addEventListener(
    'loadedmetadata',
    () => {
      player.currentTime = Math.min(inicio, player.duration || 0);
      if (tocando) player.play().catch(() => {});
    },
    { once: true },
  );
  player.src = endereco;
}

export function mostrarVideo(detalhe) {
  const { manifesto, tarefaAtiva } = detalhe;
  const mudouDeProjeto = projetoMostrado !== chaveDoProjeto(manifesto);
  if (mudouDeProjeto) {
    cenaEmPrevia = null;
    video().removeAttribute('src');
    video().load();
  }
  projetoMostrado = chaveDoProjeto(manifesto);
  video().style.setProperty('--proporcao', manifesto.proporcao === '9:16' ? '0.5625' : '1.7778');
  ultimoDetalhe = detalhe;
  porId('voltar-video').hidden = !cenaEmPrevia;

  // Durante a tarefa o arquivo pode estar sendo reescrito: não troca o que já está na tela.
  const completo = escolherVideoCompleto(manifesto);
  if (!cenaEmPrevia && completo && (!tarefaAtiva || !video().hasAttribute('src'))) {
    trocarFonte(enderecoDeMidia(completo.caminho, completo.versao), mudouDeProjeto ? 0 : video().currentTime);
  }
  const temVideo = video().hasAttribute('src');
  porId('secao-video').hidden = !temVideo;
  const rotulo = cenaEmPrevia ? `Prévia só da cena ${cenaEmPrevia}` : (completo?.rotulo ?? 'Vídeo');
  trocarTexto(porId('rotulo-video'), rotulo);
}

export function mostrarPreviaDaCena(detalhe, idCena) {
  const { caminhos, atualizado_em: versao } = detalhe.manifesto;
  cenaEmPrevia = idCena;
  trocarFonte(enderecoDeMidia(`${caminhos.pasta_projeto}/${caminhos.previa_cena_mp4}`, versao), 0);
  mostrarVideo(detalhe);
}

export function voltarAoVideoCompleto(segundo = 0) {
  if (!cenaEmPrevia) return;
  cenaEmPrevia = null;
  video().removeAttribute('src');
  mostrarVideo(ultimoDetalhe);
  video().addEventListener('loadedmetadata', () => (video().currentTime = segundo), { once: true });
}

export function irParaCena(idCena) {
  const segundo = inicioDaCena(ultimoDetalhe.manifesto, idCena);
  if (cenaEmPrevia) voltarAoVideoCompleto(segundo);
  else if (video().hasAttribute('src')) video().currentTime = segundo;
  porId('secao-video').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function instanteAtual() {
  const base = cenaEmPrevia ? inicioDaCena(ultimoDetalhe.manifesto, cenaEmPrevia) : 0;
  const total = Math.floor(base + video().currentTime);
  const doisDigitos = (numero) => String(numero).padStart(2, '0');
  return `video:${doisDigitos(Math.floor(total / 60))}:${doisDigitos(total % 60)}`;
}
