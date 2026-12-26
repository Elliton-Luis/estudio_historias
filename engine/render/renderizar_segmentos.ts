import { readdirSync, renameSync, rmSync, unlinkSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import type { openBrowser, renderMedia } from '@remotion/renderer';
import type { Gl } from '../ambiente/video.ts';
import { DIR_ENGINE } from '../caminhos.ts';
import type { CenaTimeline, TimelineProjeto } from '../contratos.ts';
import { extrairMiniaturaClipe } from './miniaturas.ts';

// O padrão do Remotion, 30 s, para o render quando o computador está ocupado.
const PRAZO_DO_NAVEGADOR_MS = 120_000;

export type PlanoDeSegmento = { c: CenaTimeline; hash: string; clipe: string; miniaturaAbs: string };

type Navegador = Awaited<ReturnType<typeof openBrowser>>;
type OpcoesComunsDoSegmento = Omit<
  Parameters<typeof renderMedia>[0],
  'codec' | 'outputLocation' | 'puppeteerInstance' | 'frameRange'
>;

export type OpcoesDosSegmentos = {
  timeline: TimelineProjeto;
  pendentes: PlanoDeSegmento[];
  publicDir: string;
  pastaCenas: string;
  escala: number;
  gl: Gl;
  aoConcluir: (cenaId: string) => void;
};

const inteiroEnv = (chave: string, padrao: number): number => {
  const v = Number(process.env[chave]);
  return Number.isSafeInteger(v) && v > 0 ? v : padrao;
};

// Preserva o cache 1.0x quando a escala é 0.5x, e vice-versa.
function removerClipesAntigosDaCena(pastaCenas: string, cenaId: string, escala: number, clipeAtual: string): void {
  const prefixo = `${cenaId}_e${Math.round(escala * 100)}_`;
  for (const arq of readdirSync(pastaCenas)) {
    if (arq.startsWith(prefixo) && arq.endsWith('.mkv') && path.join(pastaCenas, arq) !== clipeAtual) {
      unlinkSync(path.join(pastaCenas, arq));
    }
  }
}

// Passa de 40 linhas: navegadores, fila e fechamento dividem o mesmo ciclo de vida.
export async function renderizarSegmentos(opcoes: OpcoesDosSegmentos): Promise<void> {
  const { timeline, pendentes, publicDir, pastaCenas, escala, gl, aoConcluir } = opcoes;
  // Importados só aqui: os pacotes do Remotion demoram a carregar.
  const { bundle } = await import('@remotion/bundler');
  const { openBrowser, renderMedia, selectComposition } = await import('@remotion/renderer');
  const serveUrl = await bundle({ entryPoint: path.join(DIR_ENGINE, 'video/entrada_render.tsx'), publicDir });

  const chromiumOptions = { gl };
  const browserExecutable = process.env.HS_CHROME || undefined;
  const cpus = availableParallelism();
  const numNav = Math.min(pendentes.length, inteiroEnv('HS_NAVEGADORES', Math.min(3, cpus)));
  const concurrency = inteiroEnv('HS_CONCORRENCIA', Math.max(1, Math.min(4, Math.floor(cpus / numNav))));
  const exibirLegendaReact = Boolean(timeline.legendas && timeline.legenda.modo === 'tira_papel');
  const inputProps = { timeline, semAudio: true, exibirLegendaReact };

  const navegadores: Navegador[] = [];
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
      timeoutInMilliseconds: PRAZO_DO_NAVEGADOR_MS,
    });
    const comum: OpcoesComunsDoSegmento = {
      composition,
      serveUrl,
      imageFormat: 'jpeg',
      jpegQuality: 100,
      pixelFormat: 'yuv444p',
      inputProps,
      chromiumOptions,
      scale: escala,
      muted: true,
      crf: 1,
      x264Preset: 'ultrafast',
      concurrency,
      timeoutInMilliseconds: PRAZO_DO_NAVEGADOR_MS,
      ffmpegOverride: ({ args }) => args.map((a, idx) => (args[idx - 1] === '-crf' ? '0' : a)),
    };

    const fila = [...pendentes];
    const worker = async (browser: Navegador) => {
      for (let item = fila.shift(); item; item = fila.shift()) {
        const { c, clipe, miniaturaAbs } = item;
        const tmp = clipe.replace(/\.mkv$/, `.${process.pid}.parcial.mkv`);
        await renderMedia({
          ...comum,
          codec: 'h264-mkv',
          outputLocation: tmp,
          puppeteerInstance: browser,
          frameRange: [c.inicio, c.inicio + c.duracao - 1],
        });
        renameSync(tmp, clipe);
        await extrairMiniaturaClipe(clipe, c.duracao / timeline.formato.fps, miniaturaAbs);
        removerClipesAntigosDaCena(pastaCenas, c.id, escala, clipe);
        aoConcluir(c.id);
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
