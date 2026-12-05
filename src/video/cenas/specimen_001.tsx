import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Cenas dedicadas do SPECIMEN #001 (4:3): diagrama acustico top-down (blueprint), camera P&B da varanda com vibracao no torax (porch), filmadora interna do corredor (hallway) e fotografia forense 35mm (forensic).',
  segundos: 12,
  params: {
    modo: 'porch',
    tarja: 'CAM 01 // EXTERIOR PORCH — 11.04.1992 // 02:21 AM',
    entra_em: 0.4,
    fala_de: 4.5,
    fala_ate: 9.0,
    planos: [
      ['geral', 0],
      ['torax', 4.4],
      ['geral', 9.2],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  porta: { x: 510, y: 340, s: 1.48 },
  ondas: { x: 510, y: 270, s: 1.55 },
  torax: { x: 510, y: 335, s: 1.75 },
  vidro: { x: 510, y: 265, s: 1.55 },
  fechadura: { x: 605, y: 420, s: 1.85 },
  sapatos: { x: 510, y: 585, s: 1.72 },
  batente: { x: 510, y: 175, s: 1.78 },
};

// params:
//   modo        "warning" | "blueprint" | "porch" | "hallway" | "forensic"
//   tarja       texto de carimbo no topo ou rodape (ou linhas com ";" no modo warning)
//   entra_em    s em que a silhueta entra na varanda (modo porch)
//   fala_de     s de inicio da vibracao toracica (modo porch)
//   fala_ate    s de fim da vibracao toracica (modo porch)
//   contrai_em  s em que a sombra atras do vidro se contrai ao ouvir o sussurro (modo hallway)
//   tranca_em   s em que a mao gira a tranca e a porta escancara (modo hallway)
//   neve_em     s em que corta para estatica pesada (-1 = nunca)
//   planos      cortes de camera: [["geral",0],["torax",4.4]]
export default function CenaSpecimen001({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const modo = txt(params, 'modo', 'blueprint');
  const tarja = txt(params, 'tarja', 'AUDIO EXHIBIT #001-911 // RECORDED 11.04.1992 — 02:19 AM');
  const entraEm = num(params, 'entra_em', 0.4);
  const falaDe = num(params, 'fala_de', 4.5);
  const falaAte = num(params, 'fala_ate', 9.0);
  const contraiEm = num(params, 'contrai_em', 5.8);
  const trancaEm = num(params, 'tranca_em', 12.2);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#050506' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`s1-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`s1-nv-h-${frame}-${i}`) * 26}
              fill="#e4e4e4"
              opacity={0.22 + random(`s1-nv-o-${frame}-${i}`) * 0.58}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  if (modo === 'warning') {
    const linhas = txt(
      params,
      'tarja',
      "WARNING;THIS RECORD'S PURPOSE IS TO AND ONLY TO;KEEP RECORD OF WHAT LIES IN THE DARK.;;THE PEOPLE CAN NEVER KNOW.",
    ).split(';');
    const op = interpolate(t, [0, 0.35], [0, 1], CLAMP);
    return (
      <AbsoluteFill style={{ background: '#000000', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765" opacity={op}>
          {/* Simbolo de Warning (triangulo + exclamacao) */}
          <g transform="translate(510, 195)">
            <polygon points="0,-68 74,56 -74,56" fill="none" stroke="#ff3b30" strokeWidth="9" strokeLinejoin="round" />
            <rect x="-5" y="-30" width="10" height="44" rx="4" fill="#ff3b30" />
            <circle cx="0" cy="32" r="6.5" fill="#ff3b30" />
          </g>
          {linhas.map((linha, i) => (
            <text
              key={i}
              x="510"
              y={315 + i * 52}
              textAnchor="middle"
              fill={i === 0 ? '#ff3b30' : '#ececec'}
              fontFamily="'DejaVu Sans Mono', monospace"
              fontSize={i === 0 ? 38 : 26}
              fontWeight="bold"
              letterSpacing={i === 0 ? 5 : 1}
            >
              {linha}
            </text>
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'blueprint') {
    const pulso1 = (t * 0.85) % 1;
    const pulso2 = (t * 0.85 + 0.5) % 1;
    return (
      <AbsoluteFill style={{ background: '#020203', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#030304" />
            {/* Grade arquitetonica sutil */}
            {Array.from({ length: 14 }, (_, i) => (
              <line key={`vg-${i}`} x1={i * 80} y1="0" x2={i * 80} y2="765" stroke="#161b22" strokeWidth="1" />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <line key={`hg-${i}`} x1="0" y1={i * 80} x2="1020" y2={i * 80} stroke="#161b22" strokeWidth="1" />
            ))}

            {/* Planta baixa top-down da entrada */}
            <rect x="190" y="295" width="235" height="12" fill="#e6edf3" />
            <rect x="595" y="295" width="235" height="12" fill="#e6edf3" />
            <rect x="190" y="295" width="12" height="330" fill="#e6edf3" />
            <rect x="818" y="295" width="12" height="330" fill="#e6edf3" />
            {/* Porta fechada no centro */}
            <rect x="425" y="292" width="170" height="18" fill="#ffffff" stroke="#ff3b30" strokeWidth="2.5" />
            <text x="510" y="280" textAnchor="middle" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="14">
              LOCKED THRESHOLD
            </text>

            {/* Silhueta humana dentro (inferior) */}
            <circle cx="510" cy="485" r="24" fill="none" stroke="#e6edf3" strokeWidth="3" />
            <path d="M 476 515 Q 510 498 544 515" fill="none" stroke="#e6edf3" strokeWidth="3" />
            <text x="510" y="545" textAnchor="middle" fill="#9fb0c2" fontFamily="'DejaVu Sans Mono', monospace" fontSize="14">
              SUBJECT (INSIDE)
            </text>

            {/* Fonte externa (>2.1m) + ondas acusticas vermelhas batendo na porta sem penetrar */}
            <circle cx="510" cy="185" r="18" fill="#ff3b30" opacity="0.88" />
            <path
              d={`M ${510 - 35 - pulso1 * 95} 292 A ${35 + pulso1 * 95} ${25 + pulso1 * 65} 0 0 1 ${510 + 35 + pulso1 * 95} 292`}
              fill="none"
              stroke="#ff3b30"
              strokeWidth="4"
              opacity={1 - pulso1}
            />
            <path
              d={`M ${510 - 35 - pulso2 * 95} 292 A ${35 + pulso2 * 95} ${25 + pulso2 * 65} 0 0 1 ${510 + 35 + pulso2 * 95} 292`}
              fill="none"
              stroke="#ff3b30"
              strokeWidth="4"
              opacity={1 - pulso2}
            />
          </g>

          {/* Anotacoes tecnicas */}
          <g transform="translate(48, 56)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="18" fontWeight="bold">
            <text x="0" y="0" fill="#ffffff">MORPHOLOGY: UNCONFIRMED HUMANOID SILHOUETTE (&gt;2.1M).</text>
            <text x="0" y="30" fill="#ff453a">VECTOR: EXACT VOCAL MIMICRY OF KNOWN ACQUAINTANCES.</text>
            <text x="0" y="60" fill="#c9d1d9">LIMITATION: UNABLE TO BREACH LOCKED THRESHOLDS.</text>
          </g>

          {/* Timestamp inferior */}
          <rect x="36" y="695" width="948" height="36" fill="rgba(0,0,0,0.85)" />
          <text x="48" y="720" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="19" fontWeight="bold">
            {tarja}
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'porch') {
    const entrou = t >= entraEm ? interpolate(t, [entraEm, entraEm + 2.2], [0, 1], CLAMP) : 0;
    const falando = t >= falaDe && t <= falaAte;
    const vibraTorax = falando ? Math.sin(t * 28) * 5.5 + Math.cos(t * 41) * 3 : 0;

    return (
      <AbsoluteFill style={{ background: '#070708', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.35)' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <defs>
            <radialGradient id="s1-ir" cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor="#d8d8d8" stopOpacity="0.34" />
              <stop offset="60%" stopColor="#3a3a3a" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0.95" />
            </radialGradient>
            <filter id="s1-blur-torax" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={falando ? '4.2' : '1.4'} />
            </filter>
          </defs>

          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            {/* Varanda suburbana noturna */}
            <rect x="0" y="0" width="1020" height="765" fill="#18181a" />
            <polygon points="0,565 1020,565 1020,765 0,765" fill="#2b2b2e" />
            {/* Porta com vidro fosco no centro */}
            <rect x="355" y="120" width="310" height="450" fill="#2d2d30" stroke="#57575c" strokeWidth="8" />
            <rect x="395" y="155" width="230" height="190" fill="#9a9a9e" stroke="#1f1f22" strokeWidth="6" />
            <circle cx="628" cy="390" r="10" fill="#cfcfd4" />

            {/* Silhueta alta (~2.15m) de costas para a camera, pressionando o peito no vidro */}
            {entrou > 0 && (
              <g
                transform={`translate(${interpolate(entrou, [0, 1], [190, 510])}, ${interpolate(entrou, [0, 1], [595, 575])})`}
                opacity={entrou}
              >
                {/* Pernas finas e longas */}
                <line x1="-22" y1="-155" x2="-28" y2="0" stroke="#080809" strokeWidth="22" strokeLinecap="round" />
                <line x1="22" y1="-155" x2="28" y2="0" stroke="#080809" strokeWidth="22" strokeLinecap="round" />
                {/* Bracos caidos */}
                <line x1="-42" y1="-345" x2="-52" y2="-135" stroke="#080809" strokeWidth="18" strokeLinecap="round" />
                <line x1="42" y1="-345" x2="52" y2="-135" stroke="#080809" strokeWidth="18" strokeLinecap="round" />
                {/* Tronco / Torax superior com vibracao localizada quando fala! */}
                <path
                  d={`M ${-46 - vibraTorax} -355 Q 0 -375 ${46 + vibraTorax} -355 L 34 -150 L -34 -150 Z`}
                  fill="#060607"
                  filter="url(#s1-blur-torax)"
                />
                {falando && (
                  <ellipse
                    cx="0"
                    cy="-275"
                    rx={26 + Math.abs(vibraTorax) * 3.5}
                    ry={34 + Math.abs(vibraTorax) * 2.5}
                    fill="#3a3a3d"
                    opacity="0.55"
                    filter="url(#s1-blur-torax)"
                  />
                )}
                {/* Cabeca completamente imovel */}
                <ellipse cx="0" cy="-405" rx="28" ry="38" fill="#060607" />
              </g>
            )}

            <rect x="0" y="0" width="1020" height="765" fill="url(#s1-ir)" pointerEvents="none" />
          </g>

          <g transform="translate(36, 52)">
            <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
            <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
              {tarja}
            </text>
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'hallway') {
    const tremorX = (random(`s1-hx-${Math.floor(frame / 2)}`) - 0.5) * 4.5;
    const tremorY = (random(`s1-hy-${Math.floor(frame / 2)}`) - 0.5) * 4.5;
    const contrai = t >= contraiEm ? Math.sin(Math.min(1, (t - contraiEm) * 2.5) * Math.PI) * 10 : 0;
    const trancou = t >= trancaEm;
    const abrePorta = trancou ? interpolate(t, [trancaEm, trancaEm + 0.45], [0, 1], CLAMP) : 0;

    return (
      <AbsoluteFill style={{ background: '#040507', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(${510 + tremorX}, ${382 + tremorY}) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#0b0d12" />
            {/* Porta da frente fechada vista de dentro do corredor */}
            <rect x="315" y="95" width="390" height="590" fill="#181c24" stroke="#2c3340" strokeWidth="10" />

            {/* Vidro fosco com luz do poste e sombra alta bloqueando */}
            <rect x="375" y="145" width="270" height="225" fill="#4f6078" stroke="#10131a" strokeWidth="6" />
            {/* Sombra alta da criatura no vidro fosco */}
            <g transform={`translate(510, ${370 + contrai})`} opacity="0.92">
              <path d="M -56 0 L -46 -135 Q 0 -150 46 -135 L 56 0 Z" fill="#07090d" />
              <ellipse cx="0" cy="-170" rx="30" ry="38" fill="#07090d" />
            </g>

            {/* Corrente de seguranca no topo e tranca principal (deadbolt) */}
            <path d="M 650 220 Q 680 245 705 220" fill="none" stroke="#9ea6b3" strokeWidth="7" />
            <circle cx="655" cy="415" r="16" fill="#8b929e" stroke="#222" strokeWidth="3" />
            <rect
              x="643"
              y="411"
              width="24"
              height="8"
              rx="2"
              fill="#d0d6e0"
              transform={`rotate(${trancou ? 90 : 0}, 655, 415)`}
            />

            {/* Mao tremula da esposa tentando a corrente mas girando a tranca */}
            {t >= trancaEm - 1.8 && (
              <path
                d={`M 790 650 Q 720 530 ${interpolate(t, [trancaEm - 1.8, trancaEm], [685, 658], CLAMP)} ${interpolate(t, [trancaEm - 1.8, trancaEm], [260, 415], CLAMP)}`}
                fill="none"
                stroke="#c7b2a3"
                strokeWidth="26"
                strokeLinecap="round"
              />
            )}

            {/* Porta escancarando para dentro no fim */}
            {abrePorta > 0 && (
              <rect
                x="315"
                y="95"
                width={390 * abrePorta}
                height="590"
                fill="#020203"
                opacity={abrePorta * 0.95}
              />
            )}
          </g>

          <g transform="translate(36, 52)">
            <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
            <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
              {tarja}
            </text>
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  // modo === 'forensic' (Foto 35mm com flash duro P&B)
  const flashDecay = interpolate(t, [0, 0.35], [0.85, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: '#0a0a0b', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.42)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <radialGradient id="s1-flash35" cx="50%" cy="48%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#888888" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#050505" stopOpacity="0.95" />
          </radialGradient>
        </defs>

        <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          <rect x="0" y="0" width="1020" height="765" fill="#242426" />
          <polygon points="0,575 1020,575 1020,765 0,765" fill="#3a3a3d" />

          {/* Batente da porta aberta + porta torta pendurada na dobradica inferior */}
          <rect x="335" y="105" width="350" height="475" fill="#09090a" stroke="#525256" strokeWidth="14" />
          <polygon points="342,118 475,148 455,580 342,575" fill="#47474a" stroke="#1c1c1e" strokeWidth="4" />

          {/* Marcas de maos alongadas bem no alto do batente (2.2m) */}
          <g transform="translate(565, 148)" opacity="0.58">
            <ellipse cx="0" cy="0" rx="14" ry="22" fill="#111" />
            <line x1="-10" y1="-14" x2="-15" y2="-44" stroke="#111" strokeWidth="4" strokeLinecap="round" />
            <line x1="-3" y1="-18" x2="-4" y2="-52" stroke="#111" strokeWidth="4" strokeLinecap="round" />
            <line x1="4" y1="-18" x2="6" y2="-50" stroke="#111" strokeWidth="4" strokeLinecap="round" />
            <line x1="11" y1="-14" x2="17" y2="-40" stroke="#111" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* Dois pares de sapatos alinhados lado a lado virados para a porta aberta */}
          <g transform="translate(510, 622)">
            {/* Par 1 (homem) */}
            <ellipse cx="-48" cy="0" rx="14" ry="28" fill="#141416" stroke="#666" strokeWidth="2" />
            <ellipse cx="-14" cy="0" rx="14" ry="28" fill="#141416" stroke="#666" strokeWidth="2" />
            {/* Par 2 (mulher) */}
            <ellipse cx="26" cy="4" rx="11" ry="23" fill="#18181a" stroke="#666" strokeWidth="2" />
            <ellipse cx="54" cy="4" rx="11" ry="23" fill="#18181a" stroke="#666" strokeWidth="2" />
          </g>

          <rect x="0" y="0" width="1020" height="765" fill="url(#s1-flash35)" pointerEvents="none" />
        </g>

        {flashDecay > 0 && <rect x="0" y="0" width="1020" height="765" fill="#ffffff" opacity={flashDecay} />}

        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="840" height="44" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="20" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
