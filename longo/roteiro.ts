import { readFileSync } from 'node:fs';
import {
  TEMA_PADRAO,
  type BlocoCena,
  type BlocoTimeline,
  type TemaLongo,
  type TimelineLongo,
  type TipoTransicao,
} from './tipos.ts';

const TRANSICOES_VALIDAS = new Set<TipoTransicao>([
  'dissolve',
  'deslizar_cima',
  'deslizar_lado',
  'zoom_suave',
  'nenhuma',
]);

function parseAtributos(texto: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(texto)) !== null) {
    attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

function criarBlocoCena(
  id: string,
  tipo: string,
  attrs: Record<string, string>,
): BlocoCena {
  switch (tipo) {
    case 'capa_capitulo':
      return {
        id,
        tipo: 'capa_capitulo',
        titulo: attrs.titulo ?? 'Sem titulo',
        subtitulo: attrs.subtitulo,
        numero: attrs.numero,
      };
    case 'frase_impacto':
      return {
        id,
        tipo: 'frase_impacto',
        texto: attrs.texto ?? '',
        destaque: attrs.destaque,
        autor: attrs.autor,
        alinhamento: attrs.alinhamento === 'esquerda' ? 'esquerda' : 'centro',
      };
    case 'lista_topicos':
      return {
        id,
        tipo: 'lista_topicos',
        titulo: attrs.titulo,
        itens: (attrs.itens ?? '')
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    case 'dado_destaque':
      return {
        id,
        tipo: 'dado_destaque',
        valor: attrs.valor ?? '0',
        unidade: attrs.unidade,
        rotulo: attrs.rotulo ?? '',
        contexto: attrs.contexto,
      };
    case 'imagem_cheia':
      return {
        id,
        tipo: 'imagem_cheia',
        imagem: attrs.imagem ?? '',
        legenda: attrs.legenda,
        fonte: attrs.fonte,
        movimento:
          (attrs.movimento as 'zoom_in' | 'zoom_out' | 'pan_direita' | 'pan_esquerda') ??
          'zoom_in',
      };
    case 'imagem_texto':
      return {
        id,
        tipo: 'imagem_texto',
        imagem: attrs.imagem ?? '',
        titulo: attrs.titulo ?? '',
        texto: attrs.texto ?? '',
        lado: attrs.lado === 'direita' ? 'direita' : 'esquerda',
        movimento: attrs.movimento === 'zoom_out' ? 'zoom_out' : 'zoom_in',
      };
    case 'cenario_animado':
      return {
        id,
        tipo: 'cenario_animado',
        cenario:
          (attrs.cenario as
            | 'terremoto_europa'
            | 'debate_igreja'
            | 'aquino_estudo'
            | 'catedral_dialogo') ?? 'terremoto_europa',
        titulo: attrs.titulo,
        subtitulo: attrs.subtitulo,
      };
    default:
      throw new Error(`Tipo de tela desconhecido no roteiro: "${tipo}" (bloco ${id})`);
  }
}

export function carregarRoteiroLongo(caminhoRoteiro: string): TimelineLongo {
  const bruto = readFileSync(caminhoRoteiro, 'utf-8');
  const linhas = bruto.split(/\r?\n/);

  let titulo = 'Video Longo';
  let audio: string | undefined;
  let fps = 30;
  let transicaoPadrao: TipoTransicao = 'dissolve';
  let transicaoFrames = 15;
  const tema: TemaLongo = { ...TEMA_PADRAO };

  const blocosBrutos: {
    cena: BlocoCena;
    transicao: TipoTransicao;
    transicao_frames: number;
    texto_falado: string[];
  }[] = [];

  let atual: (typeof blocosBrutos)[number] | null = null;

  for (const linhaRaw of linhas) {
    const linha = linhaRaw.trim();
    if (!linha || linha.startsWith('#')) continue;

    if (linha.startsWith('===')) {
      const miolo = linha.replace(/^=+/, '').replace(/=+$/, '').trim();
      const [tipoRaw, ...resto] = miolo.split('|').map((s) => s.trim());
      const attrs = parseAtributos(resto.join(' '));
      const id = attrs.id ?? `b${blocosBrutos.length + 1}`;
      const transicao = TRANSICOES_VALIDAS.has(attrs.transicao as TipoTransicao)
        ? (attrs.transicao as TipoTransicao)
        : transicaoPadrao;
      const tFrames = attrs.transicao_frames
        ? Math.max(0, Number(attrs.transicao_frames))
        : transicaoFrames;

      atual = {
        cena: criarBlocoCena(id, tipoRaw, attrs),
        transicao,
        transicao_frames: tFrames,
        texto_falado: [],
      };
      blocosBrutos.push(atual);
      continue;
    }

    if (!atual) {
      const idx = linha.indexOf(':');
      if (idx > 0) {
        const chave = linha.slice(0, idx).trim().toLowerCase();
        const valor = linha.slice(idx + 1).trim();
        if (chave === 'titulo') titulo = valor;
        else if (chave === 'audio') audio = valor;
        else if (chave === 'fps') fps = Math.max(24, Number(valor) || 30);
        else if (chave === 'transicao' && TRANSICOES_VALIDAS.has(valor as TipoTransicao)) {
          transicaoPadrao = valor as TipoTransicao;
        } else if (chave === 'transicao_frames') {
          transicaoFrames = Math.max(0, Number(valor) || 15);
        } else if (chave === 'destaque') tema.destaque = valor;
        else if (chave === 'fundo') tema.fundo = valor;
      }
      continue;
    }

    atual.texto_falado.push(linha);
  }

  // Estimativa inicial por contagem de palavras (~2.4 palavras/s) caso ainda nao haja audio sincronizado.
  let cursor = 0;
  const blocos: BlocoTimeline[] = blocosBrutos.map((b) => {
    const texto = b.texto_falado.join(' ').trim();
    const palavras = texto ? texto.split(/\s+/).length : 0;
    const duracao = Math.max(3.5, Number((palavras / 2.4).toFixed(2)));
    const inicio_s = Number(cursor.toFixed(3));
    const fim_s = Number((cursor + duracao).toFixed(3));
    cursor = fim_s;
    return {
      ...b.cena,
      inicio_s,
      fim_s,
      transicao: b.transicao,
      transicao_frames: b.transicao_frames,
      texto_falado: texto,
    };
  });

  return {
    titulo,
    largura: 1920,
    altura: 1080,
    fps,
    duracao_s: Number(cursor.toFixed(3)),
    tema,
    audio,
    blocos,
  };
}
