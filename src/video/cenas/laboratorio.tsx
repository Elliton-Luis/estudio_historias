import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, bool, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao: 'Laboratorio clandestino colorido: camara de vidro com um coelho, eletrodos, monitores, cano para o motor, sirene. A alma sai do animal e sobe brilhando.',
  segundos: 6,
  params: { estado: 'extraindo', alma_em: 1, planos: [['geral', 0], ['camara', 2.5], ['coelho', 4.5]] },
};

// Coelho 2D (reaproveitado no motor). vida 1..0: cor e respiracao somem; olhos "vivo" | "vazio" | "brilho"
export const Coelho: React.FC<{ x: number; y: number; escala?: number; vida?: number; frame: number; olhos?: string; fantasma?: boolean }> = ({ x, y, escala = 1, vida = 1, frame, olhos = 'vivo', fantasma = false }) => {
  const resp = 1 + 0.035 * vida * Math.sin(frame * 0.25);
  const c = (a: number, b: number) => Math.round(a * vida + b * (1 - vida));
  const pelo = fantasma ? '#9ff8ff' : `rgb(${c(228, 92)},${c(220, 96)},${c(205, 100)})`;
  const sombra = fantasma ? '#4fd8e8' : `rgb(${c(190, 70)},${c(178, 72)},${c(165, 76)})`;
  const orelha = Math.sin(frame * 0.07) * 4 * vida;
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <ellipse cx={0} cy={-48 * resp} rx={78} ry={52 * resp} fill={pelo} />
      <ellipse cx={-20} cy={-30} rx={50} ry={26} fill={sombra} opacity={0.5} />
      <circle cx={-76} cy={-58} r={15} fill={fantasma ? '#e0ffff' : '#f6f2ea'} />
      <g transform={`translate(66 -86)`}>
        <ellipse cx={-14} cy={-62} rx={13} ry={46} fill={pelo} transform={`rotate(${-14 + orelha} -14 -20)`} />
        <ellipse cx={-14} cy={-62} rx={6} ry={34} fill={fantasma ? '#d8ffff' : '#e7a9a4'} transform={`rotate(${-14 + orelha} -14 -20)`} />
        <ellipse cx={12} cy={-58} rx={12} ry={42} fill={pelo} transform={`rotate(${12 - orelha} 12 -20)`} />
        <circle cx={0} cy={0} r={42} fill={pelo} />
        <circle cx={34} cy={10} r={7} fill={fantasma ? '#ffffff' : '#d98a8a'} />
        {olhos === 'vivo' && <><circle cx={14} cy={-8} r={9} fill="#1a0d0d" /><circle cx={17} cy={-11} r={3} fill="#fff" /></>}
        {olhos === 'vazio' && <circle cx={14} cy={-8} r={9} fill="#e8e8e8" />}
        {olhos === 'brilho' && <><circle cx={14} cy={-8} r={14} fill="#7ff" opacity={0.5} /><circle cx={14} cy={-8} r={7} fill="#fff" /></>}
      </g>
      <ellipse cx={40} cy={2} rx={22} ry={8} fill={sombra} />
      <ellipse cx={-48} cy={2} rx={30} ry={9} fill={sombra} />
    </g>
  );
};

const PLANOS: Record<string, [number, number, number]> = {
  // centro x, centro y, zoom
  geral: [540, 960, 1],
  camara: [540, 960, 1.75],
  coelho: [585, 1150, 3.6],
  teto: [540, 600, 2.4],
  cano: [800, 640, 2],
};

// params:
//   estado     "desligado" | "ligado" | "extraindo" | "sobrecarga"
//   alma_em    s em que a alma comeca a sair (so em extraindo/sobrecarga); alma_dur (s, padrao 3)
//   vazia      camara sem o coelho, vidro arranhado por dentro e rachado
//   planos     [["geral",0],["camara",2]]  geral | camara | coelho | teto | cano
//   rotulo     texto pintado na parede (padrao "EXP. 50")
export default function CenaLaboratorio({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const estado = txt(params, 'estado', 'ligado');
  const ligado = estado !== 'desligado';
  const extraindo = estado === 'extraindo' || estado === 'sobrecarga';
  const sobre = estado === 'sobrecarga';
  const vazia = bool(params, 'vazia', false);
  const almaEm = num(params, 'alma_em', 0.5);
  const almaDur = num(params, 'alma_dur', 3);
  const p = extraindo ? interpolate(s, [almaEm, almaEm + almaDur], [0, 1], CLAMP) : 0;
  const vida = 1 - p;
  const [cx, cy, z] = PLANOS[planoAtual(params, s)] ?? PLANOS.geral;
  const pisca = (k: string, chance: number) => random(`${k}-${Math.floor(frame / 2)}`) < chance;
  const luzTeto = ligado ? (pisca('lt', sobre ? 0.35 : 0.06) ? 0.25 : 1) : 0.55;
  const sirene = extraindo ? (Math.sin(frame * 0.3) + 1) / 2 : 0;
  const tremor = sobre ? (random(`lab-tr-${frame}`) - 0.5) * 14 : 0;
  const vidroCor = ligado ? (extraindo ? `rgba(90,255,240,${0.12 + 0.18 * p})` : 'rgba(120,220,255,0.10)') : 'rgba(120,160,170,0.06)';

  const arcos = extraindo && !vazia
    ? Array.from({ length: sobre ? 4 : 2 }, (_, i) => {
        if (random(`arco-on-${i}-${Math.floor(frame / 2)}`) > 0.6) return null;
        let d = `M ${470 + i * 40} 660`;
        for (let k = 1; k <= 8; k++) d += ` L ${540 + (random(`arco-${i}-${k}-${frame}`) - 0.5) * 160} ${660 + k * 60}`;
        return <path key={i} d={d} stroke="#c9ffff" strokeWidth={5} fill="none" filter="url(#brilho)" />;
      })
    : null;

  return (
    <AbsoluteFill style={{ background: '#050a0a' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <defs>
          <filter id="brilho" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <linearGradient id="parede" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a4a46" /><stop offset="1" stopColor="#10302c" />
          </linearGradient>
          <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2b3337" /><stop offset="0.45" stopColor="#6b777c" /><stop offset="1" stopColor="#1e2427" />
          </linearGradient>
          <radialGradient id="poca" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#5ff" stopOpacity={0.5} /><stop offset="1" stopColor="#5ff" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(${540 + tremor} ${960}) scale(${z}) translate(${-cx} ${-cy})`}>
          <g opacity={0.35 + 0.65 * luzTeto}>
            <rect x={-400} y={-200} width={1880} height={1450} fill="url(#parede)" />
            {/* azulejos */}
            {Array.from({ length: 30 }, (_, i) => <line key={`h${i}`} x1={-400} y1={i * 60} x2={1480} y2={i * 60} stroke="#22564f" strokeWidth={3} />)}
            {Array.from({ length: 32 }, (_, i) => <line key={`v${i}`} x1={-400 + i * 60} y1={0} x2={-400 + i * 60} y2={1250} stroke="#22564f" strokeWidth={3} />)}
            {/* mancha de umidade */}
            <ellipse cx={180} cy={420} rx={160} ry={230} fill="#2b3b22" opacity={0.35} />
            <text x={250} y={560} fontFamily="DejaVu Sans Condensed" fontWeight="bold" fontSize={110} fill="#d9c27a" opacity={0.55} transform="rotate(-3 250 560)">{txt(params, 'rotulo', 'EXP. 50')}</text>
            {/* faixa de perigo */}
            {Array.from({ length: 40 }, (_, i) => <polygon key={i} points={`${-400 + i * 50},1180 ${-375 + i * 50},1180 ${-400 + i * 50 + 50},1230 ${-425 + i * 50 + 50},1230`} fill={i % 2 ? '#e2b100' : '#151515'} />)}
            {/* chao */}
            <rect x={-400} y={1250} width={1880} height={800} fill="#0d1414" />
            {Array.from({ length: 16 }, (_, i) => <line key={`c${i}`} x1={540} y1={1250} x2={-1600 + i * 280} y2={2100} stroke="#1c2a2a" strokeWidth={4} />)}
            {[1300, 1380, 1500, 1680, 1920].map((y) => <line key={y} x1={-400} y1={y} x2={1480} y2={y} stroke="#1c2a2a" strokeWidth={4} />)}
            {/* console com monitores */}
            <rect x={20} y={1040} width={300} height={240} fill="#3a4246" stroke="#11171a" strokeWidth={6} />
            {[60, 150, 240].map((x, i) => <circle key={x} cx={x} cy={1100} r={14} fill={ligado && (frame + i * 7) % 24 < 12 ? ['#ff3b30', '#ffd23f', '#3bff7a'][i] : '#222'} />)}
            {[0, 1].map((k) => (
              <g key={k} transform={`translate(${30 + k * 150} 860)`}>
                <rect width={140} height={120} rx={10} fill="#bdb49a" />
                <rect x={12} y={12} width={116} height={92} rx={14} fill={ligado ? '#0b2a12' : '#111'} />
                {ligado && Array.from({ length: 6 }, (_, j) => <rect key={j} x={22} y={22 + j * 13} width={20 + random(`mon-${k}-${j}-${Math.floor(frame / 6)}`) * 80} height={6} fill="#5dff7e" opacity={0.85} />)}
              </g>
            ))}
            {/* jaleco pendurado */}
            <path d="M 960 760 L 905 800 L 890 1080 L 1030 1080 L 1015 800 Z" fill="#cfd6d4" opacity={0.8} />
            <path d="M 960 760 L 940 900 M 960 760 L 980 900" stroke="#8d9795" strokeWidth={5} />
            <rect x={952} y={950} width={30} height={22} fill="#7a1d1d" opacity={0.7} />
            {/* cano para o motor */}
            <path d="M 600 590 L 600 430 Q 600 380 650 380 L 1480 380" stroke="url(#metal)" strokeWidth={70} fill="none" />
            <path d="M 600 590 L 600 430 Q 600 380 650 380 L 1480 380" stroke={extraindo ? '#7ff' : '#234'} strokeWidth={14} fill="none" strokeDasharray="40 50" strokeDashoffset={-frame * (extraindo ? 14 : 0)} opacity={extraindo ? 0.9 : 0.4} filter={extraindo ? 'url(#brilho)' : undefined} />
            <rect x={760} y={330} width={150} height={44} fill="#e2b100" /><text x={772} y={364} fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={30} fill="#111">→ MOTOR</text>
            {/* sirene */}
            <rect x={860} y={180} width={60} height={30} fill="#333" />
            <path d="M 865 180 Q 890 120 915 180 Z" fill={`rgb(${120 + 135 * sirene},20,20)`} />
            {extraindo && <ellipse cx={890} cy={170} rx={380} ry={140} fill="#ff2020" opacity={0.18 * sirene} />}
            {/* luminarias */}
            {[200, 540, 880].map((x) => <rect key={x} x={x - 120} y={60} width={240} height={26} rx={8} fill={luzTeto > 0.5 ? '#e6fff8' : '#3a4a48'} />)}
          </g>
          {/* camara de extracao */}
          <rect x={330} y={1250} width={420} height={150} fill="url(#metal)" stroke="#111" strokeWidth={6} />
          {[360, 720].map((x) => [1280, 1370].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={8} fill="#1a1f22" />))}
          <rect x={385} y={1300} width={310} height={50} fill="#111" />
          <text x={400} y={1336} fontFamily="DejaVu Sans Mono" fontWeight="bold" fontSize={30} fill={ligado ? '#5dff7e' : '#335'}>{`ALMA ${Math.round(p * 100).toString().padStart(3, '0')}%`}</text>
          <rect x={370} y={650} width={340} height={600} fill={vidroCor} />
          {ligado && <ellipse cx={540} cy={1200} rx={220} ry={90} fill="url(#poca)" opacity={0.5 + 0.5 * p} />}
          {!vazia && <Coelho x={540} y={1240} vida={vida} frame={frame} olhos={p > 0.85 ? 'vazio' : 'vivo'} />}
          {/* alma subindo */}
          {p > 0 && p < 1 && !vazia && (
            <g opacity={Math.sin(Math.PI * p) * 0.95} filter="url(#brilho)">
              <Coelho x={540 + Math.sin(frame * 0.2) * 12} y={1240 - p * 520} escala={1 + p * 0.25} frame={frame} fantasma olhos="brilho" />
            </g>
          )}
          {extraindo && !vazia && Array.from({ length: 14 }, (_, i) => {
            const t = ((frame * 0.02 + random(`part-${i}`)) % 1);
            return <circle key={i} cx={420 + random(`px-${i}`) * 240 + Math.sin(frame * 0.1 + i) * 10} cy={1220 - t * 560} r={3 + random(`pr-${i}`) * 5} fill="#bff" opacity={(1 - t) * (0.3 + 0.7 * p)} />;
          })}
          {arcos}
          {vazia && (
            <g stroke="#f2eee6" strokeWidth={4} opacity={0.75} fill="none">
              {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${420 + k * 16} ${930 + k * 6} L ${440 + k * 16} ${1160}`} />)}
              <path d="M 640 760 L 600 820 L 650 860 L 610 930 M 600 820 L 560 800" strokeWidth={3} />
            </g>
          )}
          {/* reflexos no vidro */}
          <rect x={395} y={680} width={20} height={540} fill="#ffffff" opacity={0.14} />
          <rect x={430} y={680} width={8} height={540} fill="#ffffff" opacity={0.1} />
          <rect x={370} y={650} width={340} height={600} fill="none" stroke="#9fb3b7" strokeWidth={8} />
          {/* tampa com eletrodos */}
          <rect x={340} y={570} width={400} height={90} fill="url(#metal)" stroke="#111" strokeWidth={6} />
          {[440, 540, 640].map((x) => <rect key={x} x={x - 10} y={655} width={20} height={45} fill="#c58b2f" />)}
          {[400, 680].map((x) => <path key={x} d={`M ${x} 570 Q ${x + (x < 540 ? -60 : 60)} 300 ${x + (x < 540 ? -120 : 120)} -200`} stroke="#151a1c" strokeWidth={22} fill="none" />)}
          {sobre && pisca('flash', 0.25) && <rect x={-400} y={-200} width={1880} height={2400} fill="#e8ffff" opacity={0.35} />}
        </g>
      </svg>
    </AbsoluteFill>
  );
}
