import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Cenas dedicadas do SPECIMEN #004 (4:3): diagrama orbital/optico + despacho 911 (blueprint), rua P&B com vizinhos encarando o ceu (street), sala vedada com jornal caindo e relaxamento subto (room) e foto forense da rua vazia (forensic).',
  segundos: 14,
  params: {
    modo: 'room',
    tarja: 'CAM 02 // LIVING ROOM CAMCORDER — 04/22/1993 — 11:52 PM',
    descola_em: 2.0,
    vizinho_em: 4.5,
    olha_em: 7.5,
    relaxa_em: 8.1,
    porta_em: 9.5,
    neve_em: 11.8,
    planos: [
      ['geral', 0],
      ['janela', 2.0],
      ['morador', 7.2],
      ['geral', 8.8],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  topo: { x: 510, y: 230, s: 1.45 },
  casa: { x: 510, y: 455, s: 1.45 },
  rua: { x: 510, y: 485, s: 1.48 },
  janela: { x: 490, y: 245, s: 1.55 },
  morador: { x: 470, y: 525, s: 1.65 },
  porta: { x: 825, y: 400, s: 1.45 },
  carros: { x: 510, y: 490, s: 1.48 },
};

// params:
//   modo        "blueprint" | "street" | "room" | "forensic"
//   tarja       carimbo no topo ou rodape
//   descola_em  s em que a fita cede e o jornal cai (modo room)
//   vizinho_em  s em que o vizinho controlado aparece no vidro (modo room)
//   olha_em     s em que o morador ergue o rosto e recebe o reflexo circular por 6 frames (modo room)
//   relaxa_em   s em que toda tensao some e o morador fica ereto com sorriso vazio (modo room)
//   porta_em    s em que caminha ate a porta da rua (modo room)
//   neve_em     s em que corta para estatica pesada (-1 = nunca)
//   planos      cortes de camera
export default function CenaSpecimen004({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const modo = txt(params, 'modo', 'blueprint');
  const tarja = txt(params, 'tarja', 'AUDIO EXHIBIT #004-911 // RECORDED 04/22/1993 — 11:48 PM');
  const descolaEm = num(params, 'descola_em', 2.0);
  const vizinhoEm = num(params, 'vizinho_em', 4.5);
  const olhaEm = num(params, 'olha_em', 7.5);
  const relaxaEm = num(params, 'relaxa_em', 8.1);
  const portaEm = num(params, 'porta_em', 9.5);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#050506' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`s4-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`s4-nv-h-${frame}-${i}`) * 26}
              fill="#e4ecff"
              opacity={0.22 + random(`s4-nv-o-${frame}-${i}`) * 0.58}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  if (modo === 'blueprint') {
    const waking = Math.floor(t * 1.4) % 2 === 1;
    const pulso = 0.5 + Math.abs(Math.sin(t * 6)) * 0.5;
    const callerAtivo = t < 6.4 || (t >= 11.2 && t < 15.2) || t >= 17.2;
    const opAtivo = !callerAtivo && t < 17.2;
    const p1 = (t * 2.1) % 1;

    return (
      <AbsoluteFill style={{ background: '#020203', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#030304" />

            {/* Topo: Lua verdadeira a esquerda + Segunda Lua anomala a direita */}
            <g transform="translate(510, 205)">
              <circle cx="-115" cy="-12" r="24" fill="none" stroke="#8b949e" strokeWidth="2.5" strokeDasharray="4 3" />
              <text x="-115" y="34" textAnchor="middle" fill="#8b949e" fontFamily="'DejaVu Sans Mono', monospace" fontSize="12">
                TRUE MOON
              </text>

              <circle cx="55" cy="0" r="46" fill="none" stroke={waking ? '#ff3b30' : '#e6edf3'} strokeWidth="4" />
              {waking && (
                <>
                  <circle cx="55" cy="0" r="64" fill="none" stroke="#ff3b30" strokeWidth="2.5" opacity={pulso} />
                  <circle cx="55" cy="0" r="82" fill="none" stroke="#ff3b30" strokeWidth="1.5" opacity={pulso * 0.65} />
                  <circle cx="55" cy="0" r={10 + pulso * 6} fill="#ff3b30" />
                </>
              )}
              <text
                x="10"
                y="112"
                textAnchor="middle"
                fill={waking ? '#ff453a' : '#c9d1d9'}
                fontFamily="'DejaVu Sans Mono', monospace"
                fontSize="15"
                fontWeight="bold"
              >
                {waking ? 'SECOND BODY — DIRECT OPTIC HAZARD' : 'DORMANT PHASE — INACTIVE'}
              </text>
            </g>

            {/* Abaixo: casa com frestas atingindo a cabeca da silhueta */}
            <g transform="translate(510, 485)">
              <polygon points="-145,75 -145,-25 0,-85 145,-25 145,75" fill="none" stroke="#c9d1d9" strokeWidth="3.5" />
              <rect x="-85" y="-5" width="46" height="42" fill="#0d1117" stroke="#ff453a" strokeWidth="2" />
              <circle cx="28" cy="18" r="14" fill="none" stroke="#e6edf3" strokeWidth="3" />
              <path d="M 8 56 Q 28 36 48 56" fill="none" stroke="#e6edf3" strokeWidth="3" />
              {waking && (
                <>
                  <line x1="-20" y1="-165" x2="-62" y2="12" stroke="#ff3b30" strokeWidth="2.5" strokeDasharray="6 4" />
                  <line x1="-62" y1="12" x2="18" y2="16" stroke="#ff3b30" strokeWidth="3" />
                </>
              )}
            </g>

            {/* Bustos discretos estilo despacho 911 embaixo */}
            <g transform="translate(155, 575)">
              <circle cx="0" cy="-22" r="22" fill="#0d1117" stroke="#ffd23f" strokeWidth="2.5" />
              <path d="M -36 36 Q 0 2 36 36" fill="none" stroke="#ffd23f" strokeWidth="2.5" />
              {callerAtivo && <circle cx="38" cy="-22" r={5 + p1 * 8} fill="none" stroke="#ffd23f" strokeWidth="2.5" opacity={1 - p1} />}
              <text x="0" y="62" textAnchor="middle" fill="#ffd23f" fontFamily="'DejaVu Sans Mono', monospace" fontSize="13" fontWeight="bold">
                CALLER // LINE 01
              </text>
            </g>
            <g transform="translate(865, 575)">
              <circle cx="0" cy="-22" r="22" fill="#0d1117" stroke="#9ecae1" strokeWidth="2.5" />
              <path d="M -36 36 Q 0 2 36 36" fill="none" stroke="#9ecae1" strokeWidth="2.5" />
              {opAtivo && <circle cx="-38" cy="-22" r={5 + p1 * 8} fill="none" stroke="#ff453a" strokeWidth="2.5" opacity={1 - p1} />}
              <text x="0" y="62" textAnchor="middle" fill="#9ecae1" fontFamily="'DejaVu Sans Mono', monospace" fontSize="13" fontWeight="bold">
                FCCDB DISPATCHER
              </text>
            </g>
          </g>

          <g transform="translate(46, 52)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="17" fontWeight="bold">
            <text x="0" y="0" fill="#ffffff">MORPHOLOGY: ANOMALOUS CELESTIAL BODY. ORGANIC PULSING SURFACE.</text>
            <text x="0" y="28" fill="#ff453a">VECTOR: IRREVERSIBLE NEURAL OVERWRITE VIA DIRECT LINE-OF-SIGHT.</text>
            <text x="0" y="56" fill="#c9d1d9">LIMITATION: BLOCKED BY SOLID OPAQUE BARRIERS.</text>
          </g>

          <rect x="36" y="695" width="948" height="36" fill="rgba(0,0,0,0.85)" />
          <text x="48" y="720" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="19" fontWeight="bold">
            {tarja}
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'street') {
    const murmura = Math.abs(Math.sin(t * 5.2)) * 3.5;
    const vizinhos = [195, 345, 495, 650, 810];
    const luaSomeEm = num(params, 'lua_some_em', 6.5);
    const luaVis = t < luaSomeEm ? 1 : interpolate(t, [luaSomeEm, luaSomeEm + 0.7], [1, 0], CLAMP);
    const desabaProg = t >= luaSomeEm + 0.7 ? interpolate(t, [luaSomeEm + 0.7, luaSomeEm + 1.5], [0, 1], CLAMP) : 0;
    const pupilaPulso = 18 + Math.sin(t * 4.5) * 3.5;

    return (
      <AbsoluteFill style={{ background: '#07090d', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <defs>
            <linearGradient id="s4-ceu" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#d8e9ff" stopOpacity={0.22 + luaVis * 0.7} />
              <stop offset="100%" stopColor="#1b2230" stopOpacity="0.55" />
            </linearGradient>
            <filter id="s4-lua-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.5" />
            </filter>
          </defs>
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="445" fill="#090c12" />
            <rect x="0" y="0" width="1020" height="445" fill="url(#s4-ceu)" />

            {/* Lua verdadeira (menor, normal, a esquerda — permanece no ceu) */}
            <g transform="translate(245, 118)">
              <circle cx="0" cy="0" r="28" fill="#c7d1de" opacity="0.82" />
              <circle cx="-8" cy="-6" r="6" fill="#9aa7b8" opacity="0.55" />
              <circle cx="9" cy="8" r="7" fill="#9aa7b8" opacity="0.5" />
            </g>

            {/* Segunda Lua bizarra em 2D com rosto bem sombreado (desaparece em luaSomeEm) */}
            {luaVis > 0 && (
              <g transform="translate(565, 165)" opacity={luaVis} filter="url(#s4-lua-blur)">
                {/* Halo palido */}
                <circle cx="0" cy="0" r={102 + Math.sin(t * 3.2) * 4} fill="#cfe3ff" opacity="0.2" />
                {/* Corpo 2D sombreado */}
                <circle cx="0" cy="0" r="82" fill="#dce7f5" stroke="#536682" strokeWidth="3" />
                {/* Sombreamento pesado lateral e inferior no rosto */}
                <path d="M 10 -82 A 82 82 0 0 1 10 82 Q -25 25 -15 -30 Q -5 -65 10 -82 Z" fill="#1b2330" opacity="0.78" />
                <ellipse cx="0" cy="18" rx="68" ry="52" fill="#0e131c" opacity="0.45" />
                {/* Rosto uncanny bem sombreado: orbitas fundas, pupilas frias e boca alongada na sombra */}
                <ellipse cx="-26" cy="-16" rx="18" ry="13" fill="#07090e" />
                <ellipse cx="24" cy="-18" rx="17" ry="14" fill="#07090e" />
                <circle cx="-25" cy="-16" r={pupilaPulso * 0.22} fill="#eef6ff" opacity="0.9" />
                <circle cx="23" cy="-18" r={pupilaPulso * 0.22} fill="#eef6ff" opacity="0.9" />
                {/* Sombra do nariz alongado */}
                <path d="M -2 -12 L -7 22 L 5 24" fill="none" stroke="#080b10" strokeWidth="4.5" strokeLinecap="round" />
                {/* Boca estreita e sombria */}
                <path d="M -28 42 Q 0 54 30 38 Q 2 44 -28 42 Z" fill="#05070a" />
              </g>
            )}

            {/* Casas ao fundo */}
            <polygon points="40,445 40,295 140,235 240,295 240,445" fill="#181c24" />
            <polygon points="760,445 760,295 870,230 980,295 980,445" fill="#181c24" />
            {/* Asfalto */}
            <polygon points="0,445 1020,445 1020,765 0,765" fill="#444b5c" />

            {/* Vizinhos parados olhando para o ceu -> desfalecem no asfalto apos a Lua sumir */}
            {vizinhos.map((vx, i) => (
              <g
                key={vx}
                transform={`translate(${vx}, ${535 + (i % 2) * 35 + desabaProg * 68}) rotate(${desabaProg * (i % 2 === 0 ? 86 : -86)}, 0, 55)`}
              >
                <path d="M -24 115 L -18 -5 L 18 -5 L 24 115 Z" fill="#0d1015" stroke="#8da4c4" strokeWidth="2" />
                <g transform={`translate(0, -28) rotate(${-78 * (1 - desabaProg)})`}>
                  <ellipse cx="0" cy="0" rx="18" ry="24" fill="#141820" stroke="#8da4c4" strokeWidth="2" />
                  <ellipse cx="14" cy="4" rx="4" ry={1.5 + murmura * (1 - desabaProg)} fill="#050608" />
                </g>
              </g>
            ))}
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

  if (modo === 'room') {
    const caiu = t >= descolaEm;
    const quedaProg = caiu ? interpolate(t, [descolaEm, descolaEm + 0.8], [0, 1], CLAMP) : 0;
    const luzFresta = caiu ? 0.92 : 0.35;
    const vizinhoProg = t >= vizinhoEm ? interpolate(t, [vizinhoEm, vizinhoEm + 0.6], [0, 1], CLAMP) : 0;
    const olhou = t >= olhaEm;
    const relaxou = t >= relaxaEm;
    const anda = t >= portaEm ? interpolate(t, [portaEm, portaEm + 1.8], [0, 1], CLAMP) : 0;
    const reflexo6Frames = olhou && t < olhaEm + 0.28;

    return (
      <AbsoluteFill style={{ background: '#07090e', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <defs>
            <radialGradient id="s4-luz" cx="54%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#e6f2ff" stopOpacity={luzFresta} />
              <stop offset="55%" stopColor="#6a95c9" stopOpacity={luzFresta * 0.32} />
              <stop offset="100%" stopColor="#090d16" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="585" fill="#1a1f2b" />
            <polygon points="0,585 1020,585 1020,765 0,765" fill="#232936" />

            {/* Janela grande com folhas de jornal e fita isolante */}
            <g transform="translate(335, 115)">
              <rect x="0" y="0" width="310" height="295" fill="#0d1320" stroke="#353e4f" strokeWidth="10" />
              <rect x="156" y="10" width="144" height="136" fill={caiu ? '#d6ebff' : '#2a2e38'} opacity={caiu ? 0.9 : 0.92} />

              {/* Vizinho controlado no vidro */}
              {vizinhoProg > 0 && (
                <g transform="translate(228, 92)" opacity={vizinhoProg}>
                  <path d="M -42 54 Q -36 16 0 14 Q 36 16 42 54 Z" fill="#1d2430" />
                  <ellipse cx="0" cy="-14" rx="28" ry="34" fill="#a8bed6" stroke="#1a2230" strokeWidth="2" />
                  <circle cx="-11" cy="-20" r="6.5" fill="#05070b" />
                  <circle cx="11" cy="-20" r="6.5" fill="#05070b" />
                  <path d="M -13 2 Q 0 13 13 2" fill="none" stroke="#11161f" strokeWidth="3" strokeLinecap="round" />
                </g>
              )}

              <rect x="10" y="10" width="142" height="136" fill="#707784" />
              <rect x="10" y="150" width="142" height="135" fill="#686f7c" />
              <rect x="156" y="150" width="144" height="135" fill="#6c7380" />
              {!caiu && <rect x="156" y="10" width="144" height="136" fill="#747b88" />}
              <rect x="2" y="138" width="306" height="14" fill="#0c0d11" />
              <rect x="148" y="4" width="14" height="286" fill="#0c0d11" />
            </g>

            {caiu && (
              <rect
                x="490"
                y={interpolate(quedaProg, [0, 1], [210, 600])}
                width="105"
                height="72"
                fill="#7c8594"
                transform={`rotate(${quedaProg * 28}, 540, 240)`}
              />
            )}

            {/* Porta da rua a direita */}
            <rect x="765" y="165" width="175" height="422" fill="#231c18" stroke="#3b302a" strokeWidth="8" />
            <circle cx="789" cy="390" r="8" fill="#8b929e" />

            <rect x="0" y="0" width="1020" height="765" fill="url(#s4-luz)" />

            {/* Morador: encolhido olhando pros pes -> olha pra cima -> relaxa subitamente e caminha ate a porta */}
            <g transform={`translate(${interpolate(anda, [0, 1], [470, 760])}, ${relaxou ? 485 : 590})`}>
              {!relaxou ? (
                <g>
                  <path d="M -38 22 L -18 -26 L 14 -24 L 34 22 Z" fill="#273142" />
                  <path d="M -32 10 Q -36 -55 0 -62 Q 36 -55 32 10 Z" fill="#3a4559" />
                  <g transform={`translate(0, ${olhou ? -96 : -78})`}>
                    <circle cx="0" cy="0" r="24" fill="#8b9ab0" />
                    {olhou && (
                      <>
                        <circle cx="-8" cy="-4" r="5" fill="#ffffff" />
                        <circle cx="8" cy="-4" r="5" fill="#ffffff" />
                        {/* Reflexo circular pulsante nos olhos por 6 frames */}
                        {reflexo6Frames && (
                          <>
                            <circle cx="-8" cy="-4" r="3.5" fill="none" stroke="#9ecae1" strokeWidth="1.5" />
                            <circle cx="8" cy="-4" r="3.5" fill="none" stroke="#9ecae1" strokeWidth="1.5" />
                          </>
                        )}
                      </>
                    )}
                  </g>
                </g>
              ) : (
                <g>
                  <line x1="-10" y1="32" x2={-12 + Math.sin(t * 6.5) * 14} y2="112" stroke="#202836" strokeWidth="15" strokeLinecap="round" />
                  <line x1="10" y1="32" x2={12 - Math.sin(t * 6.5) * 14} y2="112" stroke="#202836" strokeWidth="15" strokeLinecap="round" />
                  <path d="M -28 36 L -22 -52 Q 0 -60 22 -52 L 28 36 Z" fill="#3a4559" />
                  <g transform="translate(0, -82)">
                    <circle cx="0" cy="0" r="23" fill="#9fb2cc" />
                    <circle cx="-8" cy="-4" r="4" fill="#090d14" />
                    <circle cx="8" cy="-4" r="4" fill="#090d14" />
                    <path d="M -10 8 Q 0 16 10 8" fill="none" stroke="#0e131c" strokeWidth="2.8" strokeLinecap="round" />
                  </g>
                </g>
              )}
            </g>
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

  // modo === 'forensic' (Foto 35mm ao amanhecer 6:30 AM — rua vazia, portas e carros abertos)
  const flashDecay = interpolate(t, [0, 0.35], [0.85, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: '#0b0c0e', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.35)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          <rect x="0" y="0" width="1020" height="410" fill="#8b929c" />
          <polygon points="0,410 1020,410 1020,765 0,765" fill="#2d3036" />
          {/* Casas com portas da frente escancaradas */}
          {[95, 365, 675].map((hx) => (
            <g key={hx} transform={`translate(${hx}, 235)`}>
              <polygon points="0,175 0,55 110,0 220,55 220,175" fill="#444850" stroke="#1c1e22" strokeWidth="4" />
              <rect x="85" y="95" width="44" height="80" fill="#090a0c" />
            </g>
          ))}
          {/* Carros parados no asfalto com portas abertas */}
          <g transform="translate(275, 535)">
            <rect x="0" y="0" width="145" height="58" rx="12" fill="#525761" stroke="#181a1f" strokeWidth="3" />
            <polygon points="40,0 15,-42 35,-42 55,0" fill="#3a3e47" />
          </g>
          <g transform="translate(615, 560)">
            <rect x="0" y="0" width="155" height="62" rx="12" fill="#585e68" stroke="#181a1f" strokeWidth="3" />
            <polygon points="95,0 125,-44 145,-44 115,0" fill="#3a3e47" />
          </g>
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
