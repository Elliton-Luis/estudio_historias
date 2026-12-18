import type { ReactNode } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { BlocoTimeline, TemaLongo } from '../tipos.ts';
import { RenderCenarioAnimado } from './cenarios.tsx';

const CURVA = Easing.bezier(0.22, 1, 0.36, 1);

function resolverImagem(src: string): string {
  if (/^(https?:|data:|file:)/.test(src)) return src;
  return staticFile(src.replace(/^\/+/, ''));
}

/** Fundo editorial sutil com brilho ambiente lento para evitar tela morta. */
export const FundoEditorial: React.FC<{ tema: TemaLongo; semente?: number }> = ({
  tema,
  semente = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const x = 50 + Math.sin(t * 0.25 + semente) * 8;
  const y = 42 + Math.cos(t * 0.2 + semente) * 6;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: tema.fundo,
        backgroundImage: `radial-gradient(circle at ${x}% ${y}%, ${tema.fundo_secundario} 0%, ${tema.fundo} 72%)`,
      }}
    />
  );
};

const AreaSegura: React.FC<{ children: ReactNode; centro?: boolean }> = ({
  children,
  centro = false,
}) => (
  <AbsoluteFill
    style={{
      padding: '96px 140px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: centro ? 'center' : 'center',
      alignItems: centro ? 'center' : 'flex-start',
      boxSizing: 'border-box',
    }}
  >
    {children}
  </AbsoluteFill>
);

const CapaCapitulo: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'capa_capitulo' }>;
  tema: TemaLongo;
}> = ({ bloco, tema }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progressoLinha = interpolate(frame, [4, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: CURVA,
  });
  const opTexto = interpolate(frame, [6, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const yTexto = interpolate(frame, [6, 22], [28, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: CURVA,
  });
  const escalaSub = spring({ frame, fps, config: { damping: 20, stiffness: 120 } });

  return (
    <AbsoluteFill>
      <FundoEditorial tema={tema} semente={1} />
      <AreaSegura centro>
        {bloco.numero ? (
          <div
            style={{
              fontFamily: tema.fonte_corpo,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: tema.destaque,
              marginBottom: 24,
              opacity: escalaSub,
            }}
          >
            {bloco.numero}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: tema.fonte_titulo,
            fontSize: 84,
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            color: tema.texto,
            textAlign: 'center',
            maxWidth: 1400,
            opacity: opTexto,
            transform: `translateY(${yTexto}px)`,
          }}
        >
          {bloco.titulo}
        </div>

        <div
          style={{
            width: 180 * progressoLinha,
            height: 5,
            borderRadius: 99,
            backgroundColor: tema.destaque,
            marginTop: 36,
            marginBottom: bloco.subtitulo ? 32 : 0,
          }}
        />

        {bloco.subtitulo ? (
          <div
            style={{
              fontFamily: tema.fonte_corpo,
              fontSize: 34,
              fontWeight: 400,
              color: tema.texto_suave,
              textAlign: 'center',
              maxWidth: 1100,
              opacity: interpolate(frame, [14, 28], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {bloco.subtitulo}
          </div>
        ) : null}
      </AreaSegura>
    </AbsoluteFill>
  );
};

const FraseImpacto: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'frase_impacto' }>;
  tema: TemaLongo;
}> = ({ bloco, tema }) => {
  const frame = useCurrentFrame();
  const centro = bloco.alinhamento !== 'esquerda';
  const palavras = bloco.texto.split(/\s+/).filter(Boolean);
  const alvoDestaque = bloco.destaque?.toLowerCase().trim() ?? '';

  return (
    <AbsoluteFill>
      <FundoEditorial tema={tema} semente={2} />
      <AreaSegura centro={centro}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: centro ? 'center' : 'flex-start',
            gap: '14px 20px',
            maxWidth: 1460,
            textAlign: centro ? 'center' : 'left',
          }}
        >
          {palavras.map((palavra, idx) => {
            const atraso = idx * 2;
            const op = interpolate(frame, [atraso, atraso + 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const dy = interpolate(frame, [atraso, atraso + 12], [18, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: CURVA,
            });
            const limpa = palavra.toLowerCase().replace(/[.,!?;:"'()]/g, '');
            const destacada =
              alvoDestaque.length > 0 &&
              alvoDestaque.split(/\s+/).includes(limpa);

            return (
              <span
                key={`${idx}-${palavra}`}
                style={{
                  fontFamily: tema.fonte_titulo,
                  fontSize: 72,
                  fontWeight: 750,
                  lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                  color: destacada ? tema.destaque : tema.texto,
                  opacity: op,
                  transform: `translateY(${dy}px)`,
                  display: 'inline-block',
                }}
              >
                {palavra}
              </span>
            );
          })}
        </div>

        {bloco.autor ? (
          <div
            style={{
              marginTop: 42,
              fontFamily: tema.fonte_corpo,
              fontSize: 30,
              fontWeight: 500,
              color: tema.texto_suave,
              opacity: interpolate(frame, [16, 30], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            — {bloco.autor}
          </div>
        ) : null}
      </AreaSegura>
    </AbsoluteFill>
  );
};

const ListaTopicos: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'lista_topicos' }>;
  tema: TemaLongo;
  duracaoFrames: number;
}> = ({ bloco, tema, duracaoFrames }) => {
  const frame = useCurrentFrame();
  const passo = Math.max(
    18,
    Math.floor((duracaoFrames * 0.65) / Math.max(1, bloco.itens.length)),
  );

  return (
    <AbsoluteFill>
      <FundoEditorial tema={tema} semente={3} />
      <AreaSegura>
        {bloco.titulo ? (
          <div
            style={{
              fontFamily: tema.fonte_titulo,
              fontSize: 54,
              fontWeight: 800,
              color: tema.texto,
              marginBottom: 48,
              letterSpacing: '-0.015em',
              opacity: interpolate(frame, [0, 14], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {bloco.titulo}
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 28, width: '100%' }}>
          {bloco.itens.map((item, idx) => {
            const inicio = 8 + idx * passo;
            const op = interpolate(frame, [inicio, inicio + 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const dx = interpolate(frame, [inicio, inicio + 16], [32, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: CURVA,
            });
            const ehAtual =
              frame >= inicio &&
              (idx === bloco.itens.length - 1 || frame < inicio + passo);

            return (
              <div
                key={`${idx}-${item}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 28,
                  padding: '24px 34px',
                  borderRadius: 18,
                  backgroundColor: ehAtual
                    ? 'rgba(255, 255, 255, 0.06)'
                    : 'rgba(255, 255, 255, 0.025)',
                  borderLeft: `6px solid ${ehAtual ? tema.destaque : 'rgba(255,255,255,0.18)'}`,
                  opacity: op,
                  transform: `translateX(${dx}px)`,
                }}
              >
                <span
                  style={{
                    fontFamily: tema.fonte_titulo,
                    fontSize: 34,
                    fontWeight: 800,
                    color: tema.destaque,
                    minWidth: 46,
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span
                  style={{
                    fontFamily: tema.fonte_corpo,
                    fontSize: 38,
                    fontWeight: ehAtual ? 600 : 400,
                    color: ehAtual ? tema.texto : tema.texto_suave,
                    lineHeight: 1.3,
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
        </div>
      </AreaSegura>
    </AbsoluteFill>
  );
};

const DadoDestaque: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'dado_destaque' }>;
  tema: TemaLongo;
}> = ({ bloco, tema }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });

  return (
    <AbsoluteFill>
      <FundoEditorial tema={tema} semente={4} />
      <AreaSegura centro>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 18,
            transform: `scale(${interpolate(s, [0, 1], [0.88, 1])})`,
            opacity: s,
          }}
        >
          <span
            style={{
              fontFamily: tema.fonte_titulo,
              fontSize: 180,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              color: tema.destaque,
            }}
          >
            {bloco.valor}
          </span>
          {bloco.unidade ? (
            <span
              style={{
                fontFamily: tema.fonte_titulo,
                fontSize: 64,
                fontWeight: 700,
                color: tema.texto,
              }}
            >
              {bloco.unidade}
            </span>
          ) : null}
        </div>

        <div
          style={{
            marginTop: 28,
            fontFamily: tema.fonte_titulo,
            fontSize: 52,
            fontWeight: 700,
            color: tema.texto,
            textAlign: 'center',
            maxWidth: 1300,
            opacity: interpolate(frame, [10, 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {bloco.rotulo}
        </div>

        {bloco.contexto ? (
          <div
            style={{
              marginTop: 18,
              fontFamily: tema.fonte_corpo,
              fontSize: 32,
              color: tema.texto_suave,
              textAlign: 'center',
              maxWidth: 1100,
              opacity: interpolate(frame, [18, 32], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {bloco.contexto}
          </div>
        ) : null}
      </AreaSegura>
    </AbsoluteFill>
  );
};

const ImagemCheia: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'imagem_cheia' }>;
  tema: TemaLongo;
  duracaoFrames: number;
}> = ({ bloco, tema, duracaoFrames }) => {
  const frame = useCurrentFrame();
  const mov = bloco.movimento ?? 'zoom_in';
  const progresso = interpolate(frame, [0, Math.max(1, duracaoFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let escala = 1.04;
  let tx = 0;
  if (mov === 'zoom_in') escala = interpolate(progresso, [0, 1], [1.0, 1.09]);
  if (mov === 'zoom_out') escala = interpolate(progresso, [0, 1], [1.09, 1.0]);
  if (mov === 'pan_direita') {
    escala = 1.08;
    tx = interpolate(progresso, [0, 1], [-24, 24]);
  }
  if (mov === 'pan_esquerda') {
    escala = 1.08;
    tx = interpolate(progresso, [0, 1], [24, -24]);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: tema.fundo, overflow: 'hidden' }}>
      <Img
        src={resolverImagem(bloco.imagem)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${escala}) translateX(${tx}px)`,
        }}
      />

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.72) 100%)',
        }}
      />

      {bloco.legenda || bloco.fonte ? (
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 72,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 32,
          }}
        >
          {bloco.legenda ? (
            <div
              style={{
                fontFamily: tema.fonte_corpo,
                fontSize: 36,
                fontWeight: 600,
                color: '#ffffff',
                textShadow: '0 2px 14px rgba(0,0,0,0.7)',
                maxWidth: 1280,
              }}
            >
              {bloco.legenda}
            </div>
          ) : (
            <div />
          )}
          {bloco.fonte ? (
            <div
              style={{
                fontFamily: tema.fonte_corpo,
                fontSize: 22,
                color: 'rgba(255,255,255,0.75)',
                whiteSpace: 'nowrap',
              }}
            >
              {bloco.fonte}
            </div>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const ImagemTexto: React.FC<{
  bloco: Extract<BlocoTimeline, { tipo: 'imagem_texto' }>;
  tema: TemaLongo;
  duracaoFrames: number;
}> = ({ bloco, tema, duracaoFrames }) => {
  const frame = useCurrentFrame();
  const imagemNaEsquerda = bloco.lado !== 'direita';
  const progresso = interpolate(frame, [0, Math.max(1, duracaoFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const escalaImg =
    bloco.movimento === 'zoom_out'
      ? interpolate(progresso, [0, 1], [1.08, 1.0])
      : interpolate(progresso, [0, 1], [1.0, 1.08]);

  const painelImagem = (
    <div
      style={{
        flex: 1.05,
        height: '100%',
        borderRadius: 24,
        overflow: 'hidden',
        boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <Img
        src={resolverImagem(bloco.imagem)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${escalaImg})`,
        }}
      />
    </div>
  );

  const painelTexto = (
    <div
      style={{
        flex: 0.95,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
        padding: '0 20px',
      }}
    >
      <div
        style={{
          width: 72,
          height: 5,
          borderRadius: 99,
          backgroundColor: tema.destaque,
        }}
      />
      <div
        style={{
          fontFamily: tema.fonte_titulo,
          fontSize: 56,
          fontWeight: 800,
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
          color: tema.texto,
          opacity: interpolate(frame, [4, 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          transform: `translateY(${interpolate(frame, [4, 18], [20, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: CURVA,
          })}px)`,
        }}
      >
        {bloco.titulo}
      </div>
      <div
        style={{
          fontFamily: tema.fonte_corpo,
          fontSize: 34,
          lineHeight: 1.48,
          color: tema.texto_suave,
          opacity: interpolate(frame, [12, 26], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {bloco.texto}
      </div>
    </div>
  );

  return (
    <AbsoluteFill>
      <FundoEditorial tema={tema} semente={5} />
      <AbsoluteFill
        style={{
          padding: '88px 110px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 72,
          boxSizing: 'border-box',
        }}
      >
        {imagemNaEsquerda ? (
          <>
            {painelImagem}
            {painelTexto}
          </>
        ) : (
          <>
            {painelTexto}
            {painelImagem}
          </>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const RenderBloco: React.FC<{
  bloco: BlocoTimeline;
  tema: TemaLongo;
  duracaoFrames: number;
}> = ({ bloco, tema, duracaoFrames }) => {
  switch (bloco.tipo) {
    case 'capa_capitulo':
      return <CapaCapitulo bloco={bloco} tema={tema} />;
    case 'frase_impacto':
      return <FraseImpacto bloco={bloco} tema={tema} />;
    case 'lista_topicos':
      return <ListaTopicos bloco={bloco} tema={tema} duracaoFrames={duracaoFrames} />;
    case 'dado_destaque':
      return <DadoDestaque bloco={bloco} tema={tema} />;
    case 'imagem_cheia':
      return <ImagemCheia bloco={bloco} tema={tema} duracaoFrames={duracaoFrames} />;
    case 'imagem_texto':
      return <ImagemTexto bloco={bloco} tema={tema} duracaoFrames={duracaoFrames} />;
    case 'cenario_animado':
      return (
        <RenderCenarioAnimado
          cenario={bloco.cenario}
          titulo={bloco.titulo}
          subtitulo={bloco.subtitulo}
          tema={tema}
        />
      );
  }
};
