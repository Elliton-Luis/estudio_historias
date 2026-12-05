import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { Observador, quadroSalto } from '../componentes/observador.tsx';

export const exemplo: Exemplo = {
  descricao: 'Filmagem caseira P&B em primeira pessoa numa sala escura iluminada so por uma TV com estatica. Vistas: sala, reflexo na tela (criatura atras do sofa), sofa vazio, olhos na tela, camera caida com pes entrando.',
  segundos: 5,
  params: { vista: 'tela', estatica: 0.45, figura_em: 1.5, aproxima: [0, 5, 1.15] },
};

const Estatica: React.FC<{ id: string; frame: number; x: number; y: number; w: number; h: number; opacidade: number }> = ({ id, frame, x, y, w, h, opacidade }) => (
  <>
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves={1} seed={frame % 97} />
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.4 0 0 0 -0.75" />
    </filter>
    <rect x={x} y={y} width={w} height={h} fill="#555" opacity={opacidade} />
    <rect x={x} y={y} width={w} height={h} filter={`url(#${id})`} opacity={opacidade} />
  </>
);

const TV: React.FC<{ x: number; y: number; esc: number; children: React.ReactNode }> = ({ x, y, esc, children }) => (
  <g transform={`translate(${x} ${y}) scale(${esc})`}>
    <rect x={-170} y={-140} width={340} height={280} rx={26} fill="#3a3a3a" stroke="#0a0a0a" strokeWidth={6} />
    <rect x={-145} y={-118} width={250} height={210} rx={28} fill="#050505" />
    <g>{children}</g>
    {[-95, -50].map((yy) => <circle key={yy} cx={135} cy={yy} r={11} fill="#202020" />)}
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={122} y={-5 + i * 16} width={26} height={6} fill="#202020" />)}
  </g>
);

// params:
//   vista        "sala" | "tela" | "sofa" | "olhos" | "chao"
//   estatica     0..1 intensidade da estatica na TV (0 = tela escura, reflexo visivel)
//   figura_em    s: a criatura aparece no reflexo (vista tela) / no canto (sala) (-1 = nunca)
//   aproxima     [ini, fim, zoom] camera chega mais perto devagar
//   tremor       0..2 camera na mao (padrao 1)
//   sorriso_em   s: sorriso vertical (vista olhos)
//   brilho       compensacao de brilho (padrao 1.45)
//   pes_em       [ini, fim] s: pes entram no quadro (vista chao); neve_em (s) ruido branco total
export default function CenaSalaEscura({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const vista = txt(params, 'vista', 'sala');
  const est = num(params, 'estatica', 0.8);
  const ap = lista(params, 'aproxima', []);
  const zoom = ap.length === 3 ? interpolate(s, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1;
  const tr = num(params, 'tremor', 1);
  const dx = tr * (Math.sin(frame * 0.07) * 14 + Math.sin(frame * 0.23) * 6 + (random(`se-x-${frame}`) - 0.5) * 4);
  const dy = tr * (Math.sin(frame * 0.05 + 1) * 12 + Math.sin(frame * 0.31) * 5);
  const rot = tr * Math.sin(frame * 0.045) * 1.4;
  const luzTV = 0.75 + random(`se-l-${Math.floor(frame / 2)}`) * 0.25;
  const figEm = num(params, 'figura_em', -1);
  const fq = quadroSalto(frame, 2); // criatura a 15 fps
  const figura = figEm >= 0 && fq / fps >= figEm;
  // salto de quadros: a cada ~0.6s a criatura "pula" um pouco mais perto
  const saltos = figura ? Math.floor((fq / fps - figEm) / 0.6) : 0;
  const sorrisoEm = num(params, 'sorriso_em', -1);
  const sorriso = sorrisoEm < 0 ? 0 : interpolate(s, [sorrisoEm, sorrisoEm + 0.6], [0, 1], CLAMP);
  const pes = lista(params, 'pes_em', []);
  const pesP = pes.length === 2 ? interpolate(quadroSalto(frame, 2) / fps, [pes[0], pes[1]], [0, 1], CLAMP) : 0;
  const neveEm = num(params, 'neve_em', -1);
  const neve = neveEm >= 0 && s >= neveEm;

  const camera = (filhos: React.ReactNode) => (
    <g transform={`translate(${540 + dx} ${960 + dy}) rotate(${rot}) scale(${zoom * 1.06}) translate(-540 -960)`}>{filhos}</g>
  );

  let conteudo: React.ReactNode = null;
  if (vista === 'sala') {
    conteudo = camera(
      <>
        <rect x={-100} y={-100} width={1280} height={2120} fill="#3a3a3a" />
        <polygon points="-100,1300 1180,1300 1180,2020 -100,2020" fill="#262626" />
        {/* luz da TV nas paredes */}
        <radialGradient id="se-luz"><stop offset="0" stopColor="#fff" stopOpacity={0.45 * luzTV} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <ellipse cx={850} cy={1060} rx={800} ry={800} fill="url(#se-luz)" />
        {/* janela coberta com tecido escuro */}
        <rect x={120} y={520} width={360} height={460} fill="#141414" stroke="#6a6a6a" strokeWidth={12} />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${150 + i * 90} 525 q 15 230 0 450`} stroke="#2e2e2e" strokeWidth={8} fill="none" />)}
        {/* porta */}
        <rect x={-60} y={700} width={140} height={600} fill="#161616" stroke="#555" strokeWidth={8} />
        <rect x={640} y={1250} width={420} height={170} fill="#4a4a4a" />
        <TV x={850} y={1060} esc={1.3}>
          <Estatica id="se-est-sala" frame={frame} x={-145} y={-118} w={250} h={210} opacidade={est} />
        </TV>
        {figura && <Observador x={170 + Math.min(saltos, 4) * 40} y={1310} altura={760} contorno="#666" />}
      </>,
    );
  } else if (vista === 'tela' || vista === 'olhos') {
    const vidro = { x: -145, y: -118, w: 250, h: 210 };
    conteudo = camera(
      <>
        <rect x={-100} y={-100} width={1280} height={2120} fill="#2e2e2e" />
        <radialGradient id="se-luz2"><stop offset="0" stopColor="#fff" stopOpacity={vista === 'olhos' ? 0.08 : 0.35 * luzTV} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <ellipse cx={600} cy={960} rx={900} ry={1000} fill="url(#se-luz2)" />
        <TV x={600} y={960} esc={3.6}>
          <clipPath id="se-vidro"><rect x={vidro.x} y={vidro.y} width={vidro.w} height={vidro.h} rx={28} /></clipPath>
          <g clipPath="url(#se-vidro)">
            <rect x={vidro.x} y={vidro.y} width={vidro.w} height={vidro.h} fill={vista === 'olhos' ? '#050505' : '#1e1e1e'} />
            {vista === 'tela' && (
              // reflexo distorcido da sala: cinegrafista no meio, sofa atras, criatura no canto escuro
              <g opacity={0.95} transform="scale(1.08 0.94)">
                <path d="M -150 40 Q -20 20 110 40 L 110 100 L -150 100 Z" fill="#555" />
                <rect x={-120} y={10} width={200} height={40} rx={14} fill="#666" />
                <circle cx={-20} cy={-20} r={24} fill="#777" />
                <path d="M -60 70 Q -20 -10 20 70 Z" fill="#777" />
                <rect x={-30} y={0} width={22} height={14} fill="#999" />
                {figura && (
                  <g transform={`translate(${70 - Math.min(saltos, 3) * 10} 0)`}>
                    <Observador x={0} y={40} altura={150 + Math.min(saltos, 3) * 14} contorno="#9a9a9a" />
                  </g>
                )}
                <path d="M -140 -110 L -100 30 M 100 -110 L 70 30" stroke="#444" strokeWidth={3} />
              </g>
            )}
            {vista === 'tela' && <Estatica id="se-est-tela" frame={frame} x={vidro.x} y={vidro.y} w={vidro.w} h={vidro.h} opacidade={est} />}
            {vista === 'olhos' && (
              <g transform={`scale(${1 + 0.05 * Math.sin(fq * 0.05)})`}>
                <circle cx={-62} cy={-20} r={52} fill="#fff" />
                <circle cx={42} cy={-20} r={52} fill="#fff" />
                {sorriso > 0 && <path d={`M -22 50 Q -10 ${50 + 160 * sorriso} 2 50`} fill="#eee" opacity={sorriso} />}
              </g>
            )}
            <ellipse cx={-60} cy={-80} rx={70} ry={22} fill="#fff" opacity={0.08} transform="rotate(-20)" />
          </g>
        </TV>
      </>,
    );
  } else if (vista === 'sofa') {
    conteudo = camera(
      <>
        <rect x={-100} y={-100} width={1280} height={2120} fill="#3c3c3c" />
        <polygon points="-100,1350 1180,1350 1180,2020 -100,2020" fill="#252525" />
        <polygon points="760,-100 1180,-100 1180,2020 760,1350" fill="#222" />
        <radialGradient id="se-luz3"><stop offset="0" stopColor="#fff" stopOpacity={0.35 * luzTV} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <ellipse cx={300} cy={1200} rx={800} ry={800} fill="url(#se-luz3)" />
        {/* sofa */}
        <rect x={110} y={980} width={760} height={230} rx={50} fill="#6a6a6a" />
        <rect x={80} y={1150} width={820} height={200} rx={40} fill="#5a5a5a" />
        <rect x={60} y={1080} width={120} height={290} rx={40} fill="#727272" />
        <rect x={800} y={1080} width={120} height={290} rx={40} fill="#727272" />
        <rect x={180} y={1170} width={300} height={70} rx={20} fill="#626262" />
        <rect x={500} y={1170} width={300} height={70} rx={20} fill="#626262" />
        {/* quadro torto e sombra no canto */}
        <rect x={300} y={600} width={220} height={160} fill="none" stroke="#666" strokeWidth={14} transform="rotate(-4 410 680)" />
        <rect x={770} y={400} width={300} height={950} fill="#0a0a0a" opacity={0.7} />
      </>,
    );
  } else if (vista === 'chao') {
    // camera caida de lado: tudo girado 90 graus
    conteudo = (
      <g transform={`translate(540 960) rotate(90) translate(-960 -540)`}>
        <rect x={-200} y={-200} width={2320} height={1480} fill="#5c5c5c" />
        <rect x={-200} y={560} width={2320} height={800} fill="#3e3e3e" />
        <rect x={-200} y={520} width={2320} height={46} fill="#8a8a8a" />
        {Array.from({ length: 14 }, (_, i) => <line key={i} x1={-200 + i * 180} y1={566} x2={-400 + i * 230} y2={1300} stroke="#4a4a4a" strokeWidth={6} />)}
        {/* pes descalcos, cinzentos e alongados, entrando em saltos */}
        {pesP > 0 && [0, 1].map((k) => (
          <g key={k} transform={`translate(${2200 - pesP * 1150 + k * 220} ${700 + k * 60})`}>
            <path d="M 0 0 L 380 -12 Q 430 0 420 30 L 10 60 Q -20 30 0 0 Z" fill="#8e8e8e" stroke="#1b1b1b" strokeWidth={6} />
            {[0, 1, 2, 3, 4].map((d) => <path key={d} d={`M 10 ${10 + d * 11} l -70 ${-4 + d * 3}`} stroke="#8e8e8e" strokeWidth={9} strokeLinecap="round" />)}
            <rect x={340} y={-500} width={70} height={500} fill="#6e6e6e" />
          </g>
        ))}
      </g>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {/* o filtro de fita escurece os cinzas medios: compensa aqui (exceto nos olhos, que precisam do preto) */}
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{ filter: vista === 'olhos' || neve ? undefined : `brightness(${num(params, 'brilho', 1.45)})` }}>
        {conteudo}
        {neve && <Estatica id="se-neve" frame={frame} x={0} y={0} w={1080} h={1920} opacidade={1} />}
      </svg>
    </AbsoluteFill>
  );
}
