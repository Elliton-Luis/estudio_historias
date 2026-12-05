import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { PassaroPedra } from './estatua.tsx';

export const exemplo: Exemplo = {
  descricao: 'Paisagem 2D em camadas: lago vermelho (Natron), vulcao fumegando, crosta de sal, flamingos andando ou voando.',
  segundos: 6,
  params: { hora: 'entardecer', flamingos: 40, revoada: 0, corpo: false, pan: [0, -120] },
};

const CEUS: Record<string, [string, string, string]> = {
  dia: ['#5a8fc4', '#a7c7de', '#efe1c6'],
  entardecer: ['#2b1b3a', '#c8573a', '#f6c27a'],
  noite: ['#05060f', '#141a33', '#2b2a3f'],
};

// Flamingo andando (de lado), ~80px de altura
const Flamingo: React.FC<{ x: number; y: number; s: number; f: number; i: number }> = ({ x, y, s, f, i }) => {
  const bob = Math.sin(f / 9 + i) * 2;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      <line x1="-3" y1="-30" x2="-5" y2="0" stroke="#d9567d" strokeWidth="2.5" />
      <line x1="3" y1="-30" x2={4 + Math.sin(f / 9 + i) * 3} y2="0" stroke="#d9567d" strokeWidth="2.5" />
      <ellipse cx="0" cy="-36" rx="17" ry="9" fill="#ff86ab" />
      <path d="M12,-40 C24,-56 4,-66 14,-80" stroke="#ff86ab" strokeWidth="4" fill="none" />
      <circle cx="15" cy="-81" r="4.5" fill="#ff86ab" />
      <path d="M18,-82 L26,-77 L19,-76 Z" fill="#222" />
    </g>
  );
};

// Flamingo voando, asas batendo
const Voando: React.FC<{ x: number; y: number; s: number; f: number; i: number; cor: string }> = ({ x, y, s, f, i, cor }) => {
  const asa = Math.sin(f / 3 + i) * 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1="-40" y1="0" x2="34" y2="0" stroke={cor} strokeWidth="5" />
      <line x1="-40" y1="0" x2="-62" y2="2" stroke="#d9567d" strokeWidth="2" />
      <circle cx="36" cy="0" r="4" fill={cor} />
      <path d={`M-8,0 L4,${-22 + asa} L14,0 Z`} fill={cor} />
      <path d={`M-6,0 L4,${-18 + asa} L10,0 Z`} fill="#1d1d1d" opacity="0.6" />
    </g>
  );
};

// params:
//   cenario     "lago" (vermelho, vulcao) | "ilha" (mar, mata, farol; feixe girando a noite)
//   cor_aves    cor das aves voando
//   hora        "dia" | "entardecer" | "noite"
//   flamingos   quantos andando no lago; revoada: quantos voando
//   corpo       passaro calcificado na margem (primeiro plano)
//   pan [x0,x1] deslocamento horizontal da camera (px); zoom [z0,z1]
export default function CenaPaisagem({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = frame / duracao;
  const [c1, c2, c3] = CEUS[txt(params, 'hora', 'entardecer')] ?? CEUS.entardecer;
  const [x0, x1] = lista(params, 'pan', [0, -100]);
  const [z0, z1] = lista(params, 'zoom', [1, 1.08]);
  const px = interpolate(p, [0, 1], [x0, x1]);
  const z = interpolate(p, [0, 1], [z0, z1]);
  const nv = num(params, 'revoada', 0);
  const camada = (k: number) => `translate(${px * k} 0)`;
  const ilha = txt(params, 'cenario', 'lago') === 'ilha';
  const noite = txt(params, 'hora', 'entardecer') === 'noite';
  const corAves = txt(params, 'cor_aves', ilha ? '#f2f2f2' : '#ff86ab');
  const n = num(params, 'flamingos', ilha ? 0 : 30);

  return (
    <AbsoluteFill style={{ background: c1 }}>
      <svg width={width} height={height} viewBox="0 0 1080 1920" style={{ transform: `scale(${z})`, transformOrigin: '50% 60%' }}>
        <defs>
          <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c1} /><stop offset="0.55" stopColor={c2} /><stop offset="1" stopColor={c3} />
          </linearGradient>
          <linearGradient id="lago" x1="0" y1="0" x2="0" y2="1">
            {ilha ? (
              <><stop offset="0" stopColor={noite ? '#0d2238' : '#2d6f9a'} /><stop offset="1" stopColor={noite ? '#06111e' : '#123a5a'} /></>
            ) : (
              <><stop offset="0" stopColor="#c2412b" /><stop offset="0.5" stopColor="#9a2420" /><stop offset="1" stopColor="#d9705a" /></>
            )}
          </linearGradient>
        </defs>
        <rect width="1080" height="900" fill="url(#ceu)" />
        <circle cx={760 + px * 0.1} cy="560" r="90" fill="#ffd9a0" opacity="0.85" />
        {ilha && (
          <g transform={camada(0.3)}>
            <path d="M120,900 C220,640 380,560 520,600 C650,520 820,620 960,900 Z" fill={noite ? '#0f2a17' : '#2f6b34'} />
            {Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx={180 + random(`ar${i}`) * 740} cy={700 + random(`ay${i}`) * 180} r={30 + random(`aR${i}`) * 40} fill={noite ? '#123520' : '#3c8442'} opacity="0.9" />
            ))}
            <polygon points="100,905 980,905 940,870 140,870" fill="#5d5448" />
            {/* farol */}
            <rect x="505" y="440" width="40" height="160" fill="#f1ede4" />
            {[470, 520, 570].map((y) => <rect key={y} x="505" y={y} width="40" height="22" fill="#c8322a" />)}
            <rect x="498" y="420" width="54" height="24" fill="#2b2b2b" />
            <circle cx="525" cy="432" r="10" fill="#fff4b0" />
            {noite && (
              <polygon
                points={`525,432 ${525 + Math.cos(frame / 12) * 1600},${432 - 90} ${525 + Math.cos(frame / 12) * 1600},${432 + 90}`}
                fill="#fff4b0"
                opacity={0.18 * Math.abs(Math.cos(frame / 12))}
              />
            )}
          </g>
        )}
        {/* vulcao Ol Doinyo Lengai e fumaca */}
        <g transform={camada(0.2)} opacity={ilha ? 0 : 1}>
          <polygon points="420,880 640,430 700,430 960,880" fill="#4a2c35" />
          <polygon points="640,430 700,430 690,470 650,470" fill="#e8dcc8" opacity="0.8" />
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={670 + Math.sin(frame / 25 + i) * 20 + i * 18} cy={400 - i * 45 - (frame % 60) * 0.3} r={30 + i * 10} fill="#8d7f85" opacity={0.35 - i * 0.05} />
          ))}
          <polygon points="-200,900 150,700 380,880" fill="#3a2433" />
          <polygon points="820,900 1100,720 1400,900" fill="#3a2433" />
        </g>
        {/* lago */}
        <rect y="880" width="1080" height="560" fill="url(#lago)" />
        {Array.from({ length: 30 }, (_, i) => (
          <rect key={i} x={((random(`bx${i}`) * 1300 + frame * (1 + (i % 3))) % 1300) - 100} y={900 + random(`by${i}`) * 520} width={30 + random(`bw${i}`) * 60} height="4" fill="#ffb59a" opacity="0.35" />
        ))}
        {/* manchas de sal no lago */}
        <g transform={camada(0.5)} opacity={ilha ? 0 : 1}>
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} cx={random(`sx${i}`) * 1400 - 150} cy={950 + random(`sy${i}`) * 450} rx={60 + random(`sr${i}`) * 140} ry={12 + random(`sr${i}`) * 20} fill="#f0e6d6" opacity="0.55" />
          ))}
        </g>
        {/* flamingos andando (os mais distantes menores) */}
        <g transform={camada(0.6)}>
          {Array.from({ length: n }, (_, i) => {
            const y = 960 + random(`fy${i}`) * 420;
            return <Flamingo key={i} i={i} f={frame} x={random(`fx${i}`) * 1500 - 200 + Math.sin(frame / 80 + i) * 10} y={y} s={0.45 + ((y - 960) / 420) * 0.9} />;
          })}
        </g>
        {/* margem de sal em primeiro plano */}
        <g transform={camada(1)}>
          <path d="M-200,1440 C200,1380 600,1470 1300,1400 L1300,1920 L-200,1920 Z" fill={ilha ? '#3d3a36' : '#e7dbc6'} />
          {Array.from({ length: 40 }, (_, i) => (
            <polygon key={i} points={`${random(`cx${i}`) * 1500 - 200},${1480 + random(`cy${i}`) * 420} l40,-8 l30,10 l-50,8 z`} fill={ilha ? '#58534c' : '#c9b9a0'} opacity="0.7" />
          ))}
          {bool(params, 'corpo', false) && (
            <g transform="translate(300 1250) scale(1.5)">
              <PassaroPedra id="margem" />
            </g>
          )}
        </g>
        {/* revoada */}
        {Array.from({ length: nv }, (_, i) => (
          <Voando key={i} i={i} f={frame} cor={corAves} x={((random(`vx${i}`) * 1400 + frame * (6 + (i % 4))) % 1500) - 250} y={250 + random(`vy${i}`) * 500 - frame * 0.6} s={1.3 + random(`vs${i}`) * 1.2} />
        ))}
        {/* calor tremendo o ar */}
        <rect y="820" width="1080" height="120" fill={c3} opacity={0.12 + Math.sin(frame / 7) * 0.04} />
      </svg>
    </AbsoluteFill>
  );
}
