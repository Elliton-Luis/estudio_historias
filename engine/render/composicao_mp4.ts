import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';
import { argumentosDoCodificador, escolherCodificador, type Codificador } from '../ambiente/video.ts';
import { apagarSobrasDoVideo, nomearTemporario, trocarVideoAnterior } from './troca_do_video.ts';

export type OpcoesComposicao = {
  clipes: string[];
  audioWav: string;
  trechoAudio?: { inicio_s: number; duracao_s: number };
  legendasAss: string | null;
  saidaMp4: string;
  pastaIntermediarios: string;
  larguraAlvo: number;
  alturaAlvo: number;
  grao: number;
  modo: 'previa' | 'final';
};

const ARGUMENTOS_DA_PREVIA = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'];
const METADADOS_DE_COR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

function montarFiltros(opts: OpcoesComposicao): string[] {
  // Os segmentos vêm do JPEG: faixa completa e matriz BT.601.
  const filtros = [
    `scale=${opts.larguraAlvo}:${opts.alturaAlvo}:flags=lanczos:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv`,
    'format=yuv420p',
    'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
  ];
  const forcaGrao = opts.grao > 0 ? Math.max(1, Math.min(30, Math.round(opts.grao * 45))) : 0;
  if (forcaGrao > 0) filtros.push(`noise=c0s=${forcaGrao}:allf=t+u`);
  // O filtro ass não aceita `C:\` nem aspas no caminho: o FFmpeg roda na pasta do .ass e recebe só o nome.
  if (opts.legendasAss) filtros.push(`ass=${path.basename(opts.legendasAss)}`);
  return filtros;
}

function montarEntrada(opts: OpcoesComposicao): string[] {
  const arqLista = path.join(opts.pastaIntermediarios, `lista_${opts.modo}.txt`);
  writeFileSync(
    arqLista,
    opts.clipes.map((c) => `file '${path.resolve(c).replace(/'/g, "'\\''")}'`).join('\n'),
    'utf-8',
  );
  const trecho = opts.trechoAudio
    ? ['-ss', opts.trechoAudio.inicio_s.toFixed(3), '-t', opts.trechoAudio.duracao_s.toFixed(3)]
    : [];
  return [
    '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.resolve(arqLista),
    ...trecho, '-i', path.resolve(opts.audioWav), '-map', '0:v', '-map', '1:a',
  ];
}

export async function comporMp4FinalOuPrevia(opts: OpcoesComposicao): Promise<void> {
  const destino = path.resolve(opts.saidaMp4);
  mkdirSync(path.dirname(destino), { recursive: true });
  apagarSobrasDoVideo(destino);
  const temporario = nomearTemporario(destino);
  try {
    await codificarMp4(opts, temporario);
    await trocarVideoAnterior(temporario, destino);
  } finally {
    rmSync(temporario, { force: true });
  }
}

async function codificarMp4(opts: OpcoesComposicao, saidaMp4: string): Promise<void> {
  const filtros = montarFiltros(opts);
  const entrada = montarEntrada(opts);
  const saida = [
    ...METADADOS_DE_COR,
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart',
    '-f', 'mp4', saidaMp4,
  ];
  const cwd = opts.legendasAss ? path.dirname(path.resolve(opts.legendasAss)) : undefined;
  const codificar = (video: string[], filtrosDoVideo = filtros) =>
    executarProcesso('ffmpeg', [...entrada, '-vf', filtrosDoVideo.join(','), ...video, ...saida], { cwd });

  if (opts.modo === 'previa') {
    const previa = await codificar(ARGUMENTOS_DA_PREVIA);
    if (previa.codigo !== 0) throw new Error(`FFmpeg falhou ao compor prévia: ${previa.erro}`);
    return;
  }

  // A placa de vídeo só entra a pedido; o padrão é o libx264.
  const escolhido: Codificador = process.env.HS_CODIFICADOR === 'gpu' ? await escolherCodificador() : 'libx264';
  let r = await codificar(
    argumentosDoCodificador(escolhido),
    escolhido === 'libx264' ? filtros : [...filtros, 'format=nv12'],
  );
  if (r.codigo !== 0 && escolhido !== 'libx264') r = await codificar(argumentosDoCodificador('libx264'));
  if (r.codigo !== 0) throw new Error(`FFmpeg falhou na composição definitiva: ${r.erro}`);
}
