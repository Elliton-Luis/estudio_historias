import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';

// Texto de gancho nos primeiros segundos: grande, tremendo, com cortes de glitch.
export const Gancho: React.FC<{ texto: string; ate: number }> = ({ texto, ate }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fim = ate * fps;
  if (frame >= fim) return null;
  const op = interpolate(frame, [0, 3, fim - 6, fim], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const glitch = random(`gch-${Math.floor(frame / 2)}`) > 0.8;
  const dx = glitch ? (random(`gchx-${frame}`) - 0.5) * 50 : 0;
  const s = interpolate(frame, [0, fim], [1.12, 1]);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: op, background: `rgba(0,0,0,${0.35 * op})` }}>
      <div
        style={{
          width: 900,
          textAlign: 'center',
          fontFamily: '"DejaVu Sans Condensed", sans-serif',
          fontWeight: 'bold',
          fontSize: 104,
          lineHeight: 1.05,
          color: '#fff',
          textTransform: 'uppercase',
          WebkitTextStroke: '5px #000',
          paintOrder: 'stroke',
          transform: `translateX(${dx}px) scale(${s})`,
          textShadow: glitch ? '-10px 0 #e0392b, 10px 0 #18c8d0' : '0 0 40px rgba(224,57,43,0.7)',
        }}
      >
        {texto}
      </div>
    </AbsoluteFill>
  );
};
