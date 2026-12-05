import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { RostoObservador } from '../componentes/observador.tsx';

export const exemplo: Exemplo = {
  descricao: 'Slide de panfleto de seguranca antigo: fundo cinza, ilustracao minimalista P&B, regra numerada em serifa; o texto pode falhar e virar letras garrafais tremidas. Frame subliminar opcional.',
  segundos: 5,
  params: { numero: '1', desenho: 'casa_x', texto: 'Após as 22h, tranque as portas e cubra as janelas.' },
};

const SERIFA = '"DejaVu Serif", serif';
const P = '#111';
const B = '#f4f4f4';

const Desenho: React.FC<{ tipo: string; frame: number }> = ({ tipo, frame }) => {
  const traco = { stroke: P, strokeWidth: 10, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (tipo === 'casa_x') {
    return (
      <g>
        <polygon points="140,330 400,120 660,330" fill={B} {...traco} />
        <rect x={180} y={330} width={440} height={330} fill={B} {...traco} />
        <rect x={360} y={500} width={80} height={160} fill={P} />
        {[[220, 380], [490, 380]].map(([x, y]) => (
          <g key={x}>
            <rect x={x} y={y} width={90} height={90} fill={P} {...traco} />
            <path d={`M ${x + 8} ${y + 8} L ${x + 82} ${y + 82} M ${x + 82} ${y + 8} L ${x + 8} ${y + 82}`} stroke={B} strokeWidth={12} strokeLinecap="round" />
          </g>
        ))}
        <text x={400} y={110} textAnchor="middle" fontFamily={SERIFA} fontSize={50} fill={P}>22:00</text>
      </g>
    );
  }
  if (tipo === 'tv_ouvidos') {
    return (
      <g>
        <rect x={110} y={250} width={330} height={270} rx={30} fill={B} {...traco} />
        <rect x={140} y={280} width={270} height={210} rx={30} fill="#777" />
        {Array.from({ length: 70 }, (_, i) => (
          <rect key={i} x={145 + random(`pf-e-${i}-${Math.floor(frame / 2)}`) * 255} y={285 + random(`pf-y-${i}-${Math.floor(frame / 2)}`) * 195} width={14} height={5} fill={random(`pf-c-${i}`) > 0.5 ? B : P} />
        ))}
        <path d="M 200 520 L 170 600 M 350 520 L 380 600" {...traco} />
        <path d="M 210 200 L 275 250 L 340 200" fill="none" {...traco} />
        {/* pessoa cobrindo os ouvidos */}
        <g transform="translate(600 300)">
          <circle cx={0} cy={0} r={60} fill={B} {...traco} />
          <path d="M -40 70 L -60 300 L 60 300 L 40 70 Z" fill={B} {...traco} />
          <path d="M -45 80 Q -120 20 -62 -10 M 45 80 Q 120 20 62 -10" fill="none" {...traco} />
          <path d="M -40 300 L -50 420 M 40 300 L 50 420" {...traco} />
          <path d="M -22 18 Q 0 4 22 18" fill="none" stroke={P} strokeWidth={6} />
          <path d="M -24 -12 L -12 -8 M 24 -12 L 12 -8" stroke={P} strokeWidth={6} />
        </g>
        {[0, 1, 2].map((i) => <path key={i} d={`M ${470 + i * 14} ${300 - i * 30} q 20 40 0 80`} fill="none" stroke={P} strokeWidth={6} opacity={(frame / 6 + i) % 3 < 1.5 ? 1 : 0.3} />)}
      </g>
    );
  }
  if (tipo === 'janela_batidas') {
    return (
      <g>
        <rect x={200} y={140} width={400} height={480} fill={B} {...traco} />
        <path d="M 400 140 L 400 620 M 200 380 L 600 380" {...traco} />
        <rect x={215} y={155} width={370} height={450} fill="#444" opacity={0.4} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${640 + i * 30} ${330 + i * 25} l 40 -20 M ${640 + i * 30} ${380 + i * 25} l 50 0 M ${640 + i * 30} ${430 + i * 25} l 40 20`} stroke={P} strokeWidth={7} strokeLinecap="round" opacity={Math.floor(frame / 8) % 3 === i ? 1 : 0.25} />
        ))}
        <path d="M 140 700 L 660 700" {...traco} />
        <text x={400} y={690} textAnchor="middle" fontFamily={SERIFA} fontSize={44} fill={P}>NÃO VERIFIQUE</text>
      </g>
    );
  }
  return null;
};

// params:
//   numero          numero da regra ("" = sem selo)
//   desenho         "casa_x" | "tv_ouvidos" | "janela_batidas" | "nenhum"
//   texto           regra em serifa
//   falha_em (s)    o texto comeca a falhar e e trocado por texto_falha (garrafal, tremido)
//   texto_falha     ex.: "NÃO OLHE PARA O REFLEXO DA TELA."
//   subliminar (s)  2 quadros do rosto da criatura em alto contraste, sem aviso (-1 = nunca)
export default function CenaPanfleto({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const falhaEm = num(params, 'falha_em', -1);
  const falhando = falhaEm >= 0 && s >= falhaEm;
  const trocou = falhaEm >= 0 && s >= falhaEm + 0.9;
  const sub = num(params, 'subliminar', -1);
  const subQuadro = sub >= 0 && frame >= Math.round(sub * fps) && frame < Math.round(sub * fps) + 2;
  const texto = txt(params, 'texto', '');
  const numero = txt(params, 'numero', '');
  const desenho = txt(params, 'desenho', 'nenhum');
  const entra = interpolate(frame, [0, 8], [0, 1], CLAMP);
  // durante a falha, letras trocam por simbolos aleatorios
  const corrompido = falhando && !trocou
    ? [...texto].map((c, i) => (random(`pf-l-${i}-${Math.floor(frame / 2)}`) < (s - falhaEm) * 0.9 ? '▓▒░#%&'[Math.floor(random(`pf-s-${i}-${frame}`) * 6)] : c)).join('')
    : texto;
  const dx = falhando ? (random(`pf-dx-${frame}`) - 0.5) * (trocou ? 26 : 12) : 0;

  if (subQuadro) {
    return (
      <AbsoluteFill style={{ background: '#000' }}>
        <svg width="100%" height="100%" viewBox="-540 -960 1080 1920"><RostoObservador tam={620} sorriso={1} /></svg>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#8c8c8c', fontFamily: SERIFA, color: P, opacity: entra }}>
      <div style={{ position: 'absolute', top: 150, left: 70, right: 70, borderBottom: `6px solid ${P}`, paddingBottom: 18, fontSize: 40, letterSpacing: '0.1em', display: 'flex', justifyContent: 'space-between' }}>
        <span>DEFESA CIVIL</span><span>DIRETRIZES OBRIGATÓRIAS</span>
      </div>
      {numero && (
        <div style={{ position: 'absolute', top: 270, left: 70, width: 150, height: 150, borderRadius: 75, background: P, color: B, display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: 96 }}>{numero}</div>
      )}
      {desenho !== 'nenhum' && (
        <svg style={{ position: 'absolute', top: 420, left: 140 }} width="800" height="760" viewBox="0 0 800 760">
          <Desenho tipo={desenho} frame={frame} />
        </svg>
      )}
      {!trocou ? (
        <div style={{ position: 'absolute', top: desenho === 'nenhum' ? 640 : 1220, left: 90, right: 90, fontSize: desenho === 'nenhum' ? 78 : 62, lineHeight: 1.25, transform: `translateX(${dx}px)` }}>
          {numero && <b>Regra número {numero}: </b>}{corrompido}
        </div>
      ) : (
        <div style={{ position: 'absolute', top: 560, left: 50, right: 50, fontFamily: '"DejaVu Sans Condensed", sans-serif', fontWeight: 'bold', fontSize: 150, lineHeight: 1.02, color: '#000', textAlign: 'center', transform: `translate(${dx}px, ${(random(`pf-dy-${frame}`) - 0.5) * 20}px) skewX(${(random(`pf-sk-${Math.floor(frame / 3)}`) - 0.5) * 8}deg)`, textShadow: `${dx * 0.6}px 0 #fff` }}>
          {txt(params, 'texto_falha', 'NÃO OLHE.')}
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 150, left: 70, right: 70, borderTop: `4px solid ${P}`, paddingTop: 14, fontSize: 30, opacity: 0.8 }}>
        MANTENHA ESTE PANFLETO EM LOCAL VISÍVEL · DISTRIBUIÇÃO GRATUITA
      </div>
    </AbsoluteFill>
  );
}
