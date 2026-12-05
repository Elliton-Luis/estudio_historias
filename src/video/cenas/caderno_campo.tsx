import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, num, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Mesa de trabalho de um naturalista do oculto / pesquisador: iluminacao pontual amarelada, caderno de capa dura aberto, anotacoes de campo, esboco de ondas sonoras e relogio mecanico.',
  segundos: 6,
  params: {
    modo: 'fechamento',
    titulo: 'NATT-SKAKARE',
    sublinhar_em: 2.5,
    apagar_em: 5.2,
    relogio: '05:55',
    planos: [['onda', 0], ['conclusao', 2.2], ['geral', 4.5]],
  },
};

const COR_MESA = '#0e0c0a';
const COR_PAPEL = '#e2dac6';
const COR_PAPEL_SOMBRA = '#c8bea8';
const COR_TINTA = '#1a1815';
const COR_GRAFITE = '#4a4742';
const COR_VERMELHO = '#8b2218';

type Enquadramento = { x: number; y: number; esc: number; dx?: number; dy?: number; desc?: number };

const PLANOS: Record<string, Enquadramento> = {
  geral: { x: 540, y: 960, esc: 1.0, desc: 0.04 },
  topo: { x: 530, y: 540, esc: 1.75, dx: 15, desc: 0.08 },
  gravador: { x: 240, y: 310, esc: 2.3, dx: -10, desc: 0.08 },
  esboco: { x: 520, y: 740, esc: 1.75, dy: 15, desc: 0.08 },
  onda: { x: 540, y: 800, esc: 1.85, dx: -15, desc: 0.08 },
  conclusao: { x: 530, y: 1020, esc: 1.6, dx: 15, desc: 0.08 },
  margem: { x: 540, y: 1220, esc: 1.9, dx: -15, desc: 0.08 },
  relogio: { x: 820, y: 260, esc: 2.8, desc: 0.12 },
};

// params:
//   modo             "abertura" | "fechamento"
//   variante         "natt_skakare" (padrao) | "ekko_vav"
//   titulo           nome da criatura nordica (padrao "NATT-SKAKARE")
//   luminaria_em     s em que a luminaria acende (-1 = ja acesa)
//   sublinhar_em     s em que a caneta risca/sublinha a frase de sobrevivencia (-1 = ja sublinhado ou nao sublinha)
//   fecha_em         s em que o caderno fecha de uma vez (-1 = aberto)
//   apagar_em        s em que a luminaria apaga cortando para o escuro (-1 = nao apaga)
//   relogio          horario no relogio da mesa (padrao "05:55")
//   tremor           0..1 intensidade do movimento organico da camera na mao
//   planos           cortes de camera: [["onda", 0], ["conclusao", 2.5]]
export default function CenaCadernoCampo({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const modo = txt(params, 'modo', 'fechamento');
  const variante = txt(params, 'variante', 'natt_skakare');
  const titulo = txt(params, 'titulo', 'NATT-SKAKARE');
  const relogio = txt(params, 'relogio', '05:55');
  const luminariaEm = num(params, 'luminaria_em', -1);
  const sublinharEm = num(params, 'sublinhar_em', -1);
  const fechaEm = num(params, 'fecha_em', -1);
  const apagarEm = num(params, 'apagar_em', -1);
  const intensidadeTremor = num(params, 'tremor', 0.45);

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

  const tx = (random(`caderno-tx-${Math.floor(frame / 2)}`) - 0.5) * 9 * intensidadeTremor;
  const ty = (random(`caderno-ty-${Math.floor(frame / 2)}`) - 0.5) * 7 * intensidadeTremor;
  const rot = (random(`caderno-r-${Math.floor(frame / 3)}`) - 0.5) * 0.45 * intensidadeTremor;

  const luzApagada = apagarEm >= 0 && t >= apagarEm;
  const luzInicio = luminariaEm >= 0
    ? (t >= luminariaEm ? interpolate(t, [luminariaEm, luminariaEm + 0.15], [0, 1], CLAMP) : 0)
    : (modo === 'abertura' ? interpolate(t, [0.05, 0.25], [0, 1], CLAMP) : 1);
  const opacidadeGeral = luzApagada ? 0 : luzInicio;
  const cadernoFechado = fechaEm >= 0 && t >= fechaEm;

  const sublinhadoProgresso = sublinharEm < 0
    ? (modo === 'fechamento' ? 1 : 0)
    : interpolate(t, [sublinharEm, sublinharEm + 0.6], [0, 1], CLAMP);

  return (
    <AbsoluteFill style={{ background: '#050403', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 48% 46%, rgba(255, 230, 160, 0.42) 0%, rgba(180, 140, 80, 0.18) 45%, rgba(10, 8, 6, 0.96) 78%)',
          opacity: opacidadeGeral,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />

      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ opacity: opacidadeGeral }}
      >
        <defs>
          <filter id="sombra-caderno" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="15" dy="25" stdDeviation="28" floodColor="#000" floodOpacity="0.85" />
          </filter>
          <linearGradient id="degrade-papel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c5baa2" />
            <stop offset="6%" stopColor={COR_PAPEL} />
            <stop offset="94%" stopColor={COR_PAPEL} />
            <stop offset="100%" stopColor={COR_PAPEL_SOMBRA} />
          </linearGradient>
        </defs>

        <g transform={`translate(${camX + tx}, ${camY + ty}) scale(${camEsc}) rotate(${rot}, 540, 960)`}>
          <rect x="-500" y="-500" width="2080" height="2920" fill={COR_MESA} />
          {Array.from({ length: 18 }, (_, i) => (
            <line
              key={i}
              x1={-200}
              y1={i * 115}
              x2={1280}
              y2={i * 115 + 25}
              stroke="#16130f"
              strokeWidth={3}
              opacity={0.6}
            />
          ))}

          <g transform="translate(80, 220) rotate(-8)">
            {variante === 'ekko_vav' ? (
              /* Gravador portatil / celular com arquivo pausado */
              <g>
                <rect width="170" height="260" rx="16" fill="#181818" stroke="#3a3630" strokeWidth={5} />
                <rect x="14" y="24" width="142" height="190" fill="#0d0f12" rx="4" />
                <text x="85" y="60" fill="#8fa3b8" fontSize="13" fontFamily="monospace" textAnchor="middle">REC_012.MP4</text>
                <circle cx="85" cy="125" r="28" fill="none" stroke="#c8d4e0" strokeWidth={3} />
                <polygon points="78,112 102,125 78,138" fill="#c8d4e0" />
                <text x="85" y="190" fill="#6b7a8c" fontSize="12" fontFamily="monospace" textAnchor="middle">PAUSADO 00:00</text>
              </g>
            ) : (
              <g>
                <rect width="210" height="135" rx="10" fill="#201e1b" stroke="#36322c" strokeWidth={4} />
                <rect x="25" y="25" width="160" height="85" fill="#f4ebd9" rx="4" />
                <circle cx="65" cy="68" r="16" fill="#201e1b" />
                <circle cx="145" cy="68" r="16" fill="#201e1b" />
                <line x1="82" y1="68" x2="128" y2="68" stroke="#36322c" strokeWidth={3} />
                <text x="105" y="48" fill="#1b1814" fontSize="13" fontFamily="Courier, monospace" fontWeight="bold" textAnchor="middle">
                  CASO 07 · AUDIO
                </text>
              </g>
            )}
          </g>

          <g transform="translate(820, 260) rotate(14)">
            <rect x="-18" y="-95" width="36" height="190" fill="#3b2616" stroke="#23150a" strokeWidth={3} rx="4" />
            <circle cx="0" cy="0" r="54" fill="#8c8880" stroke="#333" strokeWidth={4} />
            <circle cx="0" cy="0" r="46" fill="#eae4d4" />
            {Array.from({ length: 12 }, (_, i) => {
              const rad = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={Math.sin(rad) * 36}
                  y1={-Math.cos(rad) * 36}
                  x2={Math.sin(rad) * 42}
                  y2={-Math.cos(rad) * 42}
                  stroke="#2b2823"
                  strokeWidth={i % 3 === 0 ? 3 : 1.5}
                />
              );
            })}
            <line x1="0" y1="0" x2="-26" y2="-12" stroke="#111" strokeWidth={3.5} strokeLinecap="round" />
            <line x1="0" y1="0" x2="18" y2="24" stroke="#111" strokeWidth={4.5} strokeLinecap="round" />
            <circle cx="0" cy="0" r="4" fill="#8b2218" />
            <text x="0" y="28" fill="#444" fontSize="10" fontFamily="monospace" textAnchor="middle">{relogio}</text>
          </g>

          <g transform="translate(930, 880) rotate(165)">
            <polygon points="0,0 8,-28 14,-28 6,0" fill="#d2963b" stroke="#7a4f15" strokeWidth={2} />
            <polygon points="0,0 3,-10 6,0" fill="#2b2926" />
            <rect x="0" y="-380" width="14" height="352" fill="#d2963b" stroke="#7a4f15" strokeWidth={2} />
            <rect x="0" y="-410" width="14" height="30" fill="#b85b5b" rx="2" />
          </g>

          <circle cx="160" cy="1680" r="75" fill="none" stroke="#2c2118" strokeWidth={8} opacity={0.28} />

          <g transform="translate(130, 420) rotate(-1.5)" filter="url(#sombra-caderno)">
            <rect x="-24" y="-24" width="848" height="1268" rx="14" fill="#181512" stroke="#0a0908" strokeWidth={6} />
            <line x1="0" y1="-20" x2="0" y2="1240" stroke="#2e261f" strokeWidth={12} />
            {cadernoFechado ? (
              /* Caderno de capa dura fechado de uma vez sobre a mesa */
              <g>
                <rect x="0" y="0" width="820" height="1220" rx="10" fill="#1c1916" stroke="#0c0b09" strokeWidth={6} />
                <rect x="28" y="0" width="8" height="1220" fill="#2c2620" />
                <rect x="280" y="200" width="260" height="75" fill="#d8cfb8" rx="2" />
                <text x="410" y="246" fill={COR_TINTA} fontFamily="'Courier New', monospace" fontSize="24" fontWeight="bold" textAnchor="middle">
                  REGISTRO #12
                </text>
              </g>
            ) : (
              <g>
            <rect x="0" y="0" width="800" height="1220" fill="url(#degrade-papel)" rx="4" />

            {Array.from({ length: 26 }, (_, i) => (
              <line
                key={i}
                x1={45}
                y1={140 + i * 42}
                x2={760}
                y2={140 + i * 42}
                stroke="#b5aba0"
                strokeWidth={1.5}
                opacity={0.45}
              />
            ))}

            <line x1="120" y1="20" x2="120" y2="1200" stroke="#c07870" strokeWidth={2} opacity={0.55} />

            <text
              x="145"
              y="95"
              fill={COR_TINTA}
              fontFamily="'Courier New', Courier, monospace"
              fontSize="44"
              fontWeight="bold"
              letterSpacing="0.14em"
            >
              {titulo}
            </text>
            <text
              x="145"
              y="125"
              fill={COR_GRAFITE}
              fontFamily="'Courier New', Courier, monospace"
              fontSize="18"
              letterSpacing="0.08em"
            >
              {variante === 'ekko_vav'
                ? 'REGISTRO #12 · ISCA ACÚSTICA DOMÉSTICA'
                : 'CLASSIFICAÇÃO ANÔMALA · REGISTRO RESIDENCIAL NOTURNO'}
            </text>

            {modo === 'fechamento' && variante === 'ekko_vav' && (
              <>
                {/* Esboco rapido, borrado e mal definido como lembranca imprecisa */}
                <g transform="translate(420, 420)" stroke={COR_TINTA} fill="none" strokeLinecap="round" opacity={0.68} style={{ filter: 'blur(2.2px)' }}>
                  {/* Cabeca oval sem olhos com rabiscos sobrepostos */}
                  <ellipse cx="0" cy="-165" rx="32" ry="46" strokeWidth={3} strokeDasharray="18 6 40 4" />
                  {[[-12, -180, 6], [10, -172, 8], [-2, -155, 10], [-14, -145, 5], [12, -140, 7]].map(([cx, cy, r], k) => (
                    <circle key={k} cx={cx} cy={cy} r={r} strokeWidth={2.2} />
                  ))}
                  {/* Tronco parcial e tracos rapidos de costelas */}
                  <path d="M -16 -118 L -13 45 M 16 -118 L 13 30" strokeWidth={2.8} strokeDasharray="30 8" />
                  {Array.from({ length: 6 }, (_, i) => (
                    <path key={i} d={`M -18 ${-92 + i * 20} Q 2 ${-86 + i * 20} 18 ${-92 + i * 20}`} strokeWidth={2.6} />
                  ))}
                  {/* Bracos finos se perdendo na folha */}
                  <path d="M -18 -110 L -45 20 L -38 140" strokeWidth={2.5} opacity={0.75} />
                  <path d="M 18 -110 L 42 25" strokeWidth={2.5} opacity={0.6} />
                  <path d="M -10 55 L -14 170" strokeWidth={2.5} opacity={0.5} />
                </g>

                {/* Duas linhas finais abaixo do desenho */}
                <g transform="translate(145, 720)" fontFamily="'Courier New', Courier, monospace">
                  <text y="0" fill={COR_TINTA} fontSize="26" fontWeight="bold">
                    1,80m — sem olhos. Só bocas.
                  </text>
                  <text y="75" fill={COR_TINTA} fontSize="21" fontWeight="bold">
                    A música não existe fora da sua cabeça.
                  </text>
                  <g transform="translate(0, 118)">
                    <text y="0" fill={COR_VERMELHO} fontSize="22" fontWeight="bold">
                      Se você procurar de onde vem, já perdeu.
                    </text>
                    {sublinhadoProgresso > 0 && (
                      <path
                        d={`M -4 14 Q 250 18 ${545 * sublinhadoProgresso} 14`}
                        fill="none"
                        stroke={COR_VERMELHO}
                        strokeWidth={5}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                </g>
              </>
            )}

            {modo === 'fechamento' && variante !== 'ekko_vav' && (
              <>
                <g transform="translate(145, 175)" fontFamily="'Courier New', Courier, monospace" fontSize="19" fill={COR_TINTA}>
                  <text y="0" fontWeight="bold">02:14 AM — Gatilho sonoro inicial (talher/copo na cozinha)</text>
                  <text y="36" fill={COR_GRAFITE}>04:30 AM — Ressonância física (móveis batendo em ritmo fixo)</text>
                  <text y="72" fill={COR_GRAFITE}>05:48 AM — Colapso falso (vidro simulado, tremor máximo)</text>
                  <text y="108" fontWeight="bold" fill={COR_VERMELHO}>05:55 AM — Corte abrupto: luz do amanhecer toca o assoalho</text>
                </g>

                <g transform="translate(145, 330)">
                  <rect x="0" y="0" width="600" height="150" fill="#d9cfbe" stroke={COR_GRAFITE} strokeWidth={2} opacity={0.6} />
                  <line x1="0" y1="75" x2="600" y2="75" stroke="#b0a594" strokeWidth={1} strokeDasharray="6 4" />
                  <text x="12" y="24" fill={COR_GRAFITE} fontSize="14" fontFamily="monospace">AMPLITUDE SÍSMICA ESTIMADA</text>
                  <path
                    d="M 10 75 Q 40 73 80 75 Q 120 70 160 80 Q 200 60 250 90 Q 300 40 350 110 Q 400 20 460 135 Q 500 10 520 140 L 525 75 L 590 75"
                    fill="none"
                    stroke={COR_TINTA}
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                  />
                  <line x1="525" y1="15" x2="525" y2="135" stroke={COR_VERMELHO} strokeWidth={2} strokeDasharray="4 4" />
                  <text x="532" y="32" fill={COR_VERMELHO} fontSize="13" fontFamily="monospace" fontWeight="bold">05:55 AM (CORTE)</text>
                </g>

                <g transform="translate(145, 540)" fontFamily="'Courier New', Courier, monospace">
                  <text y="0" fill={COR_TINTA} fontSize="28" fontWeight="bold">
                    Não quebrou nada.
                  </text>
                  <text y="42" fill={COR_TINTA} fontSize="24">
                    Ele só queria ouvir você perder o controle.
                  </text>

                  <g transform="translate(0, 115)">
                    <text y="0" fill={COR_VERMELHO} fontSize="27" fontWeight="bold" letterSpacing="0.02em">
                      Se você sentir medo, ele volta na noite seguinte.
                    </text>
                    {sublinhadoProgresso > 0 && (
                      <path
                        d={`M -4 14 Q 280 18 ${620 * sublinhadoProgresso} 14`}
                        fill="none"
                        stroke={COR_VERMELHO}
                        strokeWidth={5}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                </g>

                <g transform="translate(145, 780)" fontFamily="'Courier New', Courier, monospace">
                  <text y="0" fill={COR_GRAFITE} fontSize="21" fontStyle="italic">
                    Casa vizinha vazia hoje. Ele ficou aqui.
                  </text>
                  <line x1="-5" y1="-8" x2="510" y2="-6" stroke={COR_GRAFITE} strokeWidth={3} opacity={0.75} />
                  <line x1="5" y1="-4" x2="495" y2="-10" stroke={COR_GRAFITE} strokeWidth={2} opacity={0.5} />
                  <path d="M 525 -8 Q 560 -15 580 30 L 575 22 M 580 30 L 588 24" fill="none" stroke={COR_GRAFITE} strokeWidth={2.5} />
                  <text x="490" y="65" fill={COR_GRAFITE} fontSize="16" fontWeight="bold">VAGANDO</text>
                </g>

                <g transform="translate(480, 1120)" fontFamily="'Courier New', Courier, monospace" opacity={0.75}>
                  <rect x="-10" y="-26" width="260" height="42" fill="none" stroke={COR_GRAFITE} strokeWidth={3} strokeDasharray="8 6" />
                  <text x="120" y="2" fill={COR_GRAFITE} fontSize="17" fontWeight="bold" textAnchor="middle">
                    PROTOCOLO ARQUIVADO
                  </text>
                </g>
              </>
            )}

            {modo === 'abertura' && (
              <g transform="translate(145, 220)" fontFamily="'Courier New', Courier, monospace" opacity={0.6}>
                <text y="0" fill={COR_GRAFITE} fontSize="22">{variante === 'ekko_vav' ? 'REGISTRO DE CAMPO Nº 12' : 'REGISTRO DE CAMPO Nº 104'}</text>
                <text y="40" fill={COR_GRAFITE} fontSize="18">FONTE: GRAVAÇÃO DOMÉSTICA RECUPERADA</text>
              </g>
            )}
              </g>
            )}
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
}
