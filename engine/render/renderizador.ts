import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { escolherGl, type Gl } from '../ambiente/video.ts';
import { gerarLegendasAss } from '../audio/legendas_ass.ts';
import type { CenaTimeline, QuadroSegmentoPreview, TimelineProjeto } from '../contratos.ts';
import { comporMp4FinalOuPrevia } from './composicao_mp4.ts';
import { decidirEscalaRender, nomeClipeCena } from './escala_de_render.ts';
import { assinaturaCodigoBase, hashSegmentoCena } from './hash_segmento.ts';
import { extrairMiniaturaClipe, montarFolhaContatoDeMiniaturas } from './miniaturas.ts';
import { prepararPublicDirProjeto } from './pasta_publica.ts';
import { renderizarSegmentos } from './renderizar_segmentos.ts';

export { comporMp4FinalOuPrevia, decidirEscalaRender, hashSegmentoCena };

export type ProgressoRenderCallback = (info: {
  progresso_pct: number;
  detalhe: string;
  segmentos?: QuadroSegmentoPreview[];
}) => void;

export type OpcoesRenderProjeto = {
  timeline: TimelineProjeto;
  pastaProjeto: string;
  pastaIntermediarios: string;
  audioFinalWav: string;
  saidaMp4: string;
  modo: 'previa' | 'final';
  gl?: Gl;
  somenteCenaId?: string;
  aoProgresso?: ProgressoRenderCallback;
};

// Passa de 40 linhas: é o roteiro das etapas do render, em sequência e com o mesmo progresso.
export async function renderizarProjeto2D(opcoes: OpcoesRenderProjeto): Promise<{
  escalaUsada: number;
  clipes: string[];
  segmentos: QuadroSegmentoPreview[];
  folhaContatoAbs: string;
}> {
  const {
    timeline,
    pastaProjeto,
    pastaIntermediarios,
    audioFinalWav,
    saidaMp4,
    modo,
    gl = escolherGl(),
    somenteCenaId,
    aoProgresso,
  } = opcoes;

  const pastaCenas = path.join(pastaIntermediarios, 'cenas');
  const pastaMiniaturas = path.join(pastaIntermediarios, 'miniaturas');
  mkdirSync(pastaCenas, { recursive: true });
  mkdirSync(pastaMiniaturas, { recursive: true });

  // Limpa arquivos .parcial.mkv orfaos de execucoes interrompidas
  for (const arq of readdirSync(pastaCenas)) {
    if (arq.endsWith('.parcial.mkv')) {
      unlinkSync(path.join(pastaCenas, arq));
    }
  }

  const assinaturaBase = assinaturaCodigoBase() + gl;
  const { escala } = decidirEscalaRender(timeline, modo, pastaCenas, assinaturaBase, pastaProjeto);
  const cenasAlvo = somenteCenaId
    ? timeline.cenas.filter((c) => c.id === somenteCenaId)
    : timeline.cenas;

  const planos = cenasAlvo.map((c) => {
    const hash = hashSegmentoCena(timeline, c, escala, assinaturaBase, pastaProjeto);
    const clipe = nomeClipeCena(pastaCenas, c.id, escala, hash);
    const miniaturaAbs = path.join(pastaMiniaturas, `${c.id}_${hash}.jpg`);
    return { c, hash, clipe, miniaturaAbs };
  });

  const pendentes = planos.filter((p) => !existsSync(p.clipe));
  const montarListaSegmentos = (): QuadroSegmentoPreview[] =>
    planos.map((p) => ({
      cena_id: p.c.id,
      tipo: p.c.tipo,
      duracao_s: Number((p.c.duracao / timeline.formato.fps).toFixed(2)),
      ...(existsSync(p.miniaturaAbs)
        ? { miniatura: path.relative(pastaProjeto, p.miniaturaAbs).replace(/\\/g, '/') }
        : {}),
      ...(existsSync(p.clipe) ? { escala_renderizada: escala } : {}),
    }));

  // Garante miniaturas para cenas que ja estavam no cache
  for (const p of planos) {
    if (existsSync(p.clipe) && !existsSync(p.miniaturaAbs)) {
      await extrairMiniaturaClipe(p.clipe, p.c.duracao / timeline.formato.fps, p.miniaturaAbs);
    }
  }

  aoProgresso?.({
    progresso_pct: pendentes.length === 0 ? 85 : Math.round(((planos.length - pendentes.length) / planos.length) * 75),
    detalhe:
      pendentes.length === 0
        ? `Todos os ${planos.length} segmentos já estão em cache (escala ${escala}x).`
        : `Renderizando ${pendentes.length}/${planos.length} segmento(s) em escala ${escala}x...`,
    segmentos: montarListaSegmentos(),
  });

  if (pendentes.length > 0) {
    let concluidos = planos.length - pendentes.length;
    await renderizarSegmentos({
      timeline,
      pendentes,
      publicDir: prepararPublicDirProjeto(timeline, pastaProjeto, pastaIntermediarios),
      pastaCenas,
      escala,
      gl,
      aoConcluir: (cenaId) => {
        concluidos++;
        aoProgresso?.({
          progresso_pct: Math.min(85, Math.round((concluidos / planos.length) * 80)),
          detalhe: `Segmento "${cenaId}" concluído (${concluidos}/${planos.length})`,
          segmentos: montarListaSegmentos(),
        });
      },
    });
  }

  // Na prévia de uma cena, áudio e legendas cobrem só o trecho dela.
  const cenaUnica = somenteCenaId ? cenasAlvo[0] : undefined;
  const timelineLegendas = cenaUnica ? recortarFalasNaCena(timeline, cenaUnica) : timeline;

  // Gera legendas .ass se o perfil usar legenda editorial limpa e houver falas
  let caminhoAss: string | null = null;
  if (timeline.legendas && timeline.legenda.modo === 'editorial_limpa' && timelineLegendas.falas.length > 0) {
    caminhoAss = path.join(pastaIntermediarios, 'legendas.ass');
    gerarLegendasAss(
      timelineLegendas,
      caminhoAss,
      Math.round(timeline.formato.largura * (modo === 'final' ? 1 : escala)),
      Math.round(timeline.formato.altura * (modo === 'final' ? 1 : escala)),
    );
  }

  aoProgresso?.({
    progresso_pct: 90,
    detalhe: modo === 'final' ? 'Compondo MP4 definitivo 100%...' : 'Compondo vídeo de prévia...',
    segmentos: montarListaSegmentos(),
  });

  await comporMp4FinalOuPrevia({
    clipes: planos.map((p) => p.clipe),
    audioWav: audioFinalWav,
    ...(cenaUnica
      ? {
          trechoAudio: {
            inicio_s: cenaUnica.inicio / timeline.formato.fps,
            duracao_s: cenaUnica.duracao / timeline.formato.fps,
          },
        }
      : {}),
    legendasAss: caminhoAss,
    saidaMp4,
    pastaIntermediarios,
    larguraAlvo: Math.round(timeline.formato.largura * (modo === 'final' ? 1 : escala)),
    alturaAlvo: Math.round(timeline.formato.altura * (modo === 'final' ? 1 : escala)),
    grao: modo === 'final' ? timeline.grao_1080p : 0,
    modo,
  });

  const folhaContatoAbs = path.join(pastaIntermediarios, 'conferir.jpg');
  if (!cenaUnica) {
    await montarFolhaContatoDeMiniaturas(
      planos.map((p) => p.miniaturaAbs),
      folhaContatoAbs,
    );
  }

  const segmentosFinais = montarListaSegmentos();
  aoProgresso?.({
    progresso_pct: 100,
    detalhe: modo === 'final' ? 'Renderização definitiva concluída.' : 'Prévia concluída.',
    segmentos: segmentosFinais,
  });

  return {
    escalaUsada: escala,
    clipes: planos.map((p) => p.clipe),
    segmentos: segmentosFinais,
    folhaContatoAbs,
  };
}

function recortarFalasNaCena(timeline: TimelineProjeto, cena: CenaTimeline): TimelineProjeto {
  const fim = cena.inicio + cena.duracao;
  const falas = timeline.falas
    .filter((f) => f.inicio < fim && f.inicio + f.duracao > cena.inicio)
    .map((f) => ({ ...f, inicio: f.inicio - cena.inicio }));
  return { ...timeline, falas };
}
