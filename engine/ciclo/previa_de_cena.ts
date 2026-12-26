import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto, PerfilVideo, QuadroSegmentoPreview, RoteiroParsed } from '../contratos.ts';
import { resolverImagensDasCenas } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { renderizarProjeto2D } from '../render/renderizador.ts';
import {
  calcularHashAudio,
  faltaAudioExterno,
  lerRoteiroDoProjeto,
  lerTimelineEmCache,
  mixarTimelineDoProjeto,
  montarTimelineDoProjeto,
} from './timeline_do_projeto.ts';

function lerRoteiroComCena(
  manifesto: ManifestoProjeto,
  perfil: PerfilVideo,
  pastaAbs: string,
  cenaId: string,
): { textoRoteiro: string; roteiro: RoteiroParsed } {
  const lido = existsSync(path.join(pastaAbs, manifesto.caminhos.roteiro))
    ? lerRoteiroDoProjeto(manifesto, perfil, pastaAbs)
    : null;
  if (!lido?.roteiro.cenas.some((c) => c.id === cenaId)) {
    throw new Error(`Cena "${cenaId}" não existe no roteiro.`);
  }
  return lido;
}

// Cache inválido: mixa num arquivo próprio para não desencontrar audio_final.wav e a etapa de áudio.
async function prepararTimelineDaCena(
  manifesto: ManifestoProjeto,
  perfil: PerfilVideo,
  pastaAbs: string,
  lido: { textoRoteiro: string; roteiro: RoteiroParsed },
) {
  const hashAudioIn = calcularHashAudio(lido.textoRoteiro, lido.roteiro, manifesto, perfil, pastaAbs);
  const emCache = lerTimelineEmCache(manifesto, hashAudioIn, lido.roteiro, pastaAbs);
  if (emCache) return { timeline: emCache, audioWav: path.join(pastaAbs, 'audio_final.wav') };

  const timeline = await montarTimelineDoProjeto(manifesto, lido.roteiro, perfil, pastaAbs);
  const audioWav = path.join(pastaAbs, 'intermediarios', 'audio_previa_cena.wav');
  await mixarTimelineDoProjeto(timeline, lido.roteiro, perfil, pastaAbs, audioWav);
  return { timeline, audioWav };
}

function substituirSegmento(
  segmentos: QuadroSegmentoPreview[],
  novo: QuadroSegmentoPreview,
): QuadroSegmentoPreview[] {
  if (!segmentos.some((s) => s.cena_id === novo.cena_id)) return [...segmentos, novo];
  return segmentos.map((s) => (s.cena_id === novo.cena_id ? novo : s));
}

// Renderiza só uma cena. Não altera prévia, folha de contato, qualidade nem status do projeto.
export async function gerarPreviaDeCena(manifesto: ManifestoProjeto, cenaId: string): Promise<ManifestoProjeto> {
  const perfil = carregarPerfil(manifesto.perfil);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const lido = lerRoteiroComCena(manifesto, perfil, pastaAbs, cenaId);
  if (faltaAudioExterno(manifesto, lido.roteiro)) {
    throw new Error('Aguardando envio do áudio externo (ElevenLabs).');
  }

  const pastaInterm = path.join(pastaAbs, 'intermediarios');
  mkdirSync(pastaInterm, { recursive: true });
  await resolverImagensDasCenas(lido.roteiro, manifesto, pastaAbs);
  const { timeline, audioWav } = await prepararTimelineDaCena(manifesto, perfil, pastaAbs, lido);

  const resRender = await renderizarProjeto2D({
    timeline,
    pastaProjeto: pastaAbs,
    pastaIntermediarios: pastaInterm,
    audioFinalWav: audioWav,
    saidaMp4: path.join(pastaInterm, 'previa_cena.mp4'),
    modo: 'previa',
    somenteCenaId: cenaId,
  });

  manifesto.segmentos = substituirSegmento(manifesto.segmentos, resRender.segmentos[0]);
  manifesto.caminhos.previa_cena_mp4 = 'intermediarios/previa_cena.mp4';
  manifesto.intermediarios_limpos = false;
  return manifesto;
}
