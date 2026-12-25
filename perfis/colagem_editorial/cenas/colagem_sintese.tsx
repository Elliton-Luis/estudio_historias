// params:
//   chapeu="SÍNTESE DO FECHAMENTO": subtítulo superior em dourado
//   titulo="O saldo do anúncio": título principal em serif
//   c1_chapeu="MOEDA AMERICANA": subtítulo do cartão esquerdo
//   c1_titulo="DÓLAR": nome do cartão esquerdo
//   c1_valor="▼ Recuo": resultado em serif do cartão esquerdo
//   c1_cor=vermelho: vermelho, verde ou ouro
//   c1_nota="Descompressão do câmbio com fim da incerteza": rodapé do cartão esquerdo
//   c2_chapeu="BOLSA BRASILEIRA": subtítulo do cartão direito
//   c2_titulo="IBOVESPA": nome do cartão direito
//   c2_valor="+0,63%": resultado em serif do cartão direito
//   c2_cor=verde: verde, vermelho ou ouro
//   c2_nota="Entrada de fluxo comprador nas blue chips": rodapé do cartão direito
//   nota_titulo="LEITURA DA MESA:": cabeçalho datilografado da ficha de conclusão
//   nota_texto="O anúncio trocou dúvida por direção — mas o fôlego depende das próximas medidas.": conclusão editorial
//   carimbo="SINAL AO MERCADO": texto do carimbo final
//   cor_carimbo=verde: verde, vermelho ou ouro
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
  MesaColagem,
  SOMBRA_PECA,
  clipRecorteColagem,
  power3Out,
  power4In,
  prog,
  resolverCorColagem,
  useTexturasColagem,
} from '../../_base/papel_editorial.tsx';

export const exemplo: Exemplo = {
  descricao:
    'Fechamento editorial em colagem com dois cartoes de saldo lado a lado, ficha de conclusao e carimbo de borracha.',
  segundos: 5,
  params: {
    chapeu: 'SÍNTESE DO FECHAMENTO',
    titulo: 'O saldo do anúncio de Trabuco',
    c1_chapeu: 'MOEDA AMERICANA',
    c1_titulo: 'DÓLAR',
    c1_valor: '▼ Recuo',
    c1_cor: 'vermelho',
    c1_nota: 'Descompressão do câmbio com fim da incerteza',
    c2_chapeu: 'BOLSA BRASILEIRA',
    c2_titulo: 'IBOVESPA',
    c2_valor: '+0,63%',
    c2_cor: 'verde',
    c2_nota: 'Entrada de fluxo comprador nas blue chips',
    nota_titulo: 'LEITURA DA MESA:',
    nota_texto:
      'O anúncio da equipe econômica trocou dúvida por direção — mas o fôlego agora depende das primeiras medidas.',
    carimbo: 'SINAL AO MERCADO',
    cor_carimbo: 'verde',
  },
};

export default function CenaColagemSintese({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durS = Math.max(3.5, duracao / fps);
  const { texClaro } = useTexturasColagem();

  const chapeu = txt(params, 'chapeu', 'SÍNTESE FINAL');
  const titulo = txt(params, 'titulo', 'O saldo do movimento');

  const c1Chapeu = txt(params, 'c1_chapeu', 'INDICADOR A');
  const c1Titulo = txt(params, 'c1_titulo', 'DÓLAR');
  const c1Valor = txt(params, 'c1_valor', '▼ Recuo');
  const c1Cor = resolverCorColagem(txt(params, 'c1_cor', 'vermelho'), COR.vermelho);
  const c1Nota = txt(params, 'c1_nota', '');

  const c2Chapeu = txt(params, 'c2_chapeu', 'INDICADOR B');
  const c2Titulo = txt(params, 'c2_titulo', 'IBOVESPA');
  const c2Valor = txt(params, 'c2_valor', '+0,63%');
  const c2Cor = resolverCorColagem(txt(params, 'c2_cor', 'verde'), COR.verde);
  const c2Nota = txt(params, 'c2_nota', '');

  const notaTitulo = txt(params, 'nota_titulo', 'LEITURA DA MESA:');
  const notaTexto = txt(params, 'nota_texto', '');
  const carimbo = txt(params, 'carimbo', 'SINAL AO MERCADO');
  const corCarimbo = resolverCorColagem(txt(params, 'cor_carimbo', 'verde'), COR.verde);

  const pC1 = power3Out(prog(t, 0.25, 0.52));
  const pC2 = power3Out(prog(t, 0.48, 0.55));
  const pNota = power3Out(prog(t, 0.9, 0.55));
  const tCarimbo = Math.min(1.55, durS * 0.44);
  const pCarimbo = power4In(prog(t, tCarimbo, 0.22));

  return (
    <MesaColagem
      entrada="direita"
      duracaoFrames={duracao}
      tiraTexto={txt(params, 'legenda_tira', '')}
      destaqueTira={txt(params, 'destaque_tira', '')}
      corDestaqueTira={txt(params, 'cor_carimbo', 'ouro')}
      semente="sintese"
    >
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 140,
          top: 230,
          borderBottom: `3px solid ${COR.tinta}`,
          paddingBottom: 14,
        }}
      >
        <div style={{ ...ESTILO_MONO, fontSize: 22, letterSpacing: '3px', color: COR.ouro, textTransform: 'uppercase' }}>
          {chapeu}
        </div>
        <div
          style={{
            ...ESTILO_SERIF,
            fontSize: titulo.length > 32 ? 54 : 62,
            color: COR.tinta,
            lineHeight: 1.05,
            marginTop: 4,
          }}
        >
          {titulo}
        </div>
      </div>

      {/* Cartao 1 */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 432,
          width: 382,
          height: 350,
          filter: SOMBRA_PECA,
          opacity: pC1,
          transform: `translateY(${(60 * (1 - pC1)).toFixed(1)}px) rotate(-1.4deg)`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: COR.papelClaro,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            clipPath: clipRecorteColagem('sint-c1'),
            borderTop: `10px solid ${c1Cor}`,
            padding: '28px 26px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ ...ESTILO_MONO, fontSize: 20, letterSpacing: '2px', color: COR.tintaSuave }}>
            {c1Chapeu}
          </div>
          <div>
            <div style={{ ...ESTILO_TITULO, fontSize: c1Titulo.length > 10 ? 40 : 48, color: COR.tinta, lineHeight: 1.04 }}>
              {c1Titulo}
            </div>
            <div
              style={{
                ...ESTILO_SERIF,
                fontSize: c1Valor.length > 9 ? 54 : 68,
                color: c1Cor,
                lineHeight: 1.05,
                marginTop: 6,
              }}
            >
              {c1Valor}
            </div>
          </div>
          <div style={{ ...ESTILO_CORPO, fontSize: 24, color: COR.tintaSuave, lineHeight: 1.25 }}>{c1Nota}</div>
        </div>
      </div>

      {/* Cartao 2 */}
      <div
        style={{
          position: 'absolute',
          left: 526,
          top: 432,
          width: 384,
          height: 350,
          filter: SOMBRA_PECA,
          opacity: pC2,
          transform: `translateY(${(60 * (1 - pC2)).toFixed(1)}px) rotate(1.2deg)`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: COR.papelClaro,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            clipPath: clipRecorteColagem('sint-c2'),
            borderTop: `10px solid ${c2Cor}`,
            padding: '28px 26px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ ...ESTILO_MONO, fontSize: 20, letterSpacing: '2px', color: COR.tintaSuave }}>
            {c2Chapeu}
          </div>
          <div>
            <div style={{ ...ESTILO_TITULO, fontSize: c2Titulo.length > 10 ? 40 : 48, color: COR.tinta, lineHeight: 1.04 }}>
              {c2Titulo}
            </div>
            <div
              style={{
                ...ESTILO_SERIF,
                fontSize: c2Valor.length > 8 ? 58 : 76,
                color: c2Cor,
                lineHeight: 1.04,
                marginTop: 6,
              }}
            >
              {c2Valor}
            </div>
          </div>
          <div style={{ ...ESTILO_CORPO, fontSize: 24, color: COR.tintaSuave, lineHeight: 1.25 }}>{c2Nota}</div>
        </div>
      </div>

      {/* Ficha de leitura da mesa */}
      {notaTexto && (
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 820,
            width: 790,
            filter: SOMBRA_PECA,
            opacity: pNota,
            transform: `translateY(${(40 * (1 - pNota)).toFixed(1)}px) rotate(-0.5deg)`,
          }}
        >
          <div
            style={{
              backgroundColor: COR.papelJornal,
              clipPath: clipRecorteColagem('sint-nota'),
              padding: '26px 34px',
              borderLeft: `8px solid ${COR.tinta}`,
            }}
          >
            <div style={{ ...ESTILO_DATILO, fontSize: 24, color: COR.ouro, marginBottom: 8 }}>
              {notaTitulo}
            </div>
            <div style={{ ...ESTILO_CORPO, fontSize: 30, lineHeight: 1.35, color: COR.tinta }}>
              {notaTexto}
            </div>
          </div>
        </div>
      )}

      {/* Carimbo final */}
      {carimbo && t >= tCarimbo && (
        <div
          style={{
            position: 'absolute',
            left: 120,
            width: 790,
            top: 1095,
            display: 'flex',
            justifyContent: 'center',
            opacity: 0.92 * pCarimbo,
            transformOrigin: 'center center',
            transform: `rotate(${(-5.5 + 5.5 * (1 - pCarimbo)).toFixed(2)}deg) scale(${(1.65 - 0.65 * pCarimbo).toFixed(3)})`,
          }}
        >
          <CarimboColagem texto={carimbo} cor={corCarimbo} idFiltro="col-sintese" />
        </div>
      )}
    </MesaColagem>
  );
}
