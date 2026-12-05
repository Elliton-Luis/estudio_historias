import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Serpente 2D (jararaca dourada) ondulando num galho no meio da mata, lingua bifurcada; bote opcional.',
  segundos: 5,
  params: { cor: '#c9a23a', bote: 3 },
};

// params: cor (do corpo), manchas (cor das manchas), bote (s em que da o bote; -1 = nunca), fundo ("mata" | "escuro")
export default function CenaCobra({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const cor = txt(params, 'cor', '#c9a23a');
  const mancha = txt(params, 'manchas', '#6b4e17');
  const boteEm = num(params, 'bote', -1);
  const bote = boteEm >= 0 ? interpolate(t, [boteEm, boteEm + 0.12, boteEm + 0.5], [0, 1, 0], CLAMP) : 0;

  // corpo: N segmentos ao longo de uma curva em S que ondula
  const N = 46;
  const segs = Array.from({ length: N }, (_, i) => {
    const u = i / (N - 1); // 0 = cabeca, 1 = cauda
    const x = 760 - u * 620 + Math.sin(u * 7 - frame / 9) * 60 * u;
    const y = 900 + Math.sin(u * 5.5 + frame / 14) * 120 + u * 260;
    return { x, y, r: 50 - u * 38 };
  });
  const cab = segs[0];
  const dx = bote * 260;
  const dy = -bote * 120;
  const lingua = frame % 40 < 8;

  return (
    <AbsoluteFill style={{ background: txt(params, 'fundo', 'mata') === 'mata' ? '#0d1f12' : '#070707' }}>
      <svg width={width} height={height} viewBox="0 0 1080 1920">
        {/* folhagem em camadas */}
        {Array.from({ length: 70 }, (_, i) => {
          const x = random(`fx${i}`) * 1180 - 50;
          const y = random(`fy${i}`) * 1920;
          const s = 40 + random(`fs${i}`) * 90;
          const sway = Math.sin(frame / 30 + i) * 6;
          return <ellipse key={i} cx={x + sway} cy={y} rx={s} ry={s * 0.4} transform={`rotate(${random(`fr${i}`) * 180} ${x} ${y})`} fill={i % 3 ? '#1d4524' : '#2b5e2f'} opacity={0.5 + random(`fo${i}`) * 0.4} />;
        })}
        {/* galho */}
        <path d="M-50,1320 C300,1180 700,1260 1150,1080" stroke="#3a2a1a" strokeWidth="46" fill="none" strokeLinecap="round" />
        {/* corpo: da cauda para a cabeca */}
        {segs
          .slice()
          .reverse()
          .map((s, k) => {
            const i = N - 1 - k;
            const ox = i < 8 ? dx * (1 - i / 8) : 0;
            const oy = i < 8 ? dy * (1 - i / 8) : 0;
            return (
              <g key={i}>
                <circle cx={s.x + ox} cy={s.y + oy} r={s.r} fill={cor} />
                {i % 3 === 0 && i > 2 && <polygon points={`${s.x + ox - s.r * 0.6},${s.y + oy - s.r * 0.2} ${s.x + ox},${s.y + oy - s.r * 0.9} ${s.x + ox + s.r * 0.6},${s.y + oy - s.r * 0.2}`} fill={mancha} />}
              </g>
            );
          })}
        {/* cabeca em lanca */}
        <g transform={`translate(${cab.x + dx} ${cab.y + dy}) rotate(-12)`}>
          <path d="M-40,-48 L95,-14 L105,0 L95,14 L-40,48 Z" fill={cor} stroke={mancha} strokeWidth="3" />
          <ellipse cx="34" cy="-14" rx="9" ry="8" fill="#f5d34a" />
          <rect x="32" y="-21" width="4" height="14" fill="#111" />
          {lingua && <path d="M105,0 L150,0 L164,-12 M150,0 L164,12" stroke="#c4202a" strokeWidth="4" fill="none" />}
        </g>
      </svg>
      {bote > 0.5 && <AbsoluteFill style={{ background: '#fff', opacity: (bote - 0.5) * 0.4 }} />}
    </AbsoluteFill>
  );
}
