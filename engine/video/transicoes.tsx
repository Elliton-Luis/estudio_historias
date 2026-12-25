import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import type { TipoTransicao } from '../contratos.ts';

const CURVA_SUAVE = Easing.bezier(0.22, 1, 0.36, 1);
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const Transicao2D: React.FC<{
  tipo: TipoTransicao;
  duracaoFrames: number;
  ehPrimeira?: boolean;
  children: ReactNode;
}> = ({ tipo, duracaoFrames, ehPrimeira = false, children }) => {
  const frame = useCurrentFrame();

  if (tipo === 'corte' || ehPrimeira) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  if (tipo === 'fade') {
    const opPreto = interpolate(frame, [0, 12], [1, 0], CLAMP);
    return (
      <AbsoluteFill>
        {children}
        {opPreto > 0 && <AbsoluteFill style={{ backgroundColor: '#000', opacity: opPreto }} />}
      </AbsoluteFill>
    );
  }

  const janela = Math.max(4, Math.min(14, Math.floor(duracaoFrames / 4)));
  const entrada = interpolate(frame, [0, janela], [0, 1], { ...CLAMP, easing: CURVA_SUAVE });
  const estilo: CSSProperties = { opacity: entrada };

  if (tipo === 'dissolve') {
    estilo.transform = `scale(${interpolate(entrada, [0, 1], [1.016, 1])})`;
  } else if (tipo === 'deslizar_cima') {
    estilo.transform = `translateY(${interpolate(entrada, [0, 1], [34, 0])}px)`;
  } else if (tipo === 'deslizar_lado') {
    estilo.transform = `translateX(${interpolate(entrada, [0, 1], [52, 0])}px)`;
  } else if (tipo === 'zoom_suave') {
    estilo.transform = `scale(${interpolate(entrada, [0, 1], [0.965, 1])})`;
  }

  return <AbsoluteFill style={estilo}>{children}</AbsoluteFill>;
};
