// params:
//   chapeu="A MECÂNICA DA MUDANÇA": subtítulo superior
//   titulo="MENOS RISCO, MAIS BOLSA": título forte em caixa alta
//   esq_topo="PRÊMIO DE RISCO": linha superior do prato esquerdo (que sobe/cede)
//   esq_base="DÓLAR ▼": linha inferior do prato esquerdo
//   dir_topo="PREVISIBILIDADE": linha superior do prato direito (que vence/pesa)
//   dir_base="EQUIPE TRABUCO": linha inferior do prato direito
//   grafico_chapeu="FLUXO COMPRADOR NA B3": subtítulo do cartão de gráfico
//   grafico_titulo="Ibovespa acelera após anúncio": título em serif do gráfico
//   marco="ANÚNCIO": rótulo da linha pontilhada vertical de virada
//   direcao_curva=alta: alta ou queda após o marco
//   selo_valor="+0,63%": selo cravado no fim da curva
//   legenda_tira="": frases opcionais separadas por ; para vídeo sem narração
//   destaque_tira="": palavras para colorir na tira de papel
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, type ExemploCena as Exemplo, type PropsCena } from '../../_base/params.ts';
import {
  COR_COLAGEM as COR,
  ESTILO_MONO,
  ESTILO_SERIF,
  ESTILO_TITULO,
  MesaColagem,
  SOMBRA_PECA,
  clipRecorteColagem,
  power3InOut,
  power4In,
  prog,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Balanca de precisao em papel recortado inclinando entre dois fatores opostos e disparando curva de tendencia com marco pontilhado.',
  segundos: 5,
  params: {
    chapeu: 'A MECÂNICA DO PREGÃO',
    titulo: 'MENOS RISCO, MAIS BOLSA',
    esq_topo: 'PRÊMIO DE RISCO',
    esq_base: 'DÓLAR ▼',
    dir_topo: 'PREVISIBILIDADE',
    dir_base: 'EQUIPE TRABUCO',
    grafico_chapeu: 'FLUXO COMPRADOR NA B3',
    grafico_titulo: 'Ibovespa acelera após anúncio',
    marco: 'ANÚNCIO TRABUCO',
    direcao_curva: 'alta',
    selo_valor: '+0,63%',
  },
};

export default function CenaColagemBalanca({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(3.5, duracao / fps);
  const { texClaro } = useTexturasColagem();

  const chapeu = txt(params, 'chapeu', 'CAUSA E EFEITO');
  const titulo = txt(params, 'titulo', 'O EQUILÍBRIO VIRA');
  const esqTopo = txt(params, 'esq_topo', 'INCERTEZA');
  const esqBase = txt(params, 'esq_base', 'PRESSÃO ▼');
  const dirTopo = txt(params, 'dir_topo', 'CONFIANÇA');
  const dirBase = txt(params, 'dir_base', 'NOVO SINAL');
  const graficoChapeu = txt(params, 'grafico_chapeu', 'RESPOSTA IMEDIATA');
  const graficoTitulo = txt(params, 'grafico_titulo', 'Tendência muda após o marco');
  const marco = txt(params, 'marco', 'MARCO');
  const curvaAlta = txt(params, 'direcao_curva', 'alta').toLowerCase() !== 'queda';
  const seloValor = txt(params, 'selo_valor', '+0,63%');
  const corCurva = curvaAlta ? COR.verde : COR.vermelho;

  const pGiro = power3InOut(prog(t, 0.55, Math.min(1.45, durS * 0.34)));
  const anguloBraco = -13 + 26 * pGiro;
  const rad = (anguloBraco * Math.PI) / 180;
  const dxPrato = Math.cos(rad) * 245;
  const dyPrato = Math.sin(rad) * 245;
  const esqX = 400 - dxPrato;
  const esqY = 160 - dyPrato;
  const dirX = 400 + dxPrato;
  const dirY = 160 + dyPrato;

  const tCurva = Math.min(1.3, durS * 0.28);
  const pCurva = power3InOut(prog(t, tCurva, Math.min(2.0, durS * 0.45)));
  const tSelo = Math.min(3.1, durS * 0.68);
  const pBadge = power4In(prog(t, tSelo, 0.24));

  const dCurva = curvaAlta
    ? 'M 54 196 L 135 190 L 205 204 L 278 184 L 348 188 L 418 142 L 495 118 L 575 94 L 655 68 L 732 54'
    : 'M 54 68 L 135 74 L 205 64 L 278 80 L 348 78 L 418 124 L 495 152 L 575 174 L 655 196 L 732 210';
  const fimY = curvaAlta ? 54 : 210;

  return (
    <MesaColagem
      entrada="esquerda"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira={curvaAlta ? 'verde' : 'vermelho'}
      semente="balanca"
    >
      <div style={{ position: 'absolute', left: 120, top: 225, right: 140 }}>
        <div style={{ ...ESTILO_MONO, fontSize: 22, letterSpacing: '3px', color: COR.tintaSuave, textTransform: 'uppercase' }}>
          {chapeu}
        </div>
        <div
          style={{
            ...ESTILO_TITULO,
            fontSize: titulo.length > 24 ? 46 : 54,
            color: COR.tinta,
            marginTop: 4,
            textTransform: 'uppercase',
          }}
        >
          {titulo}
        </div>
      </div>

      {/* Balanca de precisao */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 350,
          width: 800,
          height: 440,
          filter: SOMBRA_PECA,
        }}
      >
        <svg width={800} height={440} viewBox="0 0 800 440" style={{ overflow: 'visible' }}>
          <defs>
            {texClaro && (
              <pattern id="pat-bal-claro" patternUnits="userSpaceOnUse" width={540} height={540}>
                <image href={texClaro} width={540} height={540} />
              </pattern>
            )}
          </defs>

          <rect x={310} y={392} width={180} height={22} rx={4} fill={COR.tinta} />
          <path d="M386 392 L394 155 L406 155 L414 392 Z" fill={COR.tinta} />

          <g transform={`rotate(${anguloBraco.toFixed(3)} 400 160)`}>
            <rect x={142} y={153} width={516} height={14} rx={7} fill={COR.tinta} />
            <circle cx={155} cy={160} r={10} fill={COR.ouro} />
            <circle cx={645} cy={160} r={10} fill={COR.ouro} />
          </g>
          <circle cx={400} cy={160} r={22} fill={COR.ouro} stroke={COR.tinta} strokeWidth={5} />

          {/* Prato Esquerdo */}
          <g transform={`translate(${esqX.toFixed(2)} ${esqY.toFixed(2)})`}>
            <line x1={0} y1={0} x2={-78} y2={38} stroke={COR.tinta} strokeWidth={2.5} />
            <line x1={0} y1={0} x2={78} y2={38} stroke={COR.tinta} strokeWidth={2.5} />
            <rect
              x={-122}
              y={36}
              width={244}
              height={66}
              rx={6}
              fill={texClaro ? 'url(#pat-bal-claro)' : COR.papelClaro}
              stroke={COR.vermelho}
              strokeWidth={3.5}
            />
            <text x={0} y={64} textAnchor="middle" fill={COR.vermelho} style={{ ...ESTILO_MONO, fontSize: 19, letterSpacing: '1px' }}>
              {esqTopo.slice(0, 18)}
            </text>
            <text x={0} y={89} textAnchor="middle" fill={COR.tinta} style={{ ...ESTILO_TITULO, fontSize: 21 }}>
              {esqBase.slice(0, 18)}
            </text>
            <path d="M-92 102 L92 102 L76 116 L-76 116 Z" fill={COR.tinta} />
          </g>

          {/* Prato Direito */}
          <g transform={`translate(${dirX.toFixed(2)} ${dirY.toFixed(2)})`}>
            <line x1={0} y1={0} x2={-78} y2={34} stroke={COR.tinta} strokeWidth={2.5} />
            <line x1={0} y1={0} x2={78} y2={34} stroke={COR.tinta} strokeWidth={2.5} />
            <rect x={-124} y={32} width={248} height={70} rx={6} fill={COR.verde} />
            <text x={0} y={61} textAnchor="middle" fill={COR.papelClaro} style={{ ...ESTILO_MONO, fontSize: 19, letterSpacing: '1px' }}>
              {dirTopo.slice(0, 18)}
            </text>
            <text x={0} y={88} textAnchor="middle" fill={COR.papelClaro} style={{ ...ESTILO_TITULO, fontSize: 21 }}>
              {dirBase.slice(0, 18)}
            </text>
            <path d="M-92 102 L92 102 L76 116 L-76 116 Z" fill={COR.tinta} />
          </g>
        </svg>
      </div>

      {/* Grafico inferior */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 825,
          width: 800,
          height: 435,
          filter: SOMBRA_PECA,
          transform: 'rotate(-0.6deg)',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: COR.papelClaro,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            clipPath: clipRecorteColagem('bal-curva'),
            padding: '30px 38px',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          <div style={{ ...ESTILO_MONO, fontSize: 21, letterSpacing: '2px', color: COR.tintaSuave }}>
            {graficoChapeu}
          </div>
          <div style={{ ...ESTILO_SERIF, fontSize: graficoTitulo.length > 32 ? 44 : 50, color: COR.tinta }}>
            {graficoTitulo}
          </div>

          <svg width={740} height={265} viewBox="0 0 760 265" style={{ marginTop: 10, overflow: 'visible' }}>
            {[55, 115, 175, 225].map((gy) => (
              <line key={gy} x1={40} y1={gy} x2={735} y2={gy} stroke={COR.tintaLinha} strokeDasharray="6 6" />
            ))}
            <line x1={348} y1={32} x2={348} y2={232} stroke={COR.ouro} strokeWidth={3} strokeDasharray="7 5" />
            <text x={348} y={22} textAnchor="middle" fill={COR.ouro} style={{ ...ESTILO_MONO, fontSize: 18 }}>
              {marco}
            </text>
            <path
              d={dCurva}
              fill="none"
              stroke={corCurva}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={920}
              strokeDashoffset={920 * (1 - pCurva)}
            />
            {pCurva > 0.96 && <circle cx={732} cy={fimY} r={11} fill={corCurva} />}
          </svg>

          {seloValor && t >= tSelo && (
            <div
              style={{
                position: 'absolute',
                right: 36,
                bottom: curvaAlta ? 34 : 180,
                backgroundColor: corCurva,
                color: COR.papelClaro,
                padding: '12px 24px',
                opacity: pBadge,
                transform: `scale(${(1.4 - 0.4 * pBadge).toFixed(3)}) rotate(-2deg)`,
                boxShadow: '0 8px 18px rgba(28, 27, 25, 0.26)',
              }}
            >
              <span style={{ ...ESTILO_SERIF, fontSize: 52, lineHeight: 1 }}>{seloValor}</span>
            </div>
          )}
        </div>
      </div>
    </MesaColagem>
  );
}
