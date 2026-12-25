// params:
//   chapeu="O FATOR POLÍTICO-ECONÔMICO": título de seção no topo
//   caderno="CADERNO DE MERCADOS": nome do caderno no cabeçalho do jornal
//   edicao="EDIÇÃO EXTRA • BRASÍLIA / SP": metadado à direita do cabeçalho
//   selo="COLETIVA OFICIAL": linha datilografada vermelha acima da manchete
//   destaque="TRABUCO": termo inicial grifado com marcador dourado na manchete
//   manchete="define comando econômico": continuação da manchete após o destaque
//   resumo="Definição dos nomes encerra semanas de especulação e sinaliza previsibilidade.": subtítulo editorial
//   icone=coletiva: gravura vetorial (coletiva, banco, grafico, industria, documento)
//   despacho="DESPACHO: NOMES CONFIRMADOS": tira de teletipo colada abaixo do jornal
//   status_despacho="MERCADO REAGE": tag técnica à direita do despacho
//   carimbo="EQUIPE ECONÔMICA": texto do carimbo de borracha
//   cor_carimbo=vermelho: vermelho, verde ou ouro
//   legenda_tira="": frases opcionais separadas por ; para vídeo sem narração
//   destaque_tira="": palavras para colorir na tira de papel
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, type ExemploCena as Exemplo, type PropsCena } from '../../_base/params.ts';
import {
  COR_COLAGEM as COR,
  CarimboColagem,
  ESTILO_CORPO,
  ESTILO_DATILO,
  ESTILO_MONO,
  ESTILO_SERIF,
  ESTILO_TITULO,
  GravuraJornal,
  MesaColagem,
  SOMBRA_FOLHA,
  SOMBRA_PECA,
  clipRecorteColagem,
  power3InOut,
  power3Out,
  power4In,
  prog,
  resolverCorColagem,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Recorte de jornal financeiro em colagem de papel com gravura editorial, grifo animado na manchete, despacho de teletipo e carimbo de borracha.',
  segundos: 5,
  params: {
    chapeu: 'O FATOR POLÍTICO-ECONÔMICO',
    caderno: 'CADERNO DE MERCADOS',
    edicao: 'EDIÇÃO EXTRA • BRASÍLIA / SP',
    selo: 'COLETIVA OFICIAL',
    destaque: 'TRABUCO',
    manchete: 'define comando econômico',
    resumo:
      'Definição dos nomes encerra semanas de especulação e sinaliza previsibilidade fiscal e monetária aos investidores.',
    icone: 'coletiva',
    despacho: 'DESPACHO: NOMES CONFIRMADOS',
    status_despacho: 'MERCADO REAGE',
    carimbo: 'EQUIPE ECONÔMICA',
    cor_carimbo: 'vermelho',
  },
};

export default function CenaColagemJornal({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(3, duracao / fps);
  const { texJornal, texClaro } = useTexturasColagem();

  const chapeu = txt(params, 'chapeu', 'CONTEXTO DO ANÚNCIO');
  const caderno = txt(params, 'caderno', 'CADERNO DE MERCADOS');
  const edicao = txt(params, 'edicao', 'EDIÇÃO EXTRA');
  const selo = txt(params, 'selo', 'COMUNICADO OFICIAL');
  const destaque = txt(params, 'destaque', 'GOVERNO');
  const manchete = txt(params, 'manchete', 'anuncia nova diretriz econômica');
  const resumo = txt(
    params,
    'resumo',
    'Medida reduz incertezas de curto prazo e reposiciona expectativas dos agentes.',
  );
  const icone = txt(params, 'icone', 'coletiva');
  const despacho = txt(params, 'despacho', 'DESPACHO CONFIRMADO');
  const statusDespacho = txt(params, 'status_despacho', 'EM TEMPO REAL');
  const carimbo = txt(params, 'carimbo', 'CONFIRMADO');
  const corCarimbo = resolverCorColagem(txt(params, 'cor_carimbo', 'vermelho'), COR.vermelho);

  const pJornal = power3Out(prog(t, 0.25, 0.6));
  const pGrifo = power3InOut(prog(t, Math.min(1.05, durS * 0.24), 0.8));
  const pTeletipo = power3Out(prog(t, Math.min(1.75, durS * 0.38), 0.55));
  const tCarimbo = Math.min(2.45, durS * 0.56);
  const pCarimbo = power4In(prog(t, tCarimbo, 0.2));

  const compManchete = `${destaque} ${manchete}`.length;
  const tamManchete = compManchete > 42 ? 46 : compManchete > 30 ? 54 : 62;

  return (
    <MesaColagem
      entrada="direita"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira={txt(params, 'cor_carimbo', 'vermelho')}
      semente="jornal"
    >
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 140,
          top: 230,
          ...ESTILO_TITULO,
          fontSize: chapeu.length > 26 ? 42 : 48,
          letterSpacing: '2.5px',
          textTransform: 'uppercase',
          color: COR.tinta,
          transform: 'rotate(-0.8deg)',
          opacity: power3Out(prog(t, 0.2, 0.4)),
        }}
      >
        {chapeu}
      </div>

      {/* Recorte de Jornal */}
      <div
        style={{
          position: 'absolute',
          left: 115,
          top: 325,
          width: 810,
          filter: SOMBRA_FOLHA,
          opacity: pJornal,
          transform: `translateY(${(65 * (1 - pJornal)).toFixed(1)}px) rotate(${(-1.3 + 2 * (1 - pJornal)).toFixed(2)}deg)`,
        }}
      >
        <div
          style={{
            backgroundColor: COR.papelJornal,
            backgroundImage: texJornal ? `url(${texJornal})` : undefined,
            clipPath: clipRecorteColagem('jornal-card', 1.15),
            padding: '36px 44px 44px 44px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: `4px solid ${COR.tinta}`,
              borderBottom: `1.5px solid ${COR.tinta}`,
              padding: '10px 0',
              marginBottom: 26,
              ...ESTILO_MONO,
              fontSize: 20,
              color: COR.tinta,
              letterSpacing: '2px',
            }}
          >
            <span>{caderno}</span>
            <span>{edicao}</span>
          </div>

          <div style={{ display: 'flex', gap: 28, alignItems: 'center', marginBottom: 24 }}>
            <div
              style={{
                width: 180,
                height: 180,
                backgroundColor: COR.papelClaro,
                border: `2px solid ${COR.tinta}`,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GravuraJornal icone={icone} />
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ ...ESTILO_DATILO, fontSize: 23, color: COR.vermelho, marginBottom: 6 }}>
                {selo}
              </div>
              <div style={{ ...ESTILO_SERIF, fontSize: tamManchete, lineHeight: 1.04, color: COR.tinta }}>
                {destaque ? (
                  <>
                    <span style={{ position: 'relative', display: 'inline-block' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: -5,
                          right: -5,
                          bottom: 3,
                          height: Math.round(tamManchete * 0.38),
                          backgroundColor: 'rgba(158, 115, 41, 0.30)',
                          transformOrigin: 'left center',
                          transform: `scaleX(${pGrifo.toFixed(3)})`,
                        }}
                      />
                      <span style={{ position: 'relative' }}>{destaque}</span>
                    </span>{' '}
                  </>
                ) : null}
                {manchete}
              </div>
            </div>
          </div>

          <div
            style={{
              ...ESTILO_CORPO,
              fontSize: 30,
              lineHeight: 1.38,
              color: COR.tinta,
              borderTop: `1.5px solid ${COR.tintaLinha}`,
              paddingTop: 18,
            }}
          >
            {resumo}
          </div>

          <div style={{ display: 'flex', gap: 22, marginTop: 22 }}>
            {[0, 1, 2].map((col) => (
              <div key={col} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[0.96, 0.88, 0.92, 0.72].map((w, li) => (
                  <div
                    key={li}
                    style={{
                      width: `${w * 100}%`,
                      height: 7,
                      backgroundColor: 'rgba(28, 27, 25, 0.22)',
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tira de teletipo */}
      {despacho && (
        <div
          style={{
            position: 'absolute',
            left: 135,
            top: 970,
            width: 770,
            filter: SOMBRA_PECA,
            opacity: pTeletipo,
            transform: `translateX(${(-90 * (1 - pTeletipo)).toFixed(1)}px) rotate(1.1deg)`,
          }}
        >
          <div
            style={{
              backgroundColor: COR.papelClaro,
              backgroundImage: texClaro ? `url(${texClaro})` : undefined,
              clipPath: clipRecorteColagem('jornal-teletipo'),
              padding: '20px 28px',
              borderLeft: `8px solid ${COR.ouro}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <span style={{ ...ESTILO_DATILO, fontSize: 27, color: COR.tinta }}>{despacho}</span>
            {statusDespacho && (
              <span style={{ ...ESTILO_MONO, fontSize: 21, color: COR.verde, whiteSpace: 'nowrap' }}>
                [{statusDespacho}]
              </span>
            )}
          </div>
        </div>
      )}

      {/* Carimbo */}
      {carimbo && t >= tCarimbo && (
        <div
          style={{
            position: 'absolute',
            left: 120,
            width: 800,
            top: 1110,
            display: 'flex',
            justifyContent: 'center',
            opacity: 0.92 * pCarimbo,
            transformOrigin: 'center center',
            transform: `rotate(${(-6.2 + 6 * (1 - pCarimbo)).toFixed(2)}deg) scale(${(1.65 - 0.65 * pCarimbo).toFixed(3)})`,
          }}
        >
          <CarimboColagem texto={carimbo} cor={corCarimbo} idFiltro="col-jornal" />
        </div>
      )}
    </MesaColagem>
  );
}
