import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Gravacao anexa #001-A em 4:3 com planos dinamicos: corredor interno apontado para porta de entrada com vidro fosco, morador hesitando, sombra alta no vidro e porta puxada com violencia.',
  segundos: 12,
  params: {
    tarja: 'ANEXO #001-A // GRAVAÇÃO RECUPERADA',
    passo_em: 4.0,
    sombra_vidro_em: 6.0,
    chave_em: 8.5,
    porta_abre_em: 10.0,
    neve_em: 10.5,
    planos: [['geral', 0], ['vidro', 5.5], ['fechadura', 8.0]],
  },
};

type Enquadramento = { x: number; y: number; esc: number; dx?: number; dy?: number; desc?: number };

const PLANOS: Record<string, Enquadramento> = {
  geral: { x: 510, y: 382, esc: 1.0, desc: 0.04 },
  vidro: { x: 510, y: 235, esc: 1.85, desc: 0.1 },
  fechadura: { x: 575, y: 420, esc: 2.0, dx: -15, desc: 0.12 },
  morador: { x: 380, y: 480, esc: 1.45, dx: 25, desc: 0.08 },
};

// params:
//   tarja             texto no topo esquerdo
//   passo_em          s em que o morador da um passo em direcao a porta (-1 = parado)
//   sombra_vidro_em   s em que a sombra alta encosta no vidro fosco do lado de fora
//   chave_em          s em que o morador estende a mao para girar a chave
//   porta_abre_em     s em que a porta e puxada com violencia para dentro
//   neve_em           s em que corta para chuvisco intenso de fita vazia
//   planos            cortes de camera: [["geral", 0], ["vidro", 4.5]]
export default function CenaAnexo001A({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #001-A // GRAVAÇÃO RECUPERADA');
  const passoEm = num(params, 'passo_em', -1);
  const sombraVidroEm = num(params, 'sombra_vidro_em', -1);
  const chaveEm = num(params, 'chave_em', -1);
  const portaAbreEm = num(params, 'porta_abre_em', -1);
  const neveEm = num(params, 'neve_em', -1);

  const planos = (Array.isArray(params.planos) ? params.planos : [['geral', 0]]) as [string, number][];
  let idxPlano = 0;
  for (let i = 0; i < planos.length; i++) {
    if (t >= planos[i][1]) idxPlano = i;
  }
  const [nomePlano, tIniPlano] = planos[idxPlano];
  const tFimPlano = idxPlano + 1 < planos.length ? planos[idxPlano + 1][1] : duracao / fps;
  const progPlano = interpolate(t, [tIniPlano, Math.max(tIniPlano + 0.1, tFimPlano)], [0, 1], CLAMP);
  const cfg = PLANOS[nomePlano] ?? PLANOS.geral;

  const camEsc = cfg.esc + (cfg.desc ?? 0.05) * progPlano;
  const camX = 510 - (cfg.x + (cfg.dx ?? 0) * progPlano) * camEsc;
  const camY = 382 - (cfg.y + (cfg.dy ?? 0) * progPlano) * camEsc;

  const deuPasso = passoEm >= 0 && t >= passoEm;
  const passoProg = deuPasso ? interpolate(t, [passoEm, passoEm + 1.0], [0, 1], CLAMP) : 0;
  const moradorEsc = 1 + passoProg * 0.1;
  const moradorX = 330 + passoProg * 30;

  const sombraNoVidro = sombraVidroEm >= 0 && t >= sombraVidroEm;
  const sombraOp = sombraNoVidro ? interpolate(t, [sombraVidroEm, sombraVidroEm + 1.5], [0, 0.94], CLAMP) : 0;

  const estendeuMao = chaveEm >= 0 && t >= chaveEm;
  const portaAberta = portaAbreEm >= 0 && t >= portaAbreEm;
  const aberturaProg = portaAberta ? interpolate(t, [portaAbreEm, portaAbreEm + 0.16], [0, 1], CLAMP) : 0;

  const emNeve = neveEm >= 0 && t >= neveEm;
  const tremor = portaAberta && !emNeve ? (random(`a1-tr-${frame}`) - 0.5) * 28 : 0;

  if (emNeve) {
    return (
      <AbsoluteFill style={{ background: '#0b0b0b' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 32 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`nv-h-${frame}-${i}`) * 22}
              fill="#e6e6e6"
              opacity={0.22 + random(`nv-o-${frame}-${i}`) * 0.45}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#14110c', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <radialGradient id="luz-comodo-atras" cx="35%" cy="95%" r="85%">
            <stop offset="0%" stopColor="#cfa459" stopOpacity="0.52" />
            <stop offset="60%" stopColor="#6b5228" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#120f0a" stopOpacity="0.06" />
          </radialGradient>
          <filter id="vidro-fosco-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>

        <g transform={`translate(${camX + tremor}, ${camY + tremor * 0.5}) scale(${camEsc})`}>
          <rect x="-200" y="-200" width="1420" height="1165" fill="#1c1711" />
          <polygon points="0,0 280,100 280,610 0,765" fill="#2e261b" stroke="#423627" strokeWidth={3} />
          <polygon points="1020,0 740,100 740,610 1020,765" fill="#261f16" stroke="#423627" strokeWidth={3} />
          <polygon points="0,765 280,610 740,610 1020,765" fill="#201a12" stroke="#382d20" strokeWidth={3} />
          <rect width="1020" height="765" fill="url(#luz-comodo-atras)" />

          <rect x="280" y="100" width="460" height="510" fill="#272017" stroke="#3d3224" strokeWidth={4} />
          <rect x="380" y="135" width="260" height="475" fill="#030303" stroke="#52412f" strokeWidth={10} />

          <g transform={`translate(380, 135) scale(${1 - aberturaProg * 0.72}, 1)`}>
            <rect x="0" y="0" width="260" height="475" fill="#423222" stroke="#614a34" strokeWidth={5} />
            <rect x="35" y="28" width="190" height="175" fill="#2a3442" stroke="#664f38" strokeWidth={5} />
            <rect x="38" y="31" width="184" height="169" fill="#9bb2ce" opacity={0.48 * (1 - sombraOp * 0.85)} />

            {sombraNoVidro && (
              <g opacity={sombraOp} filter="url(#vidro-fosco-blur)">
                {/* Cabeca alongada e pescoco torto em angulo antinatural */}
                <ellipse cx="144" cy="68" rx="26" ry="44" transform="rotate(18, 144, 68)" fill="#020202" />
                <path d="M 134 102 L 116 142" stroke="#020202" strokeWidth="22" strokeLinecap="round" />
                {/* Ombros assimetricos e corpo esguio/encurvado */}
                <path d="M 62 200 Q 75 130 118 136 Q 168 122 186 200 Z" fill="#020202" />
                {/* Bracos e dedos longos demais encostados tortos no vidro */}
                <path d="M 76 155 L 44 105 L 54 62" stroke="#020202" strokeWidth="12" fill="none" strokeLinecap="round" />
                <path d="M 168 152 L 204 118 L 194 75" stroke="#020202" strokeWidth="11" fill="none" strokeLinecap="round" />
              </g>
            )}

            <rect x="224" y="245" width="20" height="54" rx="4" fill="#c9ac6b" stroke="#4a3c1f" strokeWidth={2} />
            <circle cx="234" cy="278" r="8" fill="#ebd08a" />
          </g>

          <polygon
            points={`${moradorX - 28},720 ${moradorX + 28},720 530,540 460,540`}
            fill="#070604"
            opacity={0.62}
          />

          <g transform={`translate(${moradorX}, 720) scale(${moradorEsc})`}>
            <line x1="-14" y1="0" x2="-12" y2="-135" stroke="#110e0b" strokeWidth={22} strokeLinecap="round" />
            <line x1="14" y1="0" x2="12" y2="-135" stroke="#110e0b" strokeWidth={22} strokeLinecap="round" />
            <path d="M -34 -128 L -40 -265 Q 0 -282 40 -265 L 34 -128 Z" fill="#262019" stroke="#4a3c2f" strokeWidth={3} />
            <circle cx="0" cy="-302" r="28" fill="#2c241c" stroke="#4a3c2f" strokeWidth={3} />
            {estendeuMao && (
              <path d="M 38 -250 L 110 -268 L 165 -290" fill="none" stroke="#262019" strokeWidth={14} strokeLinecap="round" />
            )}
          </g>
        </g>

        {/* Tarja fixa bem legivel no topo esquerdo */}
        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="760" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="26" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
