import { Composition, registerRoot } from 'remotion';
import type { TimelineProjeto } from '../contratos.ts';
import { criarFormatoVideo } from '../roteiro/parser.ts';
import { Projeto2D } from './composicao.tsx';

const VAZIA: TimelineProjeto = {
  titulo: '',
  perfil: 'colagem_editorial',
  formato: criarFormatoVideo('9:16', 24),
  duracao: 1,
  tema: {
    eh_claro: false,
    fundo: '#0B0D12',
    fundo_secundario: '#151A26',
    superficie: 'rgba(255,255,255,0.04)',
    borda: 'rgba(255,255,255,0.18)',
    texto: '#F4F6FB',
    texto_suave: '#A3ACBF',
    destaque: '#E8B949',
    fonte_chapeu: 'sans-serif',
    fonte_titulo: 'sans-serif',
    fonte_numero: 'sans-serif',
    fonte_corpo: 'serif',
    textura: 'cinema_escuro',
    moldura_foto: 'cinema_vinheta',
  },
  legenda: {
    modo: 'editorial_limpa',
    fonte: 'DejaVu Sans',
    tamanho: 58,
    cor: '#F4F6FB',
    destaque: '#E8B949',
  },
  legendas: false,
  grao_1080p: 0,
  vinheta: 0,
  cenas: [],
  falas: [],
  sons: [],
};

registerRoot(() => (
  <Composition
    id="projeto2d"
    component={Projeto2D}
    defaultProps={{ timeline: VAZIA, semAudio: true, exibirLegendaReact: false }}
    width={1080}
    height={1920}
    fps={24}
    durationInFrames={1}
    calculateMetadata={({ props }) => ({
      width: props.timeline.formato.largura,
      height: props.timeline.formato.altura,
      fps: props.timeline.formato.fps,
      durationInFrames: Math.max(1, props.timeline.duracao),
    })}
  />
));
