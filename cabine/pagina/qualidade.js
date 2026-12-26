import { porId, trocarTexto, criarElemento } from './dom.js';
import { contarItens, plural } from './situacao.js';

const ORDEM = { falha: 0, aviso: 1, ok: 2 };
const NOMES = { falha: 'Falha', aviso: 'Aviso', ok: 'Certo' };

const medir = (valor, unidade) => (valor === null || valor === undefined ? 'sem medida' : `${valor} ${unidade}`.trim());

function listarMedidas(m) {
  return [
    ['Formato', `${m.largura} x ${m.altura}, ${m.fps} quadros por segundo`],
    ['Duração', medir(m.duracao_video_s, 's')],
    ['Volume', medir(m.lufs_integrado, 'LUFS')],
    ['Pico', medir(m.true_peak_dbtp, 'dBTP')],
    ['Fala sobre o fundo', medir(m.margem_fala_fundo_db, 'dB')],
    ['Brilho', medir(m.brilho_medio_yavg, '')],
  ];
}

export function mostrarQualidade(manifesto) {
  const relatorio = manifesto.qualidade;
  porId('qualidade').hidden = !relatorio;
  if (!relatorio) return;
  const alvo = relatorio.alvo_avaliado === 'final' ? 'vídeo final' : 'prévia';
  trocarTexto(porId('qualidade-resumo'), `Qualidade (${alvo}): ${plural(contarItens(manifesto, 'falha'), 'falha', 'falhas')}, ${plural(contarItens(manifesto, 'aviso'), 'aviso', 'avisos')}`);
  const itens = [...relatorio.itens].sort((a, b) => ORDEM[a.status] - ORDEM[b.status]);
  porId('qualidade-itens').replaceChildren(
    ...itens.map((item) =>
      criarElemento('li', { className: item.status }, [criarElemento('strong', { textContent: `${NOMES[item.status]}: ` }), item.mensagem]),
    ),
  );
  porId('qualidade-medidas').replaceChildren(
    ...listarMedidas(relatorio.metricas).flatMap(([nome, valor]) => [
      criarElemento('dt', { textContent: nome }),
      criarElemento('dd', { textContent: valor }),
    ]),
  );
}
