import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { TEMA_PADRAO, type TimelineLongo } from '../tipos.ts';
import { RenderBloco } from './modelos.tsx';
import { TransicaoSuave } from './transicoes.tsx';

export const ComposicaoLongo: React.FC<{ timeline: TimelineLongo }> = ({
  timeline,
}) => {
  const { fps, tema, blocos, audio } = timeline;
  const temaAtivo = tema ?? TEMA_PADRAO;

  return (
    <AbsoluteFill style={{ backgroundColor: temaAtivo.fundo }}>
      {audio ? (
        <Audio
          src={
            /^(https?:|data:|file:)/.test(audio)
              ? audio
              : staticFile(audio.replace(/^\/+/, ''))
          }
        />
      ) : null}

      {blocos.map((bloco, i) => {
        const ehPrimeira = i === 0;
        const ehUltima = i === blocos.length - 1;
        const inicioFrame = Math.max(0, Math.round(bloco.inicio_s * fps));
        const fimBase = Math.max(inicioFrame + 1, Math.round(bloco.fim_s * fps));
        const tFrames = bloco.transicao_frames ?? 15;

        // Prolonga a cena que sai durante a transicao para cruzar suavemente com a proxima,
        // mantendo a entrada da proxima cravada no tempo exato da fala.
        const extraSaida = ehUltima ? 0 : tFrames;
        const duracaoFrames = Math.max(1, fimBase - inicioFrame + extraSaida);

        return (
          <Sequence
            key={bloco.id}
            from={inicioFrame}
            durationInFrames={duracaoFrames}
            name={`${bloco.id} (${bloco.tipo})`}
          >
            <TransicaoSuave
              tipo={bloco.transicao}
              duracaoFrames={duracaoFrames}
              transicaoFrames={tFrames}
              ehPrimeira={ehPrimeira}
              ehUltima={ehUltima}
            >
              <RenderBloco
                bloco={bloco}
                tema={temaAtivo}
                duracaoFrames={duracaoFrames}
              />
            </TransicaoSuave>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
