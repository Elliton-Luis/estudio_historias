import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import type { Efeitos as Config } from '../../roteiro/tipos.ts';

// Camada de "filme velho" sobre todas as cenas: vinheta, grao e cintilacao.
export const Efeitos: React.FC<Config> = ({ grao = 0.14, vinheta = 0.85, cintilacao = 0.08 }) => {
  const frame = useCurrentFrame();
  const escurecer = random(`cintila-${frame}`) * cintilacao;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,${vinheta}) 100%)` }}
      />
      <svg width="100%" height="100%" style={{ position: 'absolute', opacity: grao, mixBlendMode: 'overlay' }}>
        <filter id="grao">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 24} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grao)" />
      </svg>
      <AbsoluteFill style={{ background: '#000', opacity: escurecer }} />
    </AbsoluteFill>
  );
};
