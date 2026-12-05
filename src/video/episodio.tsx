import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import type { Timeline } from '../roteiro/tipos.ts';
import { obterCena } from './cenas/registro.ts';
import { Efeitos } from './componentes/efeitos.tsx';
import { Legendas } from './componentes/legendas.tsx';
import { Transicao } from './componentes/transicao.tsx';
import { Tremor, Zoom } from './componentes/dinamica.tsx';
import { Gancho } from './componentes/gancho.tsx';
import { FiltroVHS } from './componentes/vhs.tsx';
import { FiltroAnalogico } from './componentes/analogico.tsx';
import { Contexto } from './lib/contexto.ts';

// Monta o episodio: cenas em sequencia (com transicao) + efeitos de tela + legendas + audio.
// O audio aqui serve para o preview no Studio; o mp4 final usa a mixagem do ffmpeg
// (src/pipeline/mixagem.ts), assim mudar um som nao exige renderizar video de novo.
export const Episodio: React.FC<{ timeline: Timeline; semAudio?: boolean }> = ({ timeline, semAudio }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const arq = (a: string) => staticFile((timeline.base ?? '') + a);
  const trilha = timeline.trilha;

  return (
    <Contexto.Provider value={{ visual3d: timeline.visual3d ?? {}, dinamica: timeline.dinamica ?? {} }}>
    <AbsoluteFill style={{ background: '#000' }}>
      <Analogico timeline={timeline}>
      <Tremor impactos={timeline.impactos ?? []} escala={timeline.dinamica?.tremor_impacto ?? 1}>
        {timeline.cenas.map((c) => {
          const Cena = obterCena(c.tipo);
          return (
            <Sequence key={c.id} name={c.id} from={c.inicio} durationInFrames={c.duracao}>
              <Transicao tipo={c.transicao ?? 'fade'}>
                <Zoom duracao={c.duracao} forca={typeof c.params.zoom === 'number' ? c.params.zoom : (timeline.dinamica?.zoom ?? 0.05)} semente={c.id}>
                  {c.params.vhs ? (
                    <FiltroVHS data={String(c.params.vhs_data ?? '')} hora={String(c.params.vhs_hora ?? '03:14')} inicioSeg={Number(c.params.vhs_seg ?? 0)}>
                      <Cena params={c.params} duracao={c.duracao} />
                    </FiltroVHS>
                  ) : (
                    <Cena params={c.params} duracao={c.duracao} />
                  )}
                </Zoom>
              </Transicao>
            </Sequence>
          );
        })}
      </Tremor>

      <Efeitos {...timeline.efeitos} />
      {timeline.gancho && <Gancho texto={timeline.gancho.texto} ate={timeline.gancho.ate} />}
      {timeline.legendas && <Legendas falas={timeline.falas} estilos={timeline.estilos ?? {}} cenas={timeline.cenas} geral={timeline.legenda} />}
      </Analogico>

      {!semAudio && timeline.falas.map((f) => (
        <Sequence key={f.arquivo} name={`fala ${f.arquivo}`} from={f.inicio} durationInFrames={f.duracao} layout="none">
          <Audio src={arq(f.arquivo)} />
        </Sequence>
      ))}
      {!semAudio && timeline.sons.map((s, i) => (
        <Sequence key={`${s.arquivo}-${i}`} name={s.arquivo} from={s.inicio} durationInFrames={s.duracao} layout="none">
          <Audio src={arq(s.arquivo)} volume={s.volume} />
        </Sequence>
      ))}
      {!semAudio && trilha && (
        <Audio
          loop
          src={arq(trilha.arquivo)}
          volume={(f) =>
            interpolate(f, [0, fps * 2, durationInFrames - fps * 2, durationInFrames], [0, trilha.volume, trilha.volume, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      )}
    </AbsoluteFill>
    </Contexto.Provider>
  );
};

// Filtro de fita velha no episodio inteiro quando o estilo pede (efeitos.analogico); cena com distorcao=0..1 sobe o efeito
const Analogico: React.FC<{ timeline: Timeline; children: React.ReactNode }> = ({ timeline, children }) => {
  const forca = timeline.efeitos?.analogico ?? 0;
  if (!forca) return <>{children}</>;
  const picos = timeline.cenas
    .filter((c) => typeof c.params.distorcao === 'number')
    .map((c) => ({ de: c.inicio, ate: c.inicio + c.duracao, forca: c.params.distorcao as number }));
  return <FiltroAnalogico forca={forca} picos={picos} cor={timeline.efeitos?.analogico_cor} osd={timeline.efeitos?.osd} aberracao={timeline.efeitos?.aberracao} crt={timeline.efeitos?.crt} proporcao43={timeline.efeitos?.proporcao_4_3}>{children}</FiltroAnalogico>;
};

// Uma cena isolada do episodio (com o audio daquele trecho)
export const TrechoEpisodio: React.FC<{ timeline: Timeline; cena: string }> = ({ timeline, cena }) => {
  const c = timeline.cenas.find((x) => x.id === cena);
  return (
    <Sequence from={-(c?.inicio ?? 0)} layout="none">
      <Episodio timeline={timeline} />
    </Sequence>
  );
};
