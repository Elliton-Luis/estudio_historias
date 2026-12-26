import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto, PerfilVideo, RoteiroParsed, TimelineProjeto } from '../contratos.ts';
import { aplicarVinculosDeImagens, listarCenasSemImagem } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { avaliarQualidadeProjeto } from '../render/qualidade.ts';
import {
  calcularHashAudio,
  lerRoteiroDoProjeto,
  lerTimelineEmCache,
  mixarTimelineDoProjeto,
  montarTimelineDoProjeto,
  salvarTimelineEmCache,
} from './timeline_do_projeto.ts';

export async function registrarQualidade(
  manifesto: ManifestoProjeto,
  opcoes: {
    caminhoVideoMp4: string;
    alvo: 'previa' | 'final';
    escalaEsperada: number;
    roteiro: RoteiroParsed;
    timeline: TimelineProjeto;
    perfil: PerfilVideo;
    cenasSemImagem: string[];
  },
): Promise<void> {
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const relatorio = await avaliarQualidadeProjeto({
    ...opcoes,
    caminhoAudioWav: path.join(pastaAbs, 'audio_final.wav'),
    modoVoz: manifesto.modo_voz,
    salvarEmJson: path.join(pastaAbs, 'qualidade.json'),
  });

  manifesto.qualidade = relatorio;
  manifesto.caminhos.qualidade_json = 'qualidade.json';
  manifesto.etapas.qualidade = {
    status: relatorio.aprovavel ? 'concluido' : 'erro',
    progresso_pct: 100,
    concluido_em: new Date().toISOString(),
    detalhe: relatorio.aprovavel
      ? `Aprovável (${relatorio.itens.filter((i) => i.status === 'ok').length} verificações OK). Aguardando aprovação final.`
      : 'Foram encontradas falhas nos critérios de qualidade. Revise antes de aprovar.',
  };
}

// Verdadeiro quando o relatório é de prévia ou é mais velho que o vídeo final.
export function precisaReavaliarFinal(manifesto: ManifestoProjeto): boolean {
  const relatorio = manifesto.qualidade;
  return (
    relatorio?.alvo_avaliado !== 'final' || relatorio.avaliado_em < (manifesto.etapas.final.concluido_em ?? '')
  );
}

// Avalia o MP4 final existente sem renderizar. Só vale depois de verificarFinalAtualizado.
export async function reavaliarVideoFinal(manifesto: ManifestoProjeto): Promise<void> {
  const perfil = carregarPerfil(manifesto.perfil);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  mkdirSync(path.join(pastaAbs, 'intermediarios'), { recursive: true });
  const { textoRoteiro, roteiro } = lerRoteiroDoProjeto(manifesto, perfil, pastaAbs);
  aplicarVinculosDeImagens(roteiro, manifesto.imagens_por_cena);

  const hashAudioIn = calcularHashAudio(textoRoteiro, roteiro, manifesto, perfil, pastaAbs);
  let timeline = lerTimelineEmCache(manifesto, hashAudioIn, roteiro, pastaAbs);
  if (!timeline) {
    // O audio_final.wav pode ser de uma prévia posterior: mixa de novo com as entradas do vídeo final.
    timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pastaAbs);
    await mixarTimelineDoProjeto(timeline, roteiro, perfil, pastaAbs, path.join(pastaAbs, 'audio_final.wav'));
    salvarTimelineEmCache(timeline, pastaAbs);
    manifesto.etapas.audio = { ...manifesto.etapas.audio, status: 'concluido', hash_entrada: hashAudioIn };
  }

  await registrarQualidade(manifesto, {
    caminhoVideoMp4: path.join(RAIZ_DADOS, manifesto.caminhos.output_final_mp4!),
    alvo: 'final',
    escalaEsperada: 1,
    roteiro,
    timeline,
    perfil,
    cenasSemImagem: listarCenasSemImagem(roteiro, pastaAbs),
  });
}
