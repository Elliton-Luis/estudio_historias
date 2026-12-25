import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ConfigLegendaPerfil, FalaTimeline } from '../../engine/contratos.ts';
import { limparPalavra, quebrarLinhas, temposPalavras } from '../../engine/roteiro/palavras.ts';
import {
  COR_COLAGEM,
  ESTILO_TITULO,
  SOMBRA_PECA,
  clipRecorteColagem,
  useFontesColagem,
  useTexturasColagem,
} from './papel_editorial.tsx';

const SEGURA_FRAMES = 10;

export const LegendaTiraPapel: React.FC<{
  falas: FalaTimeline[];
  config: ConfigLegendaPerfil;
}> = ({ falas, config }) => {
  useFontesColagem();
  const { texClaro } = useTexturasColagem();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ehVertical = height > width;

  const idx = falas.findIndex((f, i) => {
    const prox = falas[i + 1]?.inicio ?? Infinity;
    return frame >= f.inicio && frame < Math.min(f.inicio + f.duracao + SEGURA_FRAMES, prox);
  });
  if (idx < 0) return null;
  const fala = falas[idx];

  const brutas = fala.texto.split(/\s+/).filter(Boolean);
  const tempos = temposPalavras(fala);
  const visiveis = brutas
    .map((p, i) => ({ texto: p, limpo: limparPalavra(p), tempo: tempos[i] }))
    .filter((p) => p.limpo);
  if (!visiveis.length) return null;

  const rel = frame - fala.inicio;
  let atual = 0;
  visiveis.forEach((p, i) => {
    if (rel >= p.tempo[0]) atual = i;
  });

  const ls = quebrarLinhas(
    visiveis.map((p) => p.texto),
    ehVertical ? 22 : 34,
  );
  const li = Math.max(0, ls.findIndex((l) => l.includes(atual)));
  const grupo = ls[li] ?? ls[0];
  const iniBloco = visiveis[grupo[0]].tempo[0];
  const pIn = interpolate(rel, [iniBloco, iniBloco + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const inclinacoes = [-1.2, 0.9, -0.7, 1.1, -0.8];
  const rot = inclinacoes[(idx * 3 + li) % inclinacoes.length];

  return (
    <div
      style={{
        position: 'absolute',
        left: 90,
        right: 90,
        bottom: ehVertical ? 430 : 68,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          filter: SOMBRA_PECA,
          opacity: pIn,
          transformOrigin: 'center center',
          transform: `rotate(${rot}deg) scale(${(0.93 + 0.07 * pIn).toFixed(4)})`,
          maxWidth: ehVertical ? 880 : 1260,
        }}
      >
        <div
          style={{
            backgroundColor: COR_COLAGEM.papelClaro,
            backgroundImage: texClaro ? `url(${texClaro})` : undefined,
            padding: '14px 28px 16px 28px',
            clipPath: clipRecorteColagem(`leg-tira-${idx}-${li}`),
            ...ESTILO_TITULO,
            fontSize: config.tamanho || 54,
            lineHeight: 1.1,
            color: config.cor || COR_COLAGEM.tinta,
            textAlign: 'center',
          }}
        >
          {grupo.map((wi, k) => {
            const p = visiveis[wi];
            const ehAtual = wi === atual;
            const ehNumero = /[+-]?\d+[,.]?\d*%?/.test(p.texto);
            return (
              <span key={wi} style={ehAtual || ehNumero ? { color: config.destaque || COR_COLAGEM.vermelho } : undefined}>
                {p.texto}
                {k < grupo.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
