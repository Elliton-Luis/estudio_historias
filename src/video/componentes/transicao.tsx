import type { ReactNode } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import type { Transicao as Tipo } from '../../roteiro/tipos.ts';
import { CLAMP } from '../lib/params.ts';

// Como uma cena entra. Usa o frame relativo a cena (dentro da <Sequence>).
export const Transicao: React.FC<{ tipo: Tipo; children: ReactNode }> = ({ tipo, children }) => {
  const frame = useCurrentFrame();

  if (tipo === 'glitch' && frame < 9) {
    const dx = (random(`tg-x-${frame}`) - 0.5) * 120;
    const hue = random(`tg-h-${frame}`) * 180;
    return (
      <AbsoluteFill style={{ transform: `translateX(${dx}px) skewX(${dx / 20}deg)`, filter: `hue-rotate(${hue}deg) contrast(1.8) saturate(2)` }}>
        {children}
        <AbsoluteFill style={{ background: '#000', opacity: random(`tg-o-${frame}`) * 0.7 }} />
      </AbsoluteFill>
    );
  }

  const overlay =
    tipo === 'fade'
      ? { background: '#000', opacity: interpolate(frame, [0, 12], [1, 0], CLAMP) }
      : tipo === 'flash'
        ? { background: '#fff', opacity: interpolate(frame, [0, 6], [0.95, 0], CLAMP) }
        : null;

  return (
    <AbsoluteFill>
      {children}
      {overlay && overlay.opacity > 0 && <AbsoluteFill style={overlay} />}
    </AbsoluteFill>
  );
};
