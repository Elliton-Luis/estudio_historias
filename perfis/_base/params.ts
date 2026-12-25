import { createContext, useContext } from 'react';
import type { TemaVisualPerfil } from '../../engine/contratos.ts';

export type PropsCena = {
  params: Record<string, unknown>;
  duracao: number; // duracao da cena em frames
};

export type ExemploCena = {
  descricao: string;
  segundos: number;
  params: Record<string, unknown>;
};

export const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const txt = (p: Record<string, unknown>, k: string, padrao = ''): string =>
  typeof p[k] === 'string' ? (p[k] as string) : p[k] !== undefined ? String(p[k]) : padrao;

export const num = (p: Record<string, unknown>, k: string, padrao = 0): number =>
  typeof p[k] === 'number' && Number.isFinite(p[k]) ? (p[k] as number) : padrao;

export const bool = (p: Record<string, unknown>, k: string, padrao = false): boolean =>
  typeof p[k] === 'boolean' ? (p[k] as boolean) : padrao;

export const lista = (p: Record<string, unknown>, k: string, separador = ';'): string[] => {
  const v = p[k];
  if (Array.isArray(v)) return v.map(String).filter(Boolean);
  if (typeof v === 'string') return v.split(separador).map((s) => s.trim()).filter(Boolean);
  return [];
};

const TEMA_FALLBACK: TemaVisualPerfil = {
  eh_claro: false,
  fundo: '#0B0D12',
  fundo_secundario: '#151A26',
  superficie: 'rgba(255, 255, 255, 0.045)',
  borda: 'rgba(232, 185, 73, 0.28)',
  texto: '#F4F6FB',
  texto_suave: '#A3ACBF',
  destaque: '#E8B949',
  fonte_chapeu: '"BarlowDoc", sans-serif',
  fonte_titulo: '"BarlowDoc", sans-serif',
  fonte_numero: '"OswaldDoc", sans-serif',
  fonte_corpo: '"EBGaramondDoc", Georgia, serif',
  peso_titulo: 800,
  peso_corpo: 500,
  caixa_alta_chapeu: true,
  textura: 'cinema_escuro',
  moldura_foto: 'cinema_vinheta',
};

export const ContextoTemaPerfil = createContext<TemaVisualPerfil>(TEMA_FALLBACK);
export const useTemaPerfil = () => useContext(ContextoTemaPerfil);
