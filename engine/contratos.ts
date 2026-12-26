// Contratos puros entre ENGINE, VIDEO PROFILES, CABINE e ADAPTADORES.
// A engine nunca conhece nomes ou regras especificas de perfis: tudo passa por estes tipos.

export type ProporcaoTela = '9:16' | '16:9';

export type FormatoVideo = {
  proporcao: ProporcaoTela;
  largura: number;
  altura: number;
  fps: number;
};

export type TipoTransicao =
  | 'corte'
  | 'fade'
  | 'dissolve'
  | 'deslizar_cima'
  | 'deslizar_lado'
  | 'zoom_suave';

export type TexturaFundo =
  | 'papel_colagem'
  | 'cinema_escuro'
  | 'mesa_arquivo'
  | 'grade_tecnica';

export type MolduraFoto =
  | 'recorte_papel'
  | 'cinema_vinheta'
  | 'ficha_arquivo'
  | 'geometrica_limpa';

export type TemaVisualPerfil = {
  eh_claro: boolean;
  fundo: string;
  fundo_secundario: string;
  superficie: string;
  borda: string;
  texto: string;
  texto_suave: string;
  destaque: string;
  destaque_secundario?: string;
  fonte_chapeu: string;
  fonte_titulo: string;
  fonte_numero: string;
  fonte_corpo: string;
  peso_titulo?: number;
  peso_corpo?: number;
  caixa_alta_chapeu?: boolean;
  textura: TexturaFundo;
  moldura_foto: MolduraFoto;
};

export type ConfigLegendaPerfil = {
  modo: 'tira_papel' | 'editorial_limpa' | 'desativada';
  fonte: string;
  tamanho: number;
  cor: string;
  destaque: string;
  caixa_alta?: boolean;
  contorno?: number;
};

export type RegraFoleyCena = {
  som: string;
  em_s?: number;
  em_fracao?: number; // ex.: 0.56 = 56% da duracao da cena (limitado por max_em_s se informado)
  max_em_s?: number;
  volume: number;
  duracao_s?: number;
};

export type CriteriosQualidadePerfil = {
  lufs_alvo_com_voz: number;
  tolerancia_lufs: number;
  lufs_min_sem_voz: number;
  true_peak_max_dbtp: number;
  margem_min_fala_fundo_db: number;
  brilho_min_yavg: number;
  brilho_max_yavg: number;
  max_cenas?: number;
  min_cenas?: number;
  max_chars_param?: Record<string, number>;
};

export type PerfilVideo = {
  id: string;
  nome: string;
  descricao: string;
  proporcao_padrao: ProporcaoTela;
  fps_padrao: number;
  grao_1080p: number;
  vinheta: number;
  transicao_padrao: TipoTransicao;
  usa_gancho_overlay?: boolean;
  exige_fala_por_padrao?: boolean;
  tema: TemaVisualPerfil;
  legenda: ConfigLegendaPerfil;
  cenas_permitidas: string[];
  foley_padrao: Record<string, RegraFoleyCena[]>;
  qualidade: CriteriosQualidadePerfil;
  regras_md?: string; // carregado automaticamente de perfis/<id>/REGRAS.md
};

// ---------- Roteiro e Timeline (em memoria / manifesto) ----------

export type ConfigVozRoteiro = {
  provedor: 'kokoro' | 'magpie';
  voz: string;
  idioma?: string;
  velocidade?: number;
  cor?: string;
};

export type FalaCena = {
  quem: string;
  texto: string;
  pausa_antes?: number;
};

export type SomCena = {
  som: string;
  em?: number;
  volume?: number;
  duracao?: number | 'cena';
};

export type CenaRoteiro = {
  id: string;
  tipo: string;
  duracao_min?: number;
  transicao?: TipoTransicao;
  params: Record<string, unknown>;
  falas: FalaCena[];
  sons: SomCena[];
  busca_imagem?: string; // consulta opcional para adaptador de imagens quando faltar foto local
};

export type RoteiroParsed = {
  idioma?: string;
  titulo: string;
  perfil: string;
  formato: FormatoVideo;
  audio_externo?: string; // caminho relativo ao projeto (ex.: originais/voz.mp3)
  musica?: { arquivo: string; volume: number };
  legendas: boolean;
  vozes: Record<string, ConfigVozRoteiro>;
  cenas: CenaRoteiro[];
};

export type PalavraAlinhada = [number, number] | null; // [frame_ini, frame_fim] relativo ao inicio da fala

export type FalaTimeline = {
  id: string;
  arquivo: string;
  quem: string;
  texto: string;
  inicio: number; // frame absoluto
  duracao: number; // frames
  palavras?: PalavraAlinhada[];
  termos?: string[]; // só em texto sem espaços
};

export type SomTimeline = {
  arquivo: string; // caminho relativo a pasta de sons ou projeto
  inicio: number; // frame absoluto
  duracao?: number; // frames
  volume: number;
};

export type CenaTimeline = {
  id: string;
  tipo: string;
  transicao: TipoTransicao;
  params: Record<string, unknown>;
  inicio: number; // frame absoluto
  duracao: number; // frames
};

export type TimelineProjeto = {
  titulo: string;
  perfil: string;
  formato: FormatoVideo;
  duracao: number; // total em frames
  tema: TemaVisualPerfil;
  legenda: ConfigLegendaPerfil;
  legendas: boolean;
  grao_1080p: number;
  vinheta: number;
  metodo_alinhamento?: string;
  audio_unico?: string; // quando sincronizado com 1 audio externo inteiro (ElevenLabs)
  musica?: { arquivo: string; volume: number };
  cenas: CenaTimeline[];
  falas: FalaTimeline[];
  sons: SomTimeline[];
};

// ---------- Estado do Pipeline, Qualidade e Armazenamento ----------

export type EtapaId =
  | 'ingestao'
  | 'roteiro'
  | 'audio'
  | 'midia'
  | 'previa'
  | 'qualidade'
  | 'final';

export type StatusEtapa = 'pendente' | 'rodando' | 'pausado' | 'concluido' | 'erro';

export type EstadoEtapa = {
  status: StatusEtapa;
  progresso_pct: number;
  hash_entrada?: string;
  detalhe?: string;
  iniciado_em?: string;
  concluido_em?: string;
  erro?: string;
};

export type ModoVozProjeto = 'externo' | 'sem_voz' | 'tts_kokoro' | 'tts_magpie';

export type StatusProjeto =
  | 'aguardando_roteiro'
  | 'aguardando_audio'
  | 'em_producao'
  | 'em_revisao'
  | 'aprovado'
  | 'erro';

export type ItemVerificacaoQualidade = {
  codigo: string;
  categoria: 'audio' | 'video' | 'roteiro';
  status: 'ok' | 'aviso' | 'falha';
  mensagem: string;
  valor_medido?: number | string;
  limite_esperado?: string;
};

export type RelatorioQualidade = {
  avaliado_em: string;
  alvo_avaliado: 'previa' | 'final';
  aprovavel: boolean;
  metricas: {
    duracao_video_s: number;
    duracao_audio_s: number;
    largura: number;
    altura: number;
    fps: number;
    bitrate_kbps: number;
    lufs_integrado: number | null;
    true_peak_dbtp: number | null;
    margem_fala_fundo_db: number | null;
    brilho_medio_yavg: number | null;
  };
  itens: ItemVerificacaoQualidade[];
};

export type AssetProjeto = {
  id: string;
  tipo: 'imagem' | 'som' | 'musica' | 'audio_voz';
  caminho_no_projeto: string;
  origem: string;
  licenca?: string;
  tags?: string[];
  reutilizavel: boolean;
  promovido_em_assets?: string;
  automatica?: true; // veio de busca automática: não conta como foto avulsa
};

export type ImagemDaCena = { caminho: string; busca?: string };

export type QuadroSegmentoPreview = {
  cena_id: string;
  tipo: string;
  duracao_s: number;
  miniatura?: string; // caminho relativo ao projeto
  escala_renderizada?: number;
};

export type ManifestoProjeto = {
  versao: 1;
  id: string;
  slug: string;
  titulo: string;
  perfil: string;
  proporcao: ProporcaoTela;
  modo_voz: ModoVozProjeto;
  tema_inicial?: string;
  idioma: string;
  duracao_alvo_s: number;
  status: StatusProjeto;
  criado_em: string;
  atualizado_em: string;
  aprovado_em?: string;
  intermediarios_limpos?: boolean;
  etapas: Record<EtapaId, EstadoEtapa>;
  segmentos: QuadroSegmentoPreview[];
  assets: AssetProjeto[];
  imagens_por_cena?: Record<string, ImagemDaCena>;
  caminhos: {
    pasta_projeto: string;
    roteiro: string;
    locucao_elevenlabs?: string;
    audio_original?: string;
    audio_final?: string;
    previa_mp4?: string;
    previa_cena_mp4?: string;
    folha_contato?: string;
    qualidade_json?: string;
    output_final_mp4?: string;
  };
  qualidade?: RelatorioQualidade;
};

// ---------- Contratos dos Adaptadores Substituiveis ----------

export type MensagemChat = { role: 'system' | 'user' | 'assistant'; content: string };

export type AdaptadorTexto = {
  nome: string;
  disponivel(): boolean;
  listarModelos?(): Promise<string[]>;
  gerar(mensagens: MensagemChat[], modelo?: string): Promise<string>;
};

export type ResultadoBuscaImagem = {
  id_externo: string;
  titulo: string;
  url_download: string;
  url_pagina?: string;
  autor?: string;
  licenca: string;
  largura?: number;
  altura?: number;
  provedor: string;
};

export type AdaptadorImagem = {
  nome: string;
  disponivel(): boolean;
  buscar(consulta: string, limite?: number): Promise<ResultadoBuscaImagem[]>;
};

export type EscopoLimpeza =
  | 'intermediarios'
  | 'assets_baixados'
  | 'projetos_e_outputs'
  | 'configuracoes';
