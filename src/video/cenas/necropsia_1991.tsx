import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';
import { DespidoCavidade, DespidoRosto, DespidoTronco } from '../componentes/despido.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Registro de necropsia em fita U-Matic/VHS (1991), P&B de alto contraste cirurgico: abertura datilografada, mesa cirurgica com lencol manchado, revelacao anatomica (costelas, dedos de osso, cavidade), rosto costurado com espasmo ocular, mesa vazia apos apagao e camera caida no chao.',
  segundos: 6,
  params: {
    modo: 'rosto',
    espasmo_em: 2.5,
    tracking_sobre: 'olhos',
  },
};

const PLANOS_ANAT: Record<string, [number, number, number]> = {
  tronco: [540, 880, 1.04],
  costelas: [540, 760, 1.48],
  dedos: [305, 1280, 1.98],
};

// Barras horizontais de tracking VHS estrategicas sobre olhos ou boca
const TrackingSobre: React.FC<{ faixa: string; frame: number }> = ({ faixa, frame }) => {
  if (!faixa || faixa === 'nenhum') return null;
  const yBase = faixa === 'olhos' ? 635 : faixa === 'boca' ? 1135 : 880;
  const dy = Math.sin(frame * 0.25) * 18 + (random(`tr-y-${frame}`) - 0.5) * 16;
  const id = `tr-bar-${frame % 31}`;
  return (
    <g>
      <defs>
        <filter id={id} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.15" numOctaves={1} seed={frame % 97} />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.4 0 0 0 -0.7" />
        </filter>
      </defs>
      <rect x={0} y={yBase + dy - 42} width={1080} height={84} filter={`url(#${id})`} opacity={0.46} />
      <rect x={0} y={yBase + dy - 6} width={1080} height={14} fill="#e8e8e8" opacity={0.28} />
      <rect x={0} y={yBase + dy + 22} width={1080} height={7} fill="#080808" opacity={0.55} />
    </g>
  );
};

// Carimbo discreto de camera medica U-Matic (1991)
const OsdNecropsia: React.FC<{ hora: string; frame: number; tremendo?: boolean }> = ({ hora, frame, tremendo = false }) => {
  const rec = Math.floor(frame / 18) % 2 === 0;
  const dx = tremendo ? (random(`on-x-${frame}`) - 0.5) * 12 : 0;
  const base: React.CSSProperties = {
    position: 'absolute',
    fontFamily: '"DejaVu Sans Mono", monospace',
    fontWeight: 700,
    color: '#f2f2f2',
    textShadow: '3px 3px 0 #000, -2px -2px 0 #000',
    letterSpacing: '0.05em',
    pointerEvents: 'none',
  };
  return (
    <>
      <div style={{ ...base, left: 88 + dx, top: 122, fontSize: 38 }}>
        <div>NECROPSIA #114</div>
        <div style={{ fontSize: 30, marginTop: 5, opacity: rec ? 1 : 0.2 }}>● REC · U-MATIC</div>
      </div>
      <div style={{ ...base, right: 88 - dx, top: 122, fontSize: 38, textAlign: 'right' }}>
        <div>14 NOV 1991</div>
        <div style={{ fontSize: 36, marginTop: 5 }}>{hora}</div>
      </div>
    </>
  );
};

// params:
//   modo            "abertura" | "mesa" | "anatomia" | "cavidade" | "rosto" | "vazia" | "final_chao" | "encerramento"
//   texto           texto (";" quebra paragrafos) para abertura (datilografado) ou encerramento
//   planos          [["tronco",0],["dedos",3]] para modo anatomia (tronco | costelas | dedos)
//   espasmo_em      s em que o olho esquerdo da espasmo brusco (modo rosto)
//   tracking_sobre  "olhos" | "boca" | "nenhum" barra de tracking VHS cortando olhos/boca
//   pisca_ate       s ate quando a luz pisca violentamente entre branco estourado e breu (modo vazia)
//   queda_em        s em que a camera/microfone cai inclinando o quadro (modo vazia; -1 = nunca)
//   agacha_em       s em que a criatura comeca a se agachar ate preencher a tela (modo final_chao)
//   abre_boca_em    s em que a boca rasgada abre em angulo impossivel (modo final_chao)
//   estatica_em     s em que a estatica sobe por 2s antes de cortar (-1 = nunca)
//   corte_em        s em que corta seco para preto (-1 = nunca)
//   hora            horario no carimbo U-Matic (padrao "02:40:12")
//   brilho          compensacao de brilho contra o filtro analogico (padrao 1.24)
export default function CenaNecropsia1991({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const durSeg = duracao / fps;

  const modo = txt(params, 'modo', 'mesa');
  const texto = txt(params, 'texto', '');
  const espasmoEm = num(params, 'espasmo_em', -1);
  const trackingSobre = txt(params, 'tracking_sobre', 'nenhum');
  const piscaAte = num(params, 'pisca_ate', 3.0);
  const quedaEm = num(params, 'queda_em', -1);
  const agachaEm = num(params, 'agacha_em', 0.8);
  const abreBocaEm = num(params, 'abre_boca_em', 6.0);
  const estaticaEm = num(params, 'estatica_em', -1);
  const corteEm = num(params, 'corte_em', -1);
  const hora = txt(params, 'hora', '02:40:12');
  const brilho = num(params, 'brilho', 1.24);
  const osd = bool(params, 'osd', modo !== 'abertura' && modo !== 'encerramento');

  if (corteEm >= 0 && s >= corteEm) {
    return <AbsoluteFill style={{ background: '#000' }} />;
  }

  // Tremor sutil de foco automatico da camera de laboratorio
  const pulsoFoco = random(`nf-${Math.floor(frame / 14)}`) > 0.86 ? 2.8 : 0.4;
  const neve = estaticaEm >= 0 && s >= estaticaEm ? interpolate(s, [estaticaEm, estaticaEm + 2.0], [0.18, 1], CLAMP) : 0;
  const neveId = `nec-neve-${frame}`;

  if (modo === 'abertura' || modo === 'encerramento') {
    const linhas = texto.split(';').map((l) => l.trim()).filter(Boolean);
    const total = linhas.join('').length;
    const visiveis = modo === 'abertura' ? Math.floor(interpolate(s, [0.25, Math.min(durSeg - 0.8, 3.8)], [0, total], CLAMP)) : total;
    let resto = visiveis;
    return (
      <AbsoluteFill style={{ background: '#000', justifyContent: 'center', alignItems: 'center', padding: '0 92px' }}>
        <div
          style={{
            fontFamily: '"DejaVu Sans Mono", monospace',
            fontWeight: 700,
            fontSize: modo === 'abertura' ? 40 : 42,
            color: '#f4f4f4',
            letterSpacing: '0.05em',
            lineHeight: 1.55,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 32,
          }}
        >
          {linhas.map((l, i) => {
            const trecho = l.slice(0, Math.max(0, resto));
            resto -= l.length;
            const cursor = modo === 'abertura' && trecho.length > 0 && trecho.length < l.length ? '█' : '';
            return <div key={i}>{trecho}{cursor}</div>;
          })}
        </div>
      </AbsoluteFill>
    );
  }

  let conteudo: React.ReactNode = null;

  if (modo === 'mesa') {
    // Mesa metalica cirurgica coberta por lencol cinza-claro manchado, luz cirurgica estourada de cima
    conteudo = (
      <g>
        <rect x={0} y={0} width={1080} height={1920} fill="#181818" />
        {/* azulejos hospitalares escuros ao fundo */}
        {Array.from({ length: 12 }, (_, i) => (
          <line key={`mh${i}`} x1={0} y1={160 + i * 140} x2={1080} y2={160 + i * 140} stroke="#2f2f2f" strokeWidth={3} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`mv${i}`} x1={120 * i} y1={0} x2={120 * i} y2={1920} stroke="#2f2f2f" strokeWidth={3} />
        ))}
        {/* mesa cirurgica de inox em perspectiva */}
        <polygon points="150,420 930,420 1010,1660 70,1660" fill="#7c7c7c" stroke="#101010" strokeWidth={10} />
        <polygon points="190,460 890,460 950,1590 130,1590" fill="#a8a8a8" />
        {/* lencol cinza-claro cobrindo um corpo alongado demais sob luz estourada */}
        <path
          d="M 250 510 Q 540 445 830 510 Q 880 1040 865 1535 L 215 1535 Q 200 1040 250 510 Z"
          fill="#d8d8d8"
          stroke="#444"
          strokeWidth={5}
        />
        {/* relevo e dobras diagonais do lencol sobre o corpo alongado */}
        <ellipse cx={540} cy={620} rx={115} ry={145} fill="#f8f8f8" opacity={0.85} />
        <path d="M 380 860 Q 540 780 700 860 Q 670 1240 540 1320 Q 410 1240 380 860 Z" fill="#f0f0f0" opacity={0.75} />
        <path d="M 245 760 Q 420 820 560 790 M 830 890 Q 660 950 510 920 M 230 1220 Q 470 1160 720 1250" stroke="#969696" strokeWidth={12} fill="none" opacity={0.65} />
        {/* manchas organicas irregulares de secrecao escura (piche) vazando no lencol */}
        <path
          d="M 465 865 Q 560 830 645 910 Q 695 1015 620 1110 Q 520 1155 435 1065 Q 405 945 465 865 Z"
          fill="#0a0a0a"
          opacity={0.84}
        />
        <path
          d="M 435 645 Q 495 620 535 675 Q 520 745 455 735 Q 410 700 435 645 Z"
          fill="#101010"
          opacity={0.76}
        />
        <path
          d="M 575 1195 Q 685 1175 730 1275 Q 705 1395 605 1385 Q 535 1320 575 1195 Z"
          fill="#0c0c0c"
          opacity={0.8}
        />
        {/* bandeja metalica de instrumentos no canto inferior direito */}
        <rect x={765} y={1360} width={220} height={150} rx={14} fill="#cccccc" stroke="#222" strokeWidth={6} />
        <line x1={805} y1={1390} x2={935} y2={1480} stroke="#222" strokeWidth={8} />
        <line x1={835} y1={1380} x2={955} y2={1455} stroke="#444" strokeWidth={6} />
        {/* foco cirurgico branco estourado vindo de cima */}
        <radialGradient id="mesa-estouro" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.52} />
          <stop offset="55%" stopColor="#cccccc" stopOpacity={0.14} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.55} />
        </radialGradient>
        <rect x={0} y={0} width={1080} height={1920} fill="url(#mesa-estouro)" />
      </g>
    );
  } else if (modo === 'anatomia') {
    const plano = planoAtual(params, s);
    const [cx, cy, z] = PLANOS_ANAT[plano] ?? PLANOS_ANAT.tronco;
    conteudo = (
      <g transform={`translate(540 960) scale(${z}) translate(${-cx} ${-cy})`}>
        <rect x={-100} y={-100} width={1280} height={2120} fill="#767676" />
        {/* mesa metalica cirurgica */}
        <rect x={110} y={240} width={860} height={1520} rx={18} fill="#9c9c9c" stroke="#1c1c1c" strokeWidth={12} />
        <DespidoTronco frame={frame} />
        {/* luz cirurgica estourada de cima */}
        <radialGradient id="anat-estouro" cx="50%" cy="42%" r="54%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.34} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.48} />
        </radialGradient>
        <rect x={-100} y={-100} width={1280} height={2120} fill="url(#anat-estouro)" />
      </g>
    );
  } else if (modo === 'cavidade') {
    // Camera desce lentamente sobre a cavidade abdominal aberta
    const desceY = interpolate(s, [0, durSeg], [-90, 45], CLAMP);
    conteudo = (
      <g transform={`translate(0 ${desceY})`}>
        <DespidoCavidade frame={frame} />
      </g>
    );
  } else if (modo === 'rosto') {
    const espasmo = espasmoEm >= 0 ? interpolate(s, [espasmoEm, espasmoEm + 0.28], [0, 1], CLAMP) : 0;
    conteudo = (
      <g>
        <DespidoRosto espasmoOlho={espasmo} frame={frame} />
        <TrackingSobre faixa={trackingSobre} frame={frame} />
      </g>
    );
  } else if (modo === 'vazia') {
    // Luz pisca violentamente entre branco estourado e breu total por 3s -> mesa vazia com poca de piche escorrendo
    const piscando = s < piscaAte;
    const fasePisca = Math.floor(frame / 3);
    const brancoEstourado = piscando && random(`pv-${fasePisca}`) > 0.52;
    const breuTotal = piscando && !brancoEstourado;
    const quedaP = quedaEm >= 0 ? interpolate(s, [quedaEm, quedaEm + 0.45], [0, 1], CLAMP) : 0;
    const rotQueda = quedaP * 24;
    const dyQueda = quedaP * 260;

    conteudo = (
      <g transform={`translate(540 ${960 + dyQueda}) rotate(${rotQueda}) translate(-540 -960)`}>
        {brancoEstourado ? (
          <rect x={-200} y={-200} width={1480} height={2320} fill="#f4f4f4" />
        ) : breuTotal ? (
          <rect x={-200} y={-200} width={1480} height={2320} fill="#040404" />
        ) : (
          <>
            <rect x={-200} y={-200} width={1480} height={2320} fill="#242424" />
            {/* mesa cirurgica VAZIA */}
            <polygon points="150,420 930,420 1010,1660 70,1660" fill="#9a9a9a" stroke="#101010" strokeWidth={10} />
            <polygon points="190,460 890,460 950,1590 130,1590" fill="#c2c2c2" />
            {/* marcas de arrasto e poca negra espessa escorrendo pela borda do metal */}
            <path d="M 380 680 Q 540 620 710 740 Q 790 1120 730 1440 Q 540 1540 350 1400 Q 290 1060 380 680 Z" fill="#070707" opacity={0.92} />
            {/* fios grossos de piche escorrendo pela borda inferior da mesa */}
            {[360, 470, 560, 675].map((x, i) => {
              const escorre = interpolate(s, [piscaAte, durSeg], [0, 140 + i * 35], CLAMP);
              return <path key={i} d={`M ${x} 1480 L ${x + (i % 2 ? 12 : -8)} ${1660 + escorre}`} stroke="#050505" strokeWidth={24 - i * 3} strokeLinecap="round" />;
            })}
            {/* luz cirurgica estourada no metal vazio */}
            <radialGradient id="vaz-estouro" cx="50%" cy="42%" r="54%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.44} />
              <stop offset="100%" stopColor="#000000" stopOpacity={0.5} />
            </radialGradient>
            <rect x={-200} y={-200} width={1480} height={2320} fill="url(#vaz-estouro)" />
          </>
        )}
      </g>
    );
  } else if (modo === 'final_chao') {
    // Camera caida no chao, inclinada: pernas invertidas entram no fundo desfocado -> agacha -> rosto com pele nova preenche a tela -> boca abre impossivel
    const faseAgacha = interpolate(s, [agachaEm, agachaEm + 3.4], [0, 1], CLAMP);
    const mostraClose = s >= agachaEm + 3.0;
    const abreBoca = s >= abreBocaEm ? interpolate(s, [abreBocaEm, abreBocaEm + 1.8], [0, 1], CLAMP) : 0;

    conteudo = mostraClose ? (
      <g transform="translate(540 960) rotate(-14) scale(1.16) translate(-540 -960)">
        <DespidoRosto espasmoOlho={1} aberturaBoca={abreBoca} peleNova={true} frame={frame} />
        <TrackingSobre faixa={abreBoca > 0.2 ? 'boca' : 'olhos'} frame={frame} />
      </g>
    ) : (
      <g transform="translate(540 960) rotate(-18) scale(1.15) translate(-540 -960)">
        {/* fundo cinzento desfocado da sala visto do nivel do chao */}
        <rect x={-200} y={-200} width={1480} height={1200} fill="#464646" />
        <rect x={-200} y={980} width={1480} height={1140} fill="#262626" />
        {/* pes da mesa cirurgica ao fundo */}
        <rect x={160} y={480} width={45} height={540} fill="#181818" />
        <rect x={860} y={480} width={45} height={540} fill="#181818" />
        <rect x={120} y={430} width={820} height={70} fill="#888888" />
        {/* poca de piche no piso */}
        <ellipse cx={540} cy={1280} rx={360} ry={110} fill="#080808" opacity={0.85} />

        {/* PERNAS LONGAS E INVERTIDAS ENTRANDO E SE AGACHANDO LENTAMENTE */}
        <g transform={`translate(540 ${980 + faseAgacha * 220}) scale(${0.65 + faseAgacha * 0.72})`}>
          {/* perna esquerda com joelho invertido dobrado para tras */}
          <path d="M -95 -620 L -195 -310 L -115 20 L -65 20 L -135 -300 L -45 -610 Z" fill="#9a9a9a" stroke="#101010" strokeWidth={8} />
          {/* perna direita com joelho invertido */}
          <path d="M 95 -620 L 195 -310 L 115 20 L 65 20 L 135 -300 L 45 -610 Z" fill="#8e8e8e" stroke="#101010" strokeWidth={8} />
          {/* tronco agachando e cabeca baixando em direcao a lente */}
          <ellipse cx={0} cy={-640 + faseAgacha * 190} rx={125} ry={175} fill="#b8b8b8" stroke="#101010" strokeWidth={8} />
          <ellipse cx={0} cy={-490 + faseAgacha * 290} rx={92} ry={122} fill="#dcdcdc" stroke="#080808" strokeWidth={8} />
          {/* olhos brilhando na sombra */}
          <circle cx={-34} cy={-505 + faseAgacha * 290} r={16} fill="#080808" />
          <circle cx={34} cy={-505 + faseAgacha * 290} r={16} fill="#080808" />
          <circle cx={-34} cy={-505 + faseAgacha * 290} r={8} fill="#f0f0f0" />
          <circle cx={34} cy={-505 + faseAgacha * 290} r={8} fill="#f0f0f0" />
        </g>
        <TrackingSobre faixa="olhos" frame={frame} />
      </g>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 1920"
        style={{
          filter: `brightness(${brilho}) blur(${pulsoFoco}px)`,
        }}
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
            <rect x={0} y={0} width={1080} height={1920} fill="#777" opacity={neve * 0.88} />
            <rect x={0} y={0} width={1080} height={1920} filter={`url(#${neveId})`} opacity={Math.min(1, neve * 1.15)} />
          </g>
        )}
      </svg>
      {osd && neve < 0.82 && <OsdNecropsia hora={hora} frame={frame} tremendo={modo === 'vazia' || modo === 'final_chao'} />}
    </AbsoluteFill>
  );
}
