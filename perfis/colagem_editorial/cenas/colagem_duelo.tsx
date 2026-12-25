// params:
//   boletim="BOLETIM DE PREGÃO • B3": linha técnica no topo
//   status="REAÇÃO IMEDIATA": selo curto no canto superior direito
//   topo_chapeu="CÂMBIO COMERCIAL": subtítulo do cartão superior
//   topo_titulo="DÓLAR": nome do indicador superior
//   topo_verbo="RECUA": ação em destaque no cartão superior
//   topo_direcao=queda: queda ou alta (define curva, seta e cor)
//   topo_nota="MOEDA AMERICANA CEDE NO PREGÃO": rodapé do cartão superior
//   base_chapeu="ÍNDICE BOVESPA • FECHAMENTO": subtítulo do cartão inferior
//   base_titulo="IBOVESPA": nome do indicador inferior
//   base_verbo="SOBE": ação do cartão inferior
//   base_direcao=alta: alta ou queda
//   base_valor="+0,63%": número ou dado gigante em serif no cartão inferior
//   etiqueta="GATILHO: EQUIPE ECONÔMICA": fita escura colada entre os dois cartões
//   legenda_tira="": frases opcionais separadas por ; para vídeo sem narração
//   destaque_tira="": palavras para colorir na tira de papel
import { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, type ExemploCena as Exemplo, type PropsCena } from '../../_base/params.ts';
import {
  COR_COLAGEM as COR,
  ESTILO_MONO,
  ESTILO_SERIF,
  ESTILO_TITULO,
  MesaColagem,
  SOMBRA_FOLHA,
  SOMBRA_PECA,
  caminhoBordaRasgadaH,
  clipRecorteColagem,
  expoOut,
  power3InOut,
  power3Out,
  power4In,
  prog,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Gancho em colagem de papel rasgado comparando dois movimentos opostos (ex.: Dolar recua x Ibovespa sobe +0,63%) com etiqueta central de gatilho.',
  segundos: 4.5,
  params: {
    boletim: 'BOLETIM DE PREGÃO • B3',
    status: 'REAÇÃO IMEDIATA',
    topo_chapeu: 'CÂMBIO COMERCIAL (USD/BRL)',
    topo_titulo: 'DÓLAR',
    topo_verbo: 'RECUA',
    topo_direcao: 'queda',
    topo_nota: 'MOEDA AMERICANA CEDE NO PREGÃO',
    base_chapeu: 'ÍNDICE BOVESPA • FECHAMENTO',
    base_titulo: 'IBOVESPA',
    base_verbo: 'SOBE',
    base_direcao: 'alta',
    base_valor: '+0,63%',
    etiqueta: 'GATILHO: EQUIPE DE TRABUCO',
  },
};

function formatarContagem(alvo: string, progresso: number): string {
  const m = alvo.match(/^([^0-9+-]*[+-]?)(\d+)(?:([,.])(\d+))?(.*)$/);
  if (!m) return alvo;
  const [, pref, intStr, sep, decStr, suf] = m;
  if (!decStr && intStr.length <= 1) return alvo;
  const alvoNum = Number(`${intStr}.${decStr ?? '0'}`);
  const atual = alvoNum * progresso;
  const formatado = decStr ? atual.toFixed(decStr.length).replace('.', sep ?? ',') : String(Math.round(atual));
  return `${pref}${formatado}${suf}`;
}

export default function CenaColagemDuelo({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(2.5, duracao / fps);
  const { texClaro } = useTexturasColagem();

  const boletim = txt(params, 'boletim', 'BOLETIM DE PREGÃO');
  const status = txt(params, 'status', 'REAÇÃO IMEDIATA');
  const topoChapeu = txt(params, 'topo_chapeu', 'INDICADOR 01');
  const topoTitulo = txt(params, 'topo_titulo', 'DÓLAR');
  const topoVerbo = txt(params, 'topo_verbo', 'RECUA');
  const topoQueda = txt(params, 'topo_direcao', 'queda').toLowerCase() !== 'alta';
  const topoNota = txt(params, 'topo_nota', 'ALÍVIO NO CÂMBIO COMERCIAL');

  const baseChapeu = txt(params, 'base_chapeu', 'INDICADOR 02');
  const baseTitulo = txt(params, 'base_titulo', 'IBOVESPA');
  const baseVerbo = txt(params, 'base_verbo', 'SOBE');
  const baseAlta = txt(params, 'base_direcao', 'alta').toLowerCase() !== 'queda';
  const baseValorAlvo = txt(params, 'base_valor', '+0,63%');
  const etiqueta = txt(params, 'etiqueta', '');

  const corTopo = topoQueda ? COR.vermelho : COR.verde;
  const corBase = baseAlta ? COR.verde : COR.vermelho;

  const pathTopoRasgado = useMemo(() => caminhoBordaRasgadaH(800, 415, 11, 'duelo-rasgo'), []);

  const pCardTopo = expoOut(prog(t, 0.04, 0.48));
  const pCardBase = expoOut(prog(t, 0.2, 0.52));
  const pCurvaTopo = power3Out(prog(t, 0.3, Math.min(1.5, durS * 0.36)));
  const pCurvaBase = power3InOut(prog(t, Math.min(1.2, durS * 0.28), Math.min(1.35, durS * 0.34)));
  const tEtiqueta = Math.min(2.6, durS * 0.62);
  const pTag = power4In(prog(t, tEtiqueta, 0.22));

  const ptsQueda = [
    [36, 95],
    [130, 88],
    [225, 108],
    [315, 102],
    [410, 148],
    [505, 178],
    [605, 224],
  ];
  const ptsAlta = [
    [36, 225],
    [130, 212],
    [225, 198],
    [315, 206],
    [410, 152],
    [505, 114],
    [605, 72],
  ];
  const ptsTopo = topoQueda ? ptsQueda : ptsAlta;
  const ptsBase = baseAlta ? ptsAlta : ptsQueda;

  const setaY = topoQueda ? -24 + 40 * pCurvaTopo : 20 - 36 * pCurvaTopo;
  const valorExibido = formatarContagem(baseValorAlvo, pCurvaBase);

  return (
    <MesaColagem
      entrada="nenhuma"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira={baseAlta ? 'verde' : 'vermelho'}
      semente="duelo"
    >
      {/* Cabecalho */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 140,
          top: 225,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: `2px solid ${COR.tinta}`,
          paddingBottom: 12,
          opacity: expoOut(prog(t, 0, 0.35)),
        }}
      >
        <span style={{ ...ESTILO_MONO, fontSize: 23, letterSpacing: '2.5px', color: COR.tinta }}>
          {boletim}
        </span>
        <span style={{ ...ESTILO_MONO, fontSize: 21, color: COR.vermelho }}>● {status}</span>
      </div>

      {/* Cartao superior rasgado */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 300,
          width: 800,
          height: 425,
          filter: SOMBRA_PECA,
          opacity: pCardTopo,
          transform: `translateY(${(-70 * (1 - pCardTopo)).toFixed(1)}px) rotate(${(-1.2 + 2 * (1 - pCardTopo)).toFixed(2)}deg)`,
        }}
      >
        <svg width={800} height={430} viewBox="0 0 800 430" style={{ overflow: 'visible' }}>
          <defs>
            {texClaro && (
              <pattern id="pat-duelo-claro" patternUnits="userSpaceOnUse" width={540} height={540}>
                <image href={texClaro} width={540} height={540} />
              </pattern>
            )}
            <clipPath id="clip-duelo-topo">
              <path d={pathTopoRasgado} />
            </clipPath>
          </defs>
          <path d={pathTopoRasgado} fill={texClaro ? 'url(#pat-duelo-claro)' : COR.papelClaro} />
          <g clipPath="url(#clip-duelo-topo)">
            {[90, 150, 210, 270].map((gy) => (
              <line key={gy} x1={36} y1={gy} x2={764} y2={gy} stroke={COR.tintaLinha} strokeDasharray="5 7" />
            ))}
            <path
              d={ptsTopo.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x + 110} ${y + 95}`).join(' ')}
              fill="none"
              stroke={corTopo}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={760}
              strokeDashoffset={760 * (1 - pCurvaTopo)}
            />
          </g>
        </svg>

        <div style={{ position: 'absolute', left: 42, top: 34, right: 42, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ maxWidth: 600 }}>
            <div style={{ ...ESTILO_MONO, fontSize: 23, letterSpacing: '2.5px', color: COR.tintaSuave }}>
              {topoChapeu}
            </div>
            <div
              style={{
                ...ESTILO_TITULO,
                fontSize: `${topoTitulo} ${topoVerbo}`.length > 16 ? 50 : 62,
                color: COR.tinta,
                letterSpacing: '0.5px',
                marginTop: 4,
                lineHeight: 1.05,
              }}
            >
              {topoTitulo} <span style={{ color: corTopo }}>{topoVerbo}</span>
            </div>
          </div>

          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              backgroundColor: corTopo,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transform: `translateY(${setaY.toFixed(1)}px)`,
              boxShadow: '0 6px 12px rgba(28, 27, 25, 0.22)',
            }}
          >
            <svg width={44} height={44} viewBox="0 0 44 44">
              <path
                d={topoQueda ? 'M22 7 L22 35 M10 24 L22 36 L34 24' : 'M22 37 L22 9 M10 20 L22 8 L34 20'}
                stroke={COR.papelClaro}
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
        </div>

        <div style={{ position: 'absolute', left: 42, right: 42, bottom: 52 }}>
          <span style={{ ...ESTILO_MONO, fontSize: 29, color: corTopo }}>
            {topoQueda ? '▼' : '▲'} {topoNota}
          </span>
        </div>
      </div>

      {/* Cartao inferior com destaque gigante */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 765,
          width: 800,
          height: 495,
          filter: SOMBRA_PECA,
          opacity: pCardBase,
          transform: `translateY(${(80 * (1 - pCardBase)).toFixed(1)}px) rotate(${(0.9 - 1.8 * (1 - pCardBase)).toFixed(2)}deg)`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: COR.papelClaro,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            clipPath: clipRecorteColagem('duelo-base'),
            padding: '36px 42px',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div>
              <div style={{ ...ESTILO_MONO, fontSize: 23, letterSpacing: '2.5px', color: COR.tintaSuave }}>
                {baseChapeu}
              </div>
              <div
                style={{
                  ...ESTILO_TITULO,
                  fontSize: `${baseTitulo} ${baseVerbo}`.length > 16 ? 48 : 58,
                  color: COR.tinta,
                  marginTop: 4,
                  lineHeight: 1.05,
                }}
              >
                {baseTitulo} <span style={{ color: corBase }}>{baseVerbo}</span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 18px',
                backgroundColor: baseAlta ? 'rgba(46, 111, 82, 0.12)' : 'rgba(168, 35, 28, 0.12)',
                border: `2px solid ${corBase}`,
                ...ESTILO_MONO,
                fontSize: 23,
                color: corBase,
                whiteSpace: 'nowrap',
              }}
            >
              {baseAlta ? '▲ ALTA' : '▼ QUEDA'}
            </div>
          </div>

          <div
            style={{
              ...ESTILO_SERIF,
              fontSize: valorExibido.length > 8 ? 116 : 154,
              lineHeight: 0.98,
              color: corBase,
              marginTop: 22,
              letterSpacing: '-2px',
            }}
          >
            {valorExibido}
          </div>

          <svg width={716} height={150} viewBox="0 0 716 150" style={{ position: 'absolute', left: 42, bottom: 22 }}>
            <line x1={0} y1={120} x2={716} y2={120} stroke={COR.tintaLinha} strokeWidth={2} />
            <path
              d={ptsBase.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x + 55} ${y - 95}`).join(' ')}
              fill="none"
              stroke={corBase}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={760}
              strokeDashoffset={760 * (1 - pCurvaBase)}
            />
          </svg>
        </div>
      </div>

      {/* Etiqueta central de gatilho */}
      {etiqueta && t >= tEtiqueta && (
        <div
          style={{
            position: 'absolute',
            left: 120,
            width: 800,
            top: 706,
            display: 'flex',
            justifyContent: 'center',
            filter: SOMBRA_FOLHA,
            opacity: pTag,
            transform: `rotate(${(-2.4 + 4.8 * (1 - pTag)).toFixed(2)}deg) scale(${(1.42 - 0.42 * pTag).toFixed(3)})`,
          }}
        >
          <div
            style={{
              backgroundColor: COR.tinta,
              color: COR.papelClaro,
              padding: '14px 32px',
              clipPath: clipRecorteColagem('duelo-tag', 0.8),
              ...ESTILO_TITULO,
              fontSize: etiqueta.length > 26 ? 27 : 31,
              letterSpacing: '2.5px',
              textTransform: 'uppercase',
            }}
          >
            {etiqueta}
          </div>
        </div>
      )}
    </MesaColagem>
  );
}
