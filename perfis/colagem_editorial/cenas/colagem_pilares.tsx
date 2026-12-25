// params:
//   chapeu="POR QUE O MERCADO REAGIU?": pergunta ou subtítulo superior em dourado
//   titulo="O tripé anunciado": título editorial em serif
//   p1_codigo="PILAR 01 • FISCAL": etiqueta técnica da 1ª ficha
//   p1_titulo="FAZENDA & CONTAS": título da 1ª ficha
//   p1_detalhe="Âncora de gastos e trajetória previsível da dívida": explicação da 1ª ficha
//   p2_codigo="PILAR 02 • MONETÁRIO": etiqueta técnica da 2ª ficha
//   p2_titulo="MOEDA & JUROS": título da 2ª ficha
//   p2_detalhe="Coordenação técnica no controle da inflação": explicação da 2ª ficha
//   p3_codigo="PILAR 03 • REFORMAS": etiqueta técnica da 3ª ficha
//   p3_titulo="PLANEJAMENTO": título da 3ª ficha
//   p3_detalhe="Destravamento de investimentos e crédito produtivo": explicação da 3ª ficha
//   legenda_tira="": frases opcionais separadas por ; para vídeo sem narração
//   destaque_tira="": palavras para colorir na tira de papel
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, type ExemploCena as Exemplo, type PropsCena } from '../../_base/params.ts';
import {
  COR_COLAGEM as COR,
  ESTILO_CORPO,
  ESTILO_MONO,
  ESTILO_SERIF,
  ESTILO_TITULO,
  MesaColagem,
  SOMBRA_PECA,
  clipRecorteColagem,
  power3InOut,
  power3Out,
  prog,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Tres fichas de dossie em papel recortado conectadas por traco a regua e selos verdes de verificacao.',
  segundos: 5.5,
  params: {
    chapeu: 'POR QUE O MERCADO COMPROU A IDEIA?',
    titulo: 'O tripé anunciado por Trabuco',
    p1_codigo: 'PASTA 01 • FISCAL',
    p1_titulo: 'FAZENDA & CONTAS',
    p1_detalhe: 'Âncora de gastos e trajetória previsível da dívida',
    p2_codigo: 'PASTA 02 • MONETÁRIO',
    p2_titulo: 'MOEDA & JUROS',
    p2_detalhe: 'Coordenação técnica no controle da inflação',
    p3_codigo: 'PASTA 03 • REFORMAS',
    p3_titulo: 'PLANEJAMENTO',
    p3_detalhe: 'Destravamento de investimentos e crédito produtivo',
  },
};

export default function CenaColagemPilares({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(3.5, duracao / fps);
  const { texClaro } = useTexturasColagem();

  const chapeu = txt(params, 'chapeu', 'OS 3 PILARES');
  const titulo = txt(params, 'titulo', 'A estrutura por trás da decisão');

  const fichas = [
    {
      codigo: txt(params, 'p1_codigo', 'PONTO 01'),
      titulo: txt(params, 'p1_titulo', 'PRIMEIRO EIXO'),
      detalhe: txt(params, 'p1_detalhe', ''),
      cor: COR.ouro,
      rot: -1.1,
      tIn: 0.32,
    },
    {
      codigo: txt(params, 'p2_codigo', 'PONTO 02'),
      titulo: txt(params, 'p2_titulo', 'SEGUNDO EIXO'),
      detalhe: txt(params, 'p2_detalhe', ''),
      cor: COR.verde,
      rot: 0.8,
      tIn: Math.min(1.1, durS * 0.22),
    },
    {
      codigo: txt(params, 'p3_codigo', 'PONTO 03'),
      titulo: txt(params, 'p3_titulo', 'TERCEIRO EIXO'),
      detalhe: txt(params, 'p3_detalhe', ''),
      cor: COR.vermelho,
      rot: -0.7,
      tIn: Math.min(1.88, durS * 0.38),
    },
  ];

  const tRegua = Math.min(2.65, durS * 0.54);
  const pRegua = power3InOut(prog(t, tRegua, 0.9));

  return (
    <MesaColagem
      entrada="baixo"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira="ouro"
      semente="pilares"
    >
      <div style={{ position: 'absolute', left: 120, top: 225, right: 140 }}>
        <div style={{ ...ESTILO_MONO, fontSize: 22, letterSpacing: '3px', color: COR.ouro, textTransform: 'uppercase' }}>
          {chapeu}
        </div>
        <div
          style={{
            ...ESTILO_SERIF,
            fontSize: titulo.length > 34 ? 54 : 64,
            color: COR.tinta,
            lineHeight: 1.06,
            marginTop: 6,
          }}
        >
          {titulo}
        </div>
      </div>

      {/* Traco vertical a regua */}
      <svg
        width={90}
        height={840}
        viewBox="0 0 90 840"
        style={{ position: 'absolute', left: 118, top: 430, overflow: 'visible' }}
      >
        <line
          x1={36}
          y1={40}
          x2={36}
          y2={750}
          stroke={COR.tinta}
          strokeWidth={5}
          strokeDasharray={720}
          strokeDashoffset={720 * (1 - pRegua)}
        />
        {[115, 395, 675].map((cy, idx) => {
          const pNo = power3Out(prog(t, tRegua + 0.05 + idx * 0.24, 0.34));
          return (
            <g key={cy} opacity={pNo}>
              <circle cx={36} cy={cy} r={16} fill={COR.papelClaro} stroke={COR.tinta} strokeWidth={5} />
              <circle cx={36} cy={cy} r={6} fill={COR.verde} />
            </g>
          );
        })}
      </svg>

      {fichas.map((f, idx) => {
        const pCard = power3Out(prog(t, f.tIn, 0.55));
        const pCheck = power3Out(prog(t, tRegua + 0.1 + idx * 0.24, 0.32));
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: 195,
              top: 435 + idx * 276,
              width: 720,
              height: 232,
              filter: SOMBRA_PECA,
              opacity: pCard,
              transform: `translateX(${(170 * (1 - pCard)).toFixed(1)}px) rotate(${(f.rot + 3 * (1 - pCard)).toFixed(2)}deg)`,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: COR.papelClaro,
                backgroundImage: texClaro ? `url(${texClaro})` : undefined,
                clipPath: clipRecorteColagem(`ficha-${idx}`),
                borderLeft: `12px solid ${f.cor}`,
                padding: '26px 86px 26px 34px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <div style={{ ...ESTILO_MONO, fontSize: 20, letterSpacing: '2.5px', color: COR.tintaSuave }}>
                {f.codigo}
              </div>
              <div
                style={{
                  ...ESTILO_TITULO,
                  fontSize: f.titulo.length > 22 ? 36 : 42,
                  color: COR.tinta,
                  marginTop: 6,
                  lineHeight: 1.08,
                }}
              >
                {f.titulo}
              </div>
              {f.detalhe && (
                <div style={{ ...ESTILO_CORPO, fontSize: 27, color: COR.tintaSuave, marginTop: 8, lineHeight: 1.28 }}>
                  {f.detalhe}
                </div>
              )}

              <div
                style={{
                  position: 'absolute',
                  right: 26,
                  top: 26,
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: 'rgba(46, 111, 82, 0.13)',
                  border: `2.5px solid ${COR.verde}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pCheck,
                  transform: `scale(${(0.7 + 0.3 * pCheck).toFixed(3)})`,
                }}
              >
                <svg width={26} height={26} viewBox="0 0 28 28">
                  <path
                    d="M6 14.5 L11.5 20 L22 8.5"
                    fill="none"
                    stroke={COR.verde}
                    strokeWidth={3.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        );
      })}
    </MesaColagem>
  );
}
