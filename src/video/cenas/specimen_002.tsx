import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Cenas dedicadas do SPECIMEN #002 (4:3): diagrama ocular/neurologico (blueprint), camera IR de teto com deslizamento sem bobbing (ceiling), nanny cam de cabeceira com pupila brilhando (bedside) e foto forense com hemorragia ocular (forensic).',
  segundos: 14,
  params: {
    modo: 'bedside',
    tarja: 'CAM 02 // BEDSIDE NANNY CAM — 08/19/1991 — 03:18 AM',
    recua_em: 5.5,
    olho_em: 8.2,
    ataque_em: 8.6,
    neve_em: 10.5,
    planos: [
      ['geral', 0],
      ['rosto', 4.8],
      ['olho', 7.8],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  delta: { x: 280, y: 370, s: 1.48 },
  beta: { x: 740, y: 370, s: 1.48 },
  porta: { x: 250, y: 320, s: 1.45 },
  cama: { x: 640, y: 455, s: 1.5 },
  rosto: { x: 500, y: 475, s: 1.42 },
  olho: { x: 455, y: 465, s: 1.85 },
  olhos: { x: 510, y: 270, s: 1.85 },
};

// params:
//   modo       "blueprint" | "ceiling" | "bedside" | "forensic"
//   tarja      carimbo no topo ou rodape
//   porta_em   s em que a porta abre 30cm sem girar macaneta (modo ceiling)
//   entra_em   s em que #002 desliza em linha reta X sem bobbing vertical (modo ceiling)
//   recua_em   s em que #002 comeca a deslizar de costas (modo bedside)
//   olho_em    s em que a vitima abre fresta de 2mm do olho esquerdo (modo bedside)
//   ataque_em  s em que #002 gira e avanca direto contra o olho (modo bedside)
//   neve_em    s em que corta para estatica pesada (-1 = nunca)
//   planos     cortes de camera
export default function CenaSpecimen002({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const modo = txt(params, 'modo', 'blueprint');
  const tarja = txt(params, 'tarja', 'AUDIO EXHIBIT #002-911 // RECORDED 08/19/1991 — 03:14 AM');
  const portaEm = num(params, 'porta_em', 1.4);
  const entraEm = num(params, 'entra_em', 3.0);
  const recuaEm = num(params, 'recua_em', 6.0);
  const olhoEm = num(params, 'olho_em', 8.5);
  const ataqueEm = num(params, 'ataque_em', 8.9);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#050506' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`s2-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`s2-nv-h-${frame}-${i}`) * 26}
              fill="#e4e4e4"
              opacity={0.22 + random(`s2-nv-o-${frame}-${i}`) * 0.58}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;

  if (modo === 'blueprint') {
    // Alternancia das ondas entre Caller (esquerda) e Dispatcher (direita) ao longo da ligacao
    const callerAtivo = t < 6.8 || (t >= 11.8 && t < 16.0);
    const opAtivo = !callerAtivo && t < 18.2;
    const p1 = (t * 2.2) % 1;
    const p2 = (t * 2.2 + 0.5) % 1;
    return (
      <AbsoluteFill style={{ background: '#020203', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#030304" />

            {/* Linha de conexao telefonica entre os dois bustos */}
            <line x1="340" y1="385" x2="680" y2="385" stroke="#24292f" strokeWidth="3" strokeDasharray="8 8" />

            {/* Busto Esquerda: CALLER (sussurrando no telefone) */}
            <g transform="translate(245, 420)">
              {/* Ombros / busto */}
              <path d="M -95 145 Q -85 45 0 38 Q 85 45 95 145 Z" fill="#161b22" stroke="#c9d1d9" strokeWidth="3" />
              {/* Cabeca em perfil direito */}
              <ellipse cx="0" cy="-28" rx="52" ry="62" fill="#0d1117" stroke="#c9d1d9" strokeWidth="3" />
              {/* Telefone no ouvido */}
              <path d="M -32 -55 Q -45 -18 -18 12" fill="none" stroke="#8b949e" strokeWidth="9" strokeLinecap="round" />
              {/* Ondas sonoras saindo da boca (suaves/sussurro) */}
              {callerAtivo && (
                <g transform="translate(56, -16)">
                  <path
                    d={`M ${10 + p1 * 32} ${-18 - p1 * 20} A ${22 + p1 * 28} ${22 + p1 * 28} 0 0 1 ${10 + p1 * 32} ${18 + p1 * 20}`}
                    fill="none"
                    stroke="#ffd23f"
                    strokeWidth="4"
                    opacity={1 - p1}
                  />
                  <path
                    d={`M ${10 + p2 * 32} ${-18 - p2 * 20} A ${22 + p2 * 28} ${22 + p2 * 28} 0 0 1 ${10 + p2 * 32} ${18 + p2 * 20}`}
                    fill="none"
                    stroke="#ffd23f"
                    strokeWidth="4"
                    opacity={1 - p2}
                  />
                </g>
              )}
              <text x="0" y="180" textAnchor="middle" fill="#ffd23f" fontFamily="'DejaVu Sans Mono', monospace" fontSize="16" fontWeight="bold">
                CALLER // LINE 01
              </text>
            </g>

            {/* Busto Direita: FCCDB DISPATCHER (com headset estilo telemarketing) */}
            <g transform="translate(775, 420)">
              {/* Ombros / busto */}
              <path d="M -95 145 Q -85 45 0 38 Q 85 45 95 145 Z" fill="#161b22" stroke="#9ecae1" strokeWidth="3" />
              {/* Cabeca em perfil esquerdo */}
              <ellipse cx="0" cy="-28" rx="52" ry="62" fill="#0d1117" stroke="#9ecae1" strokeWidth="3" />
              {/* Headset com haste de microfone */}
              <path d="M -42 -58 Q 0 -98 42 -58" fill="none" stroke="#9ecae1" strokeWidth="5" />
              <circle cx="38" cy="-26" r="14" fill="#1f2933" stroke="#9ecae1" strokeWidth="3" />
              <path d="M 30 -22 L -48 -8" stroke="#9ecae1" strokeWidth="4" strokeLinecap="round" />
              {/* Ondas sonoras saindo da boca para a esquerda */}
              {opAtivo && (
                <g transform="translate(-56, -16)">
                  <path
                    d={`M ${-10 - p1 * 32} ${-18 - p1 * 20} A ${22 + p1 * 28} ${22 + p1 * 28} 0 0 0 ${-10 - p1 * 32} ${18 + p1 * 20}`}
                    fill="none"
                    stroke="#ff453a"
                    strokeWidth="4"
                    opacity={1 - p1}
                  />
                  <path
                    d={`M ${-10 - p2 * 32} ${-18 - p2 * 20} A ${22 + p2 * 28} ${22 + p2 * 28} 0 0 0 ${-10 - p2 * 32} ${18 + p2 * 20}`}
                    fill="none"
                    stroke="#ff453a"
                    strokeWidth="4"
                    opacity={1 - p2}
                  />
                </g>
              )}
              <text x="0" y="180" textAnchor="middle" fill="#9ecae1" fontFamily="'DejaVu Sans Mono', monospace" fontSize="16" fontWeight="bold">
                FCCDB DISPATCHER
              </text>
            </g>
          </g>

          <g transform="translate(46, 52)" fontFamily="'DejaVu Sans Mono', monospace" fontSize="17" fontWeight="bold">
            <text x="0" y="0" fill="#ffffff">INTERCEPTED 911 AUDIO // ACTIVE CONSCIOUSNESS DETECTED.</text>
            <text x="0" y="28" fill="#ff453a">PROTOCOL: KEEP EYES SHUT. FORCE SLEEP IMMEDIATELY.</text>
          </g>

          <rect x="36" y="695" width="948" height="36" fill="rgba(0,0,0,0.85)" />
          <text x="48" y="720" fill="#ff453a" fontFamily="'DejaVu Sans Mono', monospace" fontSize="19" fontWeight="bold">
            {tarja}
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (modo === 'ceiling') {
    const frestaPorta = t >= portaEm ? interpolate(t, [portaEm, portaEm + 1.4], [0, 38], CLAMP) : 0;
    // Regra critica: deslocamento APENAS horizontal no eixo X (zero bobbing vertical!)
    const glideX = t >= entraEm ? interpolate(t, [entraEm, entraEm + 5.5], [165, 470], CLAMP) : 165;
    const visivel = t >= entraEm;

    return (
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.32)' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#323236" />
            <polygon points="0,560 1020,560 1020,765 0,765" fill="#46464c" />

            {/* Porta a esquerda abrindo apenas fresta sem macaneta girar */}
            <rect x="115" y="135" width="190" height="425" fill="#09090b" stroke="#626269" strokeWidth="8" />
            <rect x={115 + frestaPorta} y="140" width={180 - frestaPorta} height="415" fill="#484850" />
            <circle cx={135 + frestaPorta} cy="355" r="7" fill="#9a9aa0" />

            {/* Cama encostada na parede direita, vitima imovel sob cobertor */}
            <g transform="translate(565, 425)">
              <rect x="0" y="55" width="380" height="125" fill="#3a3a3f" stroke="#18181a" strokeWidth="4" />
              <rect x="15" y="15" width="350" height="75" rx="18" fill="#6b6b72" />
              <ellipse cx="62" cy="24" rx="45" ry="20" fill="#8b8b94" />
              <circle cx="52" cy="18" r="24" fill="#a8a8b0" />
            </g>

            {/* Sprite do #002 deslizando perfeitamente reto em X, mais ameacador e borrado nas bordas */}
            {visivel && (
              <g transform={`translate(${glideX}, 555)`}>
                {/* Corpo esguio curvado com ombros pontudos e dedos longos */}
                <path d="M -28 0 L -24 -235 Q -44 -285 -10 -312 Q 22 -325 46 -272 L 26 0 Z" fill="#060608" />
                <path d="M -28 -255 L -44 -145 L -48 -112 M 30 -255 L 42 -140 L 45 -105" stroke="#060608" strokeWidth="11" strokeLinecap="round" fill="none" />
                {/* Cabeca alongada inclinada para a vitima */}
                <ellipse cx="22" cy="-316" rx="22" ry="34" fill="#060608" transform="rotate(24, 22, -316)" />
                {/* Dois pontos frios onde deveriam estar os olhos */}
                <circle cx="28" cy="-320" r="2.6" fill="#ffffff" />
                <circle cx="38" cy="-318" r="2.6" fill="#ffffff" />
              </g>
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

  if (modo === 'bedside') {
    const tremorPalpebra = t < olhoEm ? Math.sin(t * 42) * 1.4 : 0;
    const olhoAberto = t >= olhoEm;
    const recuando = t >= recuaEm && t < olhoEm;
    const atacando = t >= ataqueEm;

    const criaturaY = atacando
      ? interpolate(t, [ataqueEm, ataqueEm + 0.35], [140, 390], CLAMP)
      : recuando
        ? interpolate(t, [recuaEm, olhoEm], [225, 115], CLAMP)
        : interpolate(t, [0, 2.5], [70, 225], CLAMP);

    const criaturaEsc = atacando ? interpolate(t, [ataqueEm, ataqueEm + 0.35], [1.0, 2.25], CLAMP) : 1;

    return (
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.38)' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
            <rect x="0" y="0" width="1020" height="765" fill="#2b2b2e" />
            {/* Travesseiro, cobertor ate o queixo e rosto humano simples da vitima */}
            <rect x="195" y="385" width="610" height="260" rx="34" fill="#686870" />
            <path d="M 160 610 Q 490 565 860 610 L 860 765 L 160 765 Z" fill="#3a3b40" stroke="#1f2024" strokeWidth="4" />
            {/* Pescoco e cabeca humana com cabelo simples */}
            <rect x="462" y="555" width="56" height="45" fill="#7d7d85" />
            <path d="M 392 475 Q 392 365 490 362 Q 588 365 588 475 Q 584 575 490 582 Q 396 575 392 475 Z" fill="#9a9aa2" stroke="#222" strokeWidth="4" />
            <path d="M 392 455 Q 395 352 490 350 Q 585 352 588 455 Q 550 402 490 402 Q 430 402 392 455 Z" fill="#1e1e22" />
            {/* Sobrancelhas tensas, nariz discreto e labios cerrados */}
            <path d="M 420 446 Q 440 440 460 446 M 520 446 Q 540 440 560 446" fill="none" stroke="#18181a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 490 465 L 484 504 L 496 506" fill="none" stroke="#45454c" strokeWidth="3" strokeLinecap="round" />
            <path d="M 465 535 Q 490 538 515 535" fill="none" stroke="#303036" strokeWidth="3.5" strokeLinecap="round" />

            {/* Olho direito fechado */}
            <path d="M 522 464 Q 545 472 568 464" fill="none" stroke="#18181a" strokeWidth="4" />
            {/* Olho esquerdo: tremendo ou com fresta de 2mm e pupila brilhando #FFFFFF */}
            {!olhoAberto ? (
              <path
                d={`M 416 ${464 + tremorPalpebra} Q 440 ${472 + tremorPalpebra} 464 ${464 + tremorPalpebra}`}
                fill="none"
                stroke="#18181a"
                strokeWidth="4"
              />
            ) : (
              <g>
                <ellipse cx="440" cy="464" rx="22" ry="6" fill="#121214" />
                <circle cx="440" cy="464" r="7" fill="#ffffff" opacity="0.45" />
                <circle cx="440" cy="464" r="3.5" fill="#ffffff" />
              </g>
            )}

            {/* #002 ameacador entrando da borda superior inclinado sobre o rosto */}
            <g transform={`translate(495, ${criaturaY}) scale(${criaturaEsc})`}>
              {/* Ombros largos curvados + garras finas nas bordas */}
              <path d="M -135 -220 Q -95 -65 -58 -12 Q 0 18 58 -12 Q 95 -65 135 -220 Z" fill="#050507" />
              <path d="M -92 -45 L -115 35 L -120 68 M 92 -45 L 115 35 L 120 68" stroke="#050507" strokeWidth="14" strokeLinecap="round" fill="none" />
              {/* Cranio alongado e estreito sem feicoes */}
              <ellipse cx="0" cy="38" rx="46" ry="68" fill="#050507" />
              {/* Dois pontos frios e estreitos de reflexo */}
              <circle cx="-16" cy="48" r="3.2" fill="#ffffff" />
              <circle cx="16" cy="48" r="3.2" fill="#ffffff" />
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

  // modo === 'forensic' (Foto de triagem 09:40 AM — com hemorragia subconjuntival simetrica)
  const flashDecay = interpolate(t, [0, 0.35], [0.85, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: '#0b0b0c', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <g transform={`translate(510, 382) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}>
          <rect x="0" y="0" width="1020" height="765" fill="#232528" />
          {/* Parede de interrogatorio e mesa */}
          <rect x="0" y="540" width="1020" height="225" fill="#32353a" />

          {/* Vitima sentada ilesa, acordada, tracos humanos mais simples */}
          <g transform="translate(510, 365)">
            <path d="M -125 195 Q -105 55 0 42 Q 105 55 125 195 Z" fill="#2d3239" stroke="#16181c" strokeWidth="3" />
            <rect x="-24" y="10" width="48" height="42" fill="#8e9299" />
            <path d="M -76 -68 Q -78 -155 0 -160 Q 78 -155 76 -68 Q 70 18 0 24 Q -70 18 -76 -68 Z" fill="#9ea3aa" stroke="#1c1e22" strokeWidth="3" />
            <path d="M -78 -88 Q -74 -172 0 -174 Q 74 -172 78 -88 Q 42 -128 0 -126 Q -42 -128 -78 -88 Z" fill="#181a1d" />

            {/* Olhos abertos sem piscar com leve hemorragia subconjuntival vermelha */}
            {[-28, 28].map((ox) => (
              <g key={ox} transform={`translate(${ox}, -76)`}>
                <ellipse cx="0" cy="0" rx="16" ry="11" fill="#eceef0" stroke="#181a1d" strokeWidth="2.5" />
                <path d="M -13 -2 L -8 0 M -12 3 L -7 1 M 13 -2 L 8 0 M 12 3 L 7 1" stroke="#b71c1c" strokeWidth="1.8" />
                <circle cx="0" cy="0" r="6" fill="#1b1e22" />
                <circle cx="-1.5" cy="-1.5" r="1.6" fill="#ffffff" />
              </g>
            ))}
            {/* Nariz discreto e boca neutra simples */}
            <path d="M 0 -64 L -4 -42 L 4 -40" fill="none" stroke="#4e5259" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-18" y1="-16" x2="18" y2="-16" stroke="#222529" strokeWidth="3" strokeLinecap="round" />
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
