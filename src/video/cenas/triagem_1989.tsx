import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, lista, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { EcoBusto } from '../componentes/eco.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Fita de treinamento auditivo de 1989: cartao de titulo institucional, diagrama de telefone antigo em tracos brancos, osciloscopio com topicos, chamada interceptada serrilhada, fotografia granulada de "O Eco" na janela e tela final.',
  segundos: 6,
  params: {
    modo: 'manual',
    topicos_em: [0.5, 2.0, 3.5],
  },
};

// Gera caminho SVG de onda sonora no osciloscopio (suave ou serrilhada/violenta)
function caminhoOnda(
  frame: number,
  yCentro: number,
  amp: number,
  serrilhada: boolean,
  intensidade: number,
): string {
  const x0 = 96;
  const x1 = 984;
  const passos = serrilhada ? 110 : 88;
  const pts: string[] = [];

  for (let i = 0; i <= passos; i++) {
    const u = i / passos;
    const x = x0 + (x1 - x0) * u;
    const janela = Math.sin(Math.PI * u) ** 0.7;

    let v = 0;
    if (!serrilhada) {
      // onda branca pulsando suavemente, cadencia artificialmente regular
      const pulso = 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.085));
      v =
        (Math.sin(u * Math.PI * 10 - frame * 0.22) * 0.65 +
          Math.sin(u * Math.PI * 22 + frame * 0.14) * 0.35) *
        pulso;
    } else {
      // onda toda serrilhada, irregular e tremendo violentamente
      const dente = ((i % 2 === 0 ? 1 : -1) * (0.35 + 0.65 * random(`osc-${frame}-${i}`)));
      const pico = random(`osc-p-${frame}-${Math.floor(i / 4)}`) > 0.72 ? 1.55 : 0.85;
      const tremor = Math.sin(u * Math.PI * 36 + frame * 0.9) * 0.4;
      v = (dente * pico + tremor) * (0.7 + 0.55 * intensidade);
    }

    const y = yCentro + v * amp * janela;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

// Moldura classica de slide de apresentacao de 1989 (fundo cinza-chumbo calibrado para sobreviver ao filtro analogico)
const MolduraSlide: React.FC<{ rodape?: string; children: React.ReactNode }> = ({ rodape, children }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="#62666a" />
    {/* borda branca fina dupla */}
    <rect x={74} y={118} width={932} height={1684} fill="none" stroke="#f4f4f4" strokeWidth={4} />
    <rect x={88} y={132} width={904} height={1656} fill="none" stroke="#dcdcdc" strokeWidth={1.5} opacity={0.75} />
    {children}
    {rodape && (
      <text
        x={540}
        y={1756}
        textAnchor="middle"
        fontFamily='"DejaVu Sans Mono", monospace'
        fontSize={24}
        fill="#efefef"
        letterSpacing="0.14em"
        opacity={0.85}
      >
        {rodape}
      </text>
    )}
  </g>
);

// Diagrama geometrico simples de telefone antigo em tracos brancos
const DiagramaTelefone: React.FC<{ frame: number }> = ({ frame }) => {
  const pulso = (frame * 6) % 340;
  const pisca = Math.floor(frame / 18) % 2 === 0;
  return (
    <MolduraSlide rodape="FITA DE TREINAMENTO Nº 09 · SLIDE 02">
      {/* grade tecnica sutil */}
      {Array.from({ length: 10 }, (_, i) => (
        <line key={`v${i}`} x1={140 + i * 88} y1={220} x2={140 + i * 88} y2={1320} stroke="#ffffff" strokeWidth={1} opacity={0.07} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <line key={`h${i}`} x1={120} y1={220 + i * 95} x2={960} y2={220 + i * 95} stroke="#ffffff" strokeWidth={1} opacity={0.07} />
      ))}

      <text x={540} y={248} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={36} fill="#f4f4f4" letterSpacing="0.1em">
        FIG. 01 — TERMINAL DE LINHA
      </text>
      <line x1={190} y1={278} x2={890} y2={278} stroke="#e6e6e6" strokeWidth={2} opacity={0.7} />

      {/* Telefone antigo de disco em tracos brancos */}
      <g transform="translate(540 760)" stroke="#f6f6f6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* monofone sobre o gancho */}
        <path d="M -235 -175 Q 0 -265 235 -175" strokeWidth={10} />
        <path d="M -255 -150 Q -270 -105 -220 -82 L -155 -108 Q -150 -145 -185 -168 Z" strokeWidth={8} fill="#62666a" />
        <path d="M 255 -150 Q 270 -105 220 -82 L 155 -108 Q 150 -145 185 -168 Z" strokeWidth={8} fill="#62666a" />
        {/* ganchos */}
        <line x1={-105} y1={-135} x2={-105} y2={-62} strokeWidth={7} />
        <line x1={105} y1={-135} x2={105} y2={-62} strokeWidth={7} />
        {/* corpo trapezoidal do aparelho */}
        <path d="M -155 -62 L 155 -62 L 225 180 L -225 180 Z" strokeWidth={9} />
        <rect x={-235} y={180} width={470} height={36} rx={8} strokeWidth={8} />
        {/* disco giratorio com 10 furos */}
        <circle cx={0} cy={62} r={92} strokeWidth={7} />
        <circle cx={0} cy={62} r={34} strokeWidth={4} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (-65 + i * 26) * (Math.PI / 180);
          return <circle key={i} cx={Math.cos(a) * 65} cy={62 + Math.sin(a) * 65} r={10} strokeWidth={4} />;
        })}
        {/* fio espiralado saindo a esquerda ate a caixa de linha */}
        <path d="M -225 140 Q -285 155 -270 205 Q -255 255 -305 275 Q -335 290 -305 335 L -305 405 L 280 405" strokeWidth={5} />
        {/* sinal percorrendo a linha desativada */}
        <circle cx={-305 + pulso * 1.7} cy={405} r={10} fill="#ffffff" stroke="none" opacity={pisca ? 0.95 : 0.45} />
      </g>

      {/* anotacoes tecnicas abaixo do diagrama (acima da area de legenda) */}
      <g fontFamily='"DejaVu Sans Mono", monospace' fill="#f4f4f4" fontSize={28}>
        <rect x={160} y={1088} width={760} height={152} fill="#4a4e52" stroke="#f0f0f0" strokeWidth={3} />
        <text x={540} y={1148} textAnchor="middle" fontWeight="bold" letterSpacing="0.08em">
          ORIGEM: LINHAS DESATIVADAS
        </text>
        <text x={540} y={1202} textAnchor="middle" fontSize={25} opacity={0.86}>
          PROTOCOLO DE TRIAGEM · TURNO NOTURNO
        </text>
      </g>
    </MolduraSlide>
  );
};

// params:
//   modo            "titulo" | "telefone" | "manual" | "interceptado" | "foto_eco" | "fim"
//   aparece_em      s em que o cartao de titulo surge da tela preta (modo titulo, padrao 0.9)
//   topicos_em      [t1, t2, t3] s em que surgem os 3 topicos (modo manual)
//   ciclo_em        s em que a chamada 442 entra em loop/falha grave (modo interceptado)
//   desencaixa_em   s em que o maxilar de "O Eco" comeca a desencaixar (modo foto_eco)
//   estatica_em     s em que a estatica sobe por 2s (modo foto_eco; -1 = nunca)
//   corte_em        s em que corta abruptamente para preto total (-1 = nunca)
//   brilho          compensacao de brilho contra o filtro analogico (padrao 1.25)
export default function CenaTriagem1989({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;

  const modo = txt(params, 'modo', 'titulo');
  const apareceEm = num(params, 'aparece_em', 0.9);
  const topicosEm = lista(params, 'topicos_em', [1.5, 5.5, 9.5]);
  const cicloEm = num(params, 'ciclo_em', 10);
  const desencaixaEm = num(params, 'desencaixa_em', 1.2);
  const estaticaEm = num(params, 'estatica_em', -1);
  const corteEm = num(params, 'corte_em', -1);
  const brilho = num(params, 'brilho', 1.25);

  if (corteEm >= 0 && s >= corteEm) {
    return <AbsoluteFill style={{ background: '#000' }} />;
  }

  const neve = estaticaEm >= 0 && s >= estaticaEm ? interpolate(s, [estaticaEm, estaticaEm + 2.0], [0.15, 1], CLAMP) : 0;
  const neveId = `tr-neve-${frame}`;
  const graoFotoId = `tr-foto-${frame % 29}`;

  let conteudo: React.ReactNode = null;

  if (modo === 'titulo') {
    const visivel = s >= apareceEm;
    conteudo = visivel ? (
      <MolduraSlide rodape="USO INTERNO · DISTRIBUIÇÃO RESTRITA">
        {/* icone geometrico de antena/ondas no topo */}
        <g transform="translate(540 430)" stroke="#f2f2f2" strokeWidth={5} fill="none">
          <circle cx={0} cy={0} r={14} fill="#f2f2f2" />
          <path d="M -52 -36 A 64 64 0 0 0 -52 36 M 52 -36 A 64 64 0 0 1 52 36" />
          <path d="M -92 -62 A 112 112 0 0 0 -92 62 M 92 -62 A 112 112 0 0 1 92 62" opacity={0.75} />
          <line x1={0} y1={14} x2={0} y2={110} />
          <line x1={-46} y1={110} x2={46} y2={110} />
        </g>

        <text x={540} y={690} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={44} fill="#ffffff" letterSpacing="0.06em">
          MINISTÉRIO DAS
        </text>
        <text x={540} y={752} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={44} fill="#ffffff" letterSpacing="0.06em">
          COMUNICAÇÕES
        </text>
        <line x1={210} y1={812} x2={870} y2={812} stroke="#ececec" strokeWidth={3} />
        <text x={540} y={888} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontSize={34} fill="#e8e8e8" letterSpacing="0.08em">
          SETOR DE ESCUTA E TRIAGEM
        </text>
        <text x={540} y={948} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={38} fill="#ffffff" letterSpacing="0.14em">
          (1989)
        </text>

        <rect x={168} y={1075} width={744} height={140} fill="#4a4e52" stroke="#f2f2f2" strokeWidth={3} />
        <text x={540} y={1135} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={30} fill="#f4f4f4" letterSpacing="0.06em">
          PROCEDIMENTO DE TRIAGEM AUDITIVA
        </text>
        <text x={540} y={1184} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontSize={28} fill="#d8d8d8" letterSpacing="0.1em">
          FITA DE TREINAMENTO Nº 09
        </text>
      </MolduraSlide>
    ) : (
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
    );
  } else if (modo === 'telefone') {
    conteudo = <DiagramaTelefone frame={frame} />;
  } else if (modo === 'manual') {
    const topicos = [
      'PAUSAS IDÊNTICAS ENTRE PALAVRAS.',
      'AUSÊNCIA DE RUÍDO DE RESPIRAÇÃO.',
      'REPETIÇÃO DE FRASES HUMANAS',
    ];
    const sub3 = 'FORA DE CONTEXTO.';
    conteudo = (
      <g>
        <rect x={0} y={0} width={1080} height={1920} fill="#050505" />
        <rect x={72} y={118} width={936} height={1684} fill="none" stroke="#4a4a4a" strokeWidth={3} />

        {/* cabecalho tecnico */}
        <text x={540} y={206} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={34} fill="#ececec" letterSpacing="0.1em">
          ANÁLISE DE CADÊNCIA VOCAL
        </text>

        {/* caixa do osciloscopio */}
        <rect x={92} y={258} width={896} height={470} fill="#080808" stroke="#d8d8d8" strokeWidth={3} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`gh${i}`} x1={92} y1={318 + i * 60} x2={988} y2={318 + i * 60} stroke="#ffffff" strokeWidth={1} opacity={0.12} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`gv${i}`} x1={164 + i * 76} y1={258} x2={164 + i * 76} y2={728} stroke="#ffffff" strokeWidth={1} opacity={0.12} />
        ))}
        <line x1={92} y1={493} x2={988} y2={493} stroke="#ffffff" strokeWidth={1.5} opacity={0.28} />
        {/* onda sonora branca pulsando suavemente */}
        <path d={caminhoOnda(frame, 493, 145, false, 0.5)} fill="none" stroke="#ffffff" strokeWidth={6} strokeLinejoin="round" />

        {/* tres topicos abaixo (acima de y=1260 para nao bater com legenda) */}
        <text x={112} y={824} fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={32} fill="#dcdcdc" letterSpacing="0.08em">
          INDICADORES DE ANOMALIA:
        </text>
        <line x1={112} y1={846} x2={968} y2={846} stroke="#9e9e9e" strokeWidth={2} />

        {topicos.map((t, i) => {
          const tIni = topicosEm[i] ?? i * 3;
          if (s < tIni) return null;
          const y = 928 + i * 124;
          return (
            <g key={i}>
              <rect x={116} y={y - 24} width={22} height={22} fill="#f2f2f2" />
              <text x={160} y={y} fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={32} fill="#ffffff">
                {t}
              </text>
              {i === 2 && (
                <text x={160} y={y + 44} fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={32} fill="#ffffff">
                  {sub3}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  } else if (modo === 'interceptado') {
    const emCiclo = s >= cicloEm;
    const intensidade = emCiclo ? 1.25 : 0.85;
    const segs = Math.floor(s);
    const rel = `00:${String(segs % 60).padStart(2, '0')}`;
    const piscaAlerta = emCiclo && Math.floor(frame / 10) % 2 === 0;
    const tremX = (random(`tx-${frame}`) - 0.5) * (emCiclo ? 16 : 7);
    const tremY = (random(`ty-${frame}`) - 0.5) * (emCiclo ? 14 : 5);

    conteudo = (
      <g>
        <rect x={0} y={0} width={1080} height={1920} fill="#040404" />
        <rect x={72} y={118} width={936} height={1684} fill="none" stroke="#666" strokeWidth={3} />

        {/* cabecalho da chamada interceptada */}
        <text x={540} y={232} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={36} fill="#ffffff" letterSpacing="0.06em">
          EXEMPLO DE ÁUDIO INTERCEPTADO
        </text>
        <text x={540} y={292} textAnchor="middle" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={44} fill="#ffffff" letterSpacing="0.12em">
          CHAMADA 442
        </text>
        <line x1={120} y1={336} x2={960} y2={336} stroke="#cfcfcf" strokeWidth={2.5} />

        {/* status da linha */}
        <text x={120} y={404} fontFamily='"DejaVu Sans Mono", monospace' fontSize={28} fill="#d8d8d8">
          LINHA: DESATIVADA
        </text>
        <text x={960} y={404} textAnchor="end" fontFamily='"DejaVu Sans Mono", monospace' fontWeight="bold" fontSize={30} fill="#ffffff">
          {`REC ${rel}`}
        </text>

        {/* caixa do osciloscopio com onda serrilhada e tremendo violentamente (recortada dentro da caixa) */}
        <clipPath id="tr-osc-clip">
          <rect x={96} y={460} width={888} height={622} />
        </clipPath>
        <rect x={92} y={456} width={896} height={630} fill="#070707" stroke="#e4e4e4" strokeWidth={4} />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`ih${i}`} x1={92} y1={520 + i * 64} x2={988} y2={520 + i * 64} stroke="#fff" strokeWidth={1} opacity={0.14} />
        ))}
        <line x1={92} y1={771} x2={988} y2={771} stroke="#fff" strokeWidth={2} opacity={0.3} />

        <g clipPath="url(#tr-osc-clip)">
          <g transform={`translate(${tremX} ${tremY})`}>
            {/* rastro fantasma */}
            <path d={caminhoOnda(Math.max(0, frame - 1), 771, 185, true, intensidade)} fill="none" stroke="#9a9a9a" strokeWidth={4} opacity={0.5} />
            {/* onda principal serrilhada */}
            <path d={caminhoOnda(frame, 771, 195, true, intensidade)} fill="none" stroke="#ffffff" strokeWidth={6} strokeLinejoin="miter" />
          </g>
        </g>

        {/* indicador de ciclo / anomalia */}
        <rect x={140} y={1152} width={800} height={96} fill={piscaAlerta ? '#e8e8e8' : '#181818'} stroke="#f0f0f0" strokeWidth={3} />
        <text
          x={540}
          y={1212}
          textAnchor="middle"
          fontFamily='"DejaVu Sans Mono", monospace'
          fontWeight="bold"
          fontSize={34}
          fill={piscaAlerta ? '#080808' : '#f0f0f0'}
          letterSpacing="0.08em"
        >
          {emCiclo ? 'ANOMALIA: REPETIÇÃO EM CICLO' : 'CADÊNCIA IRREGULAR DETECTADA'}
        </text>
      </g>
    );
  } else if (modo === 'foto_eco') {
    // Maxilar apenas desencaixa levemente para baixo enquanto fala
    const desencaixe =
      s >= desencaixaEm
        ? interpolate(s, [desencaixaEm, desencaixaEm + 1.4], [0, 26], CLAMP) +
          Math.abs(Math.sin(frame * 0.25)) * 10
        : 0;

    conteudo = (
      <g>
        {/* fotografia P&B noturna tirada atraves de uma janela pelo lado de fora */}
        <rect x={0} y={0} width={1080} height={1920} fill="#181818" />
        <radialGradient id="eco-flash" cx="50%" cy="44%" r="54%">
          <stop offset="0%" stopColor="#949494" stopOpacity={0.72} />
          <stop offset="55%" stopColor="#424242" stopOpacity={0.45} />
          <stop offset="100%" stopColor="#0a0a0a" stopOpacity={0} />
        </radialGradient>
        <rect x={0} y={0} width={1080} height={1920} fill="url(#eco-flash)" />

        {/* interior da sala / cortinas nas bordas da janela */}
        <path d="M 118 165 L 285 165 Q 245 780 290 1755 L 118 1755 Z" fill="#3a3a3a" opacity={0.78} />
        <path d="M 962 165 L 795 165 Q 835 780 790 1755 L 962 1755 Z" fill="#3a3a3a" opacity={0.78} />
        <line x1={185} y1={165} x2={175} y2={1755} stroke="#222" strokeWidth={12} opacity={0.6} />
        <line x1={895} y1={165} x2={905} y2={1755} stroke="#222" strokeWidth={12} opacity={0.6} />

        {/* "O Eco" parado no escuro encarando o interior, superexposto e perfeitamente simetrico */}
        <EcoBusto x={540} y={770} escala={1.22} aberturaMaxilar={desencaixe} />

        {/* reflexo diagonal no vidro da janela */}
        <polygon points="118,165 480,165 118,1280" fill="#ffffff" opacity={0.12} />
        <polygon points="750,165 962,165 520,1755 370,1755" fill="#ffffff" opacity={0.07} />

        {/* esquadria / moldura da janela vista pelo lado de fora (visivel em alto contraste) */}
        <rect x={0} y={0} width={1080} height={168} fill="#141414" />
        <rect x={0} y={1752} width={1080} height={168} fill="#141414" />
        <rect x={0} y={0} width={118} height={1920} fill="#141414" />
        <rect x={962} y={0} width={118} height={1920} fill="#141414" />
        <rect x={118} y={168} width={844} height={1584} fill="none" stroke="#686868" strokeWidth={18} />
        <rect x={136} y={186} width={808} height={1548} fill="none" stroke="#1c1c1c" strokeWidth={8} />
        {/* travessa horizontal e batente da janela */}
        <rect x={118} y={1205} width={844} height={32} fill="#262626" stroke="#626262" strokeWidth={4} />
        <rect x={118} y={1732} width={844} height={24} fill="#525252" />

        {/* granulacao fotografica pesada */}
        <filter id={graoFotoId} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves={2} seed={frame % 97} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect x={0} y={0} width={1080} height={1920} filter={`url(#${graoFotoId})`} opacity={0.3} style={{ mixBlendMode: 'overlay' }} />
      </g>
    );
  } else if (modo === 'fim') {
    conteudo = (
      <g>
        <rect x={0} y={0} width={1080} height={1920} fill="#000000" />
        <text
          x={108}
          y={1705}
          fontFamily='"DejaVu Sans Mono", monospace'
          fontWeight="bold"
          fontSize={40}
          fill="#f4f4f4"
          letterSpacing="0.06em"
        >
          FIM DA FITA 09. INICIE SEU TURNO.
        </text>
      </g>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 1920"
        style={{ filter: modo === 'fim' ? undefined : `brightness(${brilho})` }}
      >
        <defs>
          {neve > 0 && (
            <filter id={neveId} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9 0.55" numOctaves={1} seed={frame % 199} />
              <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -0.8" />
            </filter>
          )}
        </defs>
        {conteudo}
        {neve > 0 && (
          <g>
            <rect x={0} y={0} width={1080} height={1920} fill="#777" opacity={neve * 0.85} />
            <rect x={0} y={0} width={1080} height={1920} filter={`url(#${neveId})`} opacity={Math.min(1, neve * 1.15)} />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
