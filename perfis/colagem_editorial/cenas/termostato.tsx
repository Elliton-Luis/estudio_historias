// params:
//   chapeu="UM TERMOSTATO": título de seção no topo esquerdo
//   rotulo_termometro="PREÇOS": rótulo vertical ao lado do tubo
//   palavra_destaque="Selic": palavra em serif abaixo do mostrador
//   carimbo="AUMENTA": texto do carimbo vermelho de impacto
//   legenda_tira="": frases opcionais separadas por ; para vídeo sem narração
//   destaque_tira="": palavras para colorir na tira de papel
import { useMemo } from 'react';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, type ExemploCena, type PropsCena } from '../../_base/params.ts';
import {
  COR_COLAGEM as COR,
  CarimboColagem,
  ESTILO_SERIF,
  ESTILO_TITULO,
  MesaColagem,
  power2In,
  power3InOut,
  power3Out,
  power4In,
  prog,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: ExemploCena = {
  descricao:
    'Metafora em colagem de papel: termometro de pressao/precos subindo, mostrador girando da zona verde para a vermelha e carimbo de borracha.',
  segundos: 7.34,
  params: {
    chapeu: 'UM TERMOSTATO',
    rotulo_termometro: 'PREÇOS',
    palavra_destaque: 'Selic',
    carimbo: 'AUMENTA',
  },
};

function caminhoDiscoRecortado(cx: number, cy: number, raio: number, passos: number, desvio: number, semente: string): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < passos; i++) {
    const a = (i / passos) * Math.PI * 2;
    const n1 = (random(`${semente}-a-${i}`) - 0.5) * 2;
    const n2 = (random(`${semente}-b-${Math.floor(i / 2)}`) - 0.5) * 2;
    const r = raio + (n1 * 0.45 + n2 * 0.55) * desvio;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ') + ' Z';
}

function caminhoCapsulaRecortada(x: number, y: number, largura: number, altura: number, desvio: number, semente: string): string {
  const r = largura / 2;
  const cx = x + r;
  const cyTopo = y + r;
  const cyBase = y + altura - r;
  const pts: [number, number][] = [];
  const jitter = (idx: number, nx: number, ny: number, bx: number, by: number): [number, number] => {
    const d = ((random(`${semente}-1-${idx}`) - 0.5) + (random(`${semente}-2-${Math.floor(idx / 2)}`) - 0.5)) * desvio;
    return [bx + nx * d, by + ny * d];
  };
  let k = 0;
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    pts.push(jitter(k++, Math.cos(a), Math.sin(a), cx + Math.cos(a) * r, cyTopo + Math.sin(a) * r));
  }
  for (let i = 1; i < 24; i++) pts.push(jitter(k++, 1, 0, x + largura, cyTopo + (i / 24) * (cyBase - cyTopo)));
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    pts.push(jitter(k++, Math.cos(a), Math.sin(a), cx + Math.cos(a) * r, cyBase + Math.sin(a) * r));
  }
  for (let i = 1; i < 24; i++) pts.push(jitter(k++, -1, 0, x, cyBase - (i / 24) * (cyBase - cyTopo)));
  return pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' ') + ' Z';
}

function arcoMostrador(cx: number, cy: number, raio: number, deGraus: number, ateGraus: number): string {
  const ponto = (g: number) => {
    const rad = (g * Math.PI) / 180;
    return [cx + raio * Math.sin(rad), cy - raio * Math.cos(rad)] as const;
  };
  const [x0, y0] = ponto(deGraus);
  const [x1, y1] = ponto(ateGraus);
  const arcoGrande = Math.abs(ateGraus - deGraus) > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${raio} ${raio} 0 ${arcoGrande} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export default function CenaTermostato({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(4.5, duracao / fps);
  const { texClaro } = useTexturasColagem();

  const chapeu = txt(params, 'chapeu', 'UM TERMOSTATO');
  const rotuloTermometro = txt(params, 'rotulo_termometro', 'PREÇOS');
  const palavraDestaque = txt(params, 'palavra_destaque', 'Selic');
  const textoCarimbo = txt(params, 'carimbo', 'AUMENTA');

  const pathTubo = useMemo(() => caminhoCapsulaRecortada(75, 0, 90, 800, 1.4, 'tubo-c04'), []);
  const pathBulbo = useMemo(() => caminhoDiscoRecortado(120, 830, 90, 56, 1.3, 'bulbo-c04'), []);
  const pathDisco = useMemo(() => caminhoDiscoRecortado(210, 210, 200, 72, 1.8, 'disco-c04'), []);
  const arcoFrio = useMemo(() => arcoMostrador(210, 210, 160, -120, -40), []);
  const arcoQuente = useMemo(() => arcoMostrador(210, 210, 160, 40, 120), []);

  // Tempos proporcionais a duracao (mantendo os tempos exatos de 7.34s quando duracao ~7.34s)
  const k = Math.min(1, durS / 7.34);
  const pChapeu = power3Out(prog(t, 0.92 * k, 0.6));
  const opChapeu = t < 0.92 * k ? 0 : power3Out(prog(t, 0.92 * k, 0.32));
  const pTermo = power3Out(prog(t, 0.93 * k, 0.6));
  const opTermo = t < 0.93 * k ? 0 : power3Out(prog(t, 0.93 * k, 0.14));
  const pMostrador = power3Out(prog(t, 1.62 * k, 0.6));
  const opMostrador = t < 1.62 * k ? 0 : power3Out(prog(t, 1.62 * k, 0.18));
  const pSelic = power3Out(prog(t, 1.99 * k, 0.6));
  const opSelic = t < 1.99 * k ? 0 : power3Out(prog(t, 1.99 * k, 0.22));
  const pMercurio = power2In(prog(t, 2.76 * k, 1.44 * k));
  const alturaMercurio = 720 * (0.18 + 0.82 * pMercurio);
  const yMercurio = 80 + (720 - alturaMercurio);
  const pAgulha = power3InOut(prog(t, 4.82 * k, 0.62 * k));
  const anguloAgulha = -70 + 128 * pAgulha;
  const tCarimbo = 5.68 * k;
  const pCarimbo = power4In(prog(t, tCarimbo, 0.2));

  return (
    <MesaColagem
      entrada="direita"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira="vermelho"
      semente="termostato"
    >
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 230,
          ...ESTILO_TITULO,
          fontSize: 56,
          lineHeight: 1.02,
          letterSpacing: '3px',
          textTransform: 'uppercase',
          color: COR.tinta,
          opacity: opChapeu,
          transformOrigin: 'left top',
          transform: `rotate(${(-1 + 2.2 * (1 - pChapeu)).toFixed(3)}deg) scale(${(1.04 - 0.04 * pChapeu).toFixed(4)})`,
        }}
      >
        {chapeu}
      </div>

      {/* Termometro */}
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 360,
          width: 240,
          height: 960,
          opacity: opTermo,
          transformOrigin: '120px 480px',
          transform: `translateX(${(-180 * (1 - pTermo)).toFixed(2)}px) rotate(${(-3 * (1 - pTermo)).toFixed(3)}deg)`,
        }}
      >
        <svg width={240} height={960} viewBox="0 0 240 960" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          <defs>
            {texClaro && (
              <pattern id="pat-termo-claro" patternUnits="userSpaceOnUse" width={540} height={540}>
                <image href={texClaro} x={0} y={0} width={540} height={540} />
              </pattern>
            )}
            <filter id="sombra-termo" x="-25%" y="-15%" width="150%" height="135%">
              <feDropShadow dx="0" dy="5" stdDeviation="3" floodColor={COR.tinta} floodOpacity="0.22" />
              <feDropShadow dx="0" dy="1" stdDeviation="0.6" floodColor={COR.tinta} floodOpacity="0.18" />
            </filter>
          </defs>
          <path d={pathTubo} fill={texClaro ? 'url(#pat-termo-claro)' : COR.papelClaro} filter="url(#sombra-termo)" />
          <path d={pathBulbo} fill={COR.vermelho} filter="url(#sombra-termo)" />
          <rect x={100} y={yMercurio} width={40} height={alturaMercurio} rx={20} ry={20} fill={COR.vermelho} />
        </svg>

        <div
          style={{
            position: 'absolute',
            left: 190,
            top: 40,
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            ...ESTILO_TITULO,
            fontSize: 46,
            lineHeight: 1,
            letterSpacing: '6px',
            textTransform: 'uppercase',
            color: COR.tinta,
          }}
        >
          {rotuloTermometro}
        </div>
      </div>

      {/* Mostrador */}
      <div
        style={{
          position: 'absolute',
          left: 470,
          top: 430,
          width: 420,
          height: 420,
          opacity: opMostrador,
          transformOrigin: '210px 210px',
          transform: `translateY(${(-90 * (1 - pMostrador)).toFixed(2)}px) rotate(${(4 * (1 - pMostrador)).toFixed(3)}deg)`,
        }}
      >
        <svg width={420} height={420} viewBox="0 0 420 420" style={{ overflow: 'visible' }}>
          <defs>
            {texClaro && (
              <pattern id="pat-disco-claro" patternUnits="userSpaceOnUse" patternTransform="translate(110 70)" width={540} height={540}>
                <image href={texClaro} x={0} y={0} width={540} height={540} />
              </pattern>
            )}
            <filter id="sombra-disco" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="5" stdDeviation="3" floodColor={COR.tinta} floodOpacity="0.22" />
              <feDropShadow dx="0" dy="1" stdDeviation="0.6" floodColor={COR.tinta} floodOpacity="0.18" />
            </filter>
          </defs>
          <path d={pathDisco} fill={texClaro ? 'url(#pat-disco-claro)' : COR.papelClaro} filter="url(#sombra-disco)" />
          <path d={arcoFrio} fill="none" stroke={COR.verde} strokeWidth={14} opacity={0.85} />
          <path d={arcoQuente} fill="none" stroke={COR.vermelho} strokeWidth={14} opacity={0.9} />
          {Array.from({ length: 11 }, (_, i) => {
            const rad = ((-120 + i * 24) * Math.PI) / 180;
            const rExt = i === 0 || i === 5 || i === 10 ? 192 : 182;
            return (
              <line
                key={i}
                x1={210 + 168 * Math.sin(rad)}
                y1={210 - 168 * Math.cos(rad)}
                x2={210 + rExt * Math.sin(rad)}
                y2={210 - rExt * Math.cos(rad)}
                stroke={COR.tinta}
                strokeWidth={6}
                strokeLinecap="round"
              />
            );
          })}
          <g transform={`rotate(${anguloAgulha.toFixed(3)} 210 210)`}>
            <rect x={206} y={50} width={8} height={160} rx={4} ry={4} fill={COR.tinta} />
          </g>
          <circle cx={210} cy={210} r={24} fill={COR.tinta} />
        </svg>
      </div>

      {/* Palavra de destaque em serif */}
      <div
        style={{
          position: 'absolute',
          left: 560,
          top: 880,
          ...ESTILO_SERIF,
          fontSize: 100,
          lineHeight: 1.0,
          color: COR.tinta,
          opacity: opSelic,
          transform: `translateY(${(-40 * (1 - pSelic)).toFixed(2)}px)`,
        }}
      >
        {palavraDestaque}
      </div>

      {/* Carimbo */}
      {t >= tCarimbo && (
        <div
          style={{
            position: 'absolute',
            left: 470,
            top: 1040,
            opacity: 0.9 * pCarimbo,
            transformOrigin: 'center center',
            transform: `rotate(${(-7 + 6 * (1 - pCarimbo)).toFixed(3)}deg) scale(${(1.7 - 0.7 * pCarimbo).toFixed(4)})`,
          }}
        >
          <CarimboColagem texto={textoCarimbo} cor={COR.vermelho} idFiltro="termo" />
        </div>
      )}
    </MesaColagem>
  );
}
