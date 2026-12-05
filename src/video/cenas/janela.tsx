import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, type Exemplo, type PropsCena } from '../lib/params.ts';
import { Lua } from './noite.tsx';

export const exemplo: Exemplo = {
  descricao: 'Pictograma P&B de dentro de casa: janela com a lua de olhos abertos la fora, cortinas que fecham, silhueta que aparece no vidro.',
  segundos: 5,
  params: { cortina_fecha: [1.5, 3], silhueta_em: -1, lua_tam: 120 },
};

const B = '#f2f2f2';
const P = '#050505';

// params:
//   cortina_fecha [ini, fim] (s)  cortinas fecham; cortina (0..1) posicao fixa se nao animar
//   lua_tam, lua_aproxima [ini, fim, esc], olhos_abrem (s, -1 = abertos), sorriso_em (s)
//   silhueta_em (s)               silhueta de alguem parado do lado de fora do vidro (-1 = nunca)
//   fresta                        largura (px) que sobra entre as cortinas fechadas
export default function CenaJanela({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const cf = lista(params, 'cortina_fecha', []);
  const fechada = cf.length === 2 ? interpolate(s, [cf[0], cf[1]], [0, 1], CLAMP) : num(params, 'cortina', 0);
  const fresta = num(params, 'fresta', 40);
  const ap = lista(params, 'lua_aproxima', []);
  const tam = num(params, 'lua_tam', 120) * (ap.length === 3 ? interpolate(s, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1);
  const abre = num(params, 'olhos_abrem', -1);
  const abertura = abre < 0 ? 1 : interpolate(s, [abre, abre + 0.5], [0, 1], CLAMP);
  const sorrisoEm = num(params, 'sorriso_em', -1);
  const sorriso = sorrisoEm < 0 ? 0 : interpolate(s, [sorrisoEm, sorrisoEm + 0.8], [0, 1], CLAMP);
  const silEm = num(params, 'silhueta_em', -1);
  const sil = silEm >= 0 && s >= silEm;

  // janela: x 190..890, y 420..1320
  const jx = 190, jy = 420, jw = 700, jh = 900;
  const larguraCortina = interpolate(fechada, [0, 1], [90, jw / 2 - fresta / 2 + 40]);

  return (
    <AbsoluteFill style={{ background: '#121212' }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        {/* parede com textura de linhas */}
        {Array.from({ length: 24 }, (_, i) => <line key={i} x1={0} y1={i * 80} x2={1080} y2={i * 80 + 40} stroke="#1c1c1c" strokeWidth={6} />)}
        <rect x={jx} y={jy} width={jw} height={jh} fill={P} />
        <clipPath id="vidro"><rect x={jx} y={jy} width={jw} height={jh} /></clipPath>
        <g clipPath="url(#vidro)">
          <g transform={`translate(${jx + jw * 0.62} ${jy + 260})`}>
            <Lua tam={tam} abertura={abertura} olharX={0} olharY={0.2} sorriso={sorriso} />
          </g>
          {sil && (
            <g fill="#000" stroke={B} strokeWidth={6}>
              <circle cx={jx + jw * 0.35} cy={jy + jh - 330} r={70} />
              <path d={`M ${jx + jw * 0.35 - 140} ${jy + jh} Q ${jx + jw * 0.35} ${jy + jh - 300} ${jx + jw * 0.35 + 140} ${jy + jh}`} />
              <circle cx={jx + jw * 0.35 - 22} cy={jy + jh - 335} r={9} fill={B} stroke="none" />
              <circle cx={jx + jw * 0.35 + 22} cy={jy + jh - 335} r={9} fill={B} stroke="none" />
            </g>
          )}
        </g>
        {/* moldura em cruz */}
        <g stroke={B} strokeWidth={16} fill="none">
          <rect x={jx} y={jy} width={jw} height={jh} />
          <line x1={jx + jw / 2} y1={jy} x2={jx + jw / 2} y2={jy + jh} />
          <line x1={jx} y1={jy + jh / 2} x2={jx + jw} y2={jy + jh / 2} />
        </g>
        <line x1={jx - 60} y1={jy + jh + 30} x2={jx + jw + 60} y2={jy + jh + 30} stroke={B} strokeWidth={22} />
        {/* cortinas */}
        <line x1={jx - 80} y1={jy - 50} x2={jx + jw + 80} y2={jy - 50} stroke={B} strokeWidth={14} />
        {[-1, 1].map((l) => {
          const x0 = l < 0 ? jx - 70 : jx + jw + 70;
          const x1 = x0 - l * larguraCortina;
          const dobras = Array.from({ length: 5 }, (_, i) => x0 + (x1 - x0) * ((i + 1) / 6));
          return (
            <g key={l}>
              <path d={`M ${x0} ${jy - 50} L ${x1} ${jy - 50} L ${x1 + l * 15} ${jy + jh + 160} L ${x0} ${jy + jh + 160} Z`} fill="#2a2a2a" stroke={B} strokeWidth={8} />
              {dobras.map((x, i) => <line key={i} x1={x} y1={jy - 40} x2={x + l * 3} y2={jy + jh + 150} stroke={B} strokeOpacity={0.35} strokeWidth={5} />)}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
}
