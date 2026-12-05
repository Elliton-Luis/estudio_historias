import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';
import { planoAtual } from '../lib/planos.ts';

export const exemplo: Exemplo = {
  descricao:
    'Gravacao residencial VHS-C em 4:3 (ANEXO #004-A): sala escura com janela vedada por jornal e fita isolante, TV com alerta civil, morador no chao seguindo protocolo, fita descolando, rosto do vizinho na fresta e contato visual com a luz palida.',
  segundos: 14,
  params: {
    tarja: 'ANEXO #004-A // REGISTRO RESIDENCIAL RECUPERADO — 23:49',
    fase: 'fresta',
    jornal_cai_em: 0.4,
    tapa_ouvido_em: 1.8,
    vizinho_em: 3.8,
    olha_em: 7.5,
    levanta_em: 8.8,
    porta_em: 10.2,
    neve_em: 12.2,
    planos: [
      ['geral', 0],
      ['janela', 3.6],
      ['morador', 7.2],
      ['geral', 8.8],
    ],
  },
};

const ENQUADRAMENTOS: Record<string, { x: number; y: number; s: number }> = {
  geral: { x: 510, y: 382, s: 1 },
  janela: { x: 470, y: 265, s: 1.55 },
  morador: { x: 470, y: 515, s: 1.65 },
  tv: { x: 165, y: 455, s: 1.85 },
  porta: { x: 835, y: 410, s: 1.45 },
};

// params:
//   tarja           texto no canto superior esquerdo
//   fase            "lacrada" (janela vedada, fita descola) | "fresta" (jornal cai, vizinho no vidro, morador olha e sai)
//   descola_em      s em que a fita isolante no canto superior direito comeca a descolar (fase lacrada)
//   jornal_cai_em   s em que a folha de jornal cai no chao (fase fresta)
//   tapa_ouvido_em  s em que o morador fecha os olhos e aperta as orelhas (fase fresta)
//   vizinho_em      s em que o vizinho controlado encosta o rosto no vidro descoberto (fase fresta)
//   olha_em         s em que o morador olha para a fresta da janela e recebe a luz nos olhos (fase fresta)
//   levanta_em      s em que o morador fica de pe com rosto vazio e sorriso (fase fresta)
//   porta_em        s em que o morador caminha ate a porta da sala (fase fresta)
//   neve_em         s em que corta para chuvisco pesado de VHS (-1 = nunca)
//   planos          cortes de camera: [["geral",0],["janela",3.5]] (geral | janela | morador | tv | porta)
export default function CenaAnexo004A({ params }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const tarja = txt(params, 'tarja', 'ANEXO #004-A // REGISTRO RESIDENCIAL RECUPERADO — 23:49');
  const fase = txt(params, 'fase', 'lacrada');
  const descolaEm = num(params, 'descola_em', 7.0);
  const jornalCaiEm = num(params, 'jornal_cai_em', 0.4);
  const tapaOuvidoEm = num(params, 'tapa_ouvido_em', 1.8);
  const vizinhoEm = num(params, 'vizinho_em', 3.8);
  const olhaEm = num(params, 'olha_em', 7.5);
  const levantaEm = num(params, 'levanta_em', 8.8);
  const portaEm = num(params, 'porta_em', 10.2);
  const neveEm = num(params, 'neve_em', -1);

  if (neveEm >= 0 && t >= neveEm) {
    return (
      <AbsoluteFill style={{ background: '#08080a' }}>
        <svg width="100%" height="100%" viewBox="0 0 1020 765">
          {Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={0}
              y={random(`a4-nv-y-${frame}-${i}`) * 765}
              width={1020}
              height={4 + random(`a4-nv-h-${frame}-${i}`) * 26}
              fill="#e4ecff"
              opacity={0.22 + random(`a4-nv-o-${frame}-${i}`) * 0.55}
            />
          ))}
        </svg>
      </AbsoluteFill>
    );
  }

  const plano = planoAtual(params, t, 'geral');
  const cam = ENQUADRAMENTOS[plano] ?? ENQUADRAMENTOS.geral;
  const tremorX = (random(`a4-tx-${Math.floor(frame / 2)}`) - 0.5) * 2.5;
  const tremorY = (random(`a4-ty-${Math.floor(frame / 2)}`) - 0.5) * 2.5;

  // Estados da janela e iluminacao
  const fitaDescolada =
    fase === 'lacrada'
      ? interpolate(t, [descolaEm, descolaEm + 2.5], [0, 1], CLAMP)
      : 1;
  const jornalCaiu = fase === 'fresta' && t >= jornalCaiEm;
  const jornalQuedaProg = jornalCaiu ? interpolate(t, [jornalCaiEm, jornalCaiEm + 0.9], [0, 1], CLAMP) : 0;

  const luzFresta = jornalCaiu
    ? interpolate(t, [jornalCaiEm, jornalCaiEm + 0.5], [0.45, 0.95], CLAMP)
    : 0.28 + fitaDescolada * 0.25;

  // Estados do morador
  const tapandoOuvido = fase === 'fresta' && t >= tapaOuvidoEm && t < levantaEm;
  const olhouParaCima = fase === 'fresta' && t >= olhaEm;
  const levantou = fase === 'fresta' && t >= levantaEm;
  const indoPorta = fase === 'fresta' && t >= portaEm;

  const respira = Math.sin(t * 2.4) * 3;
  const levantaProg = levantou ? interpolate(t, [levantaEm, levantaEm + 1.1], [0, 1], CLAMP) : 0;
  const andaProg = indoPorta ? interpolate(t, [portaEm, portaEm + 1.8], [0, 1], CLAMP) : 0;

  const moradorX = interpolate(andaProg, [0, 1], [470, 760]);
  const moradorY = interpolate(levantaProg, [0, 1], [590, 485]);

  // Vizinho no vidro
  const vizinhoProg =
    fase === 'fresta' && vizinhoEm >= 0 && t >= vizinhoEm
      ? interpolate(t, [vizinhoEm, vizinhoEm + 0.8], [0, 1], CLAMP)
      : 0;

  // Reflexo branco leitoso estourando no rosto do morador ao olhar
  const flashOlho =
    olhouParaCima && t < levantaEm + 0.4
      ? interpolate(t, [olhaEm, olhaEm + 0.25, levantaEm + 0.4], [0.2, 0.95, 0.25], CLAMP)
      : 0;

  // Barra vermelha na TV pulsando suavemente
  const tvPulso = 0.72 + Math.sin(t * 4.5) * 0.22;

  return (
    <AbsoluteFill style={{ background: '#07090e', overflow: 'hidden' }}>
      <svg width="100%" height="100%" viewBox="0 0 1020 765">
        <defs>
          <radialGradient id="luzPalida" cx="55%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#e8f3ff" stopOpacity={luzFresta} />
            <stop offset="45%" stopColor="#8bb6e8" stopOpacity={luzFresta * 0.42} />
            <stop offset="100%" stopColor="#090d16" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="feixeChao" x1="0%" y1="0%" x2="15%" y2="100%">
            <stop offset="0%" stopColor="#d8ebff" stopOpacity={0.55 * luzFresta} />
            <stop offset="100%" stopColor="#5b86ba" stopOpacity={0.05} />
          </linearGradient>
        </defs>

        <g
          transform={`translate(${510 + tremorX}, ${382 + tremorY}) scale(${cam.s}) translate(${-cam.x}, ${-cam.y})`}
        >
          {/* Parede da sala escura */}
          <rect x="0" y="0" width="1020" height="585" fill="#131720" />
          {/* Rodape */}
          <rect x="0" y="572" width="1020" height="16" fill="#0b0e14" />
          {/* Piso */}
          <polygon points="0,588 1020,588 1020,765 0,765" fill="#1b202b" />
          {/* Linhas de claridade dura no piso */}
          <polygon
            points={jornalCaiu ? '370,588 640,588 730,765 290,765' : '380,588 415,588 430,765 365,765'}
            fill="url(#feixeChao)"
          />
          {!jornalCaiu && (
            <>
              <polygon points="480,588 505,588 525,765 480,765" fill="url(#feixeChao)" />
              {fitaDescolada > 0.1 && (
                <polygon
                  points="575,588 615,588 655,765 595,765"
                  fill="url(#feixeChao)"
                  opacity={fitaDescolada}
                />
              )}
            </>
          )}

          {/* Relogio de parede */}
          <g transform="translate(275, 165)">
            <circle cx="0" cy="0" r="32" fill="#1e2430" stroke="#3c4659" strokeWidth="4" />
            <circle cx="0" cy="0" r="25" fill="#c7d0df" opacity="0.55" />
            <line x1="0" y1="0" x2="-6" y2="-13" stroke="#111" strokeWidth="3" strokeLinecap="round" />
            <line
              x1="0"
              y1="0"
              x2={Math.sin(t * 0.4) * 18}
              y2={-Math.cos(t * 0.4) * 18}
              stroke="#111"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* TV antiga no canto esquerdo com barra vermelha de alerta civil */}
          <g transform="translate(82, 395)">
            {/* Movel da TV */}
            <rect x="0" y="110" width="165" height="82" fill="#171210" stroke="#2d231e" strokeWidth="2" />
            {/* Carcaca TV */}
            <rect x="14" y="0" width="136" height="110" rx="8" fill="#1c1f26" stroke="#363d4a" strokeWidth="3" />
            <rect x="24" y="12" width="96" height="78" rx="6" fill="#0d0f14" />
            {/* Barra vermelha de alerta civil na tela */}
            <rect x="26" y="20" width="92" height="18" fill="#b71c1c" opacity={tvPulso} />
            <rect x="30" y="46" width="84" height="6" fill="#e0e0e0" opacity="0.45" />
            <rect x="30" y="58" width="66" height="5" fill="#e0e0e0" opacity="0.32" />
            <rect x="30" y="69" width="74" height="5" fill="#e0e0e0" opacity="0.32" />
            {/* Botoes laterais */}
            <circle cx="134" cy="30" r="5" fill="#464d5c" />
            <circle cx="134" cy="48" r="5" fill="#464d5c" />
            <rect x="128" y="66" width="12" height="20" fill="#2c313b" />
          </g>

          {/* Grande janela central vedada com jornal e fita isolante */}
          <g transform="translate(335, 115)">
            {/* Moldura */}
            <rect x="0" y="0" width="310" height="295" fill="#0d1320" stroke="#2c3442" strokeWidth="10" />
            {/* Brilho externo azulado atras do vidro */}
            <rect x="8" y="8" width="294" height="279" fill="#9bc4f2" opacity={0.22 + luzFresta * 0.45} />

            {/* Quadrante superior direito (onde o jornal descola / cai) */}
            <rect
              x="156"
              y="10"
              width="144"
              height="136"
              fill={jornalCaiu ? '#d6ebff' : '#2a2e38'}
              opacity={jornalCaiu ? 0.88 : 0.92}
            />

            {/* Vizinho controlado encostado no vidro descoberto */}
            {vizinhoProg > 0 && (
              <g transform="translate(228, 92)" opacity={vizinhoProg}>
                {/* Ombros e pescoco */}
                <path d="M -42 54 Q -36 16 0 14 Q 36 16 42 54 Z" fill="#1d2430" />
                {/* Cabeca palida */}
                <ellipse cx="0" cy="-14" rx="28" ry="34" fill="#a8bed6" stroke="#1a2230" strokeWidth="2" />
                {/* Olhos completamente dilatados */}
                <circle cx="-11" cy="-20" r="6.5" fill="#05070b" />
                <circle cx="11" cy="-20" r="6.5" fill="#05070b" />
                <circle cx="-10" cy="-22" r="1.6" fill="#eef6ff" />
                <circle cx="12" cy="-22" r="1.6" fill="#eef6ff" />
                {/* Sorriso vazio */}
                <path d="M -13 2 Q 0 13 13 2" fill="none" stroke="#11161f" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}

            {/* Folhas de jornal coladas na janela */}
            {/* Esq sup */}
            <rect x="10" y="10" width="142" height="136" fill="#707784" opacity="0.88" />
            <line x1="22" y1="30" x2="136" y2="30" stroke="#3c424d" strokeWidth="4" />
            <line x1="22" y1="48" x2="120" y2="48" stroke="#3c424d" strokeWidth="3" />
            <line x1="22" y1="64" x2="138" y2="64" stroke="#3c424d" strokeWidth="3" />
            {/* Esq inf */}
            <rect x="10" y="150" width="142" height="135" fill="#686f7c" opacity="0.9" />
            <line x1="22" y1="175" x2="136" y2="175" stroke="#3c424d" strokeWidth="4" />
            <line x1="22" y1="196" x2="118" y2="196" stroke="#3c424d" strokeWidth="3" />
            {/* Dir inf */}
            <rect x="156" y="150" width="144" height="135" fill="#6c7380" opacity="0.9" />
            <line x1="168" y1="175" x2="282" y2="175" stroke="#3c424d" strokeWidth="4" />
            <line x1="168" y1="196" x2="265" y2="196" stroke="#3c424d" strokeWidth="3" />

            {/* Folha dir sup (que descola e depois cai no chao) */}
            {!jornalCaiu && (
              <g
                transform={`translate(${fitaDescolada * 4}, ${fitaDescolada * 6}) rotate(${fitaDescolada * 3.5}, 156, 146)`}
              >
                <rect x="156" y="10" width="144" height="136" fill="#747b88" opacity="0.9" />
                <line x1="168" y1="32" x2="280" y2="32" stroke="#3c424d" strokeWidth="4" />
                <line x1="168" y1="52" x2="262" y2="52" stroke="#3c424d" strokeWidth="3" />
                {/* Fita isolante preta no canto superior direito descolando */}
                <path
                  d={`M 255 4 L 302 22 L ${296 - fitaDescolada * 16} ${34 + fitaDescolada * 18} L 248 16 Z`}
                  fill="#0b0c10"
                />
              </g>
            )}

            {/* Fitas isolantes pretas segurando os demais jornais */}
            <rect x="2" y="138" width="306" height="14" fill="#0c0d11" />
            <rect x="148" y="4" width="14" height="286" fill="#0c0d11" />
            <polygon points="4,4 58,28 52,38 0,14" fill="#0c0d11" />
            <polygon points="4,284 56,262 62,272 10,294" fill="#0c0d11" />
            <polygon points="304,284 252,262 246,272 298,294" fill="#0c0d11" />
          </g>

          {/* Folha de jornal caindo no chao (fase fresta) */}
          {jornalCaiu && (
            <g
              transform={`translate(${540 + jornalQuedaProg * 15}, ${interpolate(jornalQuedaProg, [0, 1], [230, 610])}) rotate(${interpolate(jornalQuedaProg, [0, 1], [6, 38])})`}
            >
              <rect x="-55" y="-38" width="110" height="76" fill="#7c8594" stroke="#2d333d" strokeWidth="2" />
              <line x1="-42" y1="-18" x2="36" y2="-18" stroke="#3c424d" strokeWidth="4" />
              <line x1="-42" y1="0" x2="24" y2="0" stroke="#3c424d" strokeWidth="3" />
            </g>
          )}

          {/* Porta da sala trancada a direita */}
          <g transform="translate(765, 165)">
            <rect x="0" y="0" width="175" height="422" fill="#231c18" stroke="#3b302a" strokeWidth="8" />
            <rect x="20" y="26" width="135" height="160" fill="#1b1512" stroke="#2e2520" strokeWidth="3" />
            <rect x="20" y="212" width="135" height="180" fill="#1b1512" stroke="#2e2520" strokeWidth="3" />
            {/* Macaneta e tranca metalica */}
            <circle cx="24" cy="225" r="8" fill="#8b929e" />
            <rect x="14" y="196" width="24" height="10" rx="2" fill="#9ea6b3" />
          </g>

          {/* Luz palida celeste inundando a sala */}
          <rect x="0" y="0" width="1020" height="765" fill="url(#luzPalida)" />

          {/* Morador */}
          <g transform={`translate(${moradorX}, ${moradorY})`}>
            {!levantou ? (
              // Sentado no chao encostado na parede abaixo da janela, olhando para os pes
              <g transform={`translate(0, ${respira})`}>
                {/* Pernas e joelhos dobrados */}
                <path d="M -38 22 L -18 -26 L 14 -24 L 34 22 Z" fill="#273142" stroke="#10151d" strokeWidth="2" />
                <ellipse cx="-26" cy="24" rx="14" ry="7" fill="#151820" />
                <ellipse cx="26" cy="24" rx="14" ry="7" fill="#151820" />
                {/* Tronco */}
                <path d="M -32 10 Q -36 -55 0 -62 Q 36 -55 32 10 Z" fill="#3a4559" stroke="#141922" strokeWidth="2" />
                {/* Bracos: tapando os ouvidos ou nos joelhos */}
                {tapandoOuvido ? (
                  <>
                    <path d="M -28 -44 L -36 -82 L -20 -96" fill="none" stroke="#4f5d75" strokeWidth="12" strokeLinecap="round" />
                    <path d="M 28 -44 L 36 -82 L 20 -96" fill="none" stroke="#4f5d75" strokeWidth="12" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <path d="M -26 -42 L -22 -12 L -10 -10" fill="none" stroke="#4f5d75" strokeWidth="11" strokeLinecap="round" />
                    <path d="M 26 -42 L 22 -12 L 10 -10" fill="none" stroke="#4f5d75" strokeWidth="11" strokeLinecap="round" />
                  </>
                )}
                {/* Cabeca: baixa olhando pros pes, ou levantada olhando pra janela */}
                <g transform={`translate(0, ${olhouParaCima ? -98 : -78})`}>
                  <circle cx="0" cy="0" r="24" fill="#8b9ab0" stroke="#151b24" strokeWidth="2" />
                  {olhouParaCima ? (
                    <>
                      {/* Olhos arregalados com reflexo branco leitoso */}
                      <circle cx="-8" cy="-4" r="5" fill="#ffffff" />
                      <circle cx="8" cy="-4" r="5" fill="#ffffff" />
                      <circle cx="-8" cy="-4" r="2.2" fill="#0d1320" />
                      <circle cx="8" cy="-4" r="2.2" fill="#0d1320" />
                      <ellipse cx="0" cy="9" rx="5" ry="3" fill="#1a2230" />
                    </>
                  ) : (
                    // Cabeca inclinada para baixo (topo do cabelo)
                    <path d="M -22 -4 Q 0 -28 22 -4 Q 0 6 -22 -4 Z" fill="#1b202b" />
                  )}
                </g>
              </g>
            ) : (
              // Em pe com rosto vazio, sorriso e andando para a porta
              <g>
                {/* Pernas andando */}
                <line
                  x1="-10"
                  y1="32"
                  x2={-12 + Math.sin(t * 7) * 14}
                  y2="112"
                  stroke="#202836"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                <line
                  x1="10"
                  y1="32"
                  x2={12 - Math.sin(t * 7) * 14}
                  y2="112"
                  stroke="#202836"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                {/* Tronco */}
                <path d="M -28 36 L -22 -52 Q 0 -60 22 -52 L 28 36 Z" fill="#3a4559" stroke="#141922" strokeWidth="2" />
                {/* Bracos caidos sem tensao */}
                <line x1="-24" y1="-44" x2="-30" y2="24" stroke="#4f5d75" strokeWidth="11" strokeLinecap="round" />
                <line x1="24" y1="-44" x2="30" y2="24" stroke="#4f5d75" strokeWidth="11" strokeLinecap="round" />
                {/* Cabeca com sorriso vazio */}
                <g transform="translate(0, -82)">
                  <circle cx="0" cy="0" r="23" fill="#9fb2cc" stroke="#151b24" strokeWidth="2" />
                  <circle cx="-8" cy="-4" r="4.5" fill="#090d14" />
                  <circle cx="8" cy="-4" r="4.5" fill="#090d14" />
                  <path d="M -10 8 Q 0 16 10 8" fill="none" stroke="#0e131c" strokeWidth="2.8" strokeLinecap="round" />
                </g>
              </g>
            )}
          </g>

          {/* Estouro de luz branca leitosa no instante do contato visual */}
          {flashOlho > 0 && (
            <rect x="0" y="0" width="1020" height="765" fill="#eef6ff" opacity={flashOlho * 0.48} />
          )}
        </g>

        {/* Tarja oficial do anexo */}
        <g transform="translate(36, 52)">
          <rect x="-12" y="-32" width="840" height="46" fill="rgba(0,0,0,0.82)" />
          <text x="0" y="0" fill="#ffffff" fontFamily="'DejaVu Sans Mono', monospace" fontSize="22" fontWeight="bold">
            {tarja}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
