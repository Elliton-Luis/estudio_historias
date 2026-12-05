import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Dashcam VHS traseira em 4:3 (ANEXO #007-A): rodovia interestadual a noite iluminada pelas lanternas vermelhas, motorista sozinho no reflexo, Especime #007 (8 patas aracnideas + tronco humano invertido) perseguindo a 4m e colidindo contra a barreira invisivel na divisa estadual.',
  segundos: 18,
  params: {
    tarja: 'ANEXO #007-A // CÂMERA VEICULAR TRASEIRA (DASHCAM) — BR-116 KM 892 — 01:44 AM',
    fase: 'divisa',
    aparece_em: 0,
    acelera_em: 2.0,
    ataque_em: 3.5,
    divisa_em: 7.5,
    impacto_em: 8.4,
    olhos_em: 14.5,
    neve_em: 16.5,
    planos: [
      ['geral', 0],
      ['pista', 4.0],
      ['divisa', 7.2],
      ['geral', 11.0],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  retrovisor: { x: 510, y: 265, s: 1.32 },
  pista: { x: 510, y: 405, s: 1.42 },
  criatura: { x: 510, y: 395, s: 1.65 },
  divisa: { x: 510, y: 345, s: 1.38 },
};

const FONT_CG = '"DejaVu Sans Mono", "Courier New", monospace';
const SOMBRA_CG = '2px 0 rgba(255,40,40,0.55), -2px 0 rgba(40,140,255,0.55), 3px 3px 0 #000';

type PropsCriatura = {
  x: number;
  y: number;
  scale: number;
  t: number;
  frame: number;
  strideFreq: number;
  ataque: number;
  golpe: number;
  impacto: number;
  redTint: number;
};

/**
 * Silhueta invertida do Especime #007:
 * 8 patas aracnideas articuladas + tronco humano palido pendurado de cabeca para baixo
 * com boca grande no meio do peito, sem tocar o asfalto. Sombra projetada para tras.
 */
function Especime007({ x, y, scale, t, frame, strideFreq, ataque, golpe, impacto, redTint }: PropsCriatura) {
  const recuoImpacto = impacto > 0 ? Math.sin(Math.min(impacto, 0.35) * Math.PI * 2.8) * 24 : 0;
  const torsoWhip = impacto > 0 ? Math.sin(Math.min(impacto * 2.2, 1) * Math.PI) * 30 : 0;
  const bounce = Math.sin(t * strideFreq * 2) * 4.5;
  const bocaAberta = Math.min(1, 0.25 + ataque * 0.45 + Math.abs(golpe) * 0.3 + (impacto > 0 ? 0.55 : 0));

  const torsoColor = redTint > 0.5 ? '#efb5b2' : '#e5dfd6';
  const torsoShadow = redTint > 0.5 ? '#a35d5d' : '#8d857d';
  const chitinColor = '#0c0b0e';
  const chitinEdge = redTint > 0.4 ? '#9e3b3f' : '#525766';

  // 4 pares de patas (esquerda e direita), com fases assincronas e articulacao fluida
  const pares = [
    { side: -1, idx: 0, hipX: -14, hipY: -18, reachX: -124, footY: 76, kneeY: -86, phase: 0.0, front: true },
    { side: 1, idx: 1, hipX: 14, hipY: -18, reachX: 124, footY: 76, kneeY: -86, phase: 1.7, front: true },
    { side: -1, idx: 2, hipX: -18, hipY: -12, reachX: -148, footY: 68, kneeY: -68, phase: 2.5, front: false },
    { side: 1, idx: 3, hipX: 18, hipY: -12, reachX: 148, footY: 68, kneeY: -68, phase: 0.8, front: false },
    { side: -1, idx: 4, hipX: -16, hipY: -6, reachX: -132, footY: 56, kneeY: -52, phase: 1.1, front: false },
    { side: 1, idx: 5, hipX: 16, hipY: -6, reachX: 132, footY: 56, kneeY: -52, phase: 3.4, front: false },
    { side: -1, idx: 6, hipX: -12, hipY: -2, reachX: -98, footY: 44, kneeY: -36, phase: 3.9, front: false },
    { side: 1, idx: 7, hipX: 12, hipY: -2, reachX: 98, footY: 44, kneeY: -36, phase: 2.1, front: false },
  ];

  // Sombra projetada PARA TRAS (em direcao ao horizonte, y menor / mais longe do carro)
  const shadowScaleX = 1.08;
  const shadowY = -46;

  const armSwingL = Math.sin(t * strideFreq + 0.6) * 12 + torsoWhip * 0.75;
  const armSwingR = Math.cos(t * strideFreq + 1.4) * 12 - torsoWhip * 0.55;
  const blurJitter = (random(`e7-b-${frame}`) - 0.5) * 1.8;

  return (
    <g transform={`translate(${x + blurJitter}, ${y + bounce}) scale(${scale})`}>
      {/* Sombra no asfalto projetada PARA TRAS (nunca para frente em direcao ao carro) */}
      <g opacity={0.7}>
        <ellipse cx={0} cy={shadowY} rx={116 * shadowScaleX} ry={22} fill="#030204" />
        <ellipse cx={0} cy={shadowY - 12} rx={76} ry={16} fill="#020203" opacity={0.62} />
      </g>

      {/* Patas traseiras (desenhadas atras do tronco) */}
      {pares
        .filter((p) => !p.front)
        .map((p) => {
          const passo = Math.sin(t * strideFreq + p.phase);
          const levanta = Math.max(0, passo) * 30;
          const avanco = Math.cos(t * strideFreq + p.phase) * 20;
          const impactoDobra = impacto > 0 ? p.side * 18 * Math.min(impacto * 2, 1) : 0;

          const kx = p.reachX * 0.62 + avanco * 0.5 + impactoDobra;
          const ky = p.kneeY - levanta * 0.45;
          const fx = p.reachX + avanco * 0.85 + impactoDobra * 1.4;
          const fy = p.footY - levanta;
          const garraX = fx + p.side * 8;
          const garraY = fy + 9;

          return (
            <g key={p.idx}>
              <polyline
                points={`${p.hipX},${p.hipY} ${kx},${ky} ${fx},${fy} ${garraX},${garraY}`}
                fill="none"
                stroke={chitinColor}
                strokeWidth={7.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${p.hipX},${p.hipY} ${kx},${ky} ${fx},${fy}`}
                fill="none"
                stroke={chitinEdge}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.75}
              />
            </g>
          );
        })}

      {/* Junção abdominal aracnídea no topo central */}
      <ellipse cx={0} cy={-16} rx={25} ry={16} fill={chitinColor} stroke={chitinEdge} strokeWidth={2} />

      {/* TRONCO HUMANO RIGOROSAMENTE INVERTIDO (quadril fundido no topo, cabeca e bracos pendendo sem tocar o chao) */}
      <g transform={`translate(0, ${-6 + recuoImpacto * 0.2}) rotate(${torsoWhip * 0.35})`}>
        {/* Quadril / cintura fundida ao abdômen aracnídeo */}
        <path d="M -16 -10 L 16 -10 L 19 14 L -19 14 Z" fill={torsoShadow} />
        {/* Torax / costelas invertidas */}
        <path
          d="M -20 12 Q -23 28 -15 44 L 15 44 Q 23 28 20 12 Z"
          fill={torsoColor}
          stroke="#2c2426"
          strokeWidth={1.5}
        />
        {/* Sombreamento de costelas laterais */}
        <path
          d="M -14 16 Q -10 19 -7 18 M 14 16 Q 10 19 7 18 M -15 34 Q -10 37 -6 36 M 15 34 Q 10 37 6 36"
          stroke={torsoShadow}
          strokeWidth={2}
          fill="none"
          opacity={0.8}
        />

        {/* BOCA GRANDE NO MEIO DO PEITO DO TORSO */}
        <g transform={`translate(0, 26)`}>
          <ellipse
            cx={0}
            cy={0}
            rx={11.5}
            ry={4.5 + bocaAberta * 6.5}
            fill="#140305"
            stroke="#5c1b20"
            strokeWidth={1.6}
          />
          {/* Dentes irregulares superiores e inferiores */}
          <path
            d={`M -9 ${-2 - bocaAberta * 2.5} L -6 ${1 - bocaAberta * 0.8} L -3 ${-2.5 - bocaAberta * 2.5} L 0 ${1.2 - bocaAberta * 0.8} L 3 ${-2.5 - bocaAberta * 2.5} L 6 ${1 - bocaAberta * 0.8} L 9 ${-2 - bocaAberta * 2.5}`}
            fill="none"
            stroke="#e8e2da"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <path
            d={`M -8 ${2 + bocaAberta * 2.5} L -5 ${-0.8 + bocaAberta * 0.8} L -2 ${2.5 + bocaAberta * 2.5} L 1 ${-0.8 + bocaAberta * 0.8} L 4 ${2.5 + bocaAberta * 2.5} L 7 ${-0.8 + bocaAberta * 0.8} L 9 ${2 + bocaAberta * 2.5}`}
            fill="none"
            stroke="#d8d0c6"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </g>

        {/* Bracos humanos pendendo soltos para baixo (sem tocar o asfalto) */}
        <path
          d={`M -18 38 Q ${-28 + armSwingL * 0.5} 51 ${-21 + armSwingL} 61`}
          fill="none"
          stroke={torsoColor}
          strokeWidth={6.5}
          strokeLinecap="round"
        />
        <path
          d={`M 18 38 Q ${28 + armSwingR * 0.5} 51 ${21 + armSwingR} 61`}
          fill="none"
          stroke={torsoColor}
          strokeWidth={6.5}
          strokeLinecap="round"
        />

        {/* Pescoco e cabeca invertida encarando a camera sem piscar */}
        <rect x={-5} y={42} width={10} height={8} fill={torsoShadow} />
        <ellipse cx={0} cy={56} rx={11} ry={13} fill={torsoColor} stroke="#1d181a" strokeWidth={1.5} />
        {/* Cabelo / topo da cabeca invertida embaixo */}
        <path d="M -10 60 Q 0 72 10 60 Q 6 67 -6 67 Z" fill="#141115" />
        {/* Olhos ocos e fixos encarando a dashcam */}
        <circle cx={-4.2} cy={54} r={2.3} fill="#09080a" />
        <circle cx={4.2} cy={54} r={2.3} fill="#09080a" />
        <circle cx={-4.2} cy={54} r={0.9} fill="#f2ece6" opacity={0.9} />
        <circle cx={4.2} cy={54} r={0.9} fill="#f2ece6" opacity={0.9} />
      </g>

      {/* Patas dianteiras: ataque agressivo com duas patas em direcao ao vidro e dobra violenta no impacto */}
      {pares
        .filter((p) => p.front)
        .map((p) => {
          const passo = Math.sin(t * strideFreq + p.phase);
          const levanta = Math.max(0, passo) * 28;
          const golpeAtual = p.idx === 0 ? golpe : -golpe * 0.85;
          const ataqueErgue = ataque * (88 + golpeAtual * 42);
          const ataqueFechaX = ataque * p.side * -52;
          // No impacto contra a barreira invisivel, as patas dianteiras dobram para tras
          const dobraTrasX = impacto > 0 ? p.side * -64 * Math.min(impacto * 2.5, 1) : 0;
          const dobraTrasY = impacto > 0 ? -44 * Math.min(impacto * 2.5, 1) : 0;

          const kx = p.reachX * 0.56 + dobraTrasX * 0.65 + ataqueFechaX * 0.35;
          const ky = p.kneeY - ataqueErgue * 0.65 + dobraTrasY * 0.4;
          const fx = p.reachX + dobraTrasX + ataqueFechaX;
          const fy = p.footY - levanta - ataqueErgue + dobraTrasY;
          const garraX = fx + p.side * (ataque > 0.2 ? -18 : 10);
          const garraY = fy + (ataque > 0.2 ? -14 : 10);

          return (
            <g key={p.idx}>
              <polyline
                points={`${p.hipX},${p.hipY} ${kx},${ky} ${fx},${fy} ${garraX},${garraY}`}
                fill="none"
                stroke={chitinColor}
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${p.hipX},${p.hipY} ${kx},${ky} ${fx},${fy} ${garraX},${garraY}`}
                fill="none"
                stroke={chitinEdge}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.85}
              />
            </g>
          );
        })}
    </g>
  );
}

// params:
//   tarja       texto da camera no canto superior esquerdo
//   fase        "boletim" (tela azul-marinho com linhas progressivas) | "perseguicao" (cena 2 dashcam) | "divisa" (cena 3 ponte, placa, barreira invisivel e olhos no novo estado)
//   texto       linhas do boletim separadas por ";" (fase boletim)
//   blocos_em   tempos (s) de entrada de cada linha (fase boletim)
//   aparece_em  s em que o #007 surge na luz vermelha (fase perseguicao)
//   acelera_em  s em que o motorista acelera e o #007 acompanha a 4m (fase perseguicao)
//   ataque_em   s em que #007 ergue as patas dianteiras perto do vidro (fase divisa)
//   divisa_em   s em que o carro cruza a faixa branca sob a placa de divisa (fase divisa)
//   impacto_em  s em que #007 colide contra a barreira invisivel na divisa (fase divisa)
//   olhos_em    s em que dois pontos palidos surgem na mata do novo estado (fase divisa)
//   neve_em     s em que corta para estatica magnetica pesada (-1 = nunca)
//   salto       "fase segundo plano" — insere 4 quadros do futuro no inicio de falha_pitch_em
//   falha_pitch_em  segundo local em que comeca a queda de tom da fita (dura 1 s)
//   planos      cortes de camera: [["geral",0],["pista",4]] (geral | retrovisor | pista | criatura | divisa)
export default function CenaAnexo007A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [fase, segundo, plano] = txt(params, 'salto', '').split(/\s+/);
  const saltoFrame = Math.round(num(params, 'falha_pitch_em', -1) * fps);
  const deslocamento = frame - saltoFrame;
  if (saltoFrame >= 0 && deslocamento >= 0 && deslocamento < 4 && Number.isFinite(Number(segundo))) {
    const futuro = { ...params, fase, neve_em: -1, planos: [[plano, 0]] };
    return (
      <AbsoluteFill style={{ background: '#090a0c', overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `translateX(${deslocamento % 2 ? -8 : 14}px) scale(1.04)`, filter: 'saturate(0.68) contrast(1.16)' }}>
          <ImagemAnexo params={futuro} frame={Math.round(Number(segundo) * fps) + deslocamento} fps={fps} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(transparent 33%, #c8cbc580 33%, transparent 34%, transparent 77%, #121218bb 77%, transparent 81%)`, transform: `translateY(${deslocamento * 9}px)` }} />
      </AbsoluteFill>
    );
  }
  return <ImagemAnexo params={params} frame={frame} fps={fps} />;
}

function ImagemAnexo({ params, frame, fps }: { params: PropsCena['params']; frame: number; fps: number }) {
  const t = frame / fps;

  const tarja = txt(
    params,
    'tarja',
    'ANEXO #007-A // CÂMERA VEICULAR TRASEIRA (DASHCAM) — BR-116 KM 892 — 01:44 AM',
  );
  const fase = txt(params, 'fase', 'perseguicao');
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#070709' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a7-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a7-nv-h-${frame}-${i}`) * 26}
              fill="#dcdcdc"
              opacity={0.2 + random(`a7-nv-o-${frame}-${i}`) * 0.58}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  // Modo boletim oficial azul-marinho com oscilacao de tracking inferior
  if (fase === 'boletim') {
    const texto = txt(params, 'texto', '');
    const blocosEm = lista(params, 'blocos_em', []);
    const linhas = texto
      ? texto
          .split(';')
          .map((l) => l.trim())
          .filter(Boolean)
      : [];
    const jitter = Math.sin(t * 2.4) * 2.5 + (random(`a7-trk-${frame}`) - 0.5) * 3.5;

    return (
      <AbsoluteFill
        style={{
          background: '#132c60',
          color: '#ffffff',
          fontFamily: FONT_CG,
          padding: '44px 52px',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
        <div style={{ borderBottom: '3px solid rgba(255,255,255,0.85)', paddingBottom: 12, fontSize: 24, fontWeight: 'bold', letterSpacing: '0.08em', textShadow: SOMBRA_CG }}>
          DEPARTAMENTO DE DEFESA E CONTENÇÃO CIVIL · FICHA #007
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20 }}>
          {linhas.map((linha, i) => {
            const visivel = blocosEm.length > i ? t >= blocosEm[i] : true;
            if (!visivel) return null;
            const idx = linha.indexOf(':');
            const rotulo = idx > 0 ? linha.slice(0, idx + 1) : '';
            const corpo = idx > 0 ? linha.slice(idx + 1).trim() : linha;
            return (
              <div key={i} style={{ lineHeight: 1.24, textShadow: SOMBRA_CG }}>
                {rotulo && (
                  <div style={{ fontSize: 24, fontWeight: 'bold', color: '#b8d4ff', marginBottom: 4 }}>{rotulo}</div>
                )}
                <div style={{ fontSize: corpo.length > 60 ? 30 : 35, fontWeight: 'bold', color: '#ffffff' }}>
                  {corpo}
                </div>
              </div>
            );
          })}
        </div>

        {/* Oscilacao de tracking na borda inferior */}
        <div
          style={{
            height: 18,
            marginLeft: -54 + jitter * 4,
            marginRight: -54,
            marginBottom: -30,
            background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 18px, transparent 18px, transparent 34px)',
            opacity: 0.45 + random(`a7-op-${frame}`) * 0.35,
          }}
        />
      </AbsoluteFill>
    );
  }

  // Cenas de dashcam (perseguicao / divisa)
  const apareceEm = num(params, 'aparece_em', 16.75);
  const aceleraEm = num(params, 'acelera_em', 25.3);
  const ataqueEm = num(params, 'ataque_em', 2.9);
  const divisaEm = num(params, 'divisa_em', 9.7);
  const impactoEm = num(params, 'impacto_em', 12.125);
  const olhosEm = num(params, 'olhos_em', 21.2);

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  const acelerando = fase === 'divisa' || t >= aceleraEm;
  const velocidadeAsfalto = acelerando ? 540 : 320;
  const vibracao = acelerando ? 3.8 : 1.7;
  const vibX = (random(`a7-vx-${frame}`) - 0.5) * vibracao;
  const vibY = (random(`a7-vy-${frame}`) - 0.5) * vibracao;

  // Movimento das faixas da pista indo PARA TRAS (do para-choque y=765 em direcao ao horizonte y=312)
  // Em uma dashcam TRASEIRA com o carro andando para frente, o asfalto foge do carro rumo ao horizonte.
  const cicloFaixa = (t * velocidadeAsfalto) % 900;

  // Posicao e escala do #007
  let showCriatura = false;
  let cX = 510;
  let cY = 390;
  let cScale = 0.4;
  let ataque = 0;
  let golpe = 0;
  let impacto = 0;
  let redTint = 0.3;
  let barreiraEfeito = 0;

  if (fase === 'perseguicao') {
    if (t >= apareceEm) {
      showCriatura = true;
      const entraProg = interpolate(t, [apareceEm, apareceEm + 3.2], [0, 1], CLAMP);
      const aproximaProg = interpolate(t, [aceleraEm, aceleraEm + 12.0], [0, 1], CLAMP);
      cY = interpolate(entraProg, [0, 1], [335, 435], CLAMP) + aproximaProg * 42;
      cScale = interpolate(entraProg, [0, 1], [0.22, 0.72], CLAMP) + aproximaProg * 0.25;
      cX = 510 + Math.sin(t * 2.3) * 18;
      redTint = interpolate(cScale, [0.22, 0.95], [0.15, 0.9], CLAMP);
    }
  } else if (fase === 'divisa') {
    const preImpacto = t < impactoEm;
    if (preImpacto) {
      showCriatura = true;
      ataque = interpolate(t, [ataqueEm, ataqueEm + 1.0], [0, 1], CLAMP);
      golpe = t >= ataqueEm ? Math.sin((t - ataqueEm) * 8.5) : 0;
      const avancaVidro = interpolate(t, [ataqueEm, divisaEm], [0, 1], CLAMP);
      cY = interpolate(avancaVidro, [0, 1], [472, 545], CLAMP);
      cScale = interpolate(avancaVidro, [0, 1], [0.95, 1.38], CLAMP);
      cX = 510 + Math.sin(t * 3.8) * 16;
      redTint = 0.98;
    } else {
      // Colisao contra a barreira invisivel exatamente na linha branca da divisa!
      // Carro em alta velocidade deixa a linha e o #007 para tras rapidamente (~2.0s)
      const posImp = t - impactoEm;
      if (posImp < 2.3) {
        showCriatura = true;
        impacto = interpolate(posImp, [0, 0.35], [0.2, 1], CLAMP);
        barreiraEfeito = interpolate(posImp, [0, 0.12, 0.9], [0, 1, 0], CLAMP);
        golpe = Math.sin(posImp * 18) * 0.5;
        const empurrado = interpolate(posImp, [0, 0.28, 2.2], [0, 0.22, 1], CLAMP);
        cY = interpolate(empurrado, [0, 1], [535, 314], CLAMP);
        cScale = interpolate(empurrado, [0, 1], [1.28, 0.04], CLAMP);
        cX = 510 + (posImp < 0.4 ? (random(`a7-imp-${frame}`) - 0.5) * 26 : 0);
        redTint = interpolate(empurrado, [0, 0.6], [1.0, 0.1], CLAMP);
      }
    }
  }

  // Progresso da placa / linha branca da divisa estadual passando sob o carro (em fase divisa)
  // A linha acompanha a velocidade real do carro e some rapido no horizonte (~2.2s apos impacto)
  const divisaVisivel = fase === 'divisa' && t >= divisaEm && t <= impactoEm + 2.3;
  const linhaProg =
    fase === 'divisa'
      ? interpolate(t, [divisaEm, divisaEm + 0.35, impactoEm, impactoEm + 2.2], [1.0, 0.72, 0.58, 0.02], CLAMP)
      : 0;
  // Mapeia linhaProg (1 = perto do para-choque, 0 = horizonte) para Y da pista
  const linhaY = interpolate(linhaProg, [0, 1], [312, 660], CLAMP);
  const linhaHalfW = interpolate(linhaProg, [0, 1], [34, 495], CLAMP);

  // Alinhamento exato da criatura com a linha branca no frame critico de impacto
  if (fase === 'divisa' && t >= impactoEm && showCriatura) {
    cY = Math.min(cY, linhaY - 18 * cScale);
  }

  // Luz do poste amarelo isolado na ponte (fase divisa, antes da placa)
  const posteAlpha =
    fase === 'divisa'
      ? interpolate(t, [0.5, 2.5, 5.5, 7.2], [0.25, 0.85, 0.85, 0.0], CLAMP)
      : 0;

  // Dois pontos palidos na mata do novo estado (1:11)
  const olhosVisiveis = fase === 'divisa' && t >= olhosEm;
  const olhosAlpha = olhosVisiveis ? interpolate(t, [olhosEm, olhosEm + 0.28], [0, 0.92], CLAMP) : 0;
  const piscar = olhosVisiveis ? Math.max(0.12, 1 - 0.9 * Math.exp(-Math.pow((t - olhosEm - 0.9) / 0.11, 2))) : 1;
  const susto = fase === 'perseguicao' ? interpolate(t, [21.55, 21.9, 22.45, 23.1], [0, 1, 0.72, 0], CLAMP) : 0;
  const focoInstavel = 4.4 + Math.sin(t * 4.7) * 0.85;

  return (
    <AbsoluteFill style={{ background: '#07080c', overflow: 'hidden', filter: 'brightness(1.38) contrast(1.12)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <filter id="focoCriatura" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={`${focoInstavel} ${focoInstavel * 0.76}`} />
          </filter>
          <radialGradient id="lanternaVermelha" cx="50%" cy="94%" r="82%">
            <stop offset="0%" stopColor="#ff3b3b" stopOpacity="0.82" />
            <stop offset="45%" stopColor="#b81414" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#14090b" stopOpacity="0.12" />
          </radialGradient>
          <radialGradient id="posteAmarelo" cx="50%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#ffd55a" stopOpacity="0.62" />
            <stop offset="60%" stopColor="#c47a18" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform={`translate(${510 + vibX}, ${382 + vibY}) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          {/* Ceu noturno rural fechado */}
          <rect x="0" y="0" width="1020" height="315" fill="#10141c" />

          {/* Silhuetas de mata fechada nas margens */}
          <polygon points="0,315 0,130 140,185 260,210 380,260 475,310" fill="#161b22" />
          <polygon points="1020,315 1020,140 870,190 740,220 620,265 545,310" fill="#161b22" />

          {/* Chão / Asfalto em perspectiva */}
          <rect x="0" y="310" width="1020" height="455" fill="#181a20" />
          <polygon points="472,310 548,310 990,765 30,765" fill="#2c2a32" />

          {/* Cone de luz vermelha das lanternas traseiras do carro */}
          <polygon points="462,310 558,310 1010,765 10,765" fill="url(#lanternaVermelha)" />

          {/* Luz amarela de poste isolado na ponte/marco (Cena 3) */}
          {posteAlpha > 0.01 && (
            <g opacity={posteAlpha}>
              <rect x="0" y="0" width="1020" height="765" fill="url(#posteAmarelo)" />
              <rect x="780" y="95" width="12" height="230" fill="#1b1812" />
              <ellipse cx="762" cy="105" rx="18" ry="8" fill="#ffe17d" />
            </g>
          )}

          {/* Faixas da rodovia correndo para tras (de baixo para cima, rumo ao horizonte) */}
          <line x1="474" y1="310" x2="60" y2="765" stroke="#524646" strokeWidth={4} />
          <line x1="546" y1="310" x2="960" y2="765" stroke="#524646" strokeWidth={4} />
          {[0, 1, 2, 3, 4].map((i) => {
            const p = (((i * 180 - cicloFaixa) % 900) + 900) % 900 / 900;
            const y1 = 312 + p * p * 450;
            const y2 = 312 + Math.min(1, p + 0.08) * Math.min(1, p + 0.08) * 450;
            const w = 2 + p * 8;
            return <line key={i} x1={510} y1={y1} x2={510} y2={y2} stroke="#8c7344" strokeWidth={w} opacity={0.75} />;
          })}

          {/* Faixa branca transversal da divisa estadual + portico/placa refletiva */}
          {divisaVisivel && (
            <g>
              {/* Faixa branca pintada no asfalto */}
              <line
                x1={510 - linhaHalfW}
                y1={linhaY}
                x2={510 + linhaHalfW}
                y2={linhaY}
                stroke="#f2f4f8"
                strokeWidth={Math.max(3, linhaProg * 14)}
                opacity={0.92}
              />
              {/* Portico metalico da divisa visto de tras */}
              <g opacity={interpolate(linhaProg, [0.05, 0.9], [0.25, 0.95], CLAMP)}>
                <line
                  x1={510 - linhaHalfW * 0.92}
                  y1={linhaY}
                  x2={510 - linhaHalfW * 0.92}
                  y2={linhaY - linhaHalfW * 0.65}
                  stroke="#3a3f4a"
                  strokeWidth={Math.max(2, linhaProg * 12)}
                />
                <line
                  x1={510 + linhaHalfW * 0.92}
                  y1={linhaY}
                  x2={510 + linhaHalfW * 0.92}
                  y2={linhaY - linhaHalfW * 0.65}
                  stroke="#3a3f4a"
                  strokeWidth={Math.max(2, linhaProg * 12)}
                />
                <rect
                  x={510 - linhaHalfW * 0.94}
                  y={linhaY - linhaHalfW * 0.66}
                  width={linhaHalfW * 1.88}
                  height={Math.max(6, linhaProg * 44)}
                  fill="#232830"
                  stroke="#9c3232"
                  strokeWidth={1.5}
                />
                <text x={510} y={linhaY - linhaHalfW * 0.66 + Math.max(5, linhaProg * 29)} fill="#d8dcdb" fontFamily={FONT_CG} fontSize={Math.max(5, linhaProg * 29)} textAnchor="middle" fontWeight="bold">DIVISA ESTADUAL</text>
              </g>
            </g>
          )}

          {/* Especime #007 */}
          {showCriatura && (
            <g filter="url(#focoCriatura)" opacity={0.67 + 0.11 * Math.sin(t * 3.1)}><Especime007
              x={cX}
              y={cY}
              scale={cScale}
              t={t}
              frame={frame}
              strideFreq={acelerando ? 19 : 13}
              ataque={ataque}
              golpe={golpe}
              impacto={impacto}
              redTint={redTint}
            /></g>
          )}

          {/* Efeito vermelho de batida + aura da barreira invisivel que some no impacto */}
          {barreiraEfeito > 0.01 && (
            <g opacity={barreiraEfeito}>
              <ellipse
                cx={cX}
                cy={linhaY - 35 * cScale}
                rx={190 * (1.2 - barreiraEfeito * 0.4)}
                ry={95 * (1.2 - barreiraEfeito * 0.4)}
                fill="none"
                stroke="#ff2b2b"
                strokeWidth={8 * barreiraEfeito}
              />
              <ellipse
                cx={cX}
                cy={linhaY - 35 * cScale}
                rx={130}
                ry={75}
                fill="#ff1e1e"
                opacity={0.34 * barreiraEfeito}
              />
              <line
                x1={510 - linhaHalfW}
                y1={linhaY}
                x2={510 + linhaHalfW}
                y2={linhaY}
                stroke="#ff4444"
                strokeWidth={18 * barreiraEfeito}
                opacity={0.75}
              />
            </g>
          )}

          {/* Riscos de garras no vidro traseiro durante o ataque das 2 patas */}
          {fase === 'divisa' && t >= ataqueEm + 0.5 && t < divisaEm && Math.abs(golpe) > 0.65 && (
            <g opacity={0.78}>
              <line x1={385} y1={240} x2={445} y2={420} stroke="#ff4d4d" strokeWidth={4} strokeLinecap="round" />
              <line x1={635} y1={245} x2={575} y2={425} stroke="#ff4d4d" strokeWidth={4} strokeLinecap="round" />
            </g>
          )}

          {/* Dois pontos palidos na mata do novo estado (1:11) */}
          {olhosVisiveis && (
            <g opacity={olhosAlpha} transform={`translate(0 ${225 * (1 - piscar)}) scale(1 ${piscar})`}>
              <circle cx={215} cy={225} r={3.2} fill="#f2efe9" />
              <circle cx={229} cy={225} r={3.2} fill="#f2efe9" />
            </g>
          )}

          {/* Reflexo sutil da cabine no vidro traseiro (motorista sozinho + banco do passageiro vazio) */}
          <g opacity={0.46}>
            {/* Encosto do motorista */}
            <rect x="275" y="470" width="95" height="175" rx="28" fill="#2c333f" stroke="#4c5566" strokeWidth="2" />
            <rect x="296" y="420" width="52" height="44" rx="14" fill="#323a48" stroke="#4c5566" strokeWidth="2" transform={`translate(${-susto * 8} ${-susto * 12}) rotate(${-susto * 14} 322 442)`} />
            {/* Banco do passageiro claramente VAZIO */}
            <rect x="650" y="510" width="92" height="140" rx="22" fill="#20252e" stroke="#4c5566" strokeWidth="2.5" />
            {/* Retrovisor interno no topo */}
            <rect x="445" y="88" width="130" height="32" rx="6" fill="#2c323d" stroke="#5c667a" strokeWidth="2" />
          </g>

          {/* Moldura do vidro traseiro e tampao / brake light vermelho */}
          <path d="M 0 0 L 1020 0 L 1020 765 L 0 765 Z M 72 74 L 948 74 L 948 688 L 72 688 Z" fill="#060709" fillRule="evenodd" />
          <rect x="445" y="672" width="130" height="14" rx="3" fill="#ff2424" opacity={0.78} />
        </g>

        {/* Tarja oficial da dashcam + REC */}
        <g fontFamily={FONT_CG} fontWeight="bold" fill="#f4f4f4">
          <rect x="26" y="22" width="968" height="34" fill="rgba(0,0,0,0.62)" />
          <text x="38" y="45" fontSize="18" letterSpacing="1">
            {tarja}
          </text>
          {frame % 24 < 14 && <circle cx="968" cy="39" r="7" fill="#ff2a2a" />}
        </g>

        {/* Oscilacao de tracking VHS na borda inferior */}
        <rect
          x={0}
          y={742}
          width={1020}
          height={23}
          fill="#d4d8e0"
          opacity={0.08 + random(`a7-bar-${frame}`) * 0.14}
        />
      </svg>
    </AbsoluteFill>
  );
}
