import { porId, trocarTexto, criarElemento, avisar } from './dom.js';
import { limpar } from './api.js';

const PALAVRA_DE_CONFIRMACAO = 'CONFIRMAR_LIMPEZA';

export function perguntarAprovacao(manifesto) {
  const janela = porId('janela-aprovar');
  const guardaveis = manifesto.assets.filter((a) => a.tipo !== 'audio_voz');
  porId('campo-guardar').hidden = !guardaveis.length;
  porId('lista-guardar').replaceChildren(
    ...guardaveis.map((a) =>
      criarElemento('label', {}, [
        criarElemento('input', { type: 'checkbox', value: a.id, checked: a.reutilizavel }),
        ` ${a.caminho_no_projeto}`,
      ]),
    ),
  );
  janela.returnValue = 'nao';
  janela.showModal();
  return new Promise((decidir) => {
    janela.addEventListener(
      'close',
      () => {
        const marcados = [...porId('lista-guardar').querySelectorAll('input:checked')].map((campo) => campo.value);
        decidir(janela.returnValue === 'sim' ? marcados : null);
      },
      { once: true },
    );
  });
}

const tamanho = (bytes) => `${(bytes / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;

async function rodarLimpeza(simular, aoApagar) {
  const escopos = [...document.querySelectorAll('input[name=escopo]:checked')].map((campo) => campo.value);
  const saida = porId('resultado-limpeza');
  if (!escopos.length) return trocarTexto(saida, 'Marque pelo menos um item.');
  try {
    const resultado = await limpar({ escopos, simular, confirmacao: porId('confirmacao').value.trim() });
    const verbo = resultado.simulado ? 'Seriam apagados' : 'Apagados';
    trocarTexto(saida, `${verbo} ${resultado.total_arquivos} arquivos (${tamanho(resultado.total_bytes)}).`);
    if (simular) return;
    porId('confirmacao').value = '';
    porId('executar-limpeza').disabled = true;
    avisar('Limpeza concluída.');
    await aoApagar();
  } catch (falha) {
    trocarTexto(saida, falha.message);
  }
}

export function ligarJanelas(aoApagar) {
  for (const botao of document.querySelectorAll('[data-abrir]')) {
    botao.addEventListener('click', () => porId(botao.dataset.abrir).showModal());
  }
  porId('simular').addEventListener('click', () => rodarLimpeza(true, aoApagar));
  porId('confirmacao').addEventListener('input', (evento) => {
    porId('executar-limpeza').disabled = evento.target.value.trim() !== PALAVRA_DE_CONFIRMACAO;
  });
  porId('form-limpeza').addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (!porId('executar-limpeza').disabled) rodarLimpeza(false, aoApagar);
  });
}
