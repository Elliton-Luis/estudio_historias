// Render real do projeto com o Remotion (navegador) trocado por um dublê que grava clipes pretos.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_PROJETOS } from '../engine/caminhos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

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
const { renderizarProjeto2D } = await import('../engine/render/renderizador.ts');

// No Windows, ":" e "\" já vêm do próprio caminho absoluto; no Linux entram no nome.
const NOME_DIFICIL = process.platform === 'win32' ? "vídeo d'água ção" : "vídeo d'água: a\\b ção";

function montarTimelineLegendada() {
  const roteiro = interpretarRoteiro(`
titulo: Legenda
perfil: documentario_escuro
formato: 16:9
== ab doc_abertura | dissolve 2s | titulo="Inicio"
narrador: LEGENDA VISIVEL NO VIDEO.
`);
  const tl = montarTimelineProjeto(
    roteiro,
    carregarPerfil('documentario_escuro'),
    {
      modo: 'externo',
      arquivoAbsoluto: '/audio.wav',
      duracao_s: 2,
      metodo: 'mms_fa',
      cenas: [
        { id: 'ab', inicio_s: 0, fim_s: 2, fala_inicio_s: 0.1, fala_fim_s: 1.9, palavras: [[0.1, 0.5], [0.6, 1.0], [1.1, 1.4], [1.5, 1.9]] },
      ],
    },
    (s) => `/sons/${s}.wav`,
  );
  return {
    ...tl,
    legendas: true,
    legenda: { ...tl.legenda, modo: 'editorial_limpa' as const },
    formato: { ...tl.formato, largura: 640, altura: 360 },
  };
}

async function renderizarEm(nomePasta: string, modo: 'previa' | 'final') {
  const pastaProjeto = path.join(DIR_PROJETOS, 'documentario_escuro', nomePasta);
  const pastaIntermediarios = path.join(pastaProjeto, 'intermediarios');
  mkdirSync(pastaIntermediarios, { recursive: true });
  const audio = path.join(pastaIntermediarios, 'audio.wav');
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '2', audio]);
  const saidaMp4 = path.join(pastaProjeto, `${modo}.mp4`);
  const resultado = await renderizarProjeto2D({
    timeline: montarTimelineLegendada(),
    pastaProjeto,
    pastaIntermediarios,
    audioFinalWav: audio,
    saidaMp4,
    modo,
  });
  return { resultado, saidaMp4, pastaProjeto, pastaIntermediarios };
}

function maiorBrilhoDoQuadro(video: string): number {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', '1', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
  assert.ok(r.stdout.length > 0, String(r.stderr));
  return r.stdout.reduce((maior, v) => Math.max(maior, v), 0);
}

for (const modo of ['previa', 'final'] as const) {
  test(`comp. 6: ${modo} queima a legenda .ass em pasta com espaco, acento, aspas e separadores`, async () => {
    const { saidaMp4 } = await renderizarEm(`${NOME_DIFICIL} ${modo}`, modo);
    assert.ok(maiorBrilhoDoQuadro(saidaMp4) > 150, 'o fundo é preto: brilho vem só da legenda');
  });
}

test('comp. 16 e 1: miniatura sai com "/" e as fontes vem do repositorio', async () => {
  const { resultado, pastaProjeto, pastaIntermediarios } = await renderizarEm('miniatura', 'previa');
  const miniatura = resultado.segmentos[0].miniatura ?? '';
  assert.match(miniatura, /^intermediarios\/miniaturas\/ab_[0-9a-f]+\.jpg$/);
  assert.ok(existsSync(path.join(pastaProjeto, miniatura)));
  const fontes = readdirSync(path.join(pastaIntermediarios, 'public/fontes'));
  assert.ok(fontes.includes('Oswald-Variable.ttf'));
});
