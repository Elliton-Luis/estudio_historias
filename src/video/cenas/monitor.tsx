import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { planoAtual } from '../lib/planos.ts';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Monitor CRT de fosforo verde num gabinete bege: dois tracados de batimento (cobaia e motor), log digitado ou um rosto surgindo na estatica.',
  segundos: 5,
  params: { modo: 'ecg', parada_em: 1.5, motor_bate_em: 2.5 },
};

const FOSFORO = '#6dff8e';

function tracado(frame: number, ativo: (t: number) => number, y: number, amp: number, semente: string) {
  // desenha 120 amostras; cada x corresponde a um instante no passado (a linha corre para a esquerda)
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = frame - (120 - i) * 0.5;
    const a = ativo(t);
    const fase = ((t / 22) % 1 + 1) % 1;
    const pico = fase > 0.45 && fase < 0.5 ? -1 : fase >= 0.5 && fase < 0.55 ? 0.6 : fase > 0.7 && fase < 0.8 ? -0.18 : 0;
    const ruido = (random(`${semente}-${Math.floor(t)}`) - 0.5) * 0.05;
    pts.push(`${120 + i * 6.7},${y + (pico * a + ruido) * amp}`);
  }
  return pts.join(' ');
}

const CAMERAS: Record<string, [number, number, number]> = { geral: [540, 960, 1], tela: [540, 880, 1.3], close: [540, 880, 1.9], baixo: [540, 1100, 1.9] };

// params:
//   planos                   [["geral",0],["contador",2]]  geral | tela | close | baixo
//   modo           "ecg" | "texto" | "rosto"
//   ecg:           parada_em (s, a cobaia para; -1 = nunca), motor_bate_em (s, o motor comeca a bater; -1 = nunca)
//                  rotulos "COBAIA;MOTOR", bpm (numero exibido antes de parar; padrao 212)
//   texto:         linhas "LINHA 1;LINHA 2;..." digitadas em sequencia; alerta (s) a ultima linha pisca
//   rosto:         rosto_em (s) olhos e boca do animal surgem na estatica
export default function CenaMonitor({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const cam = CAMERAS[planoAtual(params, s)] ?? CAMERAS.geral;
  const modo = txt(params, 'modo', 'ecg');
  const paradaEm = num(params, 'parada_em', -1) * fps;
  const motorEm = num(params, 'motor_bate_em', -1) * fps;
  const bpm = Math.round(num(params, 'bpm', 212));
  const bpmTxt = `${String(bpm).padStart(3, '0')} BPM`;
  const [rot1, rot2] = txt(params, 'rotulos', 'COBAIA;MOTOR').split(/[;|]/);
  const linhas = txt(params, 'linhas', '').split(/[;|]/).filter(Boolean);
  const total = linhas.join('').length;
  const digitados = Math.floor(interpolate(frame, [3, 4 + total * 1.4], [0, total], CLAMP));
  const rostoEm = num(params, 'rosto_em', 0.8);
  const rosto = modo === 'rosto' ? interpolate(s, [rostoEm, rostoEm + 1.2], [0, 1], CLAMP) : 0;

  let resto = digitados;
  return (
    <AbsoluteFill style={{ background: '#0c0b09' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="tela" cx="0.5" cy="0.5" r="0.7">
            <stop offset="0" stopColor="#0f3a1a" /><stop offset="1" stopColor="#020a04" />
          </radialGradient>
          <filter id="fosforo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="estatica"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={1} seed={frame % 50} /><feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 1  0 0 0 0 0.45  0 0 0 0.9 0" /></filter>
          <clipPath id="vidroCRT"><rect x={110} y={520} width={860} height={720} rx={70} /></clipPath>
        </defs>
        <g transform={`translate(540 960) scale(${cam[2]}) translate(${-cam[0]} ${-cam[1]})`}>
        {/* mesa e gabinete */}
        <rect x={0} y={1500} width={1080} height={420} fill="#2a1c12" />
        <rect x={40} y={400} width={1000} height={1080} rx={40} fill="#c9bf9f" stroke="#7d7558" strokeWidth={8} />
        <rect x={80} y={490} width={920} height={780} rx={80} fill="#22201a" />
        <rect x={110} y={520} width={860} height={720} rx={70} fill="url(#tela)" />
        <g clipPath="url(#vidroCRT)">
          {modo === 'ecg' && (
            <>
              {Array.from({ length: 12 }, (_, i) => <line key={i} x1={110} y1={540 + i * 60} x2={970} y2={540 + i * 60} stroke="#1c5a2c" strokeWidth={2} />)}
              {Array.from({ length: 15 }, (_, i) => <line key={`v${i}`} x1={120 + i * 60} y1={520} x2={120 + i * 60} y2={1240} stroke="#1c5a2c" strokeWidth={2} />)}
              <text x={140} y={600} fontFamily="DejaVu Sans Mono" fontSize={40} fill={FOSFORO}>{rot1}</text>
              <polyline points={tracado(frame, (t) => (paradaEm < 0 || t < paradaEm ? 1 : 0), 760, 150, 'c1')} fill="none" stroke={FOSFORO} strokeWidth={6} filter="url(#fosforo)" />
              <text x={140} y={960} fontFamily="DejaVu Sans Mono" fontSize={40} fill={FOSFORO}>{rot2}</text>
              <polyline points={tracado(frame, (t) => (motorEm >= 0 && t >= motorEm ? 1.2 : 0), 1120, 150, 'c2')} fill="none" stroke={motorEm >= 0 && frame >= motorEm ? '#ff6a5a' : FOSFORO} strokeWidth={6} filter="url(#fosforo)" />
              <text x={950} y={600} textAnchor="end" fontFamily="DejaVu Sans Mono" fontSize={44} fill={FOSFORO}>{paradaEm >= 0 && frame >= paradaEm ? '000 BPM' : bpmTxt}</text>
              <text x={950} y={960} textAnchor="end" fontFamily="DejaVu Sans Mono" fontSize={44} fill={motorEm >= 0 && frame >= motorEm ? '#ff6a5a' : FOSFORO}>{motorEm >= 0 && frame >= motorEm ? bpmTxt : '--- BPM'}</text>
            </>
          )}
          {modo === 'texto' && linhas.map((l, i) => {
            const vis = l.slice(0, Math.max(0, resto));
            resto -= l.length;
            const ultima = i === linhas.length - 1;
            const pisca = ultima && vis.length === l.length && Math.floor(frame / 8) % 2 === 0;
            return (
              <text key={i} x={150} y={620 + i * 78} fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={48} fill={ultima && vis.length === l.length ? '#ff6a5a' : FOSFORO} opacity={pisca ? 0.3 : 1} filter="url(#fosforo)">
                {vis}{vis.length < l.length && vis.length > 0 ? '█' : ''}
              </text>
            );
          })}
          {modo === 'rosto' && (
            <>
              <rect x={110} y={520} width={860} height={720} filter="url(#estatica)" opacity={1 - rosto * 0.45} />
              <g opacity={rosto} transform={`translate(540 880) scale(${1 + rosto * 0.15})`}>
                <ellipse cx={-150} cy={-40} rx={70} ry={50 * rosto} fill="#001a06" />
                <ellipse cx={150} cy={-40} rx={70} ry={50 * rosto} fill="#001a06" />
                <circle cx={-150} cy={-40} r={14} fill="#c9ffd4" filter="url(#fosforo)" />
                <circle cx={150} cy={-40} r={14} fill="#c9ffd4" filter="url(#fosforo)" />
                <path d="M -60 150 Q 0 200 60 150 M 0 120 L 0 150" stroke="#001a06" strokeWidth={14} fill="none" />
                <path d="M -150 -150 L -110 -360 L -60 -150 M 150 -150 L 110 -360 L 60 -150" stroke="#001a06" strokeWidth={16} fill="none" opacity={0.7} />
              </g>
            </>
          )}
          {/* linhas de varredura e brilho do vidro */}
          {Array.from({ length: 90 }, (_, i) => <rect key={i} x={110} y={520 + i * 8} width={860} height={3} fill="#000" opacity={0.25} />)}
          <rect x={110} y={((frame * 12) % 900) + 420} width={860} height={60} fill="#9effb5" opacity={0.05} />
        </g>
        <ellipse cx={360} cy={640} rx={260} ry={90} fill="#fff" opacity={0.06} transform="rotate(-12 360 640)" />
        {/* botoes do gabinete */}
        {[200, 300, 400].map((x) => <circle key={x} cx={x} cy={1370} r={26} fill="#5a5444" />)}
        <circle cx={880} cy={1370} r={14} fill={Math.floor(frame / 15) % 2 ? '#ff3b30' : '#5a1a14'} />
        <text x={540} y={1385} textAnchor="middle" fontFamily="DejaVu Sans Condensed" fontWeight="bold" fontSize={34} fill="#6d6650">BIOMONITOR 7</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
