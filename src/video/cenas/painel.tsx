import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { planoAtual } from '../lib/planos.ts';
import { CLAMP, bool, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Painel de controle de metal: tres manometros, contador de energia, interruptores, lampadas e alavanca vermelha puxada por uma mao de luva.',
  segundos: 5,
  params: { alavanca_em: 1.2, energia: [0, 64], energia_em: [1.4, 4.5], perigo: false },
};

const Manometro: React.FC<{ x: number; y: number; r: number; valor: number; rotulo: string; frame: number; perigo: boolean; semente: string }> = ({ x, y, r, valor, rotulo, frame, perigo, semente }) => {
  const tremida = perigo ? (random(`${semente}-${frame}`) - 0.5) * 14 : (random(`${semente}-${Math.floor(frame / 3)}`) - 0.5) * 2;
  const ang = -120 + 240 * Math.min(1.05, valor) + tremida;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 18} fill="#9a7b3c" />
      <circle r={r} fill="#efe6cf" />
      {/* zona vermelha */}
      <path d={describeArc(0, 0, r * 0.8, 60, 120)} stroke="#c8261e" strokeWidth={r * 0.14} fill="none" />
      {Array.from({ length: 13 }, (_, i) => {
        const a = ((-120 + i * 20) - 90) * Math.PI / 180;
        return <line key={i} x1={Math.cos(a) * r * 0.72} y1={Math.sin(a) * r * 0.72} x2={Math.cos(a) * r * 0.9} y2={Math.sin(a) * r * 0.9} stroke="#222" strokeWidth={i % 3 ? 3 : 6} />;
      })}
      <text y={r * 0.45} textAnchor="middle" fontFamily="DejaVu Sans Condensed" fontWeight="bold" fontSize={r * 0.17} fill="#333">{rotulo}</text>
      <g transform={`rotate(${ang})`}>
        <polygon points={`-6,0 6,0 0,${-r * 0.85}`} fill="#b21010" />
      </g>
      <circle r={r * 0.09} fill="#222" />
      <ellipse cx={-r * 0.3} cy={-r * 0.4} rx={r * 0.35} ry={r * 0.15} fill="#fff" opacity={0.35} transform="rotate(-30)" />
    </g>
  );
};

function describeArc(x: number, y: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [x + r * Math.cos((a - 90) * Math.PI / 180), y + r * Math.sin((a - 90) * Math.PI / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
}

const CAMERAS: Record<string, [number, number, number]> = { geral: [540, 960, 1], manometros: [540, 620, 1.7], contador: [540, 1110, 2.1], alavanca: [790, 1400, 1.9], lampadas: [540, 1300, 2.2] };

// params:
//   planos                   [["geral",0],["contador",2]]  geral | manometros | contador | alavanca | lampadas
//   alavanca_em (s)          a mao puxa a alavanca (-1 = nunca; abaixada=true ja comeca puxada)
//   energia [de, ate]        contador em %; energia_em [ini, fim] (s) quando sobe
//   perigo                   ponteiros no vermelho e tremendo, lampadas vermelhas piscando
//   titulo                   placa do painel (padrao "EXTRATOR ANÍMICO MOD. 50")
//   subtitulo                rotulo sob o contador (padrao "ENERGIA PARA O MOTOR")
export default function CenaPainel({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const cam = CAMERAS[planoAtual(params, s)] ?? CAMERAS.geral;
  const perigo = bool(params, 'perigo', false);
  const alavEm = num(params, 'alavanca_em', -1);
  const puxada = bool(params, 'abaixada', false) ? 1 : alavEm < 0 ? 0 : interpolate(s, [alavEm, alavEm + 0.45], [0, 1], CLAMP);
  const [e0, e1] = lista(params, 'energia', [0, 0]);
  const [t0, t1] = lista(params, 'energia_em', [0.5, 3]);
  const energia = interpolate(s, [t0, t1], [e0, e1], CLAMP);
  const v = energia / 100;
  const alavAng = interpolate(puxada, [0, 1], [-35, 40]);
  const vermelho = perigo && Math.floor(frame / 5) % 2 === 0;

  return (
    <AbsoluteFill style={{ background: '#0b0f10' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="chapa" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#56605f" /><stop offset="0.5" stopColor="#3d4646" /><stop offset="1" stopColor="#2a3030" />
          </linearGradient>
          <filter id="brilhoP" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g transform={`translate(540 960) scale(${cam[2]}) translate(${-cam[0]} ${-cam[1]})`}>
        <rect x={40} y={180} width={1000} height={1560} rx={30} fill="url(#chapa)" stroke="#161b1b" strokeWidth={10} />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i < 6 ? 80 : 1000} cy={240 + (i % 6) * 290} r={11} fill="#232828" />)}
        {/* arranhoes e ferrugem */}
        {Array.from({ length: 18 }, (_, i) => <line key={i} x1={100 + random(`ar-${i}`) * 850} y1={250 + random(`ay-${i}`) * 1400} x2={140 + random(`ar-${i}`) * 850} y2={262 + random(`ay-${i}`) * 1400} stroke="#7d8786" strokeWidth={2} opacity={0.5} />)}
        <ellipse cx={900} cy={1600} rx={120} ry={60} fill="#6b3a1a" opacity={0.35} />
        <rect x={240} y={230} width={600} height={80} fill="#1b1f1f" />
        <text x={540} y={284} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={38} fill="#d9c27a">{txt(params, 'titulo', 'EXTRATOR ANÍMICO MOD. 50')}</text>
        <Manometro x={260} y={520} r={150} valor={0.15 + v * 0.9} rotulo="PRESSÃO" frame={frame} perigo={perigo} semente="m1" />
        <Manometro x={820} y={520} r={150} valor={v * 1.05} rotulo="ALMA" frame={frame} perigo={perigo} semente="m2" />
        <Manometro x={540} y={830} r={120} valor={0.3 + v * 0.6} rotulo="TEMP." frame={frame} perigo={perigo} semente="m3" />
        {/* contador */}
        <rect x={190} y={1010} width={700} height={170} rx={12} fill="#120707" stroke="#000" strokeWidth={6} />
        <text x={540} y={1130} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={110} fill="#ff6a2a" filter="url(#brilhoP)">{`${Math.round(energia).toString().padStart(3, '0')}%`}</text>
        <text x={540} y={1215} textAnchor="middle" fontFamily="DejaVu Sans Condensed" fontWeight="bold" fontSize={34} fill="#cfc6a8">{txt(params, 'subtitulo', 'ENERGIA PARA O MOTOR')}</text>
        {/* lampadas */}
        {Array.from({ length: 6 }, (_, i) => {
          const acesa = perigo ? vermelho : (frame + i * 9) % 30 < 18;
          const cor = perigo ? '#ff2a1a' : ['#3bff7a', '#ffd23f', '#3bff7a', '#4fd8ff', '#3bff7a', '#ffd23f'][i];
          return <circle key={i} cx={150 + i * 156} cy={1300} r={28} fill={acesa ? cor : '#2a2a2a'} stroke="#111" strokeWidth={6} filter={acesa ? 'url(#brilhoP)' : undefined} />;
        })}
        {/* interruptores */}
        {Array.from({ length: 4 }, (_, i) => (
          <g key={i} transform={`translate(${140 + i * 120} 1500)`}>
            <rect x={-30} y={-50} width={60} height={100} rx={8} fill="#1a1e1e" />
            <rect x={-9} y={i < 3 || s > 1 ? -45 : 0} width={18} height={45} rx={6} fill="#cfcfcf" />
          </g>
        ))}
        {/* alavanca + mao */}
        <g transform="translate(800 1600) scale(0.85)">
          <rect x={-60} y={-40} width={120} height={80} rx={10} fill="#1a1e1e" />
          <g transform={`rotate(${alavAng})`}>
            <rect x={-12} y={-300} width={24} height={300} fill="#8b9394" />
            <rect x={-40} y={-350} width={80} height={70} rx={20} fill="#c41a14" />
            {alavEm >= 0 && (
              <g transform={`translate(0 -320)`}>
                <path d="M -60 -30 Q -90 10 -60 50 L 60 50 Q 90 10 60 -30 Z" fill="#e3d99a" stroke="#6d6a40" strokeWidth={5} />
                {[-40, -14, 12, 38].map((x) => <rect key={x} x={x - 11} y={-48} width={22} height={34} rx={10} fill="#e3d99a" stroke="#6d6a40" strokeWidth={4} />)}
                <rect x={-70} y={50} width={140} height={260} fill="#d7dcd9" />
              </g>
            )}
          </g>
        </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
