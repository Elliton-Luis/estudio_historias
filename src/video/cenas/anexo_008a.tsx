import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Filmadora NightShot VHS-C em 4:3 dentro de barraca na mata (ANEXO #008-A): visao noturna esverdeada, brilho alaranjado de brasas na lona, sombra colossal farejando a fogueira, rosto sem olhos na tela mosquiteiro e vapor quente da respiracao.',
  segundos: 14,
  params: {
    tarja: 'ANEXO #008-A // PARQUE ESTADUAL — 27.10.1991 // 02:18 AM',
    fase: 'vapor',
    rosto_em: 1.2,
    afasta_em: 4.5,
    vapor_em: 6.2,
    ataca_em: 7.6,
    cai_em: 8.8,
    neve_em: 11.4,
    planos: [
      ['geral', 0],
      ['mosquiteiro', 1.4],
      ['campista', 5.8],
      ['mosquiteiro', 7.4],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  campista: { x: 290, y: 525, s: 1.58 },
  lona: { x: 675, y: 310, s: 1.48 },
  mosquiteiro: { x: 510, y: 245, s: 1.62 },
};

// params:
//   tarja       texto no canto superior esquerdo
//   fase        "barraca" (campista coberto + sombra colossal nas brasas) | "vapor" (rosto sem olhos na tela mosquiteiro, vapor quente, rasgo na lona)
//   sombra_em   s em que a sombra do #008 surge na lona ao lado das brasas (fase barraca)
//   rosto_em    s em que o rosto sem olhos encosta na tela mosquiteiro (fase vapor)
//   afasta_em   s em que o #008 comeca a se afastar por ser cego (fase vapor)
//   vapor_em    s em que o campista solta a nuvem branca de vapor quente (fase vapor)
//   ataca_em    s em que o #008 detecta o calor e rasga a lona da barraca (fase vapor)
//   cai_em      s em que a camera cai girando no chao da barraca (fase vapor)
//   neve_em     s em que corta para chuvisco pesado de VHS (-1 = nunca)
//   planos      cortes de camera: [["geral",0],["lona",3.2]] (geral | campista | lona | mosquiteiro)
export default function CenaAnexo008A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #008-A // PARQUE ESTADUAL — 27.10.1991 // 02:18 AM');
  const fase = txt(params, 'fase', 'barraca');
  const sombraEm = num(params, 'sombra_em', 3.4);
  const rostoEm = num(params, 'rosto_em', 1.2);
  const afastaEm = num(params, 'afasta_em', 4.5);
  const vaporEm = num(params, 'vapor_em', 6.2);
  const atacaEm = num(params, 'ataca_em', 7.6);
  const caiEm = num(params, 'cai_em', 8.8);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#050806' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a8-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a8-nv-h-${frame}-${i}`) * 26}
              fill="#cde6d2"
              opacity={0.22 + random(`a8-nv-o-${frame}-${i}`) * 0.55}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  const tremorX = (random(`a8-tx-${Math.floor(frame / 2)}`) - 0.5) * 3.2;
  const tremorY = (random(`a8-ty-${Math.floor(frame / 2)}`) - 0.5) * 3.2;

  // Oscilacao das brasas da fogueira fora da barraca
  const brasaPulso = 0.55 + Math.sin(t * 6.5) * 0.16 + Math.sin(t * 11) * 0.08;

  // Fase barraca: sombra colossal surge e inclina sobre as brasas
  const sombraProg =
    fase === 'barraca' && t >= sombraEm ? interpolate(t, [sombraEm, sombraEm + 1.8], [0, 1], CLAMP) : 0;
  const inclinaFarejo = fase === 'barraca' ? Math.sin(t * 1.4) * 5 : 0;

  // Fase vapor: rosto na tela mosquiteiro, afastamento, vapor, ataque e queda da camera
  const rostoProg =
    fase === 'vapor' && t >= rostoEm ? interpolate(t, [rostoEm, rostoEm + 0.7], [0, 1], CLAMP) : 0;
  const afastaProg =
    fase === 'vapor' && t >= afastaEm && t < atacaEm
      ? interpolate(t, [afastaEm, afastaEm + 1.6], [0, 1], CLAMP)
      : 0;
  const atacou = fase === 'vapor' && t >= atacaEm;
  const ataqueProg = atacou ? interpolate(t, [atacaEm, atacaEm + 0.55], [0, 1], CLAMP) : 0;

  const caiu = fase === 'vapor' && t >= caiEm;
  const quedaRot = caiu ? interpolate(t, [caiEm, caiEm + 0.5], [0, -34], CLAMP) : 0;
  const quedaY = caiu ? interpolate(t, [caiEm, caiEm + 0.5], [0, 95], CLAMP) : 0;

  // Vapor quente subindo da boca do campista para as fendas nasais
  const temVapor = fase === 'vapor' && t >= vaporEm && t < atacaEm + 0.6;
  const vaporProg = temVapor ? interpolate(t, [vaporEm, vaporEm + 1.3], [0, 1], CLAMP) : 0;

  // Dilatacao das fendas nasais ao farejar e ao detectar calor
  const fendaDilata = atacou ? 1.85 : 1 + Math.sin(t * 3.8) * 0.25;

  return (
    <AbsoluteFill style={{ background: '#060c08', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <radialGradient id="luzIR" cx="42%" cy="52%" r="72%">
            <stop offset="0%" stopColor="#c7f5d2" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#4c805a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#070e0a" stopOpacity="0.82" />
          </radialGradient>
          <radialGradient id="brasaLona" cx="76%" cy="58%" r="48%">
            <stop offset="0%" stopColor="#ff863d" stopOpacity={0.78 * brasaPulso} />
            <stop offset="55%" stopColor="#b84a18" stopOpacity={0.42 * brasaPulso} />
            <stop offset="100%" stopColor="#0b140e" stopOpacity="0" />
          </radialGradient>
          <clipPath id="mosqClip">
            <polygon points="365,135 655,135 675,315 345,315" />
          </clipPath>
        </defs>

        <g
          transform={`translate(${510 + tremorX}, ${382 + tremorY + quedaY}) rotate(${quedaRot}) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}
        >
          {/* Interior triangular da barraca de camping (lona esverdeada NightShot) */}
          <rect x="0" y="0" width="1020" height="765" fill="#132118" />
          <polygon points="510,25 995,625 25,625" fill="#2b4534" stroke="#456e53" strokeWidth="5" />
          {/* Costuras e varetas internas da barraca */}
          <line x1="510" y1="25" x2="510" y2="625" stroke="#0c140e" strokeWidth="4" />
          <polygon points="25,625 995,625 1020,765 0,765" fill="#101c14" />

          {/* Brilho alaranjado fraco das brasas externas atravessando a lona direita */}
          <polygon points="510,25 995,625 510,625" fill="url(#brasaLona)" />

          {/* FASE BARRACA: Sombra monumental e curvada do #008 projetada na lona sobre as brasas */}
          {fase === 'barraca' && sombraProg > 0 && (
            <g
              transform={`translate(730, 410) rotate(${inclinaFarejo})`}
              opacity={sombraProg * 0.88}
            >
              {/* Corpo curvado gigante (>2.10m) com ombros largos e assimetricos */}
              <path
                d="M -78 215 Q -95 45 -58 -65 Q 0 -105 58 -55 Q 92 50 72 215 Z"
                fill="#060a07"
              />
              {/* Cabeca inclinada para baixo farejando a fogueira */}
              <ellipse cx="-26" cy="-108" rx="34" ry="44" fill="#050806" transform="rotate(-24, -26, -108)" />
              {/* Bracos longos com garras curtas */}
              <path d="M -68 -20 L -110 85 L -126 115" fill="none" stroke="#060a07" strokeWidth="22" strokeLinecap="round" />
              <path d="M 56 -10 L 84 95 L 72 135" fill="none" stroke="#060a07" strokeWidth="20" strokeLinecap="round" />
            </g>
          )}

          {/* FASE VAPOR: Abertura superior com tela mosquiteiro e rosto do #008 sem olhos */}
          {fase === 'vapor' && (
            <g>
              {/* Moldura da janela/tela mosquiteiro no topo do ziper */}
              <polygon points="365,135 655,135 675,315 345,315" fill="#112117" stroke="#538262" strokeWidth="5" />

              <g clipPath="url(#mosqClip)">
                {/* Rosto do #008 encostado na tela mosquiteiro (ZERO olhos, fendas nasais verticais) */}
                {rostoProg > 0 && (
                  <g
                    transform={`translate(${510 + afastaProg * 55}, ${225 - afastaProg * 28}) scale(${interpolate(rostoProg, [0, 1], [0.75, 1.08]) * (1 - afastaProg * 0.25)})`}
                    opacity={rostoProg * (1 - afastaProg * 0.45)}
                  >
                    {/* Cranio/rosto de pele escura e rachada */}
                    <ellipse cx="0" cy="0" rx="76" ry="96" fill="#4f7058" stroke="#18261c" strokeWidth="4" />
                    {/* Rachaduras de pele ressecada */}
                    <path d="M -52 -35 L -28 -18 L -42 12" fill="none" stroke="#1e2e22" strokeWidth="2.5" />
                    <path d="M 48 -42 L 26 -20 L 38 8" fill="none" stroke="#1e2e22" strokeWidth="2.5" />
                    {/* Orbitas oculares COMPLETAMENTE FECHADAS / CICATRIZADAS (sem nenhum brilho ocular!) */}
                    <ellipse cx="-28" cy="-24" rx="16" ry="10" fill="#2c4232" />
                    <path d="M -42 -24 Q -28 -20 -14 -24" fill="none" stroke="#121d15" strokeWidth="3.5" />
                    <ellipse cx="28" cy="-24" rx="16" ry="10" fill="#2c4232" />
                    <path d="M 14 -24 Q 28 -20 42 -24" fill="none" stroke="#121d15" strokeWidth="3.5" />
                    {/* Duas fendas nasais verticais que dilatam ao farejar */}
                    <ellipse cx="-9" cy="14" rx={4.5 * fendaDilata} ry="15" fill="#060c08" />
                    <ellipse cx="9" cy="14" rx={4.5 * fendaDilata} ry="15" fill="#060c08" />
                    {/* Boca estreita e imovel */}
                    <line x1="-22" y1="54" x2="22" y2="54" stroke="#0c1710" strokeWidth="4.5" strokeLinecap="round" />
                  </g>
                )}

                {/* Grade da tela mosquiteiro por cima do rosto */}
                {Array.from({ length: 12 }, (_, i) => (
                  <line
                    key={`mh-${i}`}
                    x1="340"
                    y1={140 + i * 16}
                    x2="680"
                    y2={140 + i * 16}
                    stroke="#1c2e22"
                    strokeWidth="2"
                    opacity="0.65"
                  />
                ))}
                {Array.from({ length: 18 }, (_, i) => (
                  <line
                    key={`mv-${i}`}
                    x1={350 + i * 19}
                    y1="130"
                    x2={350 + i * 19}
                    y2="320"
                    stroke="#1c2e22"
                    strokeWidth="2"
                    opacity="0.65"
                  />
                ))}
              </g>

              {/* Rasgo na lona + braco longo com garras atravessando quando detecta o vapor */}
              {atacou && (
                <g>
                  <polygon
                    points={`495,120 ${515 + ataqueProg * 25},310 ${545 + ataqueProg * 35},560 475,540`}
                    fill="#040805"
                  />
                  <path
                    d={`M 520 220 L ${460 - ataqueProg * 140} ${340 + ataqueProg * 130}`}
                    fill="none"
                    stroke="#1b2920"
                    strokeWidth="32"
                    strokeLinecap="round"
                  />
                  {/* Garras curtas */}
                  <line
                    x1={460 - ataqueProg * 140}
                    y1={340 + ataqueProg * 130}
                    x2={435 - ataqueProg * 155}
                    y2={375 + ataqueProg * 145}
                    stroke="#8aa892"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <line
                    x1={472 - ataqueProg * 140}
                    y1={348 + ataqueProg * 130}
                    x2={450 - ataqueProg * 155}
                    y2={386 + ataqueProg * 145}
                    stroke="#8aa892"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          )}

          {/* Campista encolhido no saco de dormir em primeiro plano (esquerda) */}
          <g transform="translate(265, 565)">
            {/* Saco de dormir */}
            <path d="M -125 180 Q -110 20 0 0 Q 115 20 140 180 Z" fill="#2c4a36" stroke="#132118" strokeWidth="3" />
            {/* Rosto suado iluminado pelo IR da camera */}
            <ellipse cx="15" cy="-42" rx="42" ry="48" fill="#8eb899" stroke="#1c2e22" strokeWidth="3" />
            {/* Olhos tensos */}
            <circle cx="0" cy="-54" r="5" fill="#0d1710" />
            <circle cx="28" cy="-54" r="5" fill="#0d1710" />
            {/* Pano molhado cobrindo nariz e boca na fase barraca; descoberto no momento do vapor */}
            {fase === 'barraca' || !temVapor ? (
              <path d="M -22 -36 Q 15 -24 50 -36 L 46 4 Q 15 14 -18 4 Z" fill="#4f755a" stroke="#19291e" strokeWidth="2" />
            ) : (
              <ellipse cx="15" cy="-16" rx="10" ry="6" fill="#132118" />
            )}

            {/* Nuvem branca nitida de vapor quente subindo direto para a tela mosquiteiro */}
            {temVapor && (
              <g
                transform={`translate(${interpolate(vaporProg, [0, 1], [20, 235])}, ${interpolate(vaporProg, [0, 1], [-28, -325])}) scale(${interpolate(vaporProg, [0, 1], [0.5, 2.2])})`}
                opacity={interpolate(vaporProg, [0, 0.25, 0.85, 1], [0.2, 0.88, 0.78, 0.1], CLAMP)}
              >
                <ellipse cx="0" cy="0" rx="26" ry="18" fill="#e6faec" />
                <ellipse cx="18" cy="-12" rx="22" ry="15" fill="#d4f2dc" />
                <ellipse cx="-14" cy="-8" rx="18" ry="14" fill="#e6faec" />
              </g>
            )}
          </g>

          {/* Luz infravermelha NightShot */}
          <rect x="0" y="0" width="1020" height="765" fill="url(#luzIR)" pointerEvents="none" />
        </g>

        {/* Tarja oficial do anexo */}
        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="880" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#d4f5dd" fontFamily="'DejaVu Sans Mono', monospace" fontSize="21" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
