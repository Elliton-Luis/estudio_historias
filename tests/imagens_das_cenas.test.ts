// T02 comp. 1 e 2: a imagem vinculada a uma cena fica em todos os renders.
import {
  criar, gravarFoto, gravarRoteiro, imagensRenderizadas, ler, mudarManifesto, previa,
  textoDoRoteiro,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';

const CHEIA_A = '== a doc_foto_cheia | 1s';
const TEXTO_B = '== b doc_foto_texto | 1s | texto="Outra"';

test('T02 comp. 1: a foto avulsa continua na cena na segunda e na terceira execucao', async () => {
  const m = await criar('Foto fica', [CHEIA_A], ['praia.png']);
  const roteiroAntes = textoDoRoteiro(m);

  const primeira = await imagensRenderizadas(m);
  const segunda = await imagensRenderizadas(m);
  const terceira = await imagensRenderizadas(m);

  const esperado = { a: 'originais/imagens/praia.png' };
  assert.deepEqual([primeira, segunda, terceira], [esperado, esperado, esperado]);
  assert.equal(ler(m.id).etapas.midia.status, 'concluido');
  assert.equal(ler(m.id).imagens_por_cena?.a.caminho, 'originais/imagens/praia.png');
  assert.equal(textoDoRoteiro(m), roteiroAntes, 'Nunca: o render nao troca o roteiro.txt');
});

test('T02 comp. 1: manifesto antigo sem imagens_por_cena recupera a foto', async () => {
  const m = await criar('Manifesto antigo', [CHEIA_A], ['antiga.png']);
  await previa(m);
  mudarManifesto(m, (atual) => delete atual.imagens_por_cena);

  assert.deepEqual(await imagensRenderizadas(m), { a: 'originais/imagens/antiga.png' });
});

test('T02 comp. 2: imagem escrita no roteiro vence e nao consome a foto avulsa', async () => {
  gravarFoto(path.join(DIR_ASSETS, 'imagens/fixa.png'), 'blue');
  const m = await criar('Imagem escrita', [`${CHEIA_A} | imagem="assets/imagens/fixa.png"`, TEXTO_B], ['solta.png']);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { a: 'assets/imagens/fixa.png', b: 'originais/imagens/solta.png' });
});

test('T02 comp. 2: imagem escrita depois do vinculo vence o vinculo', async () => {
  gravarFoto(path.join(DIR_ASSETS, 'imagens/nova.png'), 'green');
  const m = await criar('Vence o vinculo', [CHEIA_A], ['velha.png']);
  await previa(m);
  gravarRoteiro(m, [`${CHEIA_A} | imagem="assets/imagens/nova.png"`]);

  assert.deepEqual(await imagensRenderizadas(m), { a: 'assets/imagens/nova.png' });
});
