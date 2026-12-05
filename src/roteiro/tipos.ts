// Formato do roteiro (episodio.json) e da timeline gerada a partir dele.
// Ver docs/formato_episodio.md.

export type Formato = { largura: number; altura: number; fps: number };

export const MOTORES_TTS = ['kokoro', 'qwen', 'magpie'] as const;
export const EFEITOS_VOZ = [
  'grave', 'demonio', 'monstro', 'fantasma', 'radio', 'eco', 'distorcido', 'agudo', 'abafado', 'sussurrado', 'telefone', 'locutor', 'robotico', 'monotono', 'monotono_total', 'monotono_suave', 'maquina', 'maquina_leve', 'transmissao', 'fita_velha', 'falha_1s',
] as const;

export type EfeitoVoz = string | string[];

export type Voz = {
  motor?: (typeof MOTORES_TTS)[number]; // padrao: kokoro
  voz?: string; // kokoro e magpie
  idioma?: string; // ex.: pt-BR, en-US
  velocidade?: number; // kokoro
  descricao?: string; // qwen: voz descrita em texto
  referencia?: string; // qwen: .wav para clonar
  referencia_texto?: string;
  efeito?: EfeitoVoz; // efeito padrao do personagem
  cor?: string; // cor da palavra em destaque na legenda
  tremor?: boolean; // legenda tremendo (entidades)
};

export type EstiloLegenda = { cor?: string; tremor?: boolean };

export type Fala = {
  quem: string; // chave em Episodio.vozes
  texto: string;
  pausa_antes?: number; // segundos extras antes da fala
  efeito?: EfeitoVoz; // sobrescreve o efeito da voz so nesta fala
};

export type SomCena = {
  som: string; // nome em assets/sons/<som>.wav (gerado por src/audio/sfx.py se nao existir)
  em?: number; // segundos desde o inicio da cena
  volume?: number;
  duracao?: number | 'cena'; // corta o som (segundos) ou 'cena' = ate o fim da cena; padrao: som inteiro
};

export type Cena = {
  id: string;
  tipo: string; // nome de um arquivo em src/video/cenas/<tipo>.tsx
  duracao_min?: number; // segundos
  transicao?: Transicao; // como a cena entra (padrao: fade)
  musica?: number; // intensidade da musica nesta cena, 0..1 (padrao: a da cena anterior)
  params?: Record<string, unknown>;
  falas?: Fala[];
  sons?: SomCena[];
};

export const TRANSICOES = ['fade', 'glitch', 'flash', 'corte'] as const;
export type Transicao = (typeof TRANSICOES)[number];

// Musica original gerada por src/audio/musica.py (sem direitos de terceiros)
export type ConfigMusica = { genero?: string; volume?: number; bpm?: number; semente?: number; tom?: string; arquivo?: string }; // arquivo = faixa da biblioteca (musicas/<id>)

// Visual 3D: "moderno" (liso) ou "ps2" (baixa resolucao serrilhada, texturas pixeladas, pontilhado)
export type Visual3D = {
  modo?: 'moderno' | 'ps2';
  pixelizacao?: number; // fracao da resolucao (ps2 ~0.33)
  dither?: number; // intensidade do pontilhado de cor
  scanlines?: number; // linhas de TV
  texturas_pixeladas?: boolean;
};

export type EstiloLegendaGeral = {
  fonte?: string;
  tamanho?: number;
  cor?: string;
  destaque?: string;
  caixa_alta?: boolean;
  contorno?: number;
};

export type Dinamica = { zoom?: number; tremor_impacto?: number };

// Arquivo estilos/<nome>.json: padroes visuais/sonoros que o episodio herda
export type Estilo = {
  descricao?: string;
  visual3d?: Visual3D;
  efeitos?: Efeitos;
  legenda?: EstiloLegendaGeral;
  transicao?: Transicao;
  musica?: ConfigMusica;
  dinamica?: Dinamica;
  pixel?: number; // 1 = nitido; 3 = renderiza em 1/3 e amplia sem suavizar (retro, ~9x mais rapido)
};

// Texto de impacto nos primeiros segundos (gancho)
export type Gancho = { texto: string; ate?: number };

// analogico: 0..1 = fita VHS velha em preto e branco sobre o episodio inteiro (cena pode subir com distorcao=0..1)
// aberracao: separa canais mesmo em P&B (fantasma cinza); crt: bordas arredondadas e curvatura de tubo
// analogico_cor: mantem as cores (VHS colorido com cor vazando); osd: texto de fita no canto ("PLAY|EXP-50|12 MAR 1994|03:14")
export type Efeitos = { grao?: number; vinheta?: number; cintilacao?: number; analogico?: number; analogico_cor?: boolean; osd?: string; aberracao?: boolean; crt?: boolean; proporcao_4_3?: boolean };

export type Episodio = {
  serie: string;
  episodio: number;
  titulo: string;
  formato?: Formato;
  vozes: Record<string, Voz>;
  trilha?: { som: string; volume?: number };
  musica?: ConfigMusica;
  efeitos?: Efeitos;
  estilo?: string; // nome em estilos/<nome>.json
  visual3d?: Visual3D;
  legenda?: EstiloLegendaGeral;
  dinamica?: Dinamica;
  transicao_padrao?: Transicao;
  pixel?: number;
  gancho?: Gancho;
  legendas?: boolean;
  cenas: Cena[];
};

// ---- Timeline: tudo em frames, pronto para o Remotion ----

export type CenaTimeline = {
  id: string;
  tipo: string;
  transicao: Transicao;
  params: Record<string, unknown>;
  inicio: number;
  duracao: number;
};

export type FalaTimeline = {
  arquivo: string;
  quem: string;
  texto: string;
  inicio: number;
  duracao: number;
  palavras?: ([number, number] | null)[]; // frames relativos ao inicio da fala, um por palavra do texto
};

export type MusicaTimeline = Required<ConfigMusica> & {
  segmentos: { inicio: number; fim: number; intensidade: number }[]; // frames
};

export type SomTimeline = { arquivo: string; inicio: number; volume: number; duracao?: number };

export type Timeline = {
  titulo: string;
  formato: Formato;
  duracao: number;
  cenas: CenaTimeline[];
  falas: FalaTimeline[];
  sons: SomTimeline[];
  trilha?: { arquivo: string; volume: number };
  musica?: MusicaTimeline;
  efeitos: Efeitos;
  visual3d?: Visual3D;
  legenda?: EstiloLegendaGeral;
  dinamica?: Dinamica;
  impactos?: { frame: number; forca: number }[]; // a tela treme nesses frames
  pixel?: number;
  gancho?: { texto: string; ate: number };
  legendas: boolean;
  estilos: Record<string, EstiloLegenda>; // por personagem (quem)
  base?: string; // prefixo dos arquivos no staticFile (Studio usa series/ como pasta publica)
};

// Saida de src/audio/tts.py (build/falas.json), chave = `${cena.id}_${indice}`
export type ManifestoFalas = Record<string, { arquivo: string; duracao: number; palavras?: ([number, number] | null)[] | null }>;
