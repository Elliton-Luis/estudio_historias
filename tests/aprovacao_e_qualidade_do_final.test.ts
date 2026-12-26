// T02 comp. 10 e 11: a aprovação gera o final que falta e avalia o final que existe.
import {
  criar, ffmpeg, final, ler, mudarManifesto, orquestrador, PASTA_DADOS_TESTE, pastaDe, previa, rendersPedidos,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, statSync, utimesSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';

const { calcularAssinaturaFinal } = await import('../engine/ciclo/assinatura_final.ts');

const CENA = '== a doc_foto_cheia | 1s';

async function criarComFinal(titulo: string): Promise<ManifestoProjeto> {
  const m = await criar(titulo, [CENA], [`${titulo.replace(/\W+/g, '_')}.png`]);
  return final(m);
}

test('T02 comp. 10: sem MP4 final a aprovacao gera o final e aprova', async () => {
  const m = await criar('Sem MP4', [CENA], ['semmp4.png']);
  await previa(m);

  const aprovado = await orquestrador.aprovarProjeto(m.id);

  assert.equal(aprovado.status, 'aprovado');
  assert.ok(existsSync(path.join(PASTA_DADOS_TESTE, aprovado.caminhos.output_final_mp4!)));
  assert.equal(aprovado.etapas.final.hash_entrada, calcularAssinaturaFinal(ler(m.id)));
  assert.equal(existsSync(path.join(pastaDe(m), 'intermediarios')), false);
});

test('T02 comp. 11: qualidade de previa faz a aprovacao avaliar o final sem renderizar', async () => {
  const m = await criarComFinal('Reavalia final');
  await previa(m);
  mudarManifesto(m, (atual) => { atual.qualidade!.aprovavel = false; });
  assert.equal(ler(m.id).qualidade?.alvo_avaliado, 'previa');
  const mp4 = path.join(PASTA_DADOS_TESTE, ler(m.id).caminhos.output_final_mp4!);
  utimesSync(mp4, new Date(2020, 0, 1), new Date(2020, 0, 1));
  rendersPedidos.length = 0;

  const aprovado = await orquestrador.aprovarProjeto(m.id);

  assert.equal(aprovado.status, 'aprovado');
  assert.equal(aprovado.qualidade?.alvo_avaliado, 'final');
  assert.equal(rendersPedidos.length, 0);
  assert.equal(statSync(mp4).mtime.getFullYear(), 2020, 'o MP4 final nao foi refeito');
});

test('T02 comp. 11: final reprovado na avaliacao nova nao e aprovado pela previa boa', async () => {
  const m = await criarComFinal('Final ruim');
  await previa(m);
  assert.equal(ler(m.id).qualidade?.aprovavel, true);
  const mp4 = path.join(PASTA_DADOS_TESTE, ler(m.id).caminhos.output_final_mp4!);
  ffmpeg(['-f', 'lavfi', '-i', 'color=black:s=320x240:r=12', '-t', '1', mp4]);

  await assert.rejects(orquestrador.aprovarProjeto(m.id), /falhas técnicas/);

  assert.notEqual(ler(m.id).status, 'aprovado');
  assert.ok(existsSync(path.join(pastaDe(m), 'intermediarios')));
});
