import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { quebrarLinhas as linhas, temposPalavras, limpar } from '../../roteiro/palavras.ts';
import type { CenaTimeline, EstiloLegenda, EstiloLegendaGeral, FalaTimeline } from '../../roteiro/tipos.ts';

const SEGURA = 10; // frames que a legenda fica na tela depois da fala (evita piscar entre falas)
const LARGURA_UTIL = 900; // px

type Props = {
  falas: FalaTimeline[];
  estilos: Record<string, EstiloLegenda>;
  cenas: CenaTimeline[];
  geral?: EstiloLegendaGeral;
};

// Legenda karaoke corrida: duas linhas que rolam; a palavra falada acende na cor do personagem.
export const Legendas: React.FC<Props> = ({ falas, estilos, cenas, geral = {} }) => {
  const frame = useCurrentFrame();
  const idx = falas.findIndex((f, i) => {
    const prox = falas[i + 1]?.inicio ?? Infinity;
    return frame >= f.inicio && frame < Math.min(f.inicio + f.duracao + SEGURA, prox);
  });
  if (idx < 0) return null;
  const fala = falas[idx];

  const cena = cenas.find((c) => frame >= c.inicio && frame < c.inicio + c.duracao);
  const alto = cena?.params?.legenda === 'alto';
  const estilo = estilos[fala.quem] ?? {};
  const tamanho = geral.tamanho ?? 80;
  const destaque = estilo.cor ?? geral.destaque ?? '#e0392b';
  const corTexto = geral.cor ?? '#f2efe9';
  const caixaAlta = geral.caixa_alta ?? true;

  const brutas = fala.texto.split(/\s+/).filter(Boolean);
  const tempos = temposPalavras(fala);
  const visiveis = brutas.map((p, i) => ({ texto: limpar(p), tempo: tempos[i] })).filter((p) => p.texto);
  const rel = frame - fala.inicio;
  let atual = -1;
  visiveis.forEach((p, i) => {
    if (rel >= p.tempo[0]) atual = i;
  });

  const maxChars = Math.floor(LARGURA_UTIL / (tamanho * 0.64));
  const ls = linhas(visiveis.map((p) => p.texto), maxChars);
  const linhaAtual = Math.max(0, ls.findIndex((l) => l.includes(Math.max(0, atual))));
  const mostrar = [linhaAtual - 1, linhaAtual].filter((i) => i >= 0);
  const fim = fala.duracao + SEGURA;
  const saida = interpolate(rel, [fim - 6, fim], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // a linha nova sobe ao entrar
  const iniLinha = visiveis[ls[linhaAtual][0]].tempo[0];
  const subida = interpolate(rel, [iniLinha, iniLinha + 5], [tamanho * 0.5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        justifyContent: alto ? 'flex-start' : 'flex-end',
        alignItems: 'center',
        paddingTop: alto ? '15%' : 0,
        paddingBottom: alto ? 0 : '25%',
        opacity: saida,
      }}
    >
      <div
        style={{
          width: LARGURA_UTIL,
          textAlign: 'center',
          fontFamily: `"${geral.fonte ?? 'DejaVu Sans Condensed'}", "DejaVu Sans", sans-serif`,
          fontWeight: 'bold',
          fontSize: tamanho,
          lineHeight: 1.12,
          textTransform: caixaAlta ? 'uppercase' : 'none',
          WebkitTextStroke: `${geral.contorno ?? 3}px #000`,
          paintOrder: 'stroke',
          textShadow: '0 5px 16px rgba(0,0,0,0.95)',
          transform: `translateY(${subida}px)`,
        }}
      >
        {mostrar.map((li) => (
          <div key={li} style={{ whiteSpace: 'nowrap', opacity: li < linhaAtual ? 0.4 : 1, transform: li < linhaAtual ? 'scale(0.88)' : 'none' }}>
            {ls[li].map((i) => {
              const p = visiveis[i];
              const dita = rel >= p.tempo[0];
              const ehAtual = i === atual && rel < p.tempo[1] + 4;
              const entrada = interpolate(rel, [p.tempo[0], p.tempo[0] + 3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              const tx = estilo.tremor ? (random(`lt-x-${frame}-${i}`) - 0.5) * 9 : 0;
              const ty = estilo.tremor ? (random(`lt-y-${frame}-${i}`) - 0.5) * 9 : 0;
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    margin: '0 0.18em',
                    color: ehAtual ? destaque : corTexto,
                    opacity: dita ? 0.3 + 0.7 * entrada : 0.28,
                    transform: `translate(${tx}px, ${ty + (dita ? (1 - entrada) * 10 : 0)}px) scale(${ehAtual ? 1.08 : 1})`,
                  }}
                >
                  {p.texto}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
