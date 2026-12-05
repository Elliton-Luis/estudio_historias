import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Close 2D de um passaro calcificado (branco, crosta de sal) sobre uma pedra, luz lateral e po de sal no ar.',
  segundos: 5,
  params: { fundo: 'lago' },
};

// Passaro calcificado (viewBox 0 0 400 400). Reusado pela cena "paisagem".
export const PassaroPedra: React.FC<{ id: string; tom?: string }> = ({ id, tom = '#e8e0d0' }) => (
  <g>
    <defs>
      <filter id={`crosta-${id}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves={3} seed={7} />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1" /></feComponentTransfer>
        <feComposite in="SourceGraphic" operator="arithmetic" k1={1.25} k2={0} k3={0} k4={0} result="t" />
        <feComposite in="t" in2="SourceGraphic" operator="in" />
      </filter>
      <linearGradient id={`luz-${id}`} x1="0" x2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.45" />
        <stop offset="0.6" stopColor="#000" stopOpacity="0" />
      </linearGradient>
    </defs>
    <g filter={`url(#crosta-${id})`} fill={tom}>
      <polygon points="60,250 140,212 152,240 72,278" />
      <ellipse cx="200" cy="228" rx="88" ry="56" transform="rotate(-14 200 228)" />
      <circle cx="276" cy="160" r="42" />
      <polygon points="310,148 352,164 310,174" />
      <path d="M150,205 C190,180 245,195 250,232 C215,250 175,248 140,236 Z" fill="#cfc6b4" />
      <rect x="188" y="272" width="9" height="58" />
      <rect x="222" y="272" width="9" height="58" />
      <rect x="176" y="326" width="34" height="7" />
      <rect x="214" y="326" width="34" height="7" />
    </g>
    <circle cx="285" cy="153" r="7" fill="#2a241d" />
    <path d="M60,250 L352,164 L352,340 L60,340 Z" fill={`url(#luz-${id})`} style={{ mixBlendMode: 'multiply' }} />
  </g>
);

// params: fundo "lago" | "escuro"
export default function CenaEstatua({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const lago = txt(params, 'fundo', 'lago') === 'lago';
  const luz = interpolate(frame, [0, 20], [0.3, 1], CLAMP);
  const giro = interpolate(frame, [0, duracao], [-2, 2]);

  return (
    <AbsoluteFill style={{ background: lago ? 'linear-gradient(180deg,#1c0f14 0%,#4a1716 55%,#8e2a1e 100%)' : '#0b0a0a' }}>
      <svg width={width} height={height} viewBox="0 0 1080 1920">
        {lago && <ellipse cx="540" cy="1500" rx="900" ry="260" fill="#b8402a" opacity="0.35" />}
        <ellipse cx="540" cy="1260" rx="560" ry="120" fill="#000" opacity="0.4" />
        <polygon points="140,1260 380,1150 720,1140 960,1250 900,1380 220,1390" fill="#3a2c27" />
        <polygon points="220,1250 420,1170 700,1165 880,1240" fill="#5a463d" />
        <g transform={`translate(160 520) scale(1.9) rotate(${giro} 200 250)`} opacity={luz}>
          <PassaroPedra id="close" />
        </g>
        {Array.from({ length: 40 }, (_, i) => {
          const x = random(`sx${i}`) * 1080;
          const y = (random(`sy${i}`) * 1920 - frame * (0.6 + random(`sv${i}`))) % 1920;
          return <rect key={i} x={x} y={(y + 1920) % 1920} width={4} height={4} fill="#f3eadb" opacity={0.25 + random(`so${i}`) * 0.5} />;
        })}
      </svg>
    </AbsoluteFill>
  );
}
