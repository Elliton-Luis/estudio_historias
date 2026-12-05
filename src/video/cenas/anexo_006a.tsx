import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Camera domestica VHS-C em 4:3 apoiada na pia de banheiro estreito (ANEXO #006-A): luz fluorescente fria, dupla camada no espelho com reflexo desbotado e assincrono, onda tipo mercurio ao atravessar o vidro e substituicao sem reflexo.',
  segundos: 14,
  params: {
    tarja: 'ANEXO #006-A // CÂMERA DOMÉSTICA RECUPERADA — DIA 04 DE ISOLAMENTO',
    fase: 'travessia',
    pega_frasco_em: 1.4,
    surge_em: 5.4,
    atravessa_em: 6.5,
    puxa_em: 7.7,
    fora_em: 9.4,
    neve_em: 12.6,
    planos: [['geral', 0]],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  espelho: { x: 420, y: 270, s: 1.42 },
  pia: { x: 640, y: 520, s: 1.48 },
};

// params:
//   tarja           texto no canto superior esquerdo
//   fase            "banheiro" (reflexo 25% opaco, atraso 0.8s ao abaixar cabeca) | "travessia" (5% -> 0%, #006 surge, atravessa vidro em onda, puxa vitima, fica sem reflexo)
//   abaixa_em       s em que a vitima real abaixa a cabeca de exaustao (fase banheiro; reflexo abaixa 0.8s depois)
//   pega_frasco_em  s em que a vitima pega o frasco pesado na pia (fase travessia)
//   surge_em        s em que o reflexo zera e o #006 surge 100% solido no espelho (fase travessia)
//   atravessa_em    s em que o braco do #006 atravessa o espelho com onda de mercurio (fase travessia)
//   puxa_em         s em que a vitima e puxada para baixo fora do quadro (fase travessia)
//   fora_em         s em que o #006 ja esta fora diante do espelho vazio (fase travessia)
//   neve_em         s em que corta para chuvisco pesado de VHS (-1 = nunca)
//   planos          cortes de camera: [["geral",0]] (geral | espelho | pia)
export default function CenaAnexo006A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #006-A // CÂMERA DOMÉSTICA RECUPERADA — DIA 04 DE ISOLAMENTO');
  const fase = txt(params, 'fase', 'banheiro');
  const abaixaEm = num(params, 'abaixa_em', 4.0);
  const pegaFrascoEm = num(params, 'pega_frasco_em', 1.4);
  const surgeEm = num(params, 'surge_em', 5.4);
  const atravessaEm = num(params, 'atravessa_em', 6.5);
  const puxaEm = num(params, 'puxa_em', 7.7);
  const foraEm = num(params, 'fora_em', 9.4);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#070908' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 40 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a6-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a6-nv-h-${frame}-${i}`) * 24}
              fill="#dce8df"
              opacity={0.22 + random(`a6-nv-o-${frame}-${i}`) * 0.55}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  const flickerLuz = random(`a6-fl-${Math.floor(frame / 3)}`) < 0.08 ? 0.78 : 1;

  // Movimento de cabeca na fase banheiro (assimetria de 0.8s)
  const realAbaixou = fase === 'banheiro' && t >= abaixaEm ? interpolate(t, [abaixaEm, abaixaEm + 0.7], [0, 1], CLAMP) : 0;
  const reflexoAbaixou =
    fase === 'banheiro' && t >= abaixaEm + 0.8
      ? interpolate(t, [abaixaEm + 0.8, abaixaEm + 1.5], [0, 1], CLAMP)
      : 0;

  // Estados da travessia
  const pegouFrasco = fase === 'travessia' && t >= pegaFrascoEm && t < puxaEm;
  const tremorVitima = fase === 'travessia' ? (random(`a6-tv-${frame}`) - 0.5) * 6 : (random(`a6-bv-${frame}`) - 0.5) * 1.5;

  const reflexoZero = fase === 'travessia' && t >= surgeEm;
  const atravessando = fase === 'travessia' && t >= atravessaEm && t < foraEm;
  const ondaProg = atravessando ? interpolate(t, [atravessaEm, atravessaEm + 0.8], [0, 1], CLAMP) : 0;
  const bracoSaiProg = atravessando ? interpolate(t, [atravessaEm, atravessaEm + 0.55], [0, 1], CLAMP) : 0;

  const puxando = fase === 'travessia' && t >= puxaEm;
  const quedaVitimaY = puxando ? interpolate(t, [puxaEm, puxaEm + 0.75], [0, 420], CLAMP) : 0;

  const estaFora = fase === 'travessia' && t >= foraEm;

  // Opacidade do reflexo da vitima no vidro (nunca do espelho todo!)
  const opacidadeReflexo =
    fase === 'banheiro'
      ? interpolate(t, [0, 10], [0.28, 0.14], CLAMP)
      : reflexoZero
        ? 0
        : interpolate(t, [0, surgeEm], [0.08, 0.015], CLAMP);

  // Respiracao apenas na vitima real
  const respiraReal = Math.sin(t * 3.8) * 3.5;

  // Gota caindo da torneira
  const gotaY = ((t * 1.1) % 1) * 75;

  return (
    <AbsoluteFill style={{ background: '#0c120f', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765" opacity={flickerLuz}>
        <defs>
          <clipPath id="espelhoClip">
            <rect x="170" y="95" width="465" height="390" rx="4" />
          </clipPath>
          <linearGradient id="luzFluor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d8f0dc" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1c2922" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          {/* Parede de azulejos do banheiro real */}
          <rect x="0" y="0" width="1020" height="765" fill="#233029" />
          {Array.from({ length: 10 }, (_, r) =>
            Array.from({ length: 14 }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 75}
                y={r * 75}
                width="73"
                height="73"
                fill="#2b3b32"
                stroke="#18221d"
                strokeWidth="2"
              />
            )),
          )}
          <rect x="0" y="0" width="1020" height="765" fill="url(#luzFluor)" />

          {/* Moldura do espelho grande na parede */}
          <rect x="160" y="85" width="485" height="410" rx="6" fill="#121815" stroke="#4c5c53" strokeWidth="6" />

          {/* CAMADA INTERNA DO ESPELHO (fundo 100% solido e nitido, independente do reflexo!) */}
          <g clipPath="url(#espelhoClip)">
            <rect x="170" y="95" width="465" height="390" fill="#2e3f36" />
            {/* Azulejos refletidos no espelho (sempre 100% nitidos) */}
            {Array.from({ length: 6 }, (_, r) =>
              Array.from({ length: 7 }, (_, c) => (
                <rect
                  key={`m-${r}-${c}`}
                  x={170 + c * 68}
                  y={95 + r * 68}
                  width="66"
                  height="66"
                  fill="#374b40"
                  stroke="#202c25"
                  strokeWidth="2"
                />
              )),
            )}
            {/* Porta fechada ao fundo do banheiro refletida */}
            <rect x="205" y="135" width="115" height="330" fill="#222d27" stroke="#161f1a" strokeWidth="4" />
            <circle cx="302" cy="305" r="6" fill="#708077" />

            {/* 1) SPRITE DO REFLEXO DA VITIMA (opacidade degradada; some em 0% no surge_em) */}
            {opacidadeReflexo > 0 && (
              <g transform={`translate(435, ${325 + reflexoAbaixou * 18})`} opacity={opacidadeReflexo}>
                <path d="M -58 175 Q -62 45 0 38 Q 62 45 58 175 Z" fill="#5e7066" />
                <ellipse cx="0" cy="-12" rx="34" ry="42" fill="#899c92" />
                {/* Olhos fixos na vitima antes de baixar */}
                <circle cx="-11" cy="-16" r="4" fill="#101713" />
                <circle cx="11" cy="-16" r="4" fill="#101713" />
              </g>
            )}

            {/* 2) SPRITE DO #006 NO ESPELHO (surge 100% solido e corado quando reflexo zera, sai quando estaFora) */}
            {reflexoZero && !estaFora && (
              <g transform="translate(435, 325)">
                <path d="M -60 175 Q -64 42 0 34 Q 64 42 60 175 Z" fill="#2a3846" stroke="#141c24" strokeWidth="2" />
                <polygon points="-18,38 0,72 18,38" fill="#d9e3e8" />
                <ellipse cx="0" cy="-14" rx="35" ry="43" fill="#d8b9a6" stroke="#221914" strokeWidth="2" />
                <path d="M -32 -28 Q 0 -64 32 -28 Q 16 -44 -16 -44 Z" fill="#1d1815" />
                {/* Olhos saudaveis e sorriso leve */}
                <circle cx="-12" cy="-18" r="4.5" fill="#111" />
                <circle cx="12" cy="-18" r="4.5" fill="#111" />
                <path d="M -11 6 Q 0 15 11 6" fill="none" stroke="#3d221c" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}

            {/* 3) ONDA TIPO MERCURIO NO VIDRO quando o braco atravessa (sem estilhacar) */}
            {atravessando && (
              <g transform="translate(475, 330)">
                <circle cx="0" cy="0" r={18 + ondaProg * 58} fill="none" stroke="#0c120f" strokeWidth="8" opacity={0.85} />
                <circle cx="0" cy="0" r={8 + ondaProg * 36} fill="none" stroke="#8fb39c" strokeWidth="4" opacity={0.7} />
                <ellipse cx="0" cy="0" rx={14 + ondaProg * 14} ry={18 + ondaProg * 18} fill="#090d0b" opacity={0.75} />
              </g>
            )}

            {/* Brilho diagonal sutil do vidro (sempre visivel) */}
            <polygon points="185,95 255,95 170,210 170,145" fill="#e8f5eb" opacity="0.09" />
          </g>

          {/* Pia de porcelana e torneira gotejando */}
          <g transform="translate(150, 520)">
            <rect x="0" y="0" width="520" height="245" fill="#bcc9c0" stroke="#536358" strokeWidth="4" />
            <ellipse cx="240" cy="50" rx="150" ry="38" fill="#8d9c92" stroke="#47544c" strokeWidth="3" />
            {/* Torneira metalica */}
            <path d="M 240 -28 L 240 -48 Q 240 -66 262 -66 L 274 -66" fill="none" stroke="#78877d" strokeWidth="14" strokeLinecap="round" />
            <circle cx="274" cy={-56 + gotaY} r="4.5" fill="#a8d1b8" opacity="0.85" />
            {/* Frasco de vidro pesado na pia (se nao foi pego) */}
            {!pegouFrasco && (
              <g transform="translate(390, -18)">
                <rect x="-14" y="-34" width="28" height="44" rx="4" fill="#63877a" stroke="#d5ede2" strokeWidth="2" />
                <rect x="-8" y="-44" width="16" height="10" fill="#222" />
              </g>
            )}
          </g>

          {/* Braco do #006 saindo do espelho para o mundo real (atravessando o plano) */}
          {atravessando && (
            <g>
              <path
                d={`M 475 330 Q ${475 + bracoSaiProg * 130} ${350 + bracoSaiProg * 30} ${475 + bracoSaiProg * 215} ${380 + bracoSaiProg * 40}`}
                fill="none"
                stroke="#d2b29e"
                strokeWidth="26"
                strokeLinecap="round"
              />
              <circle
                cx={475 + bracoSaiProg * 215}
                cy={380 + bracoSaiProg * 40}
                r="18"
                fill="#d2b29e"
                stroke="#221914"
                strokeWidth="2"
              />
            </g>
          )}

          {/* VITIMA REAL EM PRIMEIRO PLANO (perfil direito/costas à direita, perto da lente) */}
          {!estaFora && (
            <g transform={`translate(${715 + tremorVitima}, ${475 + respiraReal + quedaVitimaY})`}>
              {/* Corpo curvado apoiado na pia */}
              <path d="M -85 290 Q -95 45 -10 20 Q 75 10 105 290 Z" fill="#32404a" stroke="#141a1f" strokeWidth="3" />
              {/* Braco apoiado na pia ou segurando o frasco pesado */}
              {pegouFrasco ? (
                <g>
                  <path d="M -35 60 L -115 20 L -145 -25" fill="none" stroke="#425461" strokeWidth="24" strokeLinecap="round" />
                  <rect x="-165" y="-65" width="28" height="44" rx="4" fill="#63877a" stroke="#d5ede2" strokeWidth="2" />
                </g>
              ) : (
                <path d="M -30 70 L -95 120 L -135 135" fill="none" stroke="#425461" strokeWidth="24" strokeLinecap="round" />
              )}
              {/* Cabeca palida em perfil olhando para o espelho ou abaixada */}
              <g transform={`translate(-25, ${-42 + realAbaixou * 32}) rotate(${realAbaixou * 18})`}>
                <ellipse cx="0" cy="0" rx="42" ry="48" fill="#b4bfb6" stroke="#1a211d" strokeWidth="2.5" />
                <path d="M -10 -46 Q 44 -48 44 10 Q 22 -12 -10 -14 Z" fill="#181c1a" />
                {/* Olheiras fundas e olho pálido */}
                <ellipse cx="-24" cy="-6" rx="10" ry="6" fill="#5e6962" />
                <circle cx="-26" cy="-7" r="3.5" fill="#101412" />
              </g>
            </g>
          )}

          {/* #006 NO BANHEIRO REAL APOS SUBSTITUICAO (ajeitando a gola; ESPELHO ATRAS VAZIO!) */}
          {estaFora && (
            <g transform="translate(715, 455)">
              <path d="M -85 310 Q -90 40 0 18 Q 90 40 95 310 Z" fill="#2a3846" stroke="#141c24" strokeWidth="3" />
              <polygon points="-24,24 0,68 24,24" fill="#d9e3e8" />
              {/* Mao ajeitando a gola da camisa */}
              <path d="M -55 75 L -35 35 L -12 28" fill="none" stroke="#364859" strokeWidth="22" strokeLinecap="round" />
              <circle cx="-12" cy="28" r="14" fill="#d8b9a6" />
              <g transform="translate(-15, -45)">
                <ellipse cx="0" cy="0" rx="42" ry="48" fill="#d8b9a6" stroke="#221914" strokeWidth="2.5" />
                <path d="M -38 -25 Q 0 -68 42 -20 Q 15 -42 -20 -40 Z" fill="#1d1815" />
                <circle cx="-20" cy="-10" r="4.5" fill="#111" />
                <path d="M -28 14 Q -14 22 -2 14" fill="none" stroke="#3d221c" strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
          )}
        </g>

        {/* Tarja oficial do anexo */}
        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="880" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="21" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
