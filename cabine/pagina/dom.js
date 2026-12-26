export const porId = (id) => document.getElementById(id);

const DURACAO_DO_AVISO_MS = 5000;
let temporizadorDoAviso;

// Todo texto entra por textContent: os dados do projeto nunca viram HTML.
export function criarElemento(tag, propriedades = {}, filhos = []) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(propriedades)) {
    if (nome === 'aoClicar') elemento.addEventListener('click', valor);
    else if (nome in elemento) elemento[nome] = valor;
    else elemento.setAttribute(nome, valor);
  }
  elemento.append(...filhos);
  return elemento;
}

export function trocarTexto(elemento, texto) {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}

// Mantém os nós existentes para a atualização automática não perder foco nem rolagem.
export function sincronizarLista(lista, itens, chaveDe, criar, atualizar) {
  const existentes = new Map([...lista.children].map((no) => [no.dataset.chave, no]));
  itens.forEach((item, posicao) => {
    const chave = String(chaveDe(item));
    const no = existentes.get(chave) ?? criar(item);
    existentes.delete(chave);
    no.dataset.chave = chave;
    atualizar?.(no, item);
    if (lista.children[posicao] !== no) lista.insertBefore(no, lista.children[posicao] ?? null);
  });
  existentes.forEach((no) => no.remove());
}

// O popover fica acima das janelas modais; reabrir põe o aviso no topo de novo.
export function avisar(mensagem) {
  const aviso = porId('aviso');
  aviso.hidePopover();
  aviso.textContent = mensagem;
  aviso.showPopover();
  clearTimeout(temporizadorDoAviso);
  temporizadorDoAviso = setTimeout(() => aviso.hidePopover(), DURACAO_DO_AVISO_MS);
}

export async function copiarTexto(texto, confirmacao) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(confirmacao);
  } catch {
    avisar('O navegador não deixou copiar. Selecione o texto e copie à mão.');
  }
}

export function mostrarErro(elemento, mensagem) {
  elemento.hidden = !mensagem;
  trocarTexto(elemento, mensagem ?? '');
}
