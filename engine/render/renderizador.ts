import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, selectComposition } from '@remotion/renderer';
import { caminhoRelativoFonteCena } from '../../perfis/catalogo_cenas.ts';
import { gerarLegendasAss } from '../audio/legendas_ass.ts';
import { DIR_ASSETS, DIR_ENGINE, DIR_PERFIS, RAIZ } from '../caminhos.ts';
import type { CenaTimeline, QuadroSegmentoPreview, TimelineProjeto } from '../contratos.ts';

type Gl = 'angle' | 'swangle' | 'egl' | 'swiftshader' | 'vulkan';

export type ProgressoRenderCallback = (info: {
  progresso_pct: number;
  detalhe: string;
  segmentos?: QuadroSegmentoPreview[];
}) => void;

export type OpcoesRenderProjeto = {
  timeline: TimelineProjeto;
  pastaProjeto: string;
  pastaIntermediarios: string;
  audioFinalWav: string;
  saidaMp4: string;
  modo: 'previa' | 'final';
  gl?: Gl;
  somenteCenaId?: string;
  aoProgresso?: ProgressoRenderCallback;
};

const LIMIAR_PREVIA_REDUZIDA_S = 25;

function assinaturaCodigoBase(): string {
  const arquivos = [
    path.join(DIR_ENGINE, 'contratos.ts'),
    path.join(DIR_ENGINE, 'video/composicao.tsx'),
    path.join(DIR_ENGINE, 'video/transicoes.tsx'),
    path.join(DIR_PERFIS, 'registro_cenas.ts'),
    path.join(DIR_PERFIS, '_base/params.ts'),
    path.join(DIR_PERFIS, '_base/fontes.ts'),
    path.join(DIR_PERFIS, '_base/papel_editorial.tsx'),
    path.join(DIR_PERFIS, '_base/legenda_perfil.tsx'),
  ];
  const h = createHash('sha1');
  for (const arq of arquivos) {
    if (existsSync(arq)) h.update(readFileSync(arq));
  }
  return h.digest('hex').slice(0, 12);
}

function prepararPublicDirProjeto(
  timeline: TimelineProjeto,
  pastaProjeto: string,
  pastaIntermediarios: string,
): string {
  const pub = path.join(pastaIntermediarios, 'public');
  const pubFontes = path.join(pub, 'fontes');
  mkdirSync(pubFontes, { recursive: true });

  const origemFontes = path.join(DIR_ASSETS, 'fontes');
  if (existsSync(origemFontes)) {
    for (const arq of readdirSync(origemFontes)) {
      if (!arq.endsWith('.ttf')) continue;
      const destFonte = path.join(pubFontes, arq);
      if (!existsSync(destFonte)) {
        copyFileSync(path.join(origemFontes, arq), destFonte);
      }
    }
  }
  for (const c of timeline.cenas) {
    const img = typeof c.params.imagem === 'string' ? c.params.imagem.trim() : '';
    if (!img || /^(https?:|data:|file:)/.test(img) || path.isAbsolute(img) || img.includes('..')) continue;
    const relLimpo = img.replace(/^\/+/, '');
    const candidatoProj = path.join(pastaProjeto, relLimpo);
    const candidatoRaiz = path.join(RAIZ, relLimpo);
    const origem = existsSync(candidatoProj)
      ? candidatoProj
      : existsSync(candidatoRaiz)
        ? candidatoRaiz
        : null;
    if (!origem) continue;
    const destino = path.join(pub, relLimpo);
    mkdirSync(path.dirname(destino), { recursive: true });
    if (!existsSync(destino) || statSync(destino).mtimeMs < statSync(origem).mtimeMs) {
      copyFileSync(origem, destino);
    }
  }
  return pub;
}

export function hashSegmentoCena(
  tl: TimelineProjeto,
  c: CenaTimeline,
  escala: number,
  assinaturaBase: string,
  pastaProjeto: string,
): string {
  const fim = c.inicio + c.duracao;
  const usaOverlayReact = tl.legendas && tl.legenda.modo === 'tira_papel';
  const falasCena = usaOverlayReact
    ? tl.falas.filter((f) => f.inicio < fim && f.inicio + f.duracao + 12 > c.inicio)
    : null;

  let assinaturaMidia = '';
  const img = typeof c.params.imagem === 'string' ? c.params.imagem.trim() : '';
  if (img && !img.includes('..') && !path.isAbsolute(img)) {
    const p1 = path.join(pastaProjeto, img);
    const p2 = path.join(RAIZ, img);
    const real = existsSync(p1) ? p1 : existsSync(p2) ? p2 : null;
    if (real) {
      const st = statSync(real);
      assinaturaMidia = `${st.size}:${Math.round(st.mtimeMs)}`;
    }
  }

  const arqCena = path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo));
  const codigoCena = existsSync(arqCena) ? readFileSync(arqCena, 'utf-8') : c.tipo;

  const payload = JSON.stringify({
    v: '2d_png_crf0_v1',
    escala,
    formato: tl.formato,
    tema: tl.tema,
    vinheta: tl.vinheta,
    legenda: usaOverlayReact ? tl.legenda : null,
    falasCena,
    cena: {
      id: c.id,
      inicio: c.inicio,
      duracao: c.duracao,
      tipo: c.tipo,
      transicao: c.transicao,
      params: c.params,
    },
    assinaturaMidia,
  });

  return createHash('sha1')
    .update(payload)
    .update(assinaturaBase)
    .update(codigoCena)
    .digest('hex')
    .slice(0, 10);
}

const nomeClipeCena = (pastaCenas: string, cenaId: string, escala: number, hash: string) =>
  path.join(pastaCenas, `${cenaId}_e${Math.round(escala * 100)}_${hash}.mkv`);

function extrairMiniaturaClipe(
  clipeMkv: string,
  duracaoS: number,
  destinoJpg: string,
): void {
  mkdirSync(path.dirname(destinoJpg), { recursive: true });
  const meio = Math.max(0, duracaoS * 0.52).toFixed(2);
  spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-ss',
      meio,
      '-i',
      clipeMkv,
      '-frames:v',
      '1',
      '-vf',
      'scale=420:-2',
      '-q:v',
      '3',
      destinoJpg,
    ],
    { stdio: 'pipe' },
  );
}

function montarFolhaContatoDeMiniaturas(miniaturasAbs: string[], saidaJpg: string): void {
  const existentes = miniaturasAbs.filter((m) => existsSync(m));
  if (existentes.length === 0) return;
  mkdirSync(path.dirname(saidaJpg), { recursive: true });
  if (existentes.length === 1) {
    copyFileSync(existentes[0], saidaJpg);
    return;
  }
  const cols = Math.min(5, existentes.length);
  const rows = Math.ceil(existentes.length / cols);
  const entradas = existentes.flatMap((m) => ['-i', m]);
  const filtro = `${existentes.map((_, i) => `[${i}:v]`).join('')}xstack=inputs=${existentes.length}:layout=${existentes
    .map((_, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = c === 0 ? '0' : Array.from({ length: c }, (__, k) => `w${k}`).join('+');
      const y = r === 0 ? '0' : Array.from({ length: r }, (__, k) => `h${k * cols}`).join('+');
      return `${x}_${y}`;
    })
    .join('|')}`;
  const res = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-y', ...entradas, '-filter_complex', filtro, '-frames:v', '1', '-q:v', '3', saidaJpg],
    { stdio: 'pipe' },
  );
  if (res.status !== 0 && rows >= 1) {
    copyFileSync(existentes[0], saidaJpg);
  }
}

const inteiroEnv = (chave: string, padrao: number): number => {
  const v = Number(process.env[chave]);
  return Number.isSafeInteger(v) && v > 0 ? v : padrao;
};

export function decidirEscalaRender(
  timeline: TimelineProjeto,
  modo: 'previa' | 'final',
  pastaCenas: string,
  assinaturaBase: string,
  pastaProjeto: string,
): { escala: number; segundosForaCache1x: number } {
  if (modo === 'final') {
    return { escala: 1, segundosForaCache1x: 0 };
  }
  let framesPendentes1x = 0;
  for (const c of timeline.cenas) {
    const h1 = hashSegmentoCena(timeline, c, 1, assinaturaBase, pastaProjeto);
    if (!existsSync(nomeClipeCena(pastaCenas, c.id, 1, h1))) {
      framesPendentes1x += c.duracao;
    }
  }
  const seg = framesPendentes1x / timeline.formato.fps;
  return {
    escala: seg > LIMIAR_PREVIA_REDUZIDA_S ? 0.5 : 1,
    segundosForaCache1x: seg,
  };
}

export async function renderizarProjeto2D(opcoes: OpcoesRenderProjeto): Promise<{
  escalaUsada: number;
  clipes: string[];
  segmentos: QuadroSegmentoPreview[];
  folhaContatoAbs: string;
}> {
  const {
    timeline,
    pastaProjeto,
    pastaIntermediarios,
    audioFinalWav,
    saidaMp4,
    modo,
    gl = 'angle',
    somenteCenaId,
    aoProgresso,
  } = opcoes;

  const pastaCenas = path.join(pastaIntermediarios, 'cenas');
  const pastaMiniaturas = path.join(pastaIntermediarios, 'miniaturas');
  mkdirSync(pastaCenas, { recursive: true });
  mkdirSync(pastaMiniaturas, { recursive: true });

  // Limpa arquivos .parcial.mkv orfaos de execucoes interrompidas
  for (const arq of readdirSync(pastaCenas)) {
    if (arq.endsWith('.parcial.mkv')) {
      unlinkSync(path.join(pastaCenas, arq));
    }
  }

  const assinaturaBase = assinaturaCodigoBase() + gl;
  const { escala } = decidirEscalaRender(timeline, modo, pastaCenas, assinaturaBase, pastaProjeto);
  const cenasAlvo = somenteCenaId
    ? timeline.cenas.filter((c) => c.id === somenteCenaId)
    : timeline.cenas;

  const planos = cenasAlvo.map((c) => {
    const hash = hashSegmentoCena(timeline, c, escala, assinaturaBase, pastaProjeto);
    const clipe = nomeClipeCena(pastaCenas, c.id, escala, hash);
    const miniaturaAbs = path.join(pastaMiniaturas, `${c.id}_${hash}.jpg`);
    return { c, hash, clipe, miniaturaAbs };
  });

  const pendentes = planos.filter((p) => !existsSync(p.clipe));
  const montarListaSegmentos = (): QuadroSegmentoPreview[] =>
    planos.map((p) => ({
      cena_id: p.c.id,
      tipo: p.c.tipo,
      duracao_s: Number((p.c.duracao / timeline.formato.fps).toFixed(2)),
      ...(existsSync(p.miniaturaAbs)
        ? { miniatura: path.relative(pastaProjeto, p.miniaturaAbs) }
        : {}),
      ...(existsSync(p.clipe) ? { escala_renderizada: escala } : {}),
    }));

  // Garante miniaturas para cenas que ja estavam no cache
  for (const p of planos) {
    if (existsSync(p.clipe) && !existsSync(p.miniaturaAbs)) {
      extrairMiniaturaClipe(p.clipe, p.c.duracao / timeline.formato.fps, p.miniaturaAbs);
    }
  }

  aoProgresso?.({
    progresso_pct: pendentes.length === 0 ? 85 : Math.round(((planos.length - pendentes.length) / planos.length) * 75),
    detalhe:
      pendentes.length === 0
        ? `Todos os ${planos.length} segmentos já estão em cache (escala ${escala}x).`
        : `Renderizando ${pendentes.length}/${planos.length} segmento(s) em escala ${escala}x...`,
    segmentos: montarListaSegmentos(),
  });

  if (pendentes.length > 0) {
    const publicDir = prepararPublicDirProjeto(timeline, pastaProjeto, pastaIntermediarios);
    const serveUrl = await bundle({
      entryPoint: path.join(DIR_ENGINE, 'video/entrada_render.tsx'),
      publicDir,
    });
    const chromiumOptions = { gl };
    const browserExecutable = process.env.HS_CHROME || undefined;
    const cpus = availableParallelism();
    const numNav = Math.min(pendentes.length, inteiroEnv('HS_NAVEGADORES', Math.min(3, cpus)));
    const concurrency = inteiroEnv('HS_CONCORRENCIA', Math.max(1, Math.min(4, Math.floor(cpus / numNav))));
    const exibirLegendaReact = Boolean(timeline.legendas && timeline.legenda.modo === 'tira_papel');
    const inputProps = { timeline, semAudio: true, exibirLegendaReact };

    const navegadores: Awaited<ReturnType<typeof openBrowser>>[] = [];
    try {
      for (let i = 0; i < numNav; i++) {
        navegadores.push(await openBrowser('chrome', { chromiumOptions, browserExecutable }));
      }
      const composition = await selectComposition({
        serveUrl,
        id: 'projeto2d',
        inputProps,
        chromiumOptions,
        puppeteerInstance: navegadores[0],
      });

      let concluidos = planos.length - pendentes.length;
      const fila = [...pendentes];
      const worker = async (browser: (typeof navegadores)[number]) => {
        for (let item = fila.shift(); item; item = fila.shift()) {
          const { c, clipe, miniaturaAbs } = item;
          const tmp = clipe.replace(/\.mkv$/, `.${process.pid}.parcial.mkv`);
          await renderMedia({
            composition,
            serveUrl,
            codec: 'h264-mkv',
            imageFormat: 'png',
            pixelFormat: 'yuv444p',
            outputLocation: tmp,
            inputProps,
            chromiumOptions,
            puppeteerInstance: browser,
            scale: escala,
            muted: true,
            crf: 1,
            x264Preset: 'ultrafast',
            frameRange: [c.inicio, c.inicio + c.duracao - 1],
            concurrency,
            ffmpegOverride: ({ args }) => args.map((a, idx) => (args[idx - 1] === '-crf' ? '0' : a)),
          });
          renameSync(tmp, clipe);
          extrairMiniaturaClipe(clipe, c.duracao / timeline.formato.fps, miniaturaAbs);

          // Remove hashes antigos da MESMA cena e MESMA escala (preserva cache 1.0 se estiver em 0.5 e vice-versa)
          const prefixoMesmaEscala = `${c.id}_e${Math.round(escala * 100)}_`;
          for (const arq of readdirSync(pastaCenas)) {
            if (arq.startsWith(prefixoMesmaEscala) && arq.endsWith('.mkv') && path.join(pastaCenas, arq) !== clipe) {
              unlinkSync(path.join(pastaCenas, arq));
            }
          }

          concluidos++;
          aoProgresso?.({
            progresso_pct: Math.min(85, Math.round((concluidos / planos.length) * 80)),
            detalhe: `Segmento "${c.id}" concluído (${concluidos}/${planos.length})`,
            segmentos: montarListaSegmentos(),
          });
        }
      };

      const resultados = await Promise.allSettled(navegadores.map(worker));
      const falha = resultados.find((r) => r.status === 'rejected');
      if (falha) throw falha.reason;
    } finally {
      await Promise.allSettled(navegadores.map((b) => b.close({ silent: true })));
      rmSync(serveUrl, { recursive: true, force: true });
    }
  }

  // Gera legendas .ass se o perfil usar legenda editorial limpa e houver falas
  let caminhoAss: string | null = null;
  if (timeline.legendas && timeline.legenda.modo === 'editorial_limpa' && timeline.falas.length > 0) {
    caminhoAss = path.join(pastaIntermediarios, 'legendas.ass');
    gerarLegendasAss(
      timeline,
      caminhoAss,
      Math.round(timeline.formato.largura * (modo === 'final' ? 1 : escala)),
      Math.round(timeline.formato.altura * (modo === 'final' ? 1 : escala)),
    );
  }

  aoProgresso?.({
    progresso_pct: 90,
    detalhe: modo === 'final' ? 'Compondo MP4 definitivo 100%...' : 'Compondo vídeo de prévia...',
    segmentos: montarListaSegmentos(),
  });

  comporMp4FinalOuPrevia({
    clipes: planos.map((p) => p.clipe),
    audioWav: audioFinalWav,
    legendasAss: caminhoAss,
    saidaMp4,
    pastaIntermediarios,
    larguraAlvo: Math.round(timeline.formato.largura * (modo === 'final' ? 1 : escala)),
    alturaAlvo: Math.round(timeline.formato.altura * (modo === 'final' ? 1 : escala)),
    grao: modo === 'final' ? timeline.grao_1080p : 0,
    modo,
  });

  const folhaContatoAbs = path.join(pastaIntermediarios, 'conferir.jpg');
  montarFolhaContatoDeMiniaturas(
    planos.map((p) => p.miniaturaAbs),
    folhaContatoAbs,
  );

  const segmentosFinais = montarListaSegmentos();
  aoProgresso?.({
    progresso_pct: 100,
    detalhe: modo === 'final' ? 'Renderização definitiva concluída.' : 'Prévia concluída.',
    segmentos: segmentosFinais,
  });

  return {
    escalaUsada: escala,
    clipes: planos.map((p) => p.clipe),
    segmentos: segmentosFinais,
    folhaContatoAbs,
  };
}

function comporMp4FinalOuPrevia(opts: {
  clipes: string[];
  audioWav: string;
  legendasAss: string | null;
  saidaMp4: string;
  pastaIntermediarios: string;
  larguraAlvo: number;
  alturaAlvo: number;
  grao: number;
  modo: 'previa' | 'final';
}): void {
  mkdirSync(path.dirname(opts.saidaMp4), { recursive: true });
  const arqLista = path.join(opts.pastaIntermediarios, `lista_${opts.modo}.txt`);
  writeFileSync(
    arqLista,
    opts.clipes.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join('\n'),
    'utf-8',
  );

  const filtros = [`scale=${opts.larguraAlvo}:${opts.alturaAlvo}:flags=lanczos`, 'format=yuv420p'];
  const forcaGrao = opts.grao > 0 ? Math.max(1, Math.min(30, Math.round(opts.grao * 45))) : 0;
  if (forcaGrao > 0) filtros.push(`noise=c0s=${forcaGrao}:allf=t+u`);
  if (opts.legendasAss) {
    filtros.push(`ass=${opts.legendasAss.replace(/[:\\']/g, '\\$&')}`);
  }

  const entrada = [
    '-v',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    arqLista,
    '-i',
    opts.audioWav,
    '-map',
    '0:v',
    '-map',
    '1:a',
  ];
  const corArgs = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
  const saidaArgs = [...corArgs, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', opts.saidaMp4];

  if (opts.modo === 'previa') {
    const rPrevia = spawnSync(
      'ffmpeg',
      [...entrada, '-vf', filtros.join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', ...saidaArgs],
      { encoding: 'utf-8' },
    );
    if (rPrevia.status !== 0) {
      throw new Error(`FFmpeg falhou ao compor prévia: ${rPrevia.stderr}`);
    }
    return;
  }

  let r: { status: number | null; stderr?: string } = { status: 1 };
  if (process.env.HS_CODIFICADOR !== 'cpu') {
    r = spawnSync(
      'ffmpeg',
      [
        ...entrada,
        '-vf',
        [...filtros, 'format=nv12'].join(','),
        '-c:v',
        'h264_qsv',
        '-b:v',
        '11M',
        '-maxrate',
        '12M',
        '-bufsize',
        '24M',
        ...saidaArgs,
      ],
      { encoding: 'utf-8' },
    );
  }
  if (r.status !== 0) {
    const tuneArgs = opts.grao >= 0.1 ? ['-tune', 'grain'] : [];
    r = spawnSync(
      'ffmpeg',
      [
        ...entrada,
        '-vf',
        filtros.join(','),
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '16',
        ...tuneArgs,
        '-maxrate',
        '12M',
        '-bufsize',
        '24M',
        '-pix_fmt',
        'yuv420p',
        ...saidaArgs,
      ],
      { encoding: 'utf-8' },
    );
  }
  if (r.status !== 0) {
    throw new Error(`FFmpeg falhou na composição definitiva: ${r.stderr || ''}`);
  }
}
