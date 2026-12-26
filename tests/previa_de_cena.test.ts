// T02 comp. 13 a 17: a prévia de uma cena não mexe na prévia do vídeo inteiro.
import {
  criar, gravarApito, gravarRoteiro, ler, orquestrador, PASTA_DADOS_TESTE, pastaDe, previa, rendersPedidos,
  textoDoManifesto, textoDoRoteiro,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import type { ManifestoProjeto } from '../engine/contratos.ts';

gravarApito();

const A = '== a doc_citacao | 1s | texto="Um"';
const B = ['== b doc_citacao | 2s | texto="Dois"', '~ apito 0 v1'];

const soCena = (m: ManifestoProjeto, somenteCenaId: string) =>
  orquestrador.avancarOuRetomarProjeto(m.id, { ateEtapa: 'previa', somenteCenaId });
const bytes = (m: ManifestoProjeto, relativo: string) => readFileSync(path.join(pastaDe(m), relativo));

function duracaoDaTrilha(video: string, trilha: 'v:0' | 'a:0'): number {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', trilha, '-show_entries', 'stream=duration',
    '-of', 'default=nk=1:nw=1', video], { encoding: 'utf-8' });
  return Number(r.stdout.trim());
}

function volumeMedioDb(video: string): number {
  const r = spawnSync('ffmpeg', ['-i', video, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], { encoding: 'utf-8' });
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1]);
}

test('T02 comp. 13: a previa da cena sai em previa_cena.mp4 com o trecho de audio da cena', async () => {
  const m = await criar('Trecho', [A, ...B]);
  await previa(m);

  for (const [cena, segundos, temApito] of [['b', 2, true], ['a', 1, false]] as const) {
    const depois = await soCena(m, cena);

    assert.equal(depois.caminhos.previa_cena_mp4, 'intermediarios/previa_cena.mp4');
    const video = path.join(pastaDe(m), 'intermediarios/previa_cena.mp4');
    const [v, a] = [duracaoDaTrilha(video, 'v:0'), duracaoDaTrilha(video, 'a:0')];
    assert.ok(Math.abs(v - segundos) <= 0.1, `video ${v}s`);
    assert.ok(Math.abs(v - a) <= 0.1, `video ${v}s e audio ${a}s`);
    assert.equal(volumeMedioDb(video) > -40, temApito, `volume da cena ${cena}`);
  }
});

test('T02 comp. 14: a previa da cena nao altera a previa, a folha, a qualidade nem as etapas', async () => {
  const m = await criar('Preserva', [A, ...B]);
  await previa(m);
  const arquivos = ['intermediarios/previa.mp4', 'intermediarios/conferir.jpg', 'qualidade.json'];
  const antes = arquivos.map((a) => bytes(m, a));
  const anterior = ler(m.id);
  gravarRoteiro(m, [A.replace('Um', 'Um novo'), B[0].replace('Dois', 'Dois novo'), B[1]]);
  const roteiro = textoDoRoteiro(m);

  await soCena(m, 'b');

  const atual = ler(m.id);
  arquivos.forEach((a, i) => assert.ok(bytes(m, a).equals(antes[i]), `${a} mudou`));
  assert.equal(atual.status, anterior.status);
  assert.deepEqual(atual.qualidade, anterior.qualidade);
  assert.deepEqual(atual.etapas.previa, anterior.etapas.previa);
  assert.deepEqual(atual.etapas.qualidade, anterior.etapas.qualidade);
  assert.equal(atual.caminhos.previa_mp4, anterior.caminhos.previa_mp4);
  assert.equal(atual.segmentos.length, 2);
  assert.deepEqual(atual.segmentos[0], anterior.segmentos[0]);
  assert.equal(atual.segmentos[1].cena_id, 'b');
  assert.notEqual(atual.segmentos[1].miniatura, anterior.segmentos[1].miniatura);
  assert.equal(textoDoRoteiro(m), roteiro);
});

test('T02 comp. 14: sem previa anterior so a cena entra em segmentos e o status fica', async () => {
  const m = await criar('Primeira cena', [A, ...B]);
  const anterior = ler(m.id);

  await soCena(m, 'b');

  const atual = ler(m.id);
  assert.deepEqual(atual.segmentos.map((s) => s.cena_id), ['b']);
  assert.equal(atual.status, anterior.status);
  assert.equal(atual.qualidade, undefined);
  assert.equal(atual.etapas.previa.status, 'pendente');
  assert.equal(atual.etapas.qualidade.status, 'pendente');
  assert.equal(atual.caminhos.previa_mp4, undefined);
  assert.equal(existsSync(path.join(pastaDe(m), 'intermediarios/previa.mp4')), false);
  assert.equal(existsSync(path.join(pastaDe(m), 'qualidade.json')), false);
});

test('T02 comp. 14: projeto aprovado continua aprovado depois da previa de uma cena', async () => {
  const m = await criar('Aprovado fica', [A, ...B]);
  await orquestrador.aprovarProjeto(m.id);

  await soCena(m, 'a');

  assert.equal(ler(m.id).status, 'aprovado');
});

test('T02 comp. 15: cena inexistente e recusada antes do render, sem mudar o manifesto', async () => {
  const novo = await criar('Cena fantasma nova', [A]);
  const feito = await criar('Cena fantasma feita', [A]);
  await previa(feito);

  for (const m of [novo, feito]) {
    const antes = textoDoManifesto(m);
    rendersPedidos.length = 0;

    await assert.rejects(soCena(m, 'zz'), (e: Error) => e.message === 'Cena "zz" não existe no roteiro.');

    assert.equal(textoDoManifesto(m), antes);
    assert.equal(rendersPedidos.length, 0);
  }
});

test('T02 comp. 16: a CLI mostra a previa da cena e nao imprime o relatorio', async () => {
  const m = await criar('Pela CLI', [A, ...B]);
  await previa(m);
  const duble = pathToFileURL(path.join(import.meta.dirname, 'remotion_duble.ts')).href;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;

  const r = spawnSync(process.execPath,
    ['--import', duble, path.join(import.meta.dirname, '../cabine/cli.ts'), 'previa', m.id, '--cena=b'],
    { encoding: 'utf-8', env });

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes(path.join(m.caminhos.pasta_projeto, 'intermediarios/previa_cena.mp4')), r.stdout);
  assert.doesNotMatch(r.stdout, /Relatório de Qualidade/);
});

test('T02 comp. 17: somenteCenaId com o video final e recusado', async () => {
  const m = await criar('Cena no final', [A]);
  const antes = textoDoManifesto(m);
  rendersPedidos.length = 0;

  await assert.rejects(
    orquestrador.avancarOuRetomarProjeto(m.id, { ateEtapa: 'final', somenteCenaId: 'a' }),
    (e: Error) => e.message === 'A prévia de uma cena não vale para o vídeo final.',
  );

  assert.equal(textoDoManifesto(m), antes);
  assert.equal(rendersPedidos.length, 0);
  const saida = path.join(PASTA_DADOS_TESTE, 'output/documentario_escuro', `${m.id}.mp4`);
  assert.equal(existsSync(saida), false);
});
