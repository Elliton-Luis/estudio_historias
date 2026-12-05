import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Gravacao domestica P&B de celular na mao: sala escura com fresta de cortina, corredor em breu total, flash estourado revelando silhueta secreta do Ekkó-Väv nas sombras e queda no chao.',
  segundos: 8,
  params: {
    fase: 'flash_armadilha',
    flash_em: 0.4,
    criatura_de: 0.45,
    criatura_ate: 0.63,
    cai_em: 0.78,
  },
};

const B = '#f2f2f2';
const P = '#040404';

type Enquadramento = { x: number; y: number; esc: number; dx?: number; dy?: number; desc?: number };

const PLANOS: Record<string, Enquadramento> = {
  geral: { x: 540, y: 960, esc: 1.0, desc: 0.04 },
  cortina: { x: 240, y: 820, esc: 1.45, dx: 40, desc: 0.06 },
  boca_corredor: { x: 540, y: 900, esc: 1.35, dy: -15, desc: 0.1 },
  fundo_escuro: { x: 540, y: 880, esc: 1.7, desc: 0.12 },
};

// params:
//   fase            "sala_corredor" | "flash_armadilha"
//   tempo_inicio    segundos iniciais mostrados no timer REC
//   pan_busca       intensidade da varredura esquerda/direita procurando o som
//   aproxima        [ini, fim, esc] zoom/passos lentos rumo a entrada do corredor
//   flash_em        s em que a lanterna/flash do celular liga
//   criatura_de     s em que a silhueta parcial aparece no relance do flash
//   criatura_ate    s em que a silhueta some / tela cai
//   cai_em          s em que o celular cai girando no chao e escurece para estatica
//   planos          cortes dinamicos: [["geral", 0], ["cortina", 4], ["boca_corredor", 8]]
export default function CenaEkkoVavCamera({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const fase = txt(params, 'fase', 'sala_corredor');
  const tempoBase = num(params, 'tempo_inicio', 10);
  const panBusca = num(params, 'pan_busca', 0);

  // Planos dinamicos
  const planos = (Array.isArray(params.planos) ? params.planos : [['geral', 0]]) as [string, number][];
  let idxPlano = 0;
  for (let i = 0; i < planos.length; i++) {
    if (t >= planos[i][1]) idxPlano = i;
  }
  const [nomePlano, tIniPlano] = planos[idxPlano];
  const tFimPlano = idxPlano + 1 < planos.length ? planos[idxPlano + 1][1] : duracao / fps;
  const progPlano = interpolate(t, [tIniPlano, Math.max(tIniPlano + 0.1, tFimPlano)], [0, 1], CLAMP);
  const cfg = PLANOS[nomePlano] ?? PLANOS.geral;

  const ap = lista(params, 'aproxima', []);
  const zoomExtra = ap.length === 3 ? interpolate(t, [ap[0], ap[1]], [1, ap[2]], CLAMP) : 1;
  const camEsc = (cfg.esc + (cfg.desc ?? 0.05) * progPlano) * zoomExtra;
  const camX = 540 - (cfg.x + (cfg.dx ?? 0) * progPlano) * camEsc;
  const camY = 960 - (cfg.y + (cfg.dy ?? 0) * progPlano) * camEsc;

  const segAtual = Math.floor(tempoBase + t);
  const mm = String(Math.floor(segAtual / 60)).padStart(2, '0');
  const ss = String(segAtual % 60).padStart(2, '0');
  const timerStr = `00:${mm}:${ss}`;

  const panX = panBusca > 0 ? Math.sin(t * 1.4) * 45 * panBusca : 0;
  const swayX = (random(`ekko-sx-${Math.floor(frame / 3)}`) - 0.5) * 10;
  const swayY = (random(`ekko-sy-${Math.floor(frame / 3)}`) - 0.5) * 8;

  const flashEm = num(params, 'flash_em', 0.4);
  const criaturaDe = num(params, 'criatura_de', 0.45);
  const criaturaAte = num(params, 'criatura_ate', 0.63);
  const caiEm = num(params, 'cai_em', 0.78);

  const flashLigado = fase === 'flash_armadilha' && t >= flashEm && t < caiEm + 0.2;
  const mostraCriatura = fase === 'flash_armadilha' && t >= criaturaDe && t <= criaturaAte;
  const caiu = fase === 'flash_armadilha' && t >= caiEm;

  const quedaProg = caiu ? interpolate(t, [caiEm, caiEm + 0.55], [0, 1], CLAMP) : 0;
  const rotQueda = caiu ? interpolate(quedaProg, [0, 1], [0, 82]) : 0;
  const transQuedaY = caiu ? interpolate(quedaProg, [0, 1], [0, 420]) : 0;
  const telaEscurecida = fase === 'flash_armadilha' && t >= caiEm + 0.58;
  const estaticaOp = telaEscurecida ? 0.55 + 0.35 * random(`ekko-est-${frame}`) : 0.08;

  return (
    <AbsoluteFill style={{ background: P, overflow: 'hidden', filter: 'grayscale(100%) contrast(1.18)' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <filter id="lembranca-borrada" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        {!telaEscurecida ? (
          <g
            transform={`translate(${camX + panX + swayX}, ${camY + swayY + transQuedaY}) scale(${camEsc}) rotate(${rotQueda}, 540, 960)`}
          >
            <rect x="-400" y="-400" width="1880" height="2720" fill="#070707" />
            <polygon points="-100,-100 320,380 320,1420 -100,2020" fill="#101010" stroke="#1e1e1e" strokeWidth={3} />
            <polygon points="1180,-100 760,380 760,1420 1180,2020" fill="#0e0e0e" stroke="#1e1e1e" strokeWidth={3} />

            {/* Fresta de cortina */}
            <g transform="translate(40, 460)">
              <rect x="0" y="0" width="120" height="580" fill="#090909" stroke="#222" strokeWidth={4} />
              <line x1="58" y1="0" x2="64" y2="580" stroke="#757575" strokeWidth={6} opacity={0.45} />
              <polygon points="58,0 64,0 240,1200 10,1200" fill="#888" opacity={0.07} />
            </g>

            <polygon points="820,1180 1080,1040 1080,1780 820,1620" fill="#0b0b0b" stroke="#202020" strokeWidth={4} />
            <polygon points="-100,2020 320,1420 760,1420 1180,2020" fill="#0b0b0b" stroke="#1a1a1a" strokeWidth={2} />

            {/* Corredor */}
            <g>
              <rect
                x="320"
                y="380"
                width="440"
                height="1040"
                fill={flashLigado ? '#181818' : '#010101'}
                stroke="#252525"
                strokeWidth={5}
              />

              {flashLigado && (
                <g>
                  <polygon points="320,380 420,480 420,1320 320,1420" fill="#e2e2e2" opacity={0.85} />
                  <polygon points="760,380 660,480 660,1320 760,1420" fill="#d2d2d2" opacity={0.85} />
                  <polygon points="320,380 760,380 660,480 420,480" fill="#b4b4b4" opacity={0.7} />
                  <polygon points="320,1420 420,1320 660,1320 760,1420" fill="#929292" opacity={0.75} />
                  <rect x="420" y="480" width="240" height="840" fill="#080808" />
                </g>
              )}

              {/* EKKÓ-VÄV: lembranca borrada e mal definida nas sombras (nunca definido) */}
              {mostraCriatura && (
                <g
                  transform={`translate(${540 + (random(`ekko-blur-x-${frame}`) - 0.5) * 18}, 1290)`}
                  opacity={0.58}
                  filter="url(#lembranca-borrada)"
                >
                  <polygon points="-42,-560 42,-560 28,-300 -28,-300" fill="#2b2b2b" />
                  <path d="M -36 -548 L -64 -360 L -56 -115" fill="none" stroke="#383838" strokeWidth={18} strokeLinecap="round" />
                  <path d="M 36 -548 L 64 -360 L 58 -110" fill="none" stroke="#303030" strokeWidth={18} strokeLinecap="round" />
                  <ellipse cx="0" cy="-620" rx="44" ry="62" fill="#323232" />
                  {[
                    [-12, -640, 11, 7],
                    [12, -630, 12, 8],
                    [-2, -610, 14, 9],
                    [14, -595, 10, 7],
                  ].map(([bx, by, rx, ry], idx) => (
                    <ellipse key={idx} cx={bx} cy={by} rx={rx} ry={ry} fill="#020202" />
                  ))}
                </g>
              )}
            </g>

            {flashLigado && (
              <radialGradient id="flash-estouro" cx="50%" cy="48%" r="55%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            )}
            {flashLigado && <rect x="-400" y="-400" width="1880" height="2720" fill="url(#flash-estouro)" />}
          </g>
        ) : (
          <g>
            <rect width="1080" height="1920" fill="#030303" />
            {Array.from({ length: 28 }, (_, i) => {
              const y = random(`st-y-${frame}-${i}`) * 1920;
              const h = 4 + random(`st-h-${frame}-${i}`) * 26;
              return (
                <rect
                  key={i}
                  x={0}
                  y={y}
                  width={1080}
                  height={h}
                  fill="#ffffff"
                  opacity={estaticaOp * random(`st-o-${frame}-${i}`) * 0.35}
                />
              );
            })}
          </g>
        )}

        {!telaEscurecida && (
          <g>
            <g transform="translate(70, 100)">
              {Math.floor(frame / 18) % 2 === 0 && <circle cx="14" cy="14" r="10" fill={B} />}
              <text x="38" y="23" fill={B} fontFamily="'Courier New', monospace" fontSize="30" fontWeight="bold">
                REC
              </text>
            </g>
            <text x="1010" y="123" fill={B} fontFamily="'Courier New', monospace" fontSize="30" textAnchor="end" fontWeight="bold">
              {timerStr}
            </text>
            <path d="M 60 220 L 60 170 L 110 170 M 1020 220 L 1020 170 L 970 170 M 60 1700 L 60 1750 L 110 1750 M 1020 1700 L 1020 1750 L 970 1750" fill="none" stroke={B} strokeWidth={3} opacity={0.45} />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
