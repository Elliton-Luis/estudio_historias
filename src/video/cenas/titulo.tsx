import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { bool, CLAMP, txt, type Exemplo, type PropsCena } from '../lib/params.ts';

export const exemplo: Exemplo = {
  descricao: 'Cartela 2D: titulo com letras falhando, brasas subindo e fumaca.',
  segundos: 4,
  params: { serie: 'TERCEIRO ANDAR', texto: 'TRÊS BATIDAS', subtitulo: 'EPISÓDIO 1', brasas: true },
};

// params: texto, subtitulo, serie (rotulo pequeno no topo), cor, brasas
export default function Titulo({ params, duracao }: PropsCena) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const texto = txt(params, 'texto', 'SEM TITULO');
  const subtitulo = txt(params, 'subtitulo', '');
  const serie = txt(params, 'serie', '');
  const cor = txt(params, 'cor', '#c0161f');
  const comBrasas = bool(params, 'brasas', true);

  const opacidade = interpolate(frame, [0, fps * 0.6, duracao - fps * 0.4, duracao], [0, 1, 1, 0], CLAMP);
  const zoom = interpolate(frame, [0, duracao], [1.08, 1]);
  const glitch = random(`glitch-${Math.floor(frame / 2)}`) > 0.88;
  const dx = glitch ? (random(`gx-${frame}`) - 0.5) * 36 : 0;
  const maiorPalavra = Math.max(...texto.split(/\s+/).map((p) => p.length));
  const tamanho = Math.min(150, 880 / (maiorPalavra * 0.82));

  const brasas = comBrasas
    ? Array.from({ length: 70 }, (_, i) => {
        const vel = 2 + random(`bv${i}`) * 5;
        const y = height - ((frame * vel + random(`by${i}`) * height) % (height + 100));
        const x = random(`bx${i}`) * width + Math.sin(frame / 20 + i) * 30;
        const tam = 2 + random(`bs${i}`) * 5;
        const vida = 1 - y / height;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: tam,
              height: tam,
              borderRadius: '50%',
              background: '#ff7a2a',
              boxShadow: `0 0 ${tam * 3}px #ff5a00`,
              opacity: (1 - vida) * (0.5 + random(`bf${i}-${Math.floor(frame / 3)}`) * 0.5),
            }}
          />
        );
      })
    : null;

  return (
    <AbsoluteFill style={{ background: '#000', opacity: opacidade }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 40% at 50% ${100 - (frame / duracao) * 10}%, rgba(120,20,5,0.55) 0%, transparent 70%)`,
        }}
      />
      {brasas}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', transform: `scale(${zoom})` }}>
        {serie && (
          <div style={{ fontFamily: '"DejaVu Sans Condensed", sans-serif', fontSize: 34, letterSpacing: '0.6em', color: '#8d8478', marginBottom: 50 }}>
            {serie}
          </div>
        )}
        <h1
          style={{
            margin: 0,
            padding: '0 50px',
            textAlign: 'center',
            fontFamily: '"DejaVu Serif", Georgia, serif',
            fontWeight: 'bold',
            fontSize: tamanho,
            lineHeight: 1.05,
            color: '#ece4d4',
            transform: `translateX(${dx}px)`,
            textShadow: glitch ? `-10px 0 ${cor}, 10px 0 #18c8d0` : `0 0 50px ${cor}, 0 0 8px rgba(0,0,0,0.9)`,
          }}
        >
          {texto.split('').map((l, i) => (
            <span key={i} style={{ opacity: random(`letra-${i}-${Math.floor(frame / 5)}`) < 0.06 ? 0.15 : 1 }}>
              {l}
            </span>
          ))}
        </h1>
        {subtitulo && (
          <div style={{ marginTop: 46, fontFamily: '"DejaVu Serif", serif', fontSize: 42, color: cor, letterSpacing: '0.35em' }}>
            {subtitulo}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
