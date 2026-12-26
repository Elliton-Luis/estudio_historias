// T03 comp. 1 e 9 e "Nunca": como cada segmento é pedido ao Remotion, reaproveitado e juntado.
import './ambiente_isolado.ts';
import { duble } from './remotion_duble_de_opcoes.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_PROJETOS } from '../engine/caminhos.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

process.env.HS_CODIFICADOR = 'cpu';
process.env.HS_NAVEGADORES = '3';

const { renderizarProjeto2D } = await import('../engine/render/renderizador.ts');

beforeEach(() => {
  Object.assign(duble, { segmentos: [], terminados: [], atrasoMsPorCena: [], falharNaCena: null });
});

function montarTimeline(segundosPorCena: number): TimelineProjeto {
  const cenas = ['a', 'b', 'c'].map((id) => `== ${id} doc_citacao | corte ${segundosPorCena}s | texto="${id}"`);
  const roteiro = interpretarRoteiro(
    ['titulo: Segmentos', 'perfil: documentario_escuro', 'formato: 16:9', 'fps: 12', ...cenas, ''].join('\n'),
  );
  const tl = montarTimelineProjeto(roteiro, carregarPerfil('documentario_escuro'), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, legendas: false, sons: [], formato: { ...tl.formato, largura: 160, altura: 96 } };
}

function projeto(nome: string, segundosPorCena = 1) {
  const timeline = montarTimeline(segundosPorCena);
  const pastaProjeto = path.join(DIR_PROJETOS, 'documentario_escuro', nome);
  const pastaIntermediarios = path.join(pastaProjeto, 'intermediarios');
  mkdirSync(pastaIntermediarios, { recursive: true });
  const audioFinalWav = path.join(pastaIntermediarios, 'audio.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(segundosPorCena * 3), audioFinalWav]);
  const renderizar = (modo: 'previa' | 'final') =>
    renderizarProjeto2D({
      timeline, pastaProjeto, pastaIntermediarios, audioFinalWav, modo,
      saidaMp4: path.join(pastaProjeto, `${modo}.mp4`),
    });
  return { renderizar, pastaProjeto, pastaCenas: path.join(pastaIntermediarios, 'cenas') };
}

function corNoInstante(video: string, segundo: number): string {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(segundo), '-i', video, '-frames:v', '1',
    '-vf', 'scale=1:1,format=rgb24', '-f', 'rawvideo', '-']);
  const [vermelho, verde, azul] = r.stdout;
  return vermelho > 150 ? 'vermelho' : verde > 150 ? 'verde' : azul > 150 ? 'azul' : `${r.stdout.join(',')}`;
}

const formatoPedido = () => duble.segmentos.map((s) => [s.scale, s.imageFormat, s.jpegQuality, s.crfEfetivo]);

test('T03 comp. 1: segmento 1.0x usa JPEG 100 com CRF 0 e o final reaproveita os da previa', async () => {
  const { renderizar } = projeto('curto');

  await renderizar('previa');
  assert.deepEqual(formatoPedido(), Array(3).fill([1, 'jpeg', 100, '0']));
  await renderizar('final');

  assert.equal(duble.segmentos.length, 3, 'o final não renderiza de novo');
});

test('T03 comp. 1: segmento 0.5x tambem usa JPEG 100 com CRF 0', async () => {
  const { renderizar } = projeto('longo', 9);

  await renderizar('previa');

  assert.deepEqual(formatoPedido(), Array(3).fill([0.5, 'jpeg', 100, '0']));
});

test('T03 comp. 9: os clipes saem na ordem das cenas mesmo quando terminam na ordem inversa', async () => {
  const { renderizar, pastaProjeto } = projeto('ordem');
  duble.atrasoMsPorCena = [1200, 600, 0];

  const r = await renderizar('previa');

  assert.deepEqual(duble.terminados, [2, 1, 0]);
  assert.deepEqual(r.segmentos.map((s) => s.cena_id), ['a', 'b', 'c']);
  assert.deepEqual(r.clipes.map((c) => path.basename(c).split('_')[0]), ['a', 'b', 'c']);
  const video = path.join(pastaProjeto, 'previa.mp4');
  assert.deepEqual([0.5, 1.5, 2.5].map((s) => corNoInstante(video, s)), ['vermelho', 'verde', 'azul']);
});

test('T03 Nunca: segmento interrompido nao conta como pronto e e renderizado de novo', async () => {
  const { renderizar, pastaCenas } = projeto('interrompido');
  duble.falharNaCena = 1;

  await assert.rejects(renderizar('previa'), /render interrompido/);
  assert.deepEqual(readdirSync(pastaCenas).filter((n) => n.startsWith('b_') && !n.includes('.parcial.')), []);
  const parcial = duble.segmentos.find((s) => s.cena === 1)!.outputLocation;
  duble.falharNaCena = null;
  duble.segmentos = [];
  await renderizar('previa');

  assert.deepEqual(duble.segmentos.map((s) => s.cena), [1]);
  assert.equal(existsSync(parcial), false);
});

test('T03 comp. 15: o navegador do render tem 120 s para responder', async () => {
  const { renderizar } = projeto('tempo_limite');
  duble.tempoLimiteDaComposicaoMs = undefined;

  await renderizar('previa');

  assert.equal(duble.tempoLimiteDaComposicaoMs, 120_000);
  assert.deepEqual(duble.segmentos.map((s) => s.tempoLimiteMs), Array(3).fill(120_000));
});
