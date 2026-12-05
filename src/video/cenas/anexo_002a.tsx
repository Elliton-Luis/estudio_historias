import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Gravacao anexa #002-A em 4:3 (visao noturna infravermelha): quarto apertado entre cama e porta, pessoa debaixo do cobertor lutando para dormir, Especime #002 curvado sobre o rosto, recuo falso e ataque ao abrir o olho.',
  segundos: 14,
  params: {
    tarja: 'ANEXO #002-A // CÂMERA DOMÉSTICA — 03:17 AM',
    fase: 'teste',
    recua_em: 5.0,
    abre_olho_em: 8.5,
    ataque_em: 9.0,
    neve_em: 9.8,
  },
};

// params:
//   tarja             texto no canto superior
//   fase              "entrada" (macaneta gira, porta abre fresta, #002 desliza) | "teste" (#002 inclinado sobre a cama, recua, olho abre e ataque)
//   macaneta_em       s em que a macaneta gira (fase entrada)
//   porta_abre_em     s em que a porta abre fresta e #002 entra (fase entrada)
//   recua_em          s em que #002 comeca a recuar para a porta (fase teste)
//   abre_olho_em      s em que a vitima abre uma fresta do olho esquerdo (ponto branco brilhante)
//   ataque_em         s em que #002 vira e avanca direto no rosto
//   neve_em           s em que estoura em interferencia magnetica pesada
export default function CenaAnexo002A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #002-A // CÂMERA DOMÉSTICA — 03:17 AM');
  const fase = txt(params, 'fase', 'entrada');
  const macanetaEm = num(params, 'macaneta_em', 8.0);
  const portaAbreEm = num(params, 'porta_abre_em', 10.0);
  const recuaEm = num(params, 'recua_em', 8.0);
  const abreOlhoEm = num(params, 'abre_olho_em', 12.0);
  const ataqueEm = num(params, 'ataque_em', 12.4);
  const neveEm = num(params, 'neve_em', 13.0);

  const emNeve = fase === 'teste' && neveEm >= 0 && t >= neveEm;

  if (emNeve) {
    return (
      <AbsoluteFill style={{ background: '#090909' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 36 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a2-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a2-nv-h-${frame}-${i}`) * 24}
              fill="#e8e8e8"
              opacity={0.22 + random(`a2-nv-o-${frame}-${i}`) * 0.5}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  // Estado da porta e macaneta
  const giroMac = fase === 'entrada' && t >= macanetaEm ? interpolate(t, [macanetaEm, macanetaEm + 0.6], [0, 14], CLAMP) : 0;
  const frestaPorta = fase === 'entrada'
    ? (t >= portaAbreEm ? interpolate(t, [portaAbreEm, portaAbreEm + 1.8], [0, 0.25], CLAMP) : 0)
    : 0.22;

  // Movimento leve da pessoa tentando dormir (fase entrada) e tremor nas palpebras (fase teste)
  const respira = Math.sin(t * (fase === 'entrada' ? 1.8 : 4.5)) * (fase === 'entrada' ? 3 : 1.5);
  const olhoAberto = fase === 'teste' && t >= abreOlhoEm;

  // Posicao do Especime #002
  let entX = 860;
  let entY = 470;
  let entCurvado = 0; // 0 = em pe curvado, 1 = inclinado a 20cm do rosto
  let entVisivel = false;
  let entEscala = 1.0;

  if (fase === 'entrada') {
    if (t >= portaAbreEm + 0.5) {
      entVisivel = true;
      const p = interpolate(t, [portaAbreEm + 0.5, portaAbreEm + 4.5], [0, 1], CLAMP);
      entX = interpolate(p, [0, 1], [875, 680]);
      entY = 465;
    }
  } else {
    // fase teste: ja comeca inclinado sobre a cama
    entVisivel = true;
    if (t < recuaEm) {
      entX = 430;
      entY = 435;
      entCurvado = 1;
    } else if (t < ataqueEm) {
      const p = interpolate(t, [recuaEm, Math.max(recuaEm + 0.1, abreOlhoEm - 0.2)], [0, 1], CLAMP);
      entX = interpolate(p, [0, 1], [430, 720]);
      entY = interpolate(p, [0, 1], [435, 465]);
      entCurvado = interpolate(p, [0, 1], [1, 0.2]);
    } else {
      // Ataque silencioso direto no rosto da vitima
      const p = interpolate(t, [ataqueEm, ataqueEm + 0.35], [0, 1], CLAMP);
      entX = interpolate(p, [0, 1], [720, 340]);
      entY = interpolate(p, [0, 1], [465, 415]);
      entCurvado = 1;
      entEscala = interpolate(p, [0, 1], [1.0, 2.1]);
    }
  }

  return (
    <AbsoluteFill style={{ background: '#070707', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.25)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          {/* LED infravermelho iluminando centro e deixando cantos escuros */}
          <radialGradient id="ir-luz" cx="46%" cy="56%" r="68%">
            <stop offset="0%" stopColor="#e8e8e8" stopOpacity="0.38" />
            <stop offset="60%" stopColor="#606060" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.88" />
          </radialGradient>
          <filter id="vulto-002-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Quarto fechado e apertado */}
        <rect width="1020" height="765" fill="#1c1c1c" />
        {/* Parede esquerda (onde a cama esta encostada) e parede do fundo */}
        <polygon points="0,0 180,90 180,580 0,765" fill="#262626" stroke="#3c3c3c" strokeWidth={2} />
        <rect x="180" y="90" width="840" height="490" fill="#222222" stroke="#363636" strokeWidth={2} />
        {/* Piso */}
        <polygon points="0,765 180,580 1020,580 1020,765" fill="#181818" stroke="#303030" strokeWidth={2} />

        {/* Porta fechada / fresta do quarto a direita */}
        <g transform="translate(780, 145)">
          <rect x="0" y="0" width="190" height="435" fill="#030303" stroke="#363636" strokeWidth={8} />
          {/* Folha da porta */}
          <g transform={`scale(${1 - frestaPorta}, 1)`}>
            <rect x="0" y="0" width="190" height="435" fill="#222222" stroke="#3d3d3d" strokeWidth={4} />
            {/* Macaneta girando milimetricamente */}
            <g transform={`translate(22, 235) rotate(${giroMac})`}>
              <circle cx="0" cy="0" r="9" fill="#8f8f8f" />
              <rect x="-2" y="-2" width="24" height="6" rx="2" fill="#b0b0b0" />
            </g>
          </g>
        </g>

        {/* Cama encostada na parede esquerda (enquadramento fechado e claustrofobico) */}
        <g transform="translate(80, 405)">
          {/* Cabeceira */}
          <rect x="0" y="-50" width="32" height="280" fill="#262626" stroke="#444" strokeWidth={3} />
          {/* Colchao e base */}
          <rect x="32" y="105" width="460" height="125" fill="#1d1d1d" stroke="#3a3a3a" strokeWidth={3} />
          {/* Travesseiro */}
          <ellipse cx="95" cy="95" rx="62" ry="28" fill="#464646" stroke="#666" strokeWidth={2} />

          {/* Pessoa deitada de lado, encolhida sob o cobertor ate o queixo, de costas para a porta */}
          <g transform={`translate(0, ${respira * 0.4})`}>
            {/* Cabeca no travesseiro olhando para a esquerda/frente */}
            <circle cx="105" cy="75" r="38" fill="#5e5e5e" stroke="#2a2a2a" strokeWidth={3} />
            {/* Olho esquerdo: fechado tenso OU fresta com pupila branca infravermelha brilhando */}
            {olhoAberto ? (
              <g>
                <ellipse cx="92" cy="72" rx="9" ry="5" fill="#111" stroke="#c8c8c8" strokeWidth={1.5} />
                {/* Reflexo branco intenso infravermelho na pupila */}
                <circle cx="92" cy="72" r="4" fill="#ffffff" />
              </g>
            ) : (
              <line x1="84" y1="74" x2="100" y2="74" stroke="#181818" strokeWidth={3} strokeLinecap="round" />
            )}

            {/* Cobertor cobrindo ate o queixo */}
            <path
              d={`M 122 86 Q 210 ${45 + respira} 310 ${58 + respira * 0.5} Q 420 75 480 105 L 480 175 L 122 175 Z`}
              fill="#3c3c3c"
              stroke="#686868"
              strokeWidth={3}
            />
          </g>
        </g>

        {/* ESPECIME #002: silhueta alongada e encurvada, borrada nas sombras, com 2 pontos de reflexo palido */}
        {entVisivel && (
          <g transform={`translate(${entX}, ${entY}) scale(${entEscala})`}>
            <g filter="url(#vulto-002-blur)" opacity={0.85}>
              {/* Corpo alongado curvado para a esquerda sobre a cama */}
              <path
                d={`M 40 120 Q ${20 - entCurvado * 60} -80 ${-15 - entCurvado * 130} -185`}
                fill="none"
                stroke="#181818"
                strokeWidth={54}
                strokeLinecap="round"
              />
              {/* Cabeca sem tracos definida inclinada */}
              <ellipse
                cx={-25 - entCurvado * 145}
                cy={-200 + entCurvado * 65}
                rx="34"
                ry="44"
                fill="#141414"
              />
            </g>
            {/* Dois pontos de reflexo palido na regiao da cabeca (discretos, infravermelho) */}
            <circle cx={-34 - entCurvado * 145} cy={-202 + entCurvado * 65} r="3.5" fill="#dcdcdc" opacity={0.75} />
            <circle cx={-18 - entCurvado * 145} cy={-202 + entCurvado * 65} r="3.5" fill="#dcdcdc" opacity={0.75} />
          </g>
        )}

        {/* Vinheta IR */}
        <rect width="1020" height="765" fill="url(#ir-luz)" pointerEvents="none" />

        {/* Tarja superior */}
        <g transform="translate(36, 48)">
          <rect x="-10" y="-26" width="780" height="42" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="24" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
