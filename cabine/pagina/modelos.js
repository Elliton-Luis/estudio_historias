import { porId, trocarTexto, sincronizarLista, criarElemento, copiarTexto } from './dom.js';

const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const visiveis = new Set();
const telaEstreita = matchMedia('(max-width: 599px)');
const ehVertical = (perfil) => perfil.proporcao_padrao === '9:16';
let perfisMostrados = [];
const tocar = (video) => video.play().catch(() => {});
const janelaAberta = () => porId('janela-modelo').open;

const observador = new IntersectionObserver((entradas) => {
  for (const { target: video, isIntersecting } of entradas) {
    if (isIntersecting) visiveis.add(video);
    else visiveis.delete(video);
    if (isIntersecting && !semMovimento.matches && !janelaAberta()) tocar(video);
    else video.pause();
  }
}, { threshold: 0.3 });

const pedidoDoModelo = (perfil) => `Crie um vídeo com o modelo ${perfil.id} (regras em perfis/${perfil.id}/REGRAS.md). O tema é: `;

// O foco por teclado segue a ordem do documento: ela precisa ser a das linhas da grade.
function ordenarComoSeVe(perfis) {
  const verticais = perfis.filter(ehVertical);
  const horizontais = perfis.filter((perfil) => !ehVertical(perfil));
  if (telaEstreita.matches) return [...verticais, ...horizontais];
  const linhas = Math.max(verticais.length, horizontais.length);
  return Array.from({ length: linhas }, (_, i) => [verticais[i], horizontais[i]]).flat().filter(Boolean);
}

function ampliar(perfil) {
  visiveis.forEach((video) => video.pause());
  const grande = porId('video-do-modelo');
  trocarTexto(porId('titulo-modelo'), perfil.nome);
  grande.style.setProperty('--proporcao', ehVertical(perfil) ? '0.5625' : '1.7778');
  grande.src = perfil.video_exemplo;
  porId('janela-modelo').showModal();
  tocar(grande);
}

function criarExemplo(perfil) {
  const video = criarElemento('video', { muted: true, loop: true, playsInline: true, preload: 'metadata', src: perfil.video_exemplo, tabIndex: -1 });
  observador.observe(video);
  const moldura = criarElemento('button', { type: 'button', className: 'moldura', 'aria-label': `Ampliar o exemplo de ${perfil.nome}, com som`, aoClicar: () => ampliar(perfil) }, [video]);
  const alternar = criarElemento('button', { type: 'button', className: 'botao discreto tocar', textContent: 'Tocar', 'aria-label': `Tocar o exemplo de ${perfil.nome}` });
  alternar.addEventListener('click', () => (video.paused ? tocar(video) : video.pause()));
  for (const [evento, texto] of [['play', 'Parar'], ['pause', 'Tocar']]) {
    video.addEventListener(evento, () => {
      alternar.textContent = texto;
      alternar.setAttribute('aria-label', `${texto} o exemplo de ${perfil.nome}`);
    });
  }
  return [moldura, alternar];
}

function criarModelo(perfil) {
  const usar = () => copiarTexto(pedidoDoModelo(perfil), 'Pedido copiado. Cole no chat do agente e diga o tema.');
  // A orientação vem do perfil: o cartão já nasce no tamanho certo, sem pular quando o vídeo carrega.
  return criarElemento('li', { className: ehVertical(perfil) ? 'vertical' : 'horizontal' }, [
    ...(perfil.video_exemplo ? criarExemplo(perfil) : []),
    criarElemento('h3', { textContent: perfil.nome }),
    criarElemento('button', { type: 'button', className: 'botao usar', textContent: 'Usar este modelo', 'aria-label': `Usar este modelo: ${perfil.nome}`, aoClicar: usar }),
  ]);
}

export function mostrarModelos(perfis) {
  perfisMostrados = perfis;
  const ordenados = ordenarComoSeVe(perfis);
  // Mover o cartão no documento tira o foco dele.
  const focado = document.activeElement;
  for (const lista of document.querySelectorAll('.modelos')) {
    sincronizarLista(porId(lista.id), ordenados, (p) => `${p.id}/${p.video_exemplo}`, criarModelo);
  }
  if (focado !== document.activeElement && focado.isConnected) focado.focus({ preventScroll: true });
}

export function ligarModelos() {
  telaEstreita.addEventListener('change', () => mostrarModelos(perfisMostrados));
  porId('janela-modelo').addEventListener('close', () => {
    const grande = porId('video-do-modelo');
    grande.removeAttribute('src');
    grande.load();
    if (!semMovimento.matches) visiveis.forEach(tocar);
  });
}
