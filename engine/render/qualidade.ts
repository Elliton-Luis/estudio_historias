import { existsSync, writeFileSync } from 'node:fs';
import type {
  ItemVerificacaoQualidade,
  ModoVozProjeto,
  PerfilVideo,
  RelatorioQualidade,
  RoteiroParsed,
  TimelineProjeto,
} from '../contratos.ts';
import { validarRoteiroContraPerfil } from '../roteiro/validar.ts';
import { listarAvisosDeQualidade } from './avisos_de_qualidade.ts';
import { medirAudioEbur128, medirBrilhoMedioYavg, medirDuracaoAudio, medirVideoFfprobe } from './medicoes_de_midia.ts';

// Avalia criterios automaticos de qualidade do perfil. Render concluido != video aprovado.
// Passa de 40 linhas: é a lista de critérios na ordem em que o relatório os mostra.
export async function avaliarQualidadeProjeto(opts: {
  caminhoVideoMp4: string;
  caminhoAudioWav: string;
  alvo: 'previa' | 'final';
  escalaEsperada: number;
  roteiro: RoteiroParsed;
  timeline: TimelineProjeto;
  perfil: PerfilVideo;
  modoVoz: ModoVozProjeto;
  cenasSemImagem?: string[];
  salvarEmJson?: string;
}): Promise<RelatorioQualidade> {
  const { caminhoVideoMp4, caminhoAudioWav, alvo, escalaEsperada, roteiro, timeline, perfil, modoVoz } = opts;
  if (!existsSync(caminhoVideoMp4)) throw new Error(`Vídeo não encontrado para validação: ${caminhoVideoMp4}`);
  if (!existsSync(caminhoAudioWav)) throw new Error(`Áudio não encontrado para validação: ${caminhoAudioWav}`);

  const q = perfil.qualidade;
  const itens: ItemVerificacaoQualidade[] = [];

  // 1. Regras de roteiro do perfil
  const valRot = validarRoteiroContraPerfil(roteiro, perfil, modoVoz);
  for (const err of valRot.erros) {
    itens.push({ codigo: 'roteiro_regra', categoria: 'roteiro', status: 'falha', mensagem: err });
  }
  for (const av of valRot.avisos) {
    itens.push({ codigo: 'roteiro_limite', categoria: 'roteiro', status: 'aviso', mensagem: av });
  }
  if (valRot.erros.length === 0 && valRot.avisos.length === 0) {
    itens.push({
      codigo: 'roteiro_conformidade',
      categoria: 'roteiro',
      status: 'ok',
      mensagem: `Roteiro compatível com os limites de "${perfil.id}" (${roteiro.cenas.length} cenas).`,
    });
  }

  // 2. Metricas de Video
  const [vid, durAudio, brilho, aud] = await Promise.all([
    medirVideoFfprobe(caminhoVideoMp4),
    medirDuracaoAudio(caminhoAudioWav),
    medirBrilhoMedioYavg(caminhoVideoMp4),
    medirAudioEbur128(caminhoAudioWav, timeline),
  ]);
  const largEsp = Math.round(timeline.formato.largura * escalaEsperada);
  const altEsp = Math.round(timeline.formato.altura * escalaEsperada);

  const resOk = vid.largura === largEsp && vid.altura === altEsp;
  itens.push({
    codigo: 'video_resolucao',
    categoria: 'video',
    status: resOk ? 'ok' : 'falha',
    mensagem: resOk
      ? `Resolução verificada (${vid.largura}×${vid.altura} @ ${vid.fps} fps).`
      : `Resolução divergente: obtido ${vid.largura}×${vid.altura}, esperado ${largEsp}×${altEsp}.`,
    valor_medido: `${vid.largura}x${vid.altura}`,
    limite_esperado: `${largEsp}x${altEsp}`,
  });

  const desvioDur = Math.abs(vid.duracao_s - durAudio);
  itens.push({
    codigo: 'sincronia_duracao',
    categoria: 'video',
    status: desvioDur <= 0.35 ? 'ok' : desvioDur <= 0.8 ? 'aviso' : 'falha',
    mensagem: `Duração vídeo (${vid.duracao_s.toFixed(2)}s) × áudio (${durAudio.toFixed(2)}s), desvio ${desvioDur.toFixed(2)}s.`,
    valor_medido: Number(desvioDur.toFixed(2)),
    limite_esperado: '<= 0.35s',
  });

  if (brilho !== null) {
    const brilhoOk = brilho >= q.brilho_min_yavg && brilho <= q.brilho_max_yavg;
    itens.push({
      codigo: 'video_brilho',
      categoria: 'video',
      status: brilhoOk ? 'ok' : 'aviso',
      mensagem: brilhoOk
        ? `Luminância média dentro da identidade do perfil (YAVG ${brilho}).`
        : `Luminância média fora da faixa típica do perfil (YAVG ${brilho}, faixa ${q.brilho_min_yavg}..${q.brilho_max_yavg}).`,
      valor_medido: brilho,
      limite_esperado: `${q.brilho_min_yavg}..${q.brilho_max_yavg}`,
    });
  }

  // 3. Metricas de Audio (LUFS, True Peak, Margem Fala x Fundo)
  if (aud.true_peak_dbtp !== null) {
    const tpOk = aud.true_peak_dbtp <= q.true_peak_max_dbtp + 0.2;
    itens.push({
      codigo: 'audio_true_peak',
      categoria: 'audio',
      status: tpOk ? 'ok' : 'falha',
      mensagem: tpOk
        ? `True Peak seguro (${aud.true_peak_dbtp.toFixed(1)} dBTP <= ${q.true_peak_max_dbtp} dBTP).`
        : `True Peak acima do teto (${aud.true_peak_dbtp.toFixed(1)} dBTP > ${q.true_peak_max_dbtp} dBTP).`,
      valor_medido: aud.true_peak_dbtp,
      limite_esperado: `<= ${q.true_peak_max_dbtp} dBTP`,
    });
  }

  if (aud.lufs_integrado !== null) {
    if (timeline.falas.length > 0 || timeline.audio_unico) {
      const diffLufs = Math.abs(aud.lufs_integrado - q.lufs_alvo_com_voz);
      const statusLufs = diffLufs <= q.tolerancia_lufs ? 'ok' : diffLufs <= q.tolerancia_lufs * 1.8 ? 'aviso' : 'falha';
      itens.push({
        codigo: 'audio_loudness_voz',
        categoria: 'audio',
        status: statusLufs,
        mensagem: `Loudness integrado: ${aud.lufs_integrado.toFixed(1)} LUFS (alvo ${q.lufs_alvo_com_voz} ± ${q.tolerancia_lufs} LUFS).`,
        valor_medido: aud.lufs_integrado,
        limite_esperado: `${q.lufs_alvo_com_voz} ± ${q.tolerancia_lufs} LUFS`,
      });
    } else if (timeline.sons.length > 0) {
      const foleyAudivel = aud.lufs_integrado >= q.lufs_min_sem_voz || (aud.true_peak_dbtp !== null && aud.true_peak_dbtp >= -32);
      itens.push({
        codigo: 'audio_loudness_foley',
        categoria: 'audio',
        status: foleyAudivel ? 'ok' : 'aviso',
        mensagem: foleyAudivel
          ? `Foley presente e equilibrado (integrado ${aud.lufs_integrado.toFixed(1)} LUFS, pico ${(aud.true_peak_dbtp ?? 0).toFixed(1)} dBTP).`
          : `Loudness de foley muito baixo: ${aud.lufs_integrado.toFixed(1)} LUFS (mínimo ${q.lufs_min_sem_voz} LUFS).`,
        valor_medido: aud.lufs_integrado,
        limite_esperado: `>= ${q.lufs_min_sem_voz} LUFS`,
      });
    }
  }

  if (aud.margem_fala_fundo_db !== null) {
    const okMargem = aud.margem_fala_fundo_db >= q.margem_min_fala_fundo_db;
    itens.push({
      codigo: 'audio_margem_fala_fundo',
      categoria: 'audio',
      status: okMargem ? 'ok' : 'aviso',
      mensagem: `Fala ${aud.margem_fala_fundo_db.toFixed(1)} dB acima do fundo nas pausas (mínimo ${q.margem_min_fala_fundo_db} dB).`,
      valor_medido: aud.margem_fala_fundo_db,
      limite_esperado: `>= ${q.margem_min_fala_fundo_db} dB`,
    });
  }

  itens.push(...listarAvisosDeQualidade(timeline, { ...aud, brilho_medio_yavg: brilho }, opts.cenasSemImagem ?? []));

  const temFalha = itens.some((i) => i.status === 'falha');
  const relatorio: RelatorioQualidade = {
    avaliado_em: new Date().toISOString(),
    alvo_avaliado: alvo,
    aprovavel: !temFalha,
    metricas: {
      duracao_video_s: Number(vid.duracao_s.toFixed(2)),
      duracao_audio_s: Number(durAudio.toFixed(2)),
      largura: vid.largura,
      altura: vid.altura,
      fps: vid.fps,
      bitrate_kbps: vid.bitrate_kbps,
      lufs_integrado: aud.lufs_integrado,
      true_peak_dbtp: aud.true_peak_dbtp,
      margem_fala_fundo_db: aud.margem_fala_fundo_db,
      brilho_medio_yavg: brilho,
    },
    itens,
  };

  if (opts.salvarEmJson) {
    writeFileSync(opts.salvarEmJson, JSON.stringify(relatorio, null, 2) + '\n', 'utf-8');
  }
  return relatorio;
}
