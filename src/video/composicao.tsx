import { Composition } from 'remotion';
import type { Timeline } from '../roteiro/tipos.ts';
import { Episodio } from './episodio.tsx';

const VAZIA: Timeline = {
  titulo: '', formato: { largura: 1080, altura: 1920, fps: 24 }, duracao: 30,
  cenas: [], falas: [], sons: [], efeitos: {}, legendas: true, estilos: {},
};

export const Composicao = () => (
  <Composition
    id="episodio"
    component={Episodio}
    defaultProps={{ timeline: VAZIA }}
    width={VAZIA.formato.largura}
    height={VAZIA.formato.altura}
    fps={VAZIA.formato.fps}
    durationInFrames={VAZIA.duracao}
    calculateMetadata={({ props: { timeline } }) => ({
      durationInFrames: Math.max(1, timeline.duracao),
      fps: timeline.formato.fps,
      width: timeline.formato.largura,
      height: timeline.formato.altura,
    })}
  />
);
