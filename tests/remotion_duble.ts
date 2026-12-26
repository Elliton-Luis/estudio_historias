// Troca o Remotion (navegador) por um dublê que grava clipes pretos; o FFmpeg continua real.
// Importe antes do import() dinâmico do renderizador, ou passe com `node --import`.
import { registerHooks } from 'node:module';

export type RenderPedido = {
  timeline: { cenas: { id: string; params: Record<string, unknown> }[] };
  frameRange: [number, number];
};

const pedidos: RenderPedido[] = [];
(globalThis as { rendersPedidos?: RenderPedido[] }).rendersPedidos = pedidos;
export const rendersPedidos = pedidos;

const DUBLES: Record<string, string> = {
  '@remotion/bundler': `
    import { mkdtempSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    export const bundle = async () => mkdtempSync(tmpdir() + '/cinova_bundle_');`,
  '@remotion/renderer': `
    import { spawnSync } from 'node:child_process';
    export const ensureBrowser = async () => {};
    export const openBrowser = async () => ({ close: async () => {} });
    export const selectComposition = async () => ({});
    export const renderMedia = async ({ inputProps, outputLocation, frameRange, scale }) => {
      globalThis.rendersPedidos.push(structuredClone({ timeline: inputProps.timeline, frameRange }));
      const f = inputProps.timeline.formato;
      const fonte = 'color=black:s=' + f.largura * scale + 'x' + f.altura * scale + ':r=' + f.fps;
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', fonte,
        '-frames:v', String(frameRange[1] - frameRange[0] + 1), '-c:v', 'libx264', '-preset', 'ultrafast', outputLocation]);
      if (r.status !== 0) throw new Error(String(r.stderr));
    };`,
};

registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `duble:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('duble:')
      ? { format: 'module', source: DUBLES[url.slice('duble:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
