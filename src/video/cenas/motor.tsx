import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao: 'Motor industrial movido a alma: pistoes, volante girando, canos de vidro com energia azul, escotilha com redemoinho; pode bater como um coracao e mostrar um rosto no nucleo.',
  segundos: 6,
  params: { estado: 'girando', acelera: [0, 3], batendo_em: 3.5, rosto_em: -1, planos: [['geral', 0], ['nucleo', 3.5]] },
};

const PLANOS: Record<string, [number, number, number]> = {
  geral: [540, 960, 1],
  nucleo: [540, 900, 2.3],
  pistoes: [540, 1350, 1.9],
};

// params:
//   estado       "desligado" | "girando" | "sobrecarga"
//   acelera [ini, fim] (s)   rotacao sobe de parado ate a velocidade maxima
//   batendo_em (s)           o motor inteiro pulsa como um coracao (-1 = nunca)
//   rosto_em (s)             olhos do coelho aparecem no nucleo, encostando no vidro (-1 = nunca)
//   planos                   [["geral",0],["nucleo",2]]  geral | nucleo | pistoes
//   placa                    texto da placa (padrao "MOTOR ANÍMICO Nº 1")
export default function CenaMotor({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const estado = txt(params, 'estado', 'girando');
  const ligado = estado !== 'desligado';
  const sobre = estado === 'sobrecarga';
  const [a0, a1] = lista(params, 'acelera', [-1, 0]);
  const vel = !ligado ? 0 : a0 < 0 ? 1 : interpolate(s, [a0, a1], [0, 1], CLAMP);
  // angulo integrado: velocidade cresce linearmente no trecho de aceleracao
  const ang = !ligado ? 0 : a0 < 0 ? frame * 14 : (() => {
    const f0 = a0 * fps, f1 = a1 * fps;
    if (frame <= f0) return 0;
    if (frame <= f1) return 14 * (frame - f0) ** 2 / (2 * (f1 - f0));
    return 14 * (f1 - f0) / 2 + 14 * (frame - f1);
  })();
  const batEm = num(params, 'batendo_em', -1);
  const fase = ((frame / 22) % 1);
  const batida = batEm >= 0 && s >= batEm ? (fase < 0.12 ? 1 : fase < 0.2 ? 0.3 : fase < 0.3 ? 0.7 : 0) : 0;
  const escala = 1 + batida * 0.035;
  const rostoEm = num(params, 'rosto_em', -1);
  const rosto = rostoEm < 0 ? 0 : interpolate(s, [rostoEm, rostoEm + 0.8], [0, 1], CLAMP);
  const tremor = sobre ? (random(`mt-${frame}`) - 0.5) * 18 : vel * (random(`mt-${frame}`) - 0.5) * 3;
  const [cx, cy, z] = PLANOS[planoAtual(params, s)] ?? PLANOS.geral;
  const brilho = ligado ? 0.5 + 0.5 * vel + batida * 0.4 : 0.1;
  const pist = (k: number) => Math.sin((ang * Math.PI) / 180 + k * 2.1) * 60;

  return (
    <AbsoluteFill style={{ background: '#07090b' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <defs>
          <filter id="brilhoM" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <linearGradient id="aco" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2a2622" /><stop offset="0.4" stopColor="#7b6f60" /><stop offset="1" stopColor="#1d1a17" />
          </linearGradient>
          <radialGradient id="nucleo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#eaffff" /><stop offset="0.35" stopColor="#56f0ff" /><stop offset="1" stopColor="#063a52" />
          </radialGradient>
          <clipPath id="escotilha"><circle cx={540} cy={900} r={190} /></clipPath>
        </defs>
        <g transform={`translate(${540 + tremor} 960) scale(${z}) translate(${-cx} ${-cy})`}>
          {/* sala: paredes de tijolo, chao com graxa */}
          <rect x={-300} y={-200} width={1680} height={1700} fill="#1f1512" />
          {Array.from({ length: 34 }, (_, r) => Array.from({ length: 16 }, (_, c) => (
            <rect key={`${r}-${c}`} x={-300 + c * 110 + (r % 2) * 55} y={-200 + r * 50} width={104} height={44} fill={`rgb(${70 + random(`tj-${r}-${c}`) * 25},${36 + random(`tj2-${r}-${c}`) * 12},28)`} />
          )))}
          <rect x={-300} y={1500} width={1680} height={600} fill="#121212" />
          <ellipse cx={420} cy={1640} rx={260} ry={50} fill="#000" opacity={0.6} />
          {/* luz azul refletida */}
          <ellipse cx={540} cy={900} rx={700} ry={600} fill="#3fd6ff" opacity={0.12 * brilho} />
          {/* canos de vidro com energia */}
          {[-1, 1].map((l) => (
            <g key={l}>
              <path d={`M ${540 + l * 120} 600 L ${540 + l * 120} 300 L ${540 + l * 700} 300`} stroke="#9fb7c0" strokeWidth={56} fill="none" opacity={0.35} />
              <path d={`M ${540 + l * 120} 600 L ${540 + l * 120} 300 L ${540 + l * 700} 300`} stroke="#8ff" strokeWidth={18} fill="none" strokeDasharray="30 40" strokeDashoffset={frame * 12 * vel * l} opacity={0.3 + 0.7 * vel} filter="url(#brilhoM)" />
            </g>
          ))}
          <g transform={`translate(540 1000) scale(${escala}) translate(-540 -1000)`}>
            {/* bloco */}
            <rect x={170} y={600} width={740} height={760} rx={40} fill="url(#aco)" stroke="#0e0c0a" strokeWidth={10} />
            {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={i < 5 ? 210 : 870} cy={650 + (i % 5) * 160} r={14} fill="#1a1715" />)}
            {Array.from({ length: 7 }, (_, i) => <rect key={`a${i}`} x={200 + i * 100} y={1200} width={60} height={130} rx={8} fill="#2a2420" />)}
            {/* escotilha */}
            <circle cx={540} cy={900} r={230} fill="#2d2823" stroke="#8a7a60" strokeWidth={16} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <circle key={i} cx={540 + Math.cos(a) * 210} cy={900 + Math.sin(a) * 210} r={10} fill="#b9a57f" />;
            })}
            <circle cx={540} cy={900} r={190} fill={ligado ? 'url(#nucleo)' : '#0b1a22'} opacity={ligado ? 0.4 + 0.6 * brilho : 1} />
            <g clipPath="url(#escotilha)">
              {ligado && Array.from({ length: 7 }, (_, i) => {
                const a = (ang * 0.6 + i * 51) * Math.PI / 180;
                return <ellipse key={i} cx={540 + Math.cos(a) * 90} cy={900 + Math.sin(a) * 90} rx={60} ry={18} fill="#e8ffff" opacity={0.35} transform={`rotate(${(a * 180) / Math.PI + 90} ${540 + Math.cos(a) * 90} ${900 + Math.sin(a) * 90})`} filter="url(#brilhoM)" />;
              })}
              {rosto > 0 && (
                <g opacity={rosto} transform={`translate(540 900) scale(${0.7 + rosto * 0.5})`}>
                  <ellipse cx={-70} cy={-10} rx={34} ry={22} fill="#012" />
                  <ellipse cx={70} cy={-10} rx={34} ry={22} fill="#012" />
                  <circle cx={-70} cy={-10} r={8} fill="#fff" />
                  <circle cx={70} cy={-10} r={8} fill="#fff" />
                  <path d="M -20 60 Q 0 75 20 60 M 0 40 L 0 60" stroke="#012" strokeWidth={8} fill="none" />
                  {/* patas no vidro */}
                  {[-130, 130].map((x) => <g key={x} fill="#bff" opacity={0.7}><ellipse cx={x} cy={110} rx={30} ry={22} />{[-18, 0, 18].map((d) => <circle key={d} cx={x + d} cy={78} r={9} />)}</g>)}
                </g>
              )}
              {/* reflexo do vidro */}
              <ellipse cx={470} cy={800} rx={120} ry={40} fill="#fff" opacity={0.18} transform="rotate(-35 470 800)" />
            </g>
            {/* pistoes */}
            {[0, 1, 2].map((k) => (
              <g key={k} transform={`translate(${330 + k * 210} 0)`}>
                <rect x={-50} y={380 + pist(k)} width={100} height={240} fill="#9c9488" stroke="#222" strokeWidth={6} />
                <rect x={-60} y={360 + pist(k)} width={120} height={36} fill="#5d5650" />
                <rect x={-14} y={620} width={28} height={30} fill="#333" />
              </g>
            ))}
            {/* volante */}
            <g transform={`translate(900 1280) rotate(${ang})`}>
              <circle r={170} fill="none" stroke="#3a332c" strokeWidth={40} />
              {[0, 60, 120].map((a) => <rect key={a} x={-12} y={-165} width={24} height={330} fill="#3a332c" transform={`rotate(${a})`} />)}
              <circle r={40} fill="#6a5f50" />
            </g>
            {/* placa */}
            <rect x={300} y={1150} width={480} height={60} fill="#c7a64a" />
            <text x={540} y={1192} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={34} fill="#2a1d0a">{txt(params, 'placa', 'MOTOR ANÍMICO Nº 1')}</text>
          </g>
          {/* fagulhas e vapor na sobrecarga */}
          {sobre && Array.from({ length: 22 }, (_, i) => {
            const t = (frame * 0.04 + random(`fg-${i}`)) % 1;
            const x0 = 200 + random(`fgx-${i}`) * 680;
            return <line key={i} x1={x0 + t * (random(`fgd-${i}`) - 0.5) * 500} y1={620 - t * 300 + t * t * 500} x2={x0 + t * (random(`fgd-${i}`) - 0.5) * 500 + 8} y2={620 - t * 300 + t * t * 500 + 14} stroke="#ffd36a" strokeWidth={6} opacity={1 - t} />;
          })}
          {sobre && Math.floor(frame / 4) % 2 === 0 && <rect x={-300} y={-200} width={1680} height={2300} fill="#ff2a1a" opacity={0.15} />}
        </g>
      </svg>
    </AbsoluteFill>
  );
}
