import { Composition, registerRoot } from 'remotion';
import { TEMA_PADRAO, type TimelineLongo } from '../tipos.ts';
import { ComposicaoLongo } from './composicao.tsx';

const TIMELINE_DEMO: TimelineLongo = {
  titulo: 'Teste Formato Longo 16:9',
  largura: 1920,
  altura: 1080,
  fps: 30,
  duracao_s: 12,
  tema: TEMA_PADRAO,
  blocos: [
    {
      id: 'b1',
      tipo: 'capa_capitulo',
      numero: 'CAPITULO 01',
      titulo: 'O Mito da Motivacao Diaria',
      subtitulo: 'Por que quase todo projeto para na terceira semana',
      inicio_s: 0,
      fim_s: 4,
      transicao: 'dissolve',
      transicao_frames: 15,
      texto_falado: '',
    },
    {
      id: 'b2',
      tipo: 'dado_destaque',
      valor: '92%',
      rotulo: 'das metas anuais nao chegam ao terceiro mes',
      contexto: 'Nao por falta de vontade, mas por excesso de atrito no processo.',
      inicio_s: 4,
      fim_s: 8,
      transicao: 'deslizar_cima',
      transicao_frames: 15,
      texto_falado: '',
    },
    {
      id: 'b3',
      tipo: 'frase_impacto',
      texto: 'Consistencia nao vem de inspiracao. Vem de um sistema sem atrito.',
      destaque: 'sistema atrito',
      inicio_s: 8,
      fim_s: 12,
      transicao: 'zoom_suave',
      transicao_frames: 15,
      texto_falado: '',
    },
  ],
};

export const RaizLongo: React.FC = () => (
  <Composition
    id="video-longo"
    component={ComposicaoLongo}
    defaultProps={{ timeline: TIMELINE_DEMO }}
    calculateMetadata={({ props }) => {
      const tl = props.timeline;
      return {
        width: tl.largura,
        height: tl.altura,
        fps: tl.fps,
        durationInFrames: Math.max(1, Math.round(tl.duracao_s * tl.fps)),
      };
    }}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={360}
  />
);

registerRoot(RaizLongo);
