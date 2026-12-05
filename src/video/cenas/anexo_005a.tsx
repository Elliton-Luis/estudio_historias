import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Dashcam VHS-C em 4:3 (ANEXO #005-A): interior de carro parado em mirante rodoviario com neblina densa, silhueta colossal de >400m imóvel no horizonte, maos tremulas no volante/ignicao e motorista correndo para o barranco.',
  segundos: 14,
  params: {
    tarja: 'ANEXO #005-A // MIRANTE RODOVIÁRIO KM 42 — 17:52',
    fase: 'prisao',
    revela_em: 0,
    panico_em: 0,
    porta_em: 7.5,
    corre_em: 8.4,
    neve_em: 12.2,
    planos: [
      ['geral', 0],
      ['volante', 3.0],
      ['horizonte', 6.0],
      ['geral', 8.2],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  horizonte: { x: 545, y: 235, s: 1.75 },
  volante: { x: 325, y: 555, s: 1.68 },
  barranco: { x: 240, y: 375, s: 1.48 },
};

// params:
//   tarja       texto no canto superior esquerdo
//   fase        "horizonte" (neblina abre e revela o colosso) | "prisao" (maos tremulas, chave escapa, motorista foge pro barranco)
//   revela_em   s em que a neblina abre revelando o #005 no horizonte (fase horizonte)
//   panico_em   s em que as maos comecam a tremer no volante (fase horizonte)
//   porta_em    s em que a porta do carro abre (fase prisao)
//   corre_em    s em que o motorista sai correndo em direcao ao barranco (fase prisao)
//   neve_em     s em que corta para interferencia magnetica pesada (-1 = nunca)
//   planos      cortes de camera: [["geral",0],["horizonte",4]] (geral | horizonte | volante | barranco)
export default function CenaAnexo005A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #005-A // MIRANTE RODOVIÁRIO KM 42 — 17:52');
  const fase = txt(params, 'fase', 'horizonte');
  const revelaEm = num(params, 'revela_em', 4.2);
  const panicoEm = num(params, 'panico_em', 6.5);
  const portaEm = num(params, 'porta_em', 7.5);
  const correEm = num(params, 'corre_em', 8.4);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#08080a' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 40 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a5-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a5-nv-h-${frame}-${i}`) * 24}
              fill="#dcdcdc"
              opacity={0.22 + random(`a5-nv-o-${frame}-${i}`) * 0.55}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  const colossoVisivel =
    fase === 'prisao' ? 1 : interpolate(t, [revelaEm, revelaEm + 3.2], [0.06, 1], CLAMP);

  const emPanico = fase === 'prisao' || t >= panicoEm;
  const tremorIntensidade = fase === 'prisao' ? 5.5 : emPanico ? interpolate(t, [panicoEm, panicoEm + 2], [1, 4.5], CLAMP) : 0.6;

  const tremorX = (random(`a5-tx-${frame}`) - 0.5) * tremorIntensidade;
  const tremorY = (random(`a5-ty-${frame}`) - 0.5) * tremorIntensidade;

  const neblinaDesliza = (t * 14) % 240;
  const portaAberta = fase === 'prisao' && t >= portaEm;
  const correndo = fase === 'prisao' && t >= correEm;
  const correProg = correndo ? interpolate(t, [correEm, correEm + 3.0], [0, 1], CLAMP) : 0;

  return (
    <AbsoluteFill style={{ background: '#0a0b0d', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.32)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <linearGradient id="ceuLavado" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e6e8ec" />
            <stop offset="55%" stopColor="#aeb4bd" />
            <stop offset="100%" stopColor="#5d636d" />
          </linearGradient>
          <linearGradient id="neblinaVale" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cfd4dc" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#bcc2cc" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#777e88" stopOpacity="0.96" />
          </linearGradient>
        </defs>

        <g
          transform={`translate(${510 + tremorX * 0.4}, ${382 + tremorY * 0.4}) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}
        >
          {/* Ceu cinza-chumbo estourado */}
          <rect x="0" y="0" width="1020" height="475" fill="url(#ceuLavado)" />

          {/* Silhueta colossal do Especime #005 (>400m) imóvel no horizonte, topo sai fora do quadro */}
          <g opacity={colossoVisivel}>
            {/* Tronco vertical esguio gigantesco atravessando as nuvens */}
            <polygon points="528,0 598,0 584,365 542,365" fill="#15171c" />
            {/* Leves irregularidades organicas na silhueta */}
            <path d="M 528 0 Q 518 110 532 210 Q 536 290 542 365 L 584 365 Q 590 270 592 170 Q 604 80 598 0 Z" fill="#181b21" />
            {/* Bruma envolvendo a base e metade da altura */}
            <ellipse cx="562" cy="145" rx="180" ry="38" fill="#cfd5de" opacity="0.58" />
          </g>

          {/* Montanhas distantes no vale */}
          <polygon points="0,335 160,290 340,340 520,305 740,345 920,285 1020,320 1020,440 0,440" fill="#2c3038" />

          {/* Camadas de neblina densa deslizando pelo vale */}
          <g opacity={fase === 'prisao' ? 0.65 : interpolate(t, [revelaEm, revelaEm + 3], [0.96, 0.65], CLAMP)}>
            <ellipse cx={260 + neblinaDesliza * 0.35} cy="340" rx="340" ry="62" fill="#d3d8e0" opacity="0.72" />
            <ellipse cx={760 - neblinaDesliza * 0.25} cy="325" rx="360" ry="58" fill="#c6ccd6" opacity="0.68" />
            <rect x="0" y="330" width="1020" height="125" fill="url(#neblinaVale)" />
          </g>

          {/* Acostamento da estrada elevada e guard-rail */}
          <polygon points="0,415 1020,405 1020,520 0,520" fill="#23262c" />
          <line x1="0" y1="420" x2="1020" y2="412" stroke="#7f8691" strokeWidth="7" />
          {[90, 210, 330, 450, 570, 690, 810, 930].map((px) => (
            <rect key={px} x={px} y="415" width="9" height="36" fill="#4f545e" />
          ))}

          {/* Motorista saindo e correndo pela beira do barranco em direcao a mata */}
          {correndo && (
            <g
              transform={`translate(${interpolate(correProg, [0, 1], [175, 420])}, ${interpolate(correProg, [0, 1], [435, 398])}) scale(${interpolate(correProg, [0, 1], [1.1, 0.42])})`}
              opacity={interpolate(correProg, [0, 0.8, 1], [1, 0.9, 0.1], CLAMP)}
            >
              <circle cx="0" cy="-46" r="14" fill="#101216" />
              <path d="M -16 -28 L 16 -28 L 12 18 L -12 18 Z" fill="#14171c" />
              <line x1="-8" y1="18" x2={-16 + Math.sin(t * 15) * 14} y2="54" stroke="#101216" strokeWidth="9" strokeLinecap="round" />
              <line x1="8" y1="18" x2={16 - Math.sin(t * 15) * 14} y2="54" stroke="#101216" strokeWidth="9" strokeLinecap="round" />
            </g>
          )}

          {/* Moldura interna do carro (colunas A, teto, retrovisor, painel) */}
          <path d="M 0 0 L 1020 0 L 1020 765 L 925 765 L 870 110 L 150 110 L 95 765 L 0 765 Z" fill="#090a0d" />
          {/* Retrovisor interno */}
          <rect x="445" y="64" width="130" height="38" rx="6" fill="#14161b" stroke="#2c313a" strokeWidth="3" />

          {/* Painel do carro na parte inferior */}
          <path d="M 0 495 Q 480 462 1020 508 L 1020 765 L 0 765 Z" fill="#1d2028" stroke="#363c48" strokeWidth="4" />
          {/* Copo de cafe no painel */}
          <g transform="translate(650, 472)">
            <polygon points="-14,0 14,0 10,36 -10,36" fill="#6e7582" stroke="#1c1f24" strokeWidth="2" />
            <ellipse cx="0" cy="0" rx="15" ry="4" fill="#9ea4b0" />
          </g>

          {/* Volante e maos do motorista (somem se ele ja saiu correndo) */}
          {!correndo && (
            <g transform={`translate(${320 + tremorX}, ${595 + tremorY})`}>
              {/* Aro do volante */}
              <circle cx="0" cy="0" r="115" fill="none" stroke="#343a47" strokeWidth="24" />
              <circle cx="0" cy="0" r="115" fill="none" stroke="#545c6e" strokeWidth="3" />
              <rect x="-105" y="-12" width="210" height="24" rx="8" fill="#2a2f3a" />
              <rect x="-20" y="0" width="40" height="105" fill="#2a2f3a" />
              <circle cx="0" cy="0" r="34" fill="#363c4a" stroke="#586073" strokeWidth="3" />

              {/* Maos no volante (ou tentando encaixar a chave na ignicao a direita) */}
              {!portaAberta ? (
                <>
                  <ellipse cx="-95" cy="-42" rx="22" ry="16" fill="#8c929e" stroke="#14161a" strokeWidth="2" />
                  <ellipse
                    cx={fase === 'prisao' ? 115 + tremorX * 1.6 : 95}
                    cy={fase === 'prisao' ? -8 + tremorY * 1.6 : -42}
                    rx="22"
                    ry="16"
                    fill="#8c929e"
                    stroke="#14161a"
                    strokeWidth="2"
                  />
                </>
              ) : null}
            </g>
          )}
        </g>

        {/* Tarja oficial do anexo */}
        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="840" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="22" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
