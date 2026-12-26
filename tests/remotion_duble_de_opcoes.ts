// Dublê do Remotion que guarda as opções de cada renderMedia e pinta cada cena com uma cor.
import { registerHooks } from 'node:module';

export type OpcoesDeSegmento = {
  cena: number;
  scale: number;
  imageFormat: string;
  jpegQuality?: number;
  crfEfetivo: string;
  outputLocation: string;
  tempoLimiteMs?: number;
};

export const duble = {
  segmentos: [] as OpcoesDeSegmento[],
  terminados: [] as number[],
  atrasoMsPorCena: [] as number[],
  falharNaCena: null as number | null,
  tempoLimiteDaComposicaoMs: undefined as number | undefined,
};
(globalThis as { dubleDeOpcoes?: typeof duble }).dubleDeOpcoes = duble;

const DUBLES: Record<string, string> = {
  '@remotion/bundler': `
    import { mkdtempSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    export const bundle = async () => mkdtempSync(tmpdir() + '/cinova_bundle_');`,
  '@remotion/renderer': `
    import { spawnSync } from 'node:child_process';
    import { writeFileSync } from 'node:fs';
    export const ensureBrowser = async () => {};
    export const openBrowser = async () => ({ close: async () => {} });
    export const selectComposition = async (o) => {
      globalThis.dubleDeOpcoes.tempoLimiteDaComposicaoMs = o.timeoutInMilliseconds;
      return {};
    };
    export const renderMedia = async (o) => {
      const duble = globalThis.dubleDeOpcoes;
      const { formato, cenas } = o.inputProps.timeline;
      const cena = cenas.findIndex((c) => c.inicio === o.frameRange[0]);
      const base = ['-crf', String(o.crf)];
      const args = o.ffmpegOverride ? o.ffmpegOverride({ type: 'stitcher', args: base }) : base;
      duble.segmentos.push({ cena, scale: o.scale, imageFormat: o.imageFormat, jpegQuality: o.jpegQuality,
        crfEfetivo: args[args.indexOf('-crf') + 1], outputLocation: o.outputLocation,
        tempoLimiteMs: o.timeoutInMilliseconds });
      await new Promise((r) => setTimeout(r, duble.atrasoMsPorCena[cena] ?? 0));
      if (duble.falharNaCena === cena) {
        writeFileSync(o.outputLocation, 'metade de um clipe');
        throw new Error('render interrompido');
      }
      const cor = ['red', 'lime', 'blue'][cena];
      const fonte = 'color=' + cor + ':s=' + formato.largura * o.scale + 'x' + formato.altura * o.scale + ':r=' + formato.fps;
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', fonte,
        '-frames:v', String(o.frameRange[1] - o.frameRange[0] + 1), '-c:v', 'libx264', '-preset', 'ultrafast', o.outputLocation]);
      if (r.status !== 0) throw new Error(String(r.stderr));
      duble.terminados.push(cena);
    };`,
};

registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `duble-opcoes:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('duble-opcoes:')
      ? { format: 'module', source: DUBLES[url.slice('duble-opcoes:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
