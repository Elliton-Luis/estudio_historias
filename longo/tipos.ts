export type TipoTransicao =
  | 'dissolve'
  | 'deslizar_cima'
  | 'deslizar_lado'
  | 'zoom_suave'
  | 'nenhuma';

export type TemaLongo = {
  fundo: string;
  fundo_secundario: string;
  texto: string;
  texto_suave: string;
  destaque: string;
  fonte_titulo: string;
  fonte_corpo: string;
};

export const TEMA_PADRAO: TemaLongo = {
  fundo: '#0b0d12',
  fundo_secundario: '#141824',
  texto: '#f4f6fb',
  texto_suave: '#9aa3b8',
  destaque: '#e8b949',
  fonte_titulo: 'Inter, system-ui, -apple-system, sans-serif',
  fonte_corpo: 'Inter, system-ui, -apple-system, sans-serif',
};

export type BlocoCena =
  | {
      id: string;
      tipo: 'capa_capitulo';
      titulo: string;
      subtitulo?: string;
      numero?: string;
    }
  | {
      id: string;
      tipo: 'frase_impacto';
      texto: string;
      destaque?: string;
      autor?: string;
      alinhamento?: 'centro' | 'esquerda';
    }
  | {
      id: string;
      tipo: 'lista_topicos';
      titulo?: string;
      itens: string[];
    }
  | {
      id: string;
      tipo: 'dado_destaque';
      valor: string;
      unidade?: string;
      rotulo: string;
      contexto?: string;
    }
  | {
      id: string;
      tipo: 'imagem_cheia';
      imagem: string;
      legenda?: string;
      fonte?: string;
      movimento?: 'zoom_in' | 'zoom_out' | 'pan_direita' | 'pan_esquerda';
    }
  | {
      id: string;
      tipo: 'imagem_texto';
      imagem: string;
      titulo: string;
      texto: string;
      lado?: 'esquerda' | 'direita';
      movimento?: 'zoom_in' | 'zoom_out';
    }
  | {
      id: string;
      tipo: 'cenario_animado';
      cenario: 'terremoto_europa' | 'debate_igreja' | 'aquino_estudo' | 'catedral_dialogo';
      titulo?: string;
      subtitulo?: string;
    };

export type BlocoTimeline = BlocoCena & {
  inicio_s: number;
  fim_s: number;
  transicao: TipoTransicao;
  transicao_frames: number;
  texto_falado: string;
};

export type TimelineLongo = {
  titulo: string;
  largura: number;
  altura: number;
  fps: number;
  duracao_s: number;
  tema: TemaLongo;
  audio?: string;
  blocos: BlocoTimeline[];
};
