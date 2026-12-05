// "O Eco" (ou O Imitador): fotografia em P&B superexposto de um busto humano comum,
// mas com simetria facial artificialmente perfeita (metade esquerda espelhada exatamente na direita),
// olhos fechados cobertos por sombras profundas, pescoco fino e comprido demais,
// e maxilar inferior que apenas desencaixa levemente para baixo enquanto o som sai da garganta.
// Bloco reutilizavel (nao e cena).

const MetadeHumana: React.FC<{ aberturaMaxilar: number }> = ({ aberturaMaxilar }) => (
  <g>
    {/* ombro e casaco visiveis na foto noturna com flash */}
    <path d="M 0 408 L -58 408 Q -185 426 -282 572 L -310 820 L 0 820 Z" fill="url(#eco-casaco)" />
    {/* contorno iluminado pelo flash no ombro */}
    <path d="M -58 408 Q -185 426 -282 572" stroke="#7c7c7c" strokeWidth={7} fill="none" opacity={0.65} />
    {/* lapela e camisa clara */}
    <path d="M 0 408 L -58 408 L -98 518 L 0 472 Z" fill="#c6c6c6" />
    <path d="M -58 408 L -126 540 L -96 558 L -42 442 Z" fill="#2c2c2c" />

    {/* pescoco fino e comprido demais para sustentar o cranio */}
    <path d="M 0 112 L -30 112 Q -33 255 -48 412 L 0 412 Z" fill="url(#eco-pescoco)" />
    <path d="M -18 130 Q -26 250 -40 408 L -48 412 Q -33 255 -30 112 Z" fill="#202020" opacity={0.85} />
    <line x1={-11} y1={170} x2={-19} y2={370} stroke="#666666" strokeWidth={5} opacity={0.6} />

    {/* cabelo curto/liso de pessoa comum, perfeitamente espelhado */}
    <path
      d="M 0 -248 Q -108 -246 -144 -158 Q -162 -86 -146 -12 Q -138 -74 -116 -130 Q -76 -184 0 -186 Z"
      fill="#181818"
    />
    {/* orelha discreta */}
    <ellipse cx={-136} cy={-16} rx={11} ry={36} fill="#969696" />

    {/* cranio e rosto humano superexposto (flash forte frontal) */}
    <path
      d="M 0 -214 Q -88 -212 -122 -140 Q -142 -68 -130 14 Q -118 82 -76 124 L 0 124 Z"
      fill="url(#eco-pele)"
    />
    {/* sombra suave na lateral do rosto (modelagem fotografica) */}
    <path d="M -128 -20 Q -120 56 -72 118 L -102 104 Q -138 48 -134 -24 Z" fill="#444444" opacity={0.65} />

    {/* sobrancelha reta e orbita mergulhada em sombra profunda (olho fechado) */}
    <path d="M -18 -64 Q -62 -76 -104 -58" stroke="#242424" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.85} />
    <ellipse cx={-62} cy={-32} rx={42} ry={25} fill="url(#eco-orbita)" />
    {/* palpebra fechada dentro da sombra */}
    <path d="M -28 -30 Q -62 -22 -94 -32" stroke="#080808" strokeWidth={5} fill="none" strokeLinecap="round" />

    {/* nariz humano superexposto com sombra discreta sob a ponta */}
    <path d="M 0 -48 L -14 26 L 0 34 Z" fill="#f7f7f7" opacity={0.9} />
    <path d="M -15 26 Q -8 37 0 36" stroke="#363636" strokeWidth={4} fill="none" />
    <ellipse cx={-12} cy={31} rx={6} ry={3.5} fill="#141414" />

    {/* sulco nasolabial sutil */}
    <path d="M -24 38 Q -42 62 -48 86" stroke="#8a8a8a" strokeWidth={4} fill="none" opacity={0.55} />

    {/* MAXILAR INFERIOR: desencaixa rigidamente para baixo sem mover os labios */}
    <g transform={`translate(0 ${aberturaMaxilar.toFixed(1)})`}>
      <path d="M 0 66 L -90 66 Q -84 128 -44 160 Q -20 174 0 174 Z" fill="url(#eco-queixo)" />
      <path d="M -90 66 Q -84 122 -48 152 L -68 144 Q -98 110 -98 70 Z" fill="#3a3a3a" opacity={0.7} />
      {/* labio inferior imovel */}
      <path d="M 0 70 L -46 70 Q -36 80 0 80 Z" fill="#5e5e5e" />
    </g>

    {/* abertura escura da boca/garganta quando o maxilar desencaixa */}
    {aberturaMaxilar > 1 && (
      <path
        d={`M 0 62 L -46 62 L -42 ${(66 + aberturaMaxilar).toFixed(1)} L 0 ${(70 + aberturaMaxilar).toFixed(1)} Z`}
        fill="#080808"
      />
    )}
    {/* labio superior rigido */}
    <path d="M 0 60 L -48 64 Q -32 54 0 56 Z" fill="#3e3e3e" />
  </g>
);

export const EcoBusto: React.FC<{
  x?: number;
  y?: number;
  escala?: number;
  aberturaMaxilar?: number; // px que o maxilar desencaixa para baixo (0..32)
}> = ({ x = 540, y = 780, escala = 1, aberturaMaxilar = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${escala})`}>
    <defs>
      <radialGradient id="eco-pele" cx="15%" cy="35%" r="85%">
        <stop offset="0%" stopColor="#f6f6f6" />
        <stop offset="55%" stopColor="#dedede" />
        <stop offset="88%" stopColor="#949494" />
        <stop offset="100%" stopColor="#4c4c4c" />
      </radialGradient>
      <radialGradient id="eco-queixo" cx="15%" cy="30%" r="85%">
        <stop offset="0%" stopColor="#eeeeee" />
        <stop offset="65%" stopColor="#c4c4c4" />
        <stop offset="100%" stopColor="#6a6a6a" />
      </radialGradient>
      <radialGradient id="eco-orbita" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stopColor="#070707" />
        <stop offset="58%" stopColor="#141414" />
        <stop offset="88%" stopColor="#5c5c5c" stopOpacity={0.7} />
        <stop offset="100%" stopColor="#b8b8b8" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="eco-pescoco" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="#dadada" />
        <stop offset="65%" stopColor="#9a9a9a" />
        <stop offset="100%" stopColor="#3c3c3c" />
      </linearGradient>
      <linearGradient id="eco-casaco" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#4a4a4a" />
        <stop offset="60%" stopColor="#2e2e2e" />
        <stop offset="100%" stopColor="#181818" />
      </linearGradient>
      <filter id="eco-foto-blur" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
    </defs>

    <g filter="url(#eco-foto-blur)">
      {/* metade esquerda */}
      <MetadeHumana aberturaMaxilar={aberturaMaxilar} />
      {/* metade direita: espelhamento matematico exato (simetria artificial demais) */}
      <g transform="scale(-1 1)">
        <MetadeHumana aberturaMaxilar={aberturaMaxilar} />
      </g>
    </g>
  </g>
);
