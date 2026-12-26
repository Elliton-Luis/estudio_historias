import type { ItemVerificacaoQualidade, TimelineProjeto } from '../contratos.ts';

type Medidas = {
  true_peak_dbtp: number | null;
  lufs_integrado: number | null;
  brilho_medio_yavg: number | null;
};

const aviso = (
  codigo: string,
  categoria: ItemVerificacaoQualidade['categoria'],
  mensagem: string,
): ItemVerificacaoQualidade => ({ codigo, categoria, status: 'aviso', mensagem });

export function listarAvisosDeQualidade(
  timeline: TimelineProjeto,
  medidas: Medidas,
  cenasSemImagem: string[],
): ItemVerificacaoQualidade[] {
  const itens = cenasSemImagem.map((id) => aviso('midia_imagem_ausente', 'video', `Cena "${id}" está sem imagem.`));
  if (timeline.metodo_alinhamento === 'proporcional') {
    itens.push(
      aviso(
        'audio_sincronia_estimada',
        'audio',
        'Sincronia das palavras estimada, sem alinhamento fonético. Confira as legendas ouvindo o vídeo.',
      ),
    );
  }

  const temSomEsperado = Boolean(
    timeline.falas.length || timeline.audio_unico || timeline.sons.length || timeline.musica,
  );
  const ausentes: [boolean, ItemVerificacaoQualidade['categoria'], string][] = [
    [temSomEsperado && medidas.true_peak_dbtp === null, 'audio', 'o True Peak'],
    [temSomEsperado && medidas.lufs_integrado === null, 'audio', 'o LUFS'],
    [medidas.brilho_medio_yavg === null, 'video', 'o brilho'],
  ];
  for (const [ausente, categoria, medida] of ausentes) {
    if (ausente) itens.push(aviso('medicao_ausente', categoria, `Não foi possível medir ${medida}.`));
  }
  return itens;
}
