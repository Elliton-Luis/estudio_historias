import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Gravacao bruta P&B no corredor do andar de cima e vista da cozinha ao amanhecer: planos dinamicos, porta entreaberta sem vazamento, quadro balancando, vibracao e luz da manha.',
  segundos: 8,
  params: {
    fase: '04:30',
    hora: '04:30:15 AM',
    vibracao: 0.4,
    porta_acao: 'fechada',
    planos: [['geral', 0], ['quadro', 3]],
  },
};

type Enquadramento = { x: number; y: number; esc: number; dx?: number; dy?: number; desc?: number };

const PLANOS: Record<string, Enquadramento> = {
  geral: { x: 540, y: 960, esc: 1.0, desc: 0.04 },
  porta: { x: 205, y: 1080, esc: 1.85, dx: 12, desc: 0.1 },
  escada: { x: 540, y: 1020, esc: 1.75, dy: 25, desc: 0.1 },
  quadro: { x: 890, y: 780, esc: 2.3, dx: -10, desc: 0.1 },
  janela: { x: 540, y: 720, esc: 1.7, dy: 30, desc: 0.08 },
  cozinha: { x: 540, y: 1080, esc: 1.45, dx: 25, desc: 0.08 },
};

// params:
//   fase             "02:14" | "04:30" | "05:48" | "05:55"
//   vista            "corredor" (padrao) | "cozinha" (andar de baixo intacto ao amanhecer)
//   hora             texto do relogio no topo (ex.: "02:14:08 AM")
//   vibracao         0..2 intensidade de tremor na camera e no ambiente
//   porta_acao       "abre_fecha" (pessoa espia e fecha) | "fechada" | "abrindo_amanhecer"
//   porta_em         s em que a acao da porta acontece
//   luz_amanhecer    true ativa o feixe azulado/cinza do amanhecer entrando pela janela
//   poeira           true gera particulas de poeira caindo do teto
//   quadro_solto     true o quadro balanca violentamente na parede
//   planos           cortes de camera: [["porta", 0], ["geral", 3.5]] (geral | porta | escada | quadro | janela | cozinha)
export default function CenaNattSkakareCamera({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const fase = txt(params, 'fase', '02:14');
  const vista = txt(params, 'vista', 'corredor');
  const hora = txt(params, 'hora', '02:14:08 AM');
  const vibracaoBase = num(params, 'vibracao', fase === '05:48' ? 1.4 : fase === '04:30' ? 0.4 : 0);
  const luzAmanhecer = bool(params, 'luz_amanhecer', fase === '05:55');
  const poeira = bool(params, 'poeira', fase === '05:48');
  const quadroSolto = bool(params, 'quadro_solto', fase === '05:48');
  const portaAcao = txt(params, 'porta_acao', fase === '02:14' ? 'abre_fecha' : fase === '05:55' ? 'abrindo_amanhecer' : 'fechada');
  const portaEm = num(params, 'porta_em', 2.0);

  // A noite eh SEMPRE preto e branco; apenas o amanhecer (05:55) tem luz azulada/cinza pedida no texto
  const ehNoitePB = !luzAmanhecer;

  // Plano atual (cortes de camera)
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
  const camX = 540 - (cfg.x + (cfg.dx ?? 0) * progPlano) * camEsc;
  const camY = 960 - (cfg.y + (cfg.dy ?? 0) * progPlano) * camEsc;

  // Tremor da camera
  const tremor = vibracaoBase > 0;
  const cx = tremor ? (random(`cam-x-${frame}`) - 0.5) * 24 * vibracaoBase : 0;
  const cy = tremor ? (random(`cam-y-${frame}`) - 0.5) * 18 * vibracaoBase : 0;
  const rot = tremor ? (random(`cam-r-${frame}`) - 0.5) * 1.8 * vibracaoBase : 0;

  // Movimento da porta do quarto (0 = fechada, 1 = aberta)
  let portaAberta = 0.12;
  let pessoaVisivel = false;
  if (portaAcao === 'abre_fecha') {
    if (t >= portaEm && t < portaEm + 1.0) {
      portaAberta = interpolate(t, [portaEm, portaEm + 0.8], [0.12, 0.55], CLAMP);
      pessoaVisivel = true;
    } else if (t >= portaEm + 1.0 && t < portaEm + 2.0) {
      portaAberta = 0.55;
      pessoaVisivel = true;
    } else if (t >= portaEm + 2.0) {
      portaAberta = interpolate(t, [portaEm + 2.0, portaEm + 2.35], [0.55, 0.0], CLAMP);
      pessoaVisivel = t < portaEm + 2.25;
    }
  } else if (portaAcao === 'abrindo_amanhecer') {
    if (t >= portaEm) {
      portaAberta = interpolate(t, [portaEm, portaEm + 1.4], [0.0, 0.72], CLAMP);
      pessoaVisivel = t >= portaEm + 0.3;
    } else {
      portaAberta = 0.0;
    }
  } else {
    portaAberta = 0.0;
  }

  // Coordenadas da borda direita da porta conforme abre para dentro do quarto (perspectiva limpa sem CSS rotateY)
  const bordaX = interpolate(portaAberta, [0, 1], [160, 42]);
  const bordaYTop = interpolate(portaAberta, [0, 1], [125, 165]);
  const bordaYBot = interpolate(portaAberta, [0, 1], [940, 895]);
  const macX = interpolate(portaAberta, [0, 1], [136, 48]);
  const macY = interpolate(portaAberta, [0, 1], [545, 535]);

  // Balanco do quadro na parede
  const quadroRot = quadroSolto
    ? Math.sin(t * 18) * 14 + (random(`qdr-${frame}`) - 0.5) * 8
    : fase === '04:30'
    ? Math.sin(t * 8) * 3
    : 0;

  // Batida dos moveis na parede
  const movelX = vibracaoBase > 0 ? Math.sin(t * 12) * 6 * vibracaoBase : 0;

  // Luz do teto piscando
  const piscaLuz = fase === '05:48' && random(`luz-falc-${Math.floor(frame / 3)}`) < 0.35;
  const opacidadeLampada = piscaLuz ? 0.15 : 0.85;

  // Luz azulada do amanhecer (05:55)
  const azulAmanhecer = luzAmanhecer ? interpolate(t, [0.1, 1.2], [0, 0.65], CLAMP) : 0;

  // Paleta estritamente P&B de noite, cinza-azulado frio apenas no amanhecer
  const corLampada = ehNoitePB ? '#e8e8e8' : '#d8e4f0';
  const corMacaneta = ehNoitePB ? '#b5b5b5' : '#9aa3ad';
  const corPessoa = ehNoitePB ? '#c8c8c8' : '#b8c0c8';
  const corRec = ehNoitePB ? '#dcdcdc' : '#c0c8d0';

  return (
    <AbsoluteFill
      style={{
        background: '#050505',
        overflow: 'hidden',
        filter: ehNoitePB ? 'grayscale(100%) contrast(1.12)' : 'saturate(0.45) contrast(1.05)',
      }}
    >
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="piso-corredor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#161616" />
            <stop offset="100%" stopColor="#080808" />
          </linearGradient>
          <linearGradient id="luz-janela-azul" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7ba7cf" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#2e4a66" stopOpacity="0.06" />
          </linearGradient>
          {/* ClipPath exato do vao da porta: impede a pessoa de vazar por cima ou pelos lados */}
          <clipPath id="abertura-porta">
            <polygon points="10,15 160,125 160,940 10,1160" />
          </clipPath>
        </defs>

        <g transform={`translate(${camX + cx}, ${camY + cy}) scale(${camEsc}) rotate(${rot}, 540, 960)`}>
          {vista === 'cozinha' ? (
            /* VISTA DO ANDAR DE BAIXO (COZINHA E SALA INTACTAS AO AMANHECER 05:55) */
            <g>
              <rect x="-200" y="-200" width="1480" height="2320" fill="#181c20" />
              {/* Parede de fundo da cozinha */}
              <rect x="0" y="300" width="1080" height="900" fill="#22282e" stroke="#363e47" strokeWidth={4} />
              {/* Janela lateral com luz azulada/cinza da manha */}
              <rect x="100" y="380" width="220" height="320" fill="#46637d" stroke="#525c66" strokeWidth={8} />
              <line x1="210" y1="380" x2="210" y2="700" stroke="#525c66" strokeWidth={5} />
              <line x1="100" y1="540" x2="320" y2="540" stroke="#525c66" strokeWidth={5} />
              <polygon points="100,700 320,700 580,1450 20,1450" fill="url(#luz-janela-azul)" opacity={0.55} />

              {/* Quadro na parede perfeitamente reto */}
              <g transform="translate(760, 440)">
                <rect x="0" y="0" width="140" height="190" fill="#1b1f24" stroke="#454d57" strokeWidth={8} />
                <rect x="14" y="14" width="112" height="162" fill="#2a3038" />
                <circle cx="52" cy="65" r="22" fill="#4a5460" />
                <polygon points="14,176 48,118 76,148 104,104 126,176" fill="#1c2126" />
              </g>

              {/* Bancada / Pia intacta */}
              <rect x="80" y="1020" width="920" height="460" fill="#1b1f24" stroke="#3c444d" strokeWidth={6} />
              <rect x="60" y="990" width="960" height="40" fill="#2d343d" stroke="#4d5763" strokeWidth={4} />

              {/* Copo intacto em pe sobre a pia */}
              <g transform="translate(360, 910)">
                <polygon points="6,0 50,0 44,80 12,80" fill="#829eb5" fillOpacity={0.35} stroke="#a8c0d4" strokeWidth={3} />
                <ellipse cx="28" cy="0" rx="22" ry="5" fill="none" stroke="#a8c0d4" strokeWidth={2.5} />
              </g>

              {/* Talheres alinhados perfeitamente ao lado do escorredor */}
              <g transform="translate(490, 975)" stroke="#9aa5b0" strokeWidth={4} strokeLinecap="round">
                <line x1="0" y1="12" x2="75" y2="12" />
                <line x1="15" y1="4" x2="90" y2="4" />
              </g>

              {/* Piso limpo sem cacos */}
              <polygon points="0,1920 80,1480 1000,1480 1080,1920" fill="#121518" stroke="#293038" strokeWidth={3} />
              <line x1="280" y1="1920" x2="320" y2="1480" stroke="#222830" strokeWidth={2} />
              <line x1="540" y1="1920" x2="540" y2="1480" stroke="#222830" strokeWidth={2} />
              <line x1="800" y1="1920" x2="760" y2="1480" stroke="#222830" strokeWidth={2} />
            </g>
          ) : (
            /* VISTA DO CORREDOR SUPERIOR */
            <g>
              {/* Teto */}
              <polygon points="-200,-200 1280,-200 720,440 360,440" fill="#0d0d0d" stroke="#1e1e1e" strokeWidth={2} />
              {/* Parede Esquerda */}
              <polygon points="-200,-200 360,440 360,1320 -200,2120" fill="#131313" stroke="#222222" strokeWidth={3} />
              {/* Parede Direita */}
              <polygon points="1280,-200 720,440 720,1320 1280,2120" fill="#111111" stroke="#222222" strokeWidth={3} />
              {/* Fundo do corredor */}
              <rect x="360" y="440" width="360" height="880" fill="#080808" stroke="#202020" strokeWidth={4} />

              {/* Piso de madeira P&B */}
              <polygon points="-200,2120 360,1320 720,1320 1280,2120" fill="url(#piso-corredor)" stroke="#1e1e1e" strokeWidth={3} />
              <line x1="180" y1="1920" x2="420" y2="1320" stroke="#242424" strokeWidth={2} opacity={0.6} />
              <line x1="380" y1="1920" x2="480" y2="1320" stroke="#242424" strokeWidth={2} opacity={0.6} />
              <line x1="540" y1="1920" x2="540" y2="1320" stroke="#242424" strokeWidth={2} opacity={0.6} />
              <line x1="700" y1="1920" x2="600" y2="1320" stroke="#242424" strokeWidth={2} opacity={0.6} />
              <line x1="900" y1="1920" x2="660" y2="1320" stroke="#242424" strokeWidth={2} opacity={0.6} />

              {/* Janela ao fundo do corredor */}
              <g transform="translate(480, 520)">
                <rect width="120" height="240" fill={luzAmanhecer ? '#3e5e7a' : '#030303'} stroke="#3a3a3a" strokeWidth={8} />
                <line x1="60" y1="0" x2="60" y2="240" stroke="#3a3a3a" strokeWidth={4} />
                <line x1="0" y1="120" x2="120" y2="120" stroke="#3a3a3a" strokeWidth={4} />

                {luzAmanhecer && (
                  <polygon
                    points="0,240 120,240 280,800 -120,800"
                    fill="url(#luz-janela-azul)"
                    opacity={azulAmanhecer}
                  />
                )}
              </g>

              {/* Corrimao da escada */}
              <g transform="translate(420, 880)" stroke="#383838" strokeWidth={6}>
                <line x1="0" y1="0" x2="240" y2="0" />
                <line x1="0" y1="0" x2="0" y2="180" />
                <line x1="60" y1="0" x2="60" y2="200" />
                <line x1="120" y1="0" x2="120" y2="220" />
                <line x1="180" y1="0" x2="180" y2="240" />
                <line x1="240" y1="0" x2="240" y2="260" />
                <line x1="0" y1="180" x2="240" y2="180" strokeWidth={4} opacity={0.5} />
                <line x1="20" y1="240" x2="220" y2="240" strokeWidth={4} opacity={0.3} />
              </g>

              {/* 2. PAREDE ESQUERDA: PORTA DO QUARTO (CLIPADA PARA NUNCA VAZAR) */}
              <g transform="translate(110, 580)">
                <polygon points="0,0 170,120 170,950 0,1180" fill="#050505" stroke="#2c2c2c" strokeWidth={6} />

                <g clipPath="url(#abertura-porta)">
                  {/* Interior escuro do quarto */}
                  <polygon points="10,15 160,125 160,940 10,1160" fill="#020202" />

                  {/* Pessoa dentro do quarto (rigorosamente dentro da altura da porta: y ~ 360..940) */}
                  {pessoaVisivel && (
                    <g transform="translate(88, 390)">
                      {/* Tronco / ombros */}
                      <path d="M -25 220 Q 15 140 48 165 L 48 540 L -25 540 Z" fill="#181818" stroke="#303030" strokeWidth={2} />
                      {/* Cabeca espiando */}
                      <ellipse cx="22" cy="115" rx="22" ry="26" fill={corPessoa} stroke="#111" strokeWidth={3} />
                      <ellipse cx="32" cy="112" rx="5" ry="6" fill="#fff" />
                      <circle cx="33" cy="112" r="2.2" fill="#000" />
                      {/* Mao segurando a macaneta/borda da porta */}
                      <rect x="34" y="185" width="18" height="32" rx="5" fill={corPessoa} stroke="#111" strokeWidth={2} />
                    </g>
                  )}

                  {/* Folha da porta abrindo para dentro em perspectiva limpa */}
                  <polygon
                    points={`10,15 ${bordaX},${bordaYTop} ${bordaX},${bordaYBot} 10,1160`}
                    fill="#1c1c1c"
                    stroke="#3f3f3f"
                    strokeWidth={6}
                  />
                  {/* Painel interno da porta */}
                  <polygon
                    points={`24,95 ${Math.max(26, bordaX - 16)},${bordaYTop + 65} ${Math.max(26, bordaX - 16)},${bordaYBot - 80} 24,1050`}
                    fill="none"
                    stroke="#2b2b2b"
                    strokeWidth={3}
                  />
                  {/* Macaneta */}
                  <circle cx={macX} cy={macY} r="9" fill={corMacaneta} stroke="#222" strokeWidth={2.5} />
                </g>
              </g>

              {/* 3. PAREDE DIREITA: QUADRO E MOVEL */}
              <g transform="translate(860, 680)">
                <g style={{ transform: `rotate(${quadroRot}deg)`, transformOrigin: '40px -10px' }}>
                  <line x1="40" y1="-20" x2="40" y2="0" stroke="#555" strokeWidth={2} />
                  <rect x="-20" y="0" width="120" height="170" fill="#191919" stroke="#3d3d3d" strokeWidth={6} />
                  <rect x="-10" y="10" width="100" height="150" fill="#2b2b2b" />
                  <circle cx="35" cy="55" r="20" fill="#4c4c4c" />
                  <polygon points="-5,145 25,95 50,125 75,85 95,145" fill="#1a1a1a" />
                </g>
              </g>

              <g transform={`translate(${810 + movelX}, 1120)`}>
                <polygon points="0,0 150,110 150,560 0,440" fill="#1a1a1a" stroke="#3a3a3a" strokeWidth={5} />
                <line x1="15" y1="140" x2="135" y2="230" stroke="#282828" strokeWidth={4} />
                <line x1="15" y1="280" x2="135" y2="370" stroke="#282828" strokeWidth={4} />
                <circle cx="75" cy="185" r="5" fill="#9a9a9a" />
                <circle cx="75" cy="325" r="5" fill="#9a9a9a" />
              </g>

              {/* Luminaria de teto */}
              <g transform="translate(540, 220)">
                <line x1="0" y1="0" x2="0" y2="120" stroke="#444" strokeWidth={3} />
                <ellipse cx="0" cy="125" rx="35" ry="12" fill="#2a2a2a" stroke="#444" strokeWidth={3} />
                <circle cx="0" cy="142" r="14" fill={corLampada} opacity={opacidadeLampada} />
              </g>

              {/* Partículas de poeira caindo (Cena 3: 05:48 AM) */}
              {poeira && (
                <g>
                  {Array.from({ length: 45 }, (_, i) => {
                    const px = 200 + random(`p-x-${i}`) * 680;
                    const vel = 380 + random(`p-v-${i}`) * 520;
                    const py = ((t * vel + random(`p-y0-${i}`) * 1000) % 1500) + 200;
                    const r = 1.5 + random(`p-r-${i}`) * 3;
                    return (
                      <circle
                        key={i}
                        cx={px}
                        cy={py}
                        r={r}
                        fill="#d8d8d8"
                        opacity={0.35 + 0.45 * random(`p-op-${i}-${Math.floor(frame / 6)}`)}
                      />
                    );
                  })}
                </g>
              )}
            </g>
          )}
        </g>

        {/* 4. OSD DE GRAVACAO FIXO NA TELA */}
        <g transform="translate(70, 110)">
          <rect x="-15" y="-30" width="360" height="90" rx="8" fill="#000" opacity={0.65} />
          <text
            x="0"
            y="28"
            fill="#f2f2f2"
            fontFamily="'Courier New', Courier, monospace"
            fontSize="38"
            fontWeight="bold"
            letterSpacing="0.08em"
          >
            {hora}
          </text>
        </g>

        <g transform="translate(850, 110)">
          {Math.floor(frame / 20) % 2 === 0 && (
            <g>
              <circle cx="20" cy="15" r="10" fill={corRec} />
              <text
                x="42"
                y="24"
                fill={corRec}
                fontFamily="'Courier New', Courier, monospace"
                fontSize="28"
                fontWeight="bold"
              >
                REC
              </text>
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
}
