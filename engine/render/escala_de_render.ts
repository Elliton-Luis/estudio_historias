import { existsSync } from 'node:fs';
import path from 'node:path';
import type { TimelineProjeto } from '../contratos.ts';
import { hashSegmentoCena } from './hash_segmento.ts';

const LIMIAR_PREVIA_REDUZIDA_S = 25;

export const nomeClipeCena = (pastaCenas: string, cenaId: string, escala: number, hash: string) =>
  path.join(pastaCenas, `${cenaId}_e${Math.round(escala * 100)}_${hash}.mkv`);

export function decidirEscalaRender(
  timeline: TimelineProjeto,
  modo: 'previa' | 'final',
  pastaCenas: string,
  assinaturaBase: string,
  pastaProjeto: string,
): { escala: number; segundosForaCache1x: number } {
  if (modo === 'final') {
    return { escala: 1, segundosForaCache1x: 0 };
  }
  let framesPendentes1x = 0;
  for (const c of timeline.cenas) {
    const h1 = hashSegmentoCena(timeline, c, 1, assinaturaBase, pastaProjeto);
    if (!existsSync(nomeClipeCena(pastaCenas, c.id, 1, h1))) {
      framesPendentes1x += c.duracao;
    }
  }
  const seg = framesPendentes1x / timeline.formato.fps;
  return {
    escala: seg > LIMIAR_PREVIA_REDUZIDA_S ? 0.5 : 1,
    segundosForaCache1x: seg,
  };
}
