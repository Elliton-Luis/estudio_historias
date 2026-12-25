import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { ContextoTemaPerfil } from '../../perfis/_base/params.ts';
import { obterCena, obterOverlayLegendaReact } from '../../perfis/registro_cenas.ts';
import type { TimelineProjeto } from '../contratos.ts';
import { Transicao2D } from './transicoes.tsx';

export const Projeto2D: React.FC<{
  timeline: TimelineProjeto;
  semAudio?: boolean;
  exibirLegendaReact?: boolean;
}> = ({ timeline, semAudio = true, exibirLegendaReact = false }) => {
  const OverlayLegenda =
    exibirLegendaReact && timeline.legendas ? obterOverlayLegendaReact(timeline.legenda.modo) : null;

  return (
    <ContextoTemaPerfil.Provider value={timeline.tema}>
      <AbsoluteFill style={{ backgroundColor: timeline.tema.fundo, overflow: 'hidden' }}>
        {timeline.cenas.map((c, idx) => {
          const Cena = obterCena(c.tipo);
          return (
            <Sequence key={c.id} name={c.id} from={c.inicio} durationInFrames={c.duracao}>
              <Transicao2D tipo={c.transicao} duracaoFrames={c.duracao} ehPrimeira={idx === 0}>
                <Cena params={c.params} duracao={c.duracao} />
              </Transicao2D>
            </Sequence>
          );
        })}

        {timeline.vinheta > 0 && (
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background: `radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,${timeline.vinheta}) 100%)`,
            }}
          />
        )}

        {OverlayLegenda && timeline.falas.length > 0 && (
          <OverlayLegenda falas={timeline.falas} config={timeline.legenda} />
        )}

        {!semAudio && timeline.audio_unico && (
          <Audio src={staticFile(timeline.audio_unico)} />
        )}
      </AbsoluteFill>
    </ContextoTemaPerfil.Provider>
  );
};
