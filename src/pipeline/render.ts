import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import type { CenaTimeline, Timeline } from '../roteiro/tipos.ts';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const VIDEO = path.join(RAIZ, 'src/video');

type Gl = 'angle' | 'swangle' | 'egl' | 'swiftshader' | 'vulkan';
type Opcoes = { timeline: Timeline; build: string; escala?: number; gl?: Gl; somente?: string };

function lerCodigo(dir: string, ignorar: string[] = []): string {
  let s = '';
  for (const nome of readdirSync(dir).sort()) {
    const p = path.join(dir, nome);
    if (ignorar.includes(p)) continue;
    if (statSync(p).isDirectory()) s += lerCodigo(p, ignorar);
    else s += nome + readFileSync(p, 'utf-8');
  }
  return s;
}

const codigoComum = () =>
  lerCodigo(VIDEO, [path.join(VIDEO, 'cenas'), path.join(VIDEO, 'gerado'), path.join(VIDEO, 'componentes/legendas.tsx')]) +
  readFileSync(path.join(VIDEO, 'cenas/registro.ts'), 'utf-8') +
  readFileSync(path.join(RAIZ, 'src/roteiro/tipos.ts'), 'utf-8');

// A cena so e renderizada de novo se algo que aparece NELA mudar. As legendas ficam fora
// (vao para o .ass do ffmpeg), entao mudar o texto de uma fala nao refaz o video da cena.
export function hashCena(tl: Timeline, c: CenaTimeline, escala: number, comum: string): string {
  const fim = c.inicio + c.duracao;
  const impactos = (tl.impactos ?? []).filter((i) => i.frame < fim && i.frame + 14 > c.inicio).map((i) => [i.frame - c.inicio, i.forca]);
  const gancho = tl.gancho && c.inicio < tl.gancho.ate * tl.formato.fps ? tl.gancho : null;
  const dados = JSON.stringify({
    c: { id: c.id, inicio: c.inicio, tipo: c.tipo, params: c.params, transicao: c.transicao, duracao: c.duracao },
    impactos,
    gancho,
    visual3d: tl.visual3d,
    dinamica: tl.dinamica,
    efeitos: tl.efeitos,
    formato: tl.formato,
    escala,
  });
  const codigoCena = readFileSync(path.join(VIDEO, 'cenas', `${c.tipo}.tsx`), 'utf-8');
  return createHash('sha1').update(dados + comum + codigoCena).digest('hex').slice(0, 10);
}

const arquivoCena = (build: string, c: CenaTimeline, hash: string) => path.join(build, 'cenas', `${c.id}_${hash}.mp4`);

// Prepara bundle + navegador uma vez so (reaproveitados por todas as cenas / quadros)
async function preparar(timeline: Timeline, gl: Gl, legendas = false) {
  // No render mudo e na folha de contato, só a timeline é necessária.
  const serveUrl = await bundle({ entryPoint: path.join(VIDEO, 'render.ts') });
  const chromiumOptions = { gl };
  const browserExecutable = process.env.HS_CHROME || undefined;
  let browser: Awaited<ReturnType<typeof openBrowser>> | undefined;
  try {
    browser = await openBrowser('chrome', { chromiumOptions, browserExecutable });
    const inputProps = { timeline: { ...timeline, legendas }, semAudio: true };
    const composition = await selectComposition({ serveUrl, id: 'episodio', inputProps, chromiumOptions, puppeteerInstance: browser });
    return { serveUrl, browser, inputProps, composition, chromiumOptions, browserExecutable };
  } catch (erro) {
    await browser?.close({ silent: true });
    rmSync(serveUrl, { recursive: true, force: true });
    throw erro;
  }
}

const inteiroPositivo = (nome: string, padrao: number) => {
  const valor = Number(process.env[nome]);
  return Number.isSafeInteger(valor) && valor > 0 ? valor : padrao;
};

export async function renderizarCenas({ timeline, build, escala = 1, gl = 'angle', somente }: Opcoes): Promise<string[]> {
  const pasta = path.join(build, 'cenas');
  mkdirSync(pasta, { recursive: true });
  const comum = codigoComum() + gl + (process.env.HS_CHROME ?? '') + readFileSync(path.join(RAIZ, 'package-lock.json'), 'utf-8');
  const cenas = somente ? timeline.cenas.filter((c) => c.id === somente) : timeline.cenas;
  const planos = cenas.map((c) => ({ c, saida: arquivoCena(build, c, hashCena(timeline, c, escala, comum)) }));
  const pendentes = planos.filter((p) => !existsSync(p.saida));
  const emCache = planos.length - pendentes.length;
  console.log(`  ${emCache} cena(s) em cache, ${pendentes.length} para renderizar (escala ${escala.toFixed(2)})`);
  if (!pendentes.length) return planos.map((p) => p.saida);

  // Varias cenas ao mesmo tempo, cada uma num navegador proprio: o Chrome rasteriza num processo de GPU
  // por navegador, entao abas extras no mesmo navegador nao escalam, mas navegadores separados sim (~1.5x com 3).
  const cpus = availableParallelism();
  const n = Math.min(pendentes.length, inteiroPositivo('HS_NAVEGADORES', Math.min(3, cpus)));
  const concurrency = inteiroPositivo('HS_CONCORRENCIA', Math.max(1, Math.min(4, Math.floor(cpus / n))));
  const r = await preparar(timeline, gl);
  const navegadores = [r.browser];
  const fila = [...pendentes];
  const trabalhar = async (browser: (typeof navegadores)[number]) => {
    for (let item = fila.shift(); item; item = fila.shift()) {
      const { c, saida } = item;
      const t0 = Date.now();
      const tmp = saida.replace(/\.mp4$/, `.${process.pid}.parcial.mp4`);
      await renderMedia({
        composition: r.composition,
        serveUrl: r.serveUrl,
        codec: 'h264',
        outputLocation: tmp,
        inputProps: r.inputProps,
        chromiumOptions: r.chromiumOptions,
        puppeteerInstance: browser,
        scale: escala,
        muted: true,
        crf: 16,
        x264Preset: 'veryfast', // clipe intermediario: o mp4 final e recodificado em juntar()
        frameRange: [c.inicio, c.inicio + c.duracao - 1],
        concurrency,
      });
      renameSync(tmp, saida);
      for (const a of readdirSync(pasta)) {
        if (a.slice(0, -15) === c.id && /_[a-f0-9]{10}\.mp4$/.test(a) && path.join(pasta, a) !== saida) unlinkSync(path.join(pasta, a));
      }
      console.log(`  cena ${c.id}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }
  };
  try {
    for (let i = 1; i < n; i++) navegadores.push(await openBrowser('chrome', {
      chromiumOptions: r.chromiumOptions, browserExecutable: r.browserExecutable,
    }));
    const resultados = await Promise.allSettled(navegadores.map(trabalhar));
    const falha = resultados.find((resultado) => resultado.status === 'rejected');
    if (falha) throw falha.reason;
  } finally {
    await Promise.allSettled(navegadores.map((b) => b.close({ silent: true })));
    rmSync(r.serveUrl, { recursive: true, force: true });
  }
  return planos.map((p) => p.saida);
}

// Junta os clipes, amplia sem suavizar (pixel de proposito) e desenha as legendas nitidas.
export function juntar(clipes: string[], audio: string, legendas: string | null, saida: string, build: string, w: number, h: number): void {
  const lista = path.join(build, 'cenas', 'lista.txt');
  writeFileSync(lista, clipes.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join('\n'));
  const filtros = [`scale=${w}:${h}:flags=neighbor`];
  if (legendas) filtros.push(`ass=${legendas.replace(/[:\\']/g, '\\$&')}`);
  const entrada = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-i', audio, '-map', '0:v', '-map', '1:a'];
  const saidaArgs = ['-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', saida];
  // Codificador de hardware (Intel QSV) e ~2x mais rapido; se nao houver, cai no x264 (HS_CODIFICADOR=cpu forca)
  let r = { status: 1 } as { status: number | null };
  if (process.env.HS_CODIFICADOR !== 'cpu') {
    r = spawnSync('ffmpeg', [...entrada, '-vf', [...filtros, 'format=nv12'].join(','), '-c:v', 'h264_qsv', '-global_quality', '22', ...saidaArgs], { stdio: 'pipe' });
  }
  if (r.status !== 0) {
    r = spawnSync('ffmpeg', [...entrada, '-vf', filtros.join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', ...saidaArgs], { stdio: 'inherit' });
  }
  if (r.status !== 0) throw new Error('ffmpeg falhou ao juntar as cenas');
}

// Folha de contato: N quadros por cena em baixa resolucao numa unica imagem (conferencia barata)
export async function folhaContato(timeline: Timeline, build: string, saida: string, porCena = 2, gl: Gl = 'angle'): Promise<void> {
  const pasta = path.join(build, 'conferir');
  mkdirSync(pasta, { recursive: true });
  for (const a of readdirSync(pasta)) unlinkSync(path.join(pasta, a));
  const r = await preparar(timeline, gl, timeline.legendas ?? true);
  try {
    let n = 0;
    for (const c of timeline.cenas) {
      for (let k = 0; k < porCena; k++) {
        const frame = c.inicio + Math.floor((c.duracao * (k + 0.5)) / porCena);
        await renderStill({
          composition: r.composition,
          serveUrl: r.serveUrl,
          output: path.join(pasta, `q${String(n++).padStart(3, '0')}.jpg`),
          frame,
          inputProps: r.inputProps,
          chromiumOptions: r.chromiumOptions,
          puppeteerInstance: r.browser,
          scale: 0.2,
          imageFormat: 'jpeg',
        });
      }
    }
    const colunas = Math.min(10, n);
    const rr = spawnSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(pasta, 'q*.jpg'),
      '-vf', `tile=${colunas}x${Math.ceil(n / colunas)}`, '-frames:v', '1', saida], { stdio: 'inherit' });
    if (rr.status !== 0) throw new Error('falha ao montar a folha de contato');
  } finally {
    await r.browser.close({ silent: true });
    rmSync(r.serveUrl, { recursive: true, force: true });
  }
}
