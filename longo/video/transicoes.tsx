import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import type { TipoTransicao } from '../tipos.ts';

const CURVA_SUAVE = Easing.bezier(0.22, 1, 0.36, 1);

type PropsTransicao = {
  tipo: TipoTransicao;
  duracaoFrames: number;
  transicaoFrames: number;
  ehPrimeira?: boolean;
  ehUltima?: boolean;
  children: ReactNode;
};

/**
 * Envolve uma cena com entrada e saida suaves e padronizadas.
 * Quando duas cenas se sobrepoem por `transicaoFrames`, a saida da anterior
 * e a entrada da proxima acontecem ao mesmo tempo sem corte seco.
 */
export const TransicaoSuave: React.FC<PropsTransicao> = ({
  tipo,
  duracaoFrames,
  transicaoFrames,
  ehPrimeira = false,
  ehUltima = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const t = Math.max(1, Math.min(transicaoFrames, Math.floor(duracaoFrames / 3)));

  if (tipo === 'nenhuma') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const entrada = ehPrimeira
    ? 1
    : interpolate(frame, [0, t], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: CURVA_SUAVE,
      });

  const inicioSaida = Math.max(0, duracaoFrames - t);
  const saida = ehUltima
    ? 1
    : interpolate(frame, [inicioSaida, duracaoFrames], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: CURVA_SUAVE,
      });

  const opacidade = Math.min(entrada, saida);
  const estilo: CSSProperties = { opacity: opacidade };

  if (tipo === 'dissolve') {
    const escala = ehPrimeira
      ? 1
      : interpolate(entrada, [0, 1], [1.018, 1]);
    estilo.transform = `scale(${escala})`;
  } else if (tipo === 'deslizar_cima') {
    const dyIn = ehPrimeira ? 0 : interpolate(entrada, [0, 1], [36, 0]);
    const dyOut = ehUltima ? 0 : interpolate(saida, [0, 1], [-24, 0]);
    estilo.transform = `translateY(${dyIn + dyOut}px)`;
  } else if (tipo === 'deslizar_lado') {
    const dxIn = ehPrimeira ? 0 : interpolate(entrada, [0, 1], [56, 0]);
    const dxOut = ehUltima ? 0 : interpolate(saida, [0, 1], [-40, 0]);
    estilo.transform = `translateX(${dxIn + dxOut}px)`;
  } else if (tipo === 'zoom_suave') {
    const sIn = ehPrimeira ? 1 : interpolate(entrada, [0, 1], [0.96, 1]);
    const sOut = ehUltima ? 1 : interpolate(saida, [0, 1], [1.03, 1]);
    estilo.transform = `scale(${sIn * sOut})`;
  }

  return <AbsoluteFill style={estilo}>{children}</AbsoluteFill>;
};
