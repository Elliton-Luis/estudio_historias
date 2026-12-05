import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'CFTV de IML/Necroterio em 4:3 (P&B): quadrupede grafico e fluido com espinha saliente, engolindo o corpo como uma cobra com mandibula deslocada, pinca caindo e confronto final.',
  segundos: 15,
  params: {
    tarja: 'ANEXO #003-A // CFTV IML REGIONAL — 02:41 AM',
    fase: 'gaveta',
    gaveta_em: 0.5,
    pinca_em: 6.2,
    olha_em: 6.8,
    mandibula_em: 7.8,
    neve_em: 8.6,
  },
};

// params:
//   tarja           texto no canto superior esquerdo
//   fase            "entrada" (caminha fluido pelo piso) | "gaveta" (engole corpo como cobra, pinca cai, vira com mandibula aberta)
//   entra_em        s em que #003 desliza para dentro (fase entrada)
//   gaveta_em       s em que a gaveta 04 desliza aberta (fase gaveta)
//   pinca_em        s em que a pinca cirurgica escorrega da borda da mesa de inox e cai no chao
//   olha_em         s em que o funcionario levanta a cabeca por reflexo e encara a criatura
//   mandibula_em    s em que a mandibula do #003 se desloca em direcao a mesa
//   neve_em         s em que a fita estoura em interferencia magnetica pesada
export default function CenaAnexo003A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #003-A // CFTV IML REGIONAL — 02:41 AM');
  const fase = txt(params, 'fase', 'entrada');
  const entraEm = num(params, 'entra_em', 1.8);
  const gavetaEm = num(params, 'gaveta_em', 0.5);
  const pincaEm = num(params, 'pinca_em', 6.2);
  const olhaEm = num(params, 'olha_em', 6.8);
  const mandibulaEm = num(params, 'mandibula_em', 7.8);
  const neveEm = num(params, 'neve_em', 8.6);

  const emNeve = neveEm >= 0 && t >= neveEm;
  if (emNeve) {
    return (
      <AbsoluteFill style={{ background: '#090909' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 38 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a3-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a3-nv-h-${frame}-${i}`) * 24}
              fill="#e8e8e8"
              opacity={0.22 + random(`a3-nv-o-${frame}-${i}`) * 0.5}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const pisca = random(`iml-luz-${Math.floor(frame / 4)}`) < 0.14 ? 0.52 : 0.94;
  const gavetaAberta = fase === 'gaveta' && t >= gavetaEm ? interpolate(t, [gavetaEm, gavetaEm + 1.2], [0, 1], CLAMP) : 0;

  const pincaCaiu = fase === 'gaveta' && pincaEm >= 0 && t >= pincaEm;
  const pincaY = pincaCaiu ? interpolate(t, [pincaEm, pincaEm + 0.3], [455, 695], CLAMP) : 455;
  const pincaRot = pincaCaiu ? interpolate(t, [pincaEm, pincaEm + 0.3], [0, 75], CLAMP) : 0;

  const olhouParaCriatura = fase === 'gaveta' && olhaEm >= 0 && t >= olhaEm;
  const mandibulaAberta = fase === 'gaveta' && mandibulaEm >= 0 && t >= mandibulaEm;

  // Movimento fluido e articulacao dos membros
  let cx = 500;
  let cy = 440;
  let cEsc = 1.0;
  let cVisivel = false;
  let passo1 = 0;
  let passo2 = 0;
  let viraParaMesa = false;
  let engolindoProg = 0; // 0..1 quanto do cadaver ja foi engolido como cobra
  let aberturaMandibula = 0; // 0..1 abertura da mandibula deslocada

  if (fase === 'entrada') {
    if (t >= entraEm) {
      cVisivel = true;
      const p = interpolate(t, [entraEm, entraEm + 5.8], [0, 1], CLAMP);
      cx = p < 0.55 ? interpolate(p, [0, 0.55], [680, 560]) : interpolate(p, [0.55, 1], [560, 340]);
      cy = p < 0.55 ? interpolate(p, [0, 0.55], [440, 540]) : interpolate(p, [0.55, 1], [540, 480]);
      cEsc = p < 0.55 ? interpolate(p, [0, 0.55], [0.68, 1.08]) : 1.02;
      passo1 = Math.sin(t * 7.5);
      passo2 = Math.cos(t * 7.5);
    }
  } else {
    cVisivel = true;
    if (!olhouParaCriatura) {
      // Sobe na bandeja da gaveta 04 e engole o corpo como uma cobra (movimentos peristalticos)
      engolindoProg = interpolate(t, [gavetaEm + 0.8, pincaEm - 0.3], [0, 0.85], CLAMP);
      const espasmo = Math.sin(t * 5.2) * 8;
      cx = 365 - engolindoProg * 28 + espasmo * 0.4;
      cy = 442 + Math.sin(t * 2.6) * 4;
      aberturaMandibula = 0.72 + Math.sin(t * 5.2) * 0.14;
      passo1 = Math.sin(t * 3.0) * 0.25;
      passo2 = -passo1;
    } else {
      viraParaMesa = true;
      const pAvanco = mandibulaAberta ? interpolate(t, [mandibulaEm, mandibulaEm + 0.55], [0, 1], CLAMP) : 0;
      cx = interpolate(pAvanco, [0, 1], [375, 580]);
      cy = interpolate(pAvanco, [0, 1], [460, 490]);
      cEsc = interpolate(pAvanco, [0, 1], [1.05, 1.45]);
      aberturaMandibula = mandibulaAberta ? interpolate(t, [mandibulaEm, mandibulaEm + 0.35], [0.25, 1.15], CLAMP) : 0.25;
      passo1 = Math.sin(t * 14) * pAvanco;
      passo2 = Math.cos(t * 14) * pAvanco;
    }
  }

  // Onda na garganta quando engole como cobra
  const inchacoGarganta = fase === 'gaveta' && !olhouParaCriatura ? 14 + Math.sin(t * 5.2 - 1.0) * 8 : 0;

  return (
    <AbsoluteFill style={{ background: '#090909', overflow: 'hidden', filter: 'grayscale(100%) contrast(1.22)' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <filter id="vhs-suave" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="1.1" />
          </filter>
        </defs>

        <g opacity={pisca}>
          <rect width="1020" height="765" fill="#181818" />
          <polygon points="0,0 320,120 320,560 0,765" fill="#242424" stroke="#3d3d3d" strokeWidth={3} />
          <rect x="320" y="120" width="440" height="440" fill="#1f1f1f" stroke="#363636" strokeWidth={3} />
          <polygon points="1020,0 760,120 760,560 1020,765" fill="#212121" stroke="#383838" strokeWidth={3} />
          <polygon points="0,765 320,560 760,560 1020,765" fill="#1c1c1c" stroke="#343434" strokeWidth={2} />
          <line x1="220" y1="765" x2="410" y2="560" stroke="#2d2d2d" strokeWidth={2} />
          <line x1="510" y1="765" x2="540" y2="560" stroke="#2d2d2d" strokeWidth={2} />
          <line x1="800" y1="765" x2="670" y2="560" stroke="#2d2d2d" strokeWidth={2} />

          {/* Porta dupla ao fundo */}
          <g transform="translate(450, 210)">
            <rect x="0" y="0" width="180" height="350" fill="#141414" stroke="#444" strokeWidth={5} />
            <line x1="90" y1="0" x2="90" y2="350" stroke="#383838" strokeWidth={4} />
            <rect x="22" y="32" width="46" height="90" fill="#282828" stroke="#555" strokeWidth={2} />
            <rect x="112" y="32" width="46" height="90" fill="#282828" stroke="#555" strokeWidth={2} />
          </g>

          <rect x="665" y="475" width="75" height="65" fill="#080808" stroke="#3d3d3d" strokeWidth={3} />

          {/* Parede de gavetas numeradas */}
          <g transform="translate(35, 210)">
            {[0, 1, 2].map((row) =>
              [0, 1].map((col) => {
                const numGav = row * 2 + col + 1;
                return (
                  <g key={numGav} transform={`translate(${col * 118}, ${row * 102})`}>
                    <rect x="0" y="0" width="108" height="90" fill="#2a2a2a" stroke="#525252" strokeWidth={3} />
                    <rect x="38" y="36" width="32" height="12" fill="#464646" />
                    <text x="14" y="24" fill="#d0d0d0" fontSize="16" fontFamily="monospace" fontWeight="bold">
                      0{numGav}
                    </text>
                  </g>
                );
              }),
            )}

            {/* Gaveta 04 + cadaver sendo engolido progressivamente para dentro da boca */}
            {gavetaAberta > 0 && (
              <g transform={`translate(${118 + gavetaAberta * 95}, ${102 + gavetaAberta * 35})`}>
                <polygon points="0,0 160,25 160,78 0,58" fill="#3d3d3d" stroke="#757575" strokeWidth={3} />
                {/* Corpo sob lencol branco encurtando conforme e puxado para a boca */}
                <g transform={`scale(${1 - engolindoProg * 0.65}, 1)`}>
                  <path d="M 12 18 Q 75 -14 140 20 L 140 50 L 12 36 Z" fill="#e2e2e2" stroke="#777" strokeWidth={2} />
                  {/* Dobra/mancha escura */}
                  <path d="M 35 22 Q 70 12 105 26" fill="none" stroke="#8a8a8a" strokeWidth={3} />
                </g>
              </g>
            )}
          </g>

          {/* ESPECIME #003: anatomia grafica, pele umida, espinha saliente, marcha fluida e mandibula de cobra */}
          {cVisivel && (
            <g transform={`translate(${cx}, ${cy}) scale(${cEsc})`} filter="url(#vhs-suave)">
              {/* Pernas traseiras (mais escuras/atras) com articulacao invertida */}
              <path
                d={`M 36 -25 L ${58 + passo2 * 22} 14 L ${40 + passo2 * 26} 68`}
                fill="none"
                stroke="#666666"
                strokeWidth={11}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M -28 -25 L ${-48 - passo2 * 22} 14 L ${-34 - passo2 * 26} 68`}
                fill="none"
                stroke="#666666"
                strokeWidth={11}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Tronco esqualido palido e umido + garganta distendida ao engolir */}
              <path
                d={`M -54 -36 Q -15 ${-64 - inchacoGarganta * 0.4} 48 -38 Q 62 -16 36 -8 Q -15 ${-4 + inchacoGarganta * 0.7} -48 -14 Z`}
                fill="#9e9e9e"
                stroke="#222222"
                strokeWidth={3}
              />
              {/* Brilho umido e vertebras salientes nas costas */}
              {[-34, -20, -6, 8, 22, 34].map((vx, i) => (
                <ellipse key={i} cx={vx} cy={-48 - Math.sin((vx + 40) * 0.04) * 8} rx={4} ry={7} fill="#d4d4d4" stroke="#333" strokeWidth={1.5} />
              ))}
              {/* Costelas graficas */}
              {[-28, -14, 0, 14, 28].map((rx, i) => (
                <path key={i} d={`M ${rx} -42 Q ${rx - 4} -22 ${rx + 2} -12`} fill="none" stroke="#3d3d3d" strokeWidth={2.5} />
              ))}

              {/* Pernas dianteiras/proximas com articulacao invertida e dedos longos */}
              <path
                d={`M -38 -24 L ${-64 + passo1 * 24} 16 L ${-42 + passo1 * 28} 72`}
                fill="none"
                stroke="#b0b0b0"
                strokeWidth={12}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M 42 -24 L ${66 - passo1 * 24} 16 L ${48 - passo1 * 28} 72`}
                fill="none"
                stroke="#b0b0b0"
                strokeWidth={12}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Cabeca com mandibula articulada que desloca como cobra */}
              <g transform={`translate(${viraParaMesa ? 62 : -62}, -36) scale(${viraParaMesa ? -1 : 1}, 1)`}>
                {/* Cranio superior */}
                <path d="M 14 -16 Q -28 -36 -56 -12 Q -42 2 14 -2 Z" fill="#b8b8b8" stroke="#222" strokeWidth={2.5} />
                {/* Cavidade bucal escura e tendoes esticados */}
                {aberturaMandibula > 0.1 && (
                  <g>
                    <polygon
                      points={`8,-4 -54,-10 ${-48 + aberturaMandibula * 8},${16 + aberturaMandibula * 42} 10,8`}
                      fill="#050505"
                    />
                    {/* Fios de saliva / tendoes esticados */}
                    <line x1="-22" y1="-6" x2="-20" y2={14 + aberturaMandibula * 32} stroke="#888" strokeWidth={1.5} opacity={0.7} />
                    <line x1="-38" y1="-8" x2="-36" y2={12 + aberturaMandibula * 34} stroke="#888" strokeWidth={1.5} opacity={0.7} />
                    {/* Dentes irregulares superiores e inferiores */}
                    <path d="M -46 -8 L -40 4 L -32 -7 L -24 5 L -16 -6" fill="none" stroke="#e5e5e5" strokeWidth={2.5} />
                  </g>
                )}
                {/* Mandibula inferior deslocada em angulo antinatural */}
                <g transform={`rotate(${-aberturaMandibula * 58}, 10, 4)`}>
                  <path d="M 12 0 L -50 6 Q -44 18 10 12 Z" fill="#9e9e9e" stroke="#222" strokeWidth={2.5} />
                  <path d="M -44 4 L -38 -6 L -30 4 L -22 -5 L -14 4" fill="none" stroke="#e5e5e5" strokeWidth={2.2} />
                </g>
                {/* Olho pequeno fundo palido */}
                <circle cx="-26" cy="-18" r="4" fill="#111" />
                <circle cx="-26" cy="-18" r="1.5" fill="#e0e0e0" />
              </g>
            </g>
          )}

          {/* Funcionario agachado atras da mesa de inox */}
          <g>
            <g transform="translate(865, 650)">
              <path d="M -45 60 Q -50 -20 -15 -50 Q 25 -60 45 60 Z" fill="#2c2c2c" stroke="#4a4a4a" strokeWidth={2} />
              <circle cx="-12" cy={olhouParaCriatura ? -88 : -68} r="28" fill="#525252" stroke="#181818" strokeWidth={2} />
              <rect x="-32" y={olhouParaCriatura ? -78 : -58} width="24" height="20" rx="4" fill="#707070" />
            </g>

            <polygon points="690,460 990,460 1015,510 715,510" fill="#5a5a5a" stroke="#8c8c8c" strokeWidth={3} />
            <rect x="715" y="510" width="20" height="220" fill="#3a3a3a" />
            <rect x="965" y="510" width="20" height="220" fill="#3a3a3a" />

            <g transform={`translate(730, ${pincaY}) rotate(${pincaRot})`}>
              <line x1="0" y1="0" x2="36" y2="8" stroke="#dcdcdc" strokeWidth={4} strokeLinecap="round" />
            </g>
          </g>
        </g>

        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="760" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="24" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
