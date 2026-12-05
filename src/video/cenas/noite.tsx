import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, bool, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Noite em pictograma preto e branco: lua com olhos que abrem e seguem, pessoa de palito, casa, arvores secas.',
  segundos: 5,
  params: { olhos_abrem: 1, olhar: 'pessoa', pessoa: 'olhando', pessoa_x: 380, casa: 760, arvores: 2 },
};

const B = '#f2f2f2';
const P = '#050505';
const CHAO = 1480;

// Lua com rosto: olhos pretos amendoados (abertura 0..1), pupila branca que olha (olharX/Y -1..1), sorriso opcional
export const Lua: React.FC<{ tam: number; abertura: number; olharX: number; olharY: number; sorriso?: number; cor?: string; fundo?: string }> = ({ tam, abertura, olharX, olharY, sorriso = 0, cor = B, fundo = P }) => {
  const ex = tam * 0.36;
  const ey = -tam * 0.12;
  const rx = tam * 0.24;
  const ry = tam * 0.13 * Math.max(0.04, abertura);
  return (
    <g>
      <circle r={tam} fill={cor} />
      {/* crateras */}
      <circle cx={-tam * 0.5} cy={tam * 0.45} r={tam * 0.12} fill="none" stroke={fundo} strokeOpacity={0.25} strokeWidth={tam * 0.03} />
      <circle cx={tam * 0.55} cy={tam * 0.5} r={tam * 0.08} fill="none" stroke={fundo} strokeOpacity={0.25} strokeWidth={tam * 0.03} />
      {[-1, 1].map((l) => (
        <g key={l} transform={`translate(${l * ex} ${ey})`}>
          <ellipse rx={rx} ry={ry} fill={fundo} />
          {abertura > 0.3 && <circle cx={olharX * rx * 0.55} cy={olharY * ry * 0.4} r={tam * 0.035} fill={cor} />}
        </g>
      ))}
      {sorriso > 0 && (
        <path
          d={`M ${-tam * 0.5} ${tam * 0.32} Q 0 ${tam * (0.32 + 0.45 * sorriso)} ${tam * 0.5} ${tam * 0.32}`}
          fill="none" stroke={fundo} strokeWidth={tam * 0.05} strokeLinecap="round"
        />
      )}
    </g>
  );
};

// Pessoa de palito. pose: "olhando" (cabeca para cima) | "cabeca_baixa" | "parado" | "andando" | "de_costas"
export const Pessoa: React.FC<{ x: number; pose: string; frame: number; escala?: number; cor?: string }> = ({ x, pose, frame, escala = 1, cor = B }) => {
  const passo = pose === 'andando' ? Math.sin(frame * 0.35) : 0;
  const cabeca = pose === 'olhando' ? { x: 4, y: -330 } : pose === 'cabeca_baixa' ? { x: 22, y: -295 } : { x: 0, y: -320 };
  const traco = { stroke: cor, strokeWidth: 12, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <g transform={`translate(${x} ${CHAO}) scale(${escala})`}>
      <circle cx={cabeca.x} cy={cabeca.y} r={36} fill={cor} />
      {pose === 'olhando' && <line x1={-10} y1={-338} x2={22} y2={-352} stroke={P} strokeWidth={6} />}
      <line x1={0} y1={-280} x2={0} y2={-140} {...traco} />
      <path d={pose === 'cabeca_baixa' ? 'M0 -255 L-30 -170 M0 -255 L32 -175' : `M0 -255 L${-45 - 25 * passo} -165 M0 -255 L${45 - 25 * passo} -165`} {...traco} />
      <path d={`M0 -140 L${-35 + 40 * passo} 0 M0 -140 L${35 - 40 * passo} 0`} {...traco} />
    </g>
  );
};

const Arvore: React.FC<{ x: number; semente: string }> = ({ x, semente }) => {
  const h = 380 + random(`${semente}-h`) * 260;
  const galhos = Array.from({ length: 5 }, (_, i) => {
    const y = -h * (0.4 + i * 0.12);
    const lado = i % 2 ? 1 : -1;
    const c = 70 + random(`${semente}-g${i}`) * 90;
    return `M0 ${y} L${lado * c} ${y - c * 0.8}`;
  }).join(' ');
  return (
    <g transform={`translate(${x} ${CHAO})`} stroke={B} strokeWidth={10} strokeLinecap="round" fill="none">
      <line x1={0} y1={0} x2={0} y2={-h} />
      <path d={galhos} />
    </g>
  );
};

// params:
//   lua_x, lua_y, lua_tam        posicao e raio da lua (px, tela 1080x1920)
//   lua_aproxima [ini, fim, esc] a lua cresce ate esc entre ini e fim (s)
//   olhos_abrem (s)              quando os olhos abrem (-1 = ja abertos; "fechados" com olhos=false)
//   olhar                        "pessoa" | "camera" | "baixo" ; sorriso_em (s, -1 = nunca)
//   pessoa                       "nenhuma" | "olhando" | "cabeca_baixa" | "parado" | "andando"; pessoa_x
//   pessoa_anda [ini, fim, x0, x1]  move a pessoa (s, px)
//   casa (x, -1 = sem casa), janela_acesa, arvores (quantas), estrelas (quantas)
//   close                        rosto da lua ocupando a tela (ignora o resto)
export default function CenaNoite({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const close = bool(params, 'close', false);
  const ap = lista(params, 'lua_aproxima', []);
  const escalaLua = ap.length === 3 ? interpolate(s, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1;
  const tam = num(params, 'lua_tam', close ? 520 : 150) * escalaLua;
  const lx = num(params, 'lua_x', close ? 540 : 760);
  const ly = num(params, 'lua_y', close ? 900 : 420);
  const abre = num(params, 'olhos_abrem', -1);
  const abertura = bool(params, 'olhos', true) ? (abre < 0 ? 1 : interpolate(s, [abre, abre + 0.5], [0, 1], CLAMP)) : 0;
  const sorrisoEm = num(params, 'sorriso_em', -1);
  const sorriso = sorrisoEm < 0 ? 0 : interpolate(s, [sorrisoEm, sorrisoEm + 0.8], [0, 1], CLAMP);

  const pose = txt(params, 'pessoa', 'nenhuma');
  const anda = lista(params, 'pessoa_anda', []);
  const px = anda.length === 4 ? interpolate(s, [anda[0], anda[1]], [anda[2], anda[3]], CLAMP) : num(params, 'pessoa_x', 380);
  const andando = anda.length === 4 && s >= anda[0] && s <= anda[1];

  const olhar = txt(params, 'olhar', 'pessoa');
  const tremeOlho = (random(`noite-po-${Math.floor(frame / 40)}`) - 0.5) * 0.15;
  const olharX = olhar === 'camera' ? tremeOlho : olhar === 'baixo' ? 0 : Math.max(-1, Math.min(1, (px - lx) / 400));
  const olharY = olhar === 'camera' ? 0 : 1;

  const casa = num(params, 'casa', -1);
  const nArv = num(params, 'arvores', 0);
  const nEst = num(params, 'estrelas', 40);

  return (
    <AbsoluteFill style={{ background: P }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        {Array.from({ length: close ? 0 : nEst }, (_, i) => (
          <rect key={i} x={random(`est-x${i}`) * 1080} y={random(`est-y${i}`) * (CHAO - 200)} width={5} height={5} fill={B} opacity={0.4 + 0.6 * random(`est-b${i}-${Math.floor(frame / 15)}`)} />
        ))}
        <g transform={`translate(${lx} ${ly})`}>
          <Lua tam={tam} abertura={abertura} olharX={olharX} olharY={olharY} sorriso={sorriso} />
        </g>
        {!close && (
          <>
            <rect x={0} y={CHAO} width={1080} height={1920 - CHAO} fill={P} />
            <line x1={0} y1={CHAO} x2={1080} y2={CHAO} stroke={B} strokeWidth={8} />
            {Array.from({ length: nArv }, (_, i) => (
              <Arvore key={i} x={nArv === 1 ? 160 : 90 + (i * 900) / Math.max(1, nArv - 1)} semente={`arv-${i}`} />
            ))}
            {casa >= 0 && (
              <g transform={`translate(${casa} ${CHAO})`} stroke={B} strokeWidth={10} fill={P} strokeLinejoin="round">
                <rect x={-150} y={-280} width={300} height={280} />
                <polygon points="-185,-275 0,-450 185,-275" />
                <rect x={-40} y={-150} width={80} height={150} />
                <rect x={60} y={-230} width={65} height={65} fill={bool(params, 'janela_acesa', false) ? B : P} />
              </g>
            )}
            {pose !== 'nenhuma' && <Pessoa x={px} pose={andando ? 'andando' : pose} frame={frame} />}
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
}
