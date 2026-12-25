import type { ComponentType } from 'react';
import type { ConfigLegendaPerfil, FalaTimeline } from '../engine/contratos.ts';
import {
  DocAberturaComp,
  DocCitacaoComp,
  DocDadoComp,
  DocFotoCheiaComp,
  DocFotoTextoComp,
  DocTopicosComp,
} from './_base/cenas_documentario.tsx';
import { LegendaTiraPapel } from './_base/legenda_perfil.tsx';
import type { PropsCena } from './_base/params.ts';
import colagem_balanca from './colagem_editorial/cenas/colagem_balanca.tsx';
import colagem_duelo from './colagem_editorial/cenas/colagem_duelo.tsx';
import colagem_jornal from './colagem_editorial/cenas/colagem_jornal.tsx';
import colagem_pilares from './colagem_editorial/cenas/colagem_pilares.tsx';
import colagem_sintese from './colagem_editorial/cenas/colagem_sintese.tsx';
import termostato from './colagem_editorial/cenas/termostato.tsx';

// Mapa React carregado apenas dentro do bundle Remotion (browser/webpack).
const COMPONENTES_CENAS: Record<string, ComponentType<PropsCena>> = {
  colagem_duelo,
  colagem_jornal,
  colagem_pilares,
  colagem_balanca,
  colagem_sintese,
  termostato,
  doc_abertura: DocAberturaComp,
  doc_citacao: DocCitacaoComp,
  doc_topicos: DocTopicosComp,
  doc_dado: DocDadoComp,
  doc_foto_cheia: DocFotoCheiaComp,
  doc_foto_texto: DocFotoTextoComp,
};

export function obterCena(tipo: string): ComponentType<PropsCena> {
  const comp = COMPONENTES_CENAS[tipo];
  if (!comp) {
    throw new Error(`Cena "${tipo}" não registrada em perfis/registro_cenas.ts`);
  }
  return comp;
}

export function obterOverlayLegendaReact(
  modo: ConfigLegendaPerfil['modo'],
): ComponentType<{ falas: FalaTimeline[]; config: ConfigLegendaPerfil }> | null {
  if (modo === 'tira_papel') return LegendaTiraPapel;
  return null;
}
