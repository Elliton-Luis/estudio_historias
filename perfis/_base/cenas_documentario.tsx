import { useMemo, type CSSProperties, type ReactNode } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { TemaVisualPerfil } from '../../engine/contratos.ts';
import { useFontesPerfis } from './fontes.ts';
import { obterTexturaPapelColagem } from './papel_editorial.tsx';
import { CLAMP, lista, txt, useTemaPerfil, type PropsCena } from './params.ts';

const CURVA = Easing.bezier(0.22, 1, 0.36, 1);

function resolverSrcMidia(src: string): string {
  if (!src) return '';
  if (/^(https?:|data:|file:)/.test(src)) return src;
  return staticFile(src.replace(/^\/+/, ''));
}

function clipRecorteManual(semente: string): string {
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) {
    const xp = i * 12.5;
    const yp = i === 0 || i === 8 ? 0.6 : random(`${semente}-t-${i}`) * 0.9;
    pts.push(`${xp.toFixed(1)}% ${yp.toFixed(2)}%`);
  }
  for (let i = 1; i < 6; i++) {
    const yp = i * 16.6;
    const xp = 100 - random(`${semente}-r-${i}`) * 0.8;
    pts.push(`${xp.toFixed(2)}% ${yp.toFixed(1)}%`);
  }
  for (let i = 8; i >= 0; i--) {
    const xp = i * 12.5;
    const yp = 100 - (i === 0 || i === 8 ? 0.6 : random(`${semente}-b-${i}`) * 0.9);
    pts.push(`${xp.toFixed(1)}% ${yp.toFixed(2)}%`);
  }
  for (let i = 5; i >= 1; i--) {
    const yp = i * 16.6;
    const xp = random(`${semente}-l-${i}`) * 0.8;
    pts.push(`${xp.toFixed(2)}% ${yp.toFixed(1)}%`);
  }
  return `polygon(${pts.join(', ')})`;
}

export const FundoPerfilDoc: React.FC<{ tema: TemaVisualPerfil; semente?: number }> = ({
  tema,
  semente = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const texPapel = useMemo(
    () => (tema.textura === 'papel_colagem' ? obterTexturaPapelColagem('doc-bg-papel', tema.fundo, 1) : ''),
    [tema.textura, tema.fundo],
  );

  if (tema.textura === 'papel_colagem') {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: tema.fundo,
          backgroundImage: texPapel ? `url(${texPapel})` : undefined,
          backgroundRepeat: 'repeat',
        }}
      >
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(28, 27, 25, 0) 58%, rgba(28, 27, 25, 0.15) 100%)',
          }}
        />
      </AbsoluteFill>
    );
  }

  if (tema.textura === 'grade_tecnica') {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: tema.fundo,
          backgroundImage: `
            linear-gradient(to right, rgba(144, 160, 176, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(144, 160, 176, 0.055) 1px, transparent 1px),
            radial-gradient(circle at 52% 40%, ${tema.fundo_secundario} 0%, ${tema.fundo} 78%)
          `,
          backgroundSize: '64px 64px, 64px 64px, 100% 100%',
        }}
      />
    );
  }

  const x = 50 + Math.sin(t * 0.22 + semente) * 7;
  const y = 42 + Math.cos(t * 0.18 + semente) * 5;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: tema.fundo,
        backgroundImage: `radial-gradient(circle at ${x}% ${y}%, ${tema.fundo_secundario} 0%, ${tema.fundo} 74%)`,
      }}
    >
      {tema.textura === 'mesa_arquivo' && (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.48) 100%)',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

const AreaSeguraDoc: React.FC<{ children: ReactNode; centro?: boolean }> = ({
  children,
  centro = false,
}) => {
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;
  return (
    <AbsoluteFill
      style={{
        padding: ehVertical ? '230px 145px 450px 115px' : '88px 136px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: centro ? 'center' : 'flex-start',
        boxSizing: 'border-box',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const PlaceholderFoto: React.FC<{ tema: TemaVisualPerfil; rotulo: string }> = ({ tema, rotulo }) => (
  <div
    style={{
      width: '100%',
      height: '100%',
      backgroundColor: tema.fundo_secundario,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      padding: 32,
      boxSizing: 'border-box',
    }}
  >
    <div style={{ width: 54, height: 3, backgroundColor: tema.destaque }} />
    <span style={{ fontFamily: tema.fonte_chapeu, fontSize: 22, color: tema.texto_suave, letterSpacing: '0.1em', textAlign: 'center' }}>
      {rotulo || 'IMAGEM DO DOCUMENTÁRIO'}
    </span>
  </div>
);

const QuadroFotoPerfil: React.FC<{
  src: string;
  tema: TemaVisualPerfil;
  escalaImg: number;
  txImg?: number;
  legenda?: string;
  fonte?: string;
  semente: string;
  estiloExterno?: CSSProperties;
}> = ({ src, tema, escalaImg, txImg = 0, legenda, fonte, semente, estiloExterno }) => {
  const texClaro = useMemo(
    () =>
      tema.moldura_foto === 'recorte_papel'
        ? obterTexturaPapelColagem('doc-papel-claro', tema.superficie, 0.85)
        : '',
    [tema.moldura_foto, tema.superficie],
  );

  const miolo = src ? (
    <Img
      src={src}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: `scale(${escalaImg}) translateX(${txImg}px)`,
        filter:
          tema.moldura_foto === 'ficha_arquivo'
            ? 'sepia(0.22) contrast(1.06) brightness(0.96)'
            : tema.moldura_foto === 'recorte_papel'
              ? 'contrast(1.03) saturate(0.92)'
              : undefined,
      }}
    />
  ) : (
    <PlaceholderFoto tema={tema} rotulo={legenda ?? fonte ?? ''} />
  );

  if (tema.moldura_foto === 'recorte_papel') {
    return (
      <div
        style={{
          position: 'relative',
          filter:
            'drop-shadow(0px 6px 8px rgba(28, 27, 25, 0.22)) drop-shadow(0px 1px 2px rgba(28, 27, 25, 0.18))',
          transform: 'rotate(-1.1deg)',
          ...estiloExterno,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: tema.superficie,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            padding: legenda || fonte ? '18px 18px 58px 18px' : '18px',
            boxSizing: 'border-box',
            clipPath: clipRecorteManual(semente),
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>{miolo}</div>
          {(legenda || fonte) && (
            <div
              style={{
                position: 'absolute',
                left: 24,
                right: 24,
                bottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 16,
              }}
            >
              <span style={{ fontFamily: tema.fonte_chapeu, fontWeight: 800, fontSize: 22, color: tema.texto }}>
                {legenda ?? ''}
              </span>
              {fonte && <span style={{ fontFamily: tema.fonte_corpo, fontSize: 17, color: tema.texto_suave }}>{fonte}</span>}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (tema.moldura_foto === 'ficha_arquivo') {
    return (
      <div
        style={{
          position: 'relative',
          backgroundColor: '#E6DEC8',
          padding: legenda || fonte ? '16px 16px 64px 16px' : '16px',
          boxSizing: 'border-box',
          boxShadow: '0 22px 54px rgba(0, 0, 0, 0.58), 0 2px 6px rgba(0, 0, 0, 0.35)',
          transform: 'rotate(0.6deg)',
          display: 'flex',
          flexDirection: 'column',
          ...estiloExterno,
        }}
      >
        <div style={{ flex: 1, overflow: 'hidden', border: '1px solid rgba(30, 26, 22, 0.25)' }}>{miolo}</div>
        {(legenda || fonte) && (
          <div
            style={{
              position: 'absolute',
              left: 20,
              right: 20,
              bottom: 15,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span style={{ fontFamily: tema.fonte_chapeu, fontSize: 22, color: '#1E1A16' }}>{legenda ?? ''}</span>
            {fonte && <span style={{ fontFamily: tema.fonte_chapeu, fontSize: 16, color: '#5C5245' }}>[{fonte}]</span>}
          </div>
        )}
      </div>
    );
  }

  if (tema.moldura_foto === 'geometrica_limpa') {
    return (
      <div
        style={{
          position: 'relative',
          borderRadius: 6,
          overflow: 'hidden',
          border: `1.5px solid ${tema.borda}`,
          backgroundColor: '#0A0E12',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.42)',
          ...estiloExterno,
        }}
      >
        {miolo}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 56, height: 4, backgroundColor: tema.destaque }} />
        {(legenda || fonte) && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: '16px 22px',
              background: 'linear-gradient(180deg, rgba(10,14,18,0) 0%, rgba(10,14,18,0.88) 100%)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 16,
            }}
          >
            <span style={{ fontFamily: tema.fonte_corpo, fontWeight: 600, fontSize: 22, color: tema.texto }}>{legenda ?? ''}</span>
            {fonte && <span style={{ fontFamily: tema.fonte_chapeu, fontSize: 16, color: tema.destaque }}>{fonte}</span>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 26px 64px rgba(0, 0, 0, 0.52)',
        border: `1px solid ${tema.borda}`,
        ...estiloExterno,
      }}
    >
      {miolo}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(11,13,18,0.12) 0%, rgba(11,13,18,0) 42%, rgba(11,13,18,0.82) 100%)',
        }}
      />
      {(legenda || fonte) && (
        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 20,
            borderLeft: `4px solid ${tema.destaque}`,
            paddingLeft: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 16,
          }}
        >
          <span style={{ fontFamily: tema.fonte_corpo, fontSize: 26, fontWeight: 500, color: '#F4F6FB' }}>{legenda ?? ''}</span>
          {fonte && <span style={{ fontFamily: tema.fonte_chapeu, fontSize: 18, color: 'rgba(244,246,251,0.72)' }}>{fonte}</span>}
        </div>
      )}
    </div>
  );
};

// ---------- 6 Componentes Documentais Universais ----------

export const DocAberturaComp: React.FC<PropsCena> = ({ params }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const numero = txt(params, 'chapeu', txt(params, 'numero', 'CAPÍTULO 01'));
  const titulo = txt(params, 'titulo', 'Título do Capítulo');
  const subtitulo = txt(params, 'subtitulo', '');

  const opChapeu = interpolate(frame, [2, 16], [0, 1], { ...CLAMP, easing: CURVA });
  const progressoLinha = interpolate(frame, [5, 23], [0, 1], { ...CLAMP, easing: CURVA });
  const opTexto = interpolate(frame, [6, 20], [0, 1], CLAMP);
  const yTexto = interpolate(frame, [6, 22], [26, 0], { ...CLAMP, easing: CURVA });

  return (
    <AbsoluteFill>
      <FundoPerfilDoc tema={tema} semente={1} />
      <AreaSeguraDoc centro>
        {numero ? (
          <div
            style={{
              fontFamily: tema.fonte_chapeu,
              fontSize: ehVertical ? 30 : 28,
              fontWeight: 800,
              letterSpacing: '0.2em',
              textTransform: tema.caixa_alta_chapeu ? 'uppercase' : undefined,
              color: tema.destaque,
              marginBottom: 24,
              opacity: opChapeu,
            }}
          >
            {numero}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: tema.fonte_titulo,
            fontSize: ehVertical ? 72 : 86,
            fontWeight: tema.peso_titulo ?? 800,
            lineHeight: 1.1,
            letterSpacing: '-0.015em',
            color: tema.texto,
            textAlign: 'center',
            maxWidth: ehVertical ? 820 : 1400,
            opacity: opTexto,
            transform: `translateY(${yTexto}px)`,
          }}
        >
          {titulo}
        </div>
        <div
          style={{
            width: (ehVertical ? 140 : 180) * progressoLinha,
            height: 5,
            borderRadius: tema.eh_claro ? 0 : 99,
            backgroundColor: tema.destaque,
            marginTop: 34,
            marginBottom: subtitulo ? 30 : 0,
          }}
        />
        {subtitulo ? (
          <div
            style={{
              fontFamily: tema.fonte_corpo,
              fontSize: ehVertical ? 34 : 36,
              fontWeight: tema.peso_corpo ?? 400,
              lineHeight: 1.38,
              color: tema.texto_suave,
              textAlign: 'center',
              maxWidth: ehVertical ? 780 : 1100,
              opacity: interpolate(frame, [14, 28], [0, 1], CLAMP),
            }}
          >
            {subtitulo}
          </div>
        ) : null}
      </AreaSeguraDoc>
    </AbsoluteFill>
  );
};

export const DocCitacaoComp: React.FC<PropsCena> = ({ params }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const texto = txt(params, 'texto', '');
  const destaque = txt(params, 'destaque', '').toLowerCase().trim();
  const autor = txt(params, 'autor', '');
  const centro = txt(params, 'alinhamento', 'centro') !== 'esquerda';
  const palavras = texto.split(/\s+/).filter(Boolean);

  return (
    <AbsoluteFill>
      <FundoPerfilDoc tema={tema} semente={2} />
      <AreaSeguraDoc centro={centro}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: centro ? 'center' : 'flex-start',
            gap: ehVertical ? '10px 16px' : '14px 20px',
            maxWidth: ehVertical ? 820 : 1460,
            textAlign: centro ? 'center' : 'left',
          }}
        >
          {palavras.map((palavra, idx) => {
            const atraso = idx * 2;
            const op = interpolate(frame, [atraso, atraso + 10], [0, 1], CLAMP);
            const dy = interpolate(frame, [atraso, atraso + 13], [18, 0], { ...CLAMP, easing: CURVA });
            const limpa = palavra.toLowerCase().replace(/[.,!?;:"'()]/g, '');
            const destacada = destaque.length > 0 && destaque.split(/\s+/).includes(limpa);
            return (
              <span
                key={`${idx}-${palavra}`}
                style={{
                  fontFamily: tema.fonte_titulo,
                  fontSize: ehVertical ? 60 : 72,
                  fontWeight: tema.peso_titulo ?? 750,
                  lineHeight: 1.18,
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
        {autor ? (
          <div
            style={{
              marginTop: 38,
              fontFamily: tema.fonte_chapeu,
              fontSize: ehVertical ? 26 : 28,
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: tema.texto_suave,
              opacity: interpolate(frame, [16, 30], [0, 1], CLAMP),
            }}
          >
            — {autor}
          </div>
        ) : null}
      </AreaSeguraDoc>
    </AbsoluteFill>
  );
};

export const DocTopicosComp: React.FC<PropsCena> = ({ params, duracao }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const titulo = txt(params, 'titulo', '');
  const itens = lista(params, 'itens', ';');
  const passo = Math.max(14, Math.floor((duracao * 0.65) / Math.max(1, itens.length)));

  return (
    <AbsoluteFill>
      <FundoPerfilDoc tema={tema} semente={3} />
      <AreaSeguraDoc>
        {titulo ? (
          <div
            style={{
              fontFamily: tema.fonte_titulo,
              fontSize: ehVertical ? 52 : 58,
              fontWeight: tema.peso_titulo ?? 800,
              color: tema.texto,
              marginBottom: ehVertical ? 36 : 46,
              lineHeight: 1.14,
              opacity: interpolate(frame, [0, 14], [0, 1], CLAMP),
            }}
          >
            {titulo}
          </div>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: ehVertical ? 22 : 26, width: '100%' }}>
          {itens.map((item, idx) => {
            const inicio = 6 + idx * passo;
            const op = interpolate(frame, [inicio, inicio + 14], [0, 1], CLAMP);
            const dx = interpolate(frame, [inicio, inicio + 16], [28, 0], { ...CLAMP, easing: CURVA });
            const ehAtual = frame >= inicio && (idx === itens.length - 1 || frame < inicio + passo);
            const bgCard = tema.eh_claro ? tema.superficie : ehAtual ? tema.superficie : 'rgba(255, 255, 255, 0.02)';
            return (
              <div
                key={`${idx}-${item}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  padding: ehVertical ? '22px 26px' : '24px 34px',
                  borderRadius: tema.eh_claro ? 3 : 12,
                  backgroundColor: bgCard,
                  boxShadow: tema.eh_claro ? '0 5px 7px rgba(28, 27, 25, 0.16)' : undefined,
                  borderLeft: `6px solid ${ehAtual ? tema.destaque : tema.borda}`,
                  opacity: op,
                  transform: `translateX(${dx}px)`,
                }}
              >
                <span style={{ fontFamily: tema.fonte_numero, fontSize: 34, fontWeight: 700, color: tema.destaque, minWidth: 46 }}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span
                  style={{
                    fontFamily: tema.fonte_corpo,
                    fontSize: ehVertical ? 33 : 37,
                    fontWeight: ehAtual ? 600 : (tema.peso_corpo ?? 450),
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
      </AreaSeguraDoc>
    </AbsoluteFill>
  );
};

export const DocDadoComp: React.FC<PropsCena> = ({ params }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const valor = txt(params, 'valor', '0');
  const unidade = txt(params, 'unidade', '');
  const rotulo = txt(params, 'rotulo', '');
  const contexto = txt(params, 'contexto', '');
  const p = interpolate(frame, [0, 18], [0, 1], { ...CLAMP, easing: CURVA });

  return (
    <AbsoluteFill>
      <FundoPerfilDoc tema={tema} semente={4} />
      <AreaSeguraDoc centro>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 16,
            transform: `translateY(${interpolate(p, [0, 1], [22, 0])}px) scale(${interpolate(p, [0, 1], [0.95, 1])})`,
            opacity: p,
          }}
        >
          <span
            style={{
              fontFamily: tema.fonte_numero,
              fontSize: ehVertical ? 140 : 172,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1,
              color: tema.destaque,
            }}
          >
            {valor}
          </span>
          {unidade ? (
            <span style={{ fontFamily: tema.fonte_chapeu, fontSize: ehVertical ? 50 : 60, fontWeight: 700, color: tema.texto }}>
              {unidade}
            </span>
          ) : null}
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: tema.fonte_titulo,
            fontSize: ehVertical ? 48 : 54,
            fontWeight: tema.peso_titulo ?? 700,
            lineHeight: 1.18,
            color: tema.texto,
            textAlign: 'center',
            maxWidth: ehVertical ? 800 : 1280,
            opacity: interpolate(frame, [8, 22], [0, 1], CLAMP),
          }}
        >
          {rotulo}
        </div>
        {contexto ? (
          <div
            style={{
              marginTop: 18,
              fontFamily: tema.fonte_corpo,
              fontSize: ehVertical ? 31 : 34,
              lineHeight: 1.4,
              color: tema.texto_suave,
              textAlign: 'center',
              maxWidth: ehVertical ? 760 : 1080,
              opacity: interpolate(frame, [16, 30], [0, 1], CLAMP),
            }}
          >
            {contexto}
          </div>
        ) : null}
      </AreaSeguraDoc>
    </AbsoluteFill>
  );
};

export const DocFotoCheiaComp: React.FC<PropsCena> = ({ params, duracao }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const imagem = txt(params, 'imagem', '');
  const legenda = txt(params, 'legenda', '');
  const fonte = txt(params, 'fonte', '');
  const mov = txt(params, 'movimento', 'zoom_in');
  const progresso = interpolate(frame, [0, Math.max(1, duracao)], [0, 1], CLAMP);

  let escala = 1.04;
  let tx = 0;
  if (mov === 'zoom_in') escala = interpolate(progresso, [0, 1], [1.0, 1.08]);
  if (mov === 'zoom_out') escala = interpolate(progresso, [0, 1], [1.08, 1.0]);
  if (mov === 'pan_direita') {
    escala = 1.07;
    tx = interpolate(progresso, [0, 1], [-22, 22]);
  }
  if (mov === 'pan_esquerda') {
    escala = 1.07;
    tx = interpolate(progresso, [0, 1], [22, -22]);
  }

  if (ehVertical || tema.moldura_foto === 'recorte_papel' || tema.moldura_foto === 'ficha_arquivo' || !imagem) {
    return (
      <AbsoluteFill>
        <FundoPerfilDoc tema={tema} semente={6} />
        <AreaSeguraDoc centro>
          <QuadroFotoPerfil
            src={resolverSrcMidia(imagem)}
            tema={tema}
            escalaImg={escala}
            txImg={tx}
            legenda={legenda || undefined}
            fonte={fonte || undefined}
            semente={`cheia-${legenda}`}
            estiloExterno={{ width: '100%', height: ehVertical ? 820 : 840 }}
          />
        </AreaSeguraDoc>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: tema.fundo, overflow: 'hidden' }}>
      <Img
        src={resolverSrcMidia(imagem)}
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
            'linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.78) 100%)',
        }}
      />
      {(legenda || fonte) && (
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 72,
            borderLeft: `5px solid ${tema.destaque}`,
            paddingLeft: 22,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 32,
          }}
        >
          <div style={{ fontFamily: tema.fonte_corpo, fontSize: 36, fontWeight: 500, color: '#ffffff', maxWidth: 1280 }}>
            {legenda}
          </div>
          {fonte && <div style={{ fontFamily: tema.fonte_chapeu, fontSize: 20, color: 'rgba(255,255,255,0.78)' }}>{fonte}</div>}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const DocFotoTextoComp: React.FC<PropsCena> = ({ params, duracao }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const imagem = txt(params, 'imagem', '');
  const titulo = txt(params, 'titulo', '');
  const texto = txt(params, 'texto', '');
  const fonte = txt(params, 'fonte', '');
  const lado = txt(params, 'lado', 'esquerda');
  const imagemPrimeiro = ehVertical ? true : lado !== 'direita';

  const progresso = interpolate(frame, [0, Math.max(1, duracao)], [0, 1], CLAMP);
  const escalaImg =
    txt(params, 'movimento', 'zoom_in') === 'zoom_out'
      ? interpolate(progresso, [0, 1], [1.07, 1.0])
      : interpolate(progresso, [0, 1], [1.0, 1.07]);

  const opEntrada = interpolate(frame, [2, 16], [0, 1], { ...CLAMP, easing: CURVA });
  const dyEntrada = interpolate(frame, [2, 18], [22, 0], { ...CLAMP, easing: CURVA });

  const painelImagem = (
    <div
      style={{
        flex: ehVertical ? 'none' : 1.05,
        width: ehVertical ? '100%' : undefined,
        height: ehVertical ? 560 : '100%',
        opacity: opEntrada,
        transform: `translateY(${dyEntrada * 0.6}px)`,
      }}
    >
      <QuadroFotoPerfil
        src={resolverSrcMidia(imagem)}
        tema={tema}
        escalaImg={escalaImg}
        semente={`imgtxt-${titulo}`}
        estiloExterno={{ width: '100%', height: '100%' }}
      />
    </div>
  );

  const painelTexto = (
    <div
      style={{
        flex: ehVertical ? 'none' : 0.95,
        width: ehVertical ? '100%' : undefined,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: ehVertical ? 20 : 26,
        padding: ehVertical ? '8px 4px' : '0 16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 64, height: 5, borderRadius: tema.eh_claro ? 0 : 99, backgroundColor: tema.destaque }} />
        {fonte && (
          <span
            style={{
              fontFamily: tema.fonte_chapeu,
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: tema.destaque,
            }}
          >
            {fonte}
          </span>
        )}
      </div>
      <div
        style={{
          fontFamily: tema.fonte_titulo,
          fontSize: ehVertical ? 52 : 58,
          fontWeight: tema.peso_titulo ?? 800,
          lineHeight: 1.13,
          color: tema.texto,
          opacity: interpolate(frame, [4, 18], [0, 1], CLAMP),
          transform: `translateY(${interpolate(frame, [4, 18], [20, 0], { ...CLAMP, easing: CURVA })}px)`,
        }}
      >
        {titulo}
      </div>
      <div
        style={{
          fontFamily: tema.fonte_corpo,
          fontSize: ehVertical ? 32 : 34,
          fontWeight: tema.peso_corpo ?? 450,
          lineHeight: 1.44,
          color: tema.texto_suave,
          opacity: interpolate(frame, [10, 24], [0, 1], CLAMP),
        }}
      >
        {texto}
      </div>
    </div>
  );

  return (
    <AbsoluteFill>
      <FundoPerfilDoc tema={tema} semente={5} />
      <AbsoluteFill
        style={{
          padding: ehVertical ? '230px 140px 440px 115px' : '88px 112px',
          display: 'flex',
          flexDirection: ehVertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: ehVertical ? 44 : 68,
          boxSizing: 'border-box',
        }}
      >
        {imagemPrimeiro ? (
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
